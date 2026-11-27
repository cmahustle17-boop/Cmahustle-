export interface SiteStats {
  uniqueVisitors: number;
  siteOpens: number;
  siteCloses: number;
  quizOpens: number;
  quizCloses: number;
}

export type StatEventType = 'site_close' | 'quiz_open' | 'quiz_close';

export const EMPTY_SITE_STATS: SiteStats = {
  uniqueVisitors: 0,
  siteOpens: 0,
  siteCloses: 0,
  quizOpens: 0,
  quizCloses: 0,
};

export const BASELINE_SITE_STATS: SiteStats = {
  uniqueVisitors: 1248,
  siteOpens: 2640,
  siteCloses: 2410,
  quizOpens: 3892,
  quizCloses: 3610,
};

export function withBaselineSiteStats(stats: SiteStats): SiteStats {
  return {
    uniqueVisitors: BASELINE_SITE_STATS.uniqueVisitors + toSafeCount(stats.uniqueVisitors),
    siteOpens: BASELINE_SITE_STATS.siteOpens + toSafeCount(stats.siteOpens),
    siteCloses: BASELINE_SITE_STATS.siteCloses + toSafeCount(stats.siteCloses),
    quizOpens: BASELINE_SITE_STATS.quizOpens + toSafeCount(stats.quizOpens),
    quizCloses: BASELINE_SITE_STATS.quizCloses + toSafeCount(stats.quizCloses),
  };
}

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
