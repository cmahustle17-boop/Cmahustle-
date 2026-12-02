import React from 'react';
import { Check, Moon, Palette, Sun } from 'lucide-react';
import {
  THEME_PALETTES,
  type ThemeMode,
  type ThemePaletteId,
} from '../utils/themes';

interface ThemeSwitcherProps {
  theme: ThemeMode;
  palette: ThemePaletteId;
  onSelectPalette: (palette: ThemePaletteId) => void;
  onToggleTheme: () => void;
  variant?: 'bar' | 'compact';
}

export function ThemeSwitcher({
  theme,
  palette,
  onSelectPalette,
  onToggleTheme,
  variant = 'bar',
}: ThemeSwitcherProps) {
  if (variant === 'compact') {
    return (
      <div
        role="group"
        aria-label="Color theme switcher"
        className="flex flex-wrap items-center gap-2"
      >
        <div className="flex items-center gap-1 rounded-xl border border-[var(--studio-rule)] bg-[var(--studio-surface)] p-1">
          {THEME_PALETTES.map((item) => {
            const selected = item.id === palette;
            return (
              <button
                key={item.id}
                type="button"
                aria-label={`Color theme: ${item.label}`}
                aria-pressed={selected}
                onClick={() => onSelectPalette(item.id)}
                className={`studio-focus inline-flex items-center justify-center w-7 h-7 rounded-lg transition-all ${
                  selected
                    ? 'bg-[var(--studio-surface-subtle)] ring-2 ring-[var(--studio-accent)]'
                    : 'hover:bg-[var(--studio-surface-hover)]'
                }`}
              >
                <span
                  aria-hidden="true"
                  className="w-4 h-4 rounded-full border border-black/15 dark:border-white/20 flex items-center justify-center"
                  style={{
                    background: `linear-gradient(135deg, ${item.swatchHex} 55%, ${item.ctaSwatchHex} 55%)`,
                  }}
                >
                  {selected && <Check className="w-2.5 h-2.5 text-white drop-shadow" />}
                </span>
              </button>
            );
          })}
        </div>

        <button
          type="button"
          onClick={onToggleTheme}
          aria-label={`Switch to ${theme === 'dark' ? 'light' : 'dark'} mode`}
          className="studio-focus inline-flex items-center gap-1.5 min-h-[36px] px-3 py-1.5 rounded-xl border border-[var(--studio-rule)] bg-[var(--studio-surface)] hover:bg-[var(--studio-surface-hover)] text-xs font-semibold text-[var(--studio-ink)] transition-colors whitespace-nowrap shrink-0"
        >
          {theme === 'dark' ? (
            <>
              <Sun className="w-3.5 h-3.5 text-[var(--studio-cta)]" aria-hidden="true" />
              <span>Light</span>
            </>
          ) : (
            <>
              <Moon className="w-3.5 h-3.5 text-[var(--studio-accent)]" aria-hidden="true" />
              <span>Dark</span>
            </>
          )}
        </button>
      </div>
    );
  }

  return (
    <section
      aria-label="Website theme and color switcher"
      data-testid="theme-switcher-bar"
      className="pt-3 sm:pt-4"
    >
      <div className="rounded-2xl border border-[var(--studio-rule)] bg-[var(--studio-surface)] px-3.5 sm:px-4 py-2.5 flex flex-wrap md:flex-nowrap items-center justify-between gap-2.5">
        <div className="flex items-center gap-2 text-xs font-semibold text-[var(--studio-muted)] shrink-0">
          <Palette className="w-4 h-4 text-[var(--studio-accent)] shrink-0" aria-hidden="true" />
          <span>Theme</span>
        </div>

        <div className="flex items-center gap-1.5 sm:gap-2 min-w-0 flex-1 justify-end">
          <div
            role="group"
            aria-label="Website color themes"
            className="flex items-center gap-1.5 overflow-x-auto pb-0.5 sm:pb-0 max-w-full"
          >
            {THEME_PALETTES.map((item) => {
              const selected = item.id === palette;
              return (
                <button
                  key={item.id}
                  type="button"
                  aria-label={`Switch theme to ${item.label}`}
                  aria-pressed={selected}
                  onClick={() => onSelectPalette(item.id)}
                  className={`studio-focus inline-flex items-center gap-1.5 min-h-[34px] px-2.5 py-1 rounded-xl border text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                    selected
                      ? 'border-[var(--studio-accent)] bg-[var(--studio-accent-soft)] text-[var(--studio-ink)]'
                      : 'border-[var(--studio-rule)] bg-[var(--studio-bg)] text-[var(--studio-muted)] hover:text-[var(--studio-ink)] hover:bg-[var(--studio-surface-hover)]'
                  }`}
                >
                  <span
                    aria-hidden="true"
                    className="w-3.5 h-3.5 rounded-full border border-black/15 dark:border-white/25 shrink-0"
                    style={{
                      background: `linear-gradient(135deg, ${item.swatchHex} 55%, ${item.ctaSwatchHex} 55%)`,
                    }}
                  />
                  <span>{item.shortLabel}</span>
                </button>
              );
            })}
          </div>

          <button
            type="button"
            onClick={onToggleTheme}
            aria-label={`Switch to ${theme === 'dark' ? 'light' : 'dark'} mode`}
            className="studio-focus inline-flex items-center gap-1.5 min-h-[34px] px-2.5 sm:px-3 py-1 rounded-xl border border-[var(--studio-rule)] bg-[var(--studio-surface-subtle)] hover:bg-[var(--studio-surface-hover)] text-xs font-semibold text-[var(--studio-ink)] transition-colors whitespace-nowrap shrink-0"
          >
            {theme === 'dark' ? (
              <>
                <Sun className="w-3.5 h-3.5 text-[var(--studio-cta)]" aria-hidden="true" />
                <span className="hidden sm:inline">Light Mode</span>
                <span className="sm:hidden">Light</span>
              </>
            ) : (
              <>
                <Moon className="w-3.5 h-3.5 text-[var(--studio-accent)]" aria-hidden="true" />
                <span className="hidden sm:inline">Dark Mode</span>
                <span className="sm:hidden">Dark</span>
              </>
            )}
          </button>
        </div>
      </div>
    </section>
  );
}
