import { execFileSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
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
} from './electron-test-helpers';

test.describe.configure({ timeout: 240_000 });

const EVIDENCE_DIRECTORY = path.join(
  process.cwd(),
  'docs',
  'qa',
  'evidence',
  'superlib-2.5.7',
);

const TABS = [
  { id: 'home', label: '常用' },
  { id: 'library', label: '资源库' },
  { id: 'window', label: '窗口与模块' },
] as const;

/** 1440×900 工作区按 92%×90% 得到的默认窗口；1920×1080 同理。 */
const WORK_AREAS = [
  { label: '1440x900', width: 1440, height: 900, expected: { width: 1325, height: 810 } },
  { label: '1920x1080', width: 1920, height: 1080, expected: { width: 1766, height: 972 } },
] as const;

interface RibbonMetrics {
  readonly activeTab: string;
  readonly clientWidth: number;
  readonly scrollWidth: number;
  readonly overflowPx: number;
  readonly panelWidth: number;
  readonly groupCount: number;
  readonly lastGroupRightPx: number;
  readonly scrollRightPx: number;
  readonly groups: ReadonlyArray<{
    readonly label: string;
    readonly width: number;
    readonly buttons: ReadonlyArray<{ readonly text: string; readonly width: number }>;
  }>;
}

async function launch(profile: string, workArea: string, root: string): Promise<ElectronApplication> {
  return electron.launch({
    args: [process.cwd()],
    cwd: process.cwd(),
    executablePath: resolveElectronExecutablePath(),
    env: electronLaunchEnv({
      SUPER_E2E: '1',
      SUPER_E2E_USER_DATA_PATH: profile,
      SUPER_E2E_CREATE_PARENT_PATH: root,
      SUPER_DISABLE_AUTOMATIC_UPDATES: '1',
      SUPER_WINDOW_WORK_AREA: workArea,
    }),
  });
}

/**
 * 打开一个真实资源库：库打开后「常用」页签才是用户默认看到的最宽命令带。
 * 2.5.3+ 无库首页只提供「资源库索引」入口，创建/打开/导入都在索引页。
 */
