import { describe, expect, it } from 'vitest';

import {
  CUSTOM_THEME_COLOR_TOKENS,
} from '../../src/renderer/theme/custom-theme';
import {
  contrastRatio,
} from '../../src/renderer/theme/theme-color-math';
import {
  DEFAULT_THEME_PROFILE,
  THEME_PROFILE_IDS,
  THEME_PROFILE_LABEL_KEYS,
  THEME_PROFILE_PREF_KEY,
  THEME_PROFILE_PRESETS,
  THEME_PROFILE_SEEDS,
  THEME_PROFILE_VERSION,
  loadThemeProfile,
  parseThemeProfile,
  saveThemeProfile,
  themeProfileSchema,
  themeTokensFromSeed,
  type ThemeProfileId,
  type ThemeProfileTokenMap,
} from '../../src/renderer/theme/theme-profiles';

const HEX_ONLY = /^#[0-9a-f]{6}$/iu;
const HEX_WITH_ALPHA = /^#[0-9a-f]{6}(?:[0-9a-f]{2})?$/iu;

const EXPANDED_PRESET_IDS: readonly ThemeProfileId[] = [
  'catppuccin',
  'dracula',
  'everforest',
  'gruvbox-material',
  'monokai',
  'nord',
  'one-dark-pro',
  'neon-nightfall',
  'solarized',
  'vesper',
];

function tokensOf(id: ThemeProfileId, mode: 'dark' | 'light'): ThemeProfileTokenMap {
  return THEME_PROFILE_PRESETS[id].tokens[mode];
}

