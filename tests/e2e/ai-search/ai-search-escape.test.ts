import { execFileSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';

import {
  _electron as electron,
  expect,
  test,
  type ElectronApplication,
  type Page,
} from '@playwright/test';

import {
  dismissQuickStart,
  electronLaunchEnv,
  resolveElectronExecutablePath,
} from '../electron-test-helpers';

test.describe.configure({ timeout: 240_000 });

const LIBRARY_NAME = 'AI 退出核对库';

async function launch(profile: string, root: string): Promise<ElectronApplication> {
  return electron.launch({
    args: [process.cwd()],
    cwd: process.cwd(),
    executablePath: resolveElectronExecutablePath(),
    env: electronLaunchEnv({
      SUPER_E2E: '1',
      SUPER_E2E_USER_DATA_PATH: profile,
      SUPER_E2E_CREATE_PARENT_PATH: root,
      SUPER_DISABLE_AUTOMATIC_UPDATES: '1',
    }),
  });
}

async function shutdown(application: ElectronApplication): Promise<void> {
  const child = application.process();
  await application.evaluate(({ app }) => app.quit()).catch(() => undefined);
  const exited = await Promise.race([
    new Promise<boolean>((resolve) => {
      if (child.exitCode !== null) {
        resolve(true);
        return;
      }
      child.once('exit', () => resolve(true));
    }),
    new Promise<boolean>((resolve) => setTimeout(() => resolve(false), 8_000)),
  ]);
  if (!exited) {
    try {
      execFileSync('taskkill', ['/PID', String(child.pid), '/T', '/F'], {
        stdio: 'ignore',
        windowsHide: true,
      });
    } catch {
      child.kill();
    }
  }
  await application.close().catch(() => undefined);
}

async function createLibrary(page: Page): Promise<void> {
  await page.getByRole('button', { name: '打开资源库索引' }).click();
  const indexPage = page.getByTestId('library-index-page');
  await indexPage.waitFor({ state: 'visible' });
  await indexPage.getByRole('button', { name: '创建资源库', exact: true }).click();
  await page.getByRole('textbox', { name: '名称' }).fill(LIBRARY_NAME);
  await page.getByRole('button', { name: '创建', exact: true }).click();
  await page.getByText(LIBRARY_NAME, { exact: true }).first().waitFor({
    state: 'visible',
    timeout: 30_000,
  });
}

function aiSearchDialog(page: Page) {
  return page.getByRole('dialog', { name: 'AI 素材查找' });
}

/** 点开侧栏「AI 查找已分析素材」（与 Ribbon「AI 查找」同一入口状态）。 */
async function openAiSearch(page: Page): Promise<void> {
  await page.getByRole('button', { name: 'AI 查找已分析素材' }).click();
  await expect(aiSearchDialog(page)).toBeVisible();
}

/** 在 IME 组合中派发 Esc：必须被忽略，对话框保持打开。 */
async function dispatchComposingEscape(page: Page): Promise<void> {
  await page.evaluate(() => {
    const textarea = document.querySelector<HTMLTextAreaElement>(
      '.ai-smart-collection-composer textarea',
    );
    textarea?.dispatchEvent(
      new CompositionEvent('compositionstart', { bubbles: true }),
    );
    window.dispatchEvent(
      new KeyboardEvent('keydown', {
        bubbles: true,
        cancelable: true,
        isComposing: true,
        key: 'Escape',
      }),
    );
  });
}

async function endComposition(page: Page): Promise<void> {
  await page.evaluate(() => {
    const textarea = document.querySelector<HTMLTextAreaElement>(
      '.ai-smart-collection-composer textarea',
    );
    textarea?.dispatchEvent(
      new CompositionEvent('compositionend', { bubbles: true }),
    );
  });
}

test('AI 智能搜索页：Esc 退出、输入聚焦与 IME 组合不误关', async () => {
  const root = mkdtempSync(path.join(tmpdir(), 'super-ai-search-escape-257-'));
  const profile = path.join(root, 'profile');
  mkdirSync(profile);

  let application: ElectronApplication | undefined;
  try {
    application = await launch(profile, root);
    const page = await application.firstWindow();
    await dismissQuickStart(page);
    await createLibrary(page);

    // 1) 打开 → Esc 关闭
    await openAiSearch(page);
    await page.keyboard.press('Escape');
    await expect(aiSearchDialog(page)).toBeHidden();

    // 2) 输入框聚焦并已有内容 → Esc 仍关闭，且下次打开输入被清空
    await openAiSearch(page);
    const textarea = aiSearchDialog(page).locator('textarea');
    await textarea.click();
    await textarea.fill('火焰特效');
    await expect(textarea).toHaveValue('火焰特效');
    await page.keyboard.press('Escape');
    await expect(aiSearchDialog(page)).toBeHidden();
    await openAiSearch(page);
    await expect(aiSearchDialog(page).locator('textarea')).toHaveValue('');

    // 3) IME 组合中的 Esc 不关闭；组合结束后 Esc 才关闭
    await dispatchComposingEscape(page);
    await expect(aiSearchDialog(page)).toBeVisible();
    await endComposition(page);
    await page.keyboard.press('Escape');
    await expect(aiSearchDialog(page)).toBeHidden();

    // 4) Esc 不会误伤下层工作区（对话框关闭后仍能继续操作页签）
    await page.getByRole('tab', { name: '资源库', exact: true }).click();
    await expect(
      page.getByRole('button', { name: '资源库索引', exact: true }),
    ).toBeVisible();
  } finally {
    if (application !== undefined) await shutdown(application);
    rmSync(root, { recursive: true, force: true });
  }
});