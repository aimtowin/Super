import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react';

import {
  applyBackgroundPreferences,
  loadBackgroundPreferences,
  saveBackgroundPreferences,
  type BackgroundPreferences,
} from './background-preferences';
import {
  loadContrastPreferences,
  normalizeContrast,
  saveContrast,
} from './contrast-preferences';
import {
  clearCustomTheme,
  loadCustomTheme,
  saveCustomTheme,
  type CustomTheme,
} from './custom-theme';
import { CUSTOM_THEME_COLOR_TOKENS } from './custom-theme';
import {
  migrateLegacyAccentIntoCustomTheme,
  resolveEffectiveThemeTokens,
} from './theme-composition';
import {
  loadThemeProfile,
  saveThemeProfile,
  THEME_PROFILE_VERSION,
  type ThemeProfile,
  type ThemeProfileId,
} from './theme-profiles';
import {
  applyResolvedTheme,
  loadThemePreferences,
  readSystemTheme,
  resolveEffectiveTheme,
  setStoredTheme,
  type ResolvedTheme,
  type ThemePreference,
  type ThemePreferencesStorage,
} from './theme-preferences';
import {
  applyAppFontSizeLevel,
  loadAppFontSizePreferences,
  saveAppFontSizeLevel,
  type AppFontSizeLevel,
} from './font-size-preferences';
import {
  applyAppFontColor,
  loadAppFontColorPreferences,
  saveAppFontColorId,
  type AppFontColorId,
} from './font-color-preferences';
import {
  applyAppFontFamily,
  loadAppFontFamilyPreferences,
  saveAppFontFamilyId,
  type AppFontFamilyId,
} from './font-family-preferences';

type ThemeContextValue = {
  readonly preference: ThemePreference;
  readonly resolved: ResolvedTheme;
  readonly customTheme: CustomTheme;
  readonly themeProfile: ThemeProfile;
  readonly backgroundPreferences: BackgroundPreferences;
  readonly contrast: number;
  readonly fontSizeLevel: AppFontSizeLevel;
  readonly fontColorId: AppFontColorId;
  readonly fontFamilyId: AppFontFamilyId;
  readonly themeRevision: number;
  readonly setTheme: (theme: ThemePreference) => void;
  readonly setCustomTheme: (theme: CustomTheme) => void;
  readonly resetCustomTheme: () => void;
  readonly setThemeProfile: (profile: ThemeProfileId) => void;
  readonly setContrast: (contrast: number) => void;
  readonly setBackgroundPreferences: (preferences: BackgroundPreferences) => boolean;
  readonly setFontSizeLevel: (level: AppFontSizeLevel) => void;
  readonly setFontColorId: (colorId: AppFontColorId) => void;
  readonly setFontFamilyId: (fontFamilyId: AppFontFamilyId) => void;
};

const ThemeContext = createContext<ThemeContextValue | null>(null);

export type ThemeProviderProps = {
  readonly children: ReactNode;
  readonly storage?: ThemePreferencesStorage;
  readonly initialPreference?: ThemePreference;
};

