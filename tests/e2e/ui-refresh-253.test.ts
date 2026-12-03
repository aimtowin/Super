import { _electron as electron, expect, test } from "@playwright/test";
import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import {
  dismissQuickStart,
  openAppSettings,
  resolveElectronExecutablePath,
} from "./electron-test-helpers";

test.describe.configure({ timeout: 180_000 });

test("2.5.3: ribbon polish, capsule menu, hover hints and idle scrollbar", async () => {
  const root = mkdtempSync(path.join(tmpdir(), "super-253-ribbon-"));
  const app = await electron.launch({
    args: [process.cwd()],
    cwd: process.cwd(),
    executablePath: resolveElectronExecutablePath(),
    env: {
      ...process.env,
      SUPER_E2E: "1",
      SUPER_E2E_USER_DATA_PATH: path.join(root, "user-data"),
      SUPER_E2E_CREATE_PARENT_PATH: root,
      SUPER_E2E_OPEN_LIBRARY_PATH: path.join(root, "ribbon.super"),
    },
  });
  try {
    const page = await app.firstWindow();
    await page.waitForLoadState("domcontentloaded");
    await dismissQuickStart(page);
    await page.getByRole("button", { name: "创建资源库", exact: true }).click();
    await page.getByRole("textbox", { name: "名称", exact: true }).fill("Ribbon 验收");
    await page.getByRole("button", { name: "创建", exact: true }).click();
    const ribbon = page.locator(".ribbon-shell");
    await expect(ribbon).toBeVisible({ timeout: 30_000 });

    // 快捷键不再直接显示，改为右下角悬浮详解。
    await expect(ribbon.locator(".ribbon-kbd")).toHaveCount(0);
    await expect(
      ribbon.getByRole("button", { name: "撤销上次操作", exact: true }),
    ).toHaveAttribute("data-hover-tip", /Ctrl\+Z/);

    // 命令带滚动条只在悬停/滚动时出现，2 秒后自动隐藏。
    const scroll = page.locator(".ribbon-tier2-scroll");
    await scroll.hover();
    await expect
      .poll(() => scroll.evaluate((el) => el.classList.contains("is-scroll-active")))
      .toBe(true);
    await expect
      .poll(() => scroll.evaluate((el) => el.classList.contains("is-scroll-active")), {
        timeout: 5_000,
      })
      .toBe(false);

    // 折叠：应用外壳的 grid 行高必须参与过渡（不再瞬切）。
    await page.emulateMedia({ reducedMotion: "no-preference" });
    await expect
      .poll(() => page.locator(".app-shell").evaluate((el) => getComputedStyle(el).transitionProperty))
      .toContain("grid-template-rows");
    await ribbon.getByRole("button", { name: "折叠功能区", exact: true }).click();
    await expect(page.locator(".app-shell")).toHaveCSS("grid-template-rows", /^40px/u);
    await page.screenshot({ path: "docs/qa/evidence/superlib-2.5.3/stage253-ribbon-collapsed.png" });
    await ribbon.getByRole("button", { name: "展开功能区", exact: true }).click();

    // 右上库胶囊菜单不再被第二层裁剪，徽标完整显示。
    await page.locator(".ribbon-library-square").click();
    const popover = page.locator(".ribbon-library-popover");
    await expect(popover).toBeVisible();
    await page.waitForTimeout(300);
    const popoverBox = await popover.boundingBox();
    expect(popoverBox!.x + popoverBox!.width).toBeLessThanOrEqual(1440);
    await expect(popover.locator(".ribbon-popover-badge")).toBeVisible();
    await page.screenshot({ path: "docs/qa/evidence/superlib-2.5.3/stage253-capsule-menu.png" });
    await page.keyboard.press("Escape");
    await expect(popover).toHaveCount(0);
  } finally {
    await app.close();
  }
});

