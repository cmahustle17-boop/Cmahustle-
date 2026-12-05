import React, { useState } from 'react';
import { Menu, X } from 'lucide-react';
import { APP_PAGE_META, buildHashRoute, type AppPageId } from '../utils/routes';

interface HeaderProps {
  activePage: AppPageId;
  onNavigate: (page: AppPageId) => void;
}

const DESKTOP_NAV_ITEMS: Array<{ page: AppPageId; label: string }> = [
  { page: 'subjects', label: 'Subjects' },
  { page: 'quizzes', label: 'Quizzes' },
  { page: 'notes', label: 'Notes' },
  { page: 'planner', label: 'Planner' },
  { page: 'ai-tutor', label: 'AI Tutor' },
];

const MOBILE_MENU_PAGES: AppPageId[] = [
  'home',
  'subjects',
  'quizzes',
  'mock-test',
  'notes',
  'cards',
  'planner',
  'ai-tutor',
  'discussions',
  'reviews',
  'growth',
];

export function Header({ activePage, onNavigate }: HeaderProps) {
  const [logoMissing, setLogoMissing] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const handleLinkClick = (e: React.MouseEvent, page: AppPageId) => {
    e.preventDefault();
    setMobileMenuOpen(false);
    onNavigate(page);
  };

  return (
    <header className="sticky top-0 z-30 border-b border-[var(--studio-rule)] bg-[var(--studio-header-bg)] backdrop-blur-md">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-14 sm:h-16 flex items-center justify-between gap-4 md:gap-8">
        {/* Zone 1: Brand Title */}
        <a
          href={buildHashRoute({ page: 'home' })}
          onClick={(e) => handleLinkClick(e, 'home')}
          className="studio-focus inline-flex items-center gap-2.5 text-[var(--studio-ink)] whitespace-nowrap shrink-0"
        >
          {!logoMissing && (
            <img
              src="logo.png"
              alt="CMA Hustle logo"
              onError={() => setLogoMissing(true)}
              className="h-8 w-8 sm:h-9 sm:w-9 rounded-lg bg-black object-contain shrink-0 border border-[var(--studio-rule)] block"
            />
          )}
          <span className="font-heading text-base sm:text-xl font-bold tracking-tight whitespace-nowrap shrink-0">
            CMA Hustle
          </span>
        </a>

        {/* Zone 2: 5 concise single-line nav links (Desktop) */}
        <nav
          aria-label="Primary"
          className="hidden md:flex items-center gap-6 lg:gap-7 text-sm font-medium min-w-0"
        >
          {DESKTOP_NAV_ITEMS.map(({ page, label }) => {
            const isActive = activePage === page;
            return (
              <a
                key={page}
                href={buildHashRoute({ page })}
                onClick={(e) => handleLinkClick(e, page)}
                aria-current={isActive ? 'page' : undefined}
                className={`studio-focus transition-colors whitespace-nowrap shrink-0 py-1 underline-offset-8 ${
                  isActive
                    ? 'text-[var(--studio-ink)] font-semibold underline decoration-2 decoration-[var(--studio-accent)]'
                    : 'text-[var(--studio-muted)] hover:text-[var(--studio-ink)] hover:underline'
                }`}
              >
                {label}
              </a>
            );
          })}
        </nav>

        {/* Zone 3: 1 Primary CTA (Desktop) + Compact Menu Toggle (Mobile) */}
        <div className="flex items-center gap-2 shrink-0">
          <a
            href={buildHashRoute({ page: 'quizzes' })}
            onClick={(e) => handleLinkClick(e, 'quizzes')}
            className="studio-focus hidden md:inline-flex items-center justify-center min-h-[38px] px-4 py-2 rounded-lg bg-[var(--studio-cta)] hover:bg-[var(--studio-cta-hover)] text-[var(--studio-cta-ink)] text-xs sm:text-sm font-semibold transition-all duration-150 hover:-translate-y-0.5 whitespace-nowrap shrink-0"
          >
            Practice Now
          </a>

          <button
            type="button"
            aria-expanded={mobileMenuOpen}
            aria-label={mobileMenuOpen ? 'Close page menu' : 'Open all pages menu'}
            onClick={() => setMobileMenuOpen((prev) => !prev)}
            className="studio-focus md:hidden inline-flex items-center gap-1.5 min-h-[40px] px-3 py-1.5 rounded-xl border border-[var(--studio-rule)] bg-[var(--studio-surface)] text-xs font-semibold text-[var(--studio-ink)] whitespace-nowrap shrink-0"
          >
            {mobileMenuOpen ? (
              <X className="w-4 h-4" aria-hidden="true" />
            ) : (
              <Menu className="w-4 h-4" aria-hidden="true" />
            )}
            <span>Pages</span>
          </button>
        </div>
      </div>

      {/* Mobile All-Pages Drawer */}
      {mobileMenuOpen && (
        <nav
          aria-label="All mobile pages"
          className="md:hidden border-t border-[var(--studio-rule)] bg-[var(--studio-surface)] px-4 py-3 grid grid-cols-2 gap-2"
        >
          {MOBILE_MENU_PAGES.map((pageId) => {
            const meta = APP_PAGE_META[pageId];
            const isActive = activePage === pageId;
            return (
              <button
                key={pageId}
                type="button"
                aria-current={isActive ? 'page' : undefined}
                onClick={() => {
                  setMobileMenuOpen(false);
                  onNavigate(pageId);
                }}
                className={`studio-focus min-h-[42px] px-3 py-2 rounded-xl border text-left text-xs font-semibold transition-colors whitespace-nowrap truncate ${
                  isActive
                    ? 'bg-[var(--studio-ink)] text-[var(--studio-bg)] border-[var(--studio-ink)]'
                    : 'bg-[var(--studio-bg)] text-[var(--studio-ink)] border-[var(--studio-rule)] hover:bg-[var(--studio-surface-hover)]'
                }`}
              >
                {meta.label}
              </button>
            );
          })}
        </nav>
      )}
    </header>
  );
}
