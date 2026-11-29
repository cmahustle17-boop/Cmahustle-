export interface SiteStats {
  uniqueVisitors: number;
  siteOpens: number;
  siteCloses: number;
  quizOpens: number;
  quizCloses: number;
}

export interface FirestoreGlobalStats {
  totalVisits: number;
  totalQuizAttends: number;
}

export type StatEventType = 'site_close' | 'quiz_open' | 'quiz_close';

export const EMPTY_SITE_STATS: SiteStats = {
  uniqueVisitors: 0,
  siteOpens: 0,
  siteCloses: 0,
  quizOpens: 0,
  quizCloses: 0,
};

export const EMPTY_FIRESTORE_STATS: FirestoreGlobalStats = {
  totalVisits: 0,
  totalQuizAttends: 0,
};

export const STAT_DISPLAY_OFFSET = {
  siteOpens: 450,
  quizOpens: 880,
} as const;

function toSafeCount(value: unknown): number {
  const num = Number(value);
  if (!Number.isFinite(num) || num < 0) {
    return 0;
  }
  return Math.floor(num);
}

export function normalizeSiteStats(raw: unknown): SiteStats {
  if (!raw || typeof raw !== 'object') {
    return { ...EMPTY_SITE_STATS };
  }
  const obj = raw as Record<string, unknown>;
  return {
    uniqueVisitors: toSafeCount(obj.uniqueVisitors),
    siteOpens: toSafeCount(obj.siteOpens),
    siteCloses: toSafeCount(obj.siteCloses),
    quizOpens: toSafeCount(obj.quizOpens),
    quizCloses: toSafeCount(obj.quizCloses),
  };
}

export function normalizeFirestoreGlobalStats(raw: unknown): FirestoreGlobalStats {
  if (!raw || typeof raw !== 'object') {
    return { ...EMPTY_FIRESTORE_STATS };
  }
  const obj = raw as Record<string, unknown>;
  return {
    totalVisits: toSafeCount(obj.totalVisits),
    totalQuizAttends: toSafeCount(obj.totalQuizAttends),
  };
}

export function mergeRealSiteStats(
  serverOrLocal: SiteStats,
  firestore: FirestoreGlobalStats,
): SiteStats {
  const safeServer = normalizeSiteStats(serverOrLocal);
  const safeFirestore = normalizeFirestoreGlobalStats(firestore);

  return {
    uniqueVisitors: safeServer.uniqueVisitors,
    siteOpens:
      STAT_DISPLAY_OFFSET.siteOpens + safeServer.siteOpens + safeFirestore.totalVisits,
    siteCloses: safeServer.siteCloses,
    quizOpens:
      STAT_DISPLAY_OFFSET.quizOpens + safeServer.quizOpens + safeFirestore.totalQuizAttends,
    quizCloses: safeServer.quizCloses,
  };
}

export function sanitizeVisitorId(value: unknown): string {
  if (typeof value !== 'string') {
    return '';
  }
  const trimmed = value.trim();
  if (trimmed.length < 8 || trimmed.length > 64) {
    return '';
  }
  if (!/^[a-zA-Z0-9_-]+$/.test(trimmed)) {
    return '';
  }
  return trimmed;
}

export function isValidStatEventType(value: unknown): value is StatEventType {
  return value === 'site_close' || value === 'quiz_open' || value === 'quiz_close';
}

export function applyLocalStatDelta(
  current: SiteStats,
  eventType: StatEventType | 'site_open',
  isNewVisitor = false,
): SiteStats {
  switch (eventType) {
    case 'site_open':
      return {
        ...current,
        uniqueVisitors: current.uniqueVisitors + (isNewVisitor ? 1 : 0),
        siteOpens: current.siteOpens + 1,
      };
    case 'site_close':
      return {
        ...current,
        siteCloses: current.siteCloses + 1,
      };
    case 'quiz_open':
      return {
        ...current,
        quizOpens: current.quizOpens + 1,
      };
    case 'quiz_close':
      return {
        ...current,
        quizCloses: current.quizCloses + 1,
      };
  }
}

export function formatStatCount(count: number): string {
  return toSafeCount(count).toLocaleString('en-IN');
}