test("2.5.3: 13 theme presets, contrast and three-colour seeds", async () => {
  const root = mkdtempSync(path.join(tmpdir(), "super-253-theme-"));
  const app = await electron.launch({
    args: [process.cwd()],
    cwd: process.cwd(),
    executablePath: resolveElectronExecutablePath(),
    env: {
      ...process.env,
      SUPER_E2E: "1",
      SUPER_E2E_USER_DATA_PATH: path.join(root, "user-data"),
      SUPER_E2E_CREATE_PARENT_PATH: root,
      SUPER_E2E_OPEN_LIBRARY_PATH: path.join(root, "theme.super"),
    },
  });
  try {
    const page = await app.firstWindow();
    await page.waitForLoadState("domcontentloaded");
    await dismissQuickStart(page);
    await page.getByRole("button", { name: "创建资源库", exact: true }).click();
    await page.getByRole("textbox", { name: "名称", exact: true }).fill("主题验收");
    await page.getByRole("button", { name: "创建", exact: true }).click();
    await expect(page.locator(".navigation-pane")).toBeVisible({ timeout: 30_000 });
    await openAppSettings(page, "外观");
    const settings = page.getByRole("dialog", { name: "通用设置" });
    await settings.getByRole("tab", { name: "外观", exact: true }).click();

    // 13 套预设 + 双语种子预览。
    await settings.getByRole("button", { name: /主题预设/ }).first().click();
    const listbox = settings.getByRole("listbox", { name: /主题预设/ });
    await expect(listbox).toBeVisible();
    await expect(listbox.getByRole("option")).toHaveCount(13);
    await listbox.getByRole("option", { name: /Vesper/ }).click();
    await expect
      .poll(() =>
        page.evaluate(() => localStorage.getItem("superApi.theme-profile.v3")),
      )
      .toContain('"preset":"vesper"');
    const vesperTokens = await page.evaluate(() => ({
      canvas: getComputedStyle(document.documentElement)
        .getPropertyValue("--ui-surface-canvas")
        .trim(),
      primary: getComputedStyle(document.documentElement)
        .getPropertyValue("--ui-content-primary")
        .trim(),
    }));
    expect(vesperTokens.canvas.toUpperCase()).toMatch(/^#(F7F6F4|101010)$/u);

    // 对比度：50 与原预设一致，100 提升文字与表面反差；数值持久化。
    const slider = settings.getByRole("slider", { name: /对比度/ });
    await expect(slider).toBeVisible();
    await slider.fill("50");
    const atStandard = await page.evaluate(() => ({
      contrast: localStorage.getItem("superApi.theme-contrast.v1"),
      primary: getComputedStyle(document.documentElement)
        .getPropertyValue("--ui-content-primary")
        .trim(),
    }));
    await slider.fill("100");
    const atHigh = await page.evaluate(() => ({
      contrast: localStorage.getItem("superApi.theme-contrast.v1"),
      primary: getComputedStyle(document.documentElement)
        .getPropertyValue("--ui-content-primary")
        .trim(),
    }));
    expect(atStandard.contrast).toBeNull();
    expect(atHigh.contrast).toContain('"contrast":100');
    expect(atHigh.primary).not.toBe(atStandard.primary);

    // 三色种子条与参考字号。
    await expect(settings.locator(".app-settings-theme-seed-row")).toHaveCount(3);
    await expect(settings.getByText(/参考字号/u).first()).toBeVisible();
    // 7 项高级分项微调仍保留在折叠区。
    const advancedToggle = settings.getByRole("button", { name: /主题色设置/ });
    await advancedToggle.click();
    await expect(settings.locator(".app-settings-custom-theme-row")).toHaveCount(7);
    await page.screenshot({ path: "docs/qa/evidence/superlib-2.5.3/stage253-theme.png" });
  } finally {
    await app.close();
  }
});

test("2.5.3: 1:1 library index, my libraries tree and new context menu", async () => {
  const root = mkdtempSync(path.join(tmpdir(), "super-253-index-"));
  const app = await electron.launch({
    args: [process.cwd()],
    cwd: process.cwd(),
    executablePath: resolveElectronExecutablePath(),
    env: {
      ...process.env,
      SUPER_E2E: "1",
      SUPER_E2E_RESTORE_RECENT: "1",
      SUPER_E2E_USER_DATA_PATH: path.join(root, "user-data"),
      SUPER_E2E_CREATE_PARENT_PATH: root,
      SUPER_E2E_OPEN_LIBRARY_PATH: path.join(root, "index.super"),
    },
  });
  try {
    const page = await app.firstWindow();
    await page.waitForLoadState("domcontentloaded");
    await dismissQuickStart(page);
    // 品牌空页独立胶囊入口。
    const brandIndex = page.getByRole("button", { name: "打开资源库索引", exact: true });
    await expect(brandIndex).toBeVisible();
    await brandIndex.click();
    const index = page.getByTestId("library-index-page");
    await expect(index).toBeVisible();
    await expect(page.locator(".brand-empty-page")).toBeVisible();
    const ratio = await index.evaluate((el) => {
      const box = el.getBoundingClientRect();
      return box.width / box.height;
    });
    expect(ratio).toBeCloseTo(1, 2);
    await expect(index.getByText("我的资源库", { exact: true })).toBeVisible();
    await expect(index.locator(".library-index-footer")).toContainText(/v?\d+\.\d+\.\d+/u);
    await page.screenshot({ path: "docs/qa/evidence/superlib-2.5.3/stage253-index-empty.png" });

    // 创建库 → 工作区；打开索引会自动退出当前库。
    await index.getByRole("button", { name: "创建资源库", exact: true }).click();
    await page.getByRole("textbox", { name: "名称", exact: true }).fill("索引验收");
    await page.getByRole("button", { name: "创建", exact: true }).click();
    await expect(page.locator(".navigation-pane")).toBeVisible({ timeout: 30_000 });
    await page.getByRole("button", { name: "新建文件夹", exact: true }).click();
    await page.getByLabel("新文件夹名称").fill("素材文件夹");
    await page.keyboard.press("Enter");

    await page.locator(".ribbon-shell").getByRole("tab", { name: "资源库", exact: true }).click();
    await page.locator(".ribbon-shell").getByRole("button", { name: "资源库索引", exact: true }).click();
    await expect(index).toBeVisible();
    await expect(page.locator(".navigation-pane")).toBeHidden();
    const row = index.locator(".library-index-row-button[data-library-path]").first();
    await expect(row).toBeVisible();
    await expect(index.locator(".library-index-current-arrow")).toBeVisible();
    await expect(index.locator(".library-index-status-mark")).toBeVisible();
    // 单击展开目录树。
    await row.click();
    await expect
      .poll(async () => index.locator(".library-index-tree-row").count(), { timeout: 15_000 })
      .toBeGreaterThan(0);
    // 右键菜单六项。
    await row.click({ button: "right" });
    const menu = page.getByRole("menu", { name: /资源库操作菜单/ });
    await expect(menu).toBeVisible();
    for (const label of [
      /复制仓库 ID/,
      /重命名仓库…/,
      /移动仓库…/,
      /在资源管理器中显示仓库文件夹/,
      /从仓库列表中移除/,
      /从硬盘删除资源库…/,
    ]) {
      await expect(menu.getByRole("menuitem", { name: label })).toBeVisible();
    }
    await page.screenshot({ path: "docs/qa/evidence/superlib-2.5.3/stage253-index-tree.png" });
    await page.keyboard.press("Escape");
    // 第一次 Esc 关闭右键菜单，第二次关闭浮窗索引并回到品牌空页。
    await page.keyboard.press("Escape");
    // Esc 关闭浮窗索引，回到品牌空页；再打开后双击进入资源库。
    await expect(index).toHaveCount(0);
    await expect(page.getByTestId("brand-empty-page")).toBeVisible();
    await page.getByRole("button", { name: "打开资源库索引", exact: true }).click();
    await expect(index).toBeVisible();
    // 双击进入资源库。
    await row.dblclick();
    await expect(page.locator(".navigation-pane")).toBeVisible({ timeout: 30_000 });
    await expect(index).toHaveCount(0);
  } finally {
    await app.close();
  }
});