import assert from 'node:assert/strict';
import test from 'node:test';
import {
  AI_QUICK_PROMPTS,
  buildAiProviderTargets,
  buildCmaConversationContents,
  buildCmaTutorSystemInstruction,
  classifyAiTutorError,
  cleanFormulaLine,
  getAiMissingKeyMessage,
  isRetryableGeminiModelError,
  parseOpenAiCompatibleDelta,
  validateAiTutorInput,
} from './aiTutor.ts';

test('cleanFormulaLine turns basic LaTeX formulas into readable Unicode text', () => {
  const cleaned = cleanFormulaLine('$$\\text{EOQ} = \\sqrt{\\frac{2 \\times A \\times O}{C}}$$');
  assert.equal(cleaned, 'EOQ = √((2 × A × O) / (C))');
});

test('validateAiTutorInput rejects empty or too-short questions', () => {
  const empty = validateAiTutorInput({ question: '   ' });
  assert.equal(empty.ok, false);

  const tooShort = validateAiTutorInput({ question: 'hi' });
  assert.equal(tooShort.ok, false);

  const nonObject = validateAiTutorInput(null);
  assert.equal(nonObject.ok, false);
});

test('validateAiTutorInput rejects overly long questions above 800 chars', () => {
  const longText = 'a'.repeat(805);
  const res = validateAiTutorInput({ question: longText });
  assert.equal(res.ok, false);
});

test('validateAiTutorInput normalizes level, paperId allowlist, mode, and history', () => {
  const res = validateAiTutorInput({
    question: '   What is   EOQ formula? ',
    level: 'Intermediate',
    paperId: 'paper-8',
    mode: 'formula_help',
    history: [
      { role: 'user', text: 'First question' },
      { role: 'system', text: 'Should be ignored/coerced cleanly' },
      { role: 'model', text: 'Model answer' },
      { role: 'user', text: '' },
    ],
  });

  assert.equal(res.ok, true);
  if (!res.ok) return;

  assert.equal(res.data.question, 'What is EOQ formula?');
  assert.equal(res.data.level, 'Intermediate');
  assert.equal(res.data.paperId, 'paper-8');
  assert.ok(res.data.paperLabel.includes('Paper 8'));
  assert.equal(res.data.mode, 'formula_help');
  assert.equal(res.data.history.length, 2);
  assert.equal(res.data.history[1]?.role, 'model');
});

test('validateAiTutorInput falls back cleanly for unknown paperId or mode', () => {
  const res = validateAiTutorInput({
    question: 'Explain consideration under Contract Act',
    level: 'UnknownLevel',
    paperId: 'paper-999',
    mode: 'hacked_mode',
  });

  assert.equal(res.ok, true);
  if (!res.ok) return;

  assert.equal(res.data.level, 'Foundation');
  assert.equal(res.data.paperId, null);
  assert.equal(res.data.paperLabel, 'Foundation (All Papers)');
  assert.equal(res.data.mode, 'doubt');
});

test('buildCmaTutorSystemInstruction enforces CMA Hustle Chatbot identity and paper context', () => {
  const checked = validateAiTutorInput({
    question: 'Explain Section 17(5) blocked credit',
    level: 'Intermediate',
    paperId: 'paper-7',
    mode: 'mcq_explain',
    history: [{ role: 'user', text: 'What is ITC?' }],
  });

  assert.equal(checked.ok, true);
  if (!checked.ok) return;

  const instruction = buildCmaTutorSystemInstruction(checked.data);
  assert.ok(instruction.includes('CMA Hustle Chatbot'));
  assert.ok(instruction.includes('Paper 7'));
  assert.ok(instruction.includes('mcq_explain'));

  const contents = buildCmaConversationContents(checked.data);
  assert.equal(contents.length, 2);
  assert.equal(contents[0]?.parts[0]?.text, 'What is ITC?');
  assert.equal(contents[1]?.role, 'user');
  assert.equal(contents[1]?.parts[0]?.text, 'Explain Section 17(5) blocked credit');
});

test('AI_QUICK_PROMPTS all pass validation', () => {
  for (const prompt of AI_QUICK_PROMPTS) {
    const res = validateAiTutorInput({
      question: prompt.question,
      level: prompt.level,
      paperId: prompt.paperId,
      mode: prompt.mode,
    });
    assert.equal(res.ok, true, `Quick prompt ${prompt.id} failed validation`);
  }
});