async function createLibrary(page: Page, name: string): Promise<void> {
  await page.getByRole('button', { name: '打开资源库索引' }).click();
  const indexPage = page.getByTestId('library-index-page');
  await indexPage.waitFor({ state: 'visible' });
  await indexPage.getByRole('button', { name: '创建资源库', exact: true }).click();
  await page.getByRole('textbox', { name: '名称' }).fill(name);
  await page.getByRole('button', { name: '创建', exact: true }).click();
  await page.getByText(name, { exact: true }).first().waitFor({
    state: 'visible',
    timeout: 30_000,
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

async function setContentSize(
  application: ElectronApplication,
  width: number,
  height: number,
): Promise<void> {
  await application.evaluate(
    async ({ BrowserWindow }, size: { width: number; height: number }) => {
      const window = BrowserWindow.getAllWindows()[0];
      if (!window) throw new Error('Main window is missing.');
      if (window.isMaximized()) window.unmaximize();
      if (window.isFullScreen()) window.setFullScreen(false);
      await new Promise((resolve) => setTimeout(resolve, 120));
      window.setContentSize(size.width, size.height);
      await new Promise((resolve) => setTimeout(resolve, 220));
    },
    { width, height },
  );
}

async function readRibbonMetrics(page: Page): Promise<RibbonMetrics> {
  return page.evaluate(() => {
    const scroll = document.querySelector<HTMLElement>('.ribbon-tier2-scroll');
    const panel = document.querySelector<HTMLElement>('.ribbon-panel.is-active');
    const groups = Array.from(
      document.querySelectorAll<HTMLElement>('.ribbon-panel.is-active .ribbon-group'),
    );
    const scrollRect = scroll?.getBoundingClientRect();
    const scrollRightPx = scrollRect ? Math.round(scrollRect.right) : -1;
    const lastGroupRightPx = groups.length
      ? Math.round(groups[groups.length - 1]!.getBoundingClientRect().right)
      : -1;
    const clientWidth = scroll?.clientWidth ?? -1;
    const scrollWidth = scroll?.scrollWidth ?? -1;
    return {
      activeTab: panel?.id ?? '',
      clientWidth,
      scrollWidth,
      overflowPx: Math.max(0, scrollWidth - clientWidth),
      panelWidth: panel ? Math.round(panel.getBoundingClientRect().width) : -1,
      groupCount: groups.length,
      lastGroupRightPx,
      scrollRightPx,
      groups: groups.map((group) => ({
        label: group.getAttribute('aria-label') ?? '',
        width: Math.round(group.getBoundingClientRect().width),
        buttons: Array.from(group.querySelectorAll<HTMLElement>('button')).map(
          (button) => ({
            text: (button.innerText || '').replace(/\s+/gu, ' ').trim().slice(0, 24),
            width: Math.round(button.getBoundingClientRect().width),
          }),
        ),
      })),
    };
  });
}

async function measureAllTabs(page: Page): Promise<RibbonMetrics[]> {
  const results: RibbonMetrics[] = [];
  for (const tab of TABS) {
    await page.getByRole('tab', { name: tab.label, exact: true }).click();
    await page.waitForTimeout(220);
    results.push(await readRibbonMetrics(page));
  }
  // 回到「常用」页签，保证截图与最宽命令带一致。
  await page.getByRole('tab', { name: '常用', exact: true }).click();
  await page.waitForTimeout(220);
  return results;
}

for (const area of WORK_AREAS) {
  test(`默认窗口按 ${area.label} 工作区自适应，Ribbon 三个页签均不横向裁切`, async () => {
    mkdirSync(EVIDENCE_DIRECTORY, { recursive: true });
    const root = mkdtempSync(path.join(tmpdir(), 'super-ribbon-window-257-'));
    const profile = path.join(root, 'profile');
    mkdirSync(profile);

    let application: ElectronApplication | undefined;
    try {
      application = await launch(profile, `${area.width}x${area.height}`, root);
      const page = await application.firstWindow();
      await dismissQuickStart(page);
      await createLibrary(page, '布局核对库');
      await page.locator('.ribbon-shell').waitFor({ state: 'visible', timeout: 30_000 });
      await page.waitForTimeout(400);
      // 无库时「开始使用」组只在完整尺寸下显示（紧凑态由资源库索引页承担），
      // 库打开后的「常用」命令带才是默认窗口需要完整显示的对象。

      const bounds = await application.evaluate(({ BrowserWindow }) => {
        const window = BrowserWindow.getAllWindows()[0];
        if (!window) throw new Error('Main window is missing.');
        return {
          bounds: window.getBounds(),
          content: window.getContentSize(),
          workArea: window.getBounds(),
        };
      });
      const primaryWorkArea = await application.evaluate(({ screen }) =>
        screen.getPrimaryDisplay().workArea,
      );

      // 默认尺寸来自模拟工作区；真机工作区可能更小，故只断言不越真实工作区。
      expect(bounds.bounds.width).toBe(area.expected.width);
      expect(bounds.bounds.height).toBe(area.expected.height);
      expect(bounds.bounds.width).toBeLessThanOrEqual(primaryWorkArea.width);
      expect(bounds.bounds.height).toBeLessThanOrEqual(primaryWorkArea.height);

      const defaultMetrics = await measureAllTabs(page);

      // 记录 1440 / 1920 内容宽度下的溢出曲线，便于回归对比。
      const sweep: Array<{ width: number; metrics: RibbonMetrics[] }> = [];
      for (const width of [1280, 1440, 1600, 1766, 1920]) {
        await setContentSize(application, width, area.expected.height);
        sweep.push({ width, metrics: await measureAllTabs(page) });
      }

      await setContentSize(application, area.expected.width, area.expected.height);
      await measureAllTabs(page);
      await page.screenshot({
        path: path.join(EVIDENCE_DIRECTORY, `window-${area.label}.png`),
      });
      // 命令带特写：用于人工核对紧凑布局下每个分组/按钮都完整可见。
      await page.locator('.ribbon-shell').screenshot({
        path: path.join(EVIDENCE_DIRECTORY, `ribbon-${area.label}.png`),
      });

      writeFileSync(
        path.join(EVIDENCE_DIRECTORY, `window-metrics-${area.label}.json`),
        `${JSON.stringify(
          {
            workArea: { width: area.width, height: area.height, primary: primaryWorkArea },
            defaultBounds: bounds.bounds,
            defaultContentSize: bounds.content,
            defaultMetrics,
            sweep,
            measuredAt: new Date().toISOString(),
          },
          null,
          2,
        )}\n`,
      );

      for (const metrics of defaultMetrics) {
        expect.soft(
          metrics.overflowPx,
          `${metrics.activeTab} 命令带溢出 ${metrics.overflowPx}px (scrollWidth=${metrics.scrollWidth}, clientWidth=${metrics.clientWidth})`,
        ).toBe(0);
        expect.soft(
          metrics.lastGroupRightPx,
          `${metrics.activeTab} 最右分组超出滚动视口`,
        ).toBeLessThanOrEqual(metrics.scrollRightPx + 1);
      }
    } finally {
      if (application !== undefined) await shutdown(application);
      rmSync(root, { recursive: true, force: true });
    }
  });
}