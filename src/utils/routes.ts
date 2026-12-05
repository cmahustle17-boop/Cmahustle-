import type { StudyLevel } from '../data/syllabus';

export type AppPageId =
  | 'home'
  | 'subjects'
  | 'quizzes'
  | 'mock-test'
  | 'notes'
  | 'cards'
  | 'planner'
  | 'ai-tutor'
  | 'discussions'
  | 'reviews'
  | 'growth';

export interface AppRoute {
  page: AppPageId;
  level?: StudyLevel;
  subjectId?: string;
}

export interface PageMeta {
  id: AppPageId;
  label: string;
  shortLabel: string;
  description: string;
}

export const APP_PAGE_META: Record<AppPageId, PageMeta> = {
  home: {
    id: 'home',
    label: 'Home Overview',
    shortLabel: 'Home',
    description: 'Dashboard overview, live visitor and quiz attendance counts, and quick module access.',
  },
  subjects: {
    id: 'subjects',
    label: 'Course Subjects',
    shortLabel: 'Subjects',
    description: 'Browse all 4 CMA Foundation and 8 Intermediate papers with sub-subjects.',
  },
  quizzes: {
    id: 'quizzes',
    label: 'Practice Quizzes',
    shortLabel: 'Quizzes',
    description: '191 interactive MCQ sets across Module Questions, Topic-Wise banks, MQPs, and PYQs.',
  },
  'mock-test': {
    id: 'mock-test',
    label: 'Full ICMAI Mock Test',
    shortLabel: 'Mock Test',
    description: 'Timed 25, 50, or 100-MCQ subject-wise ICMAI exam simulator with negative marking and analytics.',
  },
  notes: {
    id: 'notes',
    label: 'Study Notes & PDFs',
    shortLabel: 'Notes',
    description: 'Subject-wise Foundation Notes, Inter Notes, and downloadable study PDFs.',
  },
  cards: {
    id: 'cards',
    label: 'Formula & Revision Cards',
    shortLabel: 'Cards',
    description: 'High-yield costing formulas, Tax/GST thresholds, and Law sections for rapid revision.',
  },
  planner: {
    id: 'planner',
    label: 'Exam Countdown & Planner',
    shortLabel: 'Planner',
    description: 'Track ICMAI attempt countdown, Pomodoro focus sessions, mastery heatmap, and syllabus readiness.',
  },
  'ai-tutor': {
    id: 'ai-tutor',
    label: 'CMA AI Chatbot & Quiz Builder',
    shortLabel: 'AI Tutor',
    description: 'Ask ICMAI syllabus doubts or generate custom topic MCQs and case studies.',
  },
  discussions: {
    id: 'discussions',
    label: 'Doubt Discussion Forum',
    shortLabel: 'Discussions',
    description: 'Ask and answer ICMAI syllabus doubts with automatic promotional link blocking.',
  },
  reviews: {
    id: 'reviews',
    label: 'Leaderboard & Reviews',
    shortLabel: 'Leaderboard',
    description: 'Real-time student leaderboard, quiz attempt scores, and student feedback.',
  },
  growth: {
    id: 'growth',
    label: 'Exam Alerts, Rank Cards & Badges',
    shortLabel: 'Alerts & Cards',
    description: 'Daily 5-minute formula reminders, WhatsApp study alerts, shareable rank cards, and referral badges.',
  },
};

const VALID_PAGES = new Set<AppPageId>([
  'home',
  'subjects',
  'quizzes',
  'mock-test',
  'notes',
  'cards',
  'planner',
  'ai-tutor',
  'discussions',
  'reviews',
  'growth',
]);

const LEGACY_HASH_MAP: Record<string, AppPageId> = {
  top: 'home',
  subjects: 'subjects',
  workspace: 'quizzes',
  'quizzes-section': 'quizzes',
  'mock-test': 'mock-test',
  mock: 'mock-test',
  notes: 'notes',
  'pdfs-section': 'notes',
  'revision-cards': 'cards',
  cards: 'cards',
  planner: 'planner',
  'ai-tutor': 'ai-tutor',
  discussions: 'discussions',
  discussion: 'discussions',
  doubts: 'discussions',
  forum: 'discussions',
  reviews: 'reviews',
  leaderboard: 'reviews',
  growth: 'growth',
  alerts: 'growth',
  'rank-cards': 'growth',
};

export function isValidAppPage(value: unknown): value is AppPageId {
  return typeof value === 'string' && VALID_PAGES.has(value as AppPageId);
}

export function parseHashRoute(rawHash: string): AppRoute {
  const trimmed = (rawHash || '').trim().replace(/^#/, '');
  if (!trimmed || trimmed === '/') {
    return { page: 'home' };
  }

  const [rawPath, rawQuery = ''] = trimmed.split('?');
  const normalizedPath = rawPath.replace(/^\/+|\/+$/g, '').toLowerCase();

  let page: AppPageId = 'home';
  let pathSubjectId: string | undefined;

  if (normalizedPath.includes('/')) {
    const [head, tail] = normalizedPath.split('/');
    if (isValidAppPage(head)) {
      page = head;
      if (tail && /^paper-\d{1,2}$/.test(tail)) {
        pathSubjectId = tail;
      }
    }
  } else if (isValidAppPage(normalizedPath)) {
    page = normalizedPath;
  } else if (LEGACY_HASH_MAP[normalizedPath]) {
    page = LEGACY_HASH_MAP[normalizedPath];
  }

  const params = new URLSearchParams(rawQuery);
  const levelParam = params.get('level');
  const paperParam = params.get('paper') || pathSubjectId;

  const level: StudyLevel | undefined =
    levelParam === 'Foundation' || levelParam === 'Intermediate' ? levelParam : undefined;
  const subjectId =
    paperParam && /^paper-(?:[1-9]|1[0-2])$/.test(paperParam) ? paperParam : undefined;

  return {
    page,
    ...(level ? { level } : {}),
    ...(subjectId ? { subjectId } : {}),
  };
}

export function buildHashRoute(route: AppRoute): string {
  const basePath = route.page === 'home' ? '#/' : `#/${route.page}`;
  const params = new URLSearchParams();
  if (route.level) {
    params.set('level', route.level);
  }
  if (route.subjectId) {
    params.set('paper', route.subjectId);
  }
  const query = params.toString();
  return query ? `${basePath}?${query}` : basePath;
}
