import { useCallback, useLayoutEffect, useRef, useState, type Dispatch, type SetStateAction } from 'react';

export const MAX_WORKSPACES = 6;
export interface Workspace {
  id: string;
  name: string;
  values: Record<string, unknown>;
  scroll: {left: number; top: number};
  /**
   * 2.5.4：关闭最后一个工作区后自动生成的空白工作区标记。
   *
   * 该工作区没有用户内容；用户在其上发生任意内容导航（`updateWorkspaceValue`
   * 以除保留键 `'empty'` 外的 key 更新）时标记被清除，App 之后按普通工作区
   * 渲染内容。切换 / 新建工作区不影响该标记。
   */
  empty?: boolean;
}
export interface WorkspaceRegistry { activeId: string; items: Workspace[]; }
export function initialWorkspaces(): WorkspaceRegistry {
  return {activeId: 'main', items: [{id: 'main', name: '1', values: {}, scroll: {left: 0, top: 0}}]};
}

/** 下一个工作区显示名：现有数字名最大值 +1（忽略非数字名）。 */
export function nextWorkspaceName(items: readonly Workspace[]): string {
  let max = 0;
  for (const item of items) {
    const ordinal = Number.parseInt(item.name, 10);
    if (Number.isFinite(ordinal) && ordinal > max) max = ordinal;
  }
  return String(max + 1);
}

/**
 * 关闭最后一个工作区时替换进去的空白工作区：新 id、名字递增、空内容。
 * 同时保证 `items` 永远非空，`useWorkspaceValue` 的“活动工作区一定存在”
 * 假设不被破坏。
 */
export function createBlankWorkspace(items: readonly Workspace[] = []): Workspace {
  return {id: crypto.randomUUID(), name: nextWorkspaceName(items), values: {}, scroll: {left: 0, top: 0}, empty: true};
}

export function updateWorkspaceValue<T>(state: WorkspaceRegistry, key: string, action: SetStateAction<T>, fallback: T): WorkspaceRegistry {
  return {...state, items: state.items.map(item => {
    if (item.id !== state.activeId) return item;
    const before = Object.hasOwn(item.values, key) ? item.values[key] as T : fallback;
    const next = typeof action === 'function' ? (action as (value: T) => T)(before) : action;
    // 2.5.4：空白工作区上的任意内容导航都清除空白标记。保留键 'empty'
    // 留给显式的空白状态管理，不触发自动清除。即使写入值恰好等于默认值也
    // 视为已发生导航，否则关闭最后工作区后欢迎页不会被后续导航替换。
    const clearEmpty = key !== 'empty' && item.empty === true;
    if (!clearEmpty && Object.is(before, next)) return item;
    const updated: Workspace = {...item, values: Object.is(before, next) ? item.values : {...item.values, [key]: next}};
    if (clearEmpty) delete updated.empty;
    return updated;
  })};
}
export function closeWorkspace(state: WorkspaceRegistry, id: string): WorkspaceRegistry {
  const index = state.items.findIndex(item => item.id === id);
  // 2.5.4：允许关闭最后一个工作区——用空白工作区占位而不是忽略关闭动作。
  if (index >= 0 && state.items.length < 2) {
    // 沿用被关闭工作区的显示名，避免用户关闭「工作区 1」后看到突兀的「工作区 2」。
    const blank = {...createBlankWorkspace(), name: state.items[index]!.name};
    return {activeId: blank.id, items: [blank]};
  }
  if (index < 0) return state;
  const items = state.items.filter(item => item.id !== id);
  return {items, activeId: state.activeId === id ? items[Math.max(0,index - 1)]!.id : state.activeId};
}
export function useWorkspaces() {
  const [registry, setRegistry] = useState(initialWorkspaces);
  return {registry, setRegistry};
}
export type Workspaces = ReturnType<typeof useWorkspaces>;

/** Stable dispatchers preserve the contract of App's original useState setters. */
export function useWorkspaceValue<T>(manager: Workspaces, key: string, initial: T | (() => T)): [T, Dispatch<SetStateAction<T>>];
export function useWorkspaceValue<T = undefined>(manager: Workspaces, key: string): [T | undefined, Dispatch<SetStateAction<T | undefined>>];
export function useWorkspaceValue<T>(manager: Workspaces, key: string, initial?: T | (() => T)) {
  const [factory] = useState(() => ({initial}));
  const makeDefault = () => typeof factory.initial === 'function' ? (factory.initial as () => T)() : factory.initial as T;
  const id = manager.registry.activeId;
  const signature = manager.registry.items.map(item => item.id).join('|');
  const [cache, setCache] = useState(() => ({signature, defaults: new Map([[id, makeDefault()]])}));
  let defaults = cache.defaults;
  if (cache.signature !== signature || !defaults.has(id)) {
    defaults = new Map([...defaults].filter(([key]) => manager.registry.items.some(item => item.id === key)));
    if (!defaults.has(id)) defaults.set(id, makeDefault());
    setCache({signature, defaults});
  }
  const dispatchDefaults = useRef(defaults);
  useLayoutEffect(() => { dispatchDefaults.current = defaults; }, [defaults]);
  const item = manager.registry.items.find(row => row.id === id)!;
  const value = Object.hasOwn(item.values,key) ? item.values[key] as T : defaults.get(id)!;
  const setRegistry = manager.setRegistry;
  const set = useCallback((action: SetStateAction<T>) => setRegistry(state =>
    updateWorkspaceValue(state,key,action,dispatchDefaults.current.get(state.activeId)!)), [key,setRegistry]);
  return [value, set] as const;
}