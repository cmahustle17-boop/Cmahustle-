import React from 'react';
import type { User } from 'firebase/auth';
import {
  ArrowRight,
  Bell,
  BookMarked,
  BookOpen,
  CalendarClock,
  ClipboardCheck,
  Layers,
  LogIn,
  MessageCircleQuestion,
  Sparkles,
  Timer,
  Trophy,
} from 'lucide-react';
import type { UserProfileRecord } from '../services/firestoreService';
import type { AppPageId } from '../utils/routes';

interface HomeHubSectionProps {
  totalQuizzes: number;
  totalPdfs: number;
  user: User | null;
  profile: UserProfileRecord | null;
  signingIn: boolean;
  onNavigate: (page: AppPageId) => void;
  onSignInWithGoogle: () => void;
}

export function HomeHubSection({
  totalQuizzes,
  totalPdfs,
  user,
  profile,
  signingIn,
  onNavigate,
  onSignInWithGoogle,
}: HomeHubSectionProps) {
  const modules: Array<{
    page: AppPageId;
    meta: string;
    title: string;
    description: string;
    action: string;
    Icon: React.ComponentType<{ className?: string; 'aria-hidden'?: boolean }>;
  }> = [
    {
      page: 'subjects',
      meta: '12 ICMAI Papers',
      title: 'Course Subjects',
      description: 'Pick Foundation (Papers 1–4) or Intermediate (Papers 5–12) and jump straight into practice.',
      action: 'Open Subjects',
      Icon: BookOpen,
    },
    {
      page: 'quizzes',
      meta: `${totalQuizzes > 0 ? totalQuizzes : 191} MCQ Quizzes`,
      title: 'Practice Quizzes',
      description: 'Module questions, topic-wise tests, MQPs, and PYQs with instant answer review.',
      action: 'Open Quizzes',
      Icon: ClipboardCheck,
    },
    {
      page: 'notes',
      meta: `${totalPdfs > 0 ? `${totalPdfs} PDFs & ` : ''}Notes`,
      title: 'Study Notes & PDFs',
      description: 'Subject-wise handwritten notes, statutory summaries, and Foundation/Inter revision packs.',
      action: 'Open Notes',
      Icon: BookMarked,
    },
    {
      page: 'cards',
      meta: 'Offline Cheat Sheets',
      title: 'Formula & Revision Cards',
      description: 'High-yield Costing formulas, Direct/Indirect Tax limits, and Law sections.',
      action: 'Open Cards',
      Icon: Layers,
    },
    {
      page: 'planner',
      meta: 'Pomodoro & Heatmap',
      title: 'Exam Planner & Mastery',
      description: 'ICMAI countdown, Pomodoro focus timer, daily quiz target, and paper mastery heatmap.',
      action: 'Open Planner',
      Icon: CalendarClock,
    },
    {
      page: 'ai-tutor',
      meta: 'Chatbot & Quiz Builder',
      title: 'AI Tutor & Case Generator',
      description: 'Ask syllabus doubts or generate custom 5/10-MCQ & Case-Study tests on any CMA chapter.',
      action: 'Open AI Studio',
      Icon: Sparkles,
    },
  ];

  return (
    <section
      aria-labelledby="home-modules-heading"
      className="py-10 sm:py-12 border-b border-[var(--studio-rule)]"
    >
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-7">
        <div>
          <h2
            id="home-modules-heading"
            className="font-heading text-2xl sm:text-3xl font-bold tracking-tight text-[var(--studio-ink)]"
          >
            Open Any Study Section
          </h2>
          <p className="mt-1 text-sm sm:text-base text-[var(--studio-muted)]">
            Every tool opens on its own clean page — no long scrolling needed.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 self-start md:self-auto shrink-0">
          <button
            type="button"
            onClick={() => onNavigate('mock-test')}
            className="studio-focus inline-flex items-center gap-2 min-h-[40px] px-4 py-2 rounded-xl bg-[var(--studio-cta)] hover:bg-[var(--studio-cta-hover)] text-xs sm:text-sm font-semibold text-[var(--studio-cta-ink)] transition-colors whitespace-nowrap shrink-0"
          >
            <Timer className="w-4 h-4" aria-hidden="true" />
            <span>Mock Test Simulator</span>
          </button>

          <button
            type="button"
            onClick={() => onNavigate('reviews')}
            className="studio-focus inline-flex items-center gap-2 min-h-[40px] px-4 py-2 rounded-xl border border-[var(--studio-rule)] bg-[var(--studio-surface)] hover:bg-[var(--studio-surface-hover)] text-xs sm:text-sm font-semibold text-[var(--studio-ink)] transition-colors whitespace-nowrap shrink-0"
          >
            <Trophy className="w-4 h-4 text-[var(--studio-accent)]" aria-hidden="true" />
            <span>Leaderboard &amp; Reviews</span>
          </button>

          <button
            type="button"
            onClick={() => onNavigate('discussions')}
            className="studio-focus inline-flex items-center gap-2 min-h-[40px] px-4 py-2 rounded-xl border border-[var(--studio-rule)] bg-[var(--studio-surface)] hover:bg-[var(--studio-surface-hover)] text-xs sm:text-sm font-semibold text-[var(--studio-ink)] transition-colors whitespace-nowrap shrink-0"
          >
            <MessageCircleQuestion className="w-4 h-4 text-[var(--studio-accent)]" aria-hidden="true" />
            <span>Doubt Discussion</span>
          </button>

          <button
            type="button"
            onClick={() => onNavigate('growth')}
            className="studio-focus inline-flex items-center gap-2 min-h-[40px] px-4 py-2 rounded-xl border border-[var(--studio-rule)] bg-[var(--studio-surface)] hover:bg-[var(--studio-surface-hover)] text-xs sm:text-sm font-semibold text-[var(--studio-ink)] transition-colors whitespace-nowrap shrink-0"
          >
            <Bell className="w-4 h-4 text-[var(--studio-accent)]" aria-hidden="true" />
            <span>Alerts &amp; Rank Cards</span>
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {modules.map(({ page, meta, title, description, action, Icon }) => (
          <button
            key={page}
            type="button"
            onClick={() => onNavigate(page)}
            className="studio-focus studio-card-hover group text-left rounded-2xl border border-[var(--studio-rule)] bg-[var(--studio-surface)] hover:border-[var(--studio-accent)]/60 p-5 sm:p-6 flex flex-col justify-between gap-4"
          >
            <div>
              <div className="flex items-center justify-between gap-3">
                <span className="text-xs font-mono font-semibold text-[var(--studio-accent)]">
                  {meta}
                </span>
                <Icon className="w-4 h-4 text-[var(--studio-muted)] group-hover:text-[var(--studio-accent)] transition-colors shrink-0" aria-hidden={true} />
              </div>
              <h3 className="mt-2 font-heading text-lg font-bold text-[var(--studio-ink)]">
                {title}
              </h3>
              <p className="mt-1.5 text-sm text-[var(--studio-muted)] leading-relaxed">
                {description}
              </p>
            </div>

            <div className="pt-3 border-t border-[var(--studio-rule)] flex items-center justify-between text-xs sm:text-sm font-semibold text-[var(--studio-ink)]">
              <span>{action}</span>
              <ArrowRight
                className="w-4 h-4 shrink-0 group-hover:translate-x-0.5 transition-transform"
                aria-hidden="true"
              />
            </div>
          </button>
        ))}
      </div>

      {/* Student Progress & Leaderboard Bar */}
      <div className="mt-6 rounded-2xl border border-[var(--studio-rule)] bg-[var(--studio-surface)] p-5 sm:p-6 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="min-w-0">
          <p className="text-xs font-mono font-semibold text-[var(--studio-accent)]">
            Student Progress &amp; Leaderboard
          </p>
          <h3 className="mt-1 font-heading text-lg font-bold text-[var(--studio-ink)]">
            {user
              ? `Signed in as ${profile?.displayName || user.displayName || 'CMA Student'}`
              : 'Track your quiz scores and study progress'}
          </h3>
          <p className="mt-1 text-sm text-[var(--studio-muted)]">
            {user
              ? `Your visits (${profile?.visitCount ?? 1}) and submitted quiz scores are saved to your account.`
              : 'Sign in with Google to save your quiz attempts and keep track of your scores.'}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          {!user && (
            <button
              type="button"
              disabled={signingIn}
              onClick={onSignInWithGoogle}
              className="studio-focus inline-flex items-center justify-center gap-2 min-h-[44px] px-4 py-2 rounded-xl bg-[var(--studio-cta)] hover:bg-[var(--studio-cta-hover)] text-[var(--studio-cta-ink)] text-sm font-semibold transition-colors whitespace-nowrap disabled:opacity-60"
            >
              <LogIn className="w-4 h-4" aria-hidden="true" />
              <span>{signingIn ? 'Signing in...' : 'Sign in with Google'}</span>
            </button>
          )}
          <button
            type="button"
            onClick={() => onNavigate('reviews')}
            className="studio-focus inline-flex items-center justify-center gap-2 min-h-[44px] px-4 py-2 rounded-xl border border-[var(--studio-rule)] bg-[var(--studio-bg)] hover:bg-[var(--studio-surface-hover)] text-sm font-semibold text-[var(--studio-ink)] transition-colors whitespace-nowrap"
          >
            <span>Open Leaderboard &amp; Reviews</span>
            <ArrowRight className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>
      </div>
    </section>
  );
}
