import test from 'node:test';
import assert from 'node:assert/strict';
import {
  applyLocalStatDelta,
  EMPTY_SITE_STATS,
  formatStatCount,
  isValidStatEventType,
  mergeRealSiteStats,
  normalizeFirestoreGlobalStats,
  normalizeSiteStats,
  sanitizeVisitorId,
  STAT_DISPLAY_OFFSET,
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

test('normalizeSiteStats and normalizeFirestoreGlobalStats clamp safely without fake baselines', () => {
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
  assert.deepEqual(normalizeFirestoreGlobalStats({ totalVisits: 24, totalQuizAttends: 19 }), {
    totalVisits: 24,
    totalQuizAttends: 19,
  });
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

test('mergeRealSiteStats combines baseline offset with real server and Firestore counts cleanly', () => {
  const baseServer = {
    uniqueVisitors: 3,
    siteOpens: 7,
    siteCloses: 2,
    quizOpens: 4,
    quizCloses: 1,
  };
  const baseFirestore = {
    totalVisits: 15,
    totalQuizAttends: 22,
  };
  const merged = mergeRealSiteStats(baseServer, baseFirestore);

  assert.equal(merged.uniqueVisitors, 3);
  assert.equal(merged.siteOpens, STAT_DISPLAY_OFFSET.siteOpens + 7 + 15);
  assert.equal(merged.quizOpens, STAT_DISPLAY_OFFSET.quizOpens + 4 + 22);

  const afterRealEvents = mergeRealSiteStats(
    { ...baseServer, siteOpens: baseServer.siteOpens + 1 },
    { ...baseFirestore, totalQuizAttends: baseFirestore.totalQuizAttends + 1 },
  );
  assert.equal(afterRealEvents.siteOpens, merged.siteOpens + 1);
  assert.equal(afterRealEvents.quizOpens, merged.quizOpens + 1);
});
