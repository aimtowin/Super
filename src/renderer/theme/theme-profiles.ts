import { z } from 'zod';

import {
  CUSTOM_THEME_COLOR_TOKENS,
  type CustomThemeColorToken,
} from './custom-theme';
import type { ResolvedTheme } from './theme-preferences';
import type { ThemePreferencesStorage } from './theme-preferences';
import {
  contrastRatio,
  ensureContrast,
  hexWithAlpha,
  isHexColor,
  mixHexColors,
  normalizeHexColor,
  separateUntil,
} from './theme-color-math';

/**
 * Versioned host-owned theme profiles.
 *
 * A profile is deliberately narrower than a stylesheet: it can only write
 * the existing semantic color tokens already exposed by the UI foundation.
 * Geometry, typography, layout, arbitrary CSS and HTML are not part of this
 * contract. Custom-theme overrides remain a separate persistence layer and
 * are applied after a profile when they should win.
 *
 * v3 makes light/dark orthogonal to the profile: every theme ships two tone
 * variants (`tokens.dark` / `tokens.light`) and the resolved light/dark mode
 * — from the explicit preference or the system — picks the variant. Picking
 * a profile no longer switches the global light/dark preference.
 */
export const THEME_PROFILE_VERSION = 3 as const;
export const THEME_PROFILE_PREF_KEY = 'superApi.theme-profile.v3';
/** v2 persisted key: four fixed presets (vscode-dark/super-dark/super-light/soft-light). */
export const THEME_PROFILE_LEGACY_KEY = 'superApi.theme-profile.v2';

export const THEME_PROFILE_IDS = [
  'super',
  'vscode',
  'soft',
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
] as const;

export type ThemeProfileId = (typeof THEME_PROFILE_IDS)[number];
export type ThemeProfileColorToken = CustomThemeColorToken;

const themeProfileIdSchema = z.enum(
  [...THEME_PROFILE_IDS] as [ThemeProfileId, ...ThemeProfileId[]],
);

