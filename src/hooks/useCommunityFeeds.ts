import { useCallback, useEffect, useState } from 'react';
import type { User } from 'firebase/auth';
import {
  fetchPublicCommunityFeeds,
  saveCompletedQuizAttempt,
  subscribeAuthenticatedCommunityFeeds,
  type LeaderboardRecord,
  type PublicQuizAttemptRecord,
} from '../services/firestoreService';
import type { MaterialItem } from '../utils/materials';
import type { LocalQuizAttemptRecord, ParsedQuizResult } from '../utils/quizResults';
import type { StudentReviewRecord } from '../utils/reviews';

const LOCAL_ATTEMPTS_KEY = 'cma_hustle_local_attempts_v1';

function readLocalAttempts(): LocalQuizAttemptRecord[] {
  try {
    const raw = window.localStorage.getItem(LOCAL_ATTEMPTS_KEY);
    if (!raw) return [];
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(
      (item): item is LocalQuizAttemptRecord =>
        Boolean(item) &&
        typeof item === 'object' &&
        typeof (item as LocalQuizAttemptRecord).id === 'string' &&
        typeof (item as LocalQuizAttemptRecord).quizTitle === 'string',
    );
  } catch {
    return [];
  }
}

function writeLocalAttempts(records: LocalQuizAttemptRecord[]): void {
  try {
    window.localStorage.setItem(LOCAL_ATTEMPTS_KEY, JSON.stringify(records.slice(0, 40)));
  } catch {
    // Ignore storage quota errors
  }
}

export function useCommunityFeeds(user: User | null, authReady: boolean) {
  const [leaderboard, setLeaderboard] = useState<LeaderboardRecord[]>([]);
  const [cloudAttempts, setCloudAttempts] = useState<PublicQuizAttemptRecord[]>([]);
  const [localAttempts, setLocalAttempts] = useState<LocalQuizAttemptRecord[]>(() =>
    typeof window !== 'undefined' ? readLocalAttempts() : [],
  );
  const [firestoreReviews, setFirestoreReviews] = useState<StudentReviewRecord[]>([]);
  const [loading, setLoading] = useState(true);

  const loadPublic = useCallback(async () => {
    setLoading(true);
    try {
      const feeds = await fetchPublicCommunityFeeds();
      setLeaderboard(feeds.leaderboard);
      setCloudAttempts(feeds.attempts);
      setFirestoreReviews(feeds.feedback);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (!authReady) {
      return;
    }

    if (user) {
      setLoading(true);
      let initialized = false;
      const unsub = subscribeAuthenticatedCommunityFeeds({
        onLeaderboard: (entries) => {
          setLeaderboard(entries);
          if (!initialized) {
            initialized = true;
            setLoading(false);
          }
        },
        onAttempts: (attempts) => {
          setCloudAttempts(attempts);
          if (!initialized) {
            initialized = true;
            setLoading(false);
          }
        },
        onFeedback: (feedback) => {
          setFirestoreReviews(feedback);
          if (!initialized) {
            initialized = true;
            setLoading(false);
          }
        },
      });
      return () => unsub();
    }

    void loadPublic();
  }, [authReady, user, loadPublic]);

  const recordCompletedQuiz = useCallback(
    async (item: MaterialItem, result: ParsedQuizResult) => {
      const localRecord: LocalQuizAttemptRecord = {
        id: `local_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`,
        studentName: user?.displayName?.trim() || 'Guest Student (This Device)',
        quizTitle: item.title,
        quizFile: item.file,
        paper: item.paper,
        subjectId: item.subjectId,
        subSubject: item.subSubject,
        level: item.level,
        correct: result.correct,
        wrong: result.wrong,
        skipped: result.skipped,
        totalQuestions: result.totalQuestions,
        score: result.score,
        percentage: result.percentage,
        createdAtMs: Date.now(),
      };

      setLocalAttempts((prev) => {
        const next = [localRecord, ...prev].slice(0, 40);
        writeLocalAttempts(next);
        return next;
      });

      if (user) {
        await saveCompletedQuizAttempt(user, item, result);
      }
    },
    [user],
  );

  return {
    leaderboard,
    cloudAttempts,
    localAttempts,
    firestoreReviews,
    loading,
    recordCompletedQuiz,
    refreshFeeds: loadPublic,
  };
}
