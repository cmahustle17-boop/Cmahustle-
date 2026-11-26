import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { StudyLevel } from '../data/syllabus';
import {
  normalizeFullName,
  normalizeSignInIdentifier,
  normalizeUsername,
  suggestUsernameFromName,
  validatePasswordInput,
} from '../utils/authCredentials';
import {
  computeCommunityOverview,
  validateFeedbackInput,
  type LeaderboardEntryRecord,
  type ParsedQuizResult,
  type QuizAttemptRecord,
  type StudentFeedbackRecord,
  type UserProfileRecord,
} from '../utils/community';
import type { MaterialItem } from '../utils/materials';

export interface AdminConfigStatus {
  configured: boolean;
  claimed: boolean;
}

interface CommunityApiResponse {
  leaderboard: LeaderboardEntryRecord[];
  attempts: QuizAttemptRecord[];
  feedbackList: StudentFeedbackRecord[];
  totalVisits: number;
}

async function readJsonSafe<T>(response: Response): Promise<T & { error?: string }> {
  const contentType = response.headers.get('content-type') ?? '';
  if (!contentType.includes('application/json')) {
    throw new Error(
      'Built-in account service is unavailable on this static host. Open the live full-stack app URL to sign in.',
    );
  }
  return (await response.json()) as T & { error?: string };
}

