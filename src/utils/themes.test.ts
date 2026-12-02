import test from 'node:test';
import assert from 'node:assert/strict';
import {
  getHeroMotionPalette,
  getThemeMetaColor,
  getThemePaletteDefinition,
  resolveThemeMode,
  resolveThemePaletteId,
  THEME_PALETTES,
} from './themes';

test('THEME_PALETTES exposes five unique palettes with valid hex swatches', () => {
  assert.equal(THEME_PALETTES.length, 5);
  const ids = new Set(THEME_PALETTES.map((p) => p.id));
  assert.equal(ids.size, 5);
  for (const palette of THEME_PALETTES) {
    assert.match(palette.swatchHex, /^#[0-9A-Fa-f]{6}$/);
    assert.match(palette.ctaSwatchHex, /^#[0-9A-Fa-f]{6}$/);
    assert.match(palette.metaThemeColorLight, /^#[0-9A-Fa-f]{6}$/);
    assert.match(palette.metaThemeColorDark, /^#[0-9A-Fa-f]{6}$/);
  }
});

test('resolveThemePaletteId falls back to midnight for invalid inputs', () => {
  assert.equal(resolveThemePaletteId('emerald'), 'emerald');
  assert.equal(resolveThemePaletteId('crimson'), 'crimson');
  assert.equal(resolveThemePaletteId('unknown'), 'midnight');
  assert.equal(resolveThemePaletteId(null), 'midnight');
  assert.equal(resolveThemePaletteId(undefined), 'midnight');
});

test('resolveThemeMode respects stored value before system preference', () => {
  assert.equal(resolveThemeMode('dark', false), 'dark');
  assert.equal(resolveThemeMode('light', true), 'light');
  assert.equal(resolveThemeMode(null, true), 'dark');
  assert.equal(resolveThemeMode(undefined, false), 'light');
});

test('getThemeMetaColor and getHeroMotionPalette stay synchronized per palette and mode', () => {
  const def = getThemePaletteDefinition('emerald');
  assert.equal(getThemeMetaColor('emerald', 'light'), def.metaThemeColorLight);
  assert.equal(getThemeMetaColor('emerald', 'dark'), def.metaThemeColorDark);

  const motionLight = getHeroMotionPalette('indigo', 'light');
  const motionDark = getHeroMotionPalette('crimson', 'dark');
  assert.notEqual(motionLight.accent, motionDark.accent);
  assert.ok(motionLight.cta.startsWith('#'));
  assert.ok(motionDark.bgBottom.startsWith('#'));
});
