import { z } from 'zod';

import type { ThemePreferencesStorage } from './theme-preferences';

/**
 * Contrast preference contract v1.
 *
 * 0–100, default 50 (strict identity: the composed theme is byte-for-byte the
 * preset/custom result). 50 is "standard", lower values soften the layer
 * separation, higher values strengthen it. The slider uses a step of 5; the
 * loader normalises unexpected values to the nearest step instead of throwing,
 * and the picker clamps out-of-range numbers.
 */
export const CONTRAST_PREFERENCES_KEY = 'superApi.theme-contrast.v1';
export const CONTRAST_PREFERENCES_VERSION = 1 as const;
export const CONTRAST_MIN = 0;
export const CONTRAST_MAX = 100;
export const CONTRAST_STEP = 5;
export const DEFAULT_CONTRAST = 50;

/** Named levels surfaced by the appearance UI. */
export const CONTRAST_LEVELS = ['soft', 'standard', 'clear', 'high'] as const;
export type ContrastLevel = (typeof CONTRAST_LEVELS)[number];

/**
 * Quick ticks: 柔和 25 / 标准 50 / 清晰 75 / 高对比 100. They are ordinary
 * slider stops, not a separate mode — the slider can still be dragged to any
 * multiple of five.
 */
export const CONTRAST_QUICK_TICKS = [25, 50, 75, 100] as const;

export const contrastPreferencesSchema = z.strictObject({
  version: z.literal(CONTRAST_PREFERENCES_VERSION),
  contrast: z.number().int().min(CONTRAST_MIN).max(CONTRAST_MAX),
});

export type ContrastPreferences = z.infer<typeof contrastPreferencesSchema>;

export const DEFAULT_CONTRAST_PREFERENCES: ContrastPreferences = {
  version: CONTRAST_PREFERENCES_VERSION,
  contrast: DEFAULT_CONTRAST,
};

/** Clamp to 0–100 and snap to the 5-point slider grid. */
export function normalizeContrast(value: number): number {
  if (!Number.isFinite(value)) return DEFAULT_CONTRAST;
  const clamped = Math.max(CONTRAST_MIN, Math.min(CONTRAST_MAX, value));
  const snapped =
    Math.round(clamped / CONTRAST_STEP) * CONTRAST_STEP;
  return Math.max(CONTRAST_MIN, Math.min(CONTRAST_MAX, snapped));
}

/** True when `value` is already a valid slider position (0–100, multiple of 5). */
export function isContrastStep(value: number): boolean {
  return (
    Number.isInteger(value) &&
    value >= CONTRAST_MIN &&
    value <= CONTRAST_MAX &&
    value % CONTRAST_STEP === 0
  );
}

/**
 * Map a contrast value onto one of the four named levels. The bands are
 * centred around the quick ticks so every tick reports its own name.
 */
export function contrastLevelFor(contrast: number): ContrastLevel {
  const value = normalizeContrast(contrast);
  if (value >= 88) return 'high';
  if (value >= 63) return 'clear';
  if (value >= 38) return 'standard';
  return 'soft';
}

function resolveStorage(
  storage?: ThemePreferencesStorage,
): ThemePreferencesStorage {
  if (storage) return storage;
  const localStorage = (globalThis as {
    localStorage?: ThemePreferencesStorage;
  }).localStorage;
  if (!localStorage) {
    throw new Error('ContrastPreferences: localStorage is unavailable.');
  }
  return localStorage;
}

/** Load the persisted contrast; never throws for old/corrupt localStorage. */
export function loadContrastPreferences(
  storage?: ThemePreferencesStorage,
): ContrastPreferences {
  try {
    const raw = resolveStorage(storage).getItem(CONTRAST_PREFERENCES_KEY);
    if (!raw) return { ...DEFAULT_CONTRAST_PREFERENCES };
    const parsed = contrastPreferencesSchema.safeParse(JSON.parse(raw));
    if (!parsed.success) return { ...DEFAULT_CONTRAST_PREFERENCES };
    return {
      version: CONTRAST_PREFERENCES_VERSION,
      contrast: normalizeContrast(parsed.data.contrast),
    };
  } catch {
    return { ...DEFAULT_CONTRAST_PREFERENCES };
  }
}

/** Persist the contrast. Returns false instead of throwing on a quota error. */
export function saveContrastPreferences(
  preferences: ContrastPreferences,
  storage?: ThemePreferencesStorage,
): boolean {
  try {
    const parsed = contrastPreferencesSchema.parse(preferences);
    const next: ContrastPreferences = {
      version: CONTRAST_PREFERENCES_VERSION,
      contrast: normalizeContrast(parsed.contrast),
    };
    resolveStorage(storage).setItem(
      CONTRAST_PREFERENCES_KEY,
      JSON.stringify(next),
    );
    return true;
  } catch {
    return false;
  }
}

export function saveContrast(
  contrast: number,
  storage?: ThemePreferencesStorage,
): boolean {
  return saveContrastPreferences(
    { version: CONTRAST_PREFERENCES_VERSION, contrast: normalizeContrast(contrast) },
    storage,
  );
}