test('classifyAiTutorError maps Gemini status codes accurately without false 429 matches on generateContent', () => {
  const badRequest = classifyAiTutorError({
    status: 400,
    message: 'models/foo is not supported for generateContent',
  });
  assert.equal(badRequest.status, 400);

  const authErr = classifyAiTutorError({ status: 403, message: 'PERMISSION_DENIED' });
  assert.equal(authErr.status, 403);
  assert.ok(authErr.message.includes('GEMINI_API_KEY'));

  const rateErr = classifyAiTutorError({ status: 429, message: 'RESOURCE_EXHAUSTED' });
  assert.equal(rateErr.status, 429);

  assert.ok(getAiMissingKeyMessage('tutor').includes('Settings > Secrets'));
  assert.ok(getAiMissingKeyMessage('quiz').includes('CMA AI Quiz Generator'));

  assert.equal(isRetryableGeminiModelError({ status: 429, message: 'RESOURCE_EXHAUSTED' }), true);
  assert.equal(isRetryableGeminiModelError({ status: 403, message: 'PERMISSION_DENIED' }), true);
  assert.equal(isRetryableGeminiModelError({ status: 400, message: 'thinkingLevel unsupported' }), true);
  assert.equal(
    isRetryableGeminiModelError({ name: 'AbortError', message: 'The operation was aborted' }),
    true,
  );
});

test('buildAiProviderTargets orders Gemini hydrogen then flash-lite, backup Gemini, ChatGPT, Groq, and OpenRouter while ignoring placeholders', () => {
  const targets = buildAiProviderTargets({
    GEMINI_API_KEY: 'MY_GEMINI_API_KEY',
    OPENAI_API_KEY: 'sk-test-openai',
    GROQ_API_KEY: 'gsk-test-groq',
  });
  assert.equal(targets.length, 2);
  assert.equal(targets[0]?.kind, 'openai_compatible');
  assert.equal(targets[0]?.model, 'gpt-4o-mini');
  assert.equal(targets[1]?.providerLabel, 'groq');

  const fullTargets = buildAiProviderTargets({
    GEMINI_API_KEY: 'AIzaTestPrimary',
    GEMINI_API_KEY_BACKUP: 'AIzaTestBackup',
    OPENAI_API_KEY: 'sk-test-openai',
  });
  assert.deepEqual(
    fullTargets.map((t) => t.id),
    [
      'gemini-primary-hydrogen',
      'gemini-primary-flash-lite',
      'gemini-backup-hydrogen',
      'gemini-backup-flash-lite',
      'openai-chatgpt',
    ],
  );
});

test('buildAiProviderTargets strips accidental quotes and supports GEMINI_API_KEYS, GOOGLE_GEMINI_API_KEY & API_KEY fallbacks', () => {
  const targets = buildAiProviderTargets({
    GOOGLE_GEMINI_API_KEY: '"AIzaQuotedPrimary"',
    GEMINI_API_KEYS: 'AIzaCsvOne, AIzaCsvTwo',
    API_KEY: 'AIzaAltKey',
  });
  assert.equal(targets[0]?.apiKey, 'AIzaCsvOne');
  assert.deepEqual(
    targets.map((t) => t.id),
    [
      'gemini-primary-hydrogen',
      'gemini-primary-flash-lite',
      'gemini-alt-0-hydrogen',
      'gemini-alt-0-flash-lite',
      'gemini-alt-1-hydrogen',
      'gemini-alt-1-flash-lite',
      'gemini-alt-2-hydrogen',
      'gemini-alt-2-flash-lite',
    ],
  );

  const busyErr = classifyAiTutorError({ status: 503, message: 'UNAVAILABLE high demand' });
  assert.equal(busyErr.status, 503);
});

test('parseOpenAiCompatibleDelta extracts streamed delta text and ignores [DONE]', () => {
  assert.equal(
    parseOpenAiCompatibleDelta('{"choices":[{"delta":{"content":"EOQ = "}}]}'),
    'EOQ = ',
  );
  assert.equal(parseOpenAiCompatibleDelta('[DONE]'), '');
  assert.equal(parseOpenAiCompatibleDelta('not-json'), '');
});
