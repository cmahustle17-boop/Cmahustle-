import React, { useState } from 'react';
import { ArrowRight, BookOpen } from 'lucide-react';
import type { StudyLevel } from '../data/syllabus';
import { PWAInstallButton } from './PWAInstallButton';
import { SocialLinks } from './SocialLinks';

interface HeroProps {
  totalQuizzes: number;
  totalPdfs: number;
  onSelectLevel: (level: StudyLevel) => void;
}

const HERO_IMAGE_PATH = '/src/assets/images/hero_cma_study_desk_1795889080525.jpg';

export function Hero({
  totalQuizzes,
  onSelectLevel,
}: HeroProps) {
  const [heroImgFailed, setHeroImgFailed] = useState(false);

  return (
    <section
      id="top"
      className="py-10 sm:py-14 lg:py-16 border-b border-[var(--studio-rule)]"
    >
      <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,1.05fr)_minmax(0,0.95fr)] lg:items-stretch gap-8 lg:gap-12">
        <div className="studio-enter flex flex-col justify-center">
          <p className="text-xs sm:text-sm font-semibold tracking-wide text-[var(--studio-accent)] mb-3">
            ICMAI Syllabus · Foundation &amp; Intermediate
          </p>

          <h1 className="font-heading text-4xl sm:text-5xl lg:text-[3.4rem] font-bold tracking-tight leading-[1.08] text-[var(--studio-ink)] [text-wrap:balance]">
            Master every CMA paper with structured exam practice.
          </h1>

          <p className="mt-4 text-base sm:text-lg text-[var(--studio-muted)] max-w-xl leading-relaxed">
            All 4 Foundation papers and 8 Intermediate papers — organized by sub-subject with
            complete notes, module MCQ banks, topic sets, MQPs, and PYQs.
          </p>

          <div className="mt-7 flex flex-col sm:flex-row sm:flex-wrap sm:items-center gap-3 sm:gap-4">
            <a
              href="#subjects"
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
                {totalQuizzes > 0 ? totalQuizzes : 177}
              </p>
              <p className="text-xs text-[var(--studio-muted)] mt-0.5">System Quizzes</p>
            </div>
            <div>
              <p className="font-heading text-xl sm:text-2xl font-bold font-mono tabular-nums text-[var(--studio-ink)]">
                9,400+
              </p>
              <p className="text-xs text-[var(--studio-muted)] mt-0.5">Practice MCQs</p>
            </div>
          </div>
        </div>

        {/* Visual Editorial Study Desk Showcase */}
        <aside
          aria-label="Syllabus visual showcase"
          className="studio-enter-delay-1 group relative rounded-2xl overflow-hidden border border-[var(--studio-rule)] bg-[var(--studio-surface)] shadow-md min-h-[340px] lg:min-h-[430px] flex flex-col justify-end"
        >
          {!heroImgFailed ? (
            <img
              src={HERO_IMAGE_PATH}
              alt="CMA study desk with accounting, corporate finance, and law reference books beside an open notebook"
              referrerPolicy="no-referrer"
              onError={() => setHeroImgFailed(true)}
              className="studio-image-zoom absolute inset-0 w-full h-full object-cover"
            />
          ) : (
            <div
              aria-hidden="true"
              className="absolute inset-0 bg-gradient-to-br from-slate-900 via-blue-950 to-slate-900 flex items-center justify-center"
            >
              <BookOpen className="w-16 h-16 text-white/25" />
            </div>
          )}

          <div
            aria-hidden="true"
            className="absolute inset-0 bg-gradient-to-t from-slate-950/95 via-slate-950/60 to-slate-950/15"
          />

          <div className="relative z-10 p-5 sm:p-6 text-white">
            <div className="flex flex-wrap items-center justify-between gap-2 pb-3 mb-3 border-b border-white/20">
              <h2 className="font-heading text-base font-bold tracking-tight whitespace-nowrap">
                Quick Syllabus Jump
              </h2>
              <span className="text-xs font-mono tabular-nums text-slate-200 whitespace-nowrap">
                {totalQuizzes > 0 ? `${totalQuizzes} Quizzes · ` : ''}9,400+ MCQs
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <a
                href="#subjects"
                onClick={() => onSelectLevel('Foundation')}
                className="studio-focus flex items-center justify-between gap-3 px-3.5 py-2.5 rounded-xl bg-white/10 hover:bg-white/20 backdrop-blur-sm border border-white/15 transition-colors"
              >
                <div className="min-w-0">
                  <p className="text-sm font-semibold text-white truncate">CMA Foundation</p>
                  <p className="text-xs text-slate-200 tabular-nums">04 Papers · 77 Quizzes</p>
                </div>
                <ArrowRight className="w-4 h-4 text-amber-300 shrink-0" aria-hidden="true" />
              </a>

              <a
                href="#subjects"
                onClick={() => onSelectLevel('Intermediate')}
                className="studio-focus flex items-center justify-between gap-3 px-3.5 py-2.5 rounded-xl bg-white/10 hover:bg-white/20 backdrop-blur-sm border border-white/15 transition-colors"
              >
                <div className="min-w-0">
                  <p className="text-sm font-semibold text-white truncate">CMA Intermediate</p>
                  <p className="text-xs text-slate-200 tabular-nums">08 Papers · 100 Quizzes</p>
                </div>
                <ArrowRight className="w-4 h-4 text-amber-300 shrink-0" aria-hidden="true" />
              </a>

              <a
                href="#notes"
                className="studio-focus flex items-center justify-between gap-3 px-3.5 py-2.5 rounded-xl bg-white/10 hover:bg-white/20 backdrop-blur-sm border border-white/15 transition-colors"
              >
                <div className="min-w-0">
                  <p className="text-sm font-semibold text-white truncate">Study Notes</p>
                  <p className="text-xs text-slate-200">Foundation &amp; Inter</p>
                </div>
                <ArrowRight className="w-4 h-4 text-amber-300 shrink-0" aria-hidden="true" />
              </a>

              <a
                href="#reviews"
                className="studio-focus flex items-center justify-between gap-3 px-3.5 py-2.5 rounded-xl bg-white/10 hover:bg-white/20 backdrop-blur-sm border border-white/15 transition-colors"
              >
                <div className="min-w-0">
                  <p className="text-sm font-semibold text-white truncate">Student Reviews</p>
                  <p className="text-xs text-slate-200">Share Feedback</p>
                </div>
                <ArrowRight className="w-4 h-4 text-amber-300 shrink-0" aria-hidden="true" />
              </a>
            </div>
          </div>
        </aside>
      </div>
    </section>
  );
}
