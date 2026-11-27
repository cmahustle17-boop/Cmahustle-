import test from 'node:test';
import assert from 'node:assert/strict';
import {
  computeReviewStats,
  filterReviewsByLevel,
  INITIAL_STUDENT_REVIEWS,
  mergeReviewsWithSeed,
  validateReviewInput,
  type StudentReviewRecord,
} from './reviews';

test('validateReviewInput requires reviewer name first, valid rating, and valid review text', () => {
  const missingName = validateReviewInput('   ', 'Great Foundation quizzes!', 5);
  assert.equal(missingName.ok, false);

  const symbolName = validateReviewInput('!!!', 'Great quizzes!', 5);
  assert.equal(symbolName.ok, false);

  const badRating = validateReviewInput('Siddhartha', 'Helpful PYQ set', 6);
  assert.equal(badRating.ok, false);

  const shortMsg = validateReviewInput('Siddhartha', 'ok', 4);
  assert.equal(shortMsg.ok, false);

  const valid = validateReviewInput('  Siddhartha   Verma  ', '  Foundation Paper 1 quizzes work great!  ', 5);
  assert.deepEqual(valid, {
    ok: true,
    authorName: 'Siddhartha Verma',
    message: 'Foundation Paper 1 quizzes work great!',
    rating: 5,
  });
});

test('computeReviewStats and filterReviewsByLevel summarize and filter open reviews accurately', () => {
  const sample: StudentReviewRecord[] = [
    {
      id: 'rev_1',
      authorName: 'Aarav',
      level: 'Foundation',
      rating: 5,
      message: 'System quiz mode makes revision very fast.',
      createdAtMs: 2000,
    },
    {
      id: 'rev_2',
      authorName: 'Meera',
      level: 'Intermediate',
      rating: 4,
      message: 'All MQPs and PYQs are neatly organized.',
      createdAtMs: 1000,
    },
  ];

  assert.deepEqual(computeReviewStats(sample), {
    totalReviews: 2,
    averageRating: 4.5,
  });
  assert.deepEqual(computeReviewStats([]), {
    totalReviews: 0,
    averageRating: 0,
  });
  assert.equal(filterReviewsByLevel(sample, 'All').length, 2);
  assert.equal(filterReviewsByLevel(sample, 'Foundation').length, 1);
  assert.equal(filterReviewsByLevel(sample, 'Intermediate').length, 1);
});

test('mergeReviewsWithSeed combines live reviews with initial student reviews newest-first', () => {
  const live: StudentReviewRecord[] = [
    {
      id: 'live_1',
      authorName: 'Siddhartha',
      level: 'Foundation',
      rating: 5,
      message: 'Newest student review goes to the top.',
      createdAtMs: Date.UTC(2026, 11, 1, 12, 0),
    },
    INITIAL_STUDENT_REVIEWS[0],
  ];

  const merged = mergeReviewsWithSeed(live);
  assert.equal(merged.length, INITIAL_STUDENT_REVIEWS.length + 1);
  assert.equal(merged[0].id, 'live_1');
});

