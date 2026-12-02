import {
  buildAiProviderTargets,
  buildCmaConversationContents,
  buildCmaTutorSystemInstruction,
  classifyAiTutorError,
  isRetryableGeminiModelError,
  parseOpenAiCompatibleDelta,
  validateAiTutorInput,
  type AiProviderTarget,
} from '../../src/utils/aiTutor.ts';

interface CfPagesContext {
  request: Request;
  env: Record<string, string | undefined>;
}

const JSON_HEADERS = {
  'Content-Type': 'application/json; charset=utf-8',
  'Cache-Control': 'no-store',
};

function getEdgeTargets(env: Record<string, string | undefined>): AiProviderTarget[] {
  const baseTargets = buildAiProviderTargets(env);
  const expanded: AiProviderTarget[] = [];

  for (const target of baseTargets) {
    expanded.push(target);
    if (target.id === 'gemini-primary-hydrogen') {
      expanded.push({
        id: 'gemini-primary-25-flash',
        kind: 'gemini',
        providerLabel: 'gemini',
        apiKey: target.apiKey,
        model: 'gemini-2.5-flash',
      });
    } else if (target.id === 'gemini-backup-hydrogen') {
      expanded.push({
        id: 'gemini-backup-25-flash',
        kind: 'gemini',
        providerLabel: 'gemini-backup',
        apiKey: target.apiKey,
        model: 'gemini-2.5-flash',
      });
    }
  }

  return expanded;
}

function buildGeminiRestPayload(
  target: AiProviderTarget,
  systemInstruction: string,
  contents: Array<{ role: 'user' | 'model'; parts: Array<{ text: string }> }>,
): Record<string, unknown> {
  const payload: Record<string, unknown> = {
    system_instruction: {
      parts: [{ text: systemInstruction }],
    },
    contents,
  };

  if (target.thinkingLevel === 'LOW' && target.model.startsWith('gemini-4')) {
    payload.generationConfig = {
      thinkingConfig: {
        thinkingLevel: 'LOW',
      },
    };
  }

  return payload;
}

function extractGeminiRestText(raw: unknown): string {
  if (!raw || typeof raw !== 'object') return '';
  const data = raw as {
    candidates?: Array<{
      content?: { parts?: Array<{ text?: string }> };
    }>;
  };
  const parts = data.candidates?.[0]?.content?.parts;
  if (!Array.isArray(parts)) return '';
  return parts
    .map((part) => (typeof part.text === 'string' ? part.text : ''))
    .join('');
}

