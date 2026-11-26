import React, { useMemo, useState } from 'react';
import { Award, CheckCircle2, Lock, LogOut, MessageSquare, ShieldCheck, Star, Trash2, Users } from 'lucide-react';
import type { StudyLevel } from '../data/syllabus';
import type { AdminConfigStatus } from '../hooks/useCommunityHub';
import {
  FEEDBACK_MAX_LENGTH,
  formatRelativeTimestamp,
  rankLeaderboardEntries,
  sanitizeDisplayName,
  validateFeedbackInput,
  type CommunityOverviewStats,
  type LeaderboardEntryRecord,
  type LevelFilter,
  type QuizAttemptRecord,
  type StudentFeedbackRecord,
  type UserProfileRecord,
} from '../utils/community';

type CommunityTab = 'leaderboard' | 'activity' | 'feedback' | 'progress' | 'owner';

interface CommunitySectionProps {
  user: UserProfileRecord | null;
  authReady: boolean;
  authBusy: boolean;
  authError: string | null;
  isAdmin: boolean;
  adminStatus: AdminConfigStatus;
  adminBusy: boolean;
  adminError: string | null;
  dataLoading: boolean;
  activeLevel: StudyLevel;
  overview: CommunityOverviewStats;
  leaderboard: LeaderboardEntryRecord[];
  attempts: QuizAttemptRecord[];
  feedbackList: StudentFeedbackRecord[];
  adminUsers: UserProfileRecord[];
  myProfile: UserProfileRecord | null;
  myLeaderboardEntry: LeaderboardEntryRecord | null;
  myAttempts: QuizAttemptRecord[];
  onSignIn: () => void;
  onSignOut: () => void;
  onUpdateStudentLevel: (level: StudyLevel) => Promise<void>;
  onSubmitFeedback: (input: { message: string; rating: number; level: StudyLevel }) => Promise<void>;
  onDeleteFeedback: (feedbackId: string) => Promise<void>;
  onClaimOwnerPasscode: (passcode: string) => Promise<boolean>;
  onUnlockOwnerView: (passcode: string) => Promise<boolean>;
  onLockOwnerView: () => void;
  onClearAdminError: () => void;
}

const LEVEL_FILTERS: LevelFilter[] = ['All', 'Foundation', 'Intermediate'];

