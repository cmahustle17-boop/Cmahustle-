import assert from 'node:assert/strict';
import test from 'node:test';
import {
  buildExamMilestoneAlerts,
  buildWhatsAppExamBriefUrl,
  buildWhatsAppFormulaUrl,
  createDefaultReminderPrefs,
  isReminderDueNow,
  normalizeReminderPrefs,
  pickFormulaRecallCard,
} from './studyReminders';

test('normalizeReminderPrefs sanitizes invalid studyTime and preserves valid settings', () => {
  const defaults = createDefaultReminderPrefs();
  assert.equal(defaults.studyTime, '20:00');

  const sanitized = normalizeReminderPrefs({
    enabled: true,
    studyTime: '99:99',
    dailyFormulaRecall: false,
    lastTriggeredDate: 'invalid',
  });
  assert.equal(sanitized.enabled, true);
  assert.equal(sanitized.studyTime, '20:00');
  assert.equal(sanitized.dailyFormulaRecall, false);
  assert.equal(sanitized.lastTriggeredDate, null);

  const valid = normalizeReminderPrefs({
    enabled: true,
    studyTime: '07:30',
    lastTriggeredDate: '2026-12-05',
  });
  assert.equal(valid.studyTime, '07:30');
  assert.equal(valid.lastTriggeredDate, '2026-12-05');
});

test('isReminderDueNow respects enabled flag, schedule time, and same-day trigger deduplication', () => {
  const localMorning = new Date(2026, 11, 5, 8, 15, 0).getTime();
  const localEvening = new Date(2026, 11, 5, 21, 5, 0).getTime();

  const prefs = {
    ...createDefaultReminderPrefs(),
    enabled: true,
    studyTime: '20:00',
  };

  assert.equal(isReminderDueNow(prefs, localMorning), false);
  assert.equal(isReminderDueNow(prefs, localEvening), true);
  assert.equal(
    isReminderDueNow({ ...prefs, lastTriggeredDate: '2026-12-05' }, localEvening),
    false,
  );
  assert.equal(isReminderDueNow({ ...prefs, enabled: false }, localEvening), false);
});

test('pickFormulaRecallCard selects level-matched cards deterministically and cycles with offset', () => {
  const fnd1 = pickFormulaRecallCard('Foundation', '2026-12-05', 0);
  const fnd2 = pickFormulaRecallCard('Foundation', '2026-12-05', 0);
  const fndNext = pickFormulaRecallCard('Foundation', '2026-12-05', 1);
  const inter = pickFormulaRecallCard('Intermediate', '2026-12-05', 0);

  assert.equal(fnd1.id, fnd2.id);
  assert.equal(fnd1.level, 'Foundation');
  assert.notEqual(fnd1.id, fndNext.id);
  assert.equal(inter.level, 'Intermediate');
});

test('buildExamMilestoneAlerts and WhatsApp URL builders produce valid structured outputs', () => {
  const countdown = {
    targetIsoDate: '2026-12-18',
    targetDateLabel: '18 Dec 2026',
    days: 13,
    hours: 4,
    minutes: 20,
    seconds: 10,
    status: 'upcoming' as const,
  };

  const alerts = buildExamMilestoneAlerts(countdown, 'Intermediate', 1, 3);
  assert.equal(alerts.length, 2);
  assert.equal(alerts[0]?.urgency, 'high');

  const recallCard = pickFormulaRecallCard('Intermediate', '2026-12-05', 0);
  const formulaUrl = buildWhatsAppFormulaUrl(
    recallCard,
    'https://ais-dev-long-preview-host.asia-southeast1.run.app/',
  );
  assert.ok(formulaUrl.startsWith('https://wa.me/?text='));
  const decodedFormula = decodeURIComponent(formulaUrl);
  assert.ok(decodedFormula.includes(recallCard.title));
  assert.ok(decodedFormula.includes('https://cmahustle.pages.dev'));
  assert.equal(decodedFormula.includes('run.app'), false);

  const briefUrl = buildWhatsAppExamBriefUrl(countdown, 3, 1, 'Intermediate');
  const decodedBrief = decodeURIComponent(briefUrl);
  assert.ok(decodedBrief.includes('Countdown: *13 Days Left* (18 Dec 2026)'));
  assert.ok(decodedBrief.includes('Today\'s Goal: *1/3 quizzes done*'));
});
