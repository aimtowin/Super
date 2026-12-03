import { z } from 'zod';

import type { ThemePreferencesStorage } from './theme-preferences';

export const APP_FONT_SIZE_LEVELS = [1, 2, 3, 4, 5, 6] as const;
export type AppFontSizeLevel = (typeof APP_FONT_SIZE_LEVELS)[number];

export const APP_FONT_SIZE_PREFERENCES_KEY = 'superApi.font-size.v1';
export const DEFAULT_APP_FONT_SIZE_LEVEL: AppFontSizeLevel = 4;

const appFontSizePreferencesSchema = z.object({
  version: z.literal(1),
  level: z.union([
    z.literal(1),
    z.literal(2),
    z.literal(3),
    z.literal(4),
    z.literal(5),
    z.literal(6),
  ]),
});

export type AppFontSizePreferences = z.infer<typeof appFontSizePreferencesSchema>;

const SCALE_BY_LEVEL: Readonly<Record<AppFontSizeLevel, number>> = {
  1: 0.9,
  2: 1,
  3: 1.1,
  4: 1.2,
  5: 1.3,
  6: 1.4,
};

/**
 * Human-readable body-text size per level, so the appearance page can show
 * "约 15.5px" next to the raw 1–6 scale (Antigravity-style affordance).
 * These are display approximations, not new persisted state.
 */
export const APP_FONT_SIZE_REFERENCE_PX: Readonly<
  Record<AppFontSizeLevel, string>
> = {
  1: '12',
  2: '13',
  3: '14',
  4: '15.5',
  5: '17',
  6: '18',
};

/** Reference px for one level, e.g. `4` → `"15.5"`. */
export function appFontSizeReferencePx(level: AppFontSizeLevel): string {
  return APP_FONT_SIZE_REFERENCE_PX[level];
}

/** Comma-free list used by the settings hint line. */
export const APP_FONT_SIZE_REFERENCE_LABEL = APP_FONT_SIZE_LEVELS.map(
  (level) => APP_FONT_SIZE_REFERENCE_PX[level],
).join(' / ');

export function clampAppFontSizeLevel(value: number): AppFontSizeLevel {
  const rounded = Math.round(value);
  return APP_FONT_SIZE_LEVELS.includes(rounded as AppFontSizeLevel)
    ? (rounded as AppFontSizeLevel)
    : DEFAULT_APP_FONT_SIZE_LEVEL;
}

export function appFontScaleForLevel(level: AppFontSizeLevel): number {
  return SCALE_BY_LEVEL[level];
}

function resolveStorage(
  storage?: ThemePreferencesStorage,
): ThemePreferencesStorage {
  if (storage) return storage;
  const localStorage = (globalThis as {
    localStorage?: ThemePreferencesStorage;
  }).localStorage;
  if (!localStorage) {
    throw new Error('AppFontSizePreferences: localStorage is unavailable.');
  }
  return localStorage;
}

export function loadAppFontSizePreferences(
  storage?: ThemePreferencesStorage,
): AppFontSizePreferences {
  try {
    const raw = resolveStorage(storage).getItem(APP_FONT_SIZE_PREFERENCES_KEY);
    if (!raw) return { version: 1, level: DEFAULT_APP_FONT_SIZE_LEVEL };
    const parsed = appFontSizePreferencesSchema.safeParse(JSON.parse(raw));
    return parsed.success
      ? parsed.data
      : { version: 1, level: DEFAULT_APP_FONT_SIZE_LEVEL };
  } catch {
    return { version: 1, level: DEFAULT_APP_FONT_SIZE_LEVEL };
  }
}

export function saveAppFontSizeLevel(
  level: AppFontSizeLevel,
  storage?: ThemePreferencesStorage,
): boolean {
  try {
    resolveStorage(storage).setItem(
      APP_FONT_SIZE_PREFERENCES_KEY,
      JSON.stringify({ version: 1, level }),
    );
    return true;
  } catch {
    return false;
  }
}

/** Applies only a renderer CSS variable; it never changes system/browser zoom. */
export function applyAppFontSizeLevel(level: AppFontSizeLevel): void {
  if (typeof document === 'undefined') return;
  document.documentElement.style.setProperty(
    '--app-font-scale',
    String(appFontScaleForLevel(level)),
  );
}
