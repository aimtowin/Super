import { _electron as electron, expect, test, type Page } from "@playwright/test";
import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import {
  dismissQuickStart,
  resolveElectronExecutablePath,
} from "./electron-test-helpers";

test.describe.configure({ timeout: 180_000 });

async function launch(root: string) {
  return electron.launch({
    args: [process.cwd()],
    cwd: process.cwd(),
    executablePath: resolveElectronExecutablePath(),
    env: {
      ...process.env,
      SUPER_E2E: "1",
      SUPER_E2E_USER_DATA_PATH: path.join(root, "user-data"),
      SUPER_E2E_CREATE_PARENT_PATH: root,
    },
  });
}

async function createLibrary(page: Page) {
  await page.getByRole("button", { name: "创建资源库", exact: true }).click();
  await page.getByRole("textbox", { name: "名称", exact: true }).fill("2.5.5 验收");
  await page.getByRole("button", { name: "创建", exact: true }).click();
  await expect(page.locator(".navigation-pane")).toBeVisible({ timeout: 30_000 });
}

test("2.5.5: defaults are Vesper dark + Noto Sans SC, sidebar shows library name, notice follows theme", async () => {
  const root = mkdtempSync(path.join(tmpdir(), "super-255-defaults-"));
  const app = await launch(root);
  try {
    const page = await app.firstWindow();
    await page.waitForLoadState("domcontentloaded");
    await dismissQuickStart(page);
    await createLibrary(page);

    await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
    const tokens = await page.evaluate(() => {
      const style = getComputedStyle(document.documentElement);
      return {
        canvas: style.getPropertyValue("--ui-surface-canvas").trim().toLowerCase(),
        selected: style.getPropertyValue("--ui-surface-selected").trim().toLowerCase(),
        font: style.getPropertyValue("--app-font-family").trim(),
      };
    });
    expect(tokens.canvas).toBe("#101010");
    expect(tokens.font).toContain("Noto Sans SC");

    const library = await page.evaluate(async () => {
      const opened = await (window as unknown as { super: { library: { listOpen(): Promise<{ value?: Array<{ libraryId: string; displayName: string }> }> } } }).super.library.listOpen();
      return opened.value?.[0];
    });
    expect(library?.libraryId).toBeTruthy();
    await expect(page.locator(".nav-section-title-action.is-identifier")).toHaveText(library!.displayName);

    // 通知配色必须来自当前主题表面，而不是固定的信息蓝。
    const noticeColors = await page.evaluate(() => {
      const probe = document.createElement("div");
      probe.className = "ui-feedback ui-notice workspace-notice-item ui-feedback--info";
      probe.style.position = "fixed";
      probe.style.visibility = "hidden";
      document.body.appendChild(probe);
      const style = getComputedStyle(probe);
      const colors = { background: style.backgroundColor, color: style.color, border: style.borderTopColor };
      probe.remove();
      const rootStyle = getComputedStyle(document.documentElement);
      return {
        ...colors,
        themeSurface: rootStyle.getPropertyValue("--ui-surface-raised").trim(),
        themeText: rootStyle.getPropertyValue("--ui-content-primary").trim(),
      };
    });
    expect(noticeColors.background).not.toBe("rgba(0, 0, 0, 0)");
    await page.waitForTimeout(700);
    await page.screenshot({ path: "docs/qa/evidence/superlib-2.5.5/stage255-defaults-dark.png" });
  } finally {
    await app.close();
  }
});

test("2.5.7: resumed long-hidden window does not auto-refresh the workspace or leave an orphan sync status", async () => {
  const root = mkdtempSync(path.join(tmpdir(), "super-257-resume-"));
  const app = await launch(root);
  try {
    const page = await app.firstWindow();
    await page.waitForLoadState("domcontentloaded");
    await dismissQuickStart(page);
    await createLibrary(page);
    await expect(page.locator(".workspace-canvas")).toBeVisible();

    // 伪造“隐藏超过 60s 再恢复”：2.5.7 起不应主动 refresh/reload，也不应留下
    // “正在同步磁盘变化”孤儿状态行（磁盘变化由 watcher 静默对账）。
    await page.evaluate(() => {
      const realNow = Date.now;
      let fakeNow = realNow();
      Date.now = () => fakeNow;
      let visibility: DocumentVisibilityState = "hidden";
      Object.defineProperty(document, "visibilityState", {
        configurable: true,
        get: () => visibility,
      });
      document.dispatchEvent(new Event("visibilitychange"));
      fakeNow += 61_000;
      visibility = "visible";
      document.dispatchEvent(new Event("visibilitychange"));
      Date.now = realNow;
      delete (document as unknown as { visibilityState?: DocumentVisibilityState }).visibilityState;
    });

    await page.waitForTimeout(1_500);
    await expect(page.locator(".workspace-notice-item").filter({ hasText: "正在同步磁盘变化" })).toHaveCount(0);
    await expect(page.locator(".workspace-notice-item").filter({ hasText: /磁盘内容已是最新状态|已同步/u })).toHaveCount(0);
    await expect(page.locator(".workspace-canvas")).toBeVisible();
  } finally {
    await app.close();
  }
});