import type { User } from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  getDocs,
  limit,
  onSnapshot,
  query,
  runTransaction,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  type Unsubscribe,
} from 'firebase/firestore';
import type { StudyLevel } from '../data/syllabus';
import { db, handleFirestoreError, OperationType } from '../firebase';
import type { DoubtPostRecord, DoubtReplyRecord } from '../utils/discussions';
import type { MaterialItem } from '../utils/materials';
import {
  computeNextLeaderboardStats,
  sanitizeStudentDisplayName,
  sortLeaderboardEntries,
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
  return { ...EMPTY_FIRESTORE_STATS };
}

export async function recordSignedInSessionVisit(
  user: User,
  preferredLevel: StudyLevel,
): Promise<{
  profile: UserProfileRecord;
  siteStats: FirestoreGlobalStats;
}> {
  const uid = safeId(user.uid, 'student');
  const fallbackName = resolveDisplayName(user);
  const email = clampString(user.email, 160, `${uid}@student.cma`);
  const userRef = doc(db, 'users', uid);
  const statsRef = doc(db, 'siteStats', 'overview');

  try {
    return await runTransaction(db, async (tx) => {
      const [userSnap, statsSnap] = await Promise.all([
        tx.get(userRef),
        tx.get(statsRef),
      ]);

      let nextVisitCount = 1;
      let activeLevel: StudyLevel = preferredLevel;
      let resolvedName = fallbackName;

      if (!userSnap.exists()) {
        tx.set(userRef, {
          uid,
          displayName: resolvedName,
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
        resolvedName = sanitizeStudentDisplayName(data.displayName, fallbackName);

        tx.update(userRef, {
          displayName: resolvedName,
          email,
          level: activeLevel,
          visitCount: nextVisitCount,
          lastSeenAt: serverTimestamp(),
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
          displayName: resolvedName,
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

export async function updateStudentLeaderboardProfile(
  user: User,
  rawName: string,
  level: StudyLevel,
): Promise<string> {
  const uid = safeId(user.uid, 'student');
  const displayName = sanitizeStudentDisplayName(rawName, resolveDisplayName(user));
  const email = clampString(user.email, 160, `${uid}@student.cma`);
  const userRef = doc(db, 'users', uid);
  const leaderboardRef = doc(db, 'leaderboard', uid);

  try {
    await runTransaction(db, async (tx) => {
      const [userSnap, lbSnap] = await Promise.all([
        tx.get(userRef),
        tx.get(leaderboardRef),
      ]);

      if (!userSnap.exists()) {
        tx.set(userRef, {
          uid,
          displayName,
          email,
          level,
          visitCount: 1,
          createdAt: serverTimestamp(),
          lastSeenAt: serverTimestamp(),
        });
      } else {
        tx.update(userRef, {
          displayName,
          level,
          lastSeenAt: serverTimestamp(),
        });
      }

      if (lbSnap.exists()) {
        const existingAttended = Number(lbSnap.data().quizzesAttended ?? 0);
        tx.update(leaderboardRef, {
          displayName,
          level,
          isPublic: existingAttended > 0,
          updatedAt: serverTimestamp(),
        });
      }
    });
    return displayName;
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, `leaderboard/${uid}`);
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
  preferredDisplayName?: string,
): Promise<void> {
  const uid = safeId(user.uid, 'student');
  const fallbackName = sanitizeStudentDisplayName(
    preferredDisplayName,
    resolveDisplayName(user),
  );
  const attemptId = makeDocId('qa');
  const attemptRef = doc(db, 'quizAttempts', attemptId);
  const leaderboardRef = doc(db, 'leaderboard', uid);
  const userRef = doc(db, 'users', uid);

  const safeTitle = clampString(item.title, 180, 'CMA Practice Quiz');
  const safeFile = clampString(item.file, 240, 'quiz.html');
  const safePaper = clampString(item.paper, 140, 'CMA Paper');
  const safeSubjectId = safeId(item.subjectId, 'paper-1');
  const safeSubSubject = clampString(item.subSubject, 80, 'General');
  const level: StudyLevel = item.level === 'Intermediate' ? 'Intermediate' : 'Foundation';

  try {
    await runTransaction(db, async (tx) => {
      const [lbSnap, userSnap] = await Promise.all([
        tx.get(leaderboardRef),
        tx.get(userRef),
      ]);

      const storedProfileName = userSnap.exists() ? userSnap.data().displayName : undefined;
      const storedLbName = lbSnap.exists() ? lbSnap.data().displayName : undefined;
      const studentName = sanitizeStudentDisplayName(
        storedLbName || storedProfileName || fallbackName,
        fallbackName,
      );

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
        const firstStats = computeNextLeaderboardStats(
          {
            quizzesAttended: 0,
            totalCorrect: 0,
            totalQuestions: 0,
            totalPoints: 0,
            bestScorePct: 0,
          },
          result,
          safeTitle,
        );

        tx.set(leaderboardRef, {
          uid,
          displayName: studentName,
          level,
          quizzesAttended: firstStats.quizzesAttended,
          totalCorrect: firstStats.totalCorrect,
          totalQuestions: firstStats.totalQuestions,
          totalPoints: firstStats.totalPoints,
          averageScorePct: firstStats.averageScorePct,
          bestScorePct: firstStats.bestScorePct,
          lastQuizTitle: firstStats.lastQuizTitle,
          lastScoreLabel: firstStats.lastScoreLabel,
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
        displayName: studentName,
        level,
        quizzesAttended: next.quizzesAttended,
        totalCorrect: next.totalCorrect,
        totalQuestions: next.totalQuestions,
        totalPoints: next.totalPoints,
        averageScorePct: next.averageScorePct,
        bestScorePct: next.bestScorePct,
        lastQuizTitle: next.lastQuizTitle,
        lastScoreLabel: next.lastScoreLabel,
        isPublic: true,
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
  const mapped = docs.map((d) => {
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
  });
  return sortLeaderboardEntries(mapped);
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
    const [lbSnap, attemptsSnap, feedbackSnap] = await Promise.all([
      getDocs(query(collection(db, 'leaderboard'), where('isPublic', '==', true), limit(100))),
      getDocs(query(collection(db, 'quizAttempts'), where('isPublic', '==', true), limit(40))),
      getDocs(query(collection(db, 'feedback'), where('isPublic', '==', true), limit(60))),
    ]);

    return {
      leaderboard: mapLeaderboardSnapshot(lbSnap.docs),
      attempts: mapQuizAttemptsSnapshot(attemptsSnap.docs),
      feedback: mapFeedbackSnapshot(feedbackSnap.docs),
    };
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, 'leaderboard');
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

export function subscribePublicCommunityFeeds(callbacks: {
  onLeaderboard: (entries: LeaderboardRecord[]) => void;
  onAttempts: (attempts: PublicQuizAttemptRecord[]) => void;
  onFeedback: (reviews: StudentReviewRecord[]) => void;
}): Unsubscribe {
  const unsubLb = onSnapshot(
    query(collection(db, 'leaderboard'), where('isPublic', '==', true), limit(100)),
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

export function subscribeAuthenticatedCommunityFeeds(
  _rawUid: string,
  callbacks: {
    onLeaderboard: (entries: LeaderboardRecord[]) => void;
    onAttempts: (attempts: PublicQuizAttemptRecord[]) => void;
    onFeedback: (reviews: StudentReviewRecord[]) => void;
  },
): Unsubscribe {
  return subscribePublicCommunityFeeds(callbacks);
}

function mapDoubtPostsSnapshot(
  docs: Array<{ id: string; data: () => Record<string, unknown> }>,
): Omit<DoubtPostRecord, 'replies' | 'replyCount'>[] {
  return docs
    .map((d) => {
      const data = d.data();
      const rawSubjectId = String(data.subjectId ?? 'paper-1');
      return {
        id: d.id,
        uid: String(data.uid ?? ''),
        authorName: String(data.authorName ?? 'CMA Student'),
        level: (data.level === 'Intermediate' ? 'Intermediate' : 'Foundation') as StudyLevel,
        subjectId: /^paper-(?:[1-9]|1[0-2])$/.test(rawSubjectId) ? rawSubjectId : 'paper-1',
        paper: String(data.paper ?? 'Paper 1'),
        topic: String(data.topic ?? 'General Doubt'),
        title: String(data.title ?? ''),
        body: String(data.body ?? ''),
        resolved: Boolean(data.resolved),
        helpfulCount: Number(data.helpfulCount ?? 0),
        createdAtMs: toTimestampMs(data.createdAt),
        updatedAtMs: toTimestampMs(data.updatedAt),
      };
    })
    .sort((a, b) => b.createdAtMs - a.createdAtMs);
}

function mapDoubtRepliesSnapshot(
  docs: Array<{ id: string; data: () => Record<string, unknown> }>,
): DoubtReplyRecord[] {
  return docs
    .map((d) => {
      const data = d.data();
      return {
        id: d.id,
        postId: String(data.postId ?? ''),
        uid: String(data.uid ?? ''),
        authorName: String(data.authorName ?? 'CMA Peer'),
        body: String(data.body ?? ''),
        helpfulCount: Number(data.helpfulCount ?? 0),
        createdAtMs: toTimestampMs(data.createdAt),
      };
    })
    .sort((a, b) => a.createdAtMs - b.createdAtMs);
}

export function subscribePublicDiscussions(callbacks: {
  onPosts: (posts: Omit<DoubtPostRecord, 'replies' | 'replyCount'>[]) => void;
  onReplies: (replies: DoubtReplyRecord[]) => void;
}): Unsubscribe {
  const unsubPosts = onSnapshot(
    query(collection(db, 'doubtPosts'), where('isPublic', '==', true), limit(80)),
    (snap) => callbacks.onPosts(mapDoubtPostsSnapshot(snap.docs)),
    (error) => handleFirestoreError(error, OperationType.LIST, 'doubtPosts'),
  );

  const unsubReplies = onSnapshot(
    query(collection(db, 'doubtReplies'), where('isPublic', '==', true), limit(200)),
    (snap) => callbacks.onReplies(mapDoubtRepliesSnapshot(snap.docs)),
    (error) => handleFirestoreError(error, OperationType.LIST, 'doubtReplies'),
  );

  return () => {
    unsubPosts();
    unsubReplies();
  };
}

export async function createFirestoreDoubtPost(
  user: User,
  input: {
    authorName: string;
    level: StudyLevel;
    subjectId: string;
    paper: string;
    topic: string;
    title: string;
    body: string;
  },
): Promise<DoubtPostRecord> {
  const uid = safeId(user.uid, 'student');
  const postId = makeDocId('dp');
  const ref = doc(db, 'doubtPosts', postId);
  const authorName = clampString(input.authorName, 60, resolveDisplayName(user));
  const level: StudyLevel = input.level === 'Intermediate' ? 'Intermediate' : 'Foundation';
  const subjectId = /^paper-(?:[1-9]|1[0-2])$/.test(input.subjectId) ? input.subjectId : 'paper-1';
  const paper = clampString(input.paper, 120, 'CMA Paper');
  const topic = clampString(input.topic, 80, 'General Doubt');
  const title = clampString(input.title, 140);
  const body = clampString(input.body, 1200);

  try {
    await setDoc(ref, {
      uid,
      authorName,
      level,
      subjectId,
      paper,
      topic,
      title,
      body,
      resolved: false,
      helpfulCount: 0,
      isPublic: true,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    const now = Date.now();
    return {
      id: postId,
      uid,
      authorName,
      level,
      subjectId,
      paper,
      topic,
      title,
      body,
      resolved: false,
      helpfulCount: 0,
      replyCount: 0,
      createdAtMs: now,
      updatedAtMs: now,
      replies: [],
    };
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, `doubtPosts/${postId}`);
  }
}

export async function createFirestoreDoubtReply(
  user: User,
  input: {
    postId: string;
    authorName: string;
    body: string;
  },
): Promise<DoubtReplyRecord> {
  const uid = safeId(user.uid, 'student');
  const replyId = makeDocId('dr');
  const postId = safeId(input.postId, '');
  const ref = doc(db, 'doubtReplies', replyId);
  const authorName = clampString(input.authorName, 60, resolveDisplayName(user));
  const body = clampString(input.body, 800);

  try {
    await setDoc(ref, {
      postId,
      uid,
      authorName,
      body,
      helpfulCount: 0,
      isPublic: true,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return {
      id: replyId,
      postId,
      uid,
      authorName,
      body,
      helpfulCount: 0,
      createdAtMs: Date.now(),
    };
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, `doubtReplies/${replyId}`);
  }
}

export async function toggleFirestoreDoubtResolved(
  postId: string,
  resolved: boolean,
): Promise<void> {
  const path = `doubtPosts/${postId}`;
  try {
    await updateDoc(doc(db, 'doubtPosts', postId), {
      resolved,
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, path);
  }
}

export async function upvoteFirestoreDoubtPost(postId: string): Promise<void> {
  const ref = doc(db, 'doubtPosts', postId);
  try {
    await runTransaction(db, async (tx) => {
      const snap = await tx.get(ref);
      if (!snap.exists()) return;
      const current = Number(snap.data().helpfulCount ?? 0);
      tx.update(ref, {
        helpfulCount: Math.min(1000000, current + 1),
        updatedAt: serverTimestamp(),
      });
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, `doubtPosts/${postId}`);
  }
}

export async function deleteFirestoreDoubtPost(postId: string): Promise<void> {
  const path = `doubtPosts/${postId}`;
  try {
    await deleteDoc(doc(db, 'doubtPosts', postId));
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, path);
  }
}

export async function deleteFirestoreDoubtReply(replyId: string): Promise<void> {
  const path = `doubtReplies/${replyId}`;
  try {
    await deleteDoc(doc(db, 'doubtReplies', replyId));
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, path);
  }
}
