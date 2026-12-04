import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { GoogleGenAI, ThinkingLevel, Type } from '@google/genai';
import express, { type NextFunction, type Request, type Response } from 'express';
import type { StudyLevel } from './src/data/syllabus.ts';
import {
  buildAiQuizSystemInstruction,
  buildAiQuizUserPrompt,
  parseGeneratedAiQuizPayload,
  validateAiQuizRequest,
} from './src/utils/aiQuiz.ts';
import {
  buildAiProviderTargets,
  buildCmaConversationContents,
  buildCmaTutorSystemInstruction,
  classifyAiTutorError,
  extractErrorMessage,
  extractErrorStatus,
  getAiMissingKeyMessage,
  isRetryableGeminiModelError,
  parseOpenAiCompatibleDelta,
  validateAiTutorInput,
  type AiProviderTarget,
} from './src/utils/aiTutor.ts';
import {
  DEFAULT_ICMAI_NOTICES,
  mergeIcmaiNotices,
  parseIcmaiNoticeHtml,
  type IcmaiNoticeItem,
  type IcmaiNoticeTag,
} from './src/utils/icmaiNotices.ts';
import { validateReviewInput } from './src/utils/reviews.ts';
import { isValidStatEventType } from './src/utils/stats.ts';
import { ReviewsDatabase } from './server/database.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

function loadLocalEnvFiles() {
  for (const filename of ['.env.local', '.env']) {
    const filePath = path.resolve(__dirname, filename);
    if (!fs.existsSync(filePath)) continue;
    const raw = fs.readFileSync(filePath, 'utf8');
    for (const line of raw.split(/\r?\n/)) {
      const trimmed = line.trim();
      if (!trimmed || trimmed.startsWith('#')) continue;
      const eqIdx = trimmed.indexOf('=');
      if (eqIdx <= 0) continue;
      const key = trimmed.slice(0, eqIdx).trim();
      if (!key || (process.env[key] ?? '').trim().length > 0) continue;
      let val = trimmed.slice(eqIdx + 1).trim();
      if (
        (val.startsWith('"') && val.endsWith('"')) ||
        (val.startsWith("'") && val.endsWith("'"))
      ) {
        val = val.slice(1, -1).trim();
      }
      if (val) {
        process.env[key] = val;
      }
    }
  }
}

loadLocalEnvFiles();

const db = new ReviewsDatabase();

const ICMAI_SOURCES: Array<{ url: string; tag: IcmaiNoticeTag }> = [
  { url: 'https://icmai.in/ClntStudents/UpdateandAnnouncements', tag: 'Exam' },
  { url: 'https://icmai.in/ClntStudents/Result', tag: 'Result' },
  { url: 'https://icmai.in/ClntStudents/Student_Notifications', tag: 'Notice' },
];

const NOTICE_CACHE_TTL_MS = 30 * 60 * 1000;
let cachedNotices: { items: IcmaiNoticeItem[]; fetchedAt: number } | null = null;

async function fetchLiveIcmaiNotices(): Promise<{
  notices: IcmaiNoticeItem[];
  source: 'live' | 'cached' | 'fallback';
}> {
  const now = Date.now();
  if (cachedNotices && now - cachedNotices.fetchedAt < NOTICE_CACHE_TTL_MS) {
    return { notices: cachedNotices.items, source: 'cached' };
  }

  try {
    const fetchedSets = await Promise.all(
      ICMAI_SOURCES.map(async ({ url, tag }) => {
        const res = await fetch(url, {
          headers: { 'User-Agent': 'Mozilla/5.0 (compatible; CMAHustle/1.0)' },
          signal: AbortSignal.timeout(6000),
        });
        if (!res.ok) {
          return [];
        }
        const html = await res.text();
        return parseIcmaiNoticeHtml(html, url, tag);
      }),
    );

    const combinedLive = fetchedSets.flat();
    if (combinedLive.length > 0) {
      const merged = mergeIcmaiNotices(combinedLive, DEFAULT_ICMAI_NOTICES, 14);
      cachedNotices = { items: merged, fetchedAt: now };
      return { notices: merged, source: 'live' };
    }
  } catch {
    // Fall back gracefully when offline or upstream is unreachable
  }

  if (cachedNotices) {
    return { notices: cachedNotices.items, source: 'cached' };
  }
  return { notices: DEFAULT_ICMAI_NOTICES, source: 'fallback' };
}

function parseStudyLevel(value: unknown, fallback: StudyLevel = 'Foundation'): StudyLevel {
  return value === 'Intermediate' ? 'Intermediate' : fallback;
}

