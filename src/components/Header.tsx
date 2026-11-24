import React, { useState } from 'react';
import type { StudyLevel } from '../data/syllabus';
import { SocialLinks } from './SocialLinks';

interface HeaderProps {
  onSelectLevel: (level: StudyLevel) => void;
}

export function Header({ onSelectLevel }: HeaderProps) {
  const [logoLoaded, setLogoLoaded] = useState(false);
  const [logoMissing, setLogoMissing] = useState(false);

  return (
    <header className="sticky top-0 z-30 border-b border-[var(--ledger-rule)] bg-[var(--ledger-header-bg)] backdrop-blur-sm">
      <div className="max-w-6xl mx-auto px-3 sm:px-6 h-14 sm:h-16 flex items-center justify-between gap-2 sm:gap-8">
        <a
          href="#top"
          className="ledger-focus inline-flex items-center gap-2 sm:gap-2.5 text-[var(--ledger-ink)] whitespace-nowrap shrink-0"
        >
          {!logoMissing && (
            <img
              src="logo.png"
              alt="CMA Hustle logo"
              onLoad={() => setLogoLoaded(true)}
              onError={() => setLogoMissing(true)}
              className={`h-8 w-8 sm:h-10 sm:w-10 rounded-md bg-black object-contain shrink-0 border border-[var(--ledger-rule)] ${logoLoaded ? 'block' : 'hidden'}`}
            />
          )}
          <span className="font-heading text-[15px] sm:text-xl font-bold tracking-tight whitespace-nowrap shrink-0">
            CMA Hustle
          </span>
        </a>

        <nav
          aria-label="Primary"
          className="flex items-center gap-3 sm:gap-6 text-xs sm:text-sm font-medium"
        >
          <a
            href="#subjects"
            onClick={() => onSelectLevel('Foundation')}
            className="ledger-focus hidden md:inline-block text-[var(--ledger-ink)] hover:underline underline-offset-4 whitespace-nowrap shrink-0 py-1"
          >
            Foundation
          </a>
          <a
            href="#subjects"
            onClick={() => onSelectLevel('Intermediate')}
            className="ledger-focus hidden md:inline-block text-[var(--ledger-ink)] hover:underline underline-offset-4 whitespace-nowrap shrink-0 py-1"
          >
            Intermediate
          </a>
          <a
            href="#subjects"
            className="ledger-focus md:hidden text-[var(--ledger-ink)] hover:underline underline-offset-4 whitespace-nowrap shrink-0 py-1"
          >
            Subjects
          </a>
          <a
            href="#notes"
            className="ledger-focus text-[var(--ledger-ink)] hover:underline underline-offset-4 whitespace-nowrap shrink-0 py-1"
          >
            Notes
          </a>
          <a
            href="#workspace"
            className="ledger-focus hidden sm:inline-block text-[var(--ledger-ink)] hover:underline underline-offset-4 whitespace-nowrap shrink-0 py-1"
          >
            Workspace
          </a>
          <a
            href="#connect"
            className="ledger-focus text-[var(--ledger-ink)] hover:underline underline-offset-4 whitespace-nowrap shrink-0 py-1"
          >
            Connect
          </a>
        </nav>

        <SocialLinks variant="compact" />
      </div>
    </header>
  );
}
