import { useCallback, useEffect, useRef, useState } from "react";

import {
  DEFAULT_LIBRARY_INDEX_PREFERENCES,
  loadLibraryIndexPreferences,
  saveLibraryIndexPreferences,
  withLibraryDisplayName,
  withLibraryOrder,
  withSyncTutorialSeen,
  withoutLibraryPath,
  type LibraryIndexPreferences,
  type LibraryIndexStorage,
} from "./library-index-preferences";

export interface UseLibraryIndexPreferencesOptions {
  storage?: LibraryIndexStorage;
  onPersistError?: () => void;
}

export interface UseLibraryIndexPreferencesReturn {
  preferences: LibraryIndexPreferences;
  setOrder: (order: readonly string[]) => void;
  setDisplayName: (path: string, name: string) => void;
  forgetLibrary: (path: string) => void;
  setSyncTutorialSeen: (seen: boolean) => void;
}

/**
 * 资源库索引的展示层偏好（手动顺序 / 索引显示名 / 同步教程已提示）。
 * 与最近库存储分离：写入失败时保留内存状态并回调，不伪装成功。
 */
export function useLibraryIndexPreferences(
  options: UseLibraryIndexPreferencesOptions = {},
): UseLibraryIndexPreferencesReturn {
  const { storage, onPersistError } = options;
  const [preferences, setPreferences] = useState<LibraryIndexPreferences>(() =>
    loadLibraryIndexPreferences(storage),
  );
  const loadedRef = useRef(false);

  // Persist after every committed change (never for the initial load), and
  // report a failed write instead of pretending it was saved.
  useEffect(() => {
    if (!loadedRef.current) {
      loadedRef.current = true;
      return;
    }
    if (!saveLibraryIndexPreferences(preferences, storage)) onPersistError?.();
  }, [onPersistError, preferences, storage]);

  const setOrder = useCallback((order: readonly string[]) => {
    setPreferences((current) => withLibraryOrder(current, order));
  }, []);

  const setDisplayName = useCallback((path: string, name: string) => {
    setPreferences((current) => withLibraryDisplayName(current, path, name));
  }, []);

  const forgetLibrary = useCallback((path: string) => {
    setPreferences((current) => withoutLibraryPath(current, path));
  }, []);

  const setSyncTutorialSeen = useCallback((seen: boolean) => {
    setPreferences((current) => withSyncTutorialSeen(current, seen));
  }, []);

  return {
    preferences,
    setOrder,
    setDisplayName,
    forgetLibrary,
    setSyncTutorialSeen,
  };
}

export { DEFAULT_LIBRARY_INDEX_PREFERENCES };