function parseRequestBody(raw: unknown): Record<string, unknown> {
  if (typeof raw === 'string') {
    try {
      const parsed = JSON.parse(raw);
      return parsed && typeof parsed === 'object' ? (parsed as Record<string, unknown>) : {};
    } catch {
      return {};
    }
  }
  return raw && typeof raw === 'object' ? (raw as Record<string, unknown>) : {};
}

async function startServer() {
  const app = express();
  app.disable('x-powered-by');
  app.use(express.json({ limit: '50kb' }));
  app.use(express.text({ type: 'text/plain', limit: '4kb' }));

  app.get('/api/health', (_req, res) => {
    res.json({ ok: true });
  });

  app.get('/api/icmai-notices', async (_req, res) => {
    const result = await fetchLiveIcmaiNotices();
    res.json({
      notices: result.notices,
      source: result.source,
    });
  });

  app.get('/api/stats', (_req, res) => {
    res.json({ stats: db.getSiteStats() });
  });

  app.post('/api/stats/visit', (req, res) => {
    const body = parseRequestBody(req.body);
    const visitorId = typeof body.visitorId === 'string' ? body.visitorId : '';
    const stats = db.recordSiteVisit(visitorId);
    res.json({ stats });
  });

  app.post('/api/stats/event', (req, res) => {
    const body = parseRequestBody(req.body);
    if (!isValidStatEventType(body.type)) {
      res.status(400).json({ error: 'Invalid stat event type.' });
      return;
    }
    const stats = db.recordStatEvent(body.type);
    res.json({ stats });
  });

  app.get('/api/reviews', (_req, res) => {
    res.json({ reviews: db.listReviews() });
  });

  app.post('/api/reviews', (req, res) => {
    const body = parseRequestBody(req.body);
    const authorName = typeof body.authorName === 'string' ? body.authorName : '';
    const message = typeof body.message === 'string' ? body.message : '';
    const rating = Number(body.rating);
    const level = parseStudyLevel(body.level);

    const check = validateReviewInput(authorName, message, rating);
    if (!check.ok) {
      res.status(400).json({ error: check.error });
      return;
    }

    const created = db.createReview({
      authorName: check.authorName,
      level,
      rating: check.rating,
      message: check.message,
    });

    res.status(201).json({ review: created });
  });

  const geminiClients = new Map<string, GoogleGenAI>();
  const getGeminiClient = (apiKey: string): GoogleGenAI => {
    const existing = geminiClients.get(apiKey);
    if (existing) {
      return existing;
    }
    const created = new GoogleGenAI({
      apiKey,
      httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
    });
    geminiClients.set(apiKey, created);
    return created;
  };

  const targetCooldownUntil = new Map<string, number>();
  const markTargetFailure = (targetId: string, err: unknown) => {
    const status = extractErrorStatus(err);
    const msg = extractErrorMessage(err);
    if (status === 429 || /RESOURCE_EXHAUSTED|insufficient_quota|\bquota\b|\brate[-_ ]?limit/i.test(msg)) {
      targetCooldownUntil.set(targetId, Date.now() + 3 * 60 * 1000);
    } else if (status === 401 || status === 403 || status === 404) {
      targetCooldownUntil.set(targetId, Date.now() + 10 * 60 * 1000);
    }
  };

  const getOrderedTargets = (): AiProviderTarget[] => {
    const all = buildAiProviderTargets(process.env);
    const now = Date.now();
    const ready = all.filter((t) => (targetCooldownUntil.get(t.id) ?? 0) <= now);
    const cooledDown = all.filter((t) => (targetCooldownUntil.get(t.id) ?? 0) > now);
    const ordered = ready.length > 0 ? [...ready, ...cooledDown] : all;
    // Append a delayed retry of the first Gemini target so brief 503 demand spikes recover automatically
    const firstGemini = ordered.find((t) => t.kind === 'gemini');
    return firstGemini && ordered.length >= 2
      ? [...ordered, { ...firstGemini, id: `${firstGemini.id}-retry` }]
      : ordered;
  };

  const callOpenAiCompatible = async (
    target: AiProviderTarget,
    systemInstruction: string,
    history: Array<{ role: 'user' | 'model'; text: string }>,
    question: string,
    stream: boolean,
    onDelta?: (delta: string) => void,
    signal?: AbortSignal,
  ): Promise<string> => {
    const messages = [
      { role: 'system', content: systemInstruction },
      ...history.map((turn) => ({
        role: turn.role === 'model' ? 'assistant' : 'user',
        content: turn.text,
      })),
      { role: 'user', content: question },
    ];

    const response = await fetch(`${target.baseUrl}/chat/completions`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${target.apiKey}`,
      },
      signal,
      body: JSON.stringify({
        model: target.model,
        messages,
        stream,
        max_tokens: question.includes('Return valid JSON') ? 2200 : 650,
      }),
    });

    if (!response.ok) {
      const errorText = await response.text().catch(() => '');
      const err = new Error(errorText || `HTTP ${response.status}`) as Error & { status?: number };
      err.status = response.status;
      throw err;
    }

    if (!stream || !response.body) {
      const json = (await response.json()) as {
        choices?: Array<{ message?: { content?: string } }>;
      };
      return (json.choices?.[0]?.message?.content ?? '').trim();
    }

    const reader = response.body.getReader();
    const decoder = new TextDecoder();
    let buffer = '';
    let accumulated = '';

    while (true) {
      const { value, done } = await reader.read();
      if (done) break;
      buffer += decoder.decode(value, { stream: true });
      const lines = buffer.split(/\r?\n/);
      buffer = lines.pop() ?? '';
      for (const rawLine of lines) {
        const line = rawLine.trim();
        if (!line.startsWith('data:')) continue;
        const delta = parseOpenAiCompatibleDelta(line.slice(5));
        if (delta) {
          accumulated += delta;
          onDelta?.(delta);
        }
      }
    }

    if (buffer.trim().startsWith('data:')) {
      const delta = parseOpenAiCompatibleDelta(buffer.trim().slice(5));
      if (delta) {
        accumulated += delta;
        onDelta?.(delta);
      }
    }

    return accumulated.trim();
  };

  const withAttemptTimeout = async <T>(
    promise: Promise<T>,
    timeoutMs: number,
    label: string,
  ): Promise<T> => {
    let timer: ReturnType<typeof setTimeout> | undefined;
    try {
      return await Promise.race([
        promise,
        new Promise<T>((_resolve, reject) => {
          timer = setTimeout(() => {
            const err = new Error(`ETIMEDOUT: ${label} timed out after ${timeoutMs}ms`) as Error & {
              status?: number;
            };
            err.status = 504;
            reject(err);
          }, timeoutMs);
        }),
      ]);
    } finally {
      if (timer) clearTimeout(timer);
    }
  };

  app.post('/api/ai-tutor', async (req, res) => {
    const body = parseRequestBody(req.body);
    const check = validateAiTutorInput(body);
    if (!check.ok) {
      res.status(400).json({ error: check.error });
      return;
    }

    const targets = getOrderedTargets();
    if (targets.length === 0) {
      res.status(503).json({
        error: getAiMissingKeyMessage('tutor'),
      });
      return;
    }

    const contents = buildCmaConversationContents(check.data);
    const systemInstruction = buildCmaTutorSystemInstruction(check.data);
    const wantsStream =
      body.stream === true ||
      req.query.stream === '1' ||
      (req.headers.accept ?? '').includes('text/event-stream');

    const buildGeminiConfig = (target: AiProviderTarget) =>
      target.thinkingLevel === 'LOW'
        ? { systemInstruction, thinkingConfig: { thinkingLevel: ThinkingLevel.LOW } }
        : { systemInstruction };

    if (wantsStream) {
      res.setHeader('Content-Type', 'text/event-stream; charset=utf-8');
      res.setHeader('Cache-Control', 'no-cache, no-transform');
      res.setHeader('Connection', 'keep-alive');
      res.flushHeaders?.();
      res.write(': stream-open\n\n');

      const sendEvent = (event: string, data: Record<string, unknown>) => {
        if (res.writableEnded) return;
        res.write(`event: ${event}\ndata: ${JSON.stringify(data)}\n\n`);
      };

      const abortController = new AbortController();
      let clientDisconnected = false;
      res.on('close', () => {
        if (!res.writableEnded) {
          clientDisconnected = true;
          abortController.abort();
        }
      });

      let lastErr: unknown = null;
      for (let idx = 0; idx < targets.length; idx += 1) {
        const target = targets[idx]!;
        let streamedText = '';
        if (target.id.endsWith('-retry')) {
          await new Promise((resolve) => setTimeout(resolve, 450));
          if (clientDisconnected) {
            res.end();
            return;
          }
        }
        try {
          if (target.kind === 'gemini') {
            const ai = getGeminiClient(target.apiKey);
            const stream = await withAttemptTimeout(
              ai.models.generateContentStream({
                model: target.model,
                contents,
                config: buildGeminiConfig(target),
              }),
              18000,
              target.id,
            );

            for await (const chunk of stream) {
              if (clientDisconnected) break;
              const delta = chunk.text ?? '';
              if (delta) {
                streamedText += delta;
                sendEvent('delta', { text: delta, model: 'CMA Chatbot' });
              }
            }
          } else {
            streamedText = await withAttemptTimeout(
              callOpenAiCompatible(
                target,
                systemInstruction,
                check.data.history,
                check.data.question,
                true,
                (delta) => {
                  if (!clientDisconnected) {
                    sendEvent('delta', { text: delta, model: 'CMA Chatbot' });
                  }
                },
                abortController.signal,
              ),
              16000,
              target.id,
            );
          }

          if (clientDisconnected) {
            res.end();
            return;
          }

          const finalAnswer = streamedText.trim();
          if (!finalAnswer) {
            lastErr = new Error('Empty AI stream output.');
            continue;
          }

          targetCooldownUntil.delete(target.id);
          sendEvent('done', { answer: finalAnswer, model: 'CMA Chatbot' });
          res.end();
          return;
        } catch (err: unknown) {
          if (clientDisconnected) {
            res.end();
            return;
          }
          lastErr = err;
          markTargetFailure(target.id, err);
          const canRetryNext =
            idx < targets.length - 1 &&
            streamedText.length === 0 &&
            isRetryableGeminiModelError(err);
          if (!canRetryNext) {
            break;
          }
        }
      }

      const classified = classifyAiTutorError(lastErr);
      console.error('AI Tutor stream error:', extractErrorMessage(lastErr) || lastErr);
      sendEvent('error', { error: classified.message, status: classified.status });
      res.end();
      return;
    }

    let lastErr: unknown = null;
    for (let idx = 0; idx < targets.length; idx += 1) {
      const target = targets[idx]!;
      if (target.id.endsWith('-retry')) {
        await new Promise((resolve) => setTimeout(resolve, 450));
      }
      try {
        let answer = '';
        if (target.kind === 'gemini') {
          const ai = getGeminiClient(target.apiKey);
          const response = await withAttemptTimeout(
            ai.models.generateContent({
              model: target.model,
              contents,
              config: buildGeminiConfig(target),
            }),
            22000,
            target.id,
          );
          answer = response.text?.trim() || '';
        } else {
          answer = await withAttemptTimeout(
            callOpenAiCompatible(
              target,
              systemInstruction,
              check.data.history,
              check.data.question,
              false,
            ),
            18000,
            target.id,
          );
        }

        if (!answer) {
          lastErr = new Error('Empty AI model output.');
          continue;
        }
        targetCooldownUntil.delete(target.id);
        res.json({ answer, model: 'CMA Chatbot' });
        return;
      } catch (err: unknown) {
        lastErr = err;
        markTargetFailure(target.id, err);
        const canRetryNext = idx < targets.length - 1 && isRetryableGeminiModelError(err);
        if (!canRetryNext) {
          break;
        }
      }
    }

    const classified = classifyAiTutorError(lastErr);
    console.error('AI Tutor error:', extractErrorMessage(lastErr) || lastErr);
    res.status(classified.status).json({ error: classified.message });
  });

  const AI_QUIZ_RESPONSE_SCHEMA = {
    type: Type.OBJECT,
    properties: {
      title: { type: Type.STRING, description: 'Short quiz title' },
      caseScenario: {
        type: Type.STRING,
        description: 'Case study background scenario when mode is case_study, else empty string',
      },
      questions: {
        type: Type.ARRAY,
        items: {
          type: Type.OBJECT,
          properties: {
            question: { type: Type.STRING },
            options: { type: Type.ARRAY, items: { type: Type.STRING } },
            correctIndex: { type: Type.INTEGER, description: '0-based option index (0 to 3)' },
            explanation: { type: Type.STRING },
          },
          required: ['question', 'options', 'correctIndex', 'explanation'],
        },
      },
    },
    required: ['title', 'caseScenario', 'questions'],
  };

  app.post('/api/ai-quiz', async (req, res) => {
    const body = parseRequestBody(req.body);
    const check = validateAiQuizRequest(body);
    if (!check.ok) {
      res.status(400).json({ error: check.error });
      return;
    }

    const targets = getOrderedTargets();
    if (targets.length === 0) {
      res.status(503).json({
        error: getAiMissingKeyMessage('quiz'),
      });
      return;
    }

    const systemInstruction = buildAiQuizSystemInstruction(check.data);
    const userPrompt = buildAiQuizUserPrompt(check.data);
    let lastErr: unknown = null;

    for (let idx = 0; idx < targets.length; idx += 1) {
      const target = targets[idx]!;
      try {
        let rawJson = '';
        if (target.kind === 'gemini') {
          const ai = getGeminiClient(target.apiKey);
          const response = await withAttemptTimeout(
            ai.models.generateContent({
              model: target.model,
              contents: [{ role: 'user', parts: [{ text: userPrompt }] }],
              config: {
                systemInstruction,
                responseMimeType: 'application/json',
                responseSchema: AI_QUIZ_RESPONSE_SCHEMA,
                ...(target.thinkingLevel === 'LOW'
                  ? { thinkingConfig: { thinkingLevel: ThinkingLevel.LOW } }
                  : {}),
              },
            }),
            30000,
            `${target.id}-quiz`,
          );
          rawJson = response.text?.trim() || '';
        } else {
          rawJson = await withAttemptTimeout(
            callOpenAiCompatible(
              target,
              systemInstruction,
              [],
              `${userPrompt} Return valid JSON only.`,
              false,
            ),
            26000,
            `${target.id}-quiz`,
          );
        }

        const parsed = parseGeneratedAiQuizPayload(rawJson, check.data.count);
        if (!parsed.ok) {
          lastErr = new Error(parsed.error);
          continue;
        }

        targetCooldownUntil.delete(target.id);
        res.json({ quiz: parsed.quiz, generator: 'CMA AI Quiz Builder' });
        return;
      } catch (err: unknown) {
        lastErr = err;
        markTargetFailure(target.id, err);
        const canRetryNext = idx < targets.length - 1 && isRetryableGeminiModelError(err);
        if (!canRetryNext) {
          break;
        }
      }
    }

    const classified = classifyAiTutorError(lastErr, 'quiz');
    console.error('AI Quiz error:', extractErrorMessage(lastErr) || lastErr);
    res.status(classified.status).json({ error: classified.message });
  });

  app.use('/api', (_req, res) => {
    res.status(404).json({ error: 'API route not found.' });
  });

  app.use((err: unknown, _req: Request, res: Response, _next: NextFunction) => {
    console.error('Server error:', err);
    res.status(500).json({ error: 'Unexpected server error.' });
  });

  const httpServer = http.createServer(app);

  if (process.env.NODE_ENV !== 'production') {
    const disableHmr =
      process.env.DISABLE_HMR === 'true' || Boolean(process.env.CONTROL_PLANE_PORT);

    if (disableHmr) {
      app.get('/@vite/client', (_req, res) => {
        res.setHeader('Content-Type', 'application/javascript; charset=utf-8');
        res.send(`const sheetsMap = new Map();
export function updateStyle(id, content) {
  let style = sheetsMap.get(id);
  if (!style) {
    style = document.createElement('style');
    style.setAttribute('type', 'text/css');
    style.setAttribute('data-vite-dev-id', id);
    style.textContent = content;
    document.head.appendChild(style);
    sheetsMap.set(id, style);
  } else {
    style.textContent = content;
  }
}
export function removeStyle(id) {
  const style = sheetsMap.get(id);
  if (style) {
    document.head.removeChild(style);
    sheetsMap.delete(id);
  }
}
export function createHotContext() {
  return {
    data: {},
    accept() {},
    acceptExports() {},
    dispose() {},
    prune() {},
    invalidate() {},
    decline() {},
    on() {},
    off() {},
    send() {},
  };
}
export function injectQuery(url) {
  return url;
}
export class ErrorOverlay {
  constructor() {}
}
`);
      });
    }

    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        ws: disableHmr ? false : { server: httpServer },
        hmr: disableHmr ? false : { server: httpServer },
      },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.use((req, res, next) => {
      if (req.method !== 'GET' && req.method !== 'HEAD') {
        next();
        return;
      }
      if (
        req.path.startsWith('/subjects/') ||
        req.path.startsWith('/files/') ||
        req.path.startsWith('/assets/')
      ) {
        res.status(404).send('Not found');
        return;
      }
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  const port = Number(process.env.PORT) || 3000;
  httpServer.listen(port, '0.0.0.0', () => {
    console.log(`CMA Hustle server running on http://0.0.0.0:${port}`);
  });
}

void startServer();
