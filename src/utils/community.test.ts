import test from 'node:test';
import assert from 'node:assert/strict';
import {
  computeCommunityOverview,
  computeUpdatedLeaderboardStats,
  parseInlineScoreText,
  parseOfflineQuizValues,
  rankLeaderboardEntries,
  sanitizeDisplayName,
  validateFeedbackInput,
  type LeaderboardEntryRecord,
  type StudentFeedbackRecord,
} from './community';

const makeEntry = (overrides: Partial<LeaderboardEntryRecord>): LeaderboardEntryRecord => ({
  uid: 'u1',
  displayName: 'Aarav Sharma',
  level: 'Foundation',
  quizzesAttended: 1,
  totalCorrect: 80,
  totalQuestions: 100,
  totalPoints: 80,
  averageScorePct: 80,
  bestScorePct: 80,
  lastQuizTitle: 'Paper 1 Quiz',
  lastScoreLabel: '80 / 100 (80%)',
  isPublic: true,
  createdAtMs: 1000,
  updatedAtMs: 2000,
  ...overrides,
});

test('rankLeaderboardEntries sorts by totalPoints, averageScorePct, bestScorePct, and filters by level', () => {
  const entries = [
    makeEntry({ uid: 'u1', displayName: 'Riya', level: 'Foundation', totalPoints: 180, averageScorePct: 90 }),
    makeEntry({ uid: 'u2', displayName: 'Kabir', level: 'Intermediate', totalPoints: 210, averageScorePct: 70 }),
    makeEntry({ uid: 'u3', displayName: 'Meera', level: 'Foundation', totalPoints: 180, averageScorePct: 92 }),
  ];

  const allRanked = rankLeaderboardEntries(entries, 'All');
  assert.deepEqual(
    allRanked.map((e) => e.uid),
    ['u2', 'u3', 'u1'],
  );

  const foundationOnly = rankLeaderboardEntries(entries, 'Foundation');
  assert.deepEqual(
    foundationOnly.map((e) => e.uid),
    ['u3', 'u1'],
  );
});

test('computeUpdatedLeaderboardStats accumulates points, averages, and best percentage', () => {
  const initial = computeUpdatedLeaderboardStats(null, {
    correct: 75,
    wrong: 20,
    skipped: 5,
    totalQuestions: 100,
    score: 70,
    percentage: 70,
    quizTitle: 'ICA Practice Set',
  });

  assert.equal(initial.quizzesAttended, 1);
  assert.equal(initial.totalPoints, 70);
  assert.equal(initial.averageScorePct, 70);
  assert.equal(initial.bestScorePct, 70);
  assert.equal(initial.lastScoreLabel, '70 / 100 (70%)');

  const second = computeUpdatedLeaderboardStats(initial, {
    correct: 90,
    wrong: 10,
    skipped: 0,
    totalQuestions: 100,
    score: 90,
    percentage: 90,
    quizTitle: 'SOGA Revision',
  });

  assert.equal(second.quizzesAttended, 2);
  assert.equal(second.totalCorrect, 165);
  assert.equal(second.totalQuestions, 200);
  assert.equal(second.totalPoints, 160);
  assert.equal(second.averageScorePct, 80);
  assert.equal(second.bestScorePct, 90);
});

test('validateFeedbackInput enforces rating 1-5 and message length 3-500', () => {
  assert.equal(validateFeedbackInput('Great quizzes!', 5).ok, true);
  assert.equal(validateFeedbackInput('ok', 5).ok, false);
  assert.equal(validateFeedbackInput('a'.repeat(501), 4).ok, false);
  assert.equal(validateFeedbackInput('Helpful notes', 0).ok, false);
  assert.equal(validateFeedbackInput('Helpful notes', 6).ok, false);
});

test('parseOfflineQuizValues extracts positive and negative marking quiz results', () => {
  const parsed = parseOfflineQuizValues({
    correctText: '82',
    wrongText: '12',
    skippedText: '6',
    scoreLineText: 'Score: 79 / 100',
    scorePctText: '79%',
  });

  assert.deepEqual(parsed, {
    correct: 82,
    wrong: 12,
    skipped: 6,
    totalQuestions: 100,
    score: 79,
    percentage: 79,
  });
});

test('parseInlineScoreText parses Foundation Accounts inline quiz score string', () => {
  const parsed = parseInlineScoreText('Score: 4 / 5 (5 answered)');
  assert.deepEqual(parsed, {
    correct: 4,
    wrong: 1,
    skipped: 0,
    totalQuestions: 5,
    score: 4,
    percentage: 80,
  });

  assert.equal(parseInlineScoreText('Score: 0 / 5 (0 answered)'), null);
});

test('computeCommunityOverview computes aggregate counts and rating average cleanly', () => {
  const leaderboard = [
    makeEntry({ uid: 'u1', quizzesAttended: 3 }),
    makeEntry({ uid: 'u2', quizzesAttended: 2 }),
  ];
  const feedbacks: StudentFeedbackRecord[] = [
    {
      id: 'f1',
      uid: 'u1',
      authorName: 'Aarav',
      level: 'Foundation',
      rating: 5,
      message: 'Very useful!',
      isPublic: true,
      createdAtMs: 1,
      updatedAtMs: 1,
    },
    {
      id: 'f2',
      uid: 'u2',
      authorName: 'Diya',
      level: 'Intermediate',
      rating: 4,
      message: 'Clean layout.',
      isPublic: true,
      createdAtMs: 2,
      updatedAtMs: 2,
    },
  ];

  const stats = computeCommunityOverview(leaderboard, feedbacks, 14, 5);
  assert.deepEqual(stats, {
    totalStudents: 2,
    totalVisits: 14,
    totalAttempts: 5,
    totalFeedbacks: 2,
    averageRating: 4.5,
  });
});

test('sanitizeDisplayName falls back safely to email local part or default label', () => {
  assert.equal(sanitizeDisplayName('  Rishi Hada ', 'rishi@example.com'), 'Rishi Hada');
  assert.equal(sanitizeDisplayName('', 'student.cma@example.com'), 'student.cma');
  assert.equal(sanitizeDisplayName(null, null), 'CMA Student');
});
