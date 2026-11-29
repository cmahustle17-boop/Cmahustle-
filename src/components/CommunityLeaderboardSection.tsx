import React from 'react';
import type { User } from 'firebase/auth';
import { Award, CheckCircle2, LogIn, LogOut, Trophy } from 'lucide-react';
import type {
  LeaderboardRecord,
  PublicQuizAttemptRecord,
  UserProfileRecord,
} from '../services/firestoreService';
import type { LocalQuizAttemptRecord } from '../utils/quizResults';
import { formatRelativeTimestamp } from '../utils/reviews';

interface CommunityLeaderboardSectionProps {
  user: User | null;
  profile: UserProfileRecord | null;
  signingIn: boolean;
  authError: string | null;
  leaderboard: LeaderboardRecord[];
  cloudAttempts: PublicQuizAttemptRecord[];
  localAttempts: LocalQuizAttemptRecord[];
  loading: boolean;
  onSignIn: () => void;
  onSignOut: () => void;
  onClearAuthError: () => void;
}

export function CommunityLeaderboardSection({
  user,
  profile,
  signingIn,
  authError,
  leaderboard,
  cloudAttempts,
  localAttempts,
  loading,
  onSignIn,
  onSignOut,
  onClearAuthError,
}: CommunityLeaderboardSectionProps) {
  const myLeaderboardEntry = user
    ? leaderboard.find((entry) => entry.uid === user.uid) ?? null
    : null;

  const combinedAttempts = React.useMemo(() => {
    const merged: Array<{
      id: string;
      studentName: string;
      quizTitle: string;
      paper: string;
      score: number;
      totalQuestions: number;
      percentage: number;
      createdAtMs: number;
      isCloud: boolean;
    }> = [];

    for (const item of cloudAttempts) {
      merged.push({
        id: `cloud_${item.id}`,
        studentName: item.studentName,
        quizTitle: item.quizTitle,
        paper: item.paper,
        score: item.score,
        totalQuestions: item.totalQuestions,
        percentage: item.percentage,
        createdAtMs: item.createdAtMs,
        isCloud: true,
      });
    }

    for (const local of localAttempts) {
      if (
        !merged.some(
          (m) =>
            m.quizTitle === local.quizTitle &&
            Math.abs(m.createdAtMs - local.createdAtMs) < 15000,
        )
      ) {
        merged.push({
          id: local.id,
          studentName: local.studentName,
          quizTitle: local.quizTitle,
          paper: local.paper,
          score: local.score,
          totalQuestions: local.totalQuestions,
          percentage: local.percentage,
          createdAtMs: local.createdAtMs,
          isCloud: false,
        });
      }
    }

    return merged.sort((a, b) => b.createdAtMs - a.createdAtMs).slice(0, 12);
  }, [cloudAttempts, localAttempts]);

  return (
    <section
      aria-labelledby="leaderboard-heading"
      className="py-8 sm:py-10 border-b border-[var(--studio-rule)] space-y-6"
    >
      {/* Account & Firestore Sync Card */}
      <div className="rounded-2xl border border-[var(--studio-rule)] bg-[var(--studio-surface)] p-5 sm:p-6">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="min-w-0">
            <p className="text-xs font-mono font-semibold text-[var(--studio-accent)]">
              Student Account · Real-Time Firestore Sync
            </p>
            <h1
              id="leaderboard-heading"
              className="mt-1 font-heading text-2xl sm:text-3xl font-bold tracking-tight text-[var(--studio-ink)]"
            >
              {user
                ? `Welcome, ${profile?.displayName || user.displayName || 'CMA Student'}`
                : 'Student Leaderboard & Progress'}
            </h1>
            <p className="mt-1 text-sm text-[var(--studio-muted)] max-w-2xl">
              {user
                ? 'Every quiz attempt and visit is synced with your Google account to the live Firestore leaderboard.'
                : 'Sign in with Google to save your quiz scores to the cloud leaderboard and sync visits across devices.'}
            </p>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            {user ? (
              <button
                type="button"
                onClick={onSignOut}
                className="studio-focus inline-flex items-center gap-2 min-h-[42px] px-4 py-2 rounded-xl border border-[var(--studio-rule)] bg-[var(--studio-bg)] hover:bg-[var(--studio-surface-hover)] text-sm font-semibold text-[var(--studio-ink)] transition-colors whitespace-nowrap"
              >
                <LogOut className="w-4 h-4" aria-hidden="true" />
                <span>Sign out</span>
              </button>
            ) : (
              <button
                type="button"
                disabled={signingIn}
                onClick={onSignIn}
                className="studio-focus inline-flex items-center gap-2 min-h-[44px] px-5 py-2.5 rounded-xl bg-[var(--studio-cta)] hover:bg-[var(--studio-cta-hover)] text-[var(--studio-cta-ink)] text-sm font-semibold transition-colors whitespace-nowrap disabled:opacity-60"
              >
                <LogIn className="w-4 h-4" aria-hidden="true" />
                <span>{signingIn ? 'Signing in...' : 'Sign in with Google'}</span>
              </button>
            )}
          </div>
        </div>

        {authError && (
          <div
            role="alert"
            className="mt-4 rounded-xl border border-amber-500/40 bg-amber-500/10 px-4 py-3 flex items-center justify-between gap-3 text-xs sm:text-sm text-[var(--studio-ink)]"
          >
            <span>{authError}</span>
            <button
              type="button"
              onClick={onClearAuthError}
              className="studio-focus text-xs font-semibold text-[var(--studio-muted)] hover:text-[var(--studio-ink)]"
            >
              Dismiss
            </button>
          </div>
        )}

        {user && (
          <dl className="mt-5 pt-5 border-t border-[var(--studio-rule)] grid grid-cols-2 sm:grid-cols-4 gap-4">
            <div>
              <dt className="text-xs text-[var(--studio-muted)]">Your Visits</dt>
              <dd className="mt-1 font-heading text-xl font-bold font-mono tabular-nums text-[var(--studio-ink)]">
                {profile?.visitCount ?? 1}
              </dd>
            </div>
            <div>
              <dt className="text-xs text-[var(--studio-muted)]">Quizzes Attended</dt>
              <dd className="mt-1 font-heading text-xl font-bold font-mono tabular-nums text-[var(--studio-ink)]">
                {myLeaderboardEntry?.quizzesAttended ?? 0}
              </dd>
            </div>
            <div>
              <dt className="text-xs text-[var(--studio-muted)]">Avg Score</dt>
              <dd className="mt-1 font-heading text-xl font-bold font-mono tabular-nums text-[var(--studio-ink)]">
                {myLeaderboardEntry ? `${myLeaderboardEntry.averageScorePct}%` : '—'}
              </dd>
            </div>
            <div>
              <dt className="text-xs text-[var(--studio-muted)]">Best Score</dt>
              <dd className="mt-1 font-heading text-xl font-bold font-mono tabular-nums text-[var(--studio-ink)]">
                {myLeaderboardEntry ? `${myLeaderboardEntry.bestScorePct}%` : '—'}
              </dd>
            </div>
          </dl>
        )}
      </div>

      {/* Leaderboard & Recent Quiz Activity Split */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-start">
        <div className="rounded-2xl border border-[var(--studio-rule)] bg-[var(--studio-surface)] p-5 sm:p-6">
          <div className="flex items-center justify-between gap-2 pb-4 border-b border-[var(--studio-rule)]">
            <div className="flex items-center gap-2">
              <Trophy className="w-5 h-5 text-[var(--studio-accent)]" aria-hidden="true" />
              <h2 className="font-heading text-lg font-bold text-[var(--studio-ink)]">
                Top Students Leaderboard
              </h2>
            </div>
            <span className="text-xs font-mono tabular-nums text-[var(--studio-muted)]">
              {leaderboard.length} Ranked
            </span>
          </div>

          {loading ? (
            <p className="py-8 text-center text-sm text-[var(--studio-muted)]">
              Loading leaderboard...
            </p>
          ) : leaderboard.length === 0 ? (
            <div className="py-8 text-center">
              <p className="text-sm font-semibold text-[var(--studio-ink)]">
                No completed cloud scores yet.
              </p>
              <p className="mt-1 text-xs text-[var(--studio-muted)]">
                Sign in with Google and submit any practice quiz to claim Rank #1.
              </p>
            </div>
          ) : (
            <ul className="divide-y divide-[var(--studio-rule)]">
              {leaderboard.slice(0, 10).map((entry, idx) => (
                <li
                  key={entry.uid}
                  className="py-3 flex items-center justify-between gap-3"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <span className="w-7 h-7 rounded-lg bg-[var(--studio-surface-subtle)] font-mono text-xs font-bold tabular-nums flex items-center justify-center text-[var(--studio-ink)] shrink-0">
                      #{idx + 1}
                    </span>
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-[var(--studio-ink)] truncate">
                        {entry.displayName}
                      </p>
                      <p className="text-xs text-[var(--studio-muted)] truncate">
                        {entry.level} · {entry.quizzesAttended}{' '}
                        {entry.quizzesAttended === 1 ? 'quiz' : 'quizzes'} · Best{' '}
                        {entry.bestScorePct}%
                      </p>
                    </div>
                  </div>
                  <div className="text-right shrink-0">
                    <p className="text-sm font-mono font-bold tabular-nums text-[var(--studio-accent)]">
                      {entry.averageScorePct}%
                    </p>
                    <p className="text-[11px] font-mono tabular-nums text-[var(--studio-muted)]">
                      {entry.lastScoreLabel || `${entry.totalCorrect}/${entry.totalQuestions}`}
                    </p>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>

        <div className="rounded-2xl border border-[var(--studio-rule)] bg-[var(--studio-surface)] p-5 sm:p-6">
          <div className="flex items-center justify-between gap-2 pb-4 border-b border-[var(--studio-rule)]">
            <div className="flex items-center gap-2">
              <Award className="w-5 h-5 text-[var(--studio-accent)]" aria-hidden="true" />
              <h2 className="font-heading text-lg font-bold text-[var(--studio-ink)]">
                Recent Quiz Attempts
              </h2>
            </div>
            <span className="text-xs font-mono tabular-nums text-[var(--studio-muted)]">
              {combinedAttempts.length} Recent
            </span>
          </div>

          {loading && combinedAttempts.length === 0 ? (
            <p className="py-8 text-center text-sm text-[var(--studio-muted)]">
              Loading recent attempts...
            </p>
          ) : combinedAttempts.length === 0 ? (
            <div className="py-8 text-center">
              <p className="text-sm font-semibold text-[var(--studio-ink)]">
                No completed quiz submissions yet.
              </p>
              <p className="mt-1 text-xs text-[var(--studio-muted)]">
                Open any quiz and click Submit Quiz to record your score here automatically.
              </p>
            </div>
          ) : (
            <ul className="divide-y divide-[var(--studio-rule)]">
              {combinedAttempts.map((attempt) => (
                <li
                  key={attempt.id}
                  className="py-3 flex items-start justify-between gap-3"
                >
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-[var(--studio-ink)] truncate">
                      {attempt.quizTitle}
                    </p>
                    <p className="text-xs text-[var(--studio-muted)] truncate mt-0.5">
                      {attempt.studentName} · {formatRelativeTimestamp(attempt.createdAtMs)}
                      {attempt.isCloud ? ' · Cloud Synced' : ' · Saved Locally'}
                    </p>
                  </div>

                  <div className="flex items-center gap-1.5 shrink-0 font-mono text-xs font-bold tabular-nums text-[var(--studio-tag-html-ink)]">
                    <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>
                      {attempt.score}/{attempt.totalQuestions} ({attempt.percentage}%)
                    </span>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </section>
  );
}
