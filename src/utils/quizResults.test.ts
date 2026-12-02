import test from 'node:test';
import assert from 'node:assert/strict';
import {
  computeNextLeaderboardStats,
  filterLeaderboardByLevel,
  parseQuizResultDomValues,
  sanitizeStudentDisplayName,
  sortLeaderboardEntries,
} from './quizResults';

test('parseQuizResultDomValues parses quiz result metrics and clamps safely', () => {
  const parsed = parseQuizResultDomValues({
    correctText: '18',
    wrongText: '4',
    skippedText: '3',
    scoreLineText: 'Score: 17 / 25',
    scorePctText: '68%',
  });

  assert.deepEqual(parsed, {
    correct: 18,
    wrong: 4,
    skipped: 3,
    totalQuestions: 25,
    score: 17,
    percentage: 68,
  });

  assert.equal(
    parseQuizResultDomValues({ correctText: '0', wrongText: '0', skippedText: '0' }),
    null,
  );
});

test('computeNextLeaderboardStats accumulates quizzesAttended, totals, avg, and best score', () => {
  const first = computeNextLeaderboardStats(
    {
      quizzesAttended: 0,
      totalCorrect: 0,
      totalQuestions: 0,
      totalPoints: 0,
      bestScorePct: 0,
    },
    {
      correct: 16,
      wrong: 4,
      skipped: 0,
      totalQuestions: 20,
      score: 16,
      percentage: 80,
    },
    'Module 1: Contract Act',
  );

  assert.equal(first.quizzesAttended, 1);
  assert.equal(first.totalCorrect, 16);
  assert.equal(first.totalQuestions, 20);
  assert.equal(first.averageScorePct, 80);
  assert.equal(first.bestScorePct, 80);
  assert.equal(first.lastScoreLabel, '16 / 20');

  const second = computeNextLeaderboardStats(
    first,
    {
      correct: 15,
      wrong: 5,
      skipped: 0,
      totalQuestions: 20,
      score: 14,
      percentage: 70,
    },
    'Module 2: Sale of Goods',
  );

  assert.equal(second.quizzesAttended, 2);
  assert.equal(second.totalCorrect, 31);
  assert.equal(second.totalQuestions, 40);
  assert.equal(second.totalPoints, 30);
  assert.equal(second.averageScorePct, 75);
  assert.equal(second.bestScorePct, 80);
  assert.equal(second.lastQuizTitle, 'Module 2: Sale of Goods');
});

test('sortLeaderboardEntries filters 0-quiz entries and ranks by totalPoints, avgPct, then quizzesAttended', () => {
  const sorted = sortLeaderboardEntries([
    {
      uid: 'u0',
      displayName: 'Zero User',
      level: 'Foundation',
      quizzesAttended: 0,
      totalPoints: 0,
      averageScorePct: 0,
      bestScorePct: 0,
    },
    {
      uid: 'u1',
      displayName: 'Aman',
      level: 'Foundation',
      quizzesAttended: 2,
      totalPoints: 40,
      averageScorePct: 80,
      bestScorePct: 85,
    },
    {
      uid: 'u2',
      displayName: 'Rishi',
      level: 'Intermediate',
      quizzesAttended: 3,
      totalPoints: 65,
      averageScorePct: 78,
      bestScorePct: 90,
    },
    {
      uid: 'u3',
      displayName: 'Neha',
      level: 'Intermediate',
      quizzesAttended: 2,
      totalPoints: 40,
      averageScorePct: 90,
      bestScorePct: 95,
    },
  ]);

  assert.deepEqual(
    sorted.map((s) => s.uid),
    ['u2', 'u3', 'u1'],
  );
  assert.equal(filterLeaderboardByLevel(sorted, 'Foundation').length, 1);
  assert.equal(filterLeaderboardByLevel(sorted, 'Intermediate').length, 2);
  assert.equal(filterLeaderboardByLevel(sorted, 'All').length, 3);
});

test('sanitizeStudentDisplayName normalizes whitespace and respects max length', () => {
  assert.equal(sanitizeStudentDisplayName('  Rishi   Hada  '), 'Rishi Hada');
  assert.equal(sanitizeStudentDisplayName('   ', 'Fallback Student'), 'Fallback Student');
  assert.equal(sanitizeStudentDisplayName('A'.repeat(120)).length, 80);
});

