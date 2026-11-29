import type { User } from 'firebase/auth';
import {
  collection,
  doc,
  getDoc,
  getDocs,
  limit,
  onSnapshot,
  query,
  runTransaction,
  serverTimestamp,
  setDoc,
  where,
  type Unsubscribe,
} from 'firebase/firestore';
import type { StudyLevel } from '../data/syllabus';
import { db, handleFirestoreError, OperationType } from '../firebase';
import type { MaterialItem } from '../utils/materials';
import {
  computeNextLeaderboardStats,
  type ParsedQuizResult,
} from '../utils/quizResults';
import type { StudentReviewRecord } from '../utils/reviews';
import {
  EMPTY_FIRESTORE_STATS,
  normalizeFirestoreGlobalStats,
  type FirestoreGlobalStats,
} from '../utils/stats';

export interface UserProfileRecord {
  uid: string;
  displayName: string;
  email: string;
  level: StudyLevel;
  visitCount: number;
}

export interface LeaderboardRecord {
  uid: string;
  displayName: string;
  level: StudyLevel;
  quizzesAttended: number;
  totalCorrect: number;
  totalQuestions: number;
  totalPoints: number;
  averageScorePct: number;
  bestScorePct: number;
  lastQuizTitle: string;
  lastScoreLabel: string;
  updatedAtMs: number;
}

export interface PublicQuizAttemptRecord {
  id: string;
  uid: string;
  studentName: string;
  quizTitle: string;
  quizFile: string;
  paper: string;
  subjectId: string;
  subSubject: string;
  level: StudyLevel;
  correct: number;
  wrong: number;
  skipped: number;
  totalQuestions: number;
  score: number;
  percentage: number;
  createdAtMs: number;
}

function clampString(value: unknown, maxLength: number, fallback = ''): string {
  const clean = typeof value === 'string' ? value.trim() : '';
  if (!clean) return fallback.slice(0, maxLength);
  return clean.slice(0, maxLength);
}

function safeId(value: string, fallback: string): string {
  const cleaned = value.replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 64);
  return cleaned || fallback;
}

function toTimestampMs(raw: unknown): number {
  if (raw && typeof raw === 'object' && 'toMillis' in raw) {
    const fn = (raw as { toMillis?: () => number }).toMillis;
    if (typeof fn === 'function') {
      const ms = fn.call(raw);
      if (Number.isFinite(ms)) return ms;
    }
  }
  return Date.now();
}

function makeDocId(prefix: string): string {
  const rand =
    typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
      ? crypto.randomUUID().replace(/-/g, '').slice(0, 16)
      : `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 10)}`;
  return `${prefix}_${rand}`.replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 120);
}

function resolveDisplayName(user: User): string {
  const fromProfile = clampString(user.displayName, 80);
  if (fromProfile) return fromProfile;
  const emailPrefix = clampString(user.email?.split('@')[0], 80);
  return emailPrefix || 'CMA Student';
}

export async function fetchPublicSiteStats(): Promise<FirestoreGlobalStats> {
  const path = 'siteStats/overview';
  try {
    const snap = await getDoc(doc(db, 'siteStats', 'overview'));
    if (!snap.exists()) {
      return { ...EMPTY_FIRESTORE_STATS };
    }
    return normalizeFirestoreGlobalStats(snap.data());
  } catch {
    // Public guest offline or rules fallback: return zero without breaking UI
    return { ...EMPTY_FIRESTORE_STATS };
  }
}

