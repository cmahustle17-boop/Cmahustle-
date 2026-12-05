import assert from 'node:assert/strict';
import test from 'node:test';
import {
  buildReferralInviteUrl,
  buildWhatsAppReferralText,
  buildWhatsAppReferralUrl,
  createDefaultGrowthState,
  deriveReferralCode,
  evaluateGrowthBadges,
  isExemptionPlaybookUnlocked,
  normalizeGrowthState,
  parseIncomingReferralCode,
  resolveShareBaseUrl,
} from './growthAndBadges';

test('deriveReferralCode generates deterministic valid CMA referral codes', () => {
  const c1 = deriveReferralCode('Rishi Hada');
  const c2 = deriveReferralCode('Rishi Hada');
  assert.equal(c1, c2);
  assert.match(c1, /^CMA-[A-Z0-9]{6,8}$/);
});

test('parseIncomingReferralCode extracts valid ?r= and ?ref= from search or hash queries', () => {
  assert.equal(parseIncomingReferralCode('?r=cma-rish412', ''), 'CMA-RISH412');
  assert.equal(parseIncomingReferralCode('?ref=cma-rish412', ''), 'CMA-RISH412');
  assert.equal(parseIncomingReferralCode('', '#/reviews?ref=CMA-AB123'), 'CMA-AB123');
  assert.equal(parseIncomingReferralCode('?ref=invalid!!', ''), null);
});

test('evaluateGrowthBadges and isExemptionPlaybookUnlocked compute thresholds accurately', () => {
  const badges = evaluateGrowthBadges({
    quizzesCompleted: 3,
    bestScorePct: 68,
    cardsRevised: 5,
    sharesCount: 1,
    downloadsCount: 0,
  });

  const unlockedIds = badges.filter((b) => b.unlocked).map((b) => b.id);
  assert.deepEqual(unlockedIds, [
    'first-step',
    'exemption-contender',
    'formula-master',
    'squad-captain',
  ]);

  const baseState = createDefaultGrowthState();
  assert.equal(isExemptionPlaybookUnlocked(baseState, 0), false);
  assert.equal(isExemptionPlaybookUnlocked(baseState, 3), true);
  assert.equal(
    isExemptionPlaybookUnlocked({ ...baseState, sharesCount: 1 }, 0),
    true,
  );
});

test('normalizeGrowthState and short referral invite URL helpers work cleanly', () => {
  const normalized = normalizeGrowthState({
    sharesCount: 2.4,
    downloadsCount: -3,
    invitedByCode: 'CMA-TEST999',
    interestedPackIds: ['pro-full-mocks', 'pro-full-mocks', ''],
  });

  assert.equal(normalized.sharesCount, 2);
  assert.equal(normalized.downloadsCount, 0);
  assert.equal(normalized.invitedByCode, 'CMA-TEST999');
  assert.deepEqual(normalized.interestedPackIds, ['pro-full-mocks']);

  assert.equal(
    resolveShareBaseUrl('https://ais-dev-adabsxl65lepxdbeznr2ph-779734793532.asia-southeast1.run.app'),
    'https://cmahustle.pages.dev',
  );
  assert.equal(resolveShareBaseUrl('https://cmahustle.in/'), 'https://cmahustle.in');

  const url = buildReferralInviteUrl('https://cmahustle.pages.dev/', 'CMA-RISH123');
  assert.equal(url, 'https://cmahustle.pages.dev/?r=CMA-RISH123');

  const msg = buildWhatsAppReferralText(url, 'CMA-RISH123', 'Rishi', 76, 'Intermediate');
  assert.ok(msg.includes('*CMA Hustle · Score Card*'));
  assert.ok(msg.includes('Best Score: *76%* (Exemption Zone)'));
  assert.ok(msg.includes('https://cmahustle.pages.dev/?r=CMA-RISH123'));

  const waUrl = buildWhatsAppReferralUrl(url, 'CMA-RISH123', 'Rishi', 76, 'Intermediate');
  assert.ok(decodeURIComponent(waUrl).includes('76%'));
  assert.ok(decodeURIComponent(waUrl).includes('CMA-RISH123'));
});
