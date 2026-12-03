import { describe, expect, it } from 'vitest';

import {
  closeWorkspace,
  createBlankWorkspace,
  initialWorkspaces,
  MAX_WORKSPACES,
  nextWorkspaceName,
  updateWorkspaceValue,
  type Workspace,
  type WorkspaceRegistry,
} from '../../src/renderer/use-workspaces';

function workspace(id: string, name: string): Workspace {
  return { id, name, values: {}, scroll: { left: 0, top: 0 } };
}

function registry(items: Workspace[], activeId = items[0]!.id): WorkspaceRegistry {
  return { activeId, items };
}

describe('workspace lifecycle (2.5.4)', () => {
  it('closes the last workspace by replacing it with a blank workspace', () => {
    const closed = closeWorkspace(registry([workspace('main', '1')]), 'main');
    expect(closed.items).toHaveLength(1);
    const blank = closed.items[0]!;
    // 新 id / 沿用被关闭工作区名 / 空内容 / 空白标记；activeId 指向新工作区。
    expect(blank.id).not.toBe('main');
    expect(blank.name).toBe('1');
    expect(blank.empty).toBe(true);
    expect(blank.values).toEqual({});
    expect(blank.scroll).toEqual({ left: 0, top: 0 });
    expect(closed.activeId).toBe(blank.id);
    // 仍然是非空注册表：useWorkspaceValue 的“活动工作区一定存在”假设不变。
    expect(closed.items.some((item) => item.id === closed.activeId)).toBe(true);
  });

  it('keeps the existing neighbour-activation rule when closing with other tabs left', () => {
    const items = [workspace('a', '1'), workspace('b', '2'), workspace('c', '3')];
    const closed = closeWorkspace(registry(items, 'c'), 'c');
    expect(closed.items.map((item) => item.id)).toEqual(['a', 'b']);
    expect(closed.activeId).toBe('b');
    expect(closed.items.some((item) => item.empty === true)).toBe(false);

    // 关闭非活动工作区不改变 activeId，也不产生空白标记。
    const inactive = closeWorkspace(registry([workspace('x', '1'), workspace('y', '2')], 'y'), 'x');
    expect(inactive.activeId).toBe('y');
    expect(inactive.items.map((item) => item.id)).toEqual(['y']);
  });

  it('ignores unknown workspace ids without inventing a blank tab', () => {
    const state = registry([workspace('a', '1'), workspace('b', '2')]);
    expect(closeWorkspace(state, 'missing')).toBe(state);
    const single = registry([workspace('only', '1')]);
    expect(closeWorkspace(single, 'missing')).toBe(single);
  });

  it('clears the blank flag on any content navigation, even when the value is unchanged', () => {
    let state = closeWorkspace(initialWorkspaces(), 'main');
    const blankId = state.activeId;
    // 写入等于默认值的导航值也算用户已导航，否则欢迎页会一直留在屏幕上。
    state = updateWorkspaceValue(state, 'assetScope', 'all', 'all');
    expect(state.items[0]!.empty).toBeUndefined();
    expect(state.activeId).toBe(blankId);
  });

  it('accepts functional navigation updates and clears the blank flag', () => {
    let state = closeWorkspace(initialWorkspaces(), 'main');
    state = updateWorkspaceValue<number>(state, 'sortRevision', (value) => value + 1, 0);
    expect(state.items[0]!.values.sortRevision).toBe(1);
    expect(state.items[0]!.empty).toBeUndefined();
  });

  it('keeps the blank flag when the reserved "empty" key is updated', () => {
    let state = closeWorkspace(initialWorkspaces(), 'main');
    state = updateWorkspaceValue(state, 'empty', true, false);
    expect(state.items[0]!.values.empty).toBe(true);
    expect(state.items[0]!.empty).toBe(true);
  });

  it('only clears the flag of the active workspace and keeps other tabs intact', () => {
    const blank = createBlankWorkspace([workspace('main', '1')]);
    const normal = workspace('other', '2');
    const state = registry([blank, normal], 'other');
    const updated = updateWorkspaceValue(state, 'showTrash', true, false);
    // 活动项是普通工作区：空白工作区（非活动）的标记保持。
    expect(updated.items[0]!.empty).toBe(true);
    expect(updated.items[1]!.values.showTrash).toBe(true);
    expect(updated.items[1]!.empty).toBeUndefined();
  });

  it('does not mark newly created or switched workspaces as blank', () => {
    const blank = createBlankWorkspace([workspace('main', '1')]);
    const created: Workspace = {
      id: 'created',
      name: nextWorkspaceName([blank]),
      values: {},
      scroll: { left: 0, top: 0 },
    };
    const state: WorkspaceRegistry = { activeId: created.id, items: [blank, created] };
    expect(created.empty).toBeUndefined();
    // 切换回空白工作区时标记仍在；在普通工作区上导航不影响空白项。
    const switched = updateWorkspaceValue(
      { ...state, activeId: blank.id },
      'searchValue',
      'x',
      '',
    );
    expect(switched.items[1]!.empty).toBeUndefined();
    expect(switched.items[0]!.values.searchValue).toBe('x');
    expect(switched.items[0]!.empty).toBeUndefined();
  });

  it('increments names from the highest numeric workspace name', () => {
    expect(nextWorkspaceName([])).toBe('1');
    expect(nextWorkspaceName([workspace('a', '1')])).toBe('2');
    expect(nextWorkspaceName([workspace('a', '1'), workspace('b', '4')])).toBe('5');
    expect(nextWorkspaceName([workspace('a', 'main')])).toBe('1');
  });

  it('keeps the MAX_WORKSPACES bound unchanged', () => {
    expect(MAX_WORKSPACES).toBe(6);
  });
});