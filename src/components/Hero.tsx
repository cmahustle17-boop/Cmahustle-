import React from 'react';
import { ArrowRight } from 'lucide-react';
import type { StudyLevel } from '../data/syllabus';
import { SocialLinks } from './SocialLinks';

interface HeroProps {
  totalQuizzes: number;
  totalPdfs: number;
  onSelectLevel: (level: StudyLevel) => void;
  onQuickOpenPaperOne: () => void;
}

export function Hero({
  totalQuizzes,
  totalPdfs,
  onSelectLevel,
  onQuickOpenPaperOne,
}: HeroProps) {
  return (
    <section
      id="top"
      className="ledger-hero-ruled border-b border-[var(--ledger-rule)] py-10 sm:py-14 lg:py-16"
    >
      <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,1.2fr)_minmax(0,0.85fr)] lg:items-center gap-8 lg:gap-12">
        <div>
          <p className="text-xs sm:text-sm font-semibold tracking-wide text-[var(--ledger-muted)] mb-3">
            ICMAI Syllabus · Foundation &amp; Intermediate
          </p>

          <h1 className="font-heading text-3xl sm:text-5xl font-bold tracking-tight leading-[1.1] text-[var(--ledger-ink)] [text-wrap:balance]">
            CMA practice, organized paper by paper.
          </h1>

          <p className="mt-4 text-base sm:text-lg text-[var(--ledger-muted)] max-w-xl leading-relaxed">
            All 4 Foundation papers and 8 Intermediate papers — structured with two sub-subjects per
            paper, complete study notes, module banks, topic-wise MCQs, and PYQs.
          </p>

          <div className="mt-7 flex flex-col sm:flex-row sm:flex-wrap sm:items-center gap-3 sm:gap-4">
            <a
              href="#subjects"
              className="ledger-focus inline-flex items-center justify-center w-full sm:w-auto min-h-[48px] px-6 py-3 rounded-lg font-semibold text-sm sm:text-base transition-colors whitespace-nowrap shrink-0 bg-[var(--ledger-marigold)] hover:bg-[var(--ledger-marigold-hover)] text-[#12263A]"
            >
              Browse All Papers
            </a>

            <SocialLinks variant="hero" />
          </div>
        </div>

        {/* Printed Ledger Index Card */}
        <aside
          aria-label="Syllabus overview"
          className="rounded-lg border border-[var(--ledger-rule)] bg-[var(--ledger-surface)] p-5 sm:p-6 shadow-sm"
        >
          <div className="flex items-center justify-between gap-3 pb-3 border-b border-[var(--ledger-rule)]">
            <h2 className="font-heading text-base font-bold text-[var(--ledger-ink)] whitespace-nowrap">
              Study Register Index
            </h2>
            <span className="text-xs font-mono tabular-nums text-[var(--ledger-muted)] whitespace-nowrap">
              {totalQuizzes} Quizzes · {totalPdfs > 0 ? `${totalPdfs} PDFs` : 'Notes'}
            </span>
          </div>

          <ul className="divide-y divide-[var(--ledger-rule)]">
            <li>
              <a
                href="#subjects"
                onClick={() => onSelectLevel('Foundation')}
                className="ledger-focus group flex items-center justify-between gap-4 py-3.5 text-left hover:opacity-85 transition-opacity"
              >
                <div>
                  <p className="text-sm font-semibold text-[var(--ledger-ink)]">
                    CMA Foundation
                  </p>
                  <p className="text-xs text-[var(--ledger-muted)] mt-0.5 tabular-nums">
                    04 Papers · 08 Sub-Subjects
                  </p>
                </div>
                <ArrowRight
                  className="w-4 h-4 text-[var(--ledger-muted)] group-hover:translate-x-0.5 transition-transform shrink-0"
                  aria-hidden="true"
                />
              </a>
            </li>

            <li>
              <a
                href="#subjects"
                onClick={() => onSelectLevel('Intermediate')}
                className="ledger-focus group flex items-center justify-between gap-4 py-3.5 text-left hover:opacity-85 transition-opacity"
              >
                <div>
                  <p className="text-sm font-semibold text-[var(--ledger-ink)]">
                    CMA Intermediate
                  </p>
                  <p className="text-xs text-[var(--ledger-muted)] mt-0.5 tabular-nums">
                    08 Papers (Group I &amp; II) · 16 Sub-Subjects
                  </p>
                </div>
                <ArrowRight
                  className="w-4 h-4 text-[var(--ledger-muted)] group-hover:translate-x-0.5 transition-transform shrink-0"
                  aria-hidden="true"
                />
              </a>
            </li>

            <li>
              <a
                href="#notes"
                className="ledger-focus group flex items-center justify-between gap-4 py-3.5 text-left hover:opacity-85 transition-opacity"
              >
                <div>
                  <p className="text-sm font-semibold text-[var(--ledger-ink)]">
                    Foundation Notes &amp; Inter Notes
                  </p>
                  <p className="text-xs text-[var(--ledger-muted)] mt-0.5">
                    Complete Chapter Notes · Revision Material
                  </p>
                </div>
                <ArrowRight
                  className="w-4 h-4 text-[var(--ledger-muted)] group-hover:translate-x-0.5 transition-transform shrink-0"
                  aria-hidden="true"
                />
              </a>
            </li>

            <li>
              <button
                type="button"
                onClick={onQuickOpenPaperOne}
                className="ledger-focus group w-full flex items-center justify-between gap-4 pt-3.5 pb-1 text-left hover:opacity-85 transition-opacity"
              >
                <div>
                  <p className="text-sm font-semibold text-[var(--ledger-ink)]">
                    Paper 1: Business Laws &amp; Communication
                  </p>
                  <p className="text-xs text-[var(--ledger-muted)] mt-0.5">
                    Module Questions · Topic-Wise MCQs · PYQs
                  </p>
                </div>
                <ArrowRight
                  className="w-4 h-4 text-[var(--ledger-muted)] group-hover:translate-x-0.5 transition-transform shrink-0"
                  aria-hidden="true"
                />
              </button>
            </li>
          </ul>
        </aside>
      </div>
    </section>
  );
}
