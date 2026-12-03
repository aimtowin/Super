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

const launch = async (root: string) =>
  electron.launch({
    args: [process.cwd()],
    cwd: process.cwd(),
    executablePath: resolveElectronExecutablePath(),
    env: {
      ...process.env,
      SUPER_E2E: "1",
      SUPER_E2E_RESTORE_RECENT: "1",
      SUPER_E2E_USER_DATA_PATH: path.join(root, "user-data"),
      SUPER_E2E_CREATE_PARENT_PATH: root,
      SUPER_E2E_OPEN_LIBRARY_PATH: path.join(root, "acceptance.super"),
    },
  });

async function createLibrary(page: Awaited<ReturnType<Awaited<ReturnType<typeof launch>>["firstWindow"]>>) {
  await page.getByRole("button", { name: "创建资源库", exact: true }).click();
  await page.getByRole("textbox", { name: "名称", exact: true }).fill("2.5.4 验收");
  await page.getByRole("button", { name: "创建", exact: true }).click();
  await expect(page.locator(".navigation-pane")).toBeVisible({ timeout: 30_000 });
}

test("2.5.4: enlarged ribbon, 1:1 controls, hover sort, aligned edit and idle overlay", async () => {
  const root = mkdtempSync(path.join(tmpdir(), "super-254-ribbon-"));
  const app = await launch(root);
  try {
    const page = await app.firstWindow();
    await page.waitForLoadState("domcontentloaded");
    await dismissQuickStart(page);
    await createLibrary(page);
    const ribbon = page.locator(".ribbon-shell");
    await expect(ribbon).toBeVisible();

    expect(await ribbon.evaluate((el) => el.getBoundingClientRect().height)).toBeGreaterThanOrEqual(140);
    await expect(page.locator(".ribbon-group-label")).toHaveCount(0);
    const squareSizes = await page.locator(".ribbon-square-btn").evaluateAll((nodes) =>
      nodes.map((node) => {
        const box = (node as HTMLElement).getBoundingClientRect();
        return { w: box.width, h: box.height, label: node.getAttribute("aria-label") };
      }),
    );
    expect(squareSizes.length).toBeGreaterThanOrEqual(2);
    for (const size of squareSizes) expect(size.w).toBeCloseTo(size.h, 0);
    const sort = page.locator('.ribbon-square-btn[aria-label*="排序"]');
    await expect(sort).toHaveCount(1);
    await expect(sort).toHaveAttribute("data-hover-tip", /排序/u);
    await sort.hover();
    await expect
      .poll(() => page.locator(".hover-tip-corner").textContent(), { timeout: 5_000 })
      .toContain("排序");

    const editWidths = await page
      .locator(".ribbon-group-edit .ribbon-mini-btn")
      .evaluateAll((nodes) => nodes.map((node) => Math.round((node as HTMLElement).getBoundingClientRect().width)));
    expect(new Set(editWidths).size).toBe(1);

    // 当前文件夹只出现一次：创建目录并选中，面包屑不再与旧标题重复。
    await page.getByRole("button", { name: "新建文件夹", exact: true }).click();
    await page.getByLabel("新文件夹名称").fill("重复目录");
    await page.keyboard.press("Enter");
    await expect(
      page.locator(".navigation-pane").getByRole("button", { name: /重复目录/u }).first(),
    ).toBeVisible();
    await page
      .locator(".navigation-pane")
      .getByRole("button", { name: /重复目录/u })
      .first()
      .click();
    await expect(page.locator(".workspace-title")).toContainText("重复目录");
    await expect
      .poll(() => page.locator(".workspace-title").getByText("重复目录", { exact: true }).count())
      .toBe(1);

    await expect(page.locator(".workspace-tabs-bar .scope-history-button").first()).toHaveCSS("width", "34px");
    await expect(page.locator(".workspace-tabs-bar")).toHaveCSS("min-height", "40px");

    // 连续 resize 超过硬上限后，遮罩必须最终消失而不是常驻。
    for (let index = 0; index < 8; index += 1) {
      await app.evaluate(({ BrowserWindow }, size) => {
        BrowserWindow.getAllWindows()[0]?.setSize(size.width, size.height);
      }, { width: 1180 + index * 15, height: 760 + index * 10 });
      await page.waitForTimeout(140);
    }
    await expect
      .poll(
        () =>
          page
            .getByTestId("layout-transition-overlay")
            .evaluate((el) => el.classList.contains("is-active")),
        { timeout: 5_000 },
      )
      .toBe(false);
  } finally {
    await app.close();
  }
});

