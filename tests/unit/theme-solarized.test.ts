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
 * 2.5.7 regression: Solarized (日光) dark after two failed attempts.
 *
 * 2.5.4 tinted the interactive layers with the blue accent (#084058 family) —
 * the "ghost blue" selection bug. 2.5.5 restored the classic base03/base02 ramp
 * (#002B36 canvas / #073642 pane), but that chromatic deep teal still washed
 * the entire workspace cyan-blue, which the user rejected: "classic Solarized
 * is teal" is not a valid reason to keep a chromatic surface mass.
 *
 * 2.5.7 keeps the preset's identity in its *accent family* (Solarized blue
 * #268BD2) and its cream-derived warm ink, while the surface ladder becomes
 * warm-neutral charcoal. These tests lock:
 *   · canvas in the neutral charcoal band, chroma <= 4;
 *   · every surface/border token low-chroma and warm/neutral (r >= g >= b), so
 *     no cyan, blue or purple large surface can be composed from them;
 *   · Solarized blue still present and identifiable for emphasis;
 *   · readable warm-gray ink;
 *   · light Solarized (cream paper) and the other 12 presets unchanged;
 *   · 13 presets x 45 tokens and the strict v3 schema intact.
 */

const SOLARIZED_DARK = THEME_PROFILE_PRESETS.solarized.tokens.dark;
const SOLARIZED_LIGHT = THEME_PROFILE_PRESETS.solarized.tokens.light;
const SOLARIZED_SEED = THEME_PROFILE_SEEDS.solarized;

const SURFACE_TOKENS = [
  '--ui-surface-canvas',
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

const INK_TOKENS = [
  '--ui-content-primary',
  '--ui-content-secondary',
  '--ui-content-tertiary',
  '--ui-content-disabled',
] as const;

/** Surface chroma ceiling: everything stays a low-chroma charcoal gray. */
const MAX_SURFACE_CHROMA = 8;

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

/** Green cast: how far green runs ahead of red (cyan/teal direction). */
function greenCastOf(hex: string): number {
  const { r, g } = rgbOf(hex);
  return g - r;
}

/** HSV hue in degrees (0..360). */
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

/** Snap a token to its value for readable assertions. */
function token(name: keyof typeof SOLARIZED_DARK): string {
  const value = SOLARIZED_DARK[name];
  if (value === undefined) throw new Error(`missing token ${name}`);
  return value;
}

describe('Solarized dark neutral charcoal (2.5.7)', () => {
  it('uses a neutral charcoal canvas instead of the classic teal base03', () => {
    const canvas = token('--ui-surface-canvas');
    const { r, g, b } = rgbOf(canvas);
    // The user-approved band is #1b1b1b–#202020: accept a channel window
    // around it (0x18–0x24) as long as the colour stays near-neutral.
    for (const [channel, value] of [['r', r], ['g', g], ['b', b]] as const) {
      expect(value, `canvas ${channel} ${canvas}`).toBeGreaterThanOrEqual(0x18);
      expect(value, `canvas ${channel} ${canvas}`).toBeLessThanOrEqual(0x24);
    }
    expect(chromaOf(canvas), `canvas chroma ${canvas}`).toBeLessThanOrEqual(4);
    // No teal canvas: red is never behind the other channels.
    expect(greenCastOf(canvas), `canvas green cast ${canvas}`).toBeLessThanOrEqual(0);
    expect(blueCastOf(canvas), `canvas blue cast ${canvas}`).toBeLessThanOrEqual(0);
    // The old classic-ramp surface values must be gone from the dark variant.
    expect(canvas).not.toBe('#002b36');
    expect(token('--ui-surface-pane')).not.toBe('#073642');
  });

  it('keeps every dark surface and border a warm/neutral low-chroma gray', () => {
    for (const name of [...SURFACE_TOKENS, ...BORDER_TOKENS]) {
      const value = token(name);
      // Low chroma: no saturated teal/blue/purple blocks anywhere. The old
      // accent-tinted selection was 80 units of chroma, the 2.5.5 teal ladder
      // was ~40; the neutral charcoal ladder stays under 10.
      expect(chromaOf(value), `${name} chroma ${value}`).toBeLessThanOrEqual(
        MAX_SURFACE_CHROMA,
      );
      // Warm/neutral ordering r >= g >= b: the blue channel can never be the
      // dominant one, so a cyan/blue/purple cast is impossible by construction.
      const { r, g, b } = rgbOf(value);
      expect(r, `${name} r>=g ${value}`).toBeGreaterThanOrEqual(g);
      expect(g, `${name} g>=b ${value}`).toBeGreaterThanOrEqual(b);
      expect(blueCastOf(value), `${name} blue cast ${value}`).toBeLessThanOrEqual(0);
      expect(greenCastOf(value), `${name} green cast ${value}`).toBeLessThanOrEqual(0);
      // Preserve the subtle Solarized-link hue: still in the warm half of the
      // wheel rather than a cold blue-violet.
      if (chromaOf(value) > 2) {
        expect(hueOf(value), `${name} hue ${value}`).toBeLessThanOrEqual(90);
      }
    }

    // The old offender, the teal selection block, is replaced by a charcoal
    // step that still reads as a separate layer above raised.
    const selected = token('--ui-surface-selected');
    expect(chromaOf(selected), `selected chroma ${selected}`).toBeLessThanOrEqual(6);
    expect(
      contrastRatio(selected, token('--ui-surface-raised')),
      'selected vs raised',
    ).toBeGreaterThanOrEqual(1.1);
  });

  it('keeps the Solarized blue accent family so the preset stays recognisable', () => {
    const accent = token('--ui-action-accent');
    // The classic Solarized blue is the identity colour of the preset.
    expect(accent).toBe('#268bd2');
    expect(accent).toBe(SOLARIZED_SEED.dark.accent.toLowerCase());
    expect(hueOf(accent), `accent hue ${accent}`).toBeGreaterThanOrEqual(195);
    expect(hueOf(accent), `accent hue ${accent}`).toBeLessThanOrEqual(215);
    expect(chromaOf(accent), `accent chroma ${accent}`).toBeGreaterThanOrEqual(120);

    // Hover/pressed/content/focus stay in the same Solarized blue family.
    for (const name of [
      '--ui-action-accent-hover',
      '--ui-action-accent-pressed',
      '--ui-content-accent',
      '--ui-border-focus',
      '--ui-border-selection',
    ] as const) {
      const value = token(name);
      expect(hueOf(value), `${name} hue ${value}`).toBeGreaterThanOrEqual(190);
      expect(hueOf(value), `${name} hue ${value}`).toBeLessThanOrEqual(220);
    }

    // Emphasis text remains readable on the charcoal canvas.
    expect(
      contrastRatio(token('--ui-content-accent'), token('--ui-surface-canvas')),
      'accent content vs canvas',
    ).toBeGreaterThanOrEqual(4.5);
    // Text on the accent button stays readable.
    expect(
      contrastRatio(token('--ui-content-on-accent'), accent),
      'on-accent',
    ).toBeGreaterThanOrEqual(4.5);
  });

  it('keeps a readable warm-gray ink ladder on the charcoal canvas', () => {
    const canvas = token('--ui-surface-canvas');
    expect(token('--ui-content-primary')).toBe('#d6d2c6');
    expect(token('--ui-content-primary')).toBe(SOLARIZED_SEED.dark.foreground.toLowerCase());

    for (const name of INK_TOKENS) {
      const value = token(name);
      const { r, g, b } = rgbOf(value);
      // Warm-gray / neutral ink, never cyan-tinted text.
      expect(r, `${name} r>=g ${value}`).toBeGreaterThanOrEqual(g);
      expect(g, `${name} g>=b ${value}`).toBeGreaterThanOrEqual(b);
      expect(chromaOf(value), `${name} chroma ${value}`).toBeLessThanOrEqual(24);
      expect(blueCastOf(value), `${name} blue cast ${value}`).toBeLessThanOrEqual(0);
    }

    expect(contrastRatio(token('--ui-content-primary'), canvas)).toBeGreaterThanOrEqual(4.5);
    expect(contrastRatio(token('--ui-content-secondary'), canvas)).toBeGreaterThanOrEqual(4.5);
    expect(contrastRatio(token('--ui-content-tertiary'), canvas)).toBeGreaterThanOrEqual(3);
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