import { z } from "zod";

// ---------------------------------------------------------------------------
// Module visibility preferences (2.5.1 stage 2 / 阶段 5 Ribbon 接线)
// ---------------------------------------------------------------------------

/**
 * 主窗口可隐藏模块的显隐偏好。
 *
 * 2.5.1 阶段 2 只建立状态、持久化和组件接线；阶段 5 的「窗口与模块」页签
 * 再提供可见开关。三项都是应用全局偏好（跨资源库、跨工作区、跨重启），
 * 缺省全部可见，隐藏只影响外观，不清空任何导航、选区或检查器数据。
 *
 * 「自定义模块布局」「后台任务」「诊断日志」是阶段 5 的普通命令按钮，不是
 * 这里的显隐项，因此不进入本 schema。
 */
export type ModuleVisibilityModuleId =
  | "directoryTree"
  | "collections"
  | "inspector";

export interface ModuleVisibilityPreferences {
  readonly version: 1;
  /** 左侧目录树（托管目录 + 链接目录）。 */
  readonly directoryTree: boolean;
  /** 左侧合集 / 智能合集分区。 */
  readonly collections: boolean;
  /** 右侧检查器面板。 */
  readonly inspector: boolean;
}

export interface ModuleVisibilityStorage {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
  removeItem(key: string): void;
}

const moduleVisibilityPreferencesSchema = z.object({
  version: z.literal(1),
  directoryTree: z.boolean(),
  collections: z.boolean(),
  inspector: z.boolean(),
});

export const MODULE_VISIBILITY_PREF_KEY = "superApi.module-visibility.v1";

/** 首次运行 / 空存储 / 损坏数据：三项全部可见。 */
export const DEFAULT_MODULE_VISIBILITY_PREFERENCES: ModuleVisibilityPreferences =
  {
    version: 1,
    directoryTree: true,
    collections: true,
    inspector: true,
  };

export const MODULE_VISIBILITY_MODULE_IDS: readonly ModuleVisibilityModuleId[] = [
  "directoryTree",
  "collections",
  "inspector",
];

function resolveStorage(
  storage?: ModuleVisibilityStorage,
): ModuleVisibilityStorage {
  if (storage) return storage;
  const ls = (globalThis as { localStorage?: ModuleVisibilityStorage })
    .localStorage;
  if (!ls) {
    throw new Error(
      "ModuleVisibilityPreferences: no storage provided and globalThis.localStorage is not available.",
    );
  }
  return ls;
}

export function loadModuleVisibilityPreferences(
  storage?: ModuleVisibilityStorage,
): ModuleVisibilityPreferences {
  try {
    const raw = resolveStorage(storage).getItem(MODULE_VISIBILITY_PREF_KEY);
    if (!raw) return DEFAULT_MODULE_VISIBILITY_PREFERENCES;
    const parsed = moduleVisibilityPreferencesSchema.safeParse(JSON.parse(raw));
    if (!parsed.success) return DEFAULT_MODULE_VISIBILITY_PREFERENCES;
    return parsed.data;
  } catch {
    return DEFAULT_MODULE_VISIBILITY_PREFERENCES;
  }
}

/** Returns false when persistence failed so the caller can report it honestly. */
export function saveModuleVisibilityPreferences(
  prefs: ModuleVisibilityPreferences,
  storage?: ModuleVisibilityStorage,
): boolean {
  try {
    const parsed = moduleVisibilityPreferencesSchema.parse(prefs);
    resolveStorage(storage).setItem(
      MODULE_VISIBILITY_PREF_KEY,
      JSON.stringify(parsed),
    );
    return true;
  } catch {
    return false;
  }
}

export function withModuleVisible(
  prefs: ModuleVisibilityPreferences,
  moduleId: ModuleVisibilityModuleId,
  visible: boolean,
): ModuleVisibilityPreferences {
  switch (moduleId) {
    case "directoryTree":
      return { ...prefs, directoryTree: visible };
    case "collections":
      return { ...prefs, collections: visible };
    case "inspector":
      return { ...prefs, inspector: visible };
  }
}

/**
 * 左侧面板只有在「目录树」或「合集/智能合集」至少一项可见时才需要占位；
 * 两项都隐藏时整块左侧面板收起，但左侧的展开状态本身不被覆写。
 */
export function isLeftPaneNeeded(
  prefs: ModuleVisibilityPreferences,
): boolean {
  return prefs.directoryTree || prefs.collections;
}

export function isRightPaneNeeded(
  prefs: ModuleVisibilityPreferences,
): boolean {
  return prefs.inspector;
}