export function ThemeProvider({
  children,
  storage,
  initialPreference,
}: ThemeProviderProps) {
  const [preference, setPreferenceState] = useState<ThemePreference>(
    () => initialPreference ?? loadThemePreferences(storage).theme,
  );
  const [customTheme, setCustomThemeState] = useState<CustomTheme>(() =>
    // The legacy standalone accent preference migrates into a custom-theme
    // override here, once, before anything else reads the theme.
    migrateLegacyAccentIntoCustomTheme(loadCustomTheme(storage), storage),
  );
  const [themeProfile, setThemeProfileState] = useState<ThemeProfile>(() => loadThemeProfile(storage));
  const [backgroundPreferences, setBackgroundPreferencesState] = useState<BackgroundPreferences>(() => loadBackgroundPreferences(storage));
  const [contrast, setContrastState] = useState<number>(
    () => loadContrastPreferences(storage).contrast,
  );
  const [fontSizeLevel, setFontSizeLevelState] = useState<AppFontSizeLevel>(
    () => loadAppFontSizePreferences(storage).level,
  );
  const [fontColorId, setFontColorIdState] = useState<AppFontColorId>(
    () => loadAppFontColorPreferences(storage).colorId,
  );
  const [fontFamilyId, setFontFamilyIdState] = useState<AppFontFamilyId>(
    () => loadAppFontFamilyPreferences(storage).fontFamilyId,
  );
  const [systemTheme, setSystemTheme] = useState<ResolvedTheme>(() =>
    readSystemTheme(),
  );
  const [themeRevision, setThemeRevision] = useState(0);
  const themeSignatureRef = useRef('');

  const resolved = useMemo(
    () => resolveEffectiveTheme(preference, systemTheme),
    [preference, systemTheme],
  );

  useEffect(() => {
    applyResolvedTheme(resolved);
  }, [resolved]);

  useEffect(() => {
    if (typeof document === 'undefined') return;
    const root = document.documentElement;
    for (const token of CUSTOM_THEME_COLOR_TOKENS) {
      root.style.removeProperty(token);
    }
    const composition = resolveEffectiveThemeTokens({
      themeProfile,
      customTheme,
      resolved,
      contrast,
    });
    for (const [token, value] of Object.entries(composition.tokens)) {
      root.style.setProperty(token, value);
    }
    root.style.setProperty('--accent', composition.accentHex);
  }, [contrast, customTheme, resolved, themeProfile]);

  useEffect(() => {
    applyBackgroundPreferences(backgroundPreferences);
  }, [backgroundPreferences]);

  useEffect(() => {
    applyAppFontSizeLevel(fontSizeLevel);
  }, [fontSizeLevel]);

  useEffect(() => {
    applyAppFontFamily(fontFamilyId);
  }, [fontFamilyId]);

  useEffect(() => {
    const composition = resolveEffectiveThemeTokens({
      themeProfile,
      customTheme,
      resolved,
      contrast,
    });
    applyAppFontColor(fontColorId, resolved, {
      primary: composition.tokens['--ui-content-primary'] ?? (resolved === 'dark' ? '#f1f2ef' : '#1c1e1c'),
      secondary: composition.tokens['--ui-content-secondary'] ?? (resolved === 'dark' ? '#a9ada9' : '#5a5f5a'),
      tertiary: composition.tokens['--ui-content-tertiary'] ?? (resolved === 'dark' ? '#777c79' : '#8a8f8a'),
    });
  }, [contrast, customTheme, fontColorId, resolved, themeProfile]);

  useEffect(() => {
    const signature = `${resolved}:${contrast}:${JSON.stringify(customTheme)}:${JSON.stringify(themeProfile)}:${JSON.stringify(backgroundPreferences)}`;
    if (themeSignatureRef.current === signature) return;
    themeSignatureRef.current = signature;
    setThemeRevision((revision) => revision + 1);
  }, [backgroundPreferences, contrast, customTheme, resolved, themeProfile]);

  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return;
    const mq = window.matchMedia('(prefers-color-scheme: light)');
    const onChange = () => setSystemTheme(readSystemTheme());
    onChange();
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);

  const setTheme = useCallback(
    (next: ThemePreference) => {
      setStoredTheme(next, storage);
      setPreferenceState(next);
    },
    [storage],
  );

  const setCustomTheme = useCallback((next: CustomTheme) => {
    saveCustomTheme(next, storage);
    setCustomThemeState(next);
  }, [storage]);

  const resetCustomTheme = useCallback(() => {
    clearCustomTheme(storage);
    setCustomThemeState(loadCustomTheme(storage));
  }, [storage]);

  const setThemeProfile = useCallback((preset: ThemeProfileId) => {
    const next: ThemeProfile = { version: THEME_PROFILE_VERSION, preset, overrides: {} };
    saveThemeProfile(next, storage);
    setThemeProfileState(next);
    // Light/dark is orthogonal to the theme: picking a profile must not flip
    // the global light/dark preference.
  }, [storage]);

  const setBackgroundPreferences = useCallback((next: BackgroundPreferences) => {
    const saved = saveBackgroundPreferences(next, storage);
    if (saved) setBackgroundPreferencesState(next);
    return saved;
  }, [storage]);

  const setContrast = useCallback((next: number) => {
    const normalized = normalizeContrast(next);
    saveContrast(normalized, storage);
    setContrastState(normalized);
  }, [storage]);

  const setFontFamilyId = useCallback((next: AppFontFamilyId) => {
    // 保持默认外观不变：只有用户主动选择时才持久化并立即应用。
    saveAppFontFamilyId(next, storage);
    setFontFamilyIdState(next);
  }, [storage]);

  const setFontSizeLevel = useCallback((next: AppFontSizeLevel) => {
    saveAppFontSizeLevel(next, storage);
    setFontSizeLevelState(next);
  }, [storage]);

  const setFontColorId = useCallback((next: AppFontColorId) => {
    if (!saveAppFontColorId(next, storage)) return;
    setFontColorIdState(next);
  }, [storage]);

  const value = useMemo(
    () => ({
      preference,
      resolved,
      customTheme,
      themeProfile,
      backgroundPreferences,
      contrast,
      fontSizeLevel,
      fontColorId,
      fontFamilyId,
      themeRevision,
      setTheme,
      setCustomTheme,
      resetCustomTheme,
      setThemeProfile,
      setContrast,
      setBackgroundPreferences,
      setFontSizeLevel,
      setFontColorId,
      setFontFamilyId,
    }),
    [backgroundPreferences, contrast, customTheme, fontColorId, fontFamilyId, fontSizeLevel, preference, resetCustomTheme, resolved, setBackgroundPreferences, setContrast, setCustomTheme, setFontColorId, setFontFamilyId, setFontSizeLevel, setTheme, setThemeProfile, themeProfile, themeRevision],
  );

  return (
    <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>
  );
}

export function useTheme(): ThemeContextValue {
  const value = useContext(ThemeContext);
  if (!value) {
    throw new Error('useTheme must be used within ThemeProvider');
  }
  return value;
}
