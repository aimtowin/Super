import { describe, expect, it } from 'vitest';

import {
  CONTRAST_LEVELS,
  CONTRAST_MAX,
  CONTRAST_MIN,
  CONTRAST_PREFERENCES_KEY,
  CONTRAST_QUICK_TICKS,
  CONTRAST_STEP,
  DEFAULT_CONTRAST,
  DEFAULT_CONTRAST_PREFERENCES,
  contrastLevelFor,
  contrastPreferencesSchema,
  isContrastStep,
  loadContrastPreferences,
  normalizeContrast,
  saveContrast,
  saveContrastPreferences,
} from '../../src/renderer/theme/contrast-preferences';

function memoryStorage(options?: { throwOnRead?: boolean; throwOnWrite?: boolean }) {
  const memory = new Map<string, string>();
  return {
    getItem: (key: string) => {
      if (options?.throwOnRead) throw new Error('storage unavailable');
      return memory.get(key) ?? null;
    },
    setItem: (key: string, value: string) => {
      if (options?.throwOnWrite) throw new Error('quota');
      memory.set(key, value);
    },
    removeItem: (key: string) => memory.delete(key),
    memory,
  };
}

describe('contrast preference contract v1', () => {
  it('uses the documented storage key, default, range and step', () => {
    expect(CONTRAST_PREFERENCES_KEY).toBe('superApi.theme-contrast.v1');
    expect(DEFAULT_CONTRAST).toBe(50);
    expect(CONTRAST_MIN).toBe(0);
    expect(CONTRAST_MAX).toBe(100);
    expect(CONTRAST_STEP).toBe(5);
    expect(CONTRAST_QUICK_TICKS).toEqual([25, 50, 75, 100]);
    expect(CONTRAST_LEVELS).toEqual(['soft', 'standard', 'clear', 'high']);
    expect(DEFAULT_CONTRAST_PREFERENCES).toEqual({ version: 1, contrast: 50 });
  });

  it('clamps and snaps values onto the 0–100 / step-5 grid', () => {
    expect(normalizeContrast(-40)).toBe(0);
    expect(normalizeContrast(0)).toBe(0);
    expect(normalizeContrast(24)).toBe(25);
    expect(normalizeContrast(37)).toBe(35);
    expect(normalizeContrast(38)).toBe(40);
    expect(normalizeContrast(50)).toBe(50);
    expect(normalizeContrast(98)).toBe(100);
    expect(normalizeContrast(140)).toBe(100);
    expect(normalizeContrast(Number.NaN)).toBe(50);
  });

  it('recognises valid slider stops', () => {
    expect(isContrastStep(0)).toBe(true);
    expect(isContrastStep(75)).toBe(true);
    expect(isContrastStep(100)).toBe(true);
    expect(isContrastStep(37)).toBe(false);
    expect(isContrastStep(105)).toBe(false);
    expect(isContrastStep(-5)).toBe(false);
  });

  it('maps values onto the four named levels', () => {
    expect(contrastLevelFor(0)).toBe('soft');
    expect(contrastLevelFor(25)).toBe('soft');
    expect(contrastLevelFor(37)).toBe('soft');
    expect(contrastLevelFor(50)).toBe('standard');
    expect(contrastLevelFor(62)).toBe('standard');
    expect(contrastLevelFor(75)).toBe('clear');
    expect(contrastLevelFor(87)).toBe('clear');
    expect(contrastLevelFor(100)).toBe('high');
  });

  it('strictly validates the persisted record', () => {
    expect(contrastPreferencesSchema.parse({ version: 1, contrast: 75 })).toEqual({
      version: 1,
      contrast: 75,
    });

    for (const invalid of [
      { version: 2, contrast: 50 },
      { version: 1, contrast: -5 },
      { version: 1, contrast: 101 },
      { version: 1, contrast: 4.5 },
      { version: 1, contrast: '50' },
      { version: 1 },
      { version: 1, contrast: 50, extra: true },
    ]) {
      expect(contrastPreferencesSchema.safeParse(invalid).success).toBe(false);
    }
  });

  it('loads defaults for missing, corrupt or out-of-range storage without throwing', () => {
    const storage = memoryStorage();
    expect(loadContrastPreferences(storage)).toEqual({ version: 1, contrast: 50 });

    storage.memory.set(CONTRAST_PREFERENCES_KEY, '{not-json');
    expect(loadContrastPreferences(storage)).toEqual({ version: 1, contrast: 50 });

    storage.memory.set(CONTRAST_PREFERENCES_KEY, JSON.stringify({ version: 1, contrast: 150 }));
    expect(loadContrastPreferences(storage)).toEqual({ version: 1, contrast: 50 });

    // A persisted but off-grid value is snapped, not rejected.
    storage.memory.set(CONTRAST_PREFERENCES_KEY, JSON.stringify({ version: 1, contrast: 37 }));
    expect(loadContrastPreferences(storage)).toEqual({ version: 1, contrast: 35 });

    expect(loadContrastPreferences(memoryStorage({ throwOnRead: true }))).toEqual({
      version: 1,
      contrast: 50,
    });
  });

  it('round-trips through injectable storage and survives write failures', () => {
    const storage = memoryStorage();
    expect(saveContrast(75, storage)).toBe(true);
    expect(storage.memory.get(CONTRAST_PREFERENCES_KEY)).toBe(
      JSON.stringify({ version: 1, contrast: 75 }),
    );
    expect(loadContrastPreferences(storage)).toEqual({ version: 1, contrast: 75 });

    expect(saveContrastPreferences({ version: 1, contrast: 63 }, storage)).toBe(true);
    expect(storage.memory.get(CONTRAST_PREFERENCES_KEY)).toBe(
      JSON.stringify({ version: 1, contrast: 65 }),
    );

    expect(saveContrast(25, memoryStorage({ throwOnWrite: true }))).toBe(false);
    expect(saveContrastPreferences({ version: 1, contrast: 101 }, storage)).toBe(false);
  });

  it('ignores unrelated legacy localStorage keys', () => {
    const storage = memoryStorage();
    storage.memory.set('superApi.theme-profile.v2', JSON.stringify({ version: 2, preset: 'super-dark' }));
    storage.memory.set('superApi.custom-theme.v1', JSON.stringify({ version: 1, light: {}, dark: {} }));
    expect(loadContrastPreferences(storage)).toEqual({ version: 1, contrast: 50 });
  });
});