import {
  ACCENT_PREF_KEY,
  DEFAULT_ACCENT_HEX,
  loadAccentPreferences,
} from './accent-preferences';
import {
  DEFAULT_CONTRAST,
  normalizeContrast,
} from './contrast-preferences';
import {
  CUSTOM_THEME_COLOR_TOKENS,
  saveCustomTheme,
  type CustomTheme,
  type CustomThemeColorToken,
} from './custom-theme';
import {
  contrastRatio,
  isHexColor,
  mixHexColors,
  normalizeHexColor,
  relativeLuminance,
  softenToward,
} from './theme-color-math';
import {
  deriveContentTokenOverrides,
  deriveSurfaceTokenOverrides,
  resolveThemeProfile,
  type ThemeProfile,
} from './theme-profiles';
import type { ResolvedTheme } from './theme-preferences';
import type { ThemePreferencesStorage } from './theme-preferences';

export type EffectiveThemeTokenResult = {
  readonly tokens: Partial<Record<CustomThemeColorToken, string>>;
  readonly accentHex: string;
};

const SURFACE_LADDER_TOKENS = [
  '--ui-surface-pane',
  '--ui-surface-raised',
  '--ui-surface-raised-subtle',
  '--ui-surface-overlay',
] as const;

const INTERACTIVE_SURFACE_TOKENS = [
  '--ui-surface-hover',
  '--ui-surface-pressed',
  '--ui-surface-selected',
  '--ui-surface-disabled',
] as const;

const TEXT_TOKENS = [
  '--ui-content-primary',
  '--ui-content-secondary',
  '--ui-content-tertiary',
  '--ui-content-disabled',
] as const;

const BORDER_TOKENS = [
  '--ui-border-divider',
  '--ui-border-subtle',
  '--ui-border-control',
  '--ui-border-focus',
  '--ui-border-selection',
] as const;

const STATUS_BASE_TOKENS = [
  '--ui-status-info',
  '--ui-status-success',
  '--ui-status-warning',
  '--ui-status-danger',
  '--ui-action-danger',
  '--ui-border-danger',
] as const;

const STATUS_SURFACE_TOKENS = [
  '--ui-status-info-surface',
  '--ui-status-success-surface',
  '--ui-status-warning-surface',
  '--ui-status-danger-surface',
] as const;

const STATUS_CONTENT_TOKENS = [
  '--ui-status-info-content',
  '--ui-status-success-content',
  '--ui-status-warning-content',
  '--ui-status-danger-content',
  '--ui-content-accent',
] as const;

const MIN_RATIO_BY_TEXT_TOKEN: Partial<Record<(typeof TEXT_TOKENS)[number], number>> = {
  '--ui-content-primary': 4.5,
  '--ui-content-secondary': 4.5,
  '--ui-content-tertiary': 3,
  '--ui-content-disabled': 1,
};

