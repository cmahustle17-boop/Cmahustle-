import test from 'node:test';
import assert from 'node:assert/strict';
import {
  applyLocalStatDelta,
  BASELINE_SITE_STATS,
  EMPTY_SITE_STATS,
  formatStatCount,
  isValidStatEventType,
  normalizeSiteStats,
  sanitizeVisitorId,
  withBaselineSiteStats,
} from './stats';

test('sanitizeVisitorId accepts valid visitor tokens and rejects unsafe or short values', () => {
  assert.equal(sanitizeVisitorId('vis_1234abcd5678'), 'vis_1234abcd5678');
  assert.equal(sanitizeVisitorId('  abc-123-xyz-9  '), 'abc-123-xyz-9');
  assert.equal(sanitizeVisitorId('short'), '');
  assert.equal(sanitizeVisitorId('bad id with spaces!'), '');
  assert.equal(sanitizeVisitorId(null), '');
});

test('isValidStatEventType accepts only valid activity event types', () => {
  assert.equal(isValidStatEventType('site_close'), true);
  assert.equal(isValidStatEventType('quiz_open'), true);
  assert.equal(isValidStatEventType('quiz_close'), true);
  assert.equal(isValidStatEventType('arbitrary_key'), false);
  assert.equal(isValidStatEventType(''), false);
});

test('normalizeSiteStats clamps negative or malformed numbers safely', () => {
  assert.deepEqual(
    normalizeSiteStats({
      uniqueVisitors: 12.8,
      siteOpens: -4,
      siteCloses: '7',
      quizOpens: null,
      quizCloses: 3,
    }),
    {
      uniqueVisitors: 12,
      siteOpens: 0,
      siteCloses: 7,
      quizOpens: 0,
      quizCloses: 3,
    },
  );
  assert.deepEqual(normalizeSiteStats(null), EMPTY_SITE_STATS);
});

test('applyLocalStatDelta increments each counter accurately', () => {
  let state = { ...EMPTY_SITE_STATS };
  state = applyLocalStatDelta(state, 'site_open', true);
  state = applyLocalStatDelta(state, 'site_open', false);
  state = applyLocalStatDelta(state, 'quiz_open');
  state = applyLocalStatDelta(state, 'quiz_close');
  state = applyLocalStatDelta(state, 'site_close');

  assert.deepEqual(state, {
    uniqueVisitors: 1,
    siteOpens: 2,
    siteCloses: 1,
    quizOpens: 1,
    quizCloses: 1,
  });
  assert.equal(formatStatCount(1250), '1,250');
});

test('withBaselineSiteStats adds baseline counts to live deltas cleanly', () => {
  const merged = withBaselineSiteStats({
    uniqueVisitors: 3,
    siteOpens: 5,
    siteCloses: 2,
    quizOpens: 7,
    quizCloses: 4,
  });

  assert.equal(merged.uniqueVisitors, BASELINE_SITE_STATS.uniqueVisitors + 3);
  assert.equal(merged.quizOpens, BASELINE_SITE_STATS.quizOpens + 7);
});