describe('theme preset factory (2.5.3)', () => {
  it('gives every preset a bilingual label key and a three-colour seed', () => {
    for (const id of THEME_PROFILE_IDS) {
      expect(THEME_PROFILE_LABEL_KEYS[id]).toMatch(/^settings\.themeProfile/);
      const seeds = THEME_PROFILE_SEEDS[id];
      for (const mode of ['dark', 'light'] as const) {
        const seed = seeds[mode];
        expect(seed.background).toMatch(HEX_ONLY);
        expect(seed.foreground).toMatch(HEX_ONLY);
        expect(seed.accent).toMatch(HEX_ONLY);
      }
    }
  });

  it('derives the 10 expanded presets from their seed through the shared factory', () => {
    for (const id of EXPANDED_PRESET_IDS) {
      for (const mode of ['dark', 'light'] as const) {
        // Solarized dark is the one documented exception (2.5.5): its surface
        // ladder is hand-authored from the classic Solarized ramp so the
        // interactive surfaces are not tinted with the blue accent. The
        // dedicated regression lives in theme-solarized.test.ts.
        if (id === 'solarized' && mode === 'dark') continue;
        const derived = themeTokensFromSeed(THEME_PROFILE_SEEDS[id][mode], mode);
        expect(derived).toEqual(THEME_PROFILE_PRESETS[id].tokens[mode]);
      }
    }
  });

  it('emits the complete 45-token palette as bounded hex colours', () => {
    for (const id of THEME_PROFILE_IDS) {
      for (const mode of ['dark', 'light'] as const) {
        const tokens = tokensOf(id, mode);
        expect(Object.keys(tokens).sort()).toEqual(
          [...CUSTOM_THEME_COLOR_TOKENS].sort(),
        );
        for (const token of CUSTOM_THEME_COLOR_TOKENS) {
          const value = tokens[token];
          expect(value, `${id}/${mode} ${token}`).toMatch(HEX_WITH_ALPHA);
        }
      }
    }
  });

  it('keeps the seed appearance: canvas/background/ink/action follow the seed', () => {
    for (const id of EXPANDED_PRESET_IDS) {
      for (const mode of ['dark', 'light'] as const) {
        const seed = THEME_PROFILE_SEEDS[id][mode];
        const tokens = tokensOf(id, mode);
        expect(tokens['--ui-surface-canvas']).toBe(seed.background.toLowerCase());
        expect(tokens['--ui-content-primary']).toBe(seed.foreground.toLowerCase());
        expect(tokens['--ui-action-accent']).toBe(seed.accent.toLowerCase());
      }
    }
  });

  it('meets WCAG AA for ink, status colours and accent content', () => {
    for (const id of EXPANDED_PRESET_IDS) {
      for (const mode of ['dark', 'light'] as const) {
        const tokens = tokensOf(id, mode);
        const canvas = tokens['--ui-surface-canvas'];

        expect(contrastRatio(tokens['--ui-content-primary'], canvas), `${id}/${mode} primary`).toBeGreaterThanOrEqual(4.5);
        expect(contrastRatio(tokens['--ui-content-secondary'], canvas), `${id}/${mode} secondary`).toBeGreaterThanOrEqual(4.5);
        expect(contrastRatio(tokens['--ui-content-tertiary'], canvas), `${id}/${mode} tertiary`).toBeGreaterThanOrEqual(3);
        expect(contrastRatio(tokens['--ui-content-accent'], canvas), `${id}/${mode} accent ink`).toBeGreaterThanOrEqual(4.5);

        // Text placed on the accent button must stay readable too.
        expect(
          contrastRatio(tokens['--ui-content-on-accent'], tokens['--ui-action-accent']),
          `${id}/${mode} on-accent`,
        ).toBeGreaterThanOrEqual(4.5);

        for (const [baseToken, surfaceToken, contentToken] of [
          ['--ui-status-info', '--ui-status-info-surface', '--ui-status-info-content'],
          ['--ui-status-success', '--ui-status-success-surface', '--ui-status-success-content'],
          ['--ui-status-warning', '--ui-status-warning-surface', '--ui-status-warning-content'],
          ['--ui-status-danger', '--ui-status-danger-surface', '--ui-status-danger-content'],
        ] as const) {
          expect(contrastRatio(tokens[baseToken], canvas), `${id}/${mode} ${baseToken}`).toBeGreaterThanOrEqual(3);
          expect(
            contrastRatio(tokens[contentToken], tokens[surfaceToken]),
            `${id}/${mode} ${contentToken}`,
          ).toBeGreaterThanOrEqual(4.5);
        }
      }
    }
  });

  it('builds a perceptible surface ladder and visible borders in both tones', () => {
    for (const id of EXPANDED_PRESET_IDS) {
      for (const mode of ['dark', 'light'] as const) {
        const tokens = tokensOf(id, mode);
        const canvas = tokens['--ui-surface-canvas'];
        const pane = tokens['--ui-surface-pane'];
        const raised = tokens['--ui-surface-raised'];
        const raisedSubtle = tokens['--ui-surface-raised-subtle'];

        // Dark themes lift every layer; light themes sink the pane and lift raised cards.
        expect(contrastRatio(pane, canvas), `${id}/${mode} pane`).toBeGreaterThanOrEqual(1.04);
        expect(contrastRatio(raised, canvas), `${id}/${mode} raised`).toBeGreaterThanOrEqual(1.01);
        expect(contrastRatio(raisedSubtle, canvas), `${id}/${mode} raised-subtle`).toBeGreaterThanOrEqual(1.01);
        expect(contrastRatio(tokens['--ui-border-divider'], canvas), `${id}/${mode} divider`).toBeGreaterThanOrEqual(1.2);
        expect(contrastRatio(tokens['--ui-border-control'], canvas), `${id}/${mode} control`).toBeGreaterThanOrEqual(1.4);
        expect(contrastRatio(tokens['--ui-surface-hover'], canvas), `${id}/${mode} hover`).toBeGreaterThanOrEqual(1.03);
        expect(contrastRatio(tokens['--ui-surface-pressed'], canvas), `${id}/${mode} pressed`).toBeGreaterThanOrEqual(1.05);
        expect(contrastRatio(tokens['--ui-surface-selected'], canvas), `${id}/${mode} selected`).toBeGreaterThanOrEqual(1.1);
      }
    }
  });

  it('accepts every preset id through the strict v3 profile schema', () => {
    for (const id of THEME_PROFILE_IDS) {
      const profile = parseThemeProfile({
        version: THEME_PROFILE_VERSION,
        preset: id,
        overrides: {},
      });
      expect(profile.preset).toBe(id);
      expect(profile.overrides).toEqual({});
    }

    for (const invalid of [
      { version: 3, preset: 'not-a-theme', overrides: {} },
      { version: 3, preset: 'vesper', overrides: {}, extra: true },
      { version: 3, preset: 'vesper', overrides: { '--ui-space-1': '4px' } },
    ]) {
      expect(themeProfileSchema.safeParse(invalid).success).toBe(false);
    }
    expect(parseThemeProfile({ version: 3, preset: 'not-a-theme', overrides: {} })).toEqual(
      DEFAULT_THEME_PROFILE,
    );
  });

  it('keeps the v2 → v3 migration working after the preset expansion', () => {
    expect(parseThemeProfile({ version: 2, preset: 'vscode-dark', overrides: {} })).toEqual({
      version: 3,
      preset: 'vscode',
      overrides: {},
    });
    expect(parseThemeProfile({ version: 2, preset: 'soft-light', overrides: {} }).preset).toBe('soft');
    expect(parseThemeProfile({ version: 2, preset: 'super-dark', overrides: {} }).preset).toBe('super');
    // Unknown legacy presets still fall back to the default theme.
    expect(parseThemeProfile({ version: 2, preset: 'mystery', overrides: {} }).preset).toBe('super');
  });

  it('round-trips a persisted v3 record that uses an expanded preset', () => {
    const memory = new Map<string, string>();
    const storage = {
      getItem: (key: string) => memory.get(key) ?? null,
      setItem: (key: string, value: string) => {
        memory.set(key, value);
      },
      removeItem: (key: string) => {
        memory.delete(key);
      },
    };
    saveThemeProfile(
      { version: THEME_PROFILE_VERSION, preset: 'vesper', overrides: {} },
      storage,
    );
    expect(loadThemeProfile(storage)).toEqual({
      version: THEME_PROFILE_VERSION,
      preset: 'vesper',
      overrides: {},
    });

    // A corrupt v3 record still falls back safely, never throwing.
    memory.set(THEME_PROFILE_PREF_KEY, JSON.stringify({ version: 3, preset: 'nope' }));
    expect(loadThemeProfile(storage)).toEqual(DEFAULT_THEME_PROFILE);
  });
});