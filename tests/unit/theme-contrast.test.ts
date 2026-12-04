import { afterEach, describe, expect, it } from 'vitest';

import { COLOR_PRESET_IDS, colorPresetById } from '../../src/shared/color-filter-presets';
import { applyAppFontColor } from '../../src/renderer/theme/font-color-preferences';
import {
  DEFAULT_CUSTOM_THEME,
  type CustomTheme,
} from '../../src/renderer/theme/custom-theme';
import {
  CONTRAST_MAX,
  CONTRAST_MIN,
  normalizeContrast,
} from '../../src/renderer/theme/contrast-preferences';
import { contrastRatio } from '../../src/renderer/theme/theme-color-math';
import {
  resolveEffectiveThemeTokens,
  type EffectiveThemeTokenResult,
} from '../../src/renderer/theme/theme-composition';
import {
  DEFAULT_THEME_PROFILE,
  THEME_PROFILE_IDS,
  THEME_PROFILE_PRESETS,
  THEME_PROFILE_VERSION,
  type ThemeProfile,
  type ThemeProfileId,
} from '../../src/renderer/theme/theme-profiles';
import type { ResolvedTheme } from '../../src/renderer/theme/theme-preferences';

function customThemeOf(mode: ResolvedTheme, overrides: CustomTheme['dark']): CustomTheme {
  return {
    version: 1,
    light: mode === 'light' ? overrides : {},
    dark: mode === 'dark' ? overrides : {},
  };
}

function compose(
  resolved: ResolvedTheme,
  options: {
    contrast?: number;
    customTheme?: CustomTheme;
    themeProfile?: ThemeProfile;
  } = {},
): EffectiveThemeTokenResult {
  return resolveEffectiveThemeTokens({
    themeProfile: options.themeProfile ?? DEFAULT_THEME_PROFILE,
    customTheme: options.customTheme ?? DEFAULT_CUSTOM_THEME,
    resolved,
    contrast: options.contrast,
  });
}

function token(result: EffectiveThemeTokenResult, name: string): string {
  const value = result.tokens[name as keyof typeof result.tokens];
  if (value === undefined) throw new Error(`missing token ${name}`);
  return value;
}

function installDocumentStub() {
  const values = new Map<string, string>();
  const style = {
    setProperty: (name: string, value: string) => values.set(name, value),
    removeProperty: (name: string) => values.delete(name),
  };
  const previous = (globalThis as { document?: Document }).document;
  (globalThis as { document?: Document }).document = {
    documentElement: { style },
  } as unknown as Document;
  return {
    values,
    restore: () => {
      if (previous === undefined) delete (globalThis as { document?: Document }).document;
      else (globalThis as { document?: Document }).document = previous;
    },
  };
}

afterEach(() => {
  delete (globalThis as { document?: Document }).document;
});

