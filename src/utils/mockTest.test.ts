import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {
  buildMockTestQuestions,
  extractQuestionsFromQuizHtml,
  formatExamClock,
  gradeMockTest,
  parseQuizMarkup,
} from './mockTest';

test('parseQuizMarkup extracts tables cleanly without leaving raw HTML tags', () => {
  const html =
    'Futura Ltd. had the following items:<div class="q-table-wrap"><table class="q-table"><thead><tr><th>Items</th><th class="num-col">₹ in Lakhs</th></tr></thead><tbody><tr><td>Securities Premium</td><td class="num-cell">80</td></tr><tr><td>Capital Reserve</td><td class="num-cell">60</td></tr></tbody></table></div>Reserves &amp; Surplus is ___.';

  const parsed = parseQuizMarkup(html);
  assert.equal(parsed.beforeText, 'Futura Ltd. had the following items:');
  assert.equal(parsed.afterText, 'Reserves & Surplus is ___.');
  assert.ok(parsed.table);
  assert.deepEqual(parsed.table.headers, ['Items', '₹ in Lakhs']);
  assert.equal(parsed.table.rows.length, 2);
  assert.deepEqual(parsed.table.rows[0], [
    { text: 'Securities Premium', numeric: false },
    { text: '80', numeric: true },
  ]);
  assert.equal(parsed.plainText.includes('<'), false);
});

test('extractQuestionsFromQuizHtml parses real repository quiz files cleanly', () => {
  const sampleFile = path.resolve(
    process.cwd(),
    'public/subjects/foundation/paper-1-business-laws/quizzes/business-communication-practice-set-i.html',
  );
  const html = fs.readFileSync(sampleFile, 'utf8');
  const questions = extractQuestionsFromQuizHtml(html, {
    title: 'Business Communication — Practice Set I',
    subSubject: 'Business Communication',
    category: 'Topic-Wise',
    file: 'sample.html',
  });

  assert.equal(questions.length, 23);
  assert.equal(questions[0]?.subSubject, 'Business Communication');
  assert.equal(questions[0]?.optionsHtml.length, 4);
  assert.equal(questions[0]?.answer, 0);
});

test('buildMockTestQuestions deduplicates prompts and caps to requested count', () => {
  const pool = [
    {
      uid: 'q1',
      questionHtml: '[Paper 7 · June 2026] What is GST Section 17(5)?',
      optionsHtml: ['A', 'B', 'C', 'D'],
      answer: 0,
      explanationHtml: 'Blocked credit',
      subSubject: 'Indirect Taxation',
      topic: 'GST',
      sourceTitle: 'Set 1',
      category: 'PYQs',
    },
    {
      uid: 'q1-dup',
      questionHtml: '[Paper 7 · Dec 2025] What is GST Section 17(5)?',
      optionsHtml: ['A', 'B', 'C', 'D'],
      answer: 0,
      explanationHtml: 'Blocked credit',
      subSubject: 'Indirect Taxation',
      topic: 'GST',
      sourceTitle: 'Set 2',
      category: 'MQPs',
    },
    {
      uid: 'q2',
      questionHtml: 'Section 6 of Income Tax covers?',
      optionsHtml: ['A', 'B', 'C', 'D'],
      answer: 1,
      explanationHtml: 'Residential status',
      subSubject: 'Direct Taxation',
      topic: 'Direct Tax',
      sourceTitle: 'Set 1',
      category: 'PYQs',
    },
  ];

  const selected = buildMockTestQuestions(pool, 5, () => 0.42);
  assert.equal(selected.length, 2);
});

test('gradeMockTest computes standard & negative marking plus sub-subject breakdown', () => {
  const qs = [
    {
      uid: '1',
      questionHtml: 'Q1',
      optionsHtml: ['A', 'B', 'C', 'D'],
      answer: 0,
      explanationHtml: '',
      subSubject: 'Business Laws',
      topic: 'Laws',
      sourceTitle: 'S1',
      category: 'Topic-Wise',
    },
    {
      uid: '2',
      questionHtml: 'Q2',
      optionsHtml: ['A', 'B', 'C', 'D'],
      answer: 1,
      explanationHtml: '',
      subSubject: 'Business Laws',
      topic: 'Laws',
      sourceTitle: 'S1',
      category: 'Topic-Wise',
    },
    {
      uid: '3',
      questionHtml: 'Q3',
      optionsHtml: ['A', 'B', 'C', 'D'],
      answer: 2,
      explanationHtml: '',
      subSubject: 'Business Communication',
      topic: 'Comm',
      sourceTitle: 'S2',
      category: 'Topic-Wise',
    },
  ];

  const negResult = gradeMockTest(qs, [0, 3, null], [false, true, false], true, 125);
  assert.equal(negResult.correct, 1);
  assert.equal(negResult.wrong, 1);
  assert.equal(negResult.skipped, 1);
  assert.equal(negResult.markedCount, 1);
  assert.equal(negResult.netScore, 0.75);
  assert.equal(negResult.accuracyPct, 50);
  assert.equal(negResult.subSubjectBreakdown.length, 2);

  assert.equal(formatExamClock(5400), '01:30:00');
  assert.equal(formatExamClock(95), '01:35');
});
