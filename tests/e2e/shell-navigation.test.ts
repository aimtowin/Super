import { dismissQuickStart } from './electron-test-helpers';
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";

import { _electron as electron, expect, test } from "@playwright/test";

import { resolveElectronExecutablePath } from "./electron-test-helpers";

const packageVersion = (JSON.parse(
  readFileSync(path.join(process.cwd(), "package.json"), "utf8"),
) as { version: string }).version;

test.describe.configure({ timeout: 120_000 });

const VALID_PNG = Buffer.from(
  "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==",
  "base64",
);

test("library switcher, breadcrumbs, and workspace history", async () => {
  const temporaryRoot = mkdtempSync(path.join(tmpdir(), "super-shell-nav-"));
  const libraryName = "壳层导航库";
  const libraryPath = path.join(temporaryRoot, libraryName);
  const profilePath = path.join(temporaryRoot, "profile");
  const sourceRoot = path.join(temporaryRoot, "sources");
  mkdirSync(profilePath);
  mkdirSync(sourceRoot);
  const sourcePath = path.join(sourceRoot, "nav-a.png");
  writeFileSync(sourcePath, VALID_PNG);

  const executablePath = resolveElectronExecutablePath();
  const applicationDirectory =
    process.env.SUPER_E2E_APP_DIRECTORY ?? process.cwd();
  const application = await electron.launch({
    args: [applicationDirectory],
    cwd: applicationDirectory,
    executablePath,
    env: {
      ...process.env,
      SUPER_E2E: "1",
      SUPER_E2E_USER_DATA_PATH: profilePath,
      SUPER_E2E_CREATE_PARENT_PATH: temporaryRoot,
      SUPER_E2E_OPEN_LIBRARY_PATH: libraryPath,
      SUPER_E2E_IMPORT_FILES: sourcePath,
    },
  });

  try {
    const window = await application.firstWindow();
    await dismissQuickStart(window);

    await window.getByRole("button", { name: "创建资源库" }).click();
    await window.getByRole("textbox", { name: "名称" }).fill(libraryName);
    await window.getByRole("button", { name: "创建", exact: true }).click();

    const libraryTrigger = window.getByRole("button", { name: /当前资源库/ });
    await expect(libraryTrigger).toBeVisible({ timeout: 15_000 });
    await expect(window.locator(".brand-glyph")).toHaveCount(0);
    await expect(window.getByText("SUPER / LOCAL WORKSPACE")).toHaveCount(0);

    // 2.5.1：旧顶栏撤下后，前进/后退移到工作区标签行，当前范围显示在工作区
    // 标题行；路径面包屑不再单独渲染。
    const backButton = window.getByRole("button", { name: "后退" });
    const forwardButton = window.getByRole("button", { name: "前进" });
    await expect(backButton).toBeVisible();
    await expect(forwardButton).toBeVisible();

    // 2.5.2：Windows 顶栏设置齿轮与后台任务入口已移除，设置入口位于品牌菜单；
    // macOS 仍保留工具栏设置按钮。
    const settingsButton =
      process.platform === "win32"
        ? window.getByRole("button", { name: /应用菜单/ })
        : window.getByRole("button", { name: "设置", exact: true });
    await expect(settingsButton.first()).toBeVisible();

    if (process.platform === "win32") {
      // 2.5.1：库快切在 Ribbon 顶部胶囊；旧左下菜单与窗口内主菜单已移除。
      await libraryTrigger.click();
      const libraryMenu = window.locator(".ribbon-library-popover");
      await expect(libraryMenu).toBeVisible();
      await expect
        .poll(() =>
          libraryMenu.evaluate((element) =>
            getComputedStyle(element).backdropFilter,
          ),
        )
        .toContain("blur");
      // 2.5.3：索引会退出当前库（本用例后续仍需工作区），这里只验证胶囊菜单
      // 与索引入口存在，按 Esc 关闭菜单后继续。
      await expect(
        libraryMenu.getByRole("menuitem", { name: "资源库索引" }),
      ).toBeVisible();
      await window.keyboard.press("Escape");
      await expect(libraryMenu).toHaveCount(0);

      const brandButton = window.getByRole("button", {
        name: /应用菜单/,
      });
      await brandButton.click();
      const brandMenu = window.getByRole("menu", {
        name: /应用菜单/,
      });
      await expect(brandMenu).toBeVisible();
      for (const label of ["关于 Super Lib", "查看诊断日志", "检查更新"]) {
        await expect(
          brandMenu.getByRole("menuitem", { name: label, exact: true }),
        ).toBeVisible();
      }
      await expect
        .poll(() =>
          window.locator(".ribbon-brand-popover").evaluate((element) =>
            getComputedStyle(element).backdropFilter,
          ),
        )
        .toContain("blur");
      await brandMenu
        .getByRole("menuitem", { name: "关于 Super Lib", exact: true })
        .click();
      const aboutDialog = window.getByRole("dialog", { name: "Super" });
      await expect(aboutDialog).toBeVisible();
      await expect(
        window.getByText(`版本 ${packageVersion}`, { exact: true }),
      ).toBeVisible();
      const refreshButton = aboutDialog.getByRole("button", { name: "检查更新" });
      await expect(refreshButton).toBeVisible();
      await expect(refreshButton).toHaveAttribute("data-hover-tip", "检查更新");
      await refreshButton.hover();
      await expect(window.locator(".hover-tip-corner")).toHaveText("检查更新");
      const updateStatus = aboutDialog.locator(".about-dialog-update-status");
      await expect(
        aboutDialog.getByText("开发版本不检查更新。", { exact: true }),
      ).toHaveCount(0);
      await expect(updateStatus).toBeVisible({ timeout: 30_000 });
      await expect
        .poll(async () => {
          const text = await updateStatus.textContent();
          return text !== null && text !== "正在检查 GitHub Releases…";
        }, { timeout: 30_000 })
        .toBe(true);
      await window.keyboard.press("Escape");
      await expect(window.getByRole("dialog")).toHaveCount(0);
    } else {
      await application.evaluate(({ BrowserWindow, Menu }) => {
        const item = Menu.getApplicationMenu()?.getMenuItemById("about.super");
        if (!item?.click) {
          throw new Error("The native About Super Lib menu item is unavailable.");
        }
        item.click(item, BrowserWindow.getFocusedWindow() ?? undefined);
      });
      const aboutDialog = window.getByRole("dialog", { name: "Super" });
      await expect(aboutDialog).toBeVisible();
      await expect(
        window.getByText(`版本 ${packageVersion}`, { exact: true }),
      ).toBeVisible();
      const refreshButton = aboutDialog.getByRole("button", { name: "检查更新" });
      await expect(refreshButton).toBeVisible();
      await expect(refreshButton).toHaveAttribute("data-hover-tip", "检查更新");
      await refreshButton.hover();
      await expect(window.locator(".hover-tip-corner")).toHaveText("检查更新");
      const updateStatus = aboutDialog.locator(".about-dialog-update-status");
      await expect(
        aboutDialog.getByText("开发版本不检查更新。", { exact: true }),
      ).toHaveCount(0);
      await expect(updateStatus).toBeVisible({ timeout: 30_000 });
      await expect
        .poll(async () => {
          const text = await updateStatus.textContent();
          return text !== null && text !== "正在检查 GitHub Releases…";
        }, { timeout: 30_000 })
        .toBe(true);
      await window.keyboard.press("Escape");
      await expect(window.getByRole("dialog")).toHaveCount(0);
    }

    // 设置入口：Windows 用品牌菜单分类，macOS 用工具栏设置按钮。
    await settingsButton.first().click();
    if (process.platform === "win32") {
      await window
        .getByRole("menu", { name: /应用菜单/ })
        .getByRole("menuitem", { name: "常规", exact: true })
        .click();
    }
    const settingsDialog = window.getByRole("dialog", { name: "通用设置" });
    await expect(settingsDialog).toBeVisible();
    await settingsDialog.getByRole("tab", { name: "外观", exact: true }).click();
    const themeColorDisclosure = settingsDialog.getByRole("button", {
      name: "主题色设置",
      exact: true,
    });
    await expect(themeColorDisclosure).toHaveAttribute(
      "aria-expanded",
      "false",
    );
    await expect(
      settingsDialog.locator(".app-settings-custom-theme-grid"),
    ).toHaveCount(0);
    await themeColorDisclosure.click();
    await expect(themeColorDisclosure).toHaveAttribute(
      "aria-expanded",
      "true",
    );
    await expect(
      settingsDialog.locator(".app-settings-custom-theme-grid"),
    ).toBeVisible();
    await window.keyboard.press("Escape");
    await expect(settingsDialog).toHaveCount(0);

    // Left sidebar status dots (top/bottom) were removed as redundant.
    await expect(window.locator(".navigation-pane .pane-header")).toHaveCount(
      0,
    );
    await expect(window.locator(".navigation-pane .pane-footer")).toHaveCount(
      0,
    );
    await expect(window.locator(".navigation-pane .status-dot")).toHaveCount(0);
    await expect(window.locator(".navigation-pane .storage-pulse")).toHaveCount(
      0,
    );

    // REQ-TAG-001 + 2.5.1：侧栏不再枚举标签；标签入口在 Ribbon「常用」。
    await expect(
      window.locator(".navigation-pane").getByText("标签", { exact: true }),
    ).toHaveCount(0);
    await expect(
      window
        .locator(".navigation-pane")
        .getByRole("button", { name: "添加标签" }),
    ).toHaveCount(0);
    if (process.platform === "win32") {
      await expect(
        window
          .locator(".ribbon-shell")
          .getByRole("button", { name: "标签管理", exact: true }),
      ).toHaveCount(1);
    }

    // 打开资源库仍走选择器（Super / 同步 / 外部），并保留原取消流程。
    await window.getByRole("tab", { name: "资源库", exact: true }).click();
    await window
      .locator(".ribbon-shell")
      .getByRole("button", { name: "打开资源库", exact: true })
      .click();
    await expect(
      window.getByRole("dialog", { name: "打开资源库" }),
    ).toBeVisible();
    await expect(
      window.getByRole("button", { name: "打开 Super 资源库" }),
    ).toBeVisible();
    await expect(
      window.getByRole("button", { name: "打开同步资源库…" }),
    ).toBeVisible();
    await window.keyboard.press("Escape");
    await window.getByRole("tab", { name: "常用", exact: true }).click();

    await window
      .getByRole("button", { name: "导入文件", exact: true })
      .first()
      .click();
    await expect(
      window.locator(".asset-card").filter({ hasText: "nav-a.png" }),
    ).toBeVisible({ timeout: 15_000 });

    await window.getByRole("button", { name: "新建文件夹" }).click();
    await window.getByLabel("新文件夹名称").fill("场景");
    await window.keyboard.press("Enter");
    // The folder is created under the current browse parent. In the default
    // "所有资产" scope there is intentionally no folder-card row (folder cards
    // only appear inside a managed folder / root view — see FOLDER-010 and
    // folder-card-selection.test.ts), so navigate to the new folder through
    // the sidebar instead of clicking a canvas card. The sidebar row label
    // ellipsis-truncates in narrow panes, which clips its text node and makes
    // Playwright's accessible-name match flaky; target the row element by its
    // exact label text instead.
    await window
      .locator(".navigation-pane .nav-row-label", { hasText: "场景" })
      .locator("xpath=ancestor::button[contains(@class, 'nav-row')]")
      .click();
    await expect(window.locator(".workspace-title")).toContainText("场景");
    await expect(window.locator(".scope-chip")).toHaveCount(0);

    await expect(backButton).toBeEnabled();
    await expect(forwardButton).toBeDisabled();

    await backButton.click();
    await expect(window.locator(".workspace-title")).toContainText("所有资产");
    await expect(forwardButton).toBeEnabled();

    await forwardButton.click();
    await expect(window.locator(".workspace-title")).toContainText("场景");

    await expect(window.getByText("链接文件夹", { exact: true })).toHaveCount(
      0,
    );
    if (process.platform === "win32") {
      // 2.5.1：文件夹与链接文件夹入口在 Ribbon「常用」页签。
      const ribbon = window.locator(".ribbon-shell");
      const addFolderButton = ribbon.getByRole("button", {
        name: "新建文件夹",
        exact: true,
      });
      const importLinkedButton = ribbon.getByRole("button", {
        name: "导入链接文件夹",
        exact: true,
      });
      await expect(addFolderButton).toBeVisible();
      await expect(importLinkedButton).toBeVisible();
      await expect(importLinkedButton).toHaveAttribute(
        "data-hover-tip",
        "导入链接文件夹",
      );
    } else {
      const addFolderButton = window
        .locator(".navigation-pane")
        .getByRole("button", { name: "新建文件夹" });
      const importLinkedButton = window
        .locator(".navigation-pane")
        .getByRole("button", { name: "导入链接文件夹" });
      await expect(addFolderButton).toBeVisible();
      await expect(importLinkedButton).toBeVisible();
    }
  } finally {
    await application.close();
    rmSync(temporaryRoot, { recursive: true, force: true });
  }
});
