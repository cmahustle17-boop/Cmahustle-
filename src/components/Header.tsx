import React, { useState } from 'react';
import { ExternalLink, X } from 'lucide-react';
import type { User } from 'firebase/auth';
import type { StudyLevel } from '../data/syllabus';
import { sanitizeDisplayName } from '../utils/community';

interface HeaderProps {
  user: User | null;
  authBusy: boolean;
  authError: string | null;
  authSuggestNewTab: boolean;
  onDismissAuthError: () => void;
  onSelectLevel: (level: StudyLevel) => void;
  onSignIn: () => void;
}

export function Header({
  user,
  authBusy,
  authError,
  authSuggestNewTab,
  onDismissAuthError,
  onSelectLevel,
  onSignIn,
}: HeaderProps) {
  const [logoLoaded, setLogoLoaded] = useState(false);
  const [logoMissing, setLogoMissing] = useState(false);

  const shortName = user
    ? sanitizeDisplayName(user.displayName, user.email).split(' ')[0]
    : '';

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
          className="flex items-center gap-2.5 sm:gap-6 text-xs sm:text-sm font-medium"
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
            href="#community"
            className="ledger-focus text-[var(--ledger-ink)] hover:underline underline-offset-4 whitespace-nowrap shrink-0 py-1"
          >
            Leaderboard
          </a>
        </nav>

        <div className="shrink-0">
          {user ? (
            <a
              href="#community"
              className="ledger-focus inline-flex items-center justify-center min-h-[36px] max-w-[110px] sm:max-w-[140px] px-2.5 sm:px-3.5 py-1.5 rounded-md border border-[var(--ledger-ink)] bg-[var(--ledger-surface)] hover:bg-[var(--ledger-surface-hover)] text-xs sm:text-sm font-semibold text-[var(--ledger-ink)] truncate whitespace-nowrap shrink-0 transition-colors"
            >
              {shortName}
            </a>
          ) : (
            <button
              type="button"
              onClick={onSignIn}
              disabled={authBusy}
              className="ledger-focus inline-flex items-center justify-center min-h-[36px] px-2.5 sm:px-3.5 py-1.5 rounded-md bg-[var(--ledger-marigold)] hover:bg-[var(--ledger-marigold-hover)] text-[#12263A] text-xs sm:text-sm font-semibold whitespace-nowrap shrink-0 transition-colors disabled:opacity-60"
            >
              {authBusy ? (
                'Signing in...'
              ) : (
                <>
                  <span className="sm:hidden">Sign In</span>
                  <span className="hidden sm:inline">Student Sign In</span>
                </>
              )}
            </button>
          )}
        </div>
      </div>

      {authError && !user && (
        <div
          role="alert"
          className="border-t border-[var(--ledger-margin-red)] bg-[var(--ledger-surface)] px-3 sm:px-6 py-2.5"
        >
          <div className="max-w-6xl mx-auto flex flex-wrap items-center justify-between gap-2 text-xs sm:text-sm text-[var(--ledger-ink)]">
            <p className="min-w-0 flex-1">{authError}</p>
            <div className="flex items-center gap-2 shrink-0">
              {authSuggestNewTab && typeof window !== 'undefined' && (
                <a
                  href={window.location.href}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="ledger-focus inline-flex items-center gap-1 min-h-[32px] px-2.5 py-1 rounded bg-[var(--ledger-marigold)] hover:bg-[var(--ledger-marigold-hover)] text-[#12263A] text-xs font-semibold whitespace-nowrap"
                >
                  <span>Open in New Tab</span>
                  <ExternalLink className="w-3 h-3" aria-hidden="true" />
                </a>
              )}
              <button
                type="button"
                onClick={onDismissAuthError}
                aria-label="Dismiss sign-in notice"
                className="ledger-focus inline-flex items-center justify-center w-8 h-8 rounded border border-[var(--ledger-rule)] hover:bg-[var(--ledger-surface-hover)] text-[var(--ledger-ink)]"
              >
                <X className="w-3.5 h-3.5" aria-hidden="true" />
              </button>
            </div>
          </div>
        </div>
      )}
    </header>
  );
}
