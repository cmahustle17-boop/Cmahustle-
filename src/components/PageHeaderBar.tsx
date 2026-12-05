import React from 'react';
import { ArrowLeft } from 'lucide-react';
import { APP_PAGE_META, type AppPageId } from '../utils/routes';
import type { ThemeMode, ThemePaletteId } from '../utils/themes';
import { ThemeSwitcher } from './ThemeSwitcher';

interface PageHeaderBarProps {
  activePage: AppPageId;
  theme: ThemeMode;
  palette: ThemePaletteId;
  onSelectPalette: (palette: ThemePaletteId) => void;
  onToggleTheme: () => void;
  onNavigate: (page: AppPageId) => void;
}

const PAGE_TABS: AppPageId[] = [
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

export function PageHeaderBar({
  activePage,
  theme,
  palette,
  onSelectPalette,
  onToggleTheme,
  onNavigate,
}: PageHeaderBarProps) {
  const meta = APP_PAGE_META[activePage];

  return (
    <div className="pt-4 sm:pt-5 pb-3.5 border-b border-[var(--studio-rule)] flex flex-col gap-3">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2.5 min-w-0">
          <button
            type="button"
            onClick={() => onNavigate('home')}
            className="studio-focus inline-flex items-center gap-1.5 min-h-[36px] px-3 py-1.5 rounded-xl border border-[var(--studio-rule)] bg-[var(--studio-surface)] hover:bg-[var(--studio-surface-hover)] text-xs font-semibold text-[var(--studio-ink)] transition-colors whitespace-nowrap shrink-0"
          >
            <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Home</span>
          </button>

          <div className="min-w-0 flex items-center gap-1.5 text-xs">
            <span className="text-[var(--studio-muted)] hidden sm:inline">CMA Hustle</span>
            <span aria-hidden="true" className="text-[var(--studio-muted)] hidden sm:inline">
              /
            </span>
            <span className="font-semibold text-[var(--studio-ink)] truncate">{meta.label}</span>
          </div>
        </div>

        <ThemeSwitcher
          variant="compact"
          theme={theme}
          palette={palette}
          onSelectPalette={onSelectPalette}
          onToggleTheme={onToggleTheme}
        />
      </div>

      <div
        role="navigation"
        aria-label="Study pages"
        className="flex items-center gap-1.5 overflow-x-auto p-1 rounded-xl border border-[var(--studio-rule)] bg-[var(--studio-surface-subtle)]/75 max-w-full"
      >
        {PAGE_TABS.map((pageId) => {
          const tabMeta = APP_PAGE_META[pageId];
          const isActive = activePage === pageId;
          return (
            <button
              key={pageId}
              type="button"
              aria-current={isActive ? 'page' : undefined}
              onClick={() => onNavigate(pageId)}
              className={`studio-focus min-h-[34px] px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-all whitespace-nowrap shrink-0 ${
                isActive
                  ? 'bg-[var(--studio-surface)] text-[var(--studio-ink)] shadow-xs border border-[var(--studio-rule)] ring-1 ring-[var(--studio-accent)]/35'
                  : 'text-[var(--studio-muted)] border border-transparent hover:text-[var(--studio-ink)] hover:bg-[var(--studio-surface)]/60'
              }`}
            >
              {tabMeta.shortLabel}
            </button>
          );
        })}
      </div>
    </div>
  );
}
