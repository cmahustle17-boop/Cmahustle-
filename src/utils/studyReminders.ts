import { REVISION_CARDS, type RevisionCardItem } from '../data/revisionCards';
import type { StudyLevel } from '../data/syllabus';
import { resolveShareBaseUrl } from './growthAndBadges';
import { getLocalDateKey, type CountdownBreakdown } from './studyPlanner';

export const STUDY_REMINDERS_STORAGE_KEY = 'cma_hustle_study_reminders_v1';

export interface StudyReminderPrefs {
  enabled: boolean;
  studyTime: string;
  dailyFormulaRecall: boolean;
  icmaiExamAlerts: boolean;
  whatsappDigestEnabled: boolean;
  lastTriggeredDate: string | null;
  snoozedUntilDate: string | null;
}

export interface ExamMilestoneAlert {
  id: string;
  title: string;
  summary: string;
  urgency: 'high' | 'medium' | 'normal';
  actionType: 'mock-test' | 'notices' | 'cards';
  actionLabel: string;
}

export type BrowserNotificationSupportState =
  | 'granted'
  | 'denied'
  | 'default'
  | 'unsupported';

const TIME_PATTERN = /^([01]\d|2[0-3]):([0-5]\d)$/;

export function createDefaultReminderPrefs(): StudyReminderPrefs {
  return {
    enabled: false,
    studyTime: '20:00',
    dailyFormulaRecall: true,
    icmaiExamAlerts: true,
    whatsappDigestEnabled: true,
    lastTriggeredDate: null,
    snoozedUntilDate: null,
  };
}

export function normalizeReminderTime(raw: unknown): string {
  if (typeof raw === 'string' && TIME_PATTERN.test(raw.trim())) {
    return raw.trim();
  }
  return '20:00';
}

export function normalizeReminderPrefs(raw: unknown): StudyReminderPrefs {
  const defaults = createDefaultReminderPrefs();
  if (!raw || typeof raw !== 'object') {
    return defaults;
  }
  const obj = raw as Partial<StudyReminderPrefs>;
  return {
    enabled: Boolean(obj.enabled),
    studyTime: normalizeReminderTime(obj.studyTime),
    dailyFormulaRecall:
      typeof obj.dailyFormulaRecall === 'boolean' ? obj.dailyFormulaRecall : defaults.dailyFormulaRecall,
    icmaiExamAlerts:
      typeof obj.icmaiExamAlerts === 'boolean' ? obj.icmaiExamAlerts : defaults.icmaiExamAlerts,
    whatsappDigestEnabled:
      typeof obj.whatsappDigestEnabled === 'boolean'
        ? obj.whatsappDigestEnabled
        : defaults.whatsappDigestEnabled,
    lastTriggeredDate:
      typeof obj.lastTriggeredDate === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(obj.lastTriggeredDate)
        ? obj.lastTriggeredDate
        : null,
    snoozedUntilDate:
      typeof obj.snoozedUntilDate === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(obj.snoozedUntilDate)
        ? obj.snoozedUntilDate
        : null,
  };
}

export function parseTimeMinutes(studyTime: string): number {
  const normalized = normalizeReminderTime(studyTime);
  const [hoursStr, minutesStr] = normalized.split(':');
  return Number(hoursStr) * 60 + Number(minutesStr);
}

export function isReminderDueNow(
  prefs: StudyReminderPrefs,
  nowMs: number = Date.now(),
): boolean {
  if (!prefs.enabled) {
    return false;
  }
  const todayKey = getLocalDateKey(nowMs);
  if (prefs.lastTriggeredDate === todayKey || prefs.snoozedUntilDate === todayKey) {
    return false;
  }
  const now = new Date(nowMs);
  const currentMinutes = now.getHours() * 60 + now.getMinutes();
  const scheduledMinutes = parseTimeMinutes(prefs.studyTime);
  return currentMinutes >= scheduledMinutes;
}

export function pickFormulaRecallCard(
  level: StudyLevel,
  dateKey: string = getLocalDateKey(),
  offset: number = 0,
): RevisionCardItem {
  const pool = REVISION_CARDS.filter((card) => card.level === level);
  const cards = pool.length > 0 ? pool : REVISION_CARDS;
  let hash = 0;
  for (let i = 0; i < dateKey.length; i += 1) {
    hash = (hash * 31 + dateKey.charCodeAt(i)) >>> 0;
  }
  const safeOffset = Number.isFinite(offset) ? Math.trunc(offset) : 0;
  const idx = ((hash + safeOffset) % cards.length + cards.length) % cards.length;
  return cards[idx];
}

