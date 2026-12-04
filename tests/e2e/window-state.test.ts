import { mkdirSync, mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { execFileSync } from "node:child_process";
import path from "node:path";

import { computeDefaultMainWindowBounds } from "../../src/main/window-default-bounds";

import {
  _electron as electron,
  expect,
  test,
  type ElectronApplication,
  type Page,
} from "@playwright/test";

import {
  dismissQuickStart,
  electronLaunchEnv,
  resolveElectronExecutablePath,
} from "./electron-test-helpers";

test.describe.configure({ timeout: 180_000 });

type WindowStateBridge = {
  getPreferences(): Promise<{ rememberWindowState: boolean }>;
  setRememberWindowState(rememberWindowState: boolean): Promise<{ rememberWindowState: boolean }>;
};

type WindowBounds = { x: number; y: number; width: number; height: number };

async function launch(profile: string): Promise<ElectronApplication> {
  return electron.launch({
    args: [process.cwd()],
    cwd: process.cwd(),
    executablePath: resolveElectronExecutablePath(),
    env: electronLaunchEnv({
      SUPER_E2E: "1",
      SUPER_E2E_USER_DATA_PATH: profile,
      SUPER_DISABLE_AUTOMATIC_UPDATES: "1",
    }),
  });
}

async function preferences(window: Page): Promise<{ rememberWindowState: boolean }> {
  return window.evaluate(async () => {
    const api = (globalThis as typeof globalThis & {
      super?: { windowState?: WindowStateBridge };
    }).super?.windowState;
    if (api === undefined) throw new Error("Window-state bridge unavailable.");
    return api.getPreferences();
  });
}

async function setRememberWindowState(window: Page, remember: boolean): Promise<void> {
  await window.evaluate(async (next: boolean) => {
    const api = (globalThis as typeof globalThis & {
      super?: { windowState?: WindowStateBridge };
    }).super?.windowState;
    if (api === undefined) throw new Error("Window-state bridge unavailable.");
    await api.setRememberWindowState(next);
  }, remember);
}

async function setBounds(
  application: ElectronApplication,
  bounds: WindowBounds,
): Promise<WindowBounds> {
  return application.evaluate(async ({ BrowserWindow }, next: WindowBounds) => {
    const window = BrowserWindow.getAllWindows()[0];
    if (!window) throw new Error("Main window is missing.");
    if (window.isFullScreen()) window.setFullScreen(false);
    if (window.isMaximized()) window.unmaximize();
    await new Promise((resolve) => setTimeout(resolve, 150));
    window.setBounds(next);
    await new Promise((resolve) => setTimeout(resolve, 150));
    return window.getBounds();
  }, bounds);
}

async function closeApplication(
  application: ElectronApplication,
  window: Page,
): Promise<void> {
  // The Windows close button hides the frameless window to the tray; that hide
  // path is the normal user close and must persist the placement.
  await window.locator(".windows-caption-button-close").dispatchEvent("click");
  await new Promise((resolve) => setTimeout(resolve, 500));
  await shutdownApplication(application);
}

/**
 * 2.5.1：主窗口关闭按钮按产品语义隐藏到托盘，Playwright 的 close() 在
 * 「关闭只隐藏」时会等待未退出的进程。测试收尾必须强制退出，避免 180s
 * 超时；窗口位置断言本身不变。
 */
/**
 * 关闭按钮按产品语义隐藏到托盘，Playwright 的 close() 会一直等待未退出的
 * 进程。显式 app.quit() 走正常退出路径（before-quit 后窗口 close 不再拦截），
 * 让 Playwright 的 close() 正常结束；超时后再强杀兜底，避免 worker teardown
 * 一直等待残留进程。窗口位置断言不受影响。
 */
async function shutdownApplication(application: ElectronApplication): Promise<void> {
  const child = application.process();
  await application.evaluate(({ app }) => app.quit()).catch(() => undefined);
  const exited = await Promise.race([
    new Promise<boolean>((resolve) => {
      if (child.exitCode !== null) {
        resolve(true);
        return;
      }
      child.once("exit", () => resolve(true));
    }),
    new Promise<boolean>((resolve) => setTimeout(() => resolve(false), 8_000)),
  ]);
  if (!exited) {
    // Windows 上 app.quit() 被托盘/关闭拦截时，连同 renderer/GPU 子进程一起强杀，
    // 避免它们继承管道导致 Playwright worker teardown 等待 30s。
    try {
      execFileSync("taskkill", ["/PID", String(child.pid), "/T", "/F"], {
        stdio: "ignore",
        windowsHide: true,
      });
    } catch {
      child.kill();
    }
  }
  await application.close().catch(() => undefined);
}

async function forceClose(application: ElectronApplication): Promise<void> {
  await shutdownApplication(application);
}

/**
 * 强杀开发版 Electron 后，其派生的 utility 进程可能短暂占用临时 user-data。
 * 逐次重试删除，避免把「收尾时文件仍被占用」误报成测试失败。
 */
async function cleanupRoot(root: string): Promise<void> {
  for (let attempt = 0; attempt < 40; attempt += 1) {
    try {
      rmSync(root, { recursive: true, force: true });
      return;
    } catch {
      await new Promise((resolve) => setTimeout(resolve, 250));
    }
  }
}

async function readWindowState(application: ElectronApplication): Promise<{
  bounds: WindowBounds;
  maximized: boolean;
  fullscreen: boolean;
}> {
  return application.evaluate(({ BrowserWindow }) => {
    const window = BrowserWindow.getAllWindows()[0];
    if (!window) throw new Error("Main window is missing.");
    return {
      bounds: window.getBounds(),
      maximized: window.isMaximized(),
      fullscreen: window.isFullScreen(),
    };
  });
}

test("restores the last window placement and honors the opt-out", async () => {
  const root = mkdtempSync(path.join(tmpdir(), "super-window-state-e2e-"));
  const profile = path.join(root, "profile");
  mkdirSync(profile);

  let application: ElectronApplication | undefined;
  try {
    application = await launch(profile);
    let window = await application.firstWindow();
    await dismissQuickStart(window);
    expect(await preferences(window)).toEqual({ rememberWindowState: true });

    const applied = await setBounds(application, { x: 120, y: 80, width: 1200, height: 800 });
    expect(applied.width).toBe(1200);
    expect(applied.height).toBe(800);
    await closeApplication(application, window);

    application = await launch(profile);
    window = await application.firstWindow();
    const restored = await readWindowState(application);
    expect(restored.maximized).toBe(false);
    expect(restored.fullscreen).toBe(false);
    expect(restored.bounds.width).toBe(1200);
    expect(restored.bounds.height).toBe(800);
    expect(Math.abs(restored.bounds.x - 120)).toBeLessThanOrEqual(2);
    expect(Math.abs(restored.bounds.y - 80)).toBeLessThanOrEqual(2);

    await setRememberWindowState(window, false);
    await expect.poll(async () => (await preferences(window)).rememberWindowState).toBe(false);
    await closeApplication(application, window);

    application = await launch(profile);
    window = await application.firstWindow();
    const defaultPlacement = await readWindowState(application);
    const workArea = await application.evaluate(
      ({ screen }) => screen.getPrimaryDisplay().workArea,
    );
    // 2.5.7：默认尺寸按主显示器工作区自适应（约 92% 宽 × 90% 高）。
    const expectedDefault = computeDefaultMainWindowBounds(workArea);
    expect(defaultPlacement.maximized).toBe(false);
    expect(defaultPlacement.fullscreen).toBe(false);
    expect(defaultPlacement.bounds.width).toBe(expectedDefault.width);
    expect(defaultPlacement.bounds.height).toBe(expectedDefault.height);
    expect(await preferences(window)).toEqual({ rememberWindowState: false });
  } finally {
    if (application !== undefined) await forceClose(application);
    await cleanupRoot(root);
  }
});

test("restores a maximized window after restart", async () => {
  const root = mkdtempSync(path.join(tmpdir(), "super-window-maximized-e2e-"));
  const profile = path.join(root, "profile");
  mkdirSync(profile);

  let application: ElectronApplication | undefined;
  try {
    application = await launch(profile);
    let window = await application.firstWindow();
    await dismissQuickStart(window);
    await application.evaluate(({ BrowserWindow }) => {
      BrowserWindow.getAllWindows()[0]?.maximize();
    });
    await expect.poll(async () => (await readWindowState(application!)).maximized).toBe(true);
    await closeApplication(application, window);

    application = await launch(profile);
    window = await application.firstWindow();
    await expect.poll(async () => (await readWindowState(application!)).maximized).toBe(true);
    expect((await readWindowState(application)).fullscreen).toBe(false);
  } finally {
    if (application !== undefined) await forceClose(application);
    await cleanupRoot(root);
  }
});

test("restores a main-window fullscreen placement after restart", async () => {
  const root = mkdtempSync(path.join(tmpdir(), "super-window-fullscreen-e2e-"));
  const profile = path.join(root, "profile");
  mkdirSync(profile);

  let application: ElectronApplication | undefined;
  try {
    application = await launch(profile);
    let window = await application.firstWindow();
    await dismissQuickStart(window);
    await application.evaluate(({ BrowserWindow }) => {
      BrowserWindow.getAllWindows()[0]?.setFullScreen(true);
    });
    await expect.poll(async () => (await readWindowState(application!)).fullscreen).toBe(true);
    await closeApplication(application, window);

    application = await launch(profile);
    window = await application.firstWindow();
    await expect.poll(async () => (await readWindowState(application!)).fullscreen).toBe(true);
    expect((await readWindowState(application)).maximized).toBe(false);
  } finally {
    if (application !== undefined) await forceClose(application);
    await cleanupRoot(root);
  }
});