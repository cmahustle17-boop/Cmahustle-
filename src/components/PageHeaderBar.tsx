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
  'reviews',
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
    <div className="pt-5 pb-4 border-b border-[var(--studio-rule)] flex flex-col gap-3">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          <button
            type="button"
            onClick={() => onNavigate('home')}
            className="studio-focus inline-flex items-center gap-1.5 min-h-[38px] px-3 py-1.5 rounded-xl border border-[var(--studio-rule)] bg-[var(--studio-surface)] hover:bg-[var(--studio-surface-hover)] text-xs font-semibold text-[var(--studio-ink)] transition-colors whitespace-nowrap shrink-0"
          >
            <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Home</span>
          </button>

          <div className="min-w-0">
            <p className="text-xs text-[var(--studio-muted)] truncate">
              CMA Hustle · {meta.label}
            </p>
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
        className="flex items-center gap-1.5 overflow-x-auto pb-1 sm:pb-0 max-w-full"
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
              className={`studio-focus min-h-[36px] px-3 py-1 rounded-lg text-xs font-semibold border whitespace-nowrap shrink-0 ${
                isActive
                  ? 'bg-[var(--studio-ink)] text-[var(--studio-bg)] border-[var(--studio-ink)]'
                  : 'bg-[var(--studio-surface)] text-[var(--studio-muted)] border-[var(--studio-rule)] hover:text-[var(--studio-ink)] hover:bg-[var(--studio-surface-hover)]'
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
