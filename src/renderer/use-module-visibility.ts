import { useCallback, useEffect, useRef, useState } from "react";

import {
  DEFAULT_MODULE_VISIBILITY_PREFERENCES,
  loadModuleVisibilityPreferences,
  saveModuleVisibilityPreferences,
  withModuleVisible,
  type ModuleVisibilityModuleId,
  type ModuleVisibilityPreferences,
  type ModuleVisibilityStorage,
} from "./module-visibility-preferences";

export interface UseModuleVisibilityOptions {
  storage?: ModuleVisibilityStorage;
  /** Called when persistence fails so the shell can surface an honest error. */
  onPersistError?: () => void;
}

export interface UseModuleVisibilityReturn {
  visibility: ModuleVisibilityPreferences;
  isVisible: (moduleId: ModuleVisibilityModuleId) => boolean;
  setModuleVisible: (
    moduleId: ModuleVisibilityModuleId,
    visible: boolean,
  ) => void;
  toggleModule: (moduleId: ModuleVisibilityModuleId) => void;
}

function readModule(
  prefs: ModuleVisibilityPreferences,
  moduleId: ModuleVisibilityModuleId,
): boolean {
  switch (moduleId) {
    case "directoryTree":
      return prefs.directoryTree;
    case "collections":
      return prefs.collections;
    case "inspector":
      return prefs.inspector;
  }
}

/**
 * 应用全局的模块显隐状态（2.5.1 阶段 2）。
 *
 * 读一次 localStorage，之后每次切换提交到状态并在副作用里持久化；写入失败
 * 时保留内存状态并回调 onPersistError，而不是假装已经保存。缺省三项全部可见。
 */
export function useModuleVisibility(
  options: UseModuleVisibilityOptions = {},
): UseModuleVisibilityReturn {
  const { storage, onPersistError } = options;
  const [visibility, setVisibility] = useState<ModuleVisibilityPreferences>(() =>
    loadModuleVisibilityPreferences(storage),
  );
  const loadedRef = useRef(false);

  useEffect(() => {
    if (!loadedRef.current) {
      loadedRef.current = true;
      return;
    }
    if (!saveModuleVisibilityPreferences(visibility, storage)) {
      onPersistError?.();
      return;
    }
    // Storage may silently drop writes; surface that instead of claiming success.
    const reloaded = loadModuleVisibilityPreferences(storage);
    if (
      reloaded.directoryTree !== visibility.directoryTree ||
      reloaded.collections !== visibility.collections ||
      reloaded.inspector !== visibility.inspector
    ) {
      onPersistError?.();
    }
  }, [onPersistError, storage, visibility]);

  const setModuleVisible = useCallback(
    (moduleId: ModuleVisibilityModuleId, visible: boolean) => {
      setVisibility((current) => withModuleVisible(current, moduleId, visible));
    },
    [],
  );

  const toggleModule = useCallback((moduleId: ModuleVisibilityModuleId) => {
    setVisibility((current) =>
      withModuleVisible(current, moduleId, !readModule(current, moduleId)),
    );
  }, []);

  const isVisible = useCallback(
    (moduleId: ModuleVisibilityModuleId) => readModule(visibility, moduleId),
    [visibility],
  );

  return { visibility, isVisible, setModuleVisible, toggleModule };
}

export { DEFAULT_MODULE_VISIBILITY_PREFERENCES };