const themeProfileColorValueSchema = z
  .string()
  .trim()
  .max(11)
  .regex(
    /^(?:#[0-9a-f]{3,4}|#[0-9a-f]{6,8}|transparent)$/iu,
    'Theme values must be bounded hex colors or transparent.',
  );

const themeProfileOverridesShape = Object.fromEntries(
  CUSTOM_THEME_COLOR_TOKENS.map((token) => [
    token,
    themeProfileColorValueSchema.optional(),
  ]),
);

/** Strictly rejects arbitrary CSS variables and non-color values. */
export const themeProfileOverridesSchema = z.strictObject(
  themeProfileOverridesShape,
);

/** Persisted selection plus optional semantic color overrides. */
export const themeProfileSchema = z.strictObject({
  version: z.literal(THEME_PROFILE_VERSION),
  preset: themeProfileIdSchema,
  overrides: themeProfileOverridesSchema.default({}),
});

export type ThemeProfileOverrides = z.infer<
  typeof themeProfileOverridesSchema
>;
export type ThemeProfile = z.infer<typeof themeProfileSchema>;

export type ThemeProfileTokenMap = Readonly<
  Record<ThemeProfileColorToken, string>
>;

/** A theme with its light and dark tone variants. */
export type ThemeProfilePreset = {
  readonly id: ThemeProfileId;
  readonly label: string;
  readonly tokens: {
    readonly dark: ThemeProfileTokenMap;
    readonly light: ThemeProfileTokenMap;
  };
};

type Palette = {
  canvas: string;
  pane: string;
  raised: string;
  raisedSubtle: string;
  overlay: string;
  scrim: string;
  hover: string;
  pressed: string;
  selected: string;
  disabled: string;
  primary: string;
  secondary: string;
  tertiary: string;
  contentDisabled: string;
  inverse: string;
  onAccent: string;
  accent: string;
  divider: string;
  subtle: string;
  control: string;
  focus: string;
  selection: string;
  dangerBorder: string;
  action: string;
  actionHover: string;
  actionPressed: string;
  actionSoft: string;
  actionHoverSurface: string;
  actionPressedSurface: string;
  actionSelected: string;
  actionDisabled: string;
  actionDanger: string;
  dangerHover: string;
  info: string;
  infoSurface: string;
  infoContent: string;
  success: string;
  successSurface: string;
  successContent: string;
  warning: string;
  warningSurface: string;
  warningContent: string;
  danger: string;
  dangerSurface: string;
  dangerContent: string;
};

function tokens(palette: Palette): ThemeProfileTokenMap {
  return {
    '--ui-surface-canvas': palette.canvas,
    '--ui-surface-pane': palette.pane,
    '--ui-surface-raised': palette.raised,
    '--ui-surface-raised-subtle': palette.raisedSubtle,
    '--ui-surface-overlay': palette.overlay,
    '--ui-surface-scrim': palette.scrim,
    '--ui-surface-hover': palette.hover,
    '--ui-surface-pressed': palette.pressed,
    '--ui-surface-selected': palette.selected,
    '--ui-surface-disabled': palette.disabled,
    '--ui-content-primary': palette.primary,
    '--ui-content-secondary': palette.secondary,
    '--ui-content-tertiary': palette.tertiary,
    '--ui-content-disabled': palette.contentDisabled,
    '--ui-content-inverse': palette.inverse,
    '--ui-content-on-accent': palette.onAccent,
    '--ui-content-accent': palette.accent,
    '--ui-border-divider': palette.divider,
    '--ui-border-subtle': palette.subtle,
    '--ui-border-control': palette.control,
    '--ui-border-focus': palette.focus,
    '--ui-border-selection': palette.selection,
    '--ui-border-danger': palette.dangerBorder,
    '--ui-action-accent': palette.action,
    '--ui-action-accent-hover': palette.actionHover,
    '--ui-action-accent-pressed': palette.actionPressed,
    '--ui-action-accent-soft': palette.actionSoft,
    '--ui-action-hover': palette.actionHoverSurface,
    '--ui-action-pressed': palette.actionPressedSurface,
    '--ui-action-selected': palette.actionSelected,
    '--ui-action-disabled': palette.actionDisabled,
    '--ui-action-danger': palette.actionDanger,
    '--ui-action-danger-hover': palette.dangerHover,
    '--ui-status-info': palette.info,
    '--ui-status-info-surface': palette.infoSurface,
    '--ui-status-info-content': palette.infoContent,
    '--ui-status-success': palette.success,
    '--ui-status-success-surface': palette.successSurface,
    '--ui-status-success-content': palette.successContent,
    '--ui-status-warning': palette.warning,
    '--ui-status-warning-surface': palette.warningSurface,
    '--ui-status-warning-content': palette.warningContent,
    '--ui-status-danger': palette.danger,
    '--ui-status-danger-surface': palette.dangerSurface,
    '--ui-status-danger-content': palette.dangerContent,
  };
}

/** Three-colour seed every tone variant is generated from. */
export type ThemeSeed = {
  readonly background: string;
  readonly foreground: string;
  readonly accent: string;
};

export type ThemeProfileSeedSet = {
  readonly dark: ThemeSeed;
  readonly light: ThemeSeed;
};

/** Semantic status hues stay conventional; the seed tunes surfaces and ink. */
const STATUS_SEEDS = {
  info: '#3b82f6',
  success: '#22c55e',
  warning: '#f59e0b',
  danger: '#ef4444',
} as const;

type ThemeStatusName = keyof typeof STATUS_SEEDS;

function contrastDirectionFor(resolved: ResolvedTheme): '#ffffff' | '#000000' {
  // Dark themes are enhanced toward white ink, light themes toward black.
  return resolved === 'dark' ? '#ffffff' : '#000000';
}

/**
 * Surface ladder. Dark themes lift every layer above the canvas; light themes
 * sink the pane and lift raised surfaces so the stack stays legible in both
 * directions. Every step keeps at least a minimal contrast delta against the
 * canvas so "raised" is always perceptible.
 */
function deriveSurfaceLadder(
  background: string,
  resolved: ResolvedTheme,
): { canvas: string; pane: string; raised: string; raisedSubtle: string; overlay: string } {
  const isDark = resolved === 'dark';
  const canvas = normalizeHexColor(background);
  const pane = mixHexColors(
    canvas,
    isDark ? '#ffffff' : '#000000',
    isDark ? 0.045 : 0.035,
  );
  const raised = mixHexColors(canvas, '#ffffff', isDark ? 0.08 : 0.72);
  const raisedSubtle = mixHexColors(canvas, '#ffffff', isDark ? 0.115 : 0.45);
  const overlay = mixHexColors(canvas, '#ffffff', isDark ? 0.09 : 0.84);
  return {
    canvas,
    pane: separateUntil(pane, canvas, 1.06, isDark ? '#ffffff' : '#000000'),
    raised: separateUntil(raised, canvas, 1.04, '#ffffff'),
    raisedSubtle: separateUntil(raisedSubtle, canvas, 1.02, '#ffffff'),
    overlay: separateUntil(overlay, canvas, 1.05, '#ffffff'),
  };
}

function deriveInteractiveSurfaces(
  background: string,
  foreground: string,
  accent: string,
  resolved: ResolvedTheme,
): { hover: string; pressed: string; selected: string; disabled: string; scrim: string } {
  const isDark = resolved === 'dark';
  const canvas = normalizeHexColor(background);
  const direction = contrastDirectionFor(resolved);
  const tint = isDark ? accent : mixHexColors(accent, '#000000', 0.25);
  return {
    hover: mixHexColors(canvas, direction, isDark ? 0.085 : 0.05),
    pressed: mixHexColors(canvas, direction, isDark ? 0.14 : 0.095),
    selected: separateUntil(
      mixHexColors(canvas, accent, isDark ? 0.22 : 0.16),
      canvas,
      isDark ? 1.16 : 1.12,
      tint,
    ),
    disabled: mixHexColors(canvas, normalizeHexColor(foreground), 0.05),
    scrim: isDark ? hexWithAlpha('#000000', 'a6') : hexWithAlpha('#000000', '30'),
  };
}

function deriveBorderTokens(
  background: string,
  foreground: string,
  resolved: ResolvedTheme,
): { divider: string; subtle: string; control: string } {
  const isDark = resolved === 'dark';
  const canvas = normalizeHexColor(background);
  const ink = normalizeHexColor(foreground);
  const direction = contrastDirectionFor(resolved);
  return {
    divider: separateUntil(
      mixHexColors(canvas, ink, isDark ? 0.22 : 0.18),
      canvas,
      1.22,
      direction,
    ),
    subtle: mixHexColors(canvas, ink, isDark ? 0.12 : 0.09),
    control: separateUntil(
      mixHexColors(canvas, ink, isDark ? 0.3 : 0.26),
      canvas,
      1.5,
      direction,
    ),
  };
}

function deriveContentInk(
  foreground: string,
  background: string,
  resolved: ResolvedTheme,
): {
  primary: string;
  secondary: string;
  tertiary: string;
  contentDisabled: string;
  inverse: string;
} {
  const isDark = resolved === 'dark';
  const canvas = normalizeHexColor(background);
  const ink = normalizeHexColor(foreground);
  return {
    // Primary keeps the seed ink when it already clears WCAG AA (4.5:1).
    primary: ensureContrast(ink, canvas, 4.5),
    secondary: ensureContrast(mixHexColors(ink, canvas, 0.34), canvas, 4.5),
    tertiary: ensureContrast(mixHexColors(ink, canvas, 0.52), canvas, 3),
    contentDisabled: mixHexColors(ink, canvas, 0.62),
    inverse: isDark ? canvas : '#ffffff',
  };
}

function deriveAccentFamily(
  accent: string,
  background: string,
  resolved: ResolvedTheme,
): {
  action: string;
  actionHover: string;
  actionPressed: string;
  actionSoft: string;
  content: string;
  focus: string;
  selectionBorder: string;
  onAccent: string;
} {
  const isDark = resolved === 'dark';
  const canvas = normalizeHexColor(background);
  const seed = normalizeHexColor(accent);
  const direction = contrastDirectionFor(resolved);
  const action = ensureContrast(seed, canvas, 1.6);
  const whiteRatio = contrastRatio('#ffffff', action);
  const blackRatio = contrastRatio('#000000', action);
  return {
    action,
    actionHover: mixHexColors(action, '#ffffff', isDark ? 0.18 : 0.16),
    actionPressed: mixHexColors(action, '#000000', 0.18),
    actionSoft: hexWithAlpha(action, isDark ? '33' : '24'),
    content: ensureContrast(seed, canvas, 4.5),
    focus: separateUntil(
      mixHexColors(seed, isDark ? '#ffffff' : '#000000', isDark ? 0.2 : 0.1),
      canvas,
      3,
      direction,
    ),
    selectionBorder: separateUntil(mixHexColors(seed, canvas, 0.15), canvas, 1.5, direction),
    onAccent: whiteRatio >= blackRatio ? '#ffffff' : '#000000',
  };
}

function deriveStatusFamily(
  name: ThemeStatusName,
  background: string,
  resolved: ResolvedTheme,
): { base: string; surface: string; content: string } {
  const isDark = resolved === 'dark';
  const canvas = normalizeHexColor(background);
  const direction = contrastDirectionFor(resolved);
  const seed = STATUS_SEEDS[name];
  const base = ensureContrast(
    mixHexColors(seed, direction, isDark ? 0.22 : 0.06),
    canvas,
    3,
  );
  const surface = separateUntil(
    mixHexColors(canvas, base, isDark ? 0.2 : 0.14),
    canvas,
    1.08,
    direction,
  );
  const content = ensureContrast(
    mixHexColors(base, direction, isDark ? 0.5 : 0),
    surface,
    4.5,
  );
  return { base, surface, content };
}

/**
 * The single seed → palette factory behind the 10 colour-based presets.
 * It writes every one of the 45 semantic tokens so a new preset only needs
 * three colours per tone variant.
 */
export function paletteFromSeed(seed: ThemeSeed, resolved: ResolvedTheme): Palette {
  const isDark = resolved === 'dark';
  const ladder = deriveSurfaceLadder(seed.background, resolved);
  const ink = deriveContentInk(seed.foreground, ladder.canvas, resolved);
  const interactive = deriveInteractiveSurfaces(
    ladder.canvas,
    seed.foreground,
    seed.accent,
    resolved,
  );
  const borders = deriveBorderTokens(ladder.canvas, seed.foreground, resolved);
  const accent = deriveAccentFamily(seed.accent, ladder.canvas, resolved);
  const status = {
    info: deriveStatusFamily('info', ladder.canvas, resolved),
    success: deriveStatusFamily('success', ladder.canvas, resolved),
    warning: deriveStatusFamily('warning', ladder.canvas, resolved),
    danger: deriveStatusFamily('danger', ladder.canvas, resolved),
  };
  return {
    canvas: ladder.canvas,
    pane: ladder.pane,
    raised: ladder.raised,
    raisedSubtle: ladder.raisedSubtle,
    overlay: ladder.overlay,
    scrim: interactive.scrim,
    hover: interactive.hover,
    pressed: interactive.pressed,
    selected: interactive.selected,
    disabled: interactive.disabled,
    primary: ink.primary,
    secondary: ink.secondary,
    tertiary: ink.tertiary,
    contentDisabled: ink.contentDisabled,
    inverse: ink.inverse,
    onAccent: accent.onAccent,
    accent: accent.content,
    divider: borders.divider,
    subtle: borders.subtle,
    control: borders.control,
    focus: accent.focus,
    selection: accent.selectionBorder,
    dangerBorder: status.danger.base,
    action: accent.action,
    actionHover: accent.actionHover,
    actionPressed: accent.actionPressed,
    actionSoft: accent.actionSoft,
    actionHoverSurface: interactive.hover,
    actionPressedSurface: interactive.pressed,
    actionSelected: interactive.selected,
    actionDisabled: mixHexColors(ladder.canvas, ink.primary, isDark ? 0.26 : 0.22),
    actionDanger: status.danger.base,
    dangerHover: mixHexColors(status.danger.base, '#000000', 0.15),
    info: status.info.base,
    infoSurface: status.info.surface,
    infoContent: status.info.content,
    success: status.success.base,
    successSurface: status.success.surface,
    successContent: status.success.content,
    warning: status.warning.base,
    warningSurface: status.warning.surface,
    warningContent: status.warning.content,
    danger: status.danger.base,
    dangerSurface: status.danger.surface,
    dangerContent: status.danger.content,
  };
}

/** Seed-driven variant of {@link tokens}: returns the complete 45-token map. */
export function themeTokensFromSeed(
  seed: ThemeSeed,
  resolved: ResolvedTheme,
): ThemeProfileTokenMap {
  return tokens(paletteFromSeed(seed, resolved));
}

/**
 * Seed expansion for a user-chosen background: derives the surface family
 * that should follow the canvas. `theme-composition` only fills tokens the
 * user has not overridden explicitly, so the 7 advanced overrides keep
 * precedence over the seed.
 */
export function deriveSurfaceTokenOverrides(
  background: string,
  foreground: string,
  resolved: ResolvedTheme,
): Partial<Record<CustomThemeColorToken, string>> {
  if (!isHexColor(background)) return {};
  const ladder = deriveSurfaceLadder(background, resolved);
  const interactive = deriveInteractiveSurfaces(
    ladder.canvas,
    isHexColor(foreground) ? foreground : '#ffffff',
    isHexColor(foreground) ? foreground : '#ffffff',
    resolved,
  );
  const borders = deriveBorderTokens(
    ladder.canvas,
    isHexColor(foreground) ? foreground : '#ffffff',
    resolved,
  );
  return {
    '--ui-surface-pane': ladder.pane,
    '--ui-surface-raised': ladder.raised,
    '--ui-surface-raised-subtle': ladder.raisedSubtle,
    '--ui-surface-overlay': ladder.overlay,
    '--ui-surface-hover': interactive.hover,
    '--ui-surface-pressed': interactive.pressed,
    '--ui-border-divider': borders.divider,
  };
}

/**
 * Seed expansion for a user-chosen foreground ink: secondary/tertiary/disabled
 * follow the primary ink unless explicitly overridden.
 */
export function deriveContentTokenOverrides(
  foreground: string,
  background: string,
  resolved: ResolvedTheme,
): Partial<Record<CustomThemeColorToken, string>> {
  if (!isHexColor(foreground)) return {};
  const ink = deriveContentInk(
    foreground,
    isHexColor(background) ? background : resolved === 'dark' ? '#111111' : '#ffffff',
    resolved,
  );
  return {
    '--ui-content-secondary': ink.secondary,
    '--ui-content-tertiary': ink.tertiary,
    '--ui-content-disabled': ink.contentDisabled,
  };
}

const superDark = tokens({
  canvas: '#202124',
  pane: '#282a2d',
  raised: '#303238',
  raisedSubtle: '#363941',
  overlay: '#343740',
  scrim: '#08090dcc',
  hover: '#3a3d47',
  pressed: '#454957',
  selected: '#2f4468',
  disabled: '#2a2c31',
  primary: '#f1f2f4',
  secondary: '#b4b7c0',
  tertiary: '#858995',
  contentDisabled: '#666a75',
  inverse: '#202124',
  onAccent: '#ffffff',
  accent: '#8ab0ff',
  divider: '#3b3e46',
  subtle: '#464952',
  control: '#4b4e59',
  focus: '#9db8ff',
  selection: '#2d4a78',
  dangerBorder: '#ed6b75',
  action: '#3b82f6',
  actionHover: '#5b93f8',
  actionPressed: '#2b6fe0',
  actionSoft: '#3b82f633',
  actionHoverSurface: '#3a3d47',
  actionPressedSurface: '#454957',
  actionSelected: '#2f4468',
  actionDisabled: '#555862',
  actionDanger: '#e05763',
  dangerHover: '#c84652',
  info: '#70a7ff',
  infoSurface: '#283e66',
  infoContent: '#dce9ff',
  success: '#74d69a',
  successSurface: '#244a38',
  successContent: '#d3f7e1',
  warning: '#e7bd68',
  warningSurface: '#5b4824',
  warningContent: '#fff0c7',
  danger: '#ed6b75',
  dangerSurface: '#5c2b32',
  dangerContent: '#ffe0e3',
});

const superLight = tokens({
  canvas: '#f4f5f7',
  pane: '#e9ebef',
  raised: '#ffffff',
  raisedSubtle: '#fafbfc',
  overlay: '#ffffff',
  scrim: '#2021243d',
  hover: '#eef0f4',
  pressed: '#e1e4ea',
  selected: '#dbe6ff',
  disabled: '#e7e9ed',
  primary: '#252936',
  secondary: '#5c6271',
  tertiary: '#858b99',
  contentDisabled: '#adb2bd',
  inverse: '#ffffff',
  onAccent: '#ffffff',
  accent: '#5b7cf0',
  divider: '#d9dce3',
  subtle: '#e4e7ed',
  control: '#c7cbd5',
  focus: '#5b82f0',
  selection: '#c7d6ff',
  dangerBorder: '#d94b5b',
  action: '#2563eb',
  actionHover: '#3b76f0',
  actionPressed: '#1d4ed8',
  actionSoft: '#2563eb1f',
  actionHoverSurface: '#eef0f4',
  actionPressedSurface: '#e1e4ea',
  actionSelected: '#dbe6ff',
  actionDisabled: '#c4c8d0',
  actionDanger: '#d94b5b',
  dangerHover: '#bf3948',
  info: '#3c73d9',
  infoSurface: '#e2edff',
  infoContent: '#254a8f',
  success: '#2c9a62',
  successSurface: '#e3f6eb',
  successContent: '#226744',
  warning: '#b57b18',
  warningSurface: '#fff3d6',
  warningContent: '#79530d',
  danger: '#d94b5b',
  dangerSurface: '#ffe6e9',
  dangerContent: '#8d2b38',
});

const vscodeDark = tokens({
  canvas: '#1e1e1e',
  pane: '#181818',
  raised: '#252526',
  raisedSubtle: '#2d2d2d',
  overlay: '#2b2b2b',
  scrim: '#00000099',
  hover: '#2a2d2e',
  pressed: '#37373d',
  selected: '#094771',
  disabled: '#242424',
  primary: '#cccccc',
  secondary: '#9d9d9d',
  tertiary: '#6f6f6f',
  contentDisabled: '#5f5f5f',
  inverse: '#1e1e1e',
  onAccent: '#ffffff',
  accent: '#3794ff',
  divider: '#2b2b2b',
  subtle: '#333333',
  control: '#3c3c3c',
  focus: '#007fd4',
  selection: '#264f78',
  dangerBorder: '#f14c4c',
  action: '#0078d4',
  actionHover: '#1177bb',
  actionPressed: '#005a9e',
  actionSoft: '#0078d433',
  actionHoverSurface: '#2a2d2e',
  actionPressedSurface: '#37373d',
  actionSelected: '#094771',
  actionDisabled: '#3a3a3a',
  actionDanger: '#f14c4c',
  dangerHover: '#c72e2e',
  info: '#3794ff',
  infoSurface: '#264f78',
  infoContent: '#d6eaff',
  success: '#89d185',
  successSurface: '#1e4f24',
  successContent: '#c7f0c4',
  warning: '#cca700',
  warningSurface: '#5a4d00',
  warningContent: '#fff3b0',
  danger: '#f14c4c',
  dangerSurface: '#5a1d1d',
  dangerContent: '#ffd7d7',
});

const vscodeLight = tokens({
  canvas: '#ffffff',
  pane: '#f3f3f3',
  raised: '#fafafa',
  raisedSubtle: '#f5f5f5',
  overlay: '#ffffff',
  scrim: '#00000030',
  hover: '#f0f0f0',
  pressed: '#e4e4e4',
  selected: '#cce8ff',
  disabled: '#f5f5f5',
  primary: '#1f1f1f',
  secondary: '#616161',
  tertiary: '#8a8a8a',
  contentDisabled: '#a8a8a8',
  inverse: '#ffffff',
  onAccent: '#ffffff',
  accent: '#3794ff',
  divider: '#e0e0e0',
  subtle: '#e8e8e8',
  control: '#c8c8c8',
  focus: '#007fd4',
  selection: '#cce8ff',
  dangerBorder: '#d24545',
  action: '#0078d4',
  actionHover: '#1a86d8',
  actionPressed: '#005a9e',
  actionSoft: '#0078d433',
  actionHoverSurface: '#f0f0f0',
  actionPressedSurface: '#e4e4e4',
  actionSelected: '#cce8ff',
  actionDisabled: '#d4d4d4',
  actionDanger: '#d24545',
  dangerHover: '#b13a3a',
  info: '#3794ff',
  infoSurface: '#e8f1ff',
  infoContent: '#1a5fa8',
  success: '#388a34',
  successSurface: '#e8f5e8',
  successContent: '#2a6527',
  warning: '#9e7b00',
  warningSurface: '#fdf4d8',
  warningContent: '#6b5300',
  danger: '#d24545',
  dangerSurface: '#fdeaea',
  dangerContent: '#8f2d2d',
});

const softLight = tokens({
  canvas: '#f6f7fb',
  pane: '#edf0f7',
  raised: '#ffffff',
  raisedSubtle: '#fbfcff',
  overlay: '#ffffff',
  scrim: '#34395a33',
  hover: '#f0f2fa',
  pressed: '#e5e8f3',
  selected: '#dfe9ff',
  disabled: '#e8ebf2',
  primary: '#34364a',
  secondary: '#676b82',
  tertiary: '#9498ac',
  contentDisabled: '#b4b7c5',
  inverse: '#ffffff',
  onAccent: '#ffffff',
  accent: '#6a9be8',
  divider: '#dfe2ed',
  subtle: '#e9ebf3',
  control: '#cdd1df',
  focus: '#7ea3e8',
  selection: '#d4e3ff',
  dangerBorder: '#d95e78',
  action: '#4f8bd9',
  actionHover: '#5e9be6',
  actionPressed: '#3f70c0',
  actionSoft: '#4f8bd91f',
  actionHoverSurface: '#f0f2fa',
  actionPressedSurface: '#e5e8f3',
  actionSelected: '#dfe9ff',
  actionDisabled: '#c6c9d6',
  actionDanger: '#d95e78',
  dangerHover: '#bf4862',
  info: '#5776cf',
  infoSurface: '#e8efff',
  infoContent: '#38539b',
  success: '#47a878',
  successSurface: '#e6f7ee',
  successContent: '#2e7652',
  warning: '#c18c35',
  warningSurface: '#fff3df',
  warningContent: '#87621f',
  danger: '#d95e78',
  dangerSurface: '#ffebef',
  dangerContent: '#913b50',
});

const softDark = tokens({
  canvas: '#23242b',
  pane: '#2a2c35',
  raised: '#333543',
  raisedSubtle: '#383a49',
  overlay: '#343650',
  scrim: '#080910cc',
  hover: '#3c3e4d',
  pressed: '#454859',
  selected: '#34405f',
  disabled: '#2b2d35',
  primary: '#eef0f8',
  secondary: '#a9adc0',
  tertiary: '#7d8198',
  contentDisabled: '#5f637a',
  inverse: '#23242b',
  onAccent: '#ffffff',
  accent: '#8fb0f0',
  divider: '#3c3e4c',
  subtle: '#464857',
  control: '#4a4d5e',
  focus: '#7ea3e8',
  selection: '#3a4a6e',
  dangerBorder: '#e07a8f',
  action: '#5b8def',
  actionHover: '#6f9cf2',
  actionPressed: '#4772cf',
  actionSoft: '#5b8def33',
  actionHoverSurface: '#3c3e4d',
  actionPressedSurface: '#454859',
  actionSelected: '#34405f',
  actionDisabled: '#555767',
  actionDanger: '#e07a8f',
  dangerHover: '#c65e73',
  info: '#7ea3e8',
  infoSurface: '#2a3a5e',
  infoContent: '#d4e3ff',
  success: '#7cc4a0',
  successSurface: '#244838',
  successContent: '#cef2dd',
  warning: '#d9b36a',
  warningSurface: '#55482a',
  warningContent: '#f8e7be',
  danger: '#e07a8f',
  dangerSurface: '#553040',
  dangerContent: '#ffd9e0',
});

/**
 * Solarized (日光) dark, 2.5.7 authoring. Solarized dark is the one tone
 * variant that is *not* seed-derived.
 *
 * History: the generic seed factory tinted every interactive surface with the
 * blue accent (saturated #084058 selection family) — the 2.5.4 "ghost blue"
 * bug. 2.5.5 replaced it with the classic base03/base02 ramp (#002B36 /
 * #073642), but the classic deep-teal canvas itself still read as a cyan-blue
 * wash across the whole workspace, which the user explicitly rejected in
 * 2.5.7: "classic Solarized is teal" is no longer an accepted reason to keep a
 * chromatic canvas.
 *
 * 2.5.7 therefore keeps Solarized's *identity colours* while removing the
 * chromatic surface mass:
 *
 *   · surfaces: warm-neutral charcoal ladder (#1B1B19 canvas → #47453F
 *     control). Every surface/border token stays at chroma <= 8 with the blue
 *     channel at or below green, i.e. no cyan/blue/purple large area can be
 *     built from them.
 *   · ink: Solarized base2/base3 cream dimmed to a warm gray (#D6D2C6 primary
 *     → #7F7A6E tertiary) so the Solarized paper feel survives in the text.
 *   · accents: Solarized blue family unchanged — action #268BD2, hover
 *     #4DA0DA, pressed #1F72AC, focus #51A2DB — so the preset is still
 *     recognisably Solarized wherever UI needs emphasis.
 *
 * The light variant keeps the classic cream base3 paper look and remains
 * seed-derived; every other preset is untouched.
 */
const solarizedDark = tokens({
  canvas: '#1b1b19',
  pane: '#20201e',
  // Warm-neutral charcoal ladder: each step only lightens the seed-neutral
  // base, never mixes the accent into a surface.
  raised: '#262624',
  raisedSubtle: '#2b2b28',
  overlay: '#242422',
  scrim: '#000000a6',
  hover: '#252523',
  pressed: '#2a2a27',
  // Selection is a low-chroma warm-gray step above raised (was the accent
  // tinted #084058, then the teal #264B55): no teal/blue selection block.
  selected: '#33322e',
  disabled: '#1f1f1d',
  primary: '#d6d2c6',
  secondary: '#a9a496',
  tertiary: '#7f7a6e',
  contentDisabled: '#5d594f',
  inverse: '#1b1b19',
  onAccent: '#000000',
  accent: '#5aa7e8',
  divider: '#35332e',
  subtle: '#262521',
  control: '#47453f',
  focus: '#51a2db',
  selection: '#3f7fb0',
  dangerBorder: '#e06c5a',
  action: '#268bd2',
  actionHover: '#4da0da',
  actionPressed: '#1f72ac',
  actionSoft: '#268bd233',
  actionHoverSurface: '#252523',
  actionPressedSurface: '#2a2a27',
  actionSelected: '#33322e',
  actionDisabled: '#4a473f',
  actionDanger: '#e06c5a',
  dangerHover: '#c45a4a',
  info: '#5aa7e8',
  infoSurface: '#1f2830',
  infoContent: '#c2d8ee',
  success: '#9bbb3c',
  successSurface: '#202818',
  successContent: '#d3e4b0',
  warning: '#d9a83c',
  warningSurface: '#2d281a',
  warningContent: '#f0d9a8',
  danger: '#e06c5a',
  dangerSurface: '#2f2020',
  dangerContent: '#f0c0c0',
});

/**
 * Seeds for the expanded presets. Every variant is generated by the shared
 * `themeTokensFromSeed` factory (a preset is exactly three colours), with one
 * documented exception: Solarized dark is hand-authored above (2.5.7 neutral
 * charcoal), so its seed only drives the appearance-UI preview dots. The
 * three legacy presets keep hand-authored palettes (their tokens must not
 * change for existing users) but still publish a seed so the appearance UI can
 * render the same three-colour preview dots.
 */
const catppuccinSeed: ThemeProfileSeedSet = {
  dark: { background: '#1E1E2E', foreground: '#CDD6F4', accent: '#CBA6F7' },
  light: { background: '#EFF1F5', foreground: '#4C4F69', accent: '#8839EF' },
};
const draculaSeed: ThemeProfileSeedSet = {
  dark: { background: '#282A36', foreground: '#F8F8F2', accent: '#BD93F9' },
  light: { background: '#F8F7F2', foreground: '#282A36', accent: '#644AC9' },
};
const everforestSeed: ThemeProfileSeedSet = {
  dark: { background: '#2D353B', foreground: '#D3C6AA', accent: '#A7C080' },
  light: { background: '#FDF6E3', foreground: '#5C6A72', accent: '#8DA101' },
};
const gruvboxMaterialSeed: ThemeProfileSeedSet = {
  dark: { background: '#282828', foreground: '#D4BE98', accent: '#E78A4E' },
  light: { background: '#FBF1C7', foreground: '#654735', accent: '#C35E0A' },
};
const monokaiSeed: ThemeProfileSeedSet = {
  dark: { background: '#272822', foreground: '#F8F8F2', accent: '#F92672' },
  light: { background: '#FAFAFA', foreground: '#272822', accent: '#D81B60' },
};
const nordSeed: ThemeProfileSeedSet = {
  dark: { background: '#2E3440', foreground: '#ECEFF4', accent: '#88C0D0' },
  light: { background: '#ECEFF4', foreground: '#2E3440', accent: '#5E81AC' },
};
const oneDarkProSeed: ThemeProfileSeedSet = {
  dark: { background: '#282C34', foreground: '#ABB2BF', accent: '#61AFEF' },
  light: { background: '#FAFAFA', foreground: '#383A42', accent: '#4078F2' },
};
const neonNightfallSeed: ThemeProfileSeedSet = {
  dark: { background: '#1A1B26', foreground: '#C0CAF5', accent: '#7AA2F7' },
  light: { background: '#E6E7ED', foreground: '#343B58', accent: '#2E7DE9' },
};
const solarizedSeed: ThemeProfileSeedSet = {
  // 2.5.7: the dark seed mirrors the effective hand-authored tokens (neutral
  // charcoal canvas, warm cream-gray primary ink, classic Solarized blue
  // accent) so the appearance-UI seed dots are not a misleading teal swatch.
  // The dark token map itself is hand-authored above.
  dark: { background: '#1B1B19', foreground: '#D6D2C6', accent: '#268BD2' },
  light: { background: '#FDF6E3', foreground: '#586E75', accent: '#268BD2' },
};
const vesperSeed: ThemeProfileSeedSet = {
  dark: { background: '#101010', foreground: '#FFFFFF', accent: '#FFC799' },
  light: { background: '#F7F6F4', foreground: '#141414', accent: '#C46D2E' },
};

const catppuccinDark = themeTokensFromSeed(catppuccinSeed.dark, 'dark');
const catppuccinLight = themeTokensFromSeed(catppuccinSeed.light, 'light');
const draculaDark = themeTokensFromSeed(draculaSeed.dark, 'dark');
const draculaLight = themeTokensFromSeed(draculaSeed.light, 'light');
const everforestDark = themeTokensFromSeed(everforestSeed.dark, 'dark');
const everforestLight = themeTokensFromSeed(everforestSeed.light, 'light');
const gruvboxMaterialDark = themeTokensFromSeed(gruvboxMaterialSeed.dark, 'dark');
const gruvboxMaterialLight = themeTokensFromSeed(gruvboxMaterialSeed.light, 'light');
const monokaiDark = themeTokensFromSeed(monokaiSeed.dark, 'dark');
const monokaiLight = themeTokensFromSeed(monokaiSeed.light, 'light');
const nordDark = themeTokensFromSeed(nordSeed.dark, 'dark');
const nordLight = themeTokensFromSeed(nordSeed.light, 'light');
const oneDarkProDark = themeTokensFromSeed(oneDarkProSeed.dark, 'dark');
const oneDarkProLight = themeTokensFromSeed(oneDarkProSeed.light, 'light');
const neonNightfallDark = themeTokensFromSeed(neonNightfallSeed.dark, 'dark');
const neonNightfallLight = themeTokensFromSeed(neonNightfallSeed.light, 'light');
// Solarized dark is hand-authored above (2.5.7 neutral charcoal, no tinted
// surfaces); the light (cream paper) variant stays seed-derived.
const solarizedLight = themeTokensFromSeed(solarizedSeed.light, 'light');
const vesperDark = themeTokensFromSeed(vesperSeed.dark, 'dark');
const vesperLight = themeTokensFromSeed(vesperSeed.light, 'light');

/** Seeds for every preset, keyed by id and tone variant (appearance dots). */
export const THEME_PROFILE_SEEDS: Readonly<
  Record<ThemeProfileId, ThemeProfileSeedSet>
> = {
  super: {
    dark: { background: '#202124', foreground: '#f1f2f4', accent: '#3b82f6' },
    light: { background: '#f4f5f7', foreground: '#252936', accent: '#2563eb' },
  },
  vscode: {
    dark: { background: '#1e1e1e', foreground: '#cccccc', accent: '#0078d4' },
    light: { background: '#ffffff', foreground: '#1f1f1f', accent: '#0078d4' },
  },
  soft: {
    dark: { background: '#23242b', foreground: '#eef0f8', accent: '#5b8def' },
    light: { background: '#f6f7fb', foreground: '#34364a', accent: '#4f8bd9' },
  },
  catppuccin: catppuccinSeed,
  dracula: draculaSeed,
  everforest: everforestSeed,
  'gruvbox-material': gruvboxMaterialSeed,
  monokai: monokaiSeed,
  nord: nordSeed,
  'one-dark-pro': oneDarkProSeed,
  'neon-nightfall': neonNightfallSeed,
  solarized: solarizedSeed,
  vesper: vesperSeed,
};

export const THEME_PROFILE_PRESETS: Readonly<
  Record<ThemeProfileId, ThemeProfilePreset>
> = {
  super: {
    id: 'super',
    label: 'Super',
    tokens: { dark: superDark, light: superLight },
  },
  vscode: {
    id: 'vscode',
    label: 'VS Code',
    tokens: { dark: vscodeDark, light: vscodeLight },
  },
  soft: {
    id: 'soft',
    label: 'Soft',
    tokens: { dark: softDark, light: softLight },
  },
  catppuccin: {
    id: 'catppuccin',
    label: 'Catppuccin',
    tokens: { dark: catppuccinDark, light: catppuccinLight },
  },
  dracula: {
    id: 'dracula',
    label: 'Dracula',
    tokens: { dark: draculaDark, light: draculaLight },
  },
  everforest: {
    id: 'everforest',
    label: 'Everforest',
    tokens: { dark: everforestDark, light: everforestLight },
  },
  'gruvbox-material': {
    id: 'gruvbox-material',
    label: 'Gruvbox Material',
    tokens: { dark: gruvboxMaterialDark, light: gruvboxMaterialLight },
  },
  monokai: {
    id: 'monokai',
    label: 'Monokai',
    tokens: { dark: monokaiDark, light: monokaiLight },
  },
  nord: {
    id: 'nord',
    label: 'Nord',
    tokens: { dark: nordDark, light: nordLight },
  },
  'one-dark-pro': {
    id: 'one-dark-pro',
    label: 'One Dark Pro',
    tokens: { dark: oneDarkProDark, light: oneDarkProLight },
  },
  'neon-nightfall': {
    id: 'neon-nightfall',
    label: 'Neon Nightfall',
    tokens: { dark: neonNightfallDark, light: neonNightfallLight },
  },
  solarized: {
    id: 'solarized',
    label: 'Solarized',
    tokens: { dark: solarizedDark, light: solarizedLight },
  },
  vesper: {
    id: 'vesper',
    label: 'Vesper',
    tokens: { dark: vesperDark, light: vesperLight },
  },
};

/** i18n keys for the preset picker (each preset has a bilingual label). */
export const THEME_PROFILE_LABEL_KEYS = {
  super: 'settings.themeProfileSuper',
  vscode: 'settings.themeProfileVscode',
  soft: 'settings.themeProfileSoft',
  catppuccin: 'settings.themeProfileCatppuccin',
  dracula: 'settings.themeProfileDracula',
  everforest: 'settings.themeProfileEverforest',
  'gruvbox-material': 'settings.themeProfileGruvboxMaterial',
  monokai: 'settings.themeProfileMonokai',
  nord: 'settings.themeProfileNord',
  'one-dark-pro': 'settings.themeProfileOneDarkPro',
  'neon-nightfall': 'settings.themeProfileNeonNightfall',
  solarized: 'settings.themeProfileSolarized',
  vesper: 'settings.themeProfileVesper',
} as const satisfies Record<ThemeProfileId, string>;

/**
 * First-run / empty-storage profile (2.5.5 product default): Vesper (暮星).
 * Persisted v3 profiles and migrated v2 records always win, so existing users
 * keep their theme; the default only applies when nothing was saved yet.
 */
export const DEFAULT_THEME_PROFILE: ThemeProfile = {
  version: THEME_PROFILE_VERSION,
  preset: 'vesper',
  overrides: {},
};

function defaultThemeProfile(): ThemeProfile {
  return {
    version: THEME_PROFILE_VERSION,
    preset: DEFAULT_THEME_PROFILE.preset,
    overrides: {},
  };
}

/**
 * Migrate a v2 profile (fixed light/dark presets) to v3 (theme × mode):
 * the preset maps onto its theme, the mode is dropped — the global
 * light/dark preference now picks the tone variant.
 */
function migrateLegacyProfile(input: unknown): ThemeProfile {
  const record = (typeof input === 'object' && input !== null)
    ? (input as Record<string, unknown>)
    : {};
  const legacyPreset = record.preset;
  const preset =
    legacyPreset === 'vscode-dark' || legacyPreset === 'vscode-light'
      ? 'vscode'
      : legacyPreset === 'soft-light' || legacyPreset === 'soft-dark'
        ? 'soft'
        : 'super';
  // Validate the carried-over overrides: a persisted v2 record could contain
  // keys the strict schema rejects (a v2 load already fell back to default
  // without deleting the raw record). Unvalidated keys would make the
  // migrated v3 record throw during resolveThemeProfile.
  const overrides = themeProfileOverridesSchema.safeParse(record.overrides ?? {})
    .success
    ? (record.overrides as ThemeProfileOverrides)
    : {};
  return { version: THEME_PROFILE_VERSION, preset, overrides };
}

function resolveStorage(
  storage?: ThemePreferencesStorage,
): ThemePreferencesStorage {
  if (storage) return storage;
  const localStorage = (globalThis as { localStorage?: ThemePreferencesStorage })
    .localStorage;
  if (!localStorage) {
    throw new Error(
      'ThemeProfile: no storage provided and globalThis.localStorage is not available.',
    );
  }
  return localStorage;
}

/** True for a genuine v2 (or v1) profile record, as opposed to a corrupt v3 one. */
function isLegacyProfileRecord(input: unknown): boolean {
  const record = (typeof input === 'object' && input !== null)
    ? (input as Record<string, unknown>)
    : {};
  if (record.version === 2) return true;
  if (record.version !== undefined) return false;
  const preset = record.preset;
  return (
    preset === 'vscode-dark' ||
    preset === 'vscode-light' ||
    preset === 'super-dark' ||
    preset === 'super-light' ||
    preset === 'soft-light' ||
    preset === 'soft-dark'
  );
}

/** Parse untrusted persisted/input data, falling back to the default profile. */
export function parseThemeProfile(input: unknown): ThemeProfile {
  const parsed = themeProfileSchema.safeParse(input);
  if (parsed.success) return parsed.data;
  // Genuine v1/v2 records fail the v3 schema; migrate instead of discarding.
  // Corrupt current-version records fall back to the default.
  if (isLegacyProfileRecord(input)) return migrateLegacyProfile(input);
  return defaultThemeProfile();
}

export function loadThemeProfile(
  storage?: ThemePreferencesStorage,
): ThemeProfile {
  try {
    const store = resolveStorage(storage);
    const raw = store.getItem(THEME_PROFILE_PREF_KEY);
    if (raw) {
      let parsed: unknown;
      try {
        parsed = JSON.parse(raw);
      } catch {
        parsed = undefined;
      }
      const schemaResult = themeProfileSchema.safeParse(parsed);
      if (schemaResult.success) return schemaResult.data;
      // A corrupt current-version record falls through to the legacy key —
      // an unmigrated v2 profile should not be stranded by a broken v3 one.
    }

    const legacyRaw = store.getItem(THEME_PROFILE_LEGACY_KEY);
    if (legacyRaw) {
      const migrated = migrateLegacyProfile(JSON.parse(legacyRaw));
      try {
        store.setItem(THEME_PROFILE_PREF_KEY, JSON.stringify(migrated));
        store.removeItem(THEME_PROFILE_LEGACY_KEY);
      } catch {
        // Migration copy is best-effort; the in-memory value is still valid.
      }
      return migrated;
    }

    return defaultThemeProfile();
  } catch {
    return defaultThemeProfile();
  }
}

export function saveThemeProfile(
  profile: ThemeProfile,
  storage?: ThemePreferencesStorage,
): void {
  const store = resolveStorage(storage);
  const parsed = themeProfileSchema.parse(profile);
  store.setItem(THEME_PROFILE_PREF_KEY, JSON.stringify(parsed));
}

/**
 * Resolve a persisted profile into the complete semantic color map for the
 * resolved light/dark mode. The mode is an input, not part of the profile:
 * each theme owns both tone variants.
 */
export function resolveThemeProfile(
  profile: ThemeProfile,
  resolved: ResolvedTheme,
): { readonly id: ThemeProfileId; readonly label: string; readonly tokens: ThemeProfileTokenMap } {
  const parsed = themeProfileSchema.parse(profile);
  const preset = THEME_PROFILE_PRESETS[parsed.preset];
  const overrides = Object.fromEntries(
    Object.entries(parsed.overrides).filter(
      (entry): entry is [string, string] => entry[1] !== undefined,
    ),
  ) as Partial<Record<ThemeProfileColorToken, string>>;
  return {
    id: preset.id,
    label: preset.label,
    tokens: {
      ...preset.tokens[resolved],
      ...overrides,
    },
  };
}

/**
 * Apply a profile using only the existing semantic color token allowlist.
 * Clearing first prevents a previous profile's color from leaking into the
 * next one; unrelated inline properties are deliberately preserved.
 */
export function applyThemeProfile(
  profile: ThemeProfile,
  resolved: ResolvedTheme,
): void {
  const parsed = themeProfileSchema.parse(profile);
  if (typeof document === 'undefined') return;

  const root = document.documentElement;
  if (!root) return;

  for (const token of CUSTOM_THEME_COLOR_TOKENS) {
    root.style.removeProperty(token);
  }

  const resolvedProfile = resolveThemeProfile(parsed, resolved);
  for (const [token, value] of Object.entries(resolvedProfile.tokens)) {
    root.style.setProperty(token, value);
  }
}
