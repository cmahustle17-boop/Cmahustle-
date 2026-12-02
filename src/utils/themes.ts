export type ThemeMode = 'light' | 'dark';

export type ThemePaletteId = 'midnight' | 'emerald' | 'indigo' | 'crimson' | 'amber';

export interface ThemePaletteDefinition {
  id: ThemePaletteId;
  label: string;
  shortLabel: string;
  description: string;
  swatchHex: string;
  ctaSwatchHex: string;
  metaThemeColorLight: string;
  metaThemeColorDark: string;
}

export interface HeroMotionPalette {
  bgTop: string;
  bgBottom: string;
  gridLine: string;
  cardBg: string;
  cardBorder: string;
  ink: string;
  muted: string;
  accent: string;
  accentSoft: string;
  cta: string;
  success: string;
}

export const THEME_PALETTES: ThemePaletteDefinition[] = [
  {
    id: 'midnight',
    label: 'Midnight Blue',
    shortLabel: 'Midnight',
    description: 'Crisp navy & warm gold exam studio',
    swatchHex: '#1D4ED8',
    ctaSwatchHex: '#F59E0B',
    metaThemeColorLight: '#F5F7FB',
    metaThemeColorDark: '#080D1A',
  },
  {
    id: 'emerald',
    label: 'Emerald & Gold',
    shortLabel: 'Emerald',
    description: 'Deep forest emerald with rich gold highlights',
    swatchHex: '#047857',
    ctaSwatchHex: '#F59E0B',
    metaThemeColorLight: '#F3F8F5',
    metaThemeColorDark: '#06130E',
  },
  {
    id: 'indigo',
    label: 'Royal Indigo',
    shortLabel: 'Indigo',
    description: 'Modern royal violet-indigo with sky cyan accents',
    swatchHex: '#4F46E5',
    ctaSwatchHex: '#0284C7',
    metaThemeColorLight: '#F6F6FC',
    metaThemeColorDark: '#0B0B1B',
  },
  {
    id: 'crimson',
    label: 'Crimson Slate',
    shortLabel: 'Crimson',
    description: 'Editorial ruby crimson balanced with warm slate',
    swatchHex: '#BE123C',
    ctaSwatchHex: '#F59E0B',
    metaThemeColorLight: '#FAF5F6',
    metaThemeColorDark: '#140B0E',
  },
  {
    id: 'amber',
    label: 'Warm Ivory',
    shortLabel: 'Ivory',
    description: 'Paper-warm amber study tones for low glare',
    swatchHex: '#B45309',
    ctaSwatchHex: '#D97706',
    metaThemeColorLight: '#FAF7F0',
    metaThemeColorDark: '#13100D',
  },
];

const PALETTE_IDS = new Set<ThemePaletteId>(THEME_PALETTES.map((p) => p.id));

export function resolveThemePaletteId(value: string | null | undefined): ThemePaletteId {
  if (value && PALETTE_IDS.has(value as ThemePaletteId)) {
    return value as ThemePaletteId;
  }
  return 'midnight';
}

export function resolveThemeMode(
  value: string | null | undefined,
  prefersDark: boolean,
): ThemeMode {
  if (value === 'dark' || value === 'light') {
    return value;
  }
  return prefersDark ? 'dark' : 'light';
}

export function getThemePaletteDefinition(palette: ThemePaletteId): ThemePaletteDefinition {
  return THEME_PALETTES.find((item) => item.id === palette) ?? THEME_PALETTES[0];
}

export function getThemeMetaColor(palette: ThemePaletteId, mode: ThemeMode): string {
  const def = getThemePaletteDefinition(palette);
  return mode === 'dark' ? def.metaThemeColorDark : def.metaThemeColorLight;
}