export function buildExamMilestoneAlerts(
  countdown: CountdownBreakdown,
  level: StudyLevel,
  todayCompleted: number,
  dailyGoal: number,
): ExamMilestoneAlert[] {
  const alerts: ExamMilestoneAlert[] = [];

  if (countdown.status === 'today') {
    alerts.push({
      id: 'exam-day-alert',
      title: `Exam Day Focus (${level})`,
      summary: 'Do a light 5-minute formula scan only, keep your ICMAI Admit Card & ID ready, and stay calm.',
      urgency: 'high',
      actionType: 'cards',
      actionLabel: 'Open Formula Cards',
    });
  } else if (countdown.days <= 15 && countdown.status === 'upcoming') {
    alerts.push({
      id: 'final-15-sprint',
      title: `${countdown.days} Days Left — Final Admit Card & PYQ Sprint`,
      summary: 'Verify latest ICMAI exam notifications and solve at least 1 timed Mock Test every alternate day.',
      urgency: 'high',
      actionType: 'mock-test',
      actionLabel: 'Launch Mock Test',
    });
  } else if (countdown.days <= 45 && countdown.status === 'upcoming') {
    alerts.push({
      id: 'sprint-45-days',
      title: `${countdown.days} Days Left — Practice MQPs & Negative Marking`,
      summary: `Lock in your ${level} weak papers with timed 50-MCQ or 100-MCQ sessions.`,
      urgency: 'medium',
      actionType: 'mock-test',
      actionLabel: 'Start Timed Mock',
    });
  } else {
    alerts.push({
      id: 'foundation-pace',
      title: `${countdown.days} Days to ${countdown.targetDateLabel} Attempt`,
      summary: 'Stay consistent with daily topic MCQs and check official ICMAI exam form / datesheet notices.',
      urgency: 'normal',
      actionType: 'notices',
      actionLabel: 'Check ICMAI Portal',
    });
  }

  if (todayCompleted < dailyGoal) {
    alerts.push({
      id: 'daily-mcq-target',
      title: `Daily Target Pending (${todayCompleted}/${dailyGoal} sessions today)`,
      summary: `Complete ${dailyGoal - todayCompleted} more quiz session(s) today to protect your preparation streak.`,
      urgency: 'medium',
      actionType: 'cards',
      actionLabel: 'Quick 5-Min Recall',
    });
  }

  return alerts;
}

export function buildWhatsAppFormulaText(
  card: RevisionCardItem,
  appUrl: string = 'https://cmahustle.pages.dev',
): string {
  const shortUrl = resolveShareBaseUrl(appUrl);
  const tip = card.points[0] ? `Tip: ${card.points[0]}` : '';
  return [
    `*CMA Hustle · 5-Min Formula Card*`,
    `Paper: *${card.level} · ${card.paperCode}*`,
    `Topic: *${card.title}*`,
    '',
    `Rule: ${card.formulaOrRule}`,
    tip,
    '',
    `More Formulas & MCQs:`,
    shortUrl,
  ]
    .filter((line, index, arr) => !(line === '' && arr[index - 1] === ''))
    .join('\n')
    .replace(/\n{3,}/g, '\n\n');
}

export function buildWhatsAppFormulaUrl(
  card: RevisionCardItem,
  appUrl: string = 'https://cmahustle.pages.dev',
): string {
  return `https://wa.me/?text=${encodeURIComponent(buildWhatsAppFormulaText(card, appUrl))}`;
}

export function buildWhatsAppExamBriefText(
  countdown: CountdownBreakdown,
  dailyGoal: number,
  todayCompleted: number,
  level: StudyLevel,
  appUrl: string = 'https://cmahustle.pages.dev',
): string {
  const shortUrl = resolveShareBaseUrl(appUrl);
  const statusLine =
    countdown.status === 'today'
      ? `Target: *Exam Day Today* (${countdown.targetDateLabel})`
      : `Countdown: *${countdown.days} Days Left* (${countdown.targetDateLabel})`;
  return [
    `*CMA Hustle · Exam Prep Card*`,
    `Level: *ICMAI ${level}*`,
    statusLine,
    `Today's Goal: *${todayCompleted}/${dailyGoal} quizzes done*`,
    '',
    `Practice Free Mock Tests:`,
    shortUrl,
  ].join('\n');
}

export function buildWhatsAppExamBriefUrl(
  countdown: CountdownBreakdown,
  dailyGoal: number,
  todayCompleted: number,
  level: StudyLevel,
  appUrl: string = 'https://cmahustle.pages.dev',
): string {
  return `https://wa.me/?text=${encodeURIComponent(
    buildWhatsAppExamBriefText(countdown, dailyGoal, todayCompleted, level, appUrl),
  )}`;
}

export function getBrowserNotificationStatus(): BrowserNotificationSupportState {
  if (typeof window === 'undefined' || !('Notification' in window)) {
    return 'unsupported';
  }
  return Notification.permission;
}
