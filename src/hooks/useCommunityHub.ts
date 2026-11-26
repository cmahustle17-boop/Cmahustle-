import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  createUserWithEmailAndPassword,
  getRedirectResult,
  onAuthStateChanged,
  signInWithEmailAndPassword,
  signInWithPopup,
  signInWithRedirect,
  signOut,
  updateProfile,
  type User,
} from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  increment,
  limit,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  Timestamp,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import type { StudyLevel } from '../data/syllabus';
import {
  ADMIN_EMAIL,
  auth,
  db,
  googleProvider,
  handleFirestoreError,
  OperationType,
} from '../firebase';
import {
  clampString,
  computeCommunityOverview,
  computeUpdatedLeaderboardStats,
  PAPER_MAX_LENGTH,
  QUIZ_FILE_MAX_LENGTH,
  QUIZ_TITLE_MAX_LENGTH,
  sanitizeDisplayName,
  SUB_SUBJECT_MAX_LENGTH,
  SUBJECT_ID_MAX_LENGTH,
  validateFeedbackInput,
  type LeaderboardEntryRecord,
  type ParsedQuizResult,
  type QuizAttemptRecord,
  type StudentFeedbackRecord,
  type UserProfileRecord,
} from '../utils/community';
import {
  normalizeFullName,
  resolveStudentAuthEmail,
  validatePasswordInput,
} from '../utils/authCredentials';
import { parseAuthError } from '../utils/authErrors';
import type { MaterialItem } from '../utils/materials';

function timestampToMs(value: unknown): number {
  if (value instanceof Timestamp) {
    return value.toMillis();
  }
  if (value && typeof value === 'object' && 'toMillis' in value && typeof (value as { toMillis: () => number }).toMillis === 'function') {
    return (value as { toMillis: () => number }).toMillis();
  }
  return 0;
}

