import { describe, expect, it } from 'vitest';

import {
  CUSTOM_THEME_COLOR_TOKENS,
} from '../../src/renderer/theme/custom-theme';
import { contrastRatio } from '../../src/renderer/theme/theme-color-math';
import {
  DEFAULT_THEME_PROFILE,
  THEME_PROFILE_IDS,
  THEME_PROFILE_PRESETS,
  THEME_PROFILE_SEEDS,
  THEME_PROFILE_VERSION,
  themeProfileSchema,
  themeTokensFromSeed,
  type ThemeProfileId,
} from '../../src/renderer/theme/theme-profiles';

/**
 * 2.5.5 regression: Solarized dark used to derive its surfaces from the
 * generic seed factory, which tinted the interactive layers with the blue
 * accent. The result was a saturated "ghost blue" selection (#084058 family)
 * that washed the whole workspace blue instead of the classic Solarized
 * deep-teal + warm-gray look.
 *
 * Solarized dark is now authored from the classic Solarized ramp; these tests
 * lock the ramp, the no-blue-cast constraint and the fact that the other 12
 * presets are still seed-derived and untouched.
 */

const SOLARIZED_DARK = THEME_PROFILE_PRESETS.solarized.tokens.dark;
const SOLARIZED_LIGHT = THEME_PROFILE_PRESETS.solarized.tokens.light;
const SOLARIZED_SEED = THEME_PROFILE_SEEDS.solarized;

const SURFACE_TOKENS = [
  '--ui-surface-pane',
  '--ui-surface-raised',
  '--ui-surface-raised-subtle',
  '--ui-surface-overlay',
  '--ui-surface-hover',
  '--ui-surface-pressed',
  '--ui-surface-selected',
  '--ui-surface-disabled',
] as const;

const BORDER_TOKENS = [
  '--ui-border-divider',
  '--ui-border-subtle',
  '--ui-border-control',
] as const;

function rgbOf(hex: string): { r: number; g: number; b: number } {
  const value = hex.slice(1, 7).toLowerCase();
  return {
    r: parseInt(value.slice(0, 2), 16),
    g: parseInt(value.slice(2, 4), 16),
    b: parseInt(value.slice(4, 6), 16),
  };
}

function chromaOf(hex: string): number {
  const { r, g, b } = rgbOf(hex);
  return Math.max(r, g, b) - Math.min(r, g, b);
}

/** Blue cast: how far the blue channel runs ahead of the green channel. */
function blueCastOf(hex: string): number {
  const { g, b } = rgbOf(hex);
  return b - g;
}

/** HSV hue in degrees (0..360); Solarized teal sits around 192°. */
function hueOf(hex: string): number {
  const { r, g, b } = rgbOf(hex);
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  const delta = max - min;
  if (delta === 0) return 0;
  let hue: number;
  if (max === r) hue = ((g - b) / delta + 6) % 6;
  else if (max === g) hue = (b - r) / delta + 2;
  else hue = (r - g) / delta + 4;
  return hue * 60;
}

function hueDistance(first: string, second: string): number {
  const raw = Math.abs(hueOf(first) - hueOf(second)) % 360;
  return raw > 180 ? 360 - raw : raw;
}

/** Snap a Solarized token to the classic ramp for readable assertions. */
function token(name: keyof typeof SOLARIZED_DARK): string {
  const value = SOLARIZED_DARK[name];
  if (value === undefined) throw new Error(`missing token ${name}`);
  return value;
}

