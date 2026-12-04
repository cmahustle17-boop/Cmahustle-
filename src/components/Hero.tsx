import React from 'react';
import { ArrowRight } from 'lucide-react';
import type { StudyLevel } from '../data/syllabus';
import type { ThemeMode, ThemePaletteId } from '../utils/themes';
import { buildHashRoute, type AppPageId } from '../utils/routes';
import { HeroMotionReel } from './HeroMotionReel';
import { PWAInstallButton } from './PWAInstallButton';
import { SocialLinks } from './SocialLinks';

interface HeroProps {
  totalQuizzes: number;
  totalPdfs: number;
  theme: ThemeMode;
  palette: ThemePaletteId;
  onSelectLevel: (level: StudyLevel) => void;
  onNavigate: (page: AppPageId, level?: StudyLevel) => void;
}

export function Hero({
  totalQuizzes,
  theme,
  palette,
  onSelectLevel,
  onNavigate,
}: HeroProps) {
  return (
    <section
      id="top"
      className="py-6 sm:py-10 lg:py-12 border-b border-[var(--studio-rule)]"
    >
      <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,1.02fr)_minmax(0,0.98fr)] lg:items-stretch gap-8 lg:gap-10">
        <div className="studio-enter flex flex-col justify-center">
          <p className="text-xs sm:text-sm font-semibold tracking-wide text-[var(--studio-accent)] mb-3">
            ICMAI Syllabus · Foundation &amp; Intermediate
          </p>

          <h1 className="font-heading text-4xl sm:text-5xl lg:text-[3.35rem] font-bold tracking-tight leading-[1.08] text-[var(--studio-ink)] [text-wrap:balance]">
            Master every CMA paper with structured exam practice.
          </h1>

          <p className="mt-4 text-base sm:text-lg text-[var(--studio-muted)] max-w-xl leading-relaxed">
            All 4 Foundation papers and 8 Intermediate papers — organized into clean dedicated pages
            for subjects, quizzes, study notes, revision cards, planner, and AI Tutor.
          </p>

          <div className="mt-7 flex flex-col sm:flex-row sm:flex-wrap sm:items-center gap-3 sm:gap-4">
            <a
              href={buildHashRoute({ page: 'subjects' })}
              onClick={(e) => {
                e.preventDefault();
                onNavigate('subjects');
              }}
              className="studio-focus inline-flex items-center justify-center gap-2 w-full sm:w-auto min-h-[48px] px-6 py-3 rounded-xl font-semibold text-sm sm:text-base transition-all duration-150 hover:-translate-y-0.5 whitespace-nowrap shrink-0 bg-[var(--studio-cta)] hover:bg-[var(--studio-cta-hover)] text-[var(--studio-cta-ink)] shadow-sm"
            >
              <span>Browse All Papers</span>
              <ArrowRight className="w-4 h-4 shrink-0" aria-hidden="true" />
            </a>

            <PWAInstallButton variant="hero" />

            <SocialLinks variant="hero" />
          </div>

          <div className="mt-8 pt-6 border-t border-[var(--studio-rule)] grid grid-cols-3 gap-4 max-w-lg">
            <div>
              <p className="font-heading text-xl sm:text-2xl font-bold font-mono tabular-nums text-[var(--studio-ink)]">
                12
              </p>
              <p className="text-xs text-[var(--studio-muted)] mt-0.5">ICMAI Papers</p>
            </div>
            <div>
              <p className="font-heading text-xl sm:text-2xl font-bold font-mono tabular-nums text-[var(--studio-ink)]">
                {totalQuizzes > 0 ? totalQuizzes : 191}
              </p>
              <p className="text-xs text-[var(--studio-muted)] mt-0.5">System Quizzes</p>
            </div>
            <div>
              <p className="font-heading text-xl sm:text-2xl font-bold font-mono tabular-nums text-[var(--studio-ink)]">
                11,250+
              </p>
              <p className="text-xs text-[var(--studio-muted)] mt-0.5">Practice MCQs</p>
            </div>
          </div>
        </div>

        {/* Dedicated Animated Studio Video Showcase */}
        <HeroMotionReel
          palette={palette}
          theme={theme}
          totalQuizzes={totalQuizzes}
        />
      </div>

      {/* Full-Width 4-Column Quick Syllabus Jump Strip below Hero Split */}
      <div
        aria-label="Quick syllabus jump"
        className="mt-7 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3"
      >
        <button
          type="button"
          onClick={() => {
            onSelectLevel('Foundation');
            onNavigate('subjects', 'Foundation');
          }}
          className="studio-focus studio-card-hover text-left flex items-center justify-between gap-3 px-4 py-3.5 rounded-2xl border border-[var(--studio-rule)] bg-[var(--studio-surface)] hover:border-[var(--studio-accent)]/60 transition-colors"
        >
          <div className="min-w-0">
            <p className="text-sm font-semibold text-[var(--studio-ink)] truncate">CMA Foundation</p>
            <p className="text-xs text-[var(--studio-muted)] tabular-nums mt-0.5">
              04 Papers · 77 Quizzes
            </p>
          </div>
          <ArrowRight className="w-4 h-4 text-[var(--studio-accent)] shrink-0" aria-hidden="true" />
        </button>

        <button
          type="button"
          onClick={() => {
            onSelectLevel('Intermediate');
            onNavigate('subjects', 'Intermediate');
          }}
          className="studio-focus studio-card-hover text-left flex items-center justify-between gap-3 px-4 py-3.5 rounded-2xl border border-[var(--studio-rule)] bg-[var(--studio-surface)] hover:border-[var(--studio-accent)]/60 transition-colors"
        >
          <div className="min-w-0">
            <p className="text-sm font-semibold text-[var(--studio-ink)] truncate">
              CMA Intermediate
            </p>
            <p className="text-xs text-[var(--studio-muted)] tabular-nums mt-0.5">
              08 Papers · 114 Quizzes
            </p>
          </div>
          <ArrowRight className="w-4 h-4 text-[var(--studio-accent)] shrink-0" aria-hidden="true" />
        </button>

        <button
          type="button"
          onClick={() => onNavigate('notes')}
          className="studio-focus studio-card-hover text-left flex items-center justify-between gap-3 px-4 py-3.5 rounded-2xl border border-[var(--studio-rule)] bg-[var(--studio-surface)] hover:border-[var(--studio-accent)]/60 transition-colors"
        >
          <div className="min-w-0">
            <p className="text-sm font-semibold text-[var(--studio-ink)] truncate">Study Notes</p>
            <p className="text-xs text-[var(--studio-muted)] mt-0.5">Foundation &amp; Inter PDFs</p>
          </div>
          <ArrowRight className="w-4 h-4 text-[var(--studio-accent)] shrink-0" aria-hidden="true" />
        </button>

        <button
          type="button"
          onClick={() => onNavigate('reviews')}
          className="studio-focus studio-card-hover text-left flex items-center justify-between gap-3 px-4 py-3.5 rounded-2xl border border-[var(--studio-rule)] bg-[var(--studio-surface)] hover:border-[var(--studio-accent)]/60 transition-colors"
        >
          <div className="min-w-0">
            <p className="text-sm font-semibold text-[var(--studio-ink)] truncate">
              Leaderboard &amp; Reviews
            </p>
            <p className="text-xs text-[var(--studio-muted)] mt-0.5">Live Scores &amp; Feedback</p>
          </div>
          <ArrowRight className="w-4 h-4 text-[var(--studio-accent)] shrink-0" aria-hidden="true" />
        </button>
      </div>
    </section>
  );
}