async function callGeminiRest(
  target: AiProviderTarget,
  systemInstruction: string,
  contents: Array<{ role: 'user' | 'model'; parts: Array<{ text: string }> }>,
  stream: boolean,
  onDelta?: (delta: string) => void,
  signal?: AbortSignal,
): Promise<string> {
  const method = stream ? 'streamGenerateContent?alt=sse' : 'generateContent';
  const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(target.model)}:${method}`;

  const response = await fetch(endpoint, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'x-goog-api-key': target.apiKey,
    },
    signal,
    body: JSON.stringify(buildGeminiRestPayload(target, systemInstruction, contents)),
  });

  if (!response.ok) {
    const errorText = await response.text().catch(() => '');
    const err = new Error(errorText || `HTTP ${response.status}`) as Error & { status?: number };
    err.status = response.status;
    throw err;
  }

  if (!stream || !response.body) {
    const json = await response.json();
    return extractGeminiRestText(json).trim();
  }

  const reader = response.body.getReader();
  const decoder = new TextDecoder();
  let buffer = '';
  let accumulated = '';

  const processLine = (rawLine: string) => {
    const line = rawLine.trim();
    if (!line.startsWith('data:')) return;
    const payload = line.slice(5).trim();
    if (!payload || payload === '[DONE]') return;
    try {
      const parsed = JSON.parse(payload);
      const text = extractGeminiRestText(parsed);
      if (text) {
        accumulated += text;
        onDelta?.(text);
      }
    } catch {
      // Ignore partial SSE JSON chunks
    }
  };

  while (true) {
    const { value, done } = await reader.read();
    if (done) break;
    buffer += decoder.decode(value, { stream: true });
    const lines = buffer.split(/\r?\n/);
    buffer = lines.pop() ?? '';
    for (const line of lines) {
      processLine(line);
    }
  }

  if (buffer.trim()) {
    processLine(buffer);
  }

  return accumulated.trim();
}

async function callOpenAiRest(
  target: AiProviderTarget,
  systemInstruction: string,
  history: Array<{ role: 'user' | 'model'; text: string }>,
  question: string,
  stream: boolean,
  onDelta?: (delta: string) => void,
  signal?: AbortSignal,
): Promise<string> {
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
      max_tokens: 650,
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
}

export function onRequestOptions(): Response {
  return new Response(null, {
    status: 204,
    headers: {
      Allow: 'POST, OPTIONS',
    },
  });
}

export async function onRequestPost(context: CfPagesContext): Promise<Response> {
  const body = (await context.request.json().catch(() => null)) as Record<string, unknown> | null;
  const check = validateAiTutorInput(body);
  if (!check.ok) {
    return new Response(JSON.stringify({ error: check.error }), {
      status: 400,
      headers: JSON_HEADERS,
    });
  }

  const targets = getEdgeTargets(context.env);
  if (targets.length === 0) {
    return new Response(
      JSON.stringify({
        error: 'CMA AI Tutor is temporarily unavailable. Please try again shortly.',
      }),
      { status: 503, headers: JSON_HEADERS },
    );
  }

  const contents = buildCmaConversationContents(check.data);
  const systemInstruction = buildCmaTutorSystemInstruction(check.data);
  const accept = context.request.headers.get('accept') ?? '';
  const wantsStream = body?.stream === true || accept.includes('text/event-stream');

  if (wantsStream) {
    const encoder = new TextEncoder();
    const { readable, writable } = new TransformStream<Uint8Array, Uint8Array>();
    const writer = writable.getWriter();

    const writeSse = async (event: string, data: Record<string, unknown>) => {
      await writer.write(encoder.encode(`event: ${event}\ndata: ${JSON.stringify(data)}\n\n`));
    };

    void (async () => {
      try {
        await writer.write(encoder.encode(': stream-open\n\n'));
        let lastErr: unknown = null;

        for (let idx = 0; idx < targets.length; idx += 1) {
          const target = targets[idx]!;
          let streamedText = '';
          const controller = new AbortController();
          const timer = setTimeout(() => controller.abort(), 12000);

          try {
            if (target.kind === 'gemini') {
              streamedText = await callGeminiRest(
                target,
                systemInstruction,
                contents,
                true,
                (delta) => {
                  void writeSse('delta', { text: delta, model: 'CMA Chatbot' });
                },
                controller.signal,
              );
            } else {
              streamedText = await callOpenAiRest(
                target,
                systemInstruction,
                check.data.history,
                check.data.question,
                true,
                (delta) => {
                  void writeSse('delta', { text: delta, model: 'CMA Chatbot' });
                },
                controller.signal,
              );
            }

            if (streamedText) {
              await writeSse('done', { answer: streamedText, model: 'CMA Chatbot' });
              await writer.close();
              return;
            }
            lastErr = new Error('Empty AI stream output.');
          } catch (err: unknown) {
            lastErr = err;
            const canRetryNext =
              idx < targets.length - 1 &&
              streamedText.length === 0 &&
              isRetryableGeminiModelError(err);
            if (!canRetryNext) {
              break;
            }
          } finally {
            clearTimeout(timer);
          }
        }

        const classified = classifyAiTutorError(lastErr);
        await writeSse('error', { error: classified.message, status: classified.status });
      } catch {
        // Ignore writer teardown errors
      } finally {
        try {
          await writer.close();
        } catch {
          // Ignore double-close
        }
      }
    })();

    return new Response(readable, {
      status: 200,
      headers: {
        'Content-Type': 'text/event-stream; charset=utf-8',
        'Cache-Control': 'no-cache, no-transform',
      },
    });
  }

  let lastErr: unknown = null;
  for (let idx = 0; idx < targets.length; idx += 1) {
    const target = targets[idx]!;
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 12000);

    try {
      const answer =
        target.kind === 'gemini'
          ? await callGeminiRest(
              target,
              systemInstruction,
              contents,
              false,
              undefined,
              controller.signal,
            )
          : await callOpenAiRest(
              target,
              systemInstruction,
              check.data.history,
              check.data.question,
              false,
              undefined,
              controller.signal,
            );

      if (answer) {
        return new Response(JSON.stringify({ answer, model: 'CMA Chatbot' }), {
          status: 200,
          headers: JSON_HEADERS,
        });
      }
      lastErr = new Error('Empty AI model output.');
    } catch (err: unknown) {
      lastErr = err;
      const canRetryNext = idx < targets.length - 1 && isRetryableGeminiModelError(err);
      if (!canRetryNext) {
        break;
      }
    } finally {
      clearTimeout(timer);
    }
  }

  const classified = classifyAiTutorError(lastErr);
  return new Response(JSON.stringify({ error: classified.message }), {
    status: classified.status,
    headers: JSON_HEADERS,
  });
}
