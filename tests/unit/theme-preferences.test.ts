import { describe, expect, it } from 'vitest';

import {
  DEFAULT_THEME_PREFERENCE,
  DEFAULT_THEME_PREFERENCES,
  THEME_PREF_KEY,
  loadThemePreferences,
  readSystemTheme,
  resolveEffectiveTheme,
  setStoredTheme,
} from '../../src/renderer/theme';

function memoryStorage() {
  const memory = new Map<string, string>();
  return {
    getItem: (key: string) => memory.get(key) ?? null,
    setItem: (key: string, value: string) => {
      memory.set(key, value);
    },
    removeItem: (key: string) => {
      memory.delete(key);
    },
    memory,
  };
}

describe('theme preferences', () => {
  it('defaults to dark (2.5.5 first-run product default)', () => {
    const storage = memoryStorage();
    expect(loadThemePreferences(storage).theme).toBe(DEFAULT_THEME_PREFERENCE);
    expect(DEFAULT_THEME_PREFERENCE).toBe('dark');
    expect(DEFAULT_THEME_PREFERENCES).toEqual({ version: 1, theme: 'dark' });
  });

  it('round-trips light/dark/system through injectable storage', () => {
    const storage = memoryStorage();
    setStoredTheme('light', storage);
    expect(loadThemePreferences(storage).theme).toBe('light');
    setStoredTheme('system', storage);
    expect(loadThemePreferences(storage).theme).toBe('system');
    expect(storage.memory.get(THEME_PREF_KEY)).toContain('"system"');
  });

  it('keeps a saved preference ahead of the new dark default', () => {
    // Old installs may have persisted light / system / dark; only an absent
    // record falls back to the new dark default.
    for (const theme of ['light', 'system', 'dark'] as const) {
      const storage = memoryStorage();
      setStoredTheme(theme, storage);
      expect(loadThemePreferences(storage).theme).toBe(theme);
    }

    // A record written by 2.5.4 in the same v1 envelope is untouched.
    const legacy = memoryStorage();
    legacy.memory.set(THEME_PREF_KEY, JSON.stringify({ version: 1, theme: 'light' }));
    expect(loadThemePreferences(legacy).theme).toBe('light');
  });

  it('falls back to the dark default on corrupt or unreadable storage', () => {
    const storage = memoryStorage();
    storage.setItem(THEME_PREF_KEY, '{not-json');
    expect(loadThemePreferences(storage).theme).toBe('dark');

    storage.setItem(THEME_PREF_KEY, JSON.stringify({ version: 1, theme: 'sepia' }));
    expect(loadThemePreferences(storage).theme).toBe('dark');

    storage.setItem(THEME_PREF_KEY, JSON.stringify({ version: 2, theme: 'light' }));
    expect(loadThemePreferences(storage).theme).toBe('dark');
  });
});

describe('resolveEffectiveTheme', () => {
  it('returns explicit preference as-is', () => {
    expect(resolveEffectiveTheme('light', 'dark')).toBe('light');
    expect(resolveEffectiveTheme('dark', 'light')).toBe('dark');
  });

  it('follows system when preference is system', () => {
    expect(resolveEffectiveTheme('system', 'light')).toBe('light');
    expect(resolveEffectiveTheme('system', 'dark')).toBe('dark');
  });

  it('resolves the default dark preference without consulting the OS theme', () => {
    expect(resolveEffectiveTheme(DEFAULT_THEME_PREFERENCE, 'light')).toBe('dark');
    expect(resolveEffectiveTheme(DEFAULT_THEME_PREFERENCE, 'dark')).toBe('dark');
  });
});

describe('readSystemTheme E2E override', () => {
  it('honors __SUPER_E2E_THEME__ when present', () => {
    const previous = (globalThis as { __SUPER_E2E_THEME__?: string })
      .__SUPER_E2E_THEME__;
    try {
      (globalThis as { __SUPER_E2E_THEME__?: string }).__SUPER_E2E_THEME__ =
        'light';
      expect(readSystemTheme(() => ({ matches: false }))).toBe('light');
      (globalThis as { __SUPER_E2E_THEME__?: string }).__SUPER_E2E_THEME__ =
        'dark';
      expect(readSystemTheme(() => ({ matches: true }))).toBe('dark');
    } finally {
      if (previous === undefined) {
        delete (globalThis as { __SUPER_E2E_THEME__?: string })
          .__SUPER_E2E_THEME__;
      } else {
        (globalThis as { __SUPER_E2E_THEME__?: string }).__SUPER_E2E_THEME__ =
          previous;
      }
    }
  });
});