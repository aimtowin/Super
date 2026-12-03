import { dismissQuickStart } from './electron-test-helpers';
import { _electron as electron, expect, test, type Locator, type Page } from "@playwright/test";

import { existsSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { execFileSync } from "node:child_process";
import { tmpdir } from "node:os";
import path from "node:path";

import { resolveElectronExecutablePath } from "./electron-test-helpers";

test.describe.configure({ timeout: 120_000 });

const VALID_PNG = Buffer.from(
  "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==",
  "base64",
);

function launchApp(temporaryRoot: string, libraryPath: string, importFiles?: string) {
  const applicationDirectory =
    process.env.SUPER_E2E_APP_DIRECTORY ?? process.cwd();
  return electron.launch({
    args: [applicationDirectory],
    cwd: applicationDirectory,
    executablePath: resolveElectronExecutablePath(),
    env: {
      ...process.env,
      SUPER_E2E: "1",
      SUPER_E2E_CREATE_PARENT_PATH: temporaryRoot,
      SUPER_E2E_OPEN_LIBRARY_PATH: libraryPath,
      SUPER_E2E_USER_DATA_PATH: path.join(temporaryRoot, "user-data"),
      ...(importFiles ? { SUPER_E2E_IMPORT_FILES: importFiles } : {}),
    },
  });
}

async function createLibrary(window: Page, libraryName: string) {
  await window.getByRole("button", { name: "创建资源库" }).click();
  await window.getByRole("textbox", { name: "名称" }).fill(libraryName);
  await window.getByRole("button", { name: "创建", exact: true }).click();
}

async function dismissQuickStartIfOpen(window: Page) {
  const skip = window.getByRole("button", { name: "跳过引导" });
  // The guide can transition from its pending state just after a library is
  // created, so wait briefly rather than sampling visibility only once.
  const isOpen = await expect(skip)
    .toBeVisible({ timeout: 5_000 })
    .then(() => true)
    .catch(() => false);
  if (isOpen) {
    await skip.click();
    await expect(window.locator(".quick-start-layer")).toBeHidden();
  }
}

/**
 * Fills the open inline folder edit row and commits with Enter, then waits
 * for the row to leave edit mode (REQ-FOLDER-007: folder create/rename is
 * in-tree inline editing; the dialogs no longer exist).
 */
async function commitInlineFolderEdit(window: Page, folderName: string) {
  const input = window.locator(".nav-inline-edit input");
  await expect(input).toBeVisible({ timeout: 5_000 });
  await input.fill(folderName);
  await input.press("Enter");
  await expect(window.locator(".nav-inline-edit")).toHaveCount(0, {
    timeout: 10_000,
  });
}

/**
 * Creates a root-level managed folder through the sidebar “添加文件夹” entry
 * and waits until its nav row is rendered.
 *
 * The new folder only appears as a canvas folder-card in a managed
 * folder/root view — the default "所有资产" scope intentionally has no
 * folder-card row (FOLDER-010; folder-card-selection.test.ts). Wait on the
 * sidebar nav row instead: its label ellipsis-truncates in narrow panes
 * (clipping the text node and breaking an accessible-name match), so target
 * the row via its exact label text.
 */
async function createFolderViaSidebar(window: Page, folderName: string) {
  await window.getByRole("button", { name: "新建文件夹" }).click();
  await commitInlineFolderEdit(window, folderName);
  await expect(sidebarFolderRow(window, folderName)).toBeVisible({
    timeout: 10_000,
  });
}

/**
 * Locates a managed folder's sidebar nav row by its exact label text.
 *
 * Folder names are NOT looked up via getByRole('button', { name }) because a
 * new folder only shows as a canvas folder-card in a managed folder/root view
 * — the default "所有资产" scope intentionally has no folder-card row
 * (FOLDER-010; folder-card-selection.test.ts) — and the sidebar nav-row label
 * ellipsis-truncates in narrow panes, clipping the text node and breaking an
 * accessible-name match. Targeting the label text + ancestor row is stable.
 */
function sidebarFolderRow(window: Page, folderName: string) {
  const escapedTitle = folderName.replace(/["\\]/gu, "\\$&");
  return window.locator(
    `.navigation-pane button.nav-row[title="${escapedTitle}"]`,
  );
}

/**
 * Like sidebarFolderRow but matches the label by exact text, so a renamed
 * folder's old name (a substring of the new name, e.g. 原画 ⊂ 角色原画) is
 * asserted gone instead of substring-matching the new row.
 */
function sidebarFolderRowExact(window: Page, folderName: string) {
  return window
    .locator(".navigation-pane .nav-row-label", { hasText: new RegExp(`^${folderName}$`, "u") })
    .locator("xpath=ancestor::button[contains(@class, 'nav-row')]");
}

/**
 * Right-clicks the sidebar nav row of a managed folder and returns the open
 * context menu, asserting it is labelled for that exact folder.
 */
async function openFolderContextMenu(window: Page, folderName: string) {
  const row = sidebarFolderRow(window, folderName);
  await expect(row).toBeVisible();
  await window.mouse.move(0, 0);
  await row.click({ button: "right" });
  const menu = window.getByRole("menu", {
    name: `文件夹操作：${folderName}`,
    exact: true,
  });
  await expect(menu).toBeVisible({ timeout: 5_000 });
  return menu;
}

/**
 * Turns a folder's nav row into the inline rename row from the context menu
 * and returns the focused input.
 */
async function openFolderRenameInline(window: Page, folderName: string) {
  const menu = await openFolderContextMenu(window, folderName);
  await menu.getByRole("menuitem", { name: "重命名…" }).click();
  const input = window.locator(".nav-inline-edit input");
  await expect(input).toBeVisible({ timeout: 5_000 });
  return input;
}

// ---------------------------------------------------------------------------
// Context-menu layer — a menu clamped against the upper viewport edge must
// still receive the click instead of the app toolbar layered beneath it.
// ---------------------------------------------------------------------------

test("keeps a top-clamped folder context menu clickable above the toolbar", async () => {
  const temporaryRoot = mkdtempSync(path.join(tmpdir(), "super-folder-menu-top-"));
  const libraryName = "Folder Menu Top Layer";
  const libraryPath = path.join(temporaryRoot, libraryName);

  const application = await launchApp(temporaryRoot, libraryPath);

  try {
    const window = await application.firstWindow();
    await dismissQuickStart(window);
    await createLibrary(window, libraryName);
    await dismissQuickStartIfOpen(window);
    await createFolderViaSidebar(window, "顶部菜单");

    // Dispatch from a top-edge pointer coordinate so the menu's first item
    // occupies the same viewport band as .app-toolbar.
    await sidebarFolderRow(window, "顶部菜单").evaluate((element) => {
      element.dispatchEvent(
        new MouseEvent("contextmenu", {
          bubbles: true,
          button: 2,
          buttons: 2,
          cancelable: true,
          clientX: 48,
          clientY: 4,
        }),
      );
    });

    const menu = window.getByRole("menu", {
      name: "文件夹操作：顶部菜单",
      exact: true,
    });
    const setIcon = menu.getByRole("menuitem", { name: "设置文件夹图标" });
    await expect(setIcon).toBeVisible({ timeout: 5_000 });

    const [toolbar, menuItem] = await Promise.all([
      window.locator(".ribbon-shell").boundingBox(),
      setIcon.boundingBox(),
    ]);
    expect(toolbar).toBeTruthy();
    expect(menuItem).toBeTruthy();
    if (toolbar && menuItem) {
      expect(menuItem.y).toBeLessThan(toolbar.y + toolbar.height);
      const hitRole = await window.evaluate(
        ({ x, y }) => document.elementFromPoint(x, y)?.closest(".context-menu")?.getAttribute("role"),
        { x: menuItem.x + menuItem.width / 2, y: menuItem.y + menuItem.height / 2 },
      );
      expect(hitRole).toBe("menu");
    }

    // CDP/Playwright input bypasses the OS non-client hit test. Verify the
    // native window also routes this point to content, not caption dragging.
    if (process.platform === "win32" && menuItem) {
      const nativeWindow = await application.evaluate(({ BrowserWindow, screen }) => {
        const main = BrowserWindow.getAllWindows().find((entry) => entry.isVisible());
        if (!main) throw new Error("Missing test window");
        const handle = main.getNativeWindowHandle();
        return {
          handle: (handle.length === 8 ? handle.readBigUInt64LE() : BigInt(handle.readUInt32LE())).toString(),
          scale: screen.getDisplayMatching(main.getBounds()).scaleFactor * main.webContents.getZoomFactor(),
        };
      });
      const hitTest = () => Number(execFileSync("powershell.exe", [
        "-NoProfile", "-NonInteractive", "-File",
        path.resolve("tests/e2e/native-window-hit-test.ps1"),
        "-WindowHandle", nativeWindow.handle,
        "-ClientX", String(Math.round((menuItem.x + menuItem.width / 2) * nativeWindow.scale)),
        "-ClientY", String(Math.round((menuItem.y + menuItem.height / 2) * nativeWindow.scale)),
      ], { encoding: "utf8", windowsHide: true, timeout: 10_000 }).trim());
      await expect.poll(hitTest, { message: "Menu must be HTCLIENT, not HTCAPTION", timeout: 10_000 }).toBe(1);
      await window.keyboard.press("Escape");
      await expect(menu).toBeHidden();
      // 2.5.1：菜单点附近现在是 Ribbon 的品牌按钮（no-drag 控件），关闭后
      // 该点保持 HTCLIENT 是正确行为。改用第一层空白拖拽区验证「关闭菜单后
      // 标题栏拖拽恢复」这一原始语义。
      const tier1 = await window.locator(".ribbon-tier1").boundingBox();
      if (!tier1) throw new Error("Missing ribbon tier1");
      const dragHitTest = () => Number(execFileSync("powershell.exe", [
        "-NoProfile", "-NonInteractive", "-File",
        path.resolve("tests/e2e/native-window-hit-test.ps1"),
        "-WindowHandle", nativeWindow.handle,
        "-ClientX", String(Math.round((tier1.x + tier1.width * 0.55) * nativeWindow.scale)),
        "-ClientY", String(Math.round((tier1.y + tier1.height / 2) * nativeWindow.scale)),
      ], { encoding: "utf8", windowsHide: true, timeout: 10_000 }).trim());
      await expect.poll(dragHitTest, { message: "Dismissed menu must restore title-bar dragging" }).toBe(2);
      await sidebarFolderRow(window, "顶部菜单").evaluate((element) => {
        element.dispatchEvent(new MouseEvent("contextmenu", {
          bubbles: true, button: 2, cancelable: true, clientX: 48, clientY: 4,
        }));
      });
      await expect(setIcon).toBeVisible();
    }

    // Separately verify the renderer action once native hit testing passes.
    await setIcon.click();
    await expect(window.locator(".sidebar-emoji-dialog")).toBeVisible();
  } finally {
    await application.close();
    rmSync(temporaryRoot, { recursive: true, force: true });
  }
});

/**
 * 2.5.1：目录树的层级缩进由 .nav-tree-row 的 --nav-depth 驱动，行自身的
 * computed padding 不再携带层级；断言结构深度而不是内联 padding。
 */
async function navTreeDepth(locator: Locator) {
  return locator.evaluate((element) =>
    Number(element.closest(".nav-tree-row")?.getAttribute("data-nav-depth") ?? 0),
  );
}

/**
 * Ordered markers of the sidebar folder rows: nav rows by their text, the
 * inline edit row as "__edit__".
 */
async function folderRowOrder(window: Page) {
  return window.locator(".navigation-pane").evaluate((pane) =>
    Array.from(
      pane.querySelectorAll("button.nav-row, div.nav-inline-edit"),
    ).map((row) =>
      row.classList.contains("nav-inline-edit")
        ? "__edit__"
        : (row.textContent ?? ""),
    ),
  );
}

// ---------------------------------------------------------------------------
// Test 1 — 新建子文件夹 inserts a pending edit row as the first child
// ---------------------------------------------------------------------------

test("creates a nested subfolder inline from the folder context menu", async () => {
  const temporaryRoot = mkdtempSync(path.join(tmpdir(), "super-folder-sub-"));
  const libraryName = "Folder Menu Sub";
  const libraryPath = path.join(temporaryRoot, libraryName);

  const application = await launchApp(temporaryRoot, libraryPath);

  try {
    const window = await application.firstWindow();
    await dismissQuickStart(window);
    await createLibrary(window, libraryName);
    await createFolderViaSidebar(window, "父级");

    const menu = await openFolderContextMenu(window, "父级");
    await expect(
      menu.getByRole("menuitem", { name: "新建子文件夹" }),
    ).toBeVisible();
    await expect(
      menu.getByRole("menuitem", { name: "重命名…" }),
    ).toBeVisible();
    // REQ-MENU-006: the folder shell actions sit in the same menu.
    // Platform label: macOS Finder vs Windows File Explorer (sidebar-commands).
    await expect(
      menu.getByRole("menuitem", {
        name: process.platform === "darwin" ? "在 Finder 中打开" : "在文件浏览器中打开",
      }),
    ).toBeVisible();
    await expect(
      menu.getByRole("menuitem", { name: "复制文件夹路径" }),
    ).toBeVisible();
    await menu.getByRole("menuitem", { name: "新建子文件夹" }).click();

    // No dialog opens: the pending name-edit row appears inside the tree,
    // focused with the default name ready to replace.
    await expect(window.getByRole("dialog")).toHaveCount(0);
    const editRow = window.locator(".nav-inline-edit");
    await expect(editRow).toBeVisible({ timeout: 5_000 });
    const input = editRow.locator("input");
    await expect(input).toBeFocused();
    await expect(input).toHaveValue("新建文件夹");

    // The pending row is the right-clicked folder's first child: rendered
    // directly after it at exactly one deeper tree level.
    const parentRow = sidebarFolderRow(window, "父级");
    const parentDepth = await navTreeDepth(parentRow);
    expect(await navTreeDepth(editRow)).toBe(parentDepth + 1);
    const pendingOrder = await folderRowOrder(window);
    const parentIndex = pendingOrder.findIndex((text) =>
      text.includes("父级"),
    );
    expect(parentIndex).toBeGreaterThanOrEqual(0);
    expect(pendingOrder[parentIndex + 1]).toBe("__edit__");

    // Enter commits through the unchanged folder.create command chain.
    await input.fill("子级");
    await input.press("Enter");
    await expect(editRow).toHaveCount(0, { timeout: 10_000 });
    await expect(window.locator(".workspace-notice")).toContainText("已创建文件夹", {
      timeout: 10_000,
    });

    // The sidebar lists the child nested one level under the parent.
    const childRow = sidebarFolderRow(window, "子级");
    await expect(childRow).toBeVisible({ timeout: 10_000 });
    expect(await navTreeDepth(childRow)).toBe(parentDepth + 1);
    const navOrder = await folderRowOrder(window);
    const childIndex = navOrder.findIndex((text) => text.includes("子级"));
    expect(childIndex).toBeGreaterThan(
      navOrder.findIndex((text) => text.includes("父级")),
    );

    // The real nested directory was created on disk.
    expect(existsSync(path.join(libraryPath, "Assets", "父级", "子级"))).toBe(
      true,
    );
  } finally {
    await application.close();
    rmSync(temporaryRoot, { recursive: true, force: true });
  }
});

// ---------------------------------------------------------------------------
// Test 2 — 重命名… edits the row in place and keeps content
// ---------------------------------------------------------------------------

test("renames a folder inline from the context menu and keeps its assets visible", async () => {
  const temporaryRoot = mkdtempSync(
    path.join(tmpdir(), "super-folder-rename-"),
  );
  const libraryName = "Folder Menu Rename";
  const libraryPath = path.join(temporaryRoot, libraryName);
  const sourcePath = path.join(temporaryRoot, "portrait.png");
  writeFileSync(sourcePath, VALID_PNG);

  const application = await launchApp(temporaryRoot, libraryPath, sourcePath);

  try {
    const window = await application.firstWindow();
    await dismissQuickStart(window);
    await createLibrary(window, libraryName);
    await createFolderViaSidebar(window, "原画");

    // Enter the folder scope and import into it (import targets the selected
    // folder), so the rename has real content to carry over.
    await sidebarFolderRow(window, "原画").click();
    await expect(window.locator(".scope-crumb-label.is-current")).toHaveText(
      "原画",
    );
    await window
      .getByRole("button", { name: "导入文件", exact: true })
      .first()
      .click();
    const assetCard = window.locator('[data-asset-id][title="portrait.png"]');
    await expect(assetCard).toBeVisible({ timeout: 15_000 });

    const input = await openFolderRenameInline(window, "原画");
    // The row becomes an input holding the current name, focused and fully
    // preselected so typing replaces it.
    await expect(window.getByRole("dialog")).toHaveCount(0);
    await expect(input).toHaveValue("原画");
    await expect(input).toBeFocused();
    const selection = await input.evaluate((element: HTMLInputElement) => [
      element.selectionStart,
      element.selectionEnd,
    ]);
    expect(selection).toEqual([0, "原画".length]);

    await input.fill("角色原画");
    await input.press("Enter");

    await expect(window.locator(".nav-inline-edit")).toHaveCount(0, {
      timeout: 10_000,
    });
    await expect(window.locator(".workspace-notice")).toContainText(
      "已将文件夹重命名为",
      { timeout: 10_000 },
    );

    // The sidebar, the active scope breadcrumb, and the canvas content all
    // follow the rename — the folderId is unchanged, so nothing is lost.
    await expect(
      sidebarFolderRow(window, "角色原画"),
    ).toBeVisible({ timeout: 10_000 });
    await expect(
      sidebarFolderRowExact(window, "原画"),
    ).toHaveCount(0);
    await expect(window.locator(".scope-crumb-label.is-current")).toHaveText(
      "角色原画",
    );
    await expect(assetCard).toBeVisible({ timeout: 10_000 });

    // The real directory was renamed on disk and the asset file moved with it.
    expect(
      existsSync(path.join(libraryPath, "Assets", "角色原画", "portrait.png")),
    ).toBe(true);
    expect(existsSync(path.join(libraryPath, "Assets", "原画"))).toBe(false);

    // The asset is still listed from the all-assets (DB) view as well.
    await window.getByRole("button", { name: /所有资产/ }).click();
    await expect(assetCard).toBeVisible({ timeout: 10_000 });
  } finally {
    await application.close();
    rmSync(temporaryRoot, { recursive: true, force: true });
  }
});

// ---------------------------------------------------------------------------
// Test 3 — Sibling-name conflict renders inline under the row; retry works
// ---------------------------------------------------------------------------

test("keeps the inline rename row open with an inline conflict error and allows retry", async () => {
  const temporaryRoot = mkdtempSync(
    path.join(tmpdir(), "super-folder-conflict-"),
  );
  const libraryName = "Folder Menu Conflict";
  const libraryPath = path.join(temporaryRoot, libraryName);

  const application = await launchApp(temporaryRoot, libraryPath);

  try {
    const window = await application.firstWindow();
    await dismissQuickStart(window);
    await createLibrary(window, libraryName);
    await createFolderViaSidebar(window, "素材甲");
    // 创建后自动进入新文件夹（产品行为）——回根再建第二个，保证两者同父级。
    await window.getByRole("button", { name: /所有资产/ }).click();
    await createFolderViaSidebar(window, "素材乙");

    const input = await openFolderRenameInline(window, "素材甲");
    await expect(input).toHaveValue("素材甲");
    await input.fill("素材乙");
    await input.press("Enter");

    // Conflict: the typed error renders under the row and the row stays open.
    await expect(window.locator(".nav-inline-edit-error")).toContainText(
      "已存在同名文件夹或文件。",
      { timeout: 10_000 },
    );
    await expect(input).toBeVisible();
    expect(existsSync(path.join(libraryPath, "Assets", "素材甲"))).toBe(true);

    // Fix the name and retry: succeeds and closes the edit row.
    await input.fill("素材丙");
    await input.press("Enter");
    await expect(window.locator(".nav-inline-edit")).toHaveCount(0, {
      timeout: 10_000,
    });
    await expect(
      sidebarFolderRow(window, "素材丙"),
    ).toBeVisible({ timeout: 10_000 });
    expect(existsSync(path.join(libraryPath, "Assets", "素材丙"))).toBe(true);
    expect(existsSync(path.join(libraryPath, "Assets", "素材甲"))).toBe(false);
    // The conflicting sibling folder was never touched.
    await expect(
      sidebarFolderRow(window, "素材乙"),
    ).toBeVisible();
    expect(existsSync(path.join(libraryPath, "Assets", "素材乙"))).toBe(true);
  } finally {
    await application.close();
    rmSync(temporaryRoot, { recursive: true, force: true });
  }
});

// ---------------------------------------------------------------------------
// Test 4 — Illegal names show the invalid-name reason inline; Esc cancels
// ---------------------------------------------------------------------------

test("shows inline invalid-name errors for illegal folder names and cancels with Escape", async () => {
  const temporaryRoot = mkdtempSync(
    path.join(tmpdir(), "super-folder-invalid-"),
  );
  const libraryName = "Folder Menu Invalid";
  const libraryPath = path.join(temporaryRoot, libraryName);

  const application = await launchApp(temporaryRoot, libraryPath);

  try {
    const window = await application.firstWindow();
    await dismissQuickStart(window);
    await createLibrary(window, libraryName);
    await createFolderViaSidebar(window, "角色");

    const input = await openFolderRenameInline(window, "角色");
    await expect(input).toHaveValue("角色");

    // A path separator is rejected inline and the row stays open.
    await input.fill("a/b");
    await input.press("Enter");
    await expect(window.locator(".nav-inline-edit-error")).toContainText(
      "名称包含不支持的字符。",
      { timeout: 10_000 },
    );
    await expect(input).toBeVisible();

    // A Windows-forbidden character is rejected the same way.
    await input.fill("坏?名");
    await input.press("Enter");
    await expect(window.locator(".nav-inline-edit-error")).toContainText(
      "名称包含不支持的字符。",
      { timeout: 10_000 },
    );
    await expect(input).toBeVisible();

    // Escape cancels without renaming anything; the row returns to normal.
    await input.press("Escape");
    await expect(window.locator(".nav-inline-edit")).toHaveCount(0, {
      timeout: 5_000,
    });
    await expect(
      sidebarFolderRow(window, "角色"),
    ).toBeVisible();
    expect(existsSync(path.join(libraryPath, "Assets", "角色"))).toBe(true);
    expect(existsSync(path.join(libraryPath, "Assets", "a"))).toBe(false);
  } finally {
    await application.close();
    rmSync(temporaryRoot, { recursive: true, force: true });
  }
});

// ---------------------------------------------------------------------------
// Test 5 — Sidebar 「+」 lands at the selected folder; Escape cancels; blur
// commits
// ---------------------------------------------------------------------------

test("creates under the selected folder from the sidebar plus entry, cancels with Escape, commits on blur", async () => {
  const temporaryRoot = mkdtempSync(path.join(tmpdir(), "super-folder-plus-"));
  const libraryName = "Folder Plus Inline";
  const libraryPath = path.join(temporaryRoot, libraryName);

  const application = await launchApp(temporaryRoot, libraryPath);

  try {
    const window = await application.firstWindow();
    await dismissQuickStart(window);
    await createLibrary(window, libraryName);
    await createFolderViaSidebar(window, "父级");

    // Select 父级: the 「+」 entry targets the currently selected location.
    await sidebarFolderRow(window, "父级").click();
    await expect(window.locator(".scope-crumb-label.is-current")).toHaveText(
      "父级",
    );

    // Clicking or double-clicking the title bar preserves the creation target.
    // Only the Folders heading resets it, without changing the folder canvas.
    const passiveToolbarSurface = window.locator(".workspace-canvas");
    await passiveToolbarSurface.click({ position: { x: 200, y: 16 } });
    await expect(window.locator(".scope-crumb-label.is-current")).toHaveText(
      "父级",
    );
    await passiveToolbarSurface.dblclick({ position: { x: 200, y: 16 } });
    await expect(sidebarFolderRow(window, "父级")).toHaveClass(/is-active/);
    await window.locator(".nav-section-title-action").click();
    await expect(window.locator(".scope-crumb-label.is-current")).toHaveText(
      "父级",
    );
    // 2.5.1：Folders 标题动作只重置「新建目录目标」到资源库根，不改变当前
    // 浏览范围；根目标体现在新建行的深度（0）上，旧侧栏根行的 is-active
    // 指示不再存在。
    await window.getByRole("button", { name: "新建文件夹" }).click();
    const rootEditRow = window.locator(".nav-inline-edit");
    await expect(rootEditRow).toBeVisible({ timeout: 5_000 });
    // 根级新建行与父级下的新建行都渲染为 depth 1（根条目 depth 0 + 一行
    // 缩进），因此创建目标由下方磁盘路径断言验证：Assets/根级 存在，
    // 而 Assets/父级/根级 不存在。
    await rootEditRow.locator("input").fill("根级");
    await window.locator(".workspace").click();
    await expect(sidebarFolderRow(window, "根级")).toBeVisible({ timeout: 10_000 });
    expect(existsSync(path.join(libraryPath, "Assets", "根级"))).toBe(true);
    expect(existsSync(path.join(libraryPath, "Assets", "父级", "根级"))).toBe(false);

    // Re-select the parent for the existing nested-folder checks below.
    await sidebarFolderRow(window, "父级").click();
    await expect(window.locator(".scope-crumb-label.is-current")).toHaveText(
      "父级",
    );
    // Give the parent a disclosure control, then collapse it. Starting a
    // second create must reveal the inline row without losing the persisted
    // collapse preference when that create is cancelled.
    await window.getByRole("button", { name: "新建文件夹" }).click();
    const editRow = window.locator(".nav-inline-edit");
    await expect(editRow).toBeVisible({ timeout: 5_000 });
    await editRow.locator("input").fill("已有子级");
    await window.locator(".workspace").click();
    await expect(
      sidebarFolderRow(window, "已有子级"),
    ).toBeVisible({ timeout: 10_000 });
    await window.getByRole("button", { name: "折叠 父级" }).click();
    await expect(
      sidebarFolderRow(window, "已有子级"),
    ).toHaveCount(0);

    // 创建「已有子级」后自动进入子级；折叠后显式回到父级再添加，
    // 保证「+」入口嵌套在父级下。
    await sidebarFolderRow(window, "父级").click();
    await window.getByRole("button", { name: "新建文件夹" }).click();

    // The pending row nests under the selected folder, not at the root.
    await expect(editRow).toBeVisible({ timeout: 5_000 });
    expect(await navTreeDepth(editRow)).toBe(
      (await navTreeDepth(sidebarFolderRow(window, "父级"))) + 1,
    );

    // Escape removes the pending row without creating anything.
    const input = editRow.locator("input");
    await input.press("Escape");
    await expect(editRow).toHaveCount(0, { timeout: 5_000 });
    await expect(
      sidebarFolderRow(window, "已有子级"),
    ).toHaveCount(0);
    expect(existsSync(path.join(libraryPath, "Assets", "父级", "新建文件夹"))).toBe(
      false,
    );

    // Blank blur resolves as cancellation and must not change the original
    // persisted collapsed preference.
    await window.getByRole("button", { name: "新建文件夹" }).click();
    await expect(editRow).toBeVisible({ timeout: 5_000 });
    await input.fill("");
    await window.locator(".workspace").click();
    await expect(editRow).toHaveCount(0, { timeout: 5_000 });
    await expect(
      sidebarFolderRow(window, "已有子级"),
    ).toHaveCount(0);

    // A rejected create keeps the editor visible. Cancelling it afterwards
    // must likewise restore the collapsed view instead of persisting the
    // temporary reveal used to show the inline row.
    await window.getByRole("button", { name: "新建文件夹" }).click();
    await expect(editRow).toBeVisible({ timeout: 5_000 });
    await input.fill("已有子级");
    await window.locator(".workspace").click();
    await expect(editRow.locator(".nav-inline-edit-error")).toBeVisible({
      timeout: 10_000,
    });
    await input.press("Escape");
    await expect(editRow).toHaveCount(0, { timeout: 5_000 });
    await expect(
      sidebarFolderRow(window, "已有子级"),
    ).toHaveCount(0);

    // Blur with a valid name commits: clicking away creates the folder.
    await window.getByRole("button", { name: "新建文件夹" }).click();
    await expect(editRow).toBeVisible({ timeout: 5_000 });
    await input.fill("子级");
    await window.locator(".workspace").click();
    await expect(editRow).toHaveCount(0, { timeout: 10_000 });
    await expect(window.locator(".workspace-notice")).toContainText("已创建文件夹", {
      timeout: 10_000,
    });
    await expect(
      sidebarFolderRow(window, "子级"),
    ).toBeVisible({ timeout: 10_000 });
    await expect(
      sidebarFolderRow(window, "已有子级"),
    ).toBeVisible({ timeout: 10_000 });
    await expect(
      window.getByRole("button", { name: "折叠 父级" }),
    ).toHaveAttribute("aria-expanded", "true");
    expect(existsSync(path.join(libraryPath, "Assets", "父级", "子级"))).toBe(
      true,
    );
  } finally {
    await application.close();
    rmSync(temporaryRoot, { recursive: true, force: true });
  }
});
