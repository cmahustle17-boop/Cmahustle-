import {
  buildAiQuizSystemInstruction,
  buildAiQuizUserPrompt,
  parseGeneratedAiQuizPayload,
  validateAiQuizRequest,
} from '../../src/utils/aiQuiz.ts';
import {
  buildAiProviderTargets,
  classifyAiTutorError,
  isRetryableGeminiModelError,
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

const REST_QUIZ_SCHEMA = {
  type: 'OBJECT',
  properties: {
    title: { type: 'STRING' },
    caseScenario: { type: 'STRING' },
    questions: {
      type: 'ARRAY',
      items: {
        type: 'OBJECT',
        properties: {
          question: { type: 'STRING' },
          options: { type: 'ARRAY', items: { type: 'STRING' } },
          correctIndex: { type: 'INTEGER' },
          explanation: { type: 'STRING' },
        },
        required: ['question', 'options', 'correctIndex', 'explanation'],
      },
    },
  },
  required: ['title', 'caseScenario', 'questions'],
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
  const check = validateAiQuizRequest(body);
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
        error: 'CMA AI Quiz Generator is temporarily unavailable. Please try again shortly.',
      }),
      { status: 503, headers: JSON_HEADERS },
    );
  }

  const systemInstruction = buildAiQuizSystemInstruction(check.data);
  const userPrompt = buildAiQuizUserPrompt(check.data);
  let lastErr: unknown = null;

  for (let idx = 0; idx < targets.length; idx += 1) {
    const target = targets[idx]!;
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 20000);

    try {
      let rawJson = '';
      if (target.kind === 'gemini') {
        const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(target.model)}:generateContent`;
        const generationConfig: Record<string, unknown> = {
          responseMimeType: 'application/json',
          responseSchema: REST_QUIZ_SCHEMA,
        };
        if (target.thinkingLevel === 'LOW' && target.model.startsWith('gemini-4')) {
          generationConfig.thinkingConfig = { thinkingLevel: 'LOW' };
        }

        const response = await fetch(endpoint, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'x-goog-api-key': target.apiKey,
          },
          signal: controller.signal,
          body: JSON.stringify({
            system_instruction: { parts: [{ text: systemInstruction }] },
            contents: [{ role: 'user', parts: [{ text: userPrompt }] }],
            generationConfig,
          }),
        });

        if (!response.ok) {
          const errorText = await response.text().catch(() => '');
          const err = new Error(errorText || `HTTP ${response.status}`) as Error & { status?: number };
          err.status = response.status;
          throw err;
        }
        const json = await response.json();
        rawJson = extractGeminiRestText(json).trim();
      } else {
        const response = await fetch(`${target.baseUrl}/chat/completions`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${target.apiKey}`,
          },
          signal: controller.signal,
          body: JSON.stringify({
            model: target.model,
            messages: [
              { role: 'system', content: systemInstruction },
              { role: 'user', content: `${userPrompt} Return valid JSON only.` },
            ],
            max_tokens: 2200,
          }),
        });

        if (!response.ok) {
          const errorText = await response.text().catch(() => '');
          const err = new Error(errorText || `HTTP ${response.status}`) as Error & { status?: number };
          err.status = response.status;
          throw err;
        }
        const json = (await response.json()) as {
          choices?: Array<{ message?: { content?: string } }>;
        };
        rawJson = (json.choices?.[0]?.message?.content ?? '').trim();
      }

      const parsed = parseGeneratedAiQuizPayload(rawJson, check.data.count);
      if (!parsed.ok) {
        lastErr = new Error(parsed.error);
        continue;
      }

      return new Response(JSON.stringify({ quiz: parsed.quiz, generator: 'CMA AI Quiz Builder' }), {
        status: 200,
        headers: JSON_HEADERS,
      });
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

  const classified = classifyAiTutorError(lastErr, 'quiz');
  return new Response(JSON.stringify({ error: classified.message }), {
    status: classified.status,
    headers: JSON_HEADERS,
  });
}
