import { getSubjectsByLevel, type StudyLevel } from '../data/syllabus';
import type { MaterialItem } from './materials';
import { getLocalDateKey, makeSubSubjectKey, type StudyPlannerState } from './studyPlanner';

export type PomodoroPresetId = 'focus25' | 'deep50' | 'break5' | 'break15';

export interface PomodoroPreset {
  id: PomodoroPresetId;
  label: string;
  shortLabel: string;
  durationSec: number;
  durationMin: number;
  kind: 'focus' | 'break';
}

export const POMODORO_PRESETS: PomodoroPreset[] = [
  {
    id: 'focus25',
    label: 'Focus · 25 min',
    shortLabel: '25m Focus',
    durationSec: 25 * 60,
    durationMin: 25,
    kind: 'focus',
  },
  {
    id: 'deep50',
    label: 'Deep Study · 50 min',
    shortLabel: '50m Deep',
    durationSec: 50 * 60,
    durationMin: 50,
    kind: 'focus',
  },
  {
    id: 'break5',
    label: 'Short Break · 5 min',
    shortLabel: '5m Break',
    durationSec: 5 * 60,
    durationMin: 5,
    kind: 'break',
  },
  {
    id: 'break15',
    label: 'Long Break · 15 min',
    shortLabel: '15m Break',
    durationSec: 15 * 60,
    durationMin: 15,
    kind: 'break',
  },
];

export interface PomodoroStatsState {
  todayDate: string;
  sessionsToday: number;
  focusMinutesToday: number;
  totalSessions: number;
  totalFocusMinutes: number;
}

export const POMODORO_STORAGE_KEY = 'cma_hustle_pomodoro_v1';

export function createDefaultPomodoroStats(nowMs: number = Date.now()): PomodoroStatsState {
  return {
    todayDate: getLocalDateKey(nowMs),
    sessionsToday: 0,
    focusMinutesToday: 0,
    totalSessions: 0,
    totalFocusMinutes: 0,
  };
}

export function normalizePomodoroStats(
  raw: unknown,
  nowMs: number = Date.now(),
): PomodoroStatsState {
  const currentDate = getLocalDateKey(nowMs);
  if (!raw || typeof raw !== 'object') {
    return createDefaultPomodoroStats(nowMs);
  }
  const data = raw as Partial<PomodoroStatsState>;
  const sameDay = data.todayDate === currentDate;
  const safeNum = (val: unknown) =>
    typeof val === 'number' && Number.isFinite(val) ? Math.max(0, Math.round(val)) : 0;

  return {
    todayDate: currentDate,
    sessionsToday: sameDay ? safeNum(data.sessionsToday) : 0,
    focusMinutesToday: sameDay ? safeNum(data.focusMinutesToday) : 0,
    totalSessions: safeNum(data.totalSessions),
    totalFocusMinutes: safeNum(data.totalFocusMinutes),
  };
}

export function recordCompletedPomodoro(
  state: PomodoroStatsState,
  durationMin: number,
  kind: 'focus' | 'break',
  nowMs: number = Date.now(),
): PomodoroStatsState {
  const synced = normalizePomodoroStats(state, nowMs);
  if (kind !== 'focus') {
    return synced;
  }
  const safeMin = Math.max(1, Math.min(180, Math.round(durationMin)));
  return {
    todayDate: synced.todayDate,
    sessionsToday: synced.sessionsToday + 1,
    focusMinutesToday: synced.focusMinutesToday + safeMin,
    totalSessions: synced.totalSessions + 1,
    totalFocusMinutes: synced.totalFocusMinutes + safeMin,
  };
}

export function formatPomodoroClock(seconds: number): string {
  const safe = Math.max(0, Math.floor(seconds));
  const mins = Math.floor(safe / 60);
  const secs = safe % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export interface MasteryAttemptSummary {
  subjectId: string;
  percentage: number;
  createdAtMs: number;
}

export type MasteryBand = 'not_started' | 'needs_focus' | 'building' | 'strong';

export interface SubjectMasteryItem {
  subjectId: string;
  code: string;
  title: string;
  level: StudyLevel;
  group?: 'Group I' | 'Group II';
  availableQuizzes: number;
  attemptsCount: number;
  averagePct: number;
  bestPct: number;
  subSubjectsDone: number;
  subSubjectsTotal: number;
  masteryPct: number;
  band: MasteryBand;
  statusLabel: string;
}

export function classifyMasteryBand(
  masteryPct: number,
  attemptsCount: number,
  subSubjectsDone: number,
): { band: MasteryBand; statusLabel: string } {
  if (attemptsCount === 0 && subSubjectsDone === 0) {
    return { band: 'not_started', statusLabel: 'Not Started' };
  }
  if (masteryPct >= 75) {
    return { band: 'strong', statusLabel: 'Strong Readiness' };
  }
  if (masteryPct >= 45) {
    return { band: 'building', statusLabel: 'Building' };
  }
  return { band: 'needs_focus', statusLabel: 'Needs Practice' };
}

export function computeSubjectMasteryGrid(
  level: StudyLevel,
  materialsBySubject: Record<string, MaterialItem[]>,
  plannerState: StudyPlannerState,
  attempts: MasteryAttemptSummary[],
): SubjectMasteryItem[] {
  const subjects = getSubjectsByLevel(level);

  return subjects.map((subject) => {
    const subjectItems = materialsBySubject[subject.id] ?? [];
    const availableQuizzes = subjectItems.filter((item) => item.type === 'html').length;

    const matchingAttempts = attempts.filter((a) => a.subjectId === subject.id);
    const attemptsCount = matchingAttempts.length;
    const sumPct = matchingAttempts.reduce(
      (acc, cur) => acc + Math.max(0, Math.min(100, Number(cur.percentage) || 0)),
      0,
    );
    const averagePct = attemptsCount > 0 ? Math.round(sumPct / attemptsCount) : 0;
    const bestPct =
      attemptsCount > 0
        ? Math.round(
            Math.max(...matchingAttempts.map((a) => Math.max(0, Math.min(100, Number(a.percentage) || 0)))),
          )
        : 0;

    const subSubjectsTotal = subject.subSubjects.length;
    const subSubjectsDone = subject.subSubjects.filter((sub) =>
      plannerState.completedSubSubjects.includes(makeSubSubjectKey(subject.id, sub)),
    ).length;

    const checklistScore = subSubjectsTotal > 0 ? (subSubjectsDone / subSubjectsTotal) * 100 : 0;

    let masteryPct = 0;
    if (attemptsCount > 0) {
      masteryPct = Math.round(averagePct * 0.7 + checklistScore * 0.3);
    } else if (subSubjectsDone > 0) {
      masteryPct = Math.round(checklistScore * 0.45);
    }

    const { band, statusLabel } = classifyMasteryBand(
      masteryPct,
      attemptsCount,
      subSubjectsDone,
    );

    return {
      subjectId: subject.id,
      code: subject.code,
      title: subject.title,
      level: subject.level,
      group: subject.group,
      availableQuizzes,
      attemptsCount,
      averagePct,
      bestPct,
      subSubjectsDone,
      subSubjectsTotal,
      masteryPct,
      band,
      statusLabel,
    };
  });
}