function recomputeDerivedColorTokens(
  tokens: Partial<Record<CustomThemeColorToken, string>>,
  custom: CustomTheme['dark'],
  resolved: ResolvedTheme,
) {
  const isDark = resolved === 'dark';
  const setDerived = (token: CustomThemeColorToken, value: string) => {
    if (custom[token] === undefined) tokens[token] = value;
  };

  if (custom['--ui-action-accent'] !== undefined) {
    setDerived(
      '--ui-surface-selected',
      isDark
        ? 'color-mix(in srgb, var(--ui-action-accent) 14%, transparent)'
        : 'color-mix(in srgb, var(--ui-action-accent) 18%, #ffffff)',
    );
    setDerived(
      '--ui-content-accent',
      isDark
        ? 'color-mix(in srgb, var(--ui-action-accent) 55%, white)'
        : 'color-mix(in srgb, var(--ui-action-accent) 68%, black)',
    );
    setDerived(
      '--ui-border-focus',
      isDark
        ? 'color-mix(in srgb, var(--ui-action-accent) 72%, transparent)'
        : 'color-mix(in srgb, var(--ui-action-accent) 58%, transparent)',
    );
    setDerived('--ui-border-selection', 'var(--ui-action-accent)');
    setDerived(
      '--ui-action-accent-hover',
      isDark
        ? 'color-mix(in srgb, var(--ui-action-accent) 86%, white)'
        : 'color-mix(in srgb, var(--ui-action-accent) 86%, black)',
    );
    setDerived(
      '--ui-action-accent-pressed',
      'color-mix(in srgb, var(--ui-action-accent) 78%, black)',
    );
    setDerived(
      '--ui-action-accent-soft',
      isDark
        ? 'color-mix(in srgb, var(--ui-action-accent) 14%, transparent)'
        : 'color-mix(in srgb, var(--ui-action-accent) 18%, #ffffff)',
    );
  }

  if (custom['--ui-status-danger'] !== undefined) {
    setDerived('--ui-border-danger', isDark
      ? 'color-mix(in srgb, var(--ui-status-danger) 58%, var(--ui-border-divider))'
      : 'color-mix(in srgb, var(--ui-status-danger) 50%, var(--ui-border-divider))');
    setDerived('--ui-action-danger', 'var(--ui-status-danger)');
    setDerived(
      '--ui-action-danger-hover',
      isDark
        ? 'color-mix(in srgb, var(--ui-status-danger) 82%, white)'
        : 'color-mix(in srgb, var(--ui-status-danger) 82%, black)',
    );
    setDerived(
      '--ui-status-danger-surface',
      isDark
        ? 'color-mix(in srgb, var(--ui-status-danger) 14%, var(--ui-surface-raised))'
        : 'color-mix(in srgb, var(--ui-status-danger) 10%, var(--ui-surface-raised))',
    );
    setDerived(
      '--ui-status-danger-content',
      isDark
        ? 'color-mix(in srgb, var(--ui-status-danger) 74%, white)'
        : 'color-mix(in srgb, var(--ui-status-danger) 62%, black)',
    );
  }
}

/**
 * Expand a user-chosen background/foreground seed into its sibling tokens.
 * Only tokens the user did not override explicitly (neither in the custom
 * theme nor in the persisted profile overrides) are filled, so the 7
 * advanced per-token overrides always win over the seed.
 */
function recomputeSeedColorTokens(
  tokens: Partial<Record<CustomThemeColorToken, string>>,
  custom: CustomTheme['dark'],
  profileOverrides: ThemeProfile['overrides'],
  resolved: ResolvedTheme,
) {
  const isExplicit = (token: CustomThemeColorToken) =>
    custom[token] !== undefined || profileOverrides[token] !== undefined;
  const setDerived = (token: CustomThemeColorToken, value: string) => {
    if (!isExplicit(token)) tokens[token] = value;
  };

  const backgroundSeed = custom['--ui-surface-canvas'];
  if (backgroundSeed !== undefined && isHexColor(backgroundSeed)) {
    const foreground =
      custom['--ui-content-primary'] ??
      tokens['--ui-content-primary'] ??
      (resolved === 'dark' ? '#ffffff' : '#000000');
    const derived = deriveSurfaceTokenOverrides(backgroundSeed, foreground, resolved);
    for (const [token, value] of Object.entries(derived)) {
      if (value !== undefined) setDerived(token as CustomThemeColorToken, value);
    }
  }

  const foregroundSeed = custom['--ui-content-primary'];
  if (foregroundSeed !== undefined && isHexColor(foregroundSeed)) {
    const background =
      custom['--ui-surface-canvas'] ??
      tokens['--ui-surface-canvas'] ??
      (resolved === 'dark' ? '#111111' : '#ffffff');
    const derived = deriveContentTokenOverrides(foregroundSeed, background, resolved);
    for (const [token, value] of Object.entries(derived)) {
      if (value !== undefined) setDerived(token as CustomThemeColorToken, value);
    }
  }
}

