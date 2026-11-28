import { getSubjectsByLevel, type StudyLevel } from '../data/syllabus';

export type ExamTermId = 'dec-2026' | 'jun-2027' | 'dec-2027' | 'custom';

export interface ExamTermPreset {
  id: Exclude<ExamTermId, 'custom'>;
  label: string;
  targetDate: string; // YYYY-MM-DD (09:30 AM local exam start)
  note: string;
}

export const EXAM_TERM_PRESETS: ExamTermPreset[] = [
  {
    id: 'dec-2026',
    label: 'Dec 2026',
    targetDate: '2026-12-10',
    note: 'ICMAI December 2026 Examination Window',
  },
  {
    id: 'jun-2027',
    label: 'June 2027',
    targetDate: '2027-06-11',
    note: 'ICMAI June 2027 Examination Window',
  },
  {
    id: 'dec-2027',
    label: 'Dec 2027',
    targetDate: '2027-12-10',
    note: 'ICMAI December 2027 Examination Window',
  },
];

export interface CountdownBreakdown {
  days: number;
  hours: number;
  minutes: number;
  seconds: number;
  status: 'upcoming' | 'today' | 'completed';
  targetDateLabel: string;
}

export interface StudyTask {
  id: string;
  title: string;
  paperCode: string;
  done: boolean;
  createdAt: string;
}

export interface StudyPlannerState {
  termId: ExamTermId;
  customDate: string;
  dailyGoal: number;
  todayDate: string;
  todayCompleted: number;
  streakDays: number;
  lastActiveDate: string | null;
  completedSubSubjects: string[];
  tasks: StudyTask[];
}

export const STUDY_PLANNER_STORAGE_KEY = 'cma_hustle_study_planner_v1';

