import React, { useEffect, useMemo, useState } from 'react';
import type { User } from 'firebase/auth';
import {
  Award,
  Check,
  CheckCircle2,
  Edit3,
  LogIn,
  LogOut,
  RefreshCw,
  Trophy,
  X,
} from 'lucide-react';
import type { StudyLevel } from '../data/syllabus';
import type {
  LeaderboardRecord,
  PublicQuizAttemptRecord,
  UserProfileRecord,
} from '../services/firestoreService';
import {
  filterLeaderboardByLevel,
  sanitizeStudentDisplayName,
  sortLeaderboardEntries,
  type LocalQuizAttemptRecord,
} from '../utils/quizResults';
import { formatRelativeTimestamp } from '../utils/reviews';

interface CommunityLeaderboardSectionProps {
  user: User | null;
  profile: UserProfileRecord | null;
  activeLevel: StudyLevel;
  signingIn: boolean;
  authError: string | null;
  leaderboard: LeaderboardRecord[];
  cloudAttempts: PublicQuizAttemptRecord[];
  localAttempts: LocalQuizAttemptRecord[];
  guestName: string;
  loading: boolean;
  onSignIn: () => void;
  onSignOut: () => void;
  onClearAuthError: () => void;
  onUpdateDisplayName: (name: string, level: StudyLevel) => Promise<string>;
  onRefreshFeeds: () => Promise<void>;
  onOpenGrowth?: () => void;
}

