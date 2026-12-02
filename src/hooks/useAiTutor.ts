import { useCallback, useState } from 'react';
import type { StudyLevel } from '../data/syllabus';
import type { AiTutorMode, AiTutorTurn } from '../utils/aiTutor';

export interface AiChatMessage extends AiTutorTurn {
  id: string;
  paperLabel?: string;
  mode?: AiTutorMode;
  model?: string;
}

interface AskParams {
  question: string;
  level: StudyLevel;
  paperId: string | null;
  paperLabel: string;
  mode: AiTutorMode;
}

export function useAiTutor() {
  const [messages, setMessages] = useState<AiChatMessage[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const askQuestion = useCallback(
    async ({ question, level, paperId, paperLabel, mode }: AskParams): Promise<boolean> => {
      const trimmed = question.replace(/\s+/g, ' ').trim();
      if (trimmed.length < 3) {
        setError('Please enter a question of at least 3 characters.');
        return false;
      }

      setError(null);
      setLoading(true);

      const userTurn: AiChatMessage = {
        id: `u-${Date.now()}`,
        role: 'user',
        text: trimmed,
        paperLabel,
        mode,
      };

      const historyPayload: AiTutorTurn[] = messages.slice(-6).map((m) => ({
        role: m.role,
        text: m.text,
      }));
      while (historyPayload.length > 0 && historyPayload[0]?.role === 'model') {
        historyPayload.shift();
      }

      const modelMsgId = `m-${Date.now()}`;
      setMessages((prev) => [...prev, userTurn]);

      const controller = new AbortController();
      const timeoutId = window.setTimeout(() => controller.abort(), 35000);

      try {
        const res = await fetch('/api/ai-tutor', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Accept: 'text/event-stream, application/json',
          },
          signal: controller.signal,
          body: JSON.stringify({
            question: trimmed,
            level,
            paperId,
            mode,
            stream: true,
            history: historyPayload,
          }),
        });

        const contentType = res.headers.get('content-type') || '';

        if (res.ok && contentType.includes('text/event-stream') && res.body) {
          const reader = res.body.getReader();
          const decoder = new TextDecoder();
          let buffer = '';
          let accumulated = '';
          let resolvedModel: string | undefined;
          let streamError: string | null = null;
          let insertedModelBubble = false;

          const upsertModelBubble = (text: string, modelName?: string) => {
            setMessages((prev) => {
              const exists = prev.some((item) => item.id === modelMsgId);
              if (exists) {
                return prev.map((item) =>
                  item.id === modelMsgId ? { ...item, text, model: modelName ?? item.model } : item,
                );
              }
              return [
                ...prev,
                {
                  id: modelMsgId,
                  role: 'model',
                  text,
                  paperLabel,
                  mode,
                  model: modelName,
                },
              ];
            });
            insertedModelBubble = true;
          };

          const processEventBlock = (block: string) => {
            const lines = block.split(/\r?\n/);
            let eventName = 'message';
            const dataLines: string[] = [];
            for (const line of lines) {
              if (line.startsWith('event:')) {
                eventName = line.slice(6).trim();
              } else if (line.startsWith('data:')) {
                dataLines.push(line.slice(5).trim());
              }
            }
            if (dataLines.length === 0) return;

            let parsed: Record<string, unknown> | null = null;
            try {
              parsed = JSON.parse(dataLines.join('\n')) as Record<string, unknown>;
            } catch {
              return;
            }

            if (eventName === 'delta') {
              const delta = typeof parsed.text === 'string' ? parsed.text : '';
              const modelName = typeof parsed.model === 'string' ? parsed.model : undefined;
              if (modelName) resolvedModel = modelName;
              if (delta) {
                accumulated += delta;
                upsertModelBubble(accumulated, resolvedModel);
              }
            } else if (eventName === 'done') {
              const answer = typeof parsed.answer === 'string' ? parsed.answer.trim() : '';
              const modelName = typeof parsed.model === 'string' ? parsed.model : resolvedModel;
              if (answer) {
                accumulated = answer;
                upsertModelBubble(accumulated, modelName);
              }
            } else if (eventName === 'error') {
              streamError =
                typeof parsed.error === 'string'
                  ? parsed.error
                  : 'Unable to get an AI response right now.';
            }
          };

          while (true) {
            const { value, done } = await reader.read();
            if (done) break;
            buffer += decoder.decode(value, { stream: true });
            const blocks = buffer.split('\n\n');
            buffer = blocks.pop() ?? '';
            for (const block of blocks) {
              processEventBlock(block);
            }
          }
          if (buffer.trim()) {
            processEventBlock(buffer);
          }

          if (streamError && !accumulated.trim()) {
            setMessages((prev) =>
              prev.filter((item) => item.id !== userTurn.id && item.id !== modelMsgId),
            );
            setError(streamError);
            return false;
          }

          if (!accumulated.trim()) {
            setMessages((prev) =>
              prev.filter((item) => item.id !== userTurn.id && item.id !== modelMsgId),
            );
            setError('Received an empty response from the AI service. Please try again.');
            return false;
          }

          if (!insertedModelBubble) {
            upsertModelBubble(accumulated.trim(), resolvedModel);
          }
          return true;
        }

        const payload = contentType.includes('application/json')
          ? ((await res.json()) as { answer?: string; error?: string; model?: string })
          : null;

        if (!res.ok) {
          const message =
            payload?.error ||
            (res.status === 404 || res.status === 405
              ? 'CMA AI Tutor is temporarily unavailable. Please try again in a moment.'
              : 'Unable to reach CMA AI Tutor right now. Please try again in a moment.');
          setMessages((prev) => prev.filter((item) => item.id !== userTurn.id));
          setError(message);
          return false;
        }

        const answerText = typeof payload?.answer === 'string' ? payload.answer.trim() : '';
        if (!answerText) {
          setMessages((prev) => prev.filter((item) => item.id !== userTurn.id));
          setError('Received an empty response from the AI service. Please try again.');
          return false;
        }

        const modelTurn: AiChatMessage = {
          id: modelMsgId,
          role: 'model',
          text: answerText,
          paperLabel,
          mode,
          model: payload?.model,
        };

        setMessages((prev) => [...prev, modelTurn]);
        return true;
      } catch (err: unknown) {
        setMessages((prev) =>
          prev.filter((item) => item.id !== userTurn.id && item.id !== modelMsgId),
        );
        const aborted = err instanceof DOMException && err.name === 'AbortError';
        setError(
          aborted
            ? 'AI Tutor request timed out after 30 seconds. Please try a shorter question.'
            : 'Could not connect to the AI Tutor service. Check your connection and try again.',
        );
        return false;
      } finally {
        window.clearTimeout(timeoutId);
        setLoading(false);
      }
    },
    [messages],
  );

  const clearMessages = useCallback(() => {
    setMessages([]);
    setError(null);
  }, []);

  const clearError = useCallback(() => {
    setError(null);
  }, []);

  return {
    messages,
    loading,
    error,
    askQuestion,
    clearMessages,
    clearError,
  };
}
