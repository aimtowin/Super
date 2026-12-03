import { z } from "zod";

// ---------------------------------------------------------------------------
// Library index preferences (2.5.1 stage 4)
// ---------------------------------------------------------------------------

/**
 * 资源库索引页的本地偏好（应用全局、跨重启）。
 *
 * - `order`：最近资源库在索引中的手动顺序（绝对路径）。列表按此顺序显示；
 *   未登记的新记录追加在末尾，打开资源库不会自动置顶。
 * - `displayNames`：索引中只覆盖显示名称，不写库元数据、不改磁盘目录名；
 *   打开后的工作区仍以库内真实名称为准。
 * - `syncTutorialSeen`：WebDAV 同步建议教程是否已提示过；只影响是否主动
 *   弹出，不影响入口本身。
 *
 * 最近资源库本身仍由 Main 的 `recent-library.json` 管理；本文件只保存展示
 * 层偏好，因此旧记录（无 libraryId 等）不需要迁移。
 */
export interface LibraryIndexPreferences {
  readonly version: 1;
  readonly order: readonly string[];
  readonly displayNames: Readonly<Record<string, string>>;
  readonly syncTutorialSeen: boolean;
}

export interface LibraryIndexStorage {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
  removeItem(key: string): void;
}

const MAX_TRACKED_LIBRARIES = 64;
const MAX_NAME_LENGTH = 200;

const libraryIndexPreferencesSchema = z.object({
  version: z.literal(1),
  order: z.array(z.string().min(1).max(4096)).max(MAX_TRACKED_LIBRARIES),
  displayNames: z
    .record(z.string().min(1).max(4096), z.string().min(1).max(MAX_NAME_LENGTH))
    .optional(),
  syncTutorialSeen: z.boolean().optional(),
});

export const LIBRARY_INDEX_PREFERENCES_KEY = "superApi.library-index.v1";

export const DEFAULT_LIBRARY_INDEX_PREFERENCES: LibraryIndexPreferences = {
  version: 1,
  order: [],
  displayNames: {},
  syncTutorialSeen: false,
};

function resolveStorage(storage?: LibraryIndexStorage): LibraryIndexStorage {
  if (storage) return storage;
  const ls = (globalThis as { localStorage?: LibraryIndexStorage })
    .localStorage;
  if (!ls) {
    throw new Error(
      "LibraryIndexPreferences: no storage provided and globalThis.localStorage is not available.",
    );
  }
  return ls;
}

export function loadLibraryIndexPreferences(
  storage?: LibraryIndexStorage,
): LibraryIndexPreferences {
  try {
    const raw = resolveStorage(storage).getItem(LIBRARY_INDEX_PREFERENCES_KEY);
    if (!raw) return DEFAULT_LIBRARY_INDEX_PREFERENCES;
    const parsed = libraryIndexPreferencesSchema.safeParse(JSON.parse(raw));
    if (!parsed.success) return DEFAULT_LIBRARY_INDEX_PREFERENCES;
    return {
      version: 1,
      order: [...new Set(parsed.data.order)],
      displayNames: { ...(parsed.data.displayNames ?? {}) },
      syncTutorialSeen: parsed.data.syncTutorialSeen ?? false,
    };
  } catch {
    return DEFAULT_LIBRARY_INDEX_PREFERENCES;
  }
}

/** Returns false when persistence failed so callers can report it honestly. */
export function saveLibraryIndexPreferences(
  prefs: LibraryIndexPreferences,
  storage?: LibraryIndexStorage,
): boolean {
  try {
    const parsed = libraryIndexPreferencesSchema.parse({
      version: 1,
      order: [...new Set(prefs.order)].slice(0, MAX_TRACKED_LIBRARIES),
      displayNames: prefs.displayNames,
      syncTutorialSeen: prefs.syncTutorialSeen,
    });
    resolveStorage(storage).setItem(
      LIBRARY_INDEX_PREFERENCES_KEY,
      JSON.stringify(parsed),
    );
    return true;
  } catch {
    return false;
  }
}

export interface OrderedLibraryEntry {
  readonly path: string;
  readonly name: string;
}

/**
 * 按手动顺序重排最近库；未出现在 order 中的记录保持 Main 返回的先后顺序并
 * 追加到末尾。重复/失效的 order 项不会产生幽灵行。
 */
export function orderRecentLibraries<T extends OrderedLibraryEntry>(
  entries: readonly T[],
  order: readonly string[],
): T[] {
  if (order.length === 0) return [...entries];
  const rank = new Map<string, number>();
  order.forEach((path, index) => {
    if (!rank.has(path)) rank.set(path, index);
  });
  return [...entries].sort((left, right) => {
    const leftRank = rank.get(left.path);
    const rightRank = rank.get(right.path);
    if (leftRank === undefined && rightRank === undefined) return 0;
    if (leftRank === undefined) return 1;
    if (rightRank === undefined) return -1;
    return leftRank - rightRank;
  });
}

/** 索引中显示的名称：优先用户覆盖，其次 Main 记录的显示名。 */
export function indexedLibraryName(
  entry: OrderedLibraryEntry,
  displayNames: Readonly<Record<string, string>>,
): string {
  return displayNames[entry.path] ?? entry.name;
}

export function withLibraryOrder(
  prefs: LibraryIndexPreferences,
  order: readonly string[],
): LibraryIndexPreferences {
  return { ...prefs, order: [...new Set(order)] };
}

/** Empty/blank name removes the override so the real library name shows again. */
export function withLibraryDisplayName(
  prefs: LibraryIndexPreferences,
  path: string,
  name: string,
): LibraryIndexPreferences {
  const trimmed = name.trim().slice(0, MAX_NAME_LENGTH);
  const next = { ...prefs.displayNames };
  if (trimmed.length === 0) delete next[path];
  else next[path] = trimmed;
  return { ...prefs, displayNames: next };
}

export function withoutLibraryPath(
  prefs: LibraryIndexPreferences,
  path: string,
): LibraryIndexPreferences {
  const nextNames = { ...prefs.displayNames };
  delete nextNames[path];
  return {
    ...prefs,
    order: prefs.order.filter((candidate) => candidate !== path),
    displayNames: nextNames,
  };
}

export function withSyncTutorialSeen(
  prefs: LibraryIndexPreferences,
  seen: boolean,
): LibraryIndexPreferences {
  return { ...prefs, syncTutorialSeen: seen };
}