const HERO_MOTION_PALETTES: Record<ThemePaletteId, Record<ThemeMode, HeroMotionPalette>> = {
  midnight: {
    light: {
      bgTop: '#0F1B38',
      bgBottom: '#090F20',
      gridLine: 'rgba(148, 163, 184, 0.12)',
      cardBg: 'rgba(17, 28, 54, 0.86)',
      cardBorder: 'rgba(96, 165, 250, 0.28)',
      ink: '#F8FAFC',
      muted: '#CBD5E1',
      accent: '#60A5FA',
      accentSoft: 'rgba(96, 165, 250, 0.18)',
      cta: '#FBBF24',
      success: '#34D399',
    },
    dark: {
      bgTop: '#0B142B',
      bgBottom: '#060A15',
      gridLine: 'rgba(148, 163, 184, 0.11)',
      cardBg: 'rgba(15, 23, 42, 0.88)',
      cardBorder: 'rgba(96, 165, 250, 0.28)',
      ink: '#F8FAFC',
      muted: '#94A3B8',
      accent: '#60A5FA',
      accentSoft: 'rgba(96, 165, 250, 0.18)',
      cta: '#FBBF24',
      success: '#34D399',
    },
  },
  emerald: {
    light: {
      bgTop: '#0B281E',
      bgBottom: '#061510',
      gridLine: 'rgba(110, 231, 183, 0.12)',
      cardBg: 'rgba(12, 39, 30, 0.88)',
      cardBorder: 'rgba(52, 211, 153, 0.3)',
      ink: '#ECFDF5',
      muted: '#A7F3D0',
      accent: '#34D399',
      accentSoft: 'rgba(52, 211, 153, 0.18)',
      cta: '#FBBF24',
      success: '#6EE7B7',
    },
    dark: {
      bgTop: '#081D15',
      bgBottom: '#04100B',
      gridLine: 'rgba(110, 231, 183, 0.10)',
      cardBg: 'rgba(10, 31, 24, 0.90)',
      cardBorder: 'rgba(52, 211, 153, 0.28)',
      ink: '#ECFDF5',
      muted: '#9BB5AA',
      accent: '#34D399',
      accentSoft: 'rgba(52, 211, 153, 0.18)',
      cta: '#FBBF24',
      success: '#6EE7B7',
    },
  },
  indigo: {
    light: {
      bgTop: '#1A1842',
      bgBottom: '#0D0C24',
      gridLine: 'rgba(165, 180, 252, 0.13)',
      cardBg: 'rgba(26, 25, 64, 0.88)',
      cardBorder: 'rgba(129, 140, 248, 0.32)',
      ink: '#EEF2FF',
      muted: '#C7D2FE',
      accent: '#818CF8',
      accentSoft: 'rgba(129, 140, 248, 0.2)',
      cta: '#38BDF8',
      success: '#34D399',
    },
    dark: {
      bgTop: '#131233',
      bgBottom: '#080818',
      gridLine: 'rgba(165, 180, 252, 0.11)',
      cardBg: 'rgba(19, 19, 46, 0.9)',
      cardBorder: 'rgba(129, 140, 248, 0.3)',
      ink: '#EEF2FF',
      muted: '#A5A8CC',
      accent: '#818CF8',
      accentSoft: 'rgba(129, 140, 248, 0.2)',
      cta: '#38BDF8',
      success: '#34D399',
    },
  },
  crimson: {
    light: {
      bgTop: '#2E1119',
      bgBottom: '#16080C',
      gridLine: 'rgba(253, 164, 175, 0.12)',
      cardBg: 'rgba(42, 16, 24, 0.88)',
      cardBorder: 'rgba(251, 113, 133, 0.3)',
      ink: '#FFF1F2',
      muted: '#FECDD3',
      accent: '#FB7185',
      accentSoft: 'rgba(251, 113, 133, 0.18)',
      cta: '#FBBF24',
      success: '#34D399',
    },
    dark: {
      bgTop: '#240D14',
      bgBottom: '#11060A',
      gridLine: 'rgba(253, 164, 175, 0.10)',
      cardBg: 'rgba(34, 14, 20, 0.9)',
      cardBorder: 'rgba(251, 113, 133, 0.28)',
      ink: '#FFF1F2',
      muted: '#E4B4BE',
      accent: '#FB7185',
      accentSoft: 'rgba(251, 113, 133, 0.18)',
      cta: '#FBBF24',
      success: '#34D399',
    },
  },
  amber: {
    light: {
      bgTop: '#292118',
      bgBottom: '#16110C',
      gridLine: 'rgba(253, 230, 138, 0.12)',
      cardBg: 'rgba(38, 30, 22, 0.88)',
      cardBorder: 'rgba(251, 191, 36, 0.3)',
      ink: '#FFFBEB',
      muted: '#FDE68A',
      accent: '#FBBF24',
      accentSoft: 'rgba(251, 191, 36, 0.18)',
      cta: '#F59E0B',
      success: '#34D399',
    },
    dark: {
      bgTop: '#211B14',
      bgBottom: '#100D0A',
      gridLine: 'rgba(253, 230, 138, 0.10)',
      cardBg: 'rgba(30, 25, 19, 0.9)',
      cardBorder: 'rgba(251, 191, 36, 0.28)',
      ink: '#FAF7F0',
      muted: '#D6CCBF',
      accent: '#FBBF24',
      accentSoft: 'rgba(251, 191, 36, 0.18)',
      cta: '#F59E0B',
      success: '#34D399',
    },
  },
};

export function getHeroMotionPalette(
  palette: ThemePaletteId,
  mode: ThemeMode,
): HeroMotionPalette {
  return HERO_MOTION_PALETTES[palette][mode];
}