export function useCommunityHub(activeLevel: StudyLevel) {
  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [authBusy, setAuthBusy] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);
  const [authSuggestNewTab, setAuthSuggestNewTab] = useState(false);

  const [leaderboard, setLeaderboard] = useState<LeaderboardEntryRecord[]>([]);
  const [attempts, setAttempts] = useState<QuizAttemptRecord[]>([]);
  const [feedbackList, setFeedbackList] = useState<StudentFeedbackRecord[]>([]);
  const [adminUsers, setAdminUsers] = useState<UserProfileRecord[]>([]);
  const [myProfile, setMyProfile] = useState<UserProfileRecord | null>(null);
  const [totalVisits, setTotalVisits] = useState(0);
  const [dataLoading, setDataLoading] = useState(true);

  const sessionRecordedForUidRef = useRef<string | null>(null);
  const inFlightSessionRef = useRef<Map<string, Promise<void>>>(new Map());
  const pendingAuthSetupRef = useRef(false);

  const isAdmin = Boolean(user?.emailVerified && user.email === ADMIN_EMAIL);

  const clearAuthError = useCallback(() => {
    setAuthError(null);
    setAuthSuggestNewTab(false);
  }, []);

  const ensureStudentSession = useCallback(
    async (firebaseUser: User, preferredLevel: StudyLevel, explicitDisplayName?: string) => {
      if (firebaseUser.isAnonymous || !firebaseUser.email) {
        return;
      }

      const uid = firebaseUser.uid;
      const sessionKey = `cma_visit_${uid}`;
      const alreadyCountedThisSession =
        sessionRecordedForUidRef.current === uid ||
        (typeof window !== 'undefined' && window.sessionStorage.getItem(sessionKey) === '1');

      if (alreadyCountedThisSession) {
        return;
      }

      const existingPromise = inFlightSessionRef.current.get(uid);
      if (existingPromise) {
        return existingPromise;
      }

      const displayName = sanitizeDisplayName(
        explicitDisplayName ?? firebaseUser.displayName,
        firebaseUser.email,
      );
      const email = clampString(firebaseUser.email, 160, 'student@cma.local');

      const userRef = doc(db, 'users', uid);
      const lbRef = doc(db, 'leaderboard', uid);
      const statsRef = doc(db, 'siteStats', 'overview');

      const promise = (async () => {
        try {
          const [userSnap, lbSnap, statsSnap] = await Promise.all([
            getDoc(userRef),
            getDoc(lbRef),
            getDoc(statsRef),
          ]);

          const batch = writeBatch(db);

          if (!userSnap.exists()) {
            batch.set(userRef, {
              uid,
              displayName,
              email,
              level: preferredLevel,
              visitCount: 1,
              createdAt: serverTimestamp(),
              lastSeenAt: serverTimestamp(),
            });
          } else {
            const prevLevel = userSnap.data().level;
            const keptLevel: StudyLevel =
              prevLevel === 'Foundation' || prevLevel === 'Intermediate'
                ? prevLevel
                : preferredLevel;
            batch.update(userRef, {
              displayName,
              email,
              level: keptLevel,
              visitCount: increment(1),
              lastSeenAt: serverTimestamp(),
            });
          }

          if (!lbSnap.exists()) {
            batch.set(lbRef, {
              uid,
              displayName,
              level: preferredLevel,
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
          } else if (lbSnap.data().displayName !== displayName) {
            batch.update(lbRef, {
              displayName,
              updatedAt: serverTimestamp(),
            });
          }

          if (!statsSnap.exists()) {
            batch.set(statsRef, {
              totalVisits: 1,
              isPublic: true,
              updatedAt: serverTimestamp(),
            });
          } else {
            batch.update(statsRef, {
              totalVisits: increment(1),
              updatedAt: serverTimestamp(),
            });
          }

          await batch.commit();
          sessionRecordedForUidRef.current = uid;
          if (typeof window !== 'undefined') {
            window.sessionStorage.setItem(sessionKey, '1');
          }
        } catch (error) {
          handleFirestoreError(error, OperationType.WRITE, `users/${uid}`);
        } finally {
          inFlightSessionRef.current.delete(uid);
        }
      })();

      inFlightSessionRef.current.set(uid, promise);
      return promise;
    },
    [],
  );

  useEffect(() => {
    void getRedirectResult(auth)
      .then((cred) => {
        if (cred?.user) {
          setAuthError(null);
          setAuthSuggestNewTab(false);
          return ensureStudentSession(cred.user, activeLevel);
        }
        return undefined;
      })
      .catch((error) => {
        const hostname = typeof window !== 'undefined' ? window.location.hostname : '';
        const inIframe = typeof window !== 'undefined' && window.self !== window.top;
        const parsed = parseAuthError(error, { hostname, inIframe });
        if (!parsed.silent) {
          setAuthError(parsed.message);
          setAuthSuggestNewTab(parsed.suggestNewTab);
        }
      });

    const unsubscribe = onAuthStateChanged(auth, (nextUser) => {
      setUser(nextUser);
      setAuthReady(true);
      if (nextUser) {
        if (!pendingAuthSetupRef.current) {
          setAuthError(null);
          setAuthSuggestNewTab(false);
          void ensureStudentSession(nextUser, activeLevel).catch(() => {
            // Structured error already logged by handleFirestoreError
          });
        }
      } else {
        setMyProfile(null);
        setAdminUsers([]);
      }
    });

    return () => unsubscribe();
  }, [activeLevel, ensureStudentSession]);

  // Public community listeners (strictly filtered by isPublic == true, zero PII)
  useEffect(() => {
    if (!authReady) {
      return;
    }

    setDataLoading(true);

    const unsubLb = onSnapshot(
      query(collection(db, 'leaderboard'), where('isPublic', '==', true), limit(200)),
      (snapshot) => {
        const items: LeaderboardEntryRecord[] = snapshot.docs.map((d) => {
          const data = d.data();
          return {
            uid: String(data.uid ?? d.id),
            displayName: String(data.displayName ?? 'CMA Student'),
            level: data.level === 'Intermediate' ? 'Intermediate' : 'Foundation',
            quizzesAttended: Number(data.quizzesAttended ?? 0),
            totalCorrect: Number(data.totalCorrect ?? 0),
            totalQuestions: Number(data.totalQuestions ?? 0),
            totalPoints: Number(data.totalPoints ?? 0),
            averageScorePct: Number(data.averageScorePct ?? 0),
            bestScorePct: Number(data.bestScorePct ?? 0),
            lastQuizTitle: String(data.lastQuizTitle ?? ''),
            lastScoreLabel: String(data.lastScoreLabel ?? ''),
            isPublic: Boolean(data.isPublic ?? true),
            createdAtMs: timestampToMs(data.createdAt),
            updatedAtMs: timestampToMs(data.updatedAt),
          };
        });
        setLeaderboard(items);
        setDataLoading(false);
      },
      (error) => {
        setDataLoading(false);
        handleFirestoreError(error, OperationType.LIST, 'leaderboard');
      },
    );

    const unsubAttempts = onSnapshot(
      query(collection(db, 'quizAttempts'), where('isPublic', '==', true), limit(200)),
      (snapshot) => {
        const items: QuizAttemptRecord[] = snapshot.docs
          .map((d) => {
            const data = d.data();
            return {
              id: d.id,
              uid: String(data.uid ?? ''),
              studentName: String(data.studentName ?? 'CMA Student'),
              quizTitle: String(data.quizTitle ?? 'Practice Quiz'),
              quizFile: String(data.quizFile ?? ''),
              paper: String(data.paper ?? ''),
              subjectId: String(data.subjectId ?? ''),
              subSubject: String(data.subSubject ?? ''),
              level: data.level === 'Intermediate' ? ('Intermediate' as StudyLevel) : ('Foundation' as StudyLevel),
              correct: Number(data.correct ?? 0),
              wrong: Number(data.wrong ?? 0),
              skipped: Number(data.skipped ?? 0),
              totalQuestions: Number(data.totalQuestions ?? 0),
              score: Number(data.score ?? 0),
              percentage: Number(data.percentage ?? 0),
              isPublic: Boolean(data.isPublic ?? true),
              createdAtMs: timestampToMs(data.createdAt),
            };
          })
          .sort((a, b) => b.createdAtMs - a.createdAtMs);
        setAttempts(items);
      },
      (error) => {
        handleFirestoreError(error, OperationType.LIST, 'quizAttempts');
      },
    );

    const unsubFeedback = onSnapshot(
      query(collection(db, 'feedback'), where('isPublic', '==', true), limit(150)),
      (snapshot) => {
        const items: StudentFeedbackRecord[] = snapshot.docs
          .map((d) => {
            const data = d.data();
            return {
              id: d.id,
              uid: String(data.uid ?? ''),
              authorName: String(data.authorName ?? 'CMA Student'),
              level: data.level === 'Intermediate' ? ('Intermediate' as StudyLevel) : ('Foundation' as StudyLevel),
              rating: Number(data.rating ?? 5),
              message: String(data.message ?? ''),
              isPublic: Boolean(data.isPublic ?? true),
              createdAtMs: timestampToMs(data.createdAt),
              updatedAtMs: timestampToMs(data.updatedAt),
            };
          })
          .sort((a, b) => b.createdAtMs - a.createdAtMs);
        setFeedbackList(items);
      },
      (error) => {
        handleFirestoreError(error, OperationType.LIST, 'feedback');
      },
    );

    const unsubStats = onSnapshot(
      doc(db, 'siteStats', 'overview'),
      (snap) => {
        if (snap.exists()) {
          setTotalVisits(Number(snap.data().totalVisits ?? 0));
        } else {
          setTotalVisits(0);
        }
      },
      (error) => {
        handleFirestoreError(error, OperationType.GET, 'siteStats/overview');
      },
    );

    return () => {
      unsubLb();
      unsubAttempts();
      unsubFeedback();
      unsubStats();
    };
  }, [authReady]);

  // Owner-only private profile listener
  useEffect(() => {
    if (!authReady || !user) {
      return;
    }

    const userRef = doc(db, 'users', user.uid);
    const unsub = onSnapshot(
      userRef,
      (snap) => {
        if (snap.exists()) {
          const data = snap.data();
          setMyProfile({
            uid: String(data.uid ?? snap.id),
            displayName: String(data.displayName ?? 'CMA Student'),
            email: String(data.email ?? ''),
            level: data.level === 'Intermediate' ? 'Intermediate' : 'Foundation',
            visitCount: Number(data.visitCount ?? 1),
            createdAtMs: timestampToMs(data.createdAt),
            lastSeenAtMs: timestampToMs(data.lastSeenAt),
          });
        }
      },
      (error) => {
        handleFirestoreError(error, OperationType.GET, `users/${user.uid}`);
      },
    );

    return () => unsub();
  }, [authReady, user]);

  // Admin-only student directory listener
  useEffect(() => {
    if (!authReady || !isAdmin) {
      return;
    }

    const unsub = onSnapshot(
      query(collection(db, 'users'), limit(250)),
      (snapshot) => {
        const items: UserProfileRecord[] = snapshot.docs
          .map((d) => {
            const data = d.data();
            return {
              uid: String(data.uid ?? d.id),
              displayName: String(data.displayName ?? 'CMA Student'),
              email: String(data.email ?? ''),
              level: data.level === 'Intermediate' ? ('Intermediate' as StudyLevel) : ('Foundation' as StudyLevel),
              visitCount: Number(data.visitCount ?? 1),
              createdAtMs: timestampToMs(data.createdAt),
              lastSeenAtMs: timestampToMs(data.lastSeenAt),
            };
          })
          .sort((a, b) => b.lastSeenAtMs - a.lastSeenAtMs);
        setAdminUsers(items);
      },
      (error) => {
        handleFirestoreError(error, OperationType.LIST, 'users');
      },
    );

    return () => unsub();
  }, [authReady, isAdmin]);

  const signInWithGoogle = useCallback(async () => {
    setAuthBusy(true);
    setAuthError(null);
    setAuthSuggestNewTab(false);

    const hostname = typeof window !== 'undefined' ? window.location.hostname : '';
    const inIframe = typeof window !== 'undefined' && window.self !== window.top;

    try {
      const cred = await signInWithPopup(auth, googleProvider);
      if (!cred.user.emailVerified) {
        setAuthError('Please sign in with a verified Google account to save your student profile.');
        return cred.user;
      }
      try {
        await ensureStudentSession(cred.user, activeLevel);
      } catch {
        setAuthError('Signed in, but could not sync your profile to the database. Please refresh and try again.');
      }
      return cred.user;
    } catch (error) {
      const parsed = parseAuthError(error, { hostname, inIframe });
      if (parsed.allowRedirectFallback) {
        try {
          await signInWithRedirect(auth, googleProvider);
          return null;
        } catch (redirectError) {
          const fallbackParsed = parseAuthError(redirectError, { hostname, inIframe });
          if (!fallbackParsed.silent) {
            setAuthError(fallbackParsed.message);
            setAuthSuggestNewTab(fallbackParsed.suggestNewTab);
          }
          return null;
        }
      }
      if (!parsed.silent) {
        setAuthError(parsed.message);
        setAuthSuggestNewTab(parsed.suggestNewTab);
      }
      return null;
    } finally {
      setAuthBusy(false);
    }
  }, [activeLevel, ensureStudentSession]);

  const signUpWithCredentials = useCallback(
    async (input: {
      fullName: string;
      identifier: string;
      password: string;
      level: StudyLevel;
    }) => {
      setAuthBusy(true);
      setAuthError(null);
      setAuthSuggestNewTab(false);

      const nameCheck = normalizeFullName(input.fullName);
      if (!nameCheck.ok) {
        setAuthError(nameCheck.error);
        setAuthBusy(false);
        return null;
      }

      const idCheck = resolveStudentAuthEmail(input.identifier);
      if (!idCheck.ok) {
        setAuthError(idCheck.error);
        setAuthBusy(false);
        return null;
      }

      const pwdCheck = validatePasswordInput(input.password);
      if (!pwdCheck.ok) {
        setAuthError(pwdCheck.error);
        setAuthBusy(false);
        return null;
      }

      const hostname = typeof window !== 'undefined' ? window.location.hostname : '';
      const inIframe = typeof window !== 'undefined' && window.self !== window.top;
      pendingAuthSetupRef.current = true;

      try {
        const cred = await createUserWithEmailAndPassword(auth, idCheck.email, pwdCheck.password);
        await updateProfile(cred.user, { displayName: nameCheck.value });
        setUser(auth.currentUser ?? cred.user);
        try {
          await ensureStudentSession(cred.user, input.level, nameCheck.value);
        } catch {
          setAuthError(
            'Account created, but could not sync your profile to the database. Please refresh and try again.',
          );
        }
        return cred.user;
      } catch (error) {
        const parsed = parseAuthError(error, { hostname, inIframe, method: 'password' });
        if (!parsed.silent) {
          setAuthError(parsed.message);
          setAuthSuggestNewTab(parsed.suggestNewTab);
        }
        return null;
      } finally {
        pendingAuthSetupRef.current = false;
        setAuthBusy(false);
      }
    },
    [ensureStudentSession],
  );

  const signInWithCredentials = useCallback(
    async (input: { identifier: string; password: string }) => {
      setAuthBusy(true);
      setAuthError(null);
      setAuthSuggestNewTab(false);

      const idCheck = resolveStudentAuthEmail(input.identifier);
      if (!idCheck.ok) {
        setAuthError(idCheck.error);
        setAuthBusy(false);
        return null;
      }

      const pwdCheck = validatePasswordInput(input.password);
      if (!pwdCheck.ok) {
        setAuthError(pwdCheck.error);
        setAuthBusy(false);
        return null;
      }

      const hostname = typeof window !== 'undefined' ? window.location.hostname : '';
      const inIframe = typeof window !== 'undefined' && window.self !== window.top;

      try {
        const cred = await signInWithEmailAndPassword(auth, idCheck.email, pwdCheck.password);
        try {
          await ensureStudentSession(cred.user, activeLevel);
        } catch {
          setAuthError(
            'Signed in, but could not sync your profile to the database. Please refresh and try again.',
          );
        }
        return cred.user;
      } catch (error) {
        const parsed = parseAuthError(error, { hostname, inIframe, method: 'password' });
        if (!parsed.silent) {
          setAuthError(parsed.message);
          setAuthSuggestNewTab(parsed.suggestNewTab);
        }
        return null;
      } finally {
        setAuthBusy(false);
      }
    },
    [activeLevel, ensureStudentSession],
  );

  const signOutUser = useCallback(async () => {
    setAuthBusy(true);
    try {
      await signOut(auth);
    } finally {
      setAuthBusy(false);
    }
  }, []);

  const updateStudentLevel = useCallback(
    async (level: StudyLevel) => {
      if (!user) return;
      try {
        const batch = writeBatch(db);
        batch.update(doc(db, 'users', user.uid), {
          level,
          lastSeenAt: serverTimestamp(),
        });
        batch.update(doc(db, 'leaderboard', user.uid), {
          level,
          updatedAt: serverTimestamp(),
        });
        await batch.commit();
      } catch (error) {
        handleFirestoreError(error, OperationType.UPDATE, `users/${user.uid}`);
      }
    },
    [user],
  );

  const recordQuizAttempt = useCallback(
    async (item: MaterialItem, result: ParsedQuizResult) => {
      const currentUser = auth.currentUser;
      if (!currentUser || currentUser.isAnonymous || !currentUser.email) {
        return false;
      }

      const uid = currentUser.uid;
      const studentName = sanitizeDisplayName(currentUser.displayName, currentUser.email);
      const lbRef = doc(db, 'leaderboard', uid);

      try {
        let lbSnap = await getDoc(lbRef);
        if (!lbSnap.exists()) {
          await ensureStudentSession(currentUser, item.level);
          lbSnap = await getDoc(lbRef);
        }

        const existingLb = lbSnap.exists()
          ? {
              quizzesAttended: Number(lbSnap.data().quizzesAttended ?? 0),
              totalCorrect: Number(lbSnap.data().totalCorrect ?? 0),
              totalQuestions: Number(lbSnap.data().totalQuestions ?? 0),
              totalPoints: Number(lbSnap.data().totalPoints ?? 0),
              bestScorePct: Number(lbSnap.data().bestScorePct ?? 0),
            }
          : null;

        const nextStats = computeUpdatedLeaderboardStats(existingLb, {
          ...result,
          quizTitle: item.title,
        });

        const attemptRef = doc(collection(db, 'quizAttempts'));
        const batch = writeBatch(db);

        batch.set(attemptRef, {
          uid,
          studentName,
          quizTitle: clampString(item.title, QUIZ_TITLE_MAX_LENGTH, 'Practice Quiz'),
          quizFile: clampString(item.file, QUIZ_FILE_MAX_LENGTH, 'quiz.html'),
          paper: clampString(item.paper, PAPER_MAX_LENGTH, 'CMA Paper'),
          subjectId: clampString(item.subjectId, SUBJECT_ID_MAX_LENGTH, 'paper-1'),
          subSubject: clampString(item.subSubject, SUB_SUBJECT_MAX_LENGTH, 'General'),
          level: item.level,
          correct: result.correct,
          wrong: result.wrong,
          skipped: result.skipped,
          totalQuestions: result.totalQuestions,
          score: result.score,
          percentage: result.percentage,
          isPublic: true,
          createdAt: serverTimestamp(),
        });

        batch.update(lbRef, {
          ...nextStats,
          updatedAt: serverTimestamp(),
        });

        await batch.commit();
        return true;
      } catch (error) {
        handleFirestoreError(error, OperationType.WRITE, `quizAttempts/${uid}`);
      }
    },
    [ensureStudentSession],
  );

  const submitFeedback = useCallback(
    async (input: { message: string; rating: number; level: StudyLevel }) => {
      const currentUser = auth.currentUser;
      if (!currentUser || currentUser.isAnonymous || !currentUser.email) {
        throw new Error('Please sign in or create a student ID before posting feedback.');
      }

      const validated = validateFeedbackInput(input.message, input.rating);
      if (!validated.ok) {
        throw new Error(validated.error);
      }

      const authorName = sanitizeDisplayName(currentUser.displayName, currentUser.email);
      const feedbackRef = doc(collection(db, 'feedback'));
      try {
        await setDoc(feedbackRef, {
          uid: currentUser.uid,
          authorName,
          level: input.level,
          rating: validated.rating,
          message: validated.message,
          isPublic: true,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      } catch (error) {
        handleFirestoreError(error, OperationType.CREATE, `feedback/${feedbackRef.id}`);
      }
    },
    [],
  );

  const deleteFeedback = useCallback(async (feedbackId: string) => {
    try {
      await deleteDoc(doc(db, 'feedback', feedbackId));
    } catch (error) {
      handleFirestoreError(error, OperationType.DELETE, `feedback/${feedbackId}`);
    }
  }, []);

  const overview = useMemo(
    () => computeCommunityOverview(leaderboard, feedbackList, totalVisits, attempts.length),
    [attempts.length, feedbackList, leaderboard, totalVisits],
  );

  const myLeaderboardEntry = useMemo(
    () => (user ? leaderboard.find((entry) => entry.uid === user.uid) ?? null : null),
    [leaderboard, user],
  );

  const myAttempts = useMemo(
    () => (user ? attempts.filter((attempt) => attempt.uid === user.uid) : []),
    [attempts, user],
  );

  return {
    user,
    authReady,
    authBusy,
    authError,
    authSuggestNewTab,
    isAdmin,
    dataLoading,
    leaderboard,
    attempts,
    feedbackList,
    adminUsers,
    myProfile,
    myLeaderboardEntry,
    myAttempts,
    overview,
    clearAuthError,
    signInWithGoogle,
    signUpWithCredentials,
    signInWithCredentials,
    signOutUser,
    updateStudentLevel,
    recordQuizAttempt,
    submitFeedback,
    deleteFeedback,
  };
}