export function CommunitySection({
  user,
  authReady,
  authBusy,
  authError,
  isAdmin,
  adminStatus,
  adminBusy,
  adminError,
  dataLoading,
  activeLevel,
  overview,
  leaderboard,
  attempts,
  feedbackList,
  adminUsers,
  myProfile,
  myLeaderboardEntry,
  myAttempts,
  onSignIn,
  onSignOut,
  onUpdateStudentLevel,
  onSubmitFeedback,
  onDeleteFeedback,
  onClaimOwnerPasscode,
  onUnlockOwnerView,
  onLockOwnerView,
  onClearAdminError,
}: CommunitySectionProps) {
  const [activeTab, setActiveTab] = useState<CommunityTab>('leaderboard');
  const [levelFilter, setLevelFilter] = useState<LevelFilter>('All');

  const [rating, setRating] = useState<number>(5);
  const [feedbackLevel, setFeedbackLevel] = useState<StudyLevel>(activeLevel);
  const [feedbackMessage, setFeedbackMessage] = useState('');
  const [feedbackSubmitting, setFeedbackSubmitting] = useState(false);
  const [feedbackStatus, setFeedbackStatus] = useState<{ type: 'ok' | 'err'; text: string } | null>(
    null,
  );
  const [showOwnerAccessForm, setShowOwnerAccessForm] = useState(false);
  const [ownerPasscodeInput, setOwnerPasscodeInput] = useState('');

  React.useEffect(() => {
    setFeedbackLevel(myProfile?.level ?? activeLevel);
  }, [activeLevel, myProfile?.level]);

  React.useEffect(() => {
    if (!isAdmin && activeTab === 'owner') {
      setActiveTab('leaderboard');
    }
  }, [activeTab, isAdmin]);

  const rankedLeaderboard = useMemo(
    () => rankLeaderboardEntries(leaderboard, levelFilter),
    [leaderboard, levelFilter],
  );

  const filteredAttempts = useMemo(
    () => (levelFilter === 'All' ? attempts : attempts.filter((a) => a.level === levelFilter)),
    [attempts, levelFilter],
  );

  const filteredFeedback = useMemo(
    () => (levelFilter === 'All' ? feedbackList : feedbackList.filter((f) => f.level === levelFilter)),
    [feedbackList, levelFilter],
  );

  const leaderboardByUid = useMemo(() => {
    const map = new Map<string, LeaderboardEntryRecord>();
    leaderboard.forEach((entry) => map.set(entry.uid, entry));
    return map;
  }, [leaderboard]);

  const handleFeedbackSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFeedbackStatus(null);

    const check = validateFeedbackInput(feedbackMessage, rating);
    if (!check.ok) {
      setFeedbackStatus({ type: 'err', text: check.error });
      return;
    }

    setFeedbackSubmitting(true);
    try {
      await onSubmitFeedback({
        message: check.message,
        rating: check.rating,
        level: feedbackLevel,
      });
      setFeedbackMessage('');
      setRating(5);
      setFeedbackStatus({ type: 'ok', text: 'Your feedback has been published.' });
    } catch (err) {
      setFeedbackStatus({
        type: 'err',
        text: err instanceof Error ? err.message : 'Unable to save feedback.',
      });
    } finally {
      setFeedbackSubmitting(false);
    }
  };

  const currentStudentName = user
    ? sanitizeDisplayName(user.displayName, user.username)
    : '';
  const currentStudentLevel: StudyLevel = myProfile?.level ?? myLeaderboardEntry?.level ?? activeLevel;

  const handleOwnerPasscodeSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const ok = adminStatus.claimed
      ? await onUnlockOwnerView(ownerPasscodeInput)
      : await onClaimOwnerPasscode(ownerPasscodeInput);
    if (ok) {
      setOwnerPasscodeInput('');
      setShowOwnerAccessForm(false);
      setActiveTab('owner');
    }
  };

  return (
    <section
      id="community"
      aria-labelledby="community-heading"
      className="scroll-mt-20 py-10 sm:py-14 border-b border-[var(--ledger-rule)]"
    >
      {/* Section Header + Student Auth Strip */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 pb-6 border-b border-[var(--ledger-rule)]">
        <div>
          <div className="flex items-center gap-2">
            <Award className="w-5 h-5 text-[var(--ledger-ink)]" aria-hidden="true" />
            <h2
              id="community-heading"
              className="font-heading text-2xl sm:text-3xl font-bold tracking-tight text-[var(--ledger-ink)]"
            >
              Student Community &amp; Leaderboard
            </h2>
          </div>
          <p className="mt-1 text-sm sm:text-base text-[var(--ledger-muted)]">
            Track student visits, quiz attendance, scores, top performers, and student feedback.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 self-start lg:self-auto">
          {!authReady ? (
            <span className="text-xs text-[var(--ledger-muted)]">Checking student session...</span>
          ) : user ? (
            <div className="flex flex-wrap lg:flex-nowrap items-center gap-2.5">
              <div className="text-left sm:text-right">
                <p className="text-sm font-semibold text-[var(--ledger-ink)]">
                  {currentStudentName}
                  {isAdmin ? ' · Owner' : ''}
                </p>
                <p className="text-xs font-mono tabular-nums text-[var(--ledger-muted)]">
                  {currentStudentLevel} · {myLeaderboardEntry?.quizzesAttended ?? 0} Quizzes
                </p>
              </div>

              <div
                role="group"
                aria-label="Your study level"
                className="inline-flex items-center p-0.5 rounded-md border border-[var(--ledger-rule)] bg-[var(--ledger-surface)]"
              >
                {(['Foundation', 'Intermediate'] as StudyLevel[]).map((lvl) => {
                  const active = currentStudentLevel === lvl;
                  return (
                    <button
                      key={lvl}
                      type="button"
                      aria-pressed={active}
                      onClick={() => void onUpdateStudentLevel(lvl)}
                      className={`ledger-focus min-h-[34px] px-2.5 py-1 rounded text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                        active
                          ? 'bg-[var(--ledger-ink)] text-[var(--ledger-bg)]'
                          : 'text-[var(--ledger-ink)] hover:bg-[var(--ledger-surface-hover)]'
                      }`}
                    >
                      {lvl}
                    </button>
                  );
                })}
              </div>

              <button
                type="button"
                onClick={() => void onSignOut()}
                disabled={authBusy}
                className="ledger-focus inline-flex items-center gap-1.5 min-h-[38px] px-3 py-1.5 rounded-md border border-[var(--ledger-rule)] bg-[var(--ledger-surface)] hover:bg-[var(--ledger-surface-hover)] text-xs font-semibold text-[var(--ledger-ink)] whitespace-nowrap shrink-0 transition-colors"
              >
                <LogOut className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Sign out</span>
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => onSignIn()}
              disabled={authBusy}
              className="ledger-focus inline-flex items-center justify-center min-h-[44px] px-5 py-2 rounded-md bg-[var(--ledger-marigold)] hover:bg-[var(--ledger-marigold-hover)] text-[#12263A] text-sm font-semibold transition-colors whitespace-nowrap shrink-0 disabled:opacity-60"
            >
              {authBusy ? 'Signing in...' : 'Sign in / Create ID'}
            </button>
          )}
        </div>
      </div>

      {authError && (
        <div
          role="alert"
          className="mt-4 px-4 py-3 rounded-md border border-[var(--ledger-margin-red)] bg-[var(--ledger-surface)] text-sm text-[var(--ledger-ink)]"
        >
          <span>{authError}</span>
        </div>
      )}

      {/* 4-Column Ledger KPI Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-x-6 gap-y-4 py-5 border-b border-[var(--ledger-rule)] lg:gap-0 lg:py-0 lg:divide-x lg:divide-[var(--ledger-rule)]">
        <div className="lg:py-5 lg:pr-5">
          <p className="text-xs font-semibold tracking-wide text-[var(--ledger-muted)]">
            Students Joined
          </p>
          <p className="mt-1.5 font-heading text-2xl sm:text-3xl font-bold font-mono tabular-nums text-[var(--ledger-ink)]">
            {overview.totalStudents}
          </p>
          <p className="mt-0.5 text-xs text-[var(--ledger-muted)]">Registered student accounts</p>
        </div>

        <div className="lg:py-5 lg:px-5">
          <p className="text-xs font-semibold tracking-wide text-[var(--ledger-muted)]">
            Student Visits
          </p>
          <p className="mt-1.5 font-heading text-2xl sm:text-3xl font-bold font-mono tabular-nums text-[var(--ledger-ink)]">
            {overview.totalVisits}
          </p>
          <p className="mt-0.5 text-xs text-[var(--ledger-muted)]">Recorded study sessions</p>
        </div>

        <div className="lg:py-5 lg:px-5">
          <p className="text-xs font-semibold tracking-wide text-[var(--ledger-muted)]">
            Quizzes Attended
          </p>
          <p className="mt-1.5 font-heading text-2xl sm:text-3xl font-bold font-mono tabular-nums text-[var(--ledger-ink)]">
            {overview.totalAttempts}
          </p>
          <p className="mt-0.5 text-xs text-[var(--ledger-muted)]">Completed MCQ attempts</p>
        </div>

        <div className="lg:py-5 lg:pl-5">
          <p className="text-xs font-semibold tracking-wide text-[var(--ledger-muted)]">
            Student Feedback
          </p>
          <p className="mt-1.5 font-heading text-2xl sm:text-3xl font-bold font-mono tabular-nums text-[var(--ledger-ink)]">
            {overview.averageRating > 0 ? `${overview.averageRating} / 5` : '—'}
          </p>
          <p className="mt-0.5 text-xs text-[var(--ledger-muted)] tabular-nums">
            {overview.totalFeedbacks} {overview.totalFeedbacks === 1 ? 'review' : 'reviews'} submitted
          </p>
        </div>
      </div>

      {/* Tabs + Level Filter */}
      <div className="py-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4 border-b border-[var(--ledger-rule)]">
        <div
          role="tablist"
          aria-label="Community views"
          className="inline-flex flex-wrap items-center gap-1.5"
        >
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'leaderboard'}
            onClick={() => setActiveTab('leaderboard')}
            className={`ledger-focus min-h-[40px] px-3.5 py-2 rounded-md text-xs sm:text-sm font-semibold border transition-colors whitespace-nowrap shrink-0 tabular-nums ${
              activeTab === 'leaderboard'
                ? 'bg-[var(--ledger-ink)] text-[var(--ledger-bg)] border-[var(--ledger-ink)]'
                : 'bg-transparent text-[var(--ledger-ink)] border-[var(--ledger-rule)] hover:bg-[var(--ledger-surface)]'
            }`}
          >
            Leaderboard ({rankedLeaderboard.length})
          </button>

          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'activity'}
            onClick={() => setActiveTab('activity')}
            className={`ledger-focus min-h-[40px] px-3.5 py-2 rounded-md text-xs sm:text-sm font-semibold border transition-colors whitespace-nowrap shrink-0 tabular-nums ${
              activeTab === 'activity'
                ? 'bg-[var(--ledger-ink)] text-[var(--ledger-bg)] border-[var(--ledger-ink)]'
                : 'bg-transparent text-[var(--ledger-ink)] border-[var(--ledger-rule)] hover:bg-[var(--ledger-surface)]'
            }`}
          >
            Quiz Activity ({filteredAttempts.length})
          </button>

          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'feedback'}
            onClick={() => setActiveTab('feedback')}
            className={`ledger-focus min-h-[40px] px-3.5 py-2 rounded-md text-xs sm:text-sm font-semibold border transition-colors whitespace-nowrap shrink-0 tabular-nums ${
              activeTab === 'feedback'
                ? 'bg-[var(--ledger-ink)] text-[var(--ledger-bg)] border-[var(--ledger-ink)]'
                : 'bg-transparent text-[var(--ledger-ink)] border-[var(--ledger-rule)] hover:bg-[var(--ledger-surface)]'
            }`}
          >
            Feedback ({filteredFeedback.length})
          </button>

          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'progress'}
            onClick={() => setActiveTab('progress')}
            className={`ledger-focus min-h-[40px] px-3.5 py-2 rounded-md text-xs sm:text-sm font-semibold border transition-colors whitespace-nowrap shrink-0 tabular-nums ${
              activeTab === 'progress'
                ? 'bg-[var(--ledger-ink)] text-[var(--ledger-bg)] border-[var(--ledger-ink)]'
                : 'bg-transparent text-[var(--ledger-ink)] border-[var(--ledger-rule)] hover:bg-[var(--ledger-surface)]'
            }`}
          >
            My Progress ({myAttempts.length})
          </button>

          {isAdmin && (
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'owner'}
              onClick={() => setActiveTab('owner')}
              className={`ledger-focus inline-flex items-center gap-1.5 min-h-[40px] px-3.5 py-2 rounded-md text-xs sm:text-sm font-semibold border transition-colors whitespace-nowrap shrink-0 tabular-nums ${
                activeTab === 'owner'
                  ? 'bg-[var(--ledger-ink)] text-[var(--ledger-bg)] border-[var(--ledger-ink)]'
                  : 'bg-transparent text-[var(--ledger-ink)] border-[var(--ledger-rule)] hover:bg-[var(--ledger-surface)]'
              }`}
            >
              <ShieldCheck className="w-4 h-4" aria-hidden="true" />
              <span>Owner View ({adminUsers.length})</span>
            </button>
          )}
        </div>

        {(activeTab === 'leaderboard' || activeTab === 'activity' || activeTab === 'feedback') && (
          <div
            role="group"
            aria-label="Filter community records by level"
            className="inline-flex items-center p-1 rounded-lg border border-[var(--ledger-rule)] bg-[var(--ledger-surface)] self-start lg:self-auto"
          >
            {LEVEL_FILTERS.map((filter) => {
              const active = levelFilter === filter;
              return (
                <button
                  key={filter}
                  type="button"
                  aria-pressed={active}
                  onClick={() => setLevelFilter(filter)}
                  className={`ledger-focus min-h-[34px] px-3 py-1 rounded text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                    active
                      ? 'bg-[var(--ledger-ink)] text-[var(--ledger-bg)]'
                      : 'text-[var(--ledger-ink)] hover:bg-[var(--ledger-surface-hover)]'
                  }`}
                >
                  {filter}
                </button>
              );
            })}
          </div>
        )}
      </div>

      {/* TAB PANELS */}
      <div className="pt-6">
        {dataLoading ? (
          <div className="py-12 text-center text-sm text-[var(--ledger-muted)]">
            Loading student records...
          </div>
        ) : (
          <>
            {/* 1. LEADERBOARD */}
            {activeTab === 'leaderboard' && (
              <div>
                {rankedLeaderboard.length === 0 ? (
                  <div className="py-10 px-4 text-center rounded-lg border border-[var(--ledger-rule)] bg-[var(--ledger-surface)]">
                    <p className="text-sm font-semibold text-[var(--ledger-ink)]">
                      No students on the leaderboard yet.
                    </p>
                    <p className="mt-1 text-xs text-[var(--ledger-muted)]">
                      Create a student ID with your name &amp; password and complete any quiz to claim the top rank.
                    </p>
                  </div>
                ) : (
                  <div className="overflow-x-auto border-t border-[var(--ledger-rule)]">
                    <table className="w-full text-left border-collapse min-w-[640px]">
                      <thead>
                        <tr className="border-b border-[var(--ledger-rule)] text-xs font-semibold tracking-wide text-[var(--ledger-muted)]">
                          <th className="py-3 pr-3 w-16">Rank</th>
                          <th className="py-3 px-3">Student</th>
                          <th className="py-3 px-3 text-right">Quizzes</th>
                          <th className="py-3 px-3 text-right">Best %</th>
                          <th className="py-3 px-3 text-right">Avg %</th>
                          <th className="py-3 px-3 text-right">Total Score</th>
                          <th className="py-3 pl-3">Latest Quiz</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[var(--ledger-rule)] text-sm">
                        {rankedLeaderboard.map((entry, index) => {
                          const isMe = user?.uid === entry.uid;
                          const rankLabel = `#${String(index + 1).padStart(2, '0')}`;
                          return (
                            <tr
                              key={entry.uid}
                              className={
                                isMe
                                  ? 'bg-[var(--ledger-surface)]'
                                  : 'hover:bg-[var(--ledger-surface)] transition-colors'
                              }
                            >
                              <td className="py-3.5 pr-3 font-mono tabular-nums font-bold text-[var(--ledger-ink)]">
                                {rankLabel}
                              </td>
                              <td className="py-3.5 px-3">
                                <p className="font-semibold text-[var(--ledger-ink)]">
                                  {entry.displayName}
                                  {isMe ? ' (You)' : ''}
                                </p>
                                <p className="text-xs text-[var(--ledger-muted)]">{entry.level}</p>
                              </td>
                              <td className="py-3.5 px-3 text-right font-mono tabular-nums text-[var(--ledger-ink)]">
                                {entry.quizzesAttended}
                              </td>
                              <td className="py-3.5 px-3 text-right font-mono tabular-nums text-[var(--ledger-ink)]">
                                {entry.bestScorePct}%
                              </td>
                              <td className="py-3.5 px-3 text-right font-mono tabular-nums text-[var(--ledger-ink)]">
                                {entry.averageScorePct}%
                              </td>
                              <td className="py-3.5 px-3 text-right font-mono tabular-nums font-bold text-[var(--ledger-ink)]">
                                {entry.totalPoints}
                              </td>
                              <td className="py-3.5 pl-3 max-w-[240px]">
                                {entry.lastQuizTitle ? (
                                  <>
                                    <p className="text-xs font-medium text-[var(--ledger-ink)] truncate">
                                      {entry.lastQuizTitle}
                                    </p>
                                    <p className="text-xs font-mono tabular-nums text-[var(--ledger-muted)]">
                                      {entry.lastScoreLabel}
                                    </p>
                                  </>
                                ) : (
                                  <span className="text-xs text-[var(--ledger-muted)]">
                                    No quiz submitted yet
                                  </span>
                                )}
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            )}

            {/* 2. QUIZ ACTIVITY */}
            {activeTab === 'activity' && (
              <div>
                {filteredAttempts.length === 0 ? (
                  <div className="py-10 px-4 text-center rounded-lg border border-[var(--ledger-rule)] bg-[var(--ledger-surface)]">
                    <p className="text-sm font-semibold text-[var(--ledger-ink)]">
                      No quiz attempts recorded yet.
                    </p>
                    <p className="mt-1 text-xs text-[var(--ledger-muted)]">
                      Open any practice quiz in the Workspace above and submit it to log your score here.
                    </p>
                  </div>
                ) : (
                  <ul className="divide-y divide-[var(--ledger-rule)] border-t border-b border-[var(--ledger-rule)]">
                    {filteredAttempts.map((attempt) => (
                      <li
                        key={attempt.id}
                        className="py-4 px-2 sm:px-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:bg-[var(--ledger-surface)] transition-colors"
                      >
                        <div className="min-w-0">
                          <p className="text-xs text-[var(--ledger-muted)]">
                            <span className="font-semibold text-[var(--ledger-ink)]">
                              {attempt.studentName}
                            </span>
                            <span aria-hidden="true"> · </span>
                            <span>{attempt.level}</span>
                            <span aria-hidden="true"> · </span>
                            <span>{attempt.subSubject}</span>
                            <span aria-hidden="true"> · </span>
                            <span className="font-mono tabular-nums">
                              {formatRelativeTimestamp(attempt.createdAtMs)}
                            </span>
                          </p>
                          <h3 className="mt-1 text-base font-semibold text-[var(--ledger-ink)] leading-snug">
                            {attempt.quizTitle}
                          </h3>
                        </div>

                        <div className="shrink-0 sm:text-right font-mono tabular-nums">
                          <p className="text-sm font-bold text-[var(--ledger-ink)]">
                            {attempt.score} / {attempt.totalQuestions} · {attempt.percentage}%
                          </p>
                          <p className="text-xs text-[var(--ledger-muted)]">
                            {attempt.correct} Right · {attempt.wrong} Wrong · {attempt.skipped} Skipped
                          </p>
                        </div>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            )}

            {/* 3. STUDENT FEEDBACK */}
            {activeTab === 'feedback' && (
              <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,0.9fr)_minmax(0,1.2fr)] gap-8 items-start">
                {/* Feedback Form */}
                <div className="rounded-lg border border-[var(--ledger-rule)] bg-[var(--ledger-surface)] p-5">
                  <div className="flex items-center gap-2">
                    <MessageSquare className="w-4 h-4 text-[var(--ledger-ink)]" aria-hidden="true" />
                    <h3 className="font-heading text-lg font-bold text-[var(--ledger-ink)]">
                      Share Your Feedback
                    </h3>
                  </div>
                  <p className="mt-1 text-xs text-[var(--ledger-muted)]">
                    Tell us which paper quizzes or notes helped you most, or what you want next.
                  </p>

                  {!user ? (
                    <div className="mt-5 pt-4 border-t border-[var(--ledger-rule)]">
                      <p className="text-sm text-[var(--ledger-muted)]">
                        Create a student ID or sign in with your password to submit a rating and feedback under your name.
                      </p>
                      <button
                        type="button"
                        onClick={() => onSignIn()}
                        disabled={authBusy}
                        className="ledger-focus mt-3 min-h-[44px] px-4 py-2 rounded-md bg-[var(--ledger-marigold)] hover:bg-[var(--ledger-marigold-hover)] text-[#12263A] text-sm font-semibold transition-colors"
                      >
                        {authBusy ? 'Signing in...' : 'Sign in / Create ID'}
                      </button>
                    </div>
                  ) : (
                    <form onSubmit={(e) => void handleFeedbackSubmit(e)} className="mt-4 space-y-4">
                      <div>
                        <span className="block text-xs font-semibold text-[var(--ledger-ink)] mb-1.5">
                          Rating
                        </span>
                        <div className="inline-flex items-center gap-1" role="radiogroup" aria-label="Star rating">
                          {[1, 2, 3, 4, 5].map((star) => {
                            const selected = star <= rating;
                            return (
                              <button
                                key={star}
                                type="button"
                                role="radio"
                                aria-checked={rating === star}
                                aria-label={`${star} out of 5 stars`}
                                onClick={() => setRating(star)}
                                className="ledger-focus p-1.5 rounded text-[var(--ledger-marigold)] hover:opacity-90"
                              >
                                <Star
                                  className="w-5 h-5"
                                  fill={selected ? 'currentColor' : 'none'}
                                  aria-hidden="true"
                                />
                              </button>
                            );
                          })}
                          <span className="ml-2 text-xs font-mono tabular-nums text-[var(--ledger-muted)]">
                            {rating} / 5
                          </span>
                        </div>
                      </div>

                      <div>
                        <label
                          htmlFor="feedback-level-select"
                          className="block text-xs font-semibold text-[var(--ledger-ink)] mb-1.5"
                        >
                          Course Level
                        </label>
                        <select
                          id="feedback-level-select"
                          value={feedbackLevel}
                          onChange={(e) => setFeedbackLevel(e.target.value as StudyLevel)}
                          className="ledger-focus w-full min-h-[42px] px-3 py-2 rounded-md border border-[var(--ledger-rule)] bg-[var(--ledger-bg)] text-sm text-[var(--ledger-ink)]"
                        >
                          <option value="Foundation">CMA Foundation</option>
                          <option value="Intermediate">CMA Intermediate</option>
                        </select>
                      </div>

                      <div>
                        <div className="flex items-center justify-between mb-1.5">
                          <label
                            htmlFor="feedback-message-input"
                            className="block text-xs font-semibold text-[var(--ledger-ink)]"
                          >
                            Your Feedback
                          </label>
                          <span className="text-xs font-mono tabular-nums text-[var(--ledger-muted)]">
                            {feedbackMessage.length}/{FEEDBACK_MAX_LENGTH}
                          </span>
                        </div>
                        <textarea
                          id="feedback-message-input"
                          rows={4}
                          maxLength={FEEDBACK_MAX_LENGTH}
                          value={feedbackMessage}
                          onChange={(e) => setFeedbackMessage(e.target.value)}
                          placeholder="Write your experience with the quizzes, notes, or suggest topics..."
                          className="ledger-focus w-full px-3 py-2.5 rounded-md border border-[var(--ledger-rule)] bg-[var(--ledger-bg)] text-sm text-[var(--ledger-ink)] placeholder:text-[var(--ledger-muted)]"
                        />
                      </div>

                      {feedbackStatus && (
                        <p
                          role="status"
                          className={`text-xs font-medium ${
                            feedbackStatus.type === 'ok'
                              ? 'text-[var(--ledger-tag-html-ink)]'
                              : 'text-[var(--ledger-tag-pdf-ink)]'
                          }`}
                        >
                          {feedbackStatus.text}
                        </p>
                      )}

                      <button
                        type="submit"
                        disabled={feedbackSubmitting}
                        className="ledger-focus w-full min-h-[44px] px-5 py-2.5 rounded-md bg-[var(--ledger-marigold)] hover:bg-[var(--ledger-marigold-hover)] text-[#12263A] text-sm font-semibold transition-colors disabled:opacity-60"
                      >
                        {feedbackSubmitting ? 'Submitting...' : 'Submit Feedback'}
                      </button>
                    </form>
                  )}
                </div>

                {/* Feedback Ledger Feed */}
                <div>
                  {filteredFeedback.length === 0 ? (
                    <div className="py-10 px-4 text-center rounded-lg border border-[var(--ledger-rule)] bg-[var(--ledger-surface)]">
                      <p className="text-sm font-semibold text-[var(--ledger-ink)]">
                        No student feedback submitted yet.
                      </p>
                      <p className="mt-1 text-xs text-[var(--ledger-muted)]">
                        Be the first student to share a rating and review.
                      </p>
                    </div>
                  ) : (
                    <ul className="divide-y divide-[var(--ledger-rule)] border-t border-b border-[var(--ledger-rule)]">
                      {filteredFeedback.map((item) => {
                        const canDelete = isAdmin || (user && user.uid === item.uid);
                        return (
                          <li key={item.id} className="py-4 px-2">
                            <div className="flex items-start justify-between gap-3">
                              <div className="min-w-0">
                                <p className="text-sm font-semibold text-[var(--ledger-ink)]">
                                  {item.authorName}
                                </p>
                                <p className="mt-0.5 text-xs text-[var(--ledger-muted)] font-mono tabular-nums">
                                  {item.level} · {item.rating}/5 Stars ·{' '}
                                  {formatRelativeTimestamp(item.createdAtMs)}
                                </p>
                              </div>

                              {canDelete && (
                                <button
                                  type="button"
                                  onClick={() => void onDeleteFeedback(item.id)}
                                  aria-label={`Delete feedback by ${item.authorName}`}
                                  className="ledger-focus p-2 rounded-md text-[var(--ledger-muted)] hover:text-[var(--ledger-tag-pdf-ink)] hover:bg-[var(--ledger-surface)] transition-colors shrink-0"
                                >
                                  <Trash2 className="w-4 h-4" aria-hidden="true" />
                                </button>
                              )}
                            </div>

                            <p className="mt-2 text-sm text-[var(--ledger-ink)] leading-relaxed whitespace-pre-line">
                              {item.message}
                            </p>
                          </li>
                        );
                      })}
                    </ul>
                  )}
                </div>
              </div>
            )}

            {/* 4. MY PROGRESS */}
            {activeTab === 'progress' && (
              <div>
                {!user ? (
                  <div className="py-10 px-4 text-center rounded-lg border border-[var(--ledger-rule)] bg-[var(--ledger-surface)]">
                    <p className="text-sm font-semibold text-[var(--ledger-ink)]">
                      Sign in or create a student ID to view your personal quiz history
                    </p>
                    <p className="mt-1 text-xs text-[var(--ledger-muted)]">
                      Every quiz you finish while signed in is recorded here with your score and accuracy.
                    </p>
                    <button
                      type="button"
                      onClick={() => onSignIn()}
                      disabled={authBusy}
                      className="ledger-focus mt-4 min-h-[44px] px-5 py-2 rounded-md bg-[var(--ledger-marigold)] hover:bg-[var(--ledger-marigold-hover)] text-[#12263A] text-sm font-semibold transition-colors"
                    >
                      {authBusy ? 'Signing in...' : 'Sign in / Create ID'}
                    </button>
                  </div>
                ) : (
                  <div className="space-y-6">
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 rounded-lg border border-[var(--ledger-rule)] bg-[var(--ledger-surface)] p-4 sm:p-5">
                      <div>
                        <p className="text-xs text-[var(--ledger-muted)]">Your Visits</p>
                        <p className="mt-1 font-heading text-xl font-bold font-mono tabular-nums text-[var(--ledger-ink)]">
                          {myProfile?.visitCount ?? 1}
                        </p>
                      </div>
                      <div>
                        <p className="text-xs text-[var(--ledger-muted)]">Quizzes Attended</p>
                        <p className="mt-1 font-heading text-xl font-bold font-mono tabular-nums text-[var(--ledger-ink)]">
                          {myLeaderboardEntry?.quizzesAttended ?? 0}
                        </p>
                      </div>
                      <div>
                        <p className="text-xs text-[var(--ledger-muted)]">Average Score</p>
                        <p className="mt-1 font-heading text-xl font-bold font-mono tabular-nums text-[var(--ledger-ink)]">
                          {myLeaderboardEntry?.averageScorePct ?? 0}%
                        </p>
                      </div>
                      <div>
                        <p className="text-xs text-[var(--ledger-muted)]">Best Score</p>
                        <p className="mt-1 font-heading text-xl font-bold font-mono tabular-nums text-[var(--ledger-ink)]">
                          {myLeaderboardEntry?.bestScorePct ?? 0}%
                        </p>
                      </div>
                    </div>

                    {myAttempts.length === 0 ? (
                      <div className="py-10 px-4 text-center rounded-lg border border-[var(--ledger-rule)] bg-[var(--ledger-surface)]">
                        <p className="text-sm font-semibold text-[var(--ledger-ink)]">
                          You have not completed any quizzes yet.
                        </p>
                        <p className="mt-1 text-xs text-[var(--ledger-muted)]">
                          Open a quiz in the Workspace above — your score saves automatically on submission.
                        </p>
                      </div>
                    ) : (
                      <ul className="divide-y divide-[var(--ledger-rule)] border-t border-b border-[var(--ledger-rule)]">
                        {myAttempts.map((attempt) => (
                          <li
                            key={attempt.id}
                            className="py-4 px-2 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                          >
                            <div className="min-w-0">
                              <p className="text-xs text-[var(--ledger-muted)]">
                                {attempt.subSubject} · {attempt.paper} ·{' '}
                                <span className="font-mono tabular-nums">
                                  {formatRelativeTimestamp(attempt.createdAtMs)}
                                </span>
                              </p>
                              <h3 className="mt-1 text-base font-semibold text-[var(--ledger-ink)]">
                                {attempt.quizTitle}
                              </h3>
                            </div>

                            <div className="shrink-0 sm:text-right font-mono tabular-nums">
                              <p className="text-sm font-bold text-[var(--ledger-ink)] inline-flex items-center gap-1.5">
                                <CheckCircle2
                                  className="w-4 h-4 text-[var(--ledger-tag-html-ink)]"
                                  aria-hidden="true"
                                />
                                <span>
                                  {attempt.score} / {attempt.totalQuestions} ({attempt.percentage}%)
                                </span>
                              </p>
                              <p className="text-xs text-[var(--ledger-muted)]">
                                {attempt.correct} Right · {attempt.wrong} Wrong · {attempt.skipped}{' '}
                                Skipped
                              </p>
                            </div>
                          </li>
                        ))}
                      </ul>
                    )}
                  </div>
                )}
              </div>
            )}

            {/* 5. OWNER INSIGHTS (Passcode Protected) */}
            {activeTab === 'owner' && isAdmin && (
              <div className="space-y-6">
                <div className="flex flex-wrap items-center justify-between gap-3 text-xs text-[var(--ledger-muted)]">
                  <div className="flex items-center gap-2">
                    <Users className="w-4 h-4 text-[var(--ledger-ink)]" aria-hidden="true" />
                    <span>
                      Showing all {adminUsers.length} registered students, usernames, visit counts,
                      and quiz attendance.
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={onLockOwnerView}
                    className="ledger-focus inline-flex items-center gap-1.5 min-h-[34px] px-3 py-1 rounded-md border border-[var(--ledger-rule)] bg-[var(--ledger-surface)] hover:bg-[var(--ledger-surface-hover)] text-xs font-semibold text-[var(--ledger-ink)]"
                  >
                    <Lock className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Lock Owner View</span>
                  </button>
                </div>

                {adminUsers.length === 0 ? (
                  <div className="py-10 px-4 text-center rounded-lg border border-[var(--ledger-rule)] bg-[var(--ledger-surface)]">
                    <p className="text-sm font-semibold text-[var(--ledger-ink)]">
                      No student records found yet.
                    </p>
                  </div>
                ) : (
                  <div className="overflow-x-auto border-t border-[var(--ledger-rule)]">
                    <table className="w-full text-left border-collapse min-w-[680px]">
                      <thead>
                        <tr className="border-b border-[var(--ledger-rule)] text-xs font-semibold tracking-wide text-[var(--ledger-muted)]">
                          <th className="py-3 pr-3">Student</th>
                          <th className="py-3 px-3">Username</th>
                          <th className="py-3 px-3">Level</th>
                          <th className="py-3 px-3 text-right">Visits</th>
                          <th className="py-3 px-3 text-right">Quizzes</th>
                          <th className="py-3 px-3 text-right">Avg %</th>
                          <th className="py-3 pl-3 text-right">Last Active</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[var(--ledger-rule)] text-sm">
                        {adminUsers.map((student) => {
                          const lb = leaderboardByUid.get(student.uid);
                          return (
                            <tr
                              key={student.uid}
                              className="hover:bg-[var(--ledger-surface)] transition-colors"
                            >
                              <td className="py-3 pr-3 font-semibold text-[var(--ledger-ink)]">
                                {student.displayName}
                              </td>
                              <td className="py-3 px-3 text-xs font-mono text-[var(--ledger-muted)]">
                                @{student.username}
                              </td>
                              <td className="py-3 px-3 text-xs text-[var(--ledger-muted)]">
                                {student.level}
                              </td>
                              <td className="py-3 px-3 text-right font-mono tabular-nums text-[var(--ledger-ink)]">
                                {student.visitCount}
                              </td>
                              <td className="py-3 px-3 text-right font-mono tabular-nums text-[var(--ledger-ink)]">
                                {lb?.quizzesAttended ?? 0}
                              </td>
                              <td className="py-3 px-3 text-right font-mono tabular-nums text-[var(--ledger-ink)]">
                                {lb ? `${lb.averageScorePct}%` : '—'}
                              </td>
                              <td className="py-3 pl-3 text-right text-xs font-mono tabular-nums text-[var(--ledger-muted)]">
                                {formatRelativeTimestamp(student.lastSeenAtMs)}
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            )}
          </>
        )}

        {/* Subtle Owner Access Toggle / Passcode Claim */}
        {!isAdmin && (
          <div className="mt-8 pt-4 border-t border-[var(--ledger-rule)] flex flex-col items-start gap-3">
            <button
              type="button"
              onClick={() => {
                onClearAdminError();
                setShowOwnerAccessForm((prev) => !prev);
              }}
              className="ledger-focus inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--ledger-muted)] hover:text-[var(--ledger-ink)]"
            >
              <ShieldCheck className="w-3.5 h-3.5" aria-hidden="true" />
              <span>{adminStatus.claimed ? 'Owner Access' : 'Set Owner Passcode'}</span>
            </button>

            {showOwnerAccessForm && (
              <form
                onSubmit={(e) => void handleOwnerPasscodeSubmit(e)}
                className="w-full max-w-md rounded-lg border border-[var(--ledger-rule)] bg-[var(--ledger-surface)] p-4 space-y-3"
              >
                <div>
                  <p className="text-xs font-semibold text-[var(--ledger-ink)]">
                    {adminStatus.claimed
                      ? 'Enter Owner Passcode to view student directory'
                      : 'First-Run Setup: Create your Owner Passcode (minimum 8 characters)'}
                  </p>
                  {adminError && (
                    <p role="alert" className="mt-1.5 text-xs text-[var(--ledger-tag-pdf-ink)]">
                      {adminError}
                    </p>
                  )}
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <input
                    type="password"
                    required
                    minLength={adminStatus.claimed ? 1 : 8}
                    value={ownerPasscodeInput}
                    onChange={(e) => setOwnerPasscodeInput(e.target.value)}
                    placeholder={adminStatus.claimed ? 'Owner passcode' : 'Choose owner passcode (8+ chars)'}
                    aria-label="Owner passcode"
                    className="ledger-focus flex-1 min-w-[180px] min-h-[38px] px-3 py-1.5 rounded-md border border-[var(--ledger-rule)] bg-[var(--ledger-bg)] text-xs sm:text-sm text-[var(--ledger-ink)]"
                  />
                  <button
                    type="submit"
                    disabled={adminBusy}
                    className="ledger-focus min-h-[38px] px-3.5 py-1.5 rounded-md bg-[var(--ledger-ink)] text-[var(--ledger-bg)] text-xs font-semibold disabled:opacity-60"
                  >
                    {adminBusy
                      ? 'Checking...'
                      : adminStatus.claimed
                        ? 'Unlock'
                        : 'Save & Unlock'}
                  </button>
                </div>
              </form>
            )}
          </div>
        )}
      </div>
    </section>
  );
}
