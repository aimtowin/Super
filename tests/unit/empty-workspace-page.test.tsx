// @vitest-environment happy-dom
import { act, type ReactNode } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { BrandEmptyPage } from '../../src/renderer/BrandEmptyPage';
import { EmptyWorkspacePage } from '../../src/renderer/EmptyWorkspacePage';
import { LocaleProvider } from '../../src/renderer/i18n';

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

describe('empty workspace welcome page (2.5.4)', () => {
  let host: HTMLDivElement;
  let root: Root;

  beforeEach(() => {
    host = document.createElement('div');
    document.body.append(host);
    root = createRoot(host);
  });

  afterEach(() => {
    act(() => root.unmount());
    host.remove();
  });

  function render(node: ReactNode) {
    act(() => {
      root.render(
        <LocaleProvider initialPreference="zh-CN">{node}</LocaleProvider>,
      );
    });
  }

  it('keeps the default brand empty page (hint + index capsule) unchanged', () => {
    render(<BrandEmptyPage />);

    expect(host.textContent).toContain('SUPER LIB');
    expect(host.textContent).toContain('本地优先的视觉资产工作区');
    expect(host.textContent).toContain('从资源库索引打开或新建资源库');
    expect(host.querySelectorAll('.brand-empty-ornament')).toHaveLength(2);
    const buttons = host.querySelectorAll<HTMLButtonElement>(
      '.brand-empty-index-button',
    );
    expect(buttons).toHaveLength(1);
    expect(buttons[0]?.textContent).toBe('资源库索引');
    // App 接线前保持禁用，不出现可点击却没有任何反应的入口。
    expect(buttons[0]?.disabled).toBe(true);
    expect(host.querySelector('.brand-empty-primary-button')).toBeNull();
  });

  it('renders the workspace variant with its own subtitle and capsule', () => {
    render(<EmptyWorkspacePage onCreateWorkspace={() => {}} />);

    expect(host.querySelector('[data-testid="empty-workspace-page"]')).not.toBeNull();
    expect(host.textContent).toContain('SUPER LIB');
    expect(host.textContent).toContain('从左侧树目录访问');
    // 索引专用引导行与索引胶囊不出现。
    expect(host.textContent).not.toContain('从资源库索引打开或新建资源库');
    expect(host.textContent).not.toContain('资源库索引');
    const primary = host.querySelector<HTMLButtonElement>(
      '.brand-empty-primary-button',
    );
    expect(primary?.textContent).toBe('新建工作区');
    expect(primary?.disabled).toBe(false);
    expect(primary?.querySelector('svg')).not.toBeNull();
    expect(
      host.querySelectorAll(
        '.brand-empty-index-button:not(.brand-empty-primary-button)',
      ),
    ).toHaveLength(0);
  });

  it('disables the capsule until App wires the action and while busy', () => {
    render(<EmptyWorkspacePage />);
    expect(
      host.querySelector<HTMLButtonElement>('.brand-empty-primary-button')
        ?.disabled,
    ).toBe(true);

    render(<EmptyWorkspacePage busy onCreateWorkspace={() => {}} />);
    expect(
      host.querySelector<HTMLButtonElement>('.brand-empty-primary-button')
        ?.disabled,
    ).toBe(true);
  });

  it('invokes the create action and accepts copy overrides', () => {
    const onCreateWorkspace = vi.fn();
    render(
      <EmptyWorkspacePage
        onCreateWorkspace={onCreateWorkspace}
        primaryLabel="新建空白工作区"
        subtitle="从左侧导航开始"
      />,
    );

    expect(host.textContent).toContain('从左侧导航开始');
    const primary = host.querySelector<HTMLButtonElement>(
      '.brand-empty-primary-button',
    );
    expect(primary?.textContent).toBe('新建空白工作区');
    act(() => primary?.click());
    expect(onCreateWorkspace).toHaveBeenCalledTimes(1);
  });
});