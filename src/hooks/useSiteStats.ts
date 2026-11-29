import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { User } from 'firebase/auth';
import type { StudyLevel } from '../data/syllabus';
import {
  fetchPublicSiteStats,
  incrementFirestoreQuizAttend,
  recordSignedInSessionVisit,
  subscribeAuthenticatedSiteStats,
  type UserProfileRecord,
} from '../services/firestoreService';
import {
  applyLocalStatDelta,
  EMPTY_FIRESTORE_STATS,
  EMPTY_SITE_STATS,
  mergeRealSiteStats,
  normalizeSiteStats,
  sanitizeVisitorId,
  type FirestoreGlobalStats,
  type SiteStats,
  type StatEventType,
} from '../utils/stats';

const VISITOR_ID_KEY = 'cma_hustle_visitor_id';
const LOCAL_STATS_KEY = 'cma_hustle_real_stats_v2';

interface WindowWithTracker extends Window {
  __cmaGuestVisitSent?: boolean;
  __cmaFirestoreVisitUid?: string;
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

export function useSiteStats(options: {
  isQuizOpen: boolean;
  user: User | null;
  authReady: boolean;
  activeLevel: StudyLevel;
  onProfileLoaded?: (profile: UserProfileRecord) => void;
}) {
  const { isQuizOpen, user, authReady, activeLevel, onProfileLoaded } = options;

  const [serverStats, setServerStats] = useState<SiteStats>(EMPTY_SITE_STATS);
  const [firestoreStats, setFirestoreStats] = useState<FirestoreGlobalStats>(EMPTY_FIRESTORE_STATS);
  const [loading, setLoading] = useState(true);

  const staticModeRef = useRef(false);
  const isQuizOpenRef = useRef(isQuizOpen);
  const userRef = useRef(user);
  const onProfileRef = useRef(onProfileLoaded);

  useEffect(() => {
    isQuizOpenRef.current = isQuizOpen;
  }, [isQuizOpen]);

  useEffect(() => {
    userRef.current = user;
  }, [user]);

  useEffect(() => {
    onProfileRef.current = onProfileLoaded;
  }, [onProfileLoaded]);

  // Subscribe to Firestore global stats when signed in; otherwise fetch public overview
  useEffect(() => {
    if (!authReady) {
      return;
    }

    if (user) {
      const unsub = subscribeAuthenticatedSiteStats((next) => {
        setFirestoreStats(next);
      });
      return () => unsub();
    }

    void fetchPublicSiteStats().then((next) => {
      setFirestoreStats(next);
    });
  }, [authReady, user]);

  // Record visit cleanly once per session (Firestore when signed in, SQLite when guest)
  useEffect(() => {
    if (!authReady) {
      return;
    }

    const win = window as WindowWithTracker;
    const { visitorId, isNewVisitor } = getOrCreateVisitorId();

    const syncStats = async () => {
      try {
        if (user) {
          // Read-only server stats fetch so signed-in visit isn't double counted in SQLite
          const serverRes = await fetch('/api/stats', { cache: 'no-store' }).catch(() => null);
          const serverJson = serverRes ? await parseJsonSafe(serverRes) : null;
          if (serverRes?.ok && serverJson?.stats) {
            staticModeRef.current = false;
            const normalized = normalizeSiteStats(serverJson.stats);
            setServerStats(normalized);
            writeLocalStats(normalized);
          } else {
            staticModeRef.current = true;
            setServerStats(readLocalStats());
          }

          if (win.__cmaFirestoreVisitUid !== user.uid) {
            win.__cmaFirestoreVisitUid = user.uid;
            const recorded = await recordSignedInSessionVisit(user, activeLevel);
            setFirestoreStats(recorded.siteStats);
            onProfileRef.current?.(recorded.profile);
          }
        } else {
          const shouldRecordGuestVisit = !win.__cmaGuestVisitSent;
          win.__cmaGuestVisitSent = true;

          const [res, publicFsStats] = await Promise.all([
            shouldRecordGuestVisit
              ? fetch('/api/stats/visit', {
                  method: 'POST',
                  headers: { 'Content-Type': 'application/json' },
                  body: JSON.stringify({ visitorId }),
                })
              : fetch('/api/stats', { cache: 'no-store' }),
            fetchPublicSiteStats(),
          ]);

          setFirestoreStats(publicFsStats);

          const data = await parseJsonSafe(res);
          if (!data || !res.ok || !data.stats) {
            throw new Error('Static fallback');
          }
          staticModeRef.current = false;
          const normalized = normalizeSiteStats(data.stats);
          setServerStats(normalized);
          writeLocalStats(normalized);
        }
      } catch {
        if (!user) {
          staticModeRef.current = true;
          const local = readLocalStats();
          const updated = applyLocalStatDelta(local, 'site_open', isNewVisitor);
          writeLocalStats(updated);
          setServerStats(updated);
        }
      } finally {
        setLoading(false);
      }
    };

    void syncStats();
  }, [authReady, user, activeLevel]);

  // Page hide unload tracker
  useEffect(() => {
    const win = window as WindowWithTracker;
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

  const trackQuizOpen = useCallback(async () => {
    if (userRef.current) {
      setFirestoreStats((prev) => ({
        ...prev,
        totalQuizAttends: prev.totalQuizAttends + 1,
      }));
      try {
        const updated = await incrementFirestoreQuizAttend();
        setFirestoreStats(updated);
      } catch {
        // Optimistic increment already applied
      }
      return;
    }

    setServerStats((prev) => applyLocalStatDelta(prev, 'quiz_open'));

    if (staticModeRef.current) {
      const updated = applyLocalStatDelta(readLocalStats(), 'quiz_open');
      writeLocalStats(updated);
      setServerStats(updated);
      return;
    }

    try {
      const res = await fetch('/api/stats/event', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ type: 'quiz_open' }),
      });
      const data = await parseJsonSafe(res);
      if (data && res.ok && data.stats) {
        const normalized = normalizeSiteStats(data.stats);
        setServerStats(normalized);
        writeLocalStats(normalized);
      }
    } catch {
      // Keep optimistic counter on offline failure
    }
  }, []);

  const trackQuizClose = useCallback(async () => {
    setServerStats((prev) => applyLocalStatDelta(prev, 'quiz_close'));

    if (staticModeRef.current) {
      const updated = applyLocalStatDelta(readLocalStats(), 'quiz_close');
      writeLocalStats(updated);
      setServerStats(updated);
      return;
    }

    try {
      const res = await fetch('/api/stats/event', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ type: 'quiz_close' }),
      });
      const data = await parseJsonSafe(res);
      if (data && res.ok && data.stats) {
        const normalized = normalizeSiteStats(data.stats);
        setServerStats(normalized);
        writeLocalStats(normalized);
      }
    } catch {
      // Ignore close event errors
    }
  }, []);

  const displayStats = useMemo(
    () => mergeRealSiteStats(serverStats, firestoreStats),
    [serverStats, firestoreStats],
  );

  return {
    stats: displayStats,
    firestoreStats,
    loading,
    trackQuizOpen,
    trackQuizClose,
  };
}
