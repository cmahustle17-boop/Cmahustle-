import React from 'react';
import { SocialLinks } from './SocialLinks';

export function Hero() {
  return (
    <section
      id="top"
      className="ledger-hero-ruled border-b border-[var(--ledger-rule)] py-12 sm:py-16 lg:py-20"
    >
      <div className="max-w-3xl">
        <p className="text-xs sm:text-sm font-semibold tracking-wide text-[var(--ledger-muted)] mb-3">
          ICMAI Foundation &amp; Intermediate
        </p>

        <h1 className="font-heading text-3xl sm:text-5xl font-bold tracking-tight leading-[1.12] text-[var(--ledger-ink)] [text-wrap:balance]">
          CMA practice, all in one place.
        </h1>

        <p className="mt-4 text-base sm:text-lg text-[var(--ledger-muted)] max-w-xl leading-relaxed">
          Open study notes, PDFs, and practice quizzes right here — no login, no clutter.
        </p>

        <div className="mt-8 flex flex-col sm:flex-row sm:flex-wrap sm:items-center gap-3 sm:gap-4">
          <a
            href="#material"
            className="ledger-focus inline-flex items-center justify-center w-full sm:w-auto min-h-[48px] px-6 py-3 rounded-lg font-semibold text-sm sm:text-base transition-colors whitespace-nowrap shrink-0 bg-[var(--ledger-marigold)] hover:bg-[var(--ledger-marigold-hover)] text-[#12263A]"
          >
            Browse material
          </a>

          <SocialLinks variant="hero" />
        </div>
      </div>
    </section>
  );
}
