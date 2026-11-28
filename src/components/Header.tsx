import React, { useState } from 'react';
import type { StudyLevel } from '../data/syllabus';

interface HeaderProps {
  onSelectLevel: (level: StudyLevel) => void;
}

export function Header({ onSelectLevel }: HeaderProps) {
  const [logoLoaded, setLogoLoaded] = useState(false);
  const [logoMissing, setLogoMissing] = useState(false);

  return (
    <header className="sticky top-0 z-30 border-b border-[var(--studio-rule)] bg-[var(--studio-header-bg)] backdrop-blur-md">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-14 sm:h-16 flex items-center justify-between gap-4 sm:gap-8">
        <a
          href="#top"
          className="studio-focus inline-flex items-center gap-2.5 text-[var(--studio-ink)] whitespace-nowrap shrink-0"
        >
          {!logoMissing && (
            <img
              src="logo.png"
              alt="CMA Hustle logo"
              onLoad={() => setLogoLoaded(true)}
              onError={() => setLogoMissing(true)}
              className={`h-8 w-8 sm:h-9 sm:w-9 rounded-lg bg-black object-contain shrink-0 border border-[var(--studio-rule)] ${logoLoaded ? 'block' : 'hidden'}`}
            />
          )}
          <span className="font-heading text-base sm:text-xl font-bold tracking-tight whitespace-nowrap shrink-0">
            CMA Hustle
          </span>
        </a>

        <nav
          aria-label="Primary"
          className="flex items-center gap-3 sm:gap-7 text-xs sm:text-sm font-medium min-w-0"
        >
          <a
            href="#subjects"
            onClick={() => onSelectLevel('Foundation')}
            className="studio-focus hidden md:inline-block text-[var(--studio-muted)] hover:text-[var(--studio-ink)] hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0 py-1"
          >
            Foundation
          </a>
          <a
            href="#subjects"
            onClick={() => onSelectLevel('Intermediate')}
            className="studio-focus hidden md:inline-block text-[var(--studio-muted)] hover:text-[var(--studio-ink)] hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0 py-1"
          >
            Intermediate
          </a>
          <a
            href="#subjects"
            className="studio-focus md:hidden text-[var(--studio-muted)] hover:text-[var(--studio-ink)] hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0 py-1"
          >
            Subjects
          </a>
          <a
            href="#notes"
            className="studio-focus text-[var(--studio-muted)] hover:text-[var(--studio-ink)] hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0 py-1"
          >
            Notes
          </a>
          <a
            href="#workspace"
            className="studio-focus hidden sm:inline-block text-[var(--studio-muted)] hover:text-[var(--studio-ink)] hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0 py-1"
          >
            Workspace
          </a>
          <a
            href="#reviews"
            className="studio-focus text-[var(--studio-muted)] hover:text-[var(--studio-ink)] hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0 py-1"
          >
            Reviews
          </a>
        </nav>

        <div className="hidden sm:flex items-center shrink-0">
          <a
            href="#workspace"
            className="studio-focus inline-flex items-center justify-center min-h-[38px] px-4 py-2 rounded-lg bg-[var(--studio-cta)] hover:bg-[var(--studio-cta-hover)] text-[var(--studio-cta-ink)] text-xs sm:text-sm font-semibold transition-all duration-150 hover:-translate-y-0.5 whitespace-nowrap shrink-0"
          >
            Practice Now
          </a>
        </div>
      </div>
    </header>
  );
}