export function useCommunityHub(activeLevel: StudyLevel) {
  const [user, setUser] = useState<UserProfileRecord | null>(null);
  const [studentToken, setStudentToken] = useState<string | null>(null);
  const [ownerToken, setOwnerToken] = useState<string | null>(null);
  const [adminStatus, setAdminStatus] = useState<AdminConfigStatus>({
    configured: false,
    claimed: false,
  });

  const [authReady, setAuthReady] = useState(false);
  const [authBusy, setAuthBusy] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);
  const [adminError, setAdminError] = useState<string | null>(null);
  const [adminBusy, setAdminBusy] = useState(false);

  const [leaderboard, setLeaderboard] = useState<LeaderboardEntryRecord[]>([]);
  const [attempts, setAttempts] = useState<QuizAttemptRecord[]>([]);
  const [feedbackList, setFeedbackList] = useState<StudentFeedbackRecord[]>([]);
  const [adminUsers, setAdminUsers] = useState<UserProfileRecord[]>([]);
  const [totalVisits, setTotalVisits] = useState(0);
  const [dataLoading, setDataLoading] = useState(true);

  const studentTokenRef = useRef<string | null>(null);
  studentTokenRef.current = studentToken;
  const ownerTokenRef = useRef<string | null>(null);
  ownerTokenRef.current = ownerToken;

  const isAdmin = Boolean(ownerToken);

  const clearAuthError = useCallback(() => {
    setAuthError(null);
  }, []);

  const clearAdminError = useCallback(() => {
    setAdminError(null);
  }, []);

  const refreshCommunity = useCallback(async () => {
    try {
      const response = await fetch('/api/community', { cache: 'no-store' });
      const data = await readJsonSafe<CommunityApiResponse>(response);
      if (!response.ok) {
        throw new Error(data.error || 'Unable to load community data.');
      }
      setLeaderboard(Array.isArray(data.leaderboard) ? data.leaderboard : []);
      setAttempts(Array.isArray(data.attempts) ? data.attempts : []);
      setFeedbackList(Array.isArray(data.feedbackList) ? data.feedbackList : []);
      setTotalVisits(Number(data.totalVisits ?? 0));
    } catch (error) {
      console.error('Community sync error:', error);
    } finally {
      setDataLoading(false);
      setAuthReady(true);
    }
  }, []);

  const refreshAdminStatus = useCallback(async () => {
    try {
      const response = await fetch('/api/admin/status', { cache: 'no-store' });
      const data = await readJsonSafe<AdminConfigStatus>(response);
      if (response.ok) {
        setAdminStatus({
          configured: Boolean(data.configured),
          claimed: Boolean(data.claimed),
        });
      }
    } catch {
      // Ignore if offline or unavailable
    }
  }, []);

  const refreshAdminStudents = useCallback(async (tokenOverride?: string | null) => {
    const activeToken = tokenOverride ?? ownerTokenRef.current;
    if (!activeToken) {
      setAdminUsers([]);
      return;
    }
    try {
      const response = await fetch('/api/admin/students', {
        headers: {
          Authorization: `Bearer ${activeToken}`,
        },
        cache: 'no-store',
      });
      const data = await readJsonSafe<{ students: UserProfileRecord[] }>(response);
      if (!response.ok) {
        if (response.status === 401) {
          setOwnerToken(null);
          setAdminUsers([]);
        }
        return;
      }
      setAdminUsers(Array.isArray(data.students) ? data.students : []);
    } catch {
      // Keep current list on transient error
    }
  }, []);

  useEffect(() => {
    void refreshCommunity();
    void refreshAdminStatus();
    const interval = window.setInterval(() => {
      void refreshCommunity();
    }, 30_000);
    return () => window.clearInterval(interval);
  }, [refreshAdminStatus, refreshCommunity]);

  const signUpWithCredentials = useCallback(
    async (input: {
      fullName: string;
      username: string;
      password: string;
      level: StudyLevel;
    }) => {
      setAuthBusy(true);
      setAuthError(null);

      const nameCheck = normalizeFullName(input.fullName);
      if (!nameCheck.ok) {
        setAuthError(nameCheck.error);
        setAuthBusy(false);
        return null;
      }

      const rawUsername = input.username.trim() || suggestUsernameFromName(nameCheck.value);
      const usernameCheck = normalizeUsername(rawUsername);
      if (!usernameCheck.ok) {
        setAuthError(usernameCheck.error);
        setAuthBusy(false);
        return null;
      }

      const pwdCheck = validatePasswordInput(input.password);
      if (!pwdCheck.ok) {
        setAuthError(pwdCheck.error);
        setAuthBusy(false);
        return null;
      }

      try {
        const response = await fetch('/api/auth/register', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            fullName: nameCheck.value,
            username: usernameCheck.username,
            password: pwdCheck.password,
            level: input.level,
          }),
        });
        const data = await readJsonSafe<{ token: string; profile: UserProfileRecord }>(response);
        if (!response.ok || !data.token || !data.profile) {
          setAuthError(data.error || 'Could not create student ID. Please try again.');
          return null;
        }

        setStudentToken(data.token);
        setUser(data.profile);
        await refreshCommunity();
        return data.profile;
      } catch (error) {
        setAuthError(
          error instanceof Error ? error.message : 'Unable to reach account server right now.',
        );
        return null;
      } finally {
        setAuthBusy(false);
      }
    },
    [refreshCommunity],
  );

  const signInWithCredentials = useCallback(
    async (input: { identifier: string; password: string }) => {
      setAuthBusy(true);
      setAuthError(null);

      const idCheck = normalizeSignInIdentifier(input.identifier);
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

      try {
        const response = await fetch('/api/auth/login', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            identifier: idCheck.value,
            password: pwdCheck.password,
          }),
        });
        const data = await readJsonSafe<{ token: string; profile: UserProfileRecord }>(response);
        if (!response.ok || !data.token || !data.profile) {
          setAuthError(data.error || 'Incorrect name/username or password.');
          return null;
        }

        setStudentToken(data.token);
        setUser(data.profile);
        await refreshCommunity();
        return data.profile;
      } catch (error) {
        setAuthError(
          error instanceof Error ? error.message : 'Unable to reach account server right now.',
        );
        return null;
      } finally {
        setAuthBusy(false);
      }
    },
    [refreshCommunity],
  );

  const signOutUser = useCallback(() => {
    setStudentToken(null);
    setUser(null);
    setAuthError(null);
  }, []);

  const updateStudentLevel = useCallback(
    async (level: StudyLevel) => {
      const token = studentTokenRef.current;
      if (!token) return;

      const response = await fetch('/api/me/level', {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ level }),
      });
      const data = await readJsonSafe<{ profile: UserProfileRecord }>(response);
      if (response.ok && data.profile) {
        setUser(data.profile);
        await refreshCommunity();
      }
    },
    [refreshCommunity],
  );

  const recordQuizAttempt = useCallback(
    async (item: MaterialItem, result: ParsedQuizResult) => {
      const token = studentTokenRef.current;
      if (!token) {
        return false;
      }

      const response = await fetch('/api/attempts', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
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
        }),
      });
      if (!response.ok) {
        return false;
      }
      await refreshCommunity();
      return true;
    },
    [refreshCommunity],
  );

  const submitFeedback = useCallback(
    async (input: { message: string; rating: number; level: StudyLevel }) => {
      const token = studentTokenRef.current;
      if (!token) {
        throw new Error('Please sign in or create a student ID before posting feedback.');
      }

      const validated = validateFeedbackInput(input.message, input.rating);
      if (!validated.ok) {
        throw new Error(validated.error);
      }

      const response = await fetch('/api/feedback', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          message: validated.message,
          rating: validated.rating,
          level: input.level,
        }),
      });
      const data = await readJsonSafe<{ feedback: StudentFeedbackRecord }>(response);
      if (!response.ok) {
        throw new Error(data.error || 'Unable to save feedback.');
      }
      await refreshCommunity();
    },
    [refreshCommunity],
  );

  const deleteFeedback = useCallback(
    async (feedbackId: string) => {
      const activeToken = ownerTokenRef.current ?? studentTokenRef.current;
      if (!activeToken) {
        return;
      }
      const response = await fetch(`/api/feedback/${encodeURIComponent(feedbackId)}`, {
        method: 'DELETE',
        headers: {
          Authorization: `Bearer ${activeToken}`,
        },
      });
      if (response.ok) {
        await refreshCommunity();
      }
    },
    [refreshCommunity],
  );

  const claimOwnerPasscode = useCallback(
    async (passcode: string) => {
      setAdminBusy(true);
      setAdminError(null);
      try {
        const response = await fetch('/api/admin/claim', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ passcode }),
        });
        const data = await readJsonSafe<{ ownerToken: string }>(response);
        if (!response.ok || !data.ownerToken) {
          setAdminError(data.error || 'Could not set owner passcode.');
          return false;
        }
        setOwnerToken(data.ownerToken);
        await refreshAdminStatus();
        await refreshAdminStudents(data.ownerToken);
        return true;
      } catch (error) {
        setAdminError(error instanceof Error ? error.message : 'Unable to reach server.');
        return false;
      } finally {
        setAdminBusy(false);
      }
    },
    [refreshAdminStatus, refreshAdminStudents],
  );

  const unlockOwnerView = useCallback(
    async (passcode: string) => {
      setAdminBusy(true);
      setAdminError(null);
      try {
        const response = await fetch('/api/admin/unlock', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ passcode }),
        });
        const data = await readJsonSafe<{ ownerToken: string }>(response);
        if (!response.ok || !data.ownerToken) {
          setAdminError(data.error || 'Incorrect owner passcode.');
          return false;
        }
        setOwnerToken(data.ownerToken);
        await refreshAdminStudents(data.ownerToken);
        return true;
      } catch (error) {
        setAdminError(error instanceof Error ? error.message : 'Unable to reach server.');
        return false;
      } finally {
        setAdminBusy(false);
      }
    },
    [refreshAdminStudents],
  );

  const lockOwnerView = useCallback(() => {
    setOwnerToken(null);
    setAdminUsers([]);
    setAdminError(null);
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
    activeLevel,
    user,
    authReady,
    authBusy,
    authError,
    isAdmin,
    adminStatus,
    adminBusy,
    adminError,
    dataLoading,
    leaderboard,
    attempts,
    feedbackList,
    adminUsers,
    myProfile: user,
    myLeaderboardEntry,
    myAttempts,
    overview,
    clearAuthError,
    clearAdminError,
    signUpWithCredentials,
    signInWithCredentials,
    signOutUser,
    updateStudentLevel,
    recordQuizAttempt,
    submitFeedback,
    deleteFeedback,
    claimOwnerPasscode,
    unlockOwnerView,
    lockOwnerView,
  };
}