export function CommunityLeaderboardSection({
  user,
  profile,
  activeLevel,
  signingIn,
  authError,
  leaderboard,
  cloudAttempts,
  localAttempts,
  guestName,
  loading,
  onSignIn,
  onSignOut,
  onClearAuthError,
  onUpdateDisplayName,
  onRefreshFeeds,
  onOpenGrowth,
}: CommunityLeaderboardSectionProps) {
  const [levelFilter, setLevelFilter] = useState<'All' | StudyLevel>('All');
  const [editingName, setEditingName] = useState(false);
  const [nameDraft, setNameDraft] = useState('');
  const [savingName, setSavingName] = useState(false);
  const [nameStatus, setNameStatus] = useState<string | null>(null);
  const [refreshing, setRefreshing] = useState(false);

  const currentStudentName = useMemo(() => {
    if (user) {
      return sanitizeStudentDisplayName(
        profile?.displayName || user.displayName,
        'CMA Student',
      );
    }
    return guestName;
  }, [user, profile?.displayName, guestName]);

  useEffect(() => {
    setNameDraft(currentStudentName);
  }, [currentStudentName]);

  const rankedLeaderboard = useMemo(() => {
    const sorted = sortLeaderboardEntries(leaderboard);
    return filterLeaderboardByLevel(sorted, levelFilter);
  }, [leaderboard, levelFilter]);

  const myLeaderboardEntry = user
    ? leaderboard.find((entry) => entry.uid === user.uid) ?? null
    : null;

  const myRank = useMemo(() => {
    if (!user) return null;
    const allSorted = sortLeaderboardEntries(leaderboard);
    const idx = allSorted.findIndex((entry) => entry.uid === user.uid);
    return idx >= 0 ? idx + 1 : null;
  }, [leaderboard, user]);

  const combinedAttempts = useMemo(() => {
    const merged: Array<{
      id: string;
      studentName: string;
      quizTitle: string;
      paper: string;
      score: number;
      totalQuestions: number;
      percentage: number;
      createdAtMs: number;
      isOwn: boolean;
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
        isOwn: Boolean(user && item.uid === user.uid),
      });
    }

    for (const local of localAttempts) {
      if (
        !merged.some(
          (m) =>
            m.quizTitle === local.quizTitle &&
            Math.abs(m.createdAtMs - local.createdAtMs) < 20000,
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
          isOwn: true,
        });
      }
    }

    return merged.sort((a, b) => b.createdAtMs - a.createdAtMs).slice(0, 15);
  }, [cloudAttempts, localAttempts, user]);

  const handleSaveName = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = sanitizeStudentDisplayName(nameDraft, '');
    if (!cleaned) {
      setNameStatus('Please enter a valid name (1 to 80 characters).');
      return;
    }
    setSavingName(true);
    setNameStatus(null);
    try {
      const saved = await onUpdateDisplayName(cleaned, profile?.level ?? activeLevel);
      setNameDraft(saved);
      setEditingName(false);
      setNameStatus(
        user
          ? 'Your leaderboard name has been updated.'
          : 'Your device name has been saved for local quiz history.',
      );
    } catch {
      setNameStatus('Could not update name right now. Please try again.');
    } finally {
      setSavingName(false);
    }
  };

  const handleRefresh = async () => {
    setRefreshing(true);
    try {
      await onRefreshFeeds();
    } finally {
      setRefreshing(false);
    }
  };

  return (
    <section
      aria-labelledby="leaderboard-heading"
      className="py-8 sm:py-10 border-b border-[var(--studio-rule)] space-y-6"
    >
      {/* Student Account & Progress Card */}
      <div className="rounded-2xl border border-[var(--studio-rule)] bg-[var(--studio-surface)] p-5 sm:p-6">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="min-w-0">
            <p className="text-xs font-mono font-semibold text-[var(--studio-accent)]">
              Public Community Leaderboard · Live Scores
            </p>
            <h1
              id="leaderboard-heading"
              className="mt-1 font-heading text-2xl sm:text-3xl font-bold tracking-tight text-[var(--studio-ink)]"
            >
              {user
                ? `Welcome, ${currentStudentName}`
                : 'CMA Hustle Student Leaderboard'}
            </h1>
            <p className="mt-1 text-sm text-[var(--studio-muted)] max-w-2xl">
              {user
                ? 'Every Practice Quiz, Mock Test, or AI Custom Quiz you submit updates your rank and appears here for all students.'
                : 'Sign in with Google and complete any quiz to publish your name and score on the shared leaderboard.'}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            {user ? (
              <>
                {!editingName && (
                  <button
                    type="button"
                    onClick={() => {
                      setNameDraft(currentStudentName);
                      setNameStatus(null);
                      setEditingName(true);
                    }}
                    className="studio-focus inline-flex items-center gap-1.5 min-h-[42px] px-3.5 py-2 rounded-xl border border-[var(--studio-rule)] bg-[var(--studio-bg)] hover:bg-[var(--studio-surface-hover)] text-xs sm:text-sm font-semibold text-[var(--studio-ink)] transition-colors whitespace-nowrap"
                  >
                    <Edit3 className="w-4 h-4 text-[var(--studio-accent)]" aria-hidden="true" />
                    <span>Edit Name</span>
                  </button>
                )}

                <button
                  type="button"
                  onClick={onSignOut}
                  className="studio-focus inline-flex items-center gap-2 min-h-[42px] px-4 py-2 rounded-xl border border-[var(--studio-rule)] bg-[var(--studio-bg)] hover:bg-[var(--studio-surface-hover)] text-sm font-semibold text-[var(--studio-ink)] transition-colors whitespace-nowrap"
                >
                  <LogOut className="w-4 h-4" aria-hidden="true" />
                  <span>Sign out</span>
                </button>
              </>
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
            {onOpenGrowth && (
              <button
                type="button"
                onClick={onOpenGrowth}
                className="studio-focus inline-flex items-center gap-1.5 min-h-[42px] px-3.5 py-2 rounded-xl border border-[var(--studio-rule)] bg-[var(--studio-bg)] hover:bg-[var(--studio-surface-hover)] text-xs sm:text-sm font-semibold text-[var(--studio-ink)] transition-colors whitespace-nowrap"
              >
                <Award className="w-4 h-4 text-[var(--studio-accent)]" aria-hidden="true" />
                <span>Rank Card &amp; Badges</span>
              </button>
            )}
          </div>
        </div>

        {(editingName || (!user && !editingName)) && (
          <div className="mt-4 pt-4 border-t border-[var(--studio-rule)]">
            {editingName ? (
              <form
                onSubmit={(e) => void handleSaveName(e)}
                className="flex flex-col sm:flex-row sm:items-center gap-2.5"
              >
                <label htmlFor="leaderboard-name-input" className="text-xs font-semibold text-[var(--studio-muted)] shrink-0">
                  Leaderboard Name:
                </label>
                <input
                  id="leaderboard-name-input"
                  type="text"
                  maxLength={80}
                  value={nameDraft}
                  onChange={(e) => setNameDraft(e.target.value)}
                  placeholder="Enter your display name"
                  className="studio-focus flex-1 min-h-[40px] px-3.5 py-2 rounded-xl border border-[var(--studio-rule)] bg-[var(--studio-bg)] text-sm text-[var(--studio-ink)]"
                />
                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="submit"
                    disabled={savingName}
                    className="studio-focus inline-flex items-center gap-1.5 min-h-[40px] px-4 py-2 rounded-xl bg-[var(--studio-cta)] hover:bg-[var(--studio-cta-hover)] text-[var(--studio-cta-ink)] text-xs font-semibold disabled:opacity-60"
                  >
                    <Check className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>{savingName ? 'Saving...' : 'Save Name'}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setEditingName(false);
                      setNameDraft(currentStudentName);
                    }}
                    className="studio-focus inline-flex items-center gap-1 min-h-[40px] px-3 py-2 rounded-xl border border-[var(--studio-rule)] bg-[var(--studio-bg)] text-xs font-semibold text-[var(--studio-muted)] hover:text-[var(--studio-ink)]"
                  >
                    <X className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Cancel</span>
                  </button>
                </div>
              </form>
            ) : (
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs text-[var(--studio-muted)]">
                <span>
                  Device attempt label:{' '}
                  <strong className="text-[var(--studio-ink)]">
                    {guestName || 'Guest Student (This Device)'}
                  </strong>{' '}
                  · Sign in with Google above to join the global student ranking.
                </span>
                <button
                  type="button"
                  onClick={() => {
                    setNameDraft(guestName);
                    setEditingName(true);
                  }}
                  className="studio-focus self-start sm:self-auto text-xs font-semibold text-[var(--studio-accent)] hover:underline whitespace-nowrap"
                >
                  Set local name
                </button>
              </div>
            )}
          </div>
        )}

        {nameStatus && (
          <p className="mt-3 text-xs font-medium text-[var(--studio-accent)]">{nameStatus}</p>
        )}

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
          <dl className="mt-5 pt-5 border-t border-[var(--studio-rule)] grid grid-cols-2 sm:grid-cols-5 gap-4">
            <div>
              <dt className="text-xs text-[var(--studio-muted)]">Your Rank</dt>
              <dd className="mt-1 font-heading text-xl font-bold font-mono tabular-nums text-[var(--studio-accent)]">
                {myRank ? `#${myRank}` : 'Unranked'}
              </dd>
            </div>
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
          <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-[var(--studio-rule)]">
            <div className="flex items-center gap-2">
              <Trophy className="w-5 h-5 text-[var(--studio-accent)]" aria-hidden="true" />
              <h2 className="font-heading text-lg font-bold text-[var(--studio-ink)]">
                Top Students Leaderboard
              </h2>
            </div>

            <div className="flex items-center gap-2">
              <span className="text-xs font-mono tabular-nums text-[var(--studio-muted)]">
                {rankedLeaderboard.length} Students
              </span>
              <button
                type="button"
                disabled={refreshing}
                onClick={() => void handleRefresh()}
                aria-label="Refresh leaderboard"
                className="studio-focus p-1.5 rounded-lg border border-[var(--studio-rule)] bg-[var(--studio-bg)] hover:bg-[var(--studio-surface-hover)] text-[var(--studio-muted)] hover:text-[var(--studio-ink)] transition-colors disabled:opacity-50"
              >
                <RefreshCw
                  className={`w-3.5 h-3.5 ${refreshing ? 'animate-spin' : ''}`}
                  aria-hidden="true"
                />
              </button>
            </div>
          </div>

          <div
            role="group"
            aria-label="Filter leaderboard by CMA level"
            className="mt-3 flex flex-wrap items-center gap-1.5"
          >
            {(['All', 'Foundation', 'Intermediate'] as const).map((lvl) => {
              const active = levelFilter === lvl;
              return (
                <button
                  key={lvl}
                  type="button"
                  aria-pressed={active}
                  onClick={() => setLevelFilter(lvl)}
                  className={`studio-focus min-h-[34px] px-3 py-1 rounded-lg text-xs font-semibold border transition-colors ${
                    active
                      ? 'bg-[var(--studio-ink)] text-[var(--studio-bg)] border-[var(--studio-ink)]'
                      : 'bg-[var(--studio-bg)] text-[var(--studio-muted)] border-[var(--studio-rule)] hover:text-[var(--studio-ink)]'
                  }`}
                >
                  {lvl}
                </button>
              );
            })}
          </div>

          {loading ? (
            <p className="py-8 text-center text-sm text-[var(--studio-muted)]">
              Loading student leaderboard...
            </p>
          ) : rankedLeaderboard.length === 0 ? (
            <div className="py-8 text-center">
              <p className="text-sm font-semibold text-[var(--studio-ink)]">
                No completed scores yet{levelFilter !== 'All' ? ` in ${levelFilter}` : ''}.
              </p>
              <p className="mt-1 text-xs text-[var(--studio-muted)]">
                Sign in with Google and submit any practice quiz or mock test to appear here for everyone.
              </p>
            </div>
          ) : (
            <ul className="mt-2 divide-y divide-[var(--studio-rule)]">
              {rankedLeaderboard.slice(0, 50).map((entry, idx) => {
                const isSelf = Boolean(user && entry.uid === user.uid);
                return (
                  <li
                    key={entry.uid}
                    className={`py-3 px-2.5 -mx-2.5 rounded-xl flex items-center justify-between gap-3 ${
                      isSelf ? 'bg-[var(--studio-accent-soft)]/35' : ''
                    }`}
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <span
                        className={`w-7 h-7 rounded-lg font-mono text-xs font-bold tabular-nums flex items-center justify-center shrink-0 ${
                          idx === 0
                            ? 'bg-amber-500/20 text-amber-500'
                            : idx === 1
                              ? 'bg-slate-400/20 text-[var(--studio-ink)]'
                              : idx === 2
                                ? 'bg-orange-500/20 text-orange-400'
                                : 'bg-[var(--studio-surface-subtle)] text-[var(--studio-ink)]'
                        }`}
                      >
                        #{idx + 1}
                      </span>
                      <div className="min-w-0">
                        <p className="text-sm font-semibold text-[var(--studio-ink)] truncate">
                          {entry.displayName}
                          {isSelf && (
                            <span className="ml-1.5 text-[11px] font-mono font-semibold text-[var(--studio-accent)]">
                              (You)
                            </span>
                          )}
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
                        {entry.totalPoints} pts
                      </p>
                      <p className="text-[11px] font-mono tabular-nums text-[var(--studio-muted)]">
                        {entry.averageScorePct}% avg · {entry.lastScoreLabel || `${entry.totalCorrect}/${entry.totalQuestions}`}
                      </p>
                    </div>
                  </li>
                );
              })}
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
                Open any quiz and submit your answers to record your score here automatically.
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
                      <span className="font-medium text-[var(--studio-ink)]">
                        {attempt.studentName}
                      </span>{' '}
                      · {formatRelativeTimestamp(attempt.createdAtMs)}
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
