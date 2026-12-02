import { useCallback, useEffect, useState } from 'react';
import {
  getThemeMetaColor,
  resolveThemeMode,
  resolveThemePaletteId,
  type ThemeMode,
  type ThemePaletteId,
} from '../utils/themes';

export type { ThemeMode, ThemePaletteId } from '../utils/themes';

const THEME_STORAGE_KEY = 'cma_hustle_theme_mode';
const PALETTE_STORAGE_KEY = 'cma_hustle_theme_palette';

function readInitialThemeMode(): ThemeMode {
  if (typeof window === 'undefined') {
    return 'light';
  }
  let saved: string | null = null;
  try {
    saved = window.localStorage.getItem(THEME_STORAGE_KEY);
  } catch {
    // Ignore storage read errors
  }
  const prefersDark = Boolean(
    window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches,
  );
  return resolveThemeMode(saved, prefersDark);
}

function readInitialPalette(): ThemePaletteId {
  if (typeof window === 'undefined') {
    return 'midnight';
  }
  try {
    return resolveThemePaletteId(window.localStorage.getItem(PALETTE_STORAGE_KEY));
  } catch {
    return 'midnight';
  }
}

export function useThemePreference() {
  const [theme, setTheme] = useState<ThemeMode>(readInitialThemeMode);
  const [palette, setPaletteState] = useState<ThemePaletteId>(readInitialPalette);

  useEffect(() => {
    const root = document.documentElement;
    root.classList.remove('light', 'dark');
    root.classList.add(theme);
    root.dataset.palette = palette;

    const metaTheme = document.querySelector('meta[name="theme-color"]');
    if (metaTheme) {
      metaTheme.setAttribute('content', getThemeMetaColor(palette, theme));
    }

    try {
      window.localStorage.setItem(THEME_STORAGE_KEY, theme);
      window.localStorage.setItem(PALETTE_STORAGE_KEY, palette);
    } catch {
      // Ignore storage write errors
    }
  }, [theme, palette]);

  const toggleTheme = useCallback(() => {
    setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'));
  }, []);

  const setThemeMode = useCallback((mode: ThemeMode) => {
    setTheme(mode);
  }, []);

  const setPalette = useCallback((nextPalette: ThemePaletteId) => {
    setPaletteState(resolveThemePaletteId(nextPalette));
  }, []);

  return {
    theme,
    palette,
    toggleTheme,
    setThemeMode,
    setPalette,
  };
}