describe('Solarized dark classic ramp (2.5.5)', () => {
  it('uses the classic base03 canvas, warm-gray ink and Solarized blue accent', () => {
    // base03 background, base1/base0/base00 ink ramp.
    expect(token('--ui-surface-canvas')).toBe('#002b36');
    expect(token('--ui-content-primary')).toBe('#93a1a1');
    expect(token('--ui-content-secondary')).toBe('#839496');
    expect(token('--ui-content-tertiary')).toBe('#657b83');
    // The accent stays Solarized blue (emphasis / hover / focus / buttons).
    expect(token('--ui-action-accent')).toBe('#268bd2');
    expect(token('--ui-action-accent-hover')).toBe('#4da0da');
    expect(token('--ui-action-accent-pressed')).toBe('#1f72ac');
    // Warm-gray ink must stay low-chroma instead of a cream-white wash.
    expect(chromaOf(token('--ui-content-primary'))).toBeLessThanOrEqual(24);
    // Text on the accent button stays readable.
    expect(
      contrastRatio(token('--ui-content-on-accent'), token('--ui-action-accent')),
    ).toBeGreaterThanOrEqual(4.5);
    // The seed the appearance UI shows corresponds to the effective tokens.
    expect(token('--ui-surface-canvas')).toBe(SOLARIZED_SEED.dark.background.toLowerCase());
    expect(token('--ui-content-primary')).toBe(SOLARIZED_SEED.dark.foreground.toLowerCase());
    expect(token('--ui-action-accent')).toBe(SOLARIZED_SEED.dark.accent.toLowerCase());
  });

  it('keeps the dark surface ladder a neutral deep-teal ramp (no ghost blue)', () => {
    const canvas = token('--ui-surface-canvas');
    const maxSurfaceChroma = chromaOf(canvas) + 8;

    for (const name of [...SURFACE_TOKENS, ...BORDER_TOKENS]) {
      const value = token(name);
      // No blue-violet hue: everything stays on the teal ramp around base03.
      expect(hueOf(value), `${name} hue ${value}`).toBeGreaterThanOrEqual(180);
      expect(hueOf(value), `${name} hue ${value}`).toBeLessThanOrEqual(205);
      // Surfaces never add chroma beyond the canvas ramp (the old accent-tinted
      // selection was 80 units of chroma against the canvas' 54).
      expect(chromaOf(value), `${name} chroma ${value}`).toBeLessThanOrEqual(
        maxSurfaceChroma,
      );
      // Blue must not dominate green: a teal surface, not a blue one.
      expect(blueCastOf(value), `${name} blue cast ${value}`).toBeLessThanOrEqual(16);
    }

    // The selection is the old offender (accent-tinted #084058): it has to stay
    // on the canvas hue and read as a separate step above `raised`.
    const selected = token('--ui-surface-selected');
    expect(hueDistance(selected, canvas), `selected ${selected}`).toBeLessThanOrEqual(3);
    expect(
      contrastRatio(selected, token('--ui-surface-raised')),
      'selected vs raised',
    ).toBeGreaterThanOrEqual(1.1);
  });

  it('keeps every dark surface step visible against the canvas', () => {
    const canvas = token('--ui-surface-canvas');
    const minimums: Partial<Record<(typeof SURFACE_TOKENS)[number], number>> = {
      '--ui-surface-pane': 1.04,
      '--ui-surface-raised': 1.01,
      '--ui-surface-raised-subtle': 1.01,
      '--ui-surface-hover': 1.03,
      '--ui-surface-pressed': 1.05,
      '--ui-surface-selected': 1.1,
    };
    for (const name of SURFACE_TOKENS) {
      const minimum = minimums[name];
      if (minimum === undefined) continue;
      expect(contrastRatio(token(name), canvas), name).toBeGreaterThanOrEqual(minimum);
    }
    expect(
      contrastRatio(token('--ui-border-divider'), canvas),
    ).toBeGreaterThanOrEqual(1.2);
    expect(
      contrastRatio(token('--ui-border-control'), canvas),
    ).toBeGreaterThanOrEqual(1.4);
  });

  it('keeps the light variant on the classic cream paper palette', () => {
    expect(SOLARIZED_LIGHT['--ui-surface-canvas']).toBe('#fdf6e3');
    expect(SOLARIZED_LIGHT['--ui-content-primary']).toBe('#586e75');
    expect(SOLARIZED_LIGHT['--ui-action-accent']).toBe('#268bd2');
    // Light stays seed-derived (only the dark variant is hand-authored).
    expect(SOLARIZED_LIGHT).toEqual(
      themeTokensFromSeed(SOLARIZED_SEED.light, 'light'),
    );
  });

  it('leaves the other presets seed-derived and untouched', () => {
    const legacyPresets = new Set<ThemeProfileId>(['super', 'vscode', 'soft']);
    const legacyCanvas: Partial<Record<ThemeProfileId, [string, string]>> = {
      super: ['#202124', '#f4f5f7'],
      vscode: ['#1e1e1e', '#ffffff'],
      soft: ['#23242b', '#f6f7fb'],
    };
    for (const id of THEME_PROFILE_IDS) {
      for (const mode of ['dark', 'light'] as const) {
        const tokens = THEME_PROFILE_PRESETS[id].tokens[mode];
        expect(Object.keys(tokens).sort(), `${id}/${mode}`).toEqual(
          [...CUSTOM_THEME_COLOR_TOKENS].sort(),
        );
        if (legacyPresets.has(id)) {
          // The three legacy presets keep their hand-authored 2.5.2 palettes.
          const expected = legacyCanvas[id]!;
          expect(tokens['--ui-surface-canvas'], `${id}/${mode}`).toBe(
            mode === 'dark' ? expected[0] : expected[1],
          );
          continue;
        }
        if (id === 'solarized' && mode === 'dark') continue;
        expect(tokens, `${id}/${mode}`).toEqual(
          themeTokensFromSeed(THEME_PROFILE_SEEDS[id][mode], mode),
        );
      }
    }
  });

  it('accepts every preset through the strict v3 schema (13 presets intact)', () => {
    expect(THEME_PROFILE_IDS).toHaveLength(13);
    for (const id of THEME_PROFILE_IDS as readonly ThemeProfileId[]) {
      const profile = themeProfileSchema.parse({
        version: THEME_PROFILE_VERSION,
        preset: id,
        overrides: {},
      });
      expect(profile.preset).toBe(id);
    }
    expect(DEFAULT_THEME_PROFILE.preset).toBe('vesper');
  });
});