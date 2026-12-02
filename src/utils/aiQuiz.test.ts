import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildAiQuizSystemInstruction,
  parseGeneratedAiQuizPayload,
  validateAiQuizRequest,
} from './aiQuiz';

test('validateAiQuizRequest validates topic, paper, mode, and question count', () => {
  const bad = validateAiQuizRequest({ topic: 'ab' });
  assert.equal(bad.ok, false);

  const ok = validateAiQuizRequest({
    level: 'Intermediate',
    paperId: 'paper-7',
    topic: 'GST Section 17(5) Blocked Credit',
    mode: 'case_study',
    count: 10,
    difficulty: 'exam',
  });
  assert.equal(ok.ok, true);
  if (ok.ok) {
    assert.equal(ok.data.count, 10);
    assert.equal(ok.data.mode, 'case_study');
    assert.ok(ok.data.paperLabel.includes('Paper 7'));
    const sys = buildAiQuizSystemInstruction(ok.data);
    assert.ok(sys.includes('caseScenario'));
    assert.ok(sys.includes('10'));
  }
});

test('parseGeneratedAiQuizPayload parses fenced JSON and strips option prefixes & LaTeX', () => {
  const raw = `\`\`\`json
{
  "title": "Section 17(5) Blocked Credit Case Study",
  "caseScenario": "ABC Pvt Ltd bought a delivery truck for ₹12,00,000 + GST.",
  "questions": [
    {
      "question": "What is the ITC eligibility for $\\\\frac{100}{2}$% business transport truck?",
      "options": ["A) 100% eligible", "B) Blocked u/s 17(5)", "C) 50% only", "D) Exempt"],
      "correctIndex": 0,
      "explanation": "Goods transport motor vehicles are eligible for full ITC."
    }
  ]
}
\`\`\``;

  const parsed = parseGeneratedAiQuizPayload(raw, 5);
  assert.equal(parsed.ok, true);
  if (parsed.ok) {
    assert.equal(parsed.quiz.title, 'Section 17(5) Blocked Credit Case Study');
    assert.equal(parsed.quiz.questions.length, 1);
    assert.equal(parsed.quiz.questions[0]?.options[0], '100% eligible');
    assert.equal(parsed.quiz.questions[0]?.correctIndex, 0);
  }
});