function calibrateHexToken(
  tokens: Partial<Record<CustomThemeColorToken, string>>,
  token: CustomThemeColorToken,
  transform: (value: string, canvas: string) => string,
  canvas: string,
): void {
  const value = tokens[token];
  // Only opaque six-digit values are calibrated: alpha-carrying custom
  // colours (e.g. `#rrggbbaa` scrims) must keep their transparency.
  if (value === undefined || !/^#[0-9a-f]{6}$/iu.test(value.trim())) return;
  tokens[token] = transform(normalizeHexColor(value), canvas);
}

/**
 * Contrast calibration (composition step 3):
 *
 * presets/custom colours → contrast calibration → derived token recompute.
 *
 * `contrast === 50` is a strict identity transform: no token is touched, so
 * the 2.5.2 appearance is preserved colour-for-colour. Values above 50 grow
 * the surface ladder, strengthen ink and borders; values below 50 pull layers
 * and borders toward the canvas and soften the harshest pure white/black ink.
 */
function calibrateTokensForContrast(
  tokens: Partial<Record<CustomThemeColorToken, string>>,
  contrast: number,
  resolved: ResolvedTheme,
): void {
  const normalized = normalizeContrast(contrast);
  if (normalized === DEFAULT_CONTRAST) return;
  const canvas = tokens['--ui-surface-canvas'];
  if (canvas === undefined || !isHexColor(canvas)) return;
  const canvasHex = normalizeHexColor(canvas);
  const isDark = resolved === 'dark';
  const away = isDark ? '#ffffff' : '#000000';

  if (normalized > DEFAULT_CONTRAST) {
    const boost = (normalized - DEFAULT_CONTRAST) / (100 - DEFAULT_CONTRAST);

    for (const token of SURFACE_LADDER_TOKENS) {
      calibrateHexToken(tokens, token, (value) => {
        const direction =
          relativeLuminance(value) >= relativeLuminance(canvasHex) ? '#ffffff' : '#000000';
        const next = mixHexColors(value, direction, boost * 0.5);
        return contrastRatio(next, canvasHex) >= contrastRatio(value, canvasHex)
          ? next
          : value;
      }, canvasHex);
    }

    for (const token of INTERACTIVE_SURFACE_TOKENS) {
      calibrateHexToken(tokens, token, (value) => {
        const base = mixHexColors(value, away, boost * 0.35);
        return contrastRatio(base, canvasHex) >= contrastRatio(value, canvasHex)
          ? base
          : value;
      }, canvasHex);
    }

    for (const token of TEXT_TOKENS) {
      calibrateHexToken(tokens, token, (value) => {
        const next = mixHexColors(value, away, boost * 0.35);
        return contrastRatio(next, canvasHex) >= contrastRatio(value, canvasHex)
          ? next
          : value;
      }, canvasHex);
    }

    for (const token of BORDER_TOKENS) {
      calibrateHexToken(tokens, token, (value) =>
        mixHexColors(value, away, boost * 0.4), canvasHex);
    }

    for (const token of STATUS_BASE_TOKENS) {
      calibrateHexToken(tokens, token, (value) =>
        mixHexColors(value, away, boost * 0.2), canvasHex);
    }
    for (const token of STATUS_SURFACE_TOKENS) {
      calibrateHexToken(tokens, token, (value) =>
        mixHexColors(value, away, boost * 0.15), canvasHex);
    }
    for (const token of STATUS_CONTENT_TOKENS) {
      calibrateHexToken(tokens, token, (value) =>
        mixHexColors(value, away, boost * 0.25), canvasHex);
    }
    return;
  }

  const soften = (DEFAULT_CONTRAST - normalized) / DEFAULT_CONTRAST;

  for (const token of SURFACE_LADDER_TOKENS) {
    calibrateHexToken(tokens, token, (value) =>
      softenToward(value, canvasHex, soften * 0.6, 1.02), canvasHex);
  }

  for (const token of INTERACTIVE_SURFACE_TOKENS) {
    calibrateHexToken(tokens, token, (value) =>
      softenToward(value, canvasHex, soften * 0.5, 1.02), canvasHex);
  }

  for (const token of TEXT_TOKENS) {
    const minRatio = MIN_RATIO_BY_TEXT_TOKEN[token] ?? 1;
    calibrateHexToken(tokens, token, (value) =>
      softenToward(value, canvasHex, soften * 0.4, minRatio), canvasHex);
  }

  for (const token of BORDER_TOKENS) {
    calibrateHexToken(tokens, token, (value) =>
      softenToward(value, canvasHex, soften * 0.55, 1.05), canvasHex);
  }

  for (const token of STATUS_BASE_TOKENS) {
    calibrateHexToken(tokens, token, (value) =>
      softenToward(value, canvasHex, soften * 0.2, 2.5), canvasHex);
  }
  for (const token of STATUS_SURFACE_TOKENS) {
    calibrateHexToken(tokens, token, (value) =>
      softenToward(value, canvasHex, soften * 0.3, 1.03), canvasHex);
  }
  for (const token of STATUS_CONTENT_TOKENS) {
    calibrateHexToken(tokens, token, (value) =>
      softenToward(value, canvasHex, soften * 0.25, 4.5), canvasHex);
  }
}

/**
 * Compose the host profile for the resolved mode and the mode-specific custom
 * overrides in one deterministic order:
 *
 * 1. preset base tokens (profile overrides applied);
 * 2. custom overrides (and seed expansion for background/foreground seeds);
 * 3. contrast calibration (identity at 50);
 * 4. derived token recompute (accent/danger `color-mix` references).
 *
 * Keeping this pure makes the precedence contract testable without mounting
 * React or relying on effects. The accent color is an ordinary theme token in
 * this model: the profile ships one per tone variant and the custom-theme
 * layer may override it — there is no separate accent preference anymore.
 */
export function resolveEffectiveThemeTokens(input: {
  readonly themeProfile: ThemeProfile;
  readonly customTheme: CustomTheme;
  readonly resolved: ResolvedTheme;
  readonly contrast?: number;
}): EffectiveThemeTokenResult {
  const profile = resolveThemeProfile(input.themeProfile, input.resolved);
  const tokens: Partial<Record<CustomThemeColorToken, string>> = {};
  const setToken = (token: string, value: string) => {
    if (CUSTOM_THEME_COLOR_TOKENS.includes(token as CustomThemeColorToken)) {
      tokens[token as CustomThemeColorToken] = value;
    }
  };

  for (const [token, value] of Object.entries(profile.tokens)) {
    setToken(token, value);
  }

  const custom = input.customTheme[input.resolved];
  for (const [token, value] of Object.entries(custom)) {
    if (value !== undefined) setToken(token, value);
  }

  recomputeSeedColorTokens(
    tokens,
    custom,
    input.themeProfile.overrides ?? {},
    input.resolved,
  );

  calibrateTokensForContrast(
    tokens,
    normalizeContrast(input.contrast ?? DEFAULT_CONTRAST),
    input.resolved,
  );

  recomputeDerivedColorTokens(tokens, custom, input.resolved);

  // The effective accent is the composed --ui-action-accent (custom override
  // wins over the profile's built-in tone variant).
  const accentHex =
    tokens['--ui-action-accent'] ?? profile.tokens['--ui-action-accent'];
  tokens['--ui-action-accent'] = accentHex;

  return { tokens, accentHex };
}

/**
 * One-time migration: the legacy standalone accent preference (accent-prefs
 * v1) becomes a custom-theme override of --ui-action-accent on both tone
 * variants, then the legacy key is removed. A non-default accent survives;
 * the default is simply dropped (profiles now ship their own accent).
 *
 * Pure enough to run inside a state initializer: it reads, merges and
 * persists synchronously and is idempotent (the legacy key is removed on the
 * first run, so a second call is a no-op). Storage failures never throw.
 */
export function migrateLegacyAccentIntoCustomTheme(
  theme: CustomTheme,
  storage?: ThemePreferencesStorage,
): CustomTheme {
  try {
    const legacy = loadAccentPreferences(storage);
    // Resolve the real store (like load/save do) so the legacy key is
    // removed even when the caller passes no storage — ThemeProvider mounts
    // without one, and a no-op removeItem would re-run the migration on
    // every launch.
    const store =
      storage ??
      (globalThis as { localStorage?: ThemePreferencesStorage }).localStorage;
    if (legacy.accentHex === DEFAULT_ACCENT_HEX) {
      store?.removeItem(ACCENT_PREF_KEY);
      return theme;
    }
    const next: CustomTheme = {
      ...theme,
      light: { ...theme.light, '--ui-action-accent': legacy.accentHex },
      dark: { ...theme.dark, '--ui-action-accent': legacy.accentHex },
    };
    saveCustomTheme(next, storage);
    store?.removeItem(ACCENT_PREF_KEY);
    return next;
  } catch {
    // Migration is best-effort; the in-memory theme is still valid.
    return theme;
  }
}