export function getLocalDateKey(nowMs: number = Date.now()): string {
  const date = new Date(nowMs);
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function getPreviousDateKey(dateKey: string): string {
  const [y, m, d] = dateKey.split('-').map(Number);
  if (!y || !m || !d) return '';
  const dt = new Date(y, m - 1, d);
  dt.setDate(dt.getDate() - 1);
  return getLocalDateKey(dt.getTime());
}

export function isValidIsoDateString(value: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const [y, m, d] = value.split('-').map(Number);
  const dt = new Date(y, m - 1, d);
  return dt.getFullYear() === y && dt.getMonth() === m - 1 && dt.getDate() === d;
}

export function getDefaultExamTerm(nowMs: number = Date.now()): ExamTermPreset {
  const todayKey = getLocalDateKey(nowMs);
  for (const preset of EXAM_TERM_PRESETS) {
    if (preset.targetDate >= todayKey) {
      return preset;
    }
  }
  return EXAM_TERM_PRESETS[EXAM_TERM_PRESETS.length - 1];
}

export function resolveTargetIsoDate(state: Pick<StudyPlannerState, 'termId' | 'customDate'>, nowMs: number = Date.now()): string {
  if (state.termId === 'custom' && isValidIsoDateString(state.customDate)) {
    return state.customDate;
  }
  const preset = EXAM_TERM_PRESETS.find((item) => item.id === state.termId);
  if (preset) {
    return preset.targetDate;
  }
  return getDefaultExamTerm(nowMs).targetDate;
}

export function formatExamDateLabel(isoDate: string): string {
  if (!isValidIsoDateString(isoDate)) {
    return 'Select exam date';
  }
  const [y, m, d] = isoDate.split('-').map(Number);
  const dt = new Date(y, m - 1, d);
  return dt.toLocaleDateString('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
}

export function computeCountdown(isoDate: string, nowMs: number = Date.now()): CountdownBreakdown {
  if (!isValidIsoDateString(isoDate)) {
    return {
      days: 0,
      hours: 0,
      minutes: 0,
      seconds: 0,
      status: 'completed',
      targetDateLabel: 'Invalid date',
    };
  }

  const [y, m, d] = isoDate.split('-').map(Number);
  // Official ICMAI morning shift starts at 10:00 AM local time
  const targetMs = new Date(y, m - 1, d, 10, 0, 0, 0).getTime();
  const todayKey = getLocalDateKey(nowMs);
  const targetDateLabel = formatExamDateLabel(isoDate);

  if (isoDate === todayKey && nowMs <= targetMs + 8 * 3600 * 1000) {
    const diff = Math.max(0, targetMs - nowMs);
    return {
      days: 0,
      hours: Math.floor(diff / 3600000),
      minutes: Math.floor((diff % 3600000) / 60000),
      seconds: Math.floor((diff % 60000) / 1000),
      status: 'today',
      targetDateLabel,
    };
  }

  const diffMs = targetMs - nowMs;
  if (diffMs <= 0) {
    return {
      days: 0,
      hours: 0,
      minutes: 0,
      seconds: 0,
      status: 'completed',
      targetDateLabel,
    };
  }

  const totalSeconds = Math.floor(diffMs / 1000);
  const days = Math.floor(totalSeconds / 86400);
  const hours = Math.floor((totalSeconds % 86400) / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;

  return {
    days,
    hours,
    minutes,
    seconds,
    status: 'upcoming',
    targetDateLabel,
  };
}

export function createDefaultPlannerState(nowMs: number = Date.now()): StudyPlannerState {
  const defaultTerm = getDefaultExamTerm(nowMs);
  return {
    termId: defaultTerm.id,
    customDate: defaultTerm.targetDate,
    dailyGoal: 3,
    todayDate: getLocalDateKey(nowMs),
    todayCompleted: 0,
    streakDays: 0,
    lastActiveDate: null,
    completedSubSubjects: [],
    tasks: [
      {
        id: 'starter-task-1',
        title: 'Complete 1 Module Question Quiz & review explanations',
        paperCode: 'General',
        done: false,
        createdAt: getLocalDateKey(nowMs),
      },
      {
        id: 'starter-task-2',
        title: 'Revise 1 chapter from Study Notes before sleep',
        paperCode: 'General',
        done: false,
        createdAt: getLocalDateKey(nowMs),
      },
    ],
  };
}

export function syncPlannerDateRollover(
  state: StudyPlannerState,
  nowMs: number = Date.now(),
): StudyPlannerState {
  const currentDate = getLocalDateKey(nowMs);
  if (state.todayDate === currentDate) {
    return state;
  }

  const yesterday = getPreviousDateKey(currentDate);
  const keepStreak =
    state.lastActiveDate === yesterday || state.lastActiveDate === currentDate;

  return {
    ...state,
    todayDate: currentDate,
    todayCompleted: 0,
    streakDays: keepStreak ? state.streakDays : 0,
  };
}

export function normalizePlannerState(
  raw: unknown,
  nowMs: number = Date.now(),
): StudyPlannerState {
  const fallback = createDefaultPlannerState(nowMs);
  if (!raw || typeof raw !== 'object') {
    return fallback;
  }

  const data = raw as Partial<StudyPlannerState>;
  const validTermIds: ExamTermId[] = ['dec-2026', 'jun-2027', 'dec-2027', 'custom'];
  const termId = validTermIds.includes(data.termId as ExamTermId)
    ? (data.termId as ExamTermId)
    : fallback.termId;

  const customDate =
    typeof data.customDate === 'string' && isValidIsoDateString(data.customDate)
      ? data.customDate
      : fallback.customDate;

  const dailyGoal =
    typeof data.dailyGoal === 'number' && Number.isFinite(data.dailyGoal)
      ? Math.min(20, Math.max(1, Math.round(data.dailyGoal)))
      : fallback.dailyGoal;

  const todayDate =
    typeof data.todayDate === 'string' && isValidIsoDateString(data.todayDate)
      ? data.todayDate
      : fallback.todayDate;

  const todayCompleted =
    typeof data.todayCompleted === 'number' && Number.isFinite(data.todayCompleted)
      ? Math.max(0, Math.round(data.todayCompleted))
      : 0;

  const streakDays =
    typeof data.streakDays === 'number' && Number.isFinite(data.streakDays)
      ? Math.max(0, Math.round(data.streakDays))
      : 0;

  const lastActiveDate =
    typeof data.lastActiveDate === 'string' && isValidIsoDateString(data.lastActiveDate)
      ? data.lastActiveDate
      : null;

  const completedSubSubjects = Array.isArray(data.completedSubSubjects)
    ? Array.from(
        new Set(
          data.completedSubSubjects.filter(
            (item): item is string => typeof item === 'string' && item.trim().length > 0,
          ),
        ),
      )
    : [];

  const tasks = Array.isArray(data.tasks)
    ? data.tasks
        .filter(
          (item): item is StudyTask =>
            Boolean(item) &&
            typeof item.id === 'string' &&
            typeof item.title === 'string' &&
            item.title.trim().length > 0,
        )
        .slice(0, 30)
        .map((item) => ({
          id: item.id,
          title: item.title.trim().slice(0, 120),
          paperCode: typeof item.paperCode === 'string' ? item.paperCode : 'General',
          done: Boolean(item.done),
          createdAt: typeof item.createdAt === 'string' ? item.createdAt : fallback.todayDate,
        }))
    : fallback.tasks;

  return syncPlannerDateRollover(
    {
      termId,
      customDate,
      dailyGoal,
      todayDate,
      todayCompleted,
      streakDays,
      lastActiveDate,
      completedSubSubjects,
      tasks,
    },
    nowMs,
  );
}

export function adjustTodayProgress(
  state: StudyPlannerState,
  delta: number,
  nowMs: number = Date.now(),
): StudyPlannerState {
  const synced = syncPlannerDateRollover(state, nowMs);
  const nextCompleted = Math.max(0, synced.todayCompleted + delta);
  const currentDate = synced.todayDate;
  const yesterday = getPreviousDateKey(currentDate);

  let nextStreak = synced.streakDays;
  let nextLastActive = synced.lastActiveDate;

  if (delta > 0 && nextCompleted > 0 && synced.lastActiveDate !== currentDate) {
    nextStreak = synced.lastActiveDate === yesterday ? synced.streakDays + 1 : 1;
    nextLastActive = currentDate;
  }

  return {
    ...synced,
    todayCompleted: nextCompleted,
    streakDays: nextStreak,
    lastActiveDate: nextLastActive,
  };
}

export function makeSubSubjectKey(subjectId: string, subSubject: string): string {
  return `${subjectId}::${subSubject}`;
}

export function toggleSubSubjectDone(
  state: StudyPlannerState,
  key: string,
): StudyPlannerState {
  const exists = state.completedSubSubjects.includes(key);
  const completedSubSubjects = exists
    ? state.completedSubSubjects.filter((item) => item !== key)
    : [...state.completedSubSubjects, key];

  return {
    ...state,
    completedSubSubjects,
  };
}

export function computeLevelCompletion(
  state: StudyPlannerState,
  level: StudyLevel,
): { completedCount: number; totalCount: number; percentage: number } {
  const subjects = getSubjectsByLevel(level);
  let totalCount = 0;
  let completedCount = 0;

  for (const subject of subjects) {
    for (const sub of subject.subSubjects) {
      totalCount += 1;
      if (state.completedSubSubjects.includes(makeSubSubjectKey(subject.id, sub))) {
        completedCount += 1;
      }
    }
  }

  const percentage = totalCount === 0 ? 0 : Math.round((completedCount / totalCount) * 100);
  return { completedCount, totalCount, percentage };
}

export function addStudyTask(
  state: StudyPlannerState,
  rawTitle: string,
  paperCode: string = 'General',
  nowMs: number = Date.now(),
): StudyPlannerState {
  const title = rawTitle.trim().replace(/\s+/g, ' ');
  if (!title) {
    return state;
  }

  const newTask: StudyTask = {
    id: `task-${nowMs}-${Math.random().toString(36).slice(2, 7)}`,
    title: title.slice(0, 120),
    paperCode: paperCode.trim() || 'General',
    done: false,
    createdAt: getLocalDateKey(nowMs),
  };

  return {
    ...state,
    tasks: [newTask, ...state.tasks].slice(0, 30),
  };
}

export function toggleStudyTask(state: StudyPlannerState, taskId: string): StudyPlannerState {
  return {
    ...state,
    tasks: state.tasks.map((task) =>
      task.id === taskId ? { ...task, done: !task.done } : task,
    ),
  };
}

export function deleteStudyTask(state: StudyPlannerState, taskId: string): StudyPlannerState {
  return {
    ...state,
    tasks: state.tasks.filter((task) => task.id !== taskId),
  };
}
