import { z } from "zod";

// ---------------------------------------------------------------------------
// Ribbon preferences (2.5.1 stage 5)
// ---------------------------------------------------------------------------

/**
 * Windows 上侧边栏（Ribbon）的折叠状态与当前页签。
 *
 * 折叠由用户手动控制：窄窗口或最小尺寸不会自动折叠，滚动只影响第二层命令带。
 * 页签默认「常用」；折叠状态下仍保留三个页签，点击页签会展开功能区。
 */
export type RibbonTabId = "home" | "library" | "window";

export interface RibbonPreferences {
  readonly version: 1;
  readonly collapsed: boolean;
  readonly activeTab: RibbonTabId;
}

export interface RibbonPreferencesStorage {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
  removeItem(key: string): void;
}

const ribbonPreferencesSchema = z.object({
  version: z.literal(1),
  collapsed: z.boolean(),
  activeTab: z.enum(["home", "library", "window"]),
});

export const RIBBON_PREFERENCES_KEY = "superApi.ribbon.v1";

export const RIBBON_TAB_IDS: readonly RibbonTabId[] = [
  "home",
  "library",
  "window",
];

export const DEFAULT_RIBBON_PREFERENCES: RibbonPreferences = {
  version: 1,
  collapsed: false,
  activeTab: "home",
};

function resolveStorage(
  storage?: RibbonPreferencesStorage,
): RibbonPreferencesStorage {
  if (storage) return storage;
  const ls = (globalThis as { localStorage?: RibbonPreferencesStorage })
    .localStorage;
  if (!ls) {
    throw new Error(
      "RibbonPreferences: no storage provided and globalThis.localStorage is not available.",
    );
  }
  return ls;
}

export function loadRibbonPreferences(
  storage?: RibbonPreferencesStorage,
): RibbonPreferences {
  try {
    const raw = resolveStorage(storage).getItem(RIBBON_PREFERENCES_KEY);
    if (!raw) return DEFAULT_RIBBON_PREFERENCES;
    const parsed = ribbonPreferencesSchema.safeParse(JSON.parse(raw));
    if (!parsed.success) return DEFAULT_RIBBON_PREFERENCES;
    return parsed.data;
  } catch {
    return DEFAULT_RIBBON_PREFERENCES;
  }
}

/** Returns false when persistence failed so the shell can report it honestly. */
export function saveRibbonPreferences(
  prefs: RibbonPreferences,
  storage?: RibbonPreferencesStorage,
): boolean {
  try {
    const parsed = ribbonPreferencesSchema.parse(prefs);
    resolveStorage(storage).setItem(
      RIBBON_PREFERENCES_KEY,
      JSON.stringify(parsed),
    );
    return true;
  } catch {
    return false;
  }
}

export function withRibbonCollapsed(
  prefs: RibbonPreferences,
  collapsed: boolean,
): RibbonPreferences {
  return { ...prefs, collapsed };
}

export function withRibbonTab(
  prefs: RibbonPreferences,
  activeTab: RibbonTabId,
): RibbonPreferences {
  return { ...prefs, activeTab };
}