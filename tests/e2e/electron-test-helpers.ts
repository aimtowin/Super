import { createRequire } from 'node:module';
import { readdirSync } from 'node:fs';
import path from 'node:path';

import type { Locator, Page } from '@playwright/test';

const require = createRequire(path.resolve('package.json'));

/** Complete first-run onboarding through its real UI before unrelated tests. */
export async function dismissQuickStart(page: Page): Promise<void> {
  await page.waitForFunction(() => {
    const raw = localStorage.getItem('superApi.quick-start.v1');
    if (raw && JSON.parse(raw).status === 'done') return true;
    return Boolean(document.querySelector('#quick-start-guide')?.getClientRects().length);
  });
  const guide = page.locator('#quick-start-guide');
  if (await guide.isVisible()) {
    await page.getByRole('button', {name: '跳过引导', exact: true}).click();
    await guide.waitFor({state: 'hidden'});
  }
}

/**
 * Super-wgmy: 日志按会话拆分（super-<时间戳>.log）。返回 logs 目录下
 * 最新的会话日志路径（mtime 优先，同名则按名称降序）；目录为空时返回
 * 固定的 superApi.log 占位（调用方按不存在处理）。
 */
export function resolveSessionLogPath(logsPath: string): string {
  const entries = readdirSync(logsPath, { withFileTypes: true })
    .filter(
      (entry) =>
        entry.isFile() &&
        entry.name.startsWith('super-') &&
        entry.name.endsWith('.log'),
    )
    .map((entry) => path.join(logsPath, entry.name))
    .sort((a, b) => {
      const aStat = require('node:fs').statSync(a);
      const bStat = require('node:fs').statSync(b);
      return bStat.mtimeMs - aStat.mtimeMs || b.localeCompare(a);
    });
  return entries[0] ?? path.join(logsPath, 'superApi.log');
}

export function resolveElectronExecutablePath(): string {
  const override = process.env.SUPER_E2E_ELECTRON_EXECUTABLE;
  if (override) return override;

  const executablePath: unknown = require('electron');
  if (typeof executablePath !== 'string') {
    throw new TypeError('The local electron package did not resolve to an executable path.');
  }

  return executablePath;
}

/** Locate a browse card by its stable filename title, independent of caption formatting. */
export function assetCard(window: Page, displayName: string): Locator {
  const escaped = displayName.replaceAll('"', '\\"');
  return window.locator(`.asset-card[title="${escaped}"]`);
}

/** Run the E2E-selected file import through the typed preload contract. */
export async function importFilesThroughBridge(
  window: Page,
  targetFolderName?: string,
): Promise<void> {
  await window.evaluate(async (folderName) => {
    interface Result<T> {
      ok: boolean;
      value?: T;
      error?: { code: string; message?: string };
    }
    type Folder = { folderId: string; name: string };
    type LibraryApi = {
      listOpen(): Promise<Result<Array<{ libraryId: string }>>>;
      listFolders(input: { libraryId: string }): Promise<Result<Folder[]>>;
      importFiles(input: {
        libraryId: string;
        targetFolderId?: string;
      }): Promise<Result<{ assets: unknown[] }>>;
    };
    const bridge = globalThis as typeof globalThis & {
      super: { library: LibraryApi };
    };
    const opened = await bridge.super.library.listOpen();
    const libraryId = opened.value?.[0]?.libraryId;
    if (!opened.ok || !libraryId) throw new Error('Expected an open library.');
    const folders = await bridge.super.library.listFolders({ libraryId });
    if (!folders.ok) throw new Error('Could not list folders.');
    const targetFolderId = folderName === undefined
      ? undefined
      : folders.value?.find((folder) => folder.name === folderName)?.folderId;
    if (folderName !== undefined && !targetFolderId) {
      throw new Error(`Expected folder ${folderName}.`);
    }
    const imported = await bridge.super.library.importFiles({
      libraryId,
      ...(targetFolderId ? { targetFolderId } : {}),
    });
    if (!imported.ok || !imported.value) {
      throw new Error(imported.error?.message ?? 'Could not import files.');
    }
  }, targetFolderName);
  // A direct preload call bypasses the renderer's import-reveal refresh. The
  // normal refresh command makes the helper observe the same complete browse
  // scope that a user sees after the import dialog closes.
  await window.getByRole('button', { name: '刷新磁盘变化' }).click();
}

/**
 * Environment for `_electron.launch`. Must omit ELECTRON_RUN_AS_NODE — when set,
 * Electron acts as Node and rejects Playwright's --remote-debugging-port.
 * Only string values are kept: undefined env entries can break Electron/Playwright.
 */
export function electronLaunchEnv(
  extra: NodeJS.ProcessEnv = {},
): Record<string, string> {
  const { ELECTRON_RUN_AS_NODE: _ignored, ...clean } = process.env;
  void _ignored;
  const merged: NodeJS.ProcessEnv = { ...clean, ...extra };
  return Object.fromEntries(
    Object.entries(merged).filter((entry): entry is [string, string] => typeof entry[1] === 'string'),
  );
}

/** Close via the shell's library surface (Ribbon capsule on Windows, switcher elsewhere). */
export async function closeLibraryViaSwitcher(
  window: Page,
  libraryName: string,
): Promise<void> {
  if (process.platform === 'win32') {
    // 2.5.3: 顶栏不再提供「关闭资源库」；打开资源库索引会自动退出当前库，
    // 关闭索引后回到无库品牌页。
    await window.getByRole('tab', { name: '资源库', exact: true }).click();
    await window
      .getByRole('button', { name: '资源库索引', exact: true })
      .click();
    const indexPage = window.getByTestId('library-index-page');
    await indexPage.waitFor({ state: 'visible', timeout: 20_000 });
    await indexPage
      .getByRole('button', { name: '关闭资源库索引', exact: true })
      .click();
    await window
      .getByRole('button', { name: /尚未打开资源库/ })
      .waitFor({ state: 'visible', timeout: 20_000 });
    void libraryName;
    return;
  }
  const switcher = window.getByRole('button', {
    name: `当前资源库 ${libraryName}`,
  });
  await switcher.click();
  await window.getByRole('menuitem', { name: '资源库索引' }).click();
  // A Playwright click resolves after the event handler is dispatched, not
  // after the async Worker close has committed. Waiting for the switcher to
  // disappear makes callers observe the completed library lifecycle instead
  // of racing operation-directory cleanup.
  await switcher.waitFor({ state: 'hidden' });
}

/**
 * 2.5.2：Windows 上右上角设置齿轮已移除，设置入口改为品牌菜单里按设置左导航
 * 拆分的分类项；非 Windows 仍使用可见齿轮。
 */
export async function openAppSettings(
  window: Page,
  categoryName = '常规',
): Promise<void> {
  if (process.platform === 'win32') {
    await window.getByRole('button', { name: /应用菜单/ }).click();
    const menu = window.getByRole('menu', { name: /应用菜单/ });
    await menu
      .getByRole('menuitem', { name: categoryName, exact: true })
      .click();
    return;
  }
  await window.getByRole('button', { name: '设置', exact: true }).first().click();
}