export async function recordSignedInSessionVisit(
  user: User,
  preferredLevel: StudyLevel,
): Promise<{
  profile: UserProfileRecord;
  siteStats: FirestoreGlobalStats;
}> {
  const uid = safeId(user.uid, 'student');
  const displayName = resolveDisplayName(user);
  const email = clampString(user.email, 160, `${uid}@student.cma`);
  const userRef = doc(db, 'users', uid);
  const leaderboardRef = doc(db, 'leaderboard', uid);
  const statsRef = doc(db, 'siteStats', 'overview');

  try {
    return await runTransaction(db, async (tx) => {
      const [userSnap, leaderboardSnap, statsSnap] = await Promise.all([
        tx.get(userRef),
        tx.get(leaderboardRef),
        tx.get(statsRef),
      ]);

      let nextVisitCount = 1;
      let activeLevel: StudyLevel = preferredLevel;

      if (!userSnap.exists()) {
        tx.set(userRef, {
          uid,
          displayName,
          email,
          level: preferredLevel,
          visitCount: 1,
          createdAt: serverTimestamp(),
          lastSeenAt: serverTimestamp(),
        });
      } else {
        const data = userSnap.data();
        const currentCount = Number.isFinite(Number(data.visitCount))
          ? Math.max(0, Math.floor(Number(data.visitCount)))
          : 0;
        nextVisitCount = Math.min(1000000, currentCount + 1);
        activeLevel = data.level === 'Intermediate' ? 'Intermediate' : 'Foundation';

        tx.update(userRef, {
          displayName,
          email,
          level: activeLevel,
          visitCount: nextVisitCount,
          lastSeenAt: serverTimestamp(),
        });
      }

      if (!leaderboardSnap.exists()) {
        tx.set(leaderboardRef, {
          uid,
          displayName,
          level: activeLevel,
          quizzesAttended: 0,
          totalCorrect: 0,
          totalQuestions: 0,
          totalPoints: 0,
          averageScorePct: 0,
          bestScorePct: 0,
          lastQuizTitle: '',
          lastScoreLabel: '',
          isPublic: true,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      }

      let nextTotalVisits = 1;
      let nextTotalQuizAttends = 0;

      if (!statsSnap.exists()) {
        tx.set(statsRef, {
          totalVisits: 1,
          totalQuizAttends: 0,
          isPublic: true,
          updatedAt: serverTimestamp(),
        });
      } else {
        const rawStats = statsSnap.data();
        const statsData = normalizeFirestoreGlobalStats(rawStats);
        const hasQuizAttendsField = typeof rawStats.totalQuizAttends === 'number';
        nextTotalVisits = statsData.totalVisits + 1;
        nextTotalQuizAttends = statsData.totalQuizAttends;
        tx.update(statsRef, {
          totalVisits: nextTotalVisits,
          ...(hasQuizAttendsField ? {} : { totalQuizAttends: nextTotalQuizAttends }),
          updatedAt: serverTimestamp(),
        });
      }

      return {
        profile: {
          uid,
          displayName,
          email,
          level: activeLevel,
          visitCount: nextVisitCount,
        },
        siteStats: {
          totalVisits: nextTotalVisits,
          totalQuizAttends: nextTotalQuizAttends,
        },
      };
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, `users/${uid}`);
  }
}

export async function incrementFirestoreQuizAttend(): Promise<FirestoreGlobalStats> {
  const statsRef = doc(db, 'siteStats', 'overview');
  try {
    return await runTransaction(db, async (tx) => {
      const snap = await tx.get(statsRef);
      if (!snap.exists()) {
        tx.set(statsRef, {
          totalVisits: 0,
          totalQuizAttends: 1,
          isPublic: true,
          updatedAt: serverTimestamp(),
        });
        return { totalVisits: 0, totalQuizAttends: 1 };
      }
      const rawStats = snap.data();
      const existing = normalizeFirestoreGlobalStats(rawStats);
      const nextAttends = existing.totalQuizAttends + 1;
      tx.update(statsRef, {
        totalQuizAttends: nextAttends,
        updatedAt: serverTimestamp(),
      });
      return {
        totalVisits: existing.totalVisits,
        totalQuizAttends: nextAttends,
      };
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, 'siteStats/overview');
  }
}

export async function saveCompletedQuizAttempt(
  user: User,
  item: MaterialItem,
  result: ParsedQuizResult,
): Promise<void> {
  const uid = safeId(user.uid, 'student');
  const studentName = resolveDisplayName(user);
  const attemptId = makeDocId('qa');
  const attemptRef = doc(db, 'quizAttempts', attemptId);
  const leaderboardRef = doc(db, 'leaderboard', uid);

  const safeTitle = clampString(item.title, 180, 'CMA Practice Quiz');
  const safeFile = clampString(item.file, 240, 'quiz.html');
  const safePaper = clampString(item.paper, 140, 'CMA Paper');
  const safeSubjectId = safeId(item.subjectId, 'paper-1');
  const safeSubSubject = clampString(item.subSubject, 80, 'General');
  const level: StudyLevel = item.level === 'Intermediate' ? 'Intermediate' : 'Foundation';

  try {
    await runTransaction(db, async (tx) => {
      const lbSnap = await tx.get(leaderboardRef);

      tx.set(attemptRef, {
        uid,
        studentName,
        quizTitle: safeTitle,
        quizFile: safeFile,
        paper: safePaper,
        subjectId: safeSubjectId,
        subSubject: safeSubSubject,
        level,
        correct: result.correct,
        wrong: result.wrong,
        skipped: result.skipped,
        totalQuestions: result.totalQuestions,
        score: result.score,
        percentage: result.percentage,
        isPublic: true,
        createdAt: serverTimestamp(),
      });

      if (!lbSnap.exists()) {
        tx.set(leaderboardRef, {
          uid,
          displayName: studentName,
          level,
          quizzesAttended: 0,
          totalCorrect: 0,
          totalQuestions: 0,
          totalPoints: 0,
          averageScorePct: 0,
          bestScorePct: 0,
          lastQuizTitle: '',
          lastScoreLabel: '',
          isPublic: true,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
        return;
      }

      const prev = lbSnap.data();
      const next = computeNextLeaderboardStats(
        {
          quizzesAttended: Number(prev.quizzesAttended ?? 0),
          totalCorrect: Number(prev.totalCorrect ?? 0),
          totalQuestions: Number(prev.totalQuestions ?? 0),
          totalPoints: Number(prev.totalPoints ?? 0),
          bestScorePct: Number(prev.bestScorePct ?? 0),
        },
        result,
        safeTitle,
      );

      tx.update(leaderboardRef, {
        quizzesAttended: next.quizzesAttended,
        totalCorrect: next.totalCorrect,
        totalQuestions: next.totalQuestions,
        totalPoints: next.totalPoints,
        averageScorePct: next.averageScorePct,
        bestScorePct: next.bestScorePct,
        lastQuizTitle: next.lastQuizTitle,
        lastScoreLabel: next.lastScoreLabel,
        updatedAt: serverTimestamp(),
      });
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, `quizAttempts/${attemptId}`);
  }
}

export async function submitFirestoreFeedback(
  user: User,
  input: {
    authorName: string;
    level: StudyLevel;
    rating: number;
    message: string;
  },
): Promise<StudentReviewRecord> {
  const uid = safeId(user.uid, 'student');
  const feedbackId = makeDocId('fb');
  const ref = doc(db, 'feedback', feedbackId);
  const authorName = clampString(input.authorName, 80, resolveDisplayName(user));
  const message = clampString(input.message, 500);
  const rating = Math.max(1, Math.min(5, Math.round(input.rating)));
  const level: StudyLevel = input.level === 'Intermediate' ? 'Intermediate' : 'Foundation';

  try {
    await setDoc(ref, {
      uid,
      authorName,
      level,
      rating,
      message,
      isPublic: true,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return {
      id: feedbackId,
      authorName,
      level,
      rating,
      message,
      createdAtMs: Date.now(),
    };
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, `feedback/${feedbackId}`);
  }
}

function mapLeaderboardSnapshot(
  docs: Array<{ id: string; data: () => Record<string, unknown> }>,
): LeaderboardRecord[] {
  return docs
    .map((d) => {
      const data = d.data();
      return {
        uid: String(data.uid ?? d.id),
        displayName: String(data.displayName ?? 'CMA Student'),
        level: (data.level === 'Intermediate' ? 'Intermediate' : 'Foundation') as StudyLevel,
        quizzesAttended: Number(data.quizzesAttended ?? 0),
        totalCorrect: Number(data.totalCorrect ?? 0),
        totalQuestions: Number(data.totalQuestions ?? 0),
        totalPoints: Number(data.totalPoints ?? 0),
        averageScorePct: Number(data.averageScorePct ?? 0),
        bestScorePct: Number(data.bestScorePct ?? 0),
        lastQuizTitle: String(data.lastQuizTitle ?? ''),
        lastScoreLabel: String(data.lastScoreLabel ?? ''),
        updatedAtMs: toTimestampMs(data.updatedAt),
      };
    })
    .filter((entry) => entry.quizzesAttended > 0)
    .sort((a, b) => {
      if (b.quizzesAttended !== a.quizzesAttended) {
        return b.quizzesAttended - a.quizzesAttended;
      }
      return b.averageScorePct - a.averageScorePct;
    });
}

function mapQuizAttemptsSnapshot(
  docs: Array<{ id: string; data: () => Record<string, unknown> }>,
): PublicQuizAttemptRecord[] {
  return docs
    .map((d) => {
      const data = d.data();
      return {
        id: d.id,
        uid: String(data.uid ?? ''),
        studentName: String(data.studentName ?? 'CMA Student'),
        quizTitle: String(data.quizTitle ?? 'CMA Quiz'),
        quizFile: String(data.quizFile ?? ''),
        paper: String(data.paper ?? ''),
        subjectId: String(data.subjectId ?? ''),
        subSubject: String(data.subSubject ?? ''),
        level: (data.level === 'Intermediate' ? 'Intermediate' : 'Foundation') as StudyLevel,
        correct: Number(data.correct ?? 0),
        wrong: Number(data.wrong ?? 0),
        skipped: Number(data.skipped ?? 0),
        totalQuestions: Number(data.totalQuestions ?? 0),
        score: Number(data.score ?? 0),
        percentage: Number(data.percentage ?? 0),
        createdAtMs: toTimestampMs(data.createdAt),
      };
    })
    .sort((a, b) => b.createdAtMs - a.createdAtMs);
}

function mapFeedbackSnapshot(
  docs: Array<{ id: string; data: () => Record<string, unknown> }>,
): StudentReviewRecord[] {
  return docs
    .map((d) => {
      const data = d.data();
      return {
        id: d.id,
        authorName: String(data.authorName ?? 'CMA Student'),
        level: (data.level === 'Intermediate' ? 'Intermediate' : 'Foundation') as StudyLevel,
        rating: Number(data.rating ?? 5),
        message: String(data.message ?? ''),
        createdAtMs: toTimestampMs(data.createdAt),
      };
    })
    .sort((a, b) => b.createdAtMs - a.createdAtMs);
}

export async function fetchPublicCommunityFeeds(): Promise<{
  leaderboard: LeaderboardRecord[];
  attempts: PublicQuizAttemptRecord[];
  feedback: StudentReviewRecord[];
}> {
  try {
    const [lbSnap, attemptsSnap, fbSnap] = await Promise.all([
      getDocs(query(collection(db, 'leaderboard'), where('isPublic', '==', true), limit(40))),
      getDocs(query(collection(db, 'quizAttempts'), where('isPublic', '==', true), limit(40))),
      getDocs(query(collection(db, 'feedback'), where('isPublic', '==', true), limit(60))),
    ]);

    return {
      leaderboard: mapLeaderboardSnapshot(lbSnap.docs),
      attempts: mapQuizAttemptsSnapshot(attemptsSnap.docs),
      feedback: mapFeedbackSnapshot(fbSnap.docs),
    };
  } catch {
    return { leaderboard: [], attempts: [], feedback: [] };
  }
}

export function subscribeAuthenticatedSiteStats(
  onData: (stats: FirestoreGlobalStats) => void,
): Unsubscribe {
  const path = 'siteStats/overview';
  return onSnapshot(
    doc(db, 'siteStats', 'overview'),
    (snap) => {
      if (!snap.exists()) {
        onData({ ...EMPTY_FIRESTORE_STATS });
        return;
      }
      onData(normalizeFirestoreGlobalStats(snap.data()));
    },
    (error) => {
      handleFirestoreError(error, OperationType.GET, path);
    },
  );
}

export function subscribeAuthenticatedCommunityFeeds(callbacks: {
  onLeaderboard: (entries: LeaderboardRecord[]) => void;
  onAttempts: (attempts: PublicQuizAttemptRecord[]) => void;
  onFeedback: (reviews: StudentReviewRecord[]) => void;
}): Unsubscribe {
  const unsubLb = onSnapshot(
    query(collection(db, 'leaderboard'), where('isPublic', '==', true), limit(40)),
    (snap) => callbacks.onLeaderboard(mapLeaderboardSnapshot(snap.docs)),
    (error) => handleFirestoreError(error, OperationType.LIST, 'leaderboard'),
  );

  const unsubAttempts = onSnapshot(
    query(collection(db, 'quizAttempts'), where('isPublic', '==', true), limit(40)),
    (snap) => callbacks.onAttempts(mapQuizAttemptsSnapshot(snap.docs)),
    (error) => handleFirestoreError(error, OperationType.LIST, 'quizAttempts'),
  );

  const unsubFeedback = onSnapshot(
    query(collection(db, 'feedback'), where('isPublic', '==', true), limit(60)),
    (snap) => callbacks.onFeedback(mapFeedbackSnapshot(snap.docs)),
    (error) => handleFirestoreError(error, OperationType.LIST, 'feedback'),
  );

  return () => {
    unsubLb();
    unsubAttempts();
    unsubFeedback();
  };
}