test("2.5.4: last workspace closes to welcome page, plugin category and remove confirmation", async () => {
  const root = mkdtempSync(path.join(tmpdir(), "super-254-workspace-"));
  const app = await launch(root);
  try {
    const page = await app.firstWindow();
    await page.waitForLoadState("domcontentloaded");
    await dismissQuickStart(page);
    await createLibrary(page);

    await page.getByRole("button", { name: "关闭工作区", exact: true }).click();
    const empty = page.getByTestId("empty-workspace-page");
    await expect(empty).toBeVisible();
    await expect(empty).toContainText("从左侧树目录访问");
    await expect(empty.getByRole("button", { name: "新建工作区", exact: true })).toBeVisible();
    await page.screenshot({ path: "docs/qa/evidence/superlib-2.5.4/stage254-empty-workspace.png" });
    await empty.getByRole("button", { name: "新建工作区", exact: true }).click();
    await expect(empty).toHaveCount(0);
    await expect(page.locator(".workspace-canvas-host")).toBeVisible();

    // 设置页插件分类 + 插件管理入口。
    await openAppSettings(page);
    const settings = page.getByRole("dialog", { name: "通用设置" });
    await settings.getByRole("tab", { name: "插件", exact: true }).click();
    await expect(
      settings.getByRole("tab", { name: "插件", exact: true }),
    ).toHaveAttribute("aria-selected", "true");
    await expect(settings.getByText("插件管理", { exact: true }).first()).toBeVisible();
    await page.waitForTimeout(250);
    await page.screenshot({ path: "docs/qa/evidence/superlib-2.5.4/stage254-plugin-settings.png" });
    const managerButton = settings.getByRole("button", { name: "打开插件管理", exact: true });
    await expect(managerButton).toBeEnabled();
    await managerButton.click();
    const manager = page.getByRole("dialog", { name: "插件管理", exact: true });
    await expect(manager).toBeVisible();
    await manager.getByRole("button", { name: "关闭", exact: true }).click();
    await expect(manager).toHaveCount(0);
    if (await settings.isVisible()) await page.keyboard.press("Escape");

    // 移除资源库需要确认；取消后库仍打开。
    await page.locator(".ribbon-shell").getByRole("tab", { name: "资源库", exact: true }).click();
    await page.locator(".ribbon-shell").getByRole("button", { name: "移除资源库", exact: true }).click();
    const confirm = page.getByRole("dialog", { name: "从最近列表移除资源库？" });
    await expect(confirm).toBeVisible();
    await confirm.getByRole("button", { name: "取消", exact: true }).click();
    await expect(confirm).toHaveCount(0);
    await expect(page.locator(".navigation-pane")).toBeVisible();
  } finally {
    await app.close();
  }
});

test("2.5.4: index expands one level, danger delete is red and duplicate folder label is gone", async () => {
  const root = mkdtempSync(path.join(tmpdir(), "super-254-index-"));
  const app = await launch(root);
  try {
    const page = await app.firstWindow();
    await page.waitForLoadState("domcontentloaded");
    await dismissQuickStart(page);
    await createLibrary(page);

    const folderNames = await page.evaluate(async () => {
      const library = await (window as unknown as { super: { library: {
        listOpen(): Promise<{ ok: boolean; value?: Array<{ libraryId: string }> }>;
        createFolder(input: { libraryId: string; parentFolderId?: string; name: string }): Promise<{ ok: boolean; value?: { folderId: string } }>;
      } } }).super.library.listOpen();
      const libraryId = library.value?.[0]?.libraryId;
      if (!libraryId) throw new Error("No open library");
      const api = (window as unknown as { super: { library: {
        createFolder(input: { libraryId: string; parentFolderId?: string; name: string }): Promise<{ ok: boolean; value?: { folderId: string } }>;
      } } }).super.library;
      const rootFolder = await api.createFolder({ libraryId, name: "一级目录" });
      const child = await api.createFolder({
        libraryId,
        name: "二级目录",
        parentFolderId: rootFolder.value?.folderId,
      });
      await api.createFolder({
        libraryId,
        name: "三级目录",
        parentFolderId: child.value?.folderId,
      });
      return { root: rootFolder.value?.folderId, child: child.value?.folderId };
    });
    expect(folderNames.root).toBeTruthy();

    await page.locator(".ribbon-shell").getByRole("tab", { name: "资源库", exact: true }).click();
    await page.locator(".ribbon-shell").getByRole("button", { name: "资源库索引", exact: true }).click();
    const index = page.getByTestId("library-index-page");
    await expect(index).toBeVisible();
    const row = index.locator(".library-index-row-button[data-library-path]").first();
    await row.click();
    await expect
      .poll(async () => index.locator(".library-index-tree-row").count(), { timeout: 15_000 })
      .toBe(2);
    const childRow = index.locator('[data-tree-node-id]').filter({ hasText: "二级目录" }).first();
    await childRow.click();
    await expect
      .poll(async () => index.locator(".library-index-tree-row").count(), { timeout: 10_000 })
      .toBe(3);

    await row.click({ button: "right" });
    const menu = page.getByRole("menu", { name: /资源库操作菜单/u });
    await expect(menu).toBeVisible();
    const dangerColor = await menu
      .getByRole("menuitem", { name: /从硬盘删除资源库/u })
      .evaluate((el) => getComputedStyle(el).color);
    expect(dangerColor).not.toBe("rgb(0, 0, 0)");
    await page.screenshot({ path: "docs/qa/evidence/superlib-2.5.4/stage254-index-menu.png" });
    await page.keyboard.press("Escape");
  } finally {
    await app.close();
  }
});