describe('contrast calibration composition (2.5.3)', () => {
  it('is a strict colour-for-colour identity at contrast 50', () => {
    for (const id of THEME_PROFILE_IDS) {
      const themeProfile: ThemeProfile = {
        version: THEME_PROFILE_VERSION,
        preset: id,
        overrides: {},
      };
      for (const mode of ['dark', 'light'] as const) {
        const withoutContrast = compose(mode, { themeProfile });
        const withContrast = compose(mode, { themeProfile, contrast: 50 });
        expect(withContrast.tokens, `${id}/${mode}`).toEqual(withoutContrast.tokens);
        expect(withContrast.accentHex).toBe(withoutContrast.accentHex);
      }
    }
  });

  it('is still an identity at 50 when custom seeds and derived tokens are present', () => {
    for (const mode of ['dark', 'light'] as const) {
      const customTheme = customThemeOf(mode, {
        '--ui-surface-canvas': '#101820',
        '--ui-content-primary': '#e0e0e0',
        '--ui-action-accent': '#00ffaa',
        '--ui-status-danger': '#ff5500',
      });
      const withoutContrast = compose(mode, { customTheme });
      const withContrast = compose(mode, { customTheme, contrast: 50 });
      expect(withContrast.tokens).toEqual(withoutContrast.tokens);
      expect(withContrast.accentHex).toBe('#00ffaa');
    }
  });

  it('clamps bounds and snaps arbitrary values to the 5-point grid', () => {
    const zero = compose('dark', { contrast: 0 });
    expect(compose('dark', { contrast: -40 })).toEqual(zero);
    expect(compose('dark', { contrast: CONTRAST_MIN })).toEqual(zero);

    const hundred = compose('dark', { contrast: 100 });
    expect(compose('dark', { contrast: 140 })).toEqual(hundred);
    expect(compose('dark', { contrast: CONTRAST_MAX })).toEqual(hundred);

    expect(compose('dark', { contrast: 37 })).toEqual(
      compose('dark', { contrast: normalizeContrast(37) }),
    );
    expect(normalizeContrast(37)).toBe(35);
  });

  it('moves text, surface and divider contrast monotonically with the setting', () => {
    const metrics = [
      (tokens: EffectiveThemeTokenResult) =>
        contrastRatio(token(tokens, '--ui-content-primary'), token(tokens, '--ui-surface-canvas')),
      (tokens: EffectiveThemeTokenResult) =>
        contrastRatio(token(tokens, '--ui-content-tertiary'), token(tokens, '--ui-surface-canvas')),
      (tokens: EffectiveThemeTokenResult) =>
        contrastRatio(token(tokens, '--ui-surface-raised'), token(tokens, '--ui-surface-canvas')),
      (tokens: EffectiveThemeTokenResult) =>
        contrastRatio(token(tokens, '--ui-border-divider'), token(tokens, '--ui-surface-canvas')),
    ];
    const stops = [0, 25, 50, 75, 100] as const;

    for (const id of ['super', 'nord', 'vesper'] as ThemeProfileId[]) {
      const themeProfile: ThemeProfile = {
        version: THEME_PROFILE_VERSION,
        preset: id,
        overrides: {},
      };
      for (const mode of ['dark', 'light'] as const) {
        const composed = stops.map((contrast) =>
          compose(mode, { themeProfile, contrast }),
        );
        for (const metric of metrics) {
          for (let index = 1; index < composed.length; index += 1) {
            const previous = metric(composed[index - 1]!);
            const current = metric(composed[index]!);
            expect(
              current,
              `${id}/${mode} stop ${stops[index]} vs ${stops[index - 1]}`,
            ).toBeGreaterThanOrEqual(previous - 0.05);
          }
          // And the direction is real: max contrast is not below standard.
          expect(metric(composed[4]!)).toBeGreaterThanOrEqual(metric(composed[2]!) - 0.02);
        }
      }
    }
  });

  it('strengthens the ladder above 50 and softens it below 50 for super', () => {
    // Explicit preset: the product default is Vesper since 2.5.5, but this
    // calibration assertion is about the legacy Super palette specifically.
    const superProfile: ThemeProfile = {
      version: THEME_PROFILE_VERSION,
      preset: 'super',
      overrides: {},
    };
    const base = compose('dark', { themeProfile: superProfile, contrast: 50 });
    const high = compose('dark', { themeProfile: superProfile, contrast: 100 });
    const soft = compose('dark', { themeProfile: superProfile, contrast: 0 });
    const raised = (tokens: EffectiveThemeTokenResult) =>
      contrastRatio(token(tokens, '--ui-surface-raised'), token(tokens, '--ui-surface-canvas'));
    const ink = (tokens: EffectiveThemeTokenResult) =>
      contrastRatio(token(tokens, '--ui-content-primary'), token(tokens, '--ui-surface-canvas'));

    expect(raised(high)).toBeGreaterThan(raised(base));
    expect(raised(soft)).toBeLessThan(raised(base));
    expect(ink(high)).toBeGreaterThan(ink(base));
    expect(ink(soft)).toBeLessThan(ink(base));
    // Soft calibration must not break AA for primary/secondary text.
    expect(ink(soft)).toBeGreaterThanOrEqual(4.5);
    expect(
      contrastRatio(token(soft, '--ui-content-secondary'), token(soft, '--ui-surface-canvas')),
    ).toBeGreaterThanOrEqual(4.5);
  });

  it('expands a background seed into the derived surface family', () => {
    const base = compose('dark');
    const seeded = { ...DEFAULT_THEME_PROFILE };
    const composed = compose('dark', {
      customTheme: customThemeOf('dark', { '--ui-surface-canvas': '#101820' }),
      themeProfile: seeded,
    });
    expect(token(composed, '--ui-surface-canvas')).toBe('#101820');
    for (const derived of [
      '--ui-surface-pane',
      '--ui-surface-raised',
      '--ui-surface-raised-subtle',
      '--ui-surface-overlay',
      '--ui-surface-hover',
      '--ui-surface-pressed',
      '--ui-border-divider',
    ]) {
      expect(token(composed, derived), derived).toMatch(/^#[0-9a-f]{6}$/iu);
      expect(token(composed, derived), derived).not.toBe(token(base, derived));
    }
  });

  it('expands a foreground seed into secondary/tertiary/disabled ink', () => {
    const composed = compose('dark', {
      customTheme: customThemeOf('dark', { '--ui-content-primary': '#e0e0e0' }),
    });
    expect(token(composed, '--ui-content-primary')).toBe('#e0e0e0');
    expect(token(composed, '--ui-content-secondary')).toMatch(/^#[0-9a-f]{6}$/iu);
    expect(token(composed, '--ui-content-tertiary')).toMatch(/^#[0-9a-f]{6}$/iu);
    expect(token(composed, '--ui-content-disabled')).toMatch(/^#[0-9a-f]{6}$/iu);
  });

  it('lets the 7 advanced overrides win over seed-derived siblings', () => {
    const composed = compose('dark', {
      customTheme: customThemeOf('dark', {
        '--ui-surface-canvas': '#101820',
        '--ui-surface-pane': '#123456',
        '--ui-content-primary': '#e0e0e0',
        '--ui-content-secondary': '#00ff00',
      }),
    });
    expect(token(composed, '--ui-surface-pane')).toBe('#123456');
    expect(token(composed, '--ui-content-secondary')).toBe('#00ff00');

    const profileOverride = compose('dark', {
      themeProfile: {
        version: THEME_PROFILE_VERSION,
        preset: 'super',
        overrides: { '--ui-surface-raised': '#abcdef' },
      },
      customTheme: customThemeOf('dark', { '--ui-surface-canvas': '#101820' }),
    });
    expect(token(profileOverride, '--ui-surface-raised')).toBe('#abcdef');
  });

  it('keeps accent derivation recomputed after the contrast pass', () => {
    const composed = compose('dark', {
      contrast: 100,
      customTheme: customThemeOf('dark', { '--ui-action-accent': '#00ffaa' }),
    });
    expect(composed.accentHex).toBe('#00ffaa');
    expect(token(composed, '--ui-action-accent')).toBe('#00ffaa');
    expect(token(composed, '--ui-surface-selected')).toBe(
      'color-mix(in srgb, var(--ui-action-accent) 14%, transparent)',
    );
    expect(token(composed, '--ui-content-accent')).toBe(
      'color-mix(in srgb, var(--ui-action-accent) 55%, white)',
    );
    expect(token(composed, '--ui-border-focus')).toBe(
      'color-mix(in srgb, var(--ui-action-accent) 72%, transparent)',
    );
    expect(token(composed, '--ui-action-accent-hover')).toBe(
      'color-mix(in srgb, var(--ui-action-accent) 86%, white)',
    );
  });

  it('calibrates seed-derived surfaces too at higher contrast', () => {
    const at50 = compose('dark', {
      contrast: 50,
      customTheme: customThemeOf('dark', { '--ui-surface-canvas': '#101820' }),
    });
    const at100 = compose('dark', {
      contrast: 100,
      customTheme: customThemeOf('dark', { '--ui-surface-canvas': '#101820' }),
    });
    expect(token(at100, '--ui-surface-raised')).not.toBe(token(at50, '--ui-surface-raised'));
    expect(
      contrastRatio(token(at100, '--ui-surface-raised'), token(at100, '--ui-surface-canvas')),
    ).toBeGreaterThanOrEqual(
      contrastRatio(token(at50, '--ui-surface-raised'), token(at50, '--ui-surface-canvas')),
    );
  });

  it('never strips alpha from custom eight-digit colours during calibration', () => {
    const composed = compose('dark', {
      contrast: 100,
      customTheme: customThemeOf('dark', {
        '--ui-border-divider': '#11223380',
        '--ui-surface-scrim': '#000000cc',
      }),
    });
    expect(token(composed, '--ui-border-divider')).toBe('#11223380');
    expect(token(composed, '--ui-surface-scrim')).toBe('#000000cc');
  });

  it('feeds the font-colour layer with the calibrated primary/secondary/tertiary', () => {
    const dom = installDocumentStub();
    try {
      const composed = compose('dark', { contrast: 75 });
      const base = {
        primary: token(composed, '--ui-content-primary'),
        secondary: token(composed, '--ui-content-secondary'),
        tertiary: token(composed, '--ui-content-tertiary'),
      };

      // ThemeProvider applies the font-colour preference *after* composition:
      // 'auto' must land the calibrated values unchanged.
      applyAppFontColor('auto', 'dark', base);
      expect(dom.values.get('--ui-content-primary')).toBe(base.primary);
      expect(dom.values.get('--ui-content-secondary')).toBe(base.secondary);
      expect(dom.values.get('--ui-content-tertiary')).toBe(base.tertiary);

      // A colour preset mixes the calibrated ink instead of replacing it
      // outright, so theme contrast survives the font-colour layer.
      const presetId = COLOR_PRESET_IDS[0]!;
      const preset = colorPresetById(presetId)!;
      applyAppFontColor(presetId, 'dark', base);
      expect(dom.values.get('--ui-content-primary')).toContain(preset.swatch);
      expect(dom.values.get('--ui-content-primary')).toContain(base.primary);
    } finally {
      dom.restore();
    }
  });

  it('produces the same legacy super palette per mode as before the upgrade', () => {
    // Explicit preset: DEFAULT_THEME_PROFILE is Vesper since 2.5.5.
    const superProfile: ThemeProfile = {
      version: THEME_PROFILE_VERSION,
      preset: 'super',
      overrides: {},
    };
    const dark = compose('dark', { themeProfile: superProfile });
    const light = compose('light', { themeProfile: superProfile });
    expect(token(dark, '--ui-surface-canvas')).toBe('#202124');
    expect(token(light, '--ui-surface-canvas')).toBe('#f4f5f7');
    expect(token(dark, '--ui-action-accent')).toBe(
      THEME_PROFILE_PRESETS.super.tokens.dark['--ui-action-accent'],
    );
    expect(token(light, '--ui-action-accent')).toBe(
      THEME_PROFILE_PRESETS.super.tokens.light['--ui-action-accent'],
    );
  });
});