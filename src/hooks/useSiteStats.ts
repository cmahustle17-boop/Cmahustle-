import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  applyLocalStatDelta,
  EMPTY_SITE_STATS,
  normalizeSiteStats,
  sanitizeVisitorId,
  withBaselineSiteStats,
  type SiteStats,
  type StatEventType,
} from '../utils/stats';

const VISITOR_ID_KEY = 'cma_hustle_visitor_id';
const LOCAL_STATS_KEY = 'cma_hustle_site_stats_v1';

interface WindowWithTracker extends Window {
  __cmaSiteVisitSent?: boolean;
  __cmaSiteCloseSent?: boolean;
}

function getOrCreateVisitorId(): { visitorId: string; isNewVisitor: boolean } {
  try {
    const existing = sanitizeVisitorId(window.localStorage.getItem(VISITOR_ID_KEY));
    if (existing) {
      return { visitorId: existing, isNewVisitor: false };
    }
    const rawRandom =
      typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
        ? crypto.randomUUID().replace(/-/g, '').slice(0, 20)
        : `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 10)}`;
    const nextId = `vis_${rawRandom}`;
    window.localStorage.setItem(VISITOR_ID_KEY, nextId);
    return { visitorId: nextId, isNewVisitor: true };
  } catch {
    return { visitorId: `vis_${Date.now().toString(36)}`, isNewVisitor: true };
  }
}

function readLocalStats(): SiteStats {
  try {
    const raw = window.localStorage.getItem(LOCAL_STATS_KEY);
    if (!raw) return { ...EMPTY_SITE_STATS };
    return normalizeSiteStats(JSON.parse(raw));
  } catch {
    return { ...EMPTY_SITE_STATS };
  }
}

function writeLocalStats(stats: SiteStats): void {
  try {
    window.localStorage.setItem(LOCAL_STATS_KEY, JSON.stringify(stats));
  } catch {
    // Ignore storage quota errors
  }
}

async function parseJsonSafe(res: Response): Promise<Record<string, unknown> | null> {
  const ct = res.headers.get('content-type') || '';
  if (!ct.toLowerCase().includes('application/json')) {
    return null;
  }
  return (await res.json()) as Record<string, unknown>;
}

function sendUnloadBeacon(type: StatEventType): void {
  try {
    const payload = JSON.stringify({ type });
    if (typeof navigator !== 'undefined' && typeof navigator.sendBeacon === 'function') {
      const blob = new Blob([payload], { type: 'application/json' });
      const sent = navigator.sendBeacon('/api/stats/event', blob);
      if (sent) {
        return;
      }
    }
    void fetch('/api/stats/event', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: payload,
      keepalive: true,
    });
  } catch {
    // Ignore unload transport failures
  }
}

export function useSiteStats(isQuizOpen: boolean) {
  const [stats, setStats] = useState<SiteStats>(EMPTY_SITE_STATS);
  const [loading, setLoading] = useState(true);
  const staticModeRef = useRef(false);
  const isQuizOpenRef = useRef(isQuizOpen);

  useEffect(() => {
    isQuizOpenRef.current = isQuizOpen;
  }, [isQuizOpen]);

  useEffect(() => {
    const win = window as WindowWithTracker;
    const { visitorId, isNewVisitor } = getOrCreateVisitorId();

    const syncVisit = async () => {
      try {
        const shouldRecordVisit = !win.__cmaSiteVisitSent;
        win.__cmaSiteVisitSent = true;

        const res = shouldRecordVisit
          ? await fetch('/api/stats/visit', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({ visitorId }),
            })
          : await fetch('/api/stats', { cache: 'no-store' });

        const data = await parseJsonSafe(res);
        if (!data || !res.ok || !data.stats) {
          throw new Error('Static fallback');
        }
        staticModeRef.current = false;
        const normalized = normalizeSiteStats(data.stats);
        setStats(normalized);
        writeLocalStats(normalized);
      } catch {
        staticModeRef.current = true;
        const local = readLocalStats();
        const updated = applyLocalStatDelta(local, 'site_open', isNewVisitor);
        writeLocalStats(updated);
        setStats(updated);
      } finally {
        setLoading(false);
      }
    };

    void syncVisit();

    const handlePageHide = () => {
      if (win.__cmaSiteCloseSent) {
        return;
      }
      win.__cmaSiteCloseSent = true;

      if (staticModeRef.current) {
        let updated = applyLocalStatDelta(readLocalStats(), 'site_close');
        if (isQuizOpenRef.current) {
          updated = applyLocalStatDelta(updated, 'quiz_close');
        }
        writeLocalStats(updated);
        return;
      }

      if (isQuizOpenRef.current) {
        sendUnloadBeacon('quiz_close');
      }
      sendUnloadBeacon('site_close');
    };

    window.addEventListener('pagehide', handlePageHide);
    return () => {
      window.removeEventListener('pagehide', handlePageHide);
    };
  }, []);

  const trackEvent = useCallback(async (eventType: StatEventType) => {
    setStats((prev) => applyLocalStatDelta(prev, eventType));

    if (staticModeRef.current) {
      const updated = applyLocalStatDelta(readLocalStats(), eventType);
      writeLocalStats(updated);
      setStats(updated);
      return;
    }

    try {
      const res = await fetch('/api/stats/event', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ type: eventType }),
      });
      const data = await parseJsonSafe(res);
      if (data && res.ok && data.stats) {
        const normalized = normalizeSiteStats(data.stats);
        setStats(normalized);
        writeLocalStats(normalized);
      }
    } catch {
      // Optimistic increment already displayed; keep local state resilient
    }
  }, []);

  const trackQuizOpen = useCallback(() => {
    void trackEvent('quiz_open');
  }, [trackEvent]);

  const trackQuizClose = useCallback(() => {
    void trackEvent('quiz_close');
  }, [trackEvent]);

  const displayStats = useMemo(() => withBaselineSiteStats(stats), [stats]);

  return {
    stats: displayStats,
    loading,
    trackQuizOpen,
    trackQuizClose,
  };
}
