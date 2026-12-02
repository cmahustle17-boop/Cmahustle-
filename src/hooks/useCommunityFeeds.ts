import { useCallback, useEffect, useState } from 'react';
import type { User } from 'firebase/auth';
import type { StudyLevel } from '../data/syllabus';
import {
  fetchPublicCommunityFeeds,
  saveCompletedQuizAttempt,
  subscribePublicCommunityFeeds,
  updateStudentLeaderboardProfile,
  type LeaderboardRecord,
  type PublicQuizAttemptRecord,
} from '../services/firestoreService';
import type { MaterialItem } from '../utils/materials';
import {
  sanitizeStudentDisplayName,
  type LocalQuizAttemptRecord,
  type ParsedQuizResult,
} from '../utils/quizResults';
import type { StudentReviewRecord } from '../utils/reviews';

const LOCAL_ATTEMPTS_KEY = 'cma_hustle_local_attempts_v1';
const LOCAL_STUDENT_NAME_KEY = 'cma_hustle_student_name_v1';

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

function readLocalStudentName(): string {
  try {
    return sanitizeStudentDisplayName(window.localStorage.getItem(LOCAL_STUDENT_NAME_KEY), '');
  } catch {
    return '';
  }
}

function writeLocalStudentName(name: string): void {
  try {
    if (name) {
      window.localStorage.setItem(LOCAL_STUDENT_NAME_KEY, name);
    } else {
      window.localStorage.removeItem(LOCAL_STUDENT_NAME_KEY);
    }
  } catch {
    // Ignore storage errors
  }
}

export function useCommunityFeeds(
  user: User | null,
  authReady: boolean,
  profileDisplayName?: string | null,
) {
  const [leaderboard, setLeaderboard] = useState<LeaderboardRecord[]>([]);
  const [cloudAttempts, setCloudAttempts] = useState<PublicQuizAttemptRecord[]>([]);
  const [localAttempts, setLocalAttempts] = useState<LocalQuizAttemptRecord[]>(() =>
    typeof window !== 'undefined' ? readLocalAttempts() : [],
  );
  const [guestName, setGuestNameState] = useState<string>(() =>
    typeof window !== 'undefined' ? readLocalStudentName() : '',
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
    } catch {
      // Real-time subscription handles updates when connectivity returns
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (!authReady) {
      return;
    }

    setLoading(true);
    let initialized = false;
    const unsub = subscribePublicCommunityFeeds({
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
  }, [authReady]);

  const updateDisplayName = useCallback(
    async (rawName: string, level: StudyLevel): Promise<string> => {
      const cleaned = sanitizeStudentDisplayName(rawName, '');
      if (!cleaned) {
        return '';
      }
      if (user) {
        return await updateStudentLeaderboardProfile(user, cleaned, level);
      }
      setGuestNameState(cleaned);
      writeLocalStudentName(cleaned);
      return cleaned;
    },
    [user],
  );

  const recordCompletedQuiz = useCallback(
    async (item: MaterialItem, result: ParsedQuizResult) => {
      const resolvedName = sanitizeStudentDisplayName(
        profileDisplayName || user?.displayName || guestName,
        'Guest Student (This Device)',
      );

      const localRecord: LocalQuizAttemptRecord = {
        id: `local_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`,
        studentName: resolvedName,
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
        await saveCompletedQuizAttempt(user, item, result, resolvedName);
      }
    },
    [user, profileDisplayName, guestName],
  );

  return {
    leaderboard,
    cloudAttempts,
    localAttempts,
    firestoreReviews,
    guestName,
    loading,
    updateDisplayName,
    recordCompletedQuiz,
    refreshFeeds: loadPublic,
  };
}
