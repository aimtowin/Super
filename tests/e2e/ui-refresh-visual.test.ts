import { _electron as electron, expect, test, type Page } from "@playwright/test";
import { mkdirSync, mkdtempSync, writeFileSync } from "node:fs";
import zlib from "node:zlib";
import { tmpdir } from "node:os";
import path from "node:path";

import type { SuperLibraryApi } from "../../src/shared/library-api";
import { startMockWebDAVServer } from "../worker/webdav-fixture-server";
import {dismissQuickStart,
  resolveElectronExecutablePath, openAppSettings } from "./electron-test-helpers";

/**
 * Super Lib 2.5.1 前端焕新视觉验收采集（非门禁断言套件）。
 *
 * 每个阶段在真实 Electron 主窗口中生成对照截图，保存到
 * docs/qa/evidence/superlib-2.5.4/，供人工与代理按计划资料逐项核对。
 */
test.describe.configure({ timeout: 240_000 });

const OUT_DIR = path.join(
  process.cwd(),
  "docs",
  "qa",
  "evidence",
  "superlib-2.5.4",
);

/**
 * 2.5.1：Windows 上「资源库索引」入口在上侧边栏「资源库」页签（库胶囊菜单同样
 * 可达）；无库页面也保留该入口。
 */
async function openLibraryIndex(page: Page) {
  if (process.platform === "win32") {
    await page.getByRole("tab", { name: "资源库", exact: true }).click();
    await page.getByRole("button", { name: "资源库索引", exact: true }).click();
    return;
  }
  await page.getByRole("button", { name: "资源库索引", exact: true }).click();
}

async function shot(page: Page, name: string, locator?: string) {
  mkdirSync(OUT_DIR, { recursive: true });
  const target = locator ? page.locator(locator) : page;
  await target.screenshot({ path: path.join(OUT_DIR, `${name}.png`) });
}

function solidPng(width: number, height: number, rgb: [number, number, number]): Buffer {

  const CRC_TABLE = (() => {
    const table = new Uint32Array(256);
    for (let n = 0; n < 256; n++) {
      let c = n;
      for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
      table[n] = c >>> 0;
    }
    return table;
  })();
  const crc32 = (buffer: Buffer): number => {
    let crc = 0xffffffff;
    for (const byte of buffer) crc = CRC_TABLE[(crc ^ byte) & 0xff]! ^ (crc >>> 8);
    return (crc ^ 0xffffffff) >>> 0;
  };
  const stride = width * 3 + 1;
  const raw = Buffer.alloc(stride * height);
  for (let y = 0; y < height; y++) {
    const row = y * stride;
    for (let x = 0; x < width; x++) {
      raw[row + 1 + x * 3] = rgb[0];
      raw[row + 2 + x * 3] = rgb[1];
      raw[row + 3 + x * 3] = rgb[2];
    }
  }
  const chunk = (type: string, data: Buffer): Buffer => {
    const length = Buffer.alloc(4);
    length.writeUInt32BE(data.length);
    const name = Buffer.from(type, "ascii");
    const crc = Buffer.alloc(4);
    crc.writeUInt32BE(crc32(Buffer.concat([name, data])));
    return Buffer.concat([length, name, data, crc]);
  };
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(width, 0);
  ihdr.writeUInt32BE(height, 4);
  ihdr[8] = 8;
  ihdr[9] = 2;
  return Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    chunk("IHDR", ihdr),
    chunk("IDAT", zlib.deflateSync(raw)),
    chunk("IEND", Buffer.alloc(0)),
  ]);
}

async function setTheme(page: Page, theme: "light" | "dark") {
  await page.evaluate((value) => {
    localStorage.setItem("superApi.theme-prefs.v1", JSON.stringify({ version: 1, theme: value }));
  }, theme);
  await page.reload();
  await page.waitForLoadState("domcontentloaded");
  await expect(page.locator(".navigation-pane")).toBeVisible({ timeout: 20_000 });
}

test("stage 1: compact directory tree matches the reference look", async () => {
  const root = mkdtempSync(path.join(tmpdir(), "super-ui-refresh-"));
  const libraryPath = path.join(root, "焕新资源库.super");
  const linkedRoot = path.join(root, "外部素材");
  mkdirSync(linkedRoot, { recursive: true });
  const source: string[] = [];
  for (const [index, color] of [
    [0xc0, 0x39, 0x2b],
    [0x1e, 0x84, 0x49],
    [0x2b, 0x62, 0xc4],
  ].entries()) {
    const file = path.join(root, `source-${index}.png`);
    writeFileSync(file, solidPng(320, 200, color as [number, number, number]));
    source.push(file);
  }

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
      SUPER_E2E_OPEN_LIBRARY_PATH: libraryPath,
      SUPER_E2E_IMPORT_FILES: source.join(path.delimiter),
    },
  });

  try {
    await app.evaluate(({ dialog }, parent) => {
      dialog.showOpenDialog = async () => ({ canceled: false, filePaths: [parent] });
    }, root);
    const page = await app.firstWindow();
    await page.waitForLoadState("domcontentloaded");
    await dismissQuickStart(page);

    await openLibraryIndex(page);
    await page.getByTestId("library-index-page").getByRole("button", { name: "创建资源库", exact: true }).click();
    await page.getByRole("textbox", { name: "名称", exact: true }).fill("焕新验收");
    await page.getByRole("button", { name: "创建", exact: true }).click();
    await expect(page.locator(".navigation-pane")).toBeVisible({ timeout: 30_000 });

    // 富目录树构造：4 级托管目录、超长名称、链接目录、父子合集、智能合集。
    const ids = await page.evaluate(async ({ rootPath, linkedPath }) => {
      const api = (globalThis as typeof globalThis & { super: { library: SuperLibraryApi } }).super.library;
      const opened = await api.listOpen();
      if (!opened.ok || !opened.value[0]) throw new Error("no library");
      const libraryId = opened.value[0].libraryId;
      const create = async (name: string, parent?: string) => {
        const result = await api.createFolder({ libraryId, name, ...(parent ? { parentFolderId: parent } : {}) });
        if (!result.ok) throw new Error(result.error.code);
        return result.value.folderId;
      };
      const level1 = await create("一级目录");
      const level2 = await create("二级目录", level1);
      const level3 = await create("三级目录带一个足够长的名称用于验证省略号处理是否稳定", level2);
      await create("四级目录", level3);
      await create("同级目录");
      const parentCollection = await api.createCollection({ libraryId, name: "参考合集" });
      if (!parentCollection.ok) throw new Error(parentCollection.error.code);
      const childCollection = await api.createCollection({ libraryId, name: "子合集", parentId: parentCollection.value.collectionId });
      if (!childCollection.ok) throw new Error(childCollection.error.code);
      await api.createSmartCollection({ libraryId, name: "最近修改的参考图", queryDefinitionJson: JSON.stringify({ matchAll: true }) });
      void rootPath;
      void linkedPath;
      return { libraryId, level1, level2 };
    }, { rootPath: root, linkedPath: linkedRoot });

    await page.reload();
    await page.waitForLoadState("domcontentloaded");
    await expect(page.locator(`[data-nav-folder-id="${ids.level1}"]`)).toBeVisible({ timeout: 20_000 });
    // 展开一层，让缩进与引导线在截图中可见。
    const expander = page.getByRole("button", { name: /展开 一级目录/ });
    if (await expander.count()) await expander.first().click();
    await page.waitForTimeout(400);

    await setTheme(page, "dark");
    await expect(page.locator(".navigation-pane")).toBeVisible();
    await page.waitForTimeout(300);
    await shot(page, "stage1-tree-dark", ".navigation-pane");

    await setTheme(page, "light");
    await expect(page.locator(".navigation-pane")).toBeVisible();
    await page.waitForTimeout(300);
    await shot(page, "stage1-tree-light", ".navigation-pane");

    // 长名称省略号与行高：断言深层行仍然单行且不撑破面板宽度。
    const deepRow = page.locator(`[data-nav-folder-id="${ids.level2}"]`);
    const metrics = await deepRow.evaluate((element) => {
      const row = element as HTMLElement;
      const pane = row.closest(".navigation-pane") as HTMLElement | null;
      const label = row.querySelector(".nav-row-label") as HTMLElement | null;
      return {
        rowHeight: row.getBoundingClientRect().height,
        paneWidth: pane?.getBoundingClientRect().width ?? 0,
        rowRight: row.getBoundingClientRect().right,
        labelOverflow: label ? label.scrollWidth > label.clientWidth + 1 : false,
      };
    });
    expect(metrics.rowHeight).toBeLessThanOrEqual(32);
    expect(metrics.rowRight).toBeLessThanOrEqual(metrics.paneWidth + 1);
  } finally {
    await app.close();
  }
});

test("stage 3: legacy menus are gone and the extension manager owns its dialog", async () => {
  const root = mkdtempSync(path.join(tmpdir(), "super-ui-stage3-"));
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
      SUPER_E2E_OPEN_LIBRARY_PATH: path.join(root, "阶段三资源库.super"),
    },
  });
  try {
    const page = await app.firstWindow();
    await page.waitForLoadState("domcontentloaded");
    await dismissQuickStart(page);
    await openLibraryIndex(page);
    await page.getByTestId("library-index-page").getByRole("button", { name: "创建资源库", exact: true }).click();
    await page.getByRole("textbox", { name: "名称", exact: true }).fill("阶段三验收");
    await page.getByRole("button", { name: "创建", exact: true }).click();
    await expect(page.locator(".navigation-pane")).toBeVisible({ timeout: 30_000 });

    // 图 3-0 / 图 3-1 的旧窗口内菜单与左下资源库菜单已从 Windows 主窗口移除。
    await expect(page.locator(".main-menu-trigger")).toHaveCount(0);
    await expect(page.locator(".library-switcher-trigger")).toHaveCount(0);

    // 2.5.4：设置左导航新增一级「插件」，底部重复分组移除。
    await openAppSettings(page);
    const settings = page.getByRole("dialog", { name: "通用设置" });
    await expect(settings).toBeVisible();
    await expect(settings.getByRole("tab", { name: "插件", exact: true })).toBeVisible();
    await expect(settings.getByRole("tab", { name: "常规", exact: true })).toBeVisible();
    await expect(
      settings.getByRole("button", { name: "插件设置", exact: true }),
    ).toHaveCount(0);
    await shot(page, "stage3-settings-plugins-category");
    await page.keyboard.press("Escape");
    await expect(settings).toBeHidden();

    // 独立插件管理窗口保留安装、更新、启停与安全模式等全部能力。
    await page.getByRole("tab", { name: "常用", exact: true }).click();
    await page.getByRole("button", { name: "插件", exact: true }).click();
    const manager = page.getByRole("dialog", { name: "插件管理", exact: true });
    await expect(manager).toBeVisible();
    await expect(manager.getByRole("button", { name: "安装插件", exact: true })).toBeVisible();
    await expect(manager.locator(".plugin-settings-safe-mode")).toBeVisible();
    await shot(page, "stage3-extension-manager");
    await manager.getByRole("button", { name: "关闭", exact: true }).click();
    await expect(manager).toBeHidden();
  } finally {
    await app.close();
  }
});

test("stage 4: brand empty page, library index page, ordering and rename", async () => {
  const root = mkdtempSync(path.join(tmpdir(), "super-ui-stage4-"));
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
    },
  });
  try {
    const page = await app.firstWindow();
    await page.waitForLoadState("domcontentloaded");
    await dismissQuickStart(page);

    // 无库默认品牌空页，不再自动弹出创建对话框。
    await expect(page.getByTestId("brand-empty-page")).toBeVisible({ timeout: 20_000 });
    await expect(page.getByRole("dialog")).toHaveCount(0);
    await shot(page, "stage4-brand-empty-page");

    // 资源库索引由明确入口打开。
    await openLibraryIndex(page);
    const index = page.getByTestId("library-index-page");
    await expect(index).toBeVisible();
    // 2.5.2：索引是悬浮窗口，背景品牌空页，右侧四个同级按钮。
    await expect(page.getByTestId("library-index-overlay")).toBeVisible();
    await expect(page.locator(".brand-empty-page")).toBeVisible();
    await expect(
      index.locator(".library-index-primary-actions button"),
    ).toHaveCount(4);
    await expect(index.getByText("未配置 WebDAV 服务器")).toBeVisible();
    await expect(index.getByText("同步远程仓库建议步骤")).toBeVisible();
    await shot(page, "stage4-library-index-empty");

    // 从索引创建第一个资源库 → 成功后进入素材工作区，索引关闭。
    await index.getByRole("button", { name: "创建资源库", exact: true }).click();
    await page.getByRole("textbox", { name: "名称", exact: true }).fill("索引库 A");
    await page.getByRole("button", { name: "创建", exact: true }).click();
    await expect(page.locator(".navigation-pane")).toBeVisible({ timeout: 30_000 });
    await expect(page.getByTestId("library-index-page")).toHaveCount(0);

    // 重新打开索引：当前库标记为「当前」，关闭后回到素材工作区。
    await openLibraryIndex(page);
    await expect(index).toBeVisible();
    await expect(index.getByText("索引库 A", { exact: true })).toBeVisible();
    // 2.5.2：左列「当前」徽标改为优雅箭头。
    await expect(index.locator(".library-index-current-arrow")).toBeVisible();
    await expect(index.getByText("当前", { exact: true })).toHaveCount(0);
    await shot(page, "stage4-library-index-one-library");
    await index.getByRole("button", { name: "关闭资源库索引" }).click();
    await expect(index).toHaveCount(0);
    // 2.5.3：打开索引即退出当前库，关闭索引回到无库品牌页。
    await expect(page.getByTestId("brand-empty-page")).toBeVisible();

    // 再创建第二个库，用于列表顺序与显示名偏好。
    await openLibraryIndex(page);
    await expect(index).toBeVisible();
    await index.getByRole("button", { name: "创建资源库", exact: true }).click();
    await page.getByRole("textbox", { name: "名称", exact: true }).fill("索引库 B");
    await page.getByRole("button", { name: "创建", exact: true }).click();
    await expect(page.locator(".navigation-pane")).toBeVisible({ timeout: 30_000 });
    await openLibraryIndex(page);
    await expect(index).toBeVisible();
    await expect(index.getByText("索引库 B", { exact: true })).toBeVisible();
    await expect(index.getByText("索引库 A", { exact: true })).toBeVisible();

    // 右键菜单：五项动作齐全，复制库 ID 可用；重命名只改索引显示名。
    const rowB = index.locator('[data-library-path]').filter({ hasText: "索引库 B" }).first();
    await rowB.click({ button: "right" });
    const menu = page.getByRole("menu", { name: "资源库操作菜单" });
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
    await shot(page, "stage4-library-index-context-menu");
    await menu.getByRole("menuitem", { name: /复制仓库 ID/ }).click();
    await expect(page.locator(".workspace-notice")).toContainText(/已复制.*ID/, { timeout: 10_000 });

    await rowB.click({ button: "right" });
    await page.getByRole("menuitem", { name: /重命名仓库…/ }).click();
    const renameInput = index.locator(".library-index-rename-input");
    await expect(renameInput).toBeVisible();
    await renameInput.fill("索引库 B（本地别名）");
    await renameInput.press("Enter");
    await expect(index.getByText("索引库 B（本地别名）", { exact: true })).toBeVisible();

    // 刷新渲染进程后，索引显示名与手动顺序都应保留。
    await page.reload();
    await page.waitForLoadState("domcontentloaded");
    await openLibraryIndex(page);
    await expect(index).toBeVisible();
    await expect(index.getByText("索引库 B（本地别名）", { exact: true })).toBeVisible();

    // 键盘调整顺序：聚焦 A 行后 Alt+ArrowUp 把它前移。
    const names = () => index.locator(".library-index-row-name").allTextContents();
    const before = await names();
    const rowA = index.locator('[data-library-path]').filter({ hasText: "索引库 A" }).first();
    await rowA.focus();
    await page.keyboard.press("Alt+ArrowUp");
    await expect.poll(names).not.toEqual(before);
    const after = await names();
    expect(after[0]).toContain("索引库 A");
    await page.reload();
    await page.waitForLoadState("domcontentloaded");
    await openLibraryIndex(page);
    await expect(index).toBeVisible();
    await expect.poll(names).toEqual(after);
    await shot(page, "stage4-library-index-ordered-and-renamed");
  } finally {
    await app.close();
  }
});

test("stage 4: WebDAV status comes from a real probe and the tutorial shows once", async () => {
  const root = mkdtempSync(path.join(tmpdir(), "super-ui-webdav-"));
  const server = await startMockWebDAVServer();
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
      SUPER_E2E_OPEN_LIBRARY_PATH: path.join(root, "远程同步验收.super"),
    },
  });
  try {
    const page = await app.firstWindow();
    await page.waitForLoadState("domcontentloaded");
    await dismissQuickStart(page);
    await page.evaluate(async (baseUrl) => {
      const api = (globalThis as typeof globalThis & { super: { library: SuperLibraryApi } }).super.library;
      const saved = await api.syncSaveServer({ baseUrl, allowInsecureTls: true });
      if (!saved.ok) throw new Error(saved.error.code);
    }, server.baseUrl);

    const index = page.getByTestId("library-index-page");
    const openIndex = async () => {
      await openLibraryIndex(page);
      await expect(index).toBeVisible();
    };
    await openIndex();
    // 真实探测成功才显示在线（不是「已配置」就算在线）。
    await expect(index.locator('.library-index-sync-status-line[data-state="online"]')).toBeVisible({
      timeout: 45_000,
    });
    await expect(index.getByText("同步远程仓库建议步骤")).toBeVisible();
    await shot(page, "stage4-webdav-online");

    // 首次提示可跳过，跨重启不再主动展开。
    await index.getByRole("button", { name: "知道了，不再提示" }).click();
    await expect(index.getByText("同步远程仓库建议步骤")).toHaveCount(0);
    await page.reload();
    await page.waitForLoadState("domcontentloaded");
    await expect(page.getByTestId("brand-empty-page")).toBeVisible({ timeout: 30_000 });
    await openIndex();
    await expect(index.getByText("同步远程仓库建议步骤")).toHaveCount(0);

    // 服务端不可达时必须真实变红。
    await server.close();
    await index.getByRole("button", { name: "关闭资源库索引" }).click();
    await openIndex();
    await expect(index.locator('.library-index-sync-status-line[data-state="offline"]')).toBeVisible({
      timeout: 90_000,
    });
    await shot(page, "stage4-webdav-offline");
  } finally {
    await server.close().catch(() => undefined);
    await app.close();
  }
});

test("stage 5: Windows ribbon tabs, collapse, brand popover and light theme", async () => {
  const root = mkdtempSync(path.join(tmpdir(), "super-ui-stage5-"));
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
      SUPER_E2E_OPEN_LIBRARY_PATH: path.join(root, "阶段五资源库.super"),
    },
  });
  try {
    const page = await app.firstWindow();
    await page.waitForLoadState("domcontentloaded");
    await dismissQuickStart(page);
    await openLibraryIndex(page);
    const index = page.getByTestId("library-index-page");
    await expect(index).toBeVisible();
    await index.getByRole("button", { name: "创建资源库", exact: true }).click();
    await page.getByRole("textbox", { name: "名称", exact: true }).fill("上侧边栏验收");
    await page.getByRole("button", { name: "创建", exact: true }).click();
    await expect(page.locator(".ribbon-shell")).toBeVisible({ timeout: 30_000 });

    // 三个页签互斥；每个页签都有真实命令分组。
    const ribbon = page.locator(".ribbon-shell");
    await expect(ribbon.getByRole("tab", { name: "常用", exact: true })).toBeVisible();
    await ribbon.getByRole("tab", { name: "常用", exact: true }).click();
    await expect(ribbon.getByRole("button", { name: "所有资产", exact: true })).toBeVisible();
    await expect(ribbon.getByRole("button", { name: "导入文件", exact: true })).toBeVisible();
    await shot(page, "stage5-ribbon-home");

    await ribbon.getByRole("tab", { name: "资源库", exact: true }).click();
    await expect(ribbon.getByRole("button", { name: "资源库索引", exact: true })).toBeVisible();
    // 2.5.3：关闭/删除库入口已从 Ribbon 移除，改由索引接管。
    await expect(ribbon.getByRole("button", { name: "关闭资源库", exact: true })).toHaveCount(0);
    await expect(
      ribbon.getByRole("button", { name: "从硬盘删除资源库", exact: true }),
    ).toHaveCount(0);
    await shot(page, "stage5-ribbon-library");

    await ribbon.getByRole("tab", { name: "窗口与模块", exact: true }).click();
    await expect(ribbon.getByRole("button", { name: "左侧目录树", exact: true })).toBeVisible();
    await shot(page, "stage5-ribbon-window");

    // 折叠到 36px，仅第一层保留；再展开回 98px。
    const tier1 = page.locator(".ribbon-tier1");
    const expandedBox = await tier1.boundingBox();
    await ribbon.getByRole("button", { name: "折叠功能区", exact: true }).click();
    await expect(page.locator(".ribbon-shell")).toHaveAttribute("data-ribbon-collapsed", "true");
    await page.waitForTimeout(350);
    const collapsedBox = await tier1.boundingBox();
    expect(collapsedBox!.height).toBeLessThan(expandedBox!.height);
    await shot(page, "stage5-ribbon-collapsed");
    await ribbon.getByRole("button", { name: "展开功能区", exact: true }).click();
    await expect(page.locator(".ribbon-shell")).toHaveAttribute("data-ribbon-collapsed", "false");

    // 品牌浮层：版本号、关于、诊断日志与检查更新。
    await ribbon.getByRole("button", { name: /应用菜单/ }).click();
    const brandMenu = ribbon.getByRole("menu", { name: /应用菜单/ });
    await expect(brandMenu).toBeVisible();
    await expect(brandMenu.getByRole("menuitem", { name: "关于 Super Lib" })).toBeVisible();
    await expect(brandMenu.getByRole("menuitem", { name: "查看诊断日志" })).toBeVisible();
    await expect(brandMenu.getByRole("menuitem", { name: "检查更新" })).toBeVisible();
    await shot(page, "stage5-ribbon-brand-popover");
    await page.keyboard.press("Escape");
    await expect(brandMenu).toHaveCount(0);

    // 模块显隐：隐藏检查器后右侧面板收起，再恢复。
    await ribbon.getByRole("tab", { name: "窗口与模块", exact: true }).click();
    await ribbon.getByRole("button", { name: "右侧检查器", exact: true }).click();
    await expect(page.locator(".app-shell")).toHaveClass(/right-collapsed/);
    await ribbon.getByRole("button", { name: "右侧检查器", exact: true }).click();
    await expect(page.locator(".app-shell")).not.toHaveClass(/right-collapsed/);

    // 浅色主题截图。
    await page.evaluate(() => {
      localStorage.setItem("superApi.theme-prefs.v1", JSON.stringify({ version: 1, theme: "light" }));
    });
    await page.reload();
    await page.waitForLoadState("domcontentloaded");
    await expect(page.locator(".ribbon-shell")).toBeVisible({ timeout: 30_000 });
    await page.waitForTimeout(300);
    await shot(page, "stage5-ribbon-light");
  } finally {
    await app.close();
  }
});

test("stage 6: rename selection, viewer chrome and thumbnail strip", async () => {
  const root = mkdtempSync(path.join(tmpdir(), "super-ui-stage6-"));
  const sourcePaths: string[] = [];
  // 尺寸各不相同：import 的「疑似重复」判定会把同尺寸同大小的纯色图视作重复。
  const stage6Sizes: Array<[number, number, [number, number, number]]> = [
    [320, 200, [0xc0, 0x39, 0x2b]],
    [300, 181, [0x1e, 0x84, 0x49]],
    [340, 221, [0x2b, 0x62, 0xc4]],
  ];
  for (const [index, entry] of stage6Sizes.entries()) {
    const file = path.join(root, "rename-probe-name-" + index + ".png");
    writeFileSync(file, solidPng(entry[0], entry[1], entry[2]));
    sourcePaths.push(file);
  }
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
      SUPER_E2E_OPEN_LIBRARY_PATH: path.join(root, "阶段六资源库.super"),
      SUPER_E2E_IMPORT_FILES: sourcePaths.join(path.delimiter),
    },
  });
  try {
    const page = await app.firstWindow();
    await page.waitForLoadState("domcontentloaded");
    await dismissQuickStart(page);
    await openLibraryIndex(page);
    await page
      .getByTestId("library-index-page")
      .getByRole("button", { name: "创建资源库", exact: true })
      .click();
    await page.getByRole("textbox", { name: "名称", exact: true }).fill("阶段六验收");
    await page.getByRole("button", { name: "创建", exact: true }).click();
    await expect(page.locator(".navigation-pane")).toBeVisible({ timeout: 30_000 });
    // 从索引创建后停在上侧边栏「资源库」页签；导入命令在「常用」。
    await page
      .locator(".ribbon-shell")
      .getByRole("tab", { name: "常用", exact: true })
      .click();
    // E2E 导入钩子：点真实「导入文件」命令，由 SUPER_E2E_IMPORT_FILES 提供素材。
    await page
      .locator(".ribbon-shell")
      .getByRole("button", { name: "导入文件", exact: true })
      .click();
    await expect(page.locator(".asset-card")).toHaveCount(3, { timeout: 30_000 });

    // 重命名：进入 F2 行内编辑后，选区只覆盖不含扩展名的主体名称。
    const card = page.locator(".asset-card").first();
    await card.click();
    await page.keyboard.press("F2");
    const renameInput = page.locator(".asset-inline-rename-input");
    await expect(renameInput).toBeVisible({ timeout: 5_000 });
    const selection = await renameInput.evaluate((element) => {
      const input = element as HTMLInputElement;
      return {
        value: input.value,
        start: input.selectionStart,
        end: input.selectionEnd,
      };
    });
    expect(selection.value.endsWith(".png")).toBe(true);
    expect(selection.end).toBe(selection.value.length - 4);
    await page.keyboard.press("Escape");

    // 查看器：控件放大且带背景，底部缩略图轨道存在并随点击切换。
    await card.dblclick();
    const viewer = page.locator(".workspace-viewer.is-gallery-viewer");
    await expect(viewer).toBeVisible({ timeout: 15_000 });
    const navStyles = await viewer
      .locator(".preview-nav.is-next")
      .evaluate((element) => {
        const style = getComputedStyle(element);
        return {
          width: element.getBoundingClientRect().width,
          backgroundColor: style.backgroundColor,
          borderWidth: style.borderTopWidth,
        };
      });
    expect(navStyles.width).toBeGreaterThanOrEqual(52);
    expect(navStyles.borderWidth).not.toBe("0px");
    expect(navStyles.backgroundColor).not.toBe("rgba(0, 0, 0, 0)");

    const strip = viewer.locator(".viewer-thumb-strip");
    await expect(strip).toBeVisible();
    await expect(viewer.locator(".viewer-thumb")).toHaveCount(3);
    const activeBefore = await viewer
      .locator(".viewer-thumb.is-active")
      .getAttribute("data-asset-id");
    await viewer.locator(".viewer-thumb").nth(2).click();
    await expect
      .poll(async () =>
        viewer.locator(".viewer-thumb.is-active").getAttribute("data-asset-id"),
      )
      .not.toBe(activeBefore);
    await shot(page, "stage6-viewer-thumbnail-strip");

    // 鼠标静止 2 秒后控件隐藏；再次移动指针唤醒。
    await page.mouse.move(720, 300);
    await expect(viewer.locator(".is-chrome-idle")).toHaveCount(0);
    await page.waitForTimeout(2_400);
    await expect(page.locator(".workspace-viewer.is-chrome-idle")).toBeVisible();
    // 默认「靠近边缘」模式：把指针移到查看器左缘的上一项按钮附近即唤醒
    //（查看器位于左侧栏之后，x≈224 起）。
    await page.mouse.move(246, 420);
    await expect(page.locator(".workspace-viewer.is-chrome-idle")).toHaveCount(0, {
      timeout: 5_000,
    });
    await page.keyboard.press("Escape");
  } finally {
    await app.close();
  }
});

test("stage 7: global font presets switch immediately and persist", async () => {
  const root = mkdtempSync(path.join(tmpdir(), "super-ui-stage7-"));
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
      SUPER_E2E_OPEN_LIBRARY_PATH: path.join(root, "阶段七资源库.super"),
    },
  });
  try {
    const page = await app.firstWindow();
    await page.waitForLoadState("domcontentloaded");
    await dismissQuickStart(page);
    await openLibraryIndex(page);
    await page
      .getByTestId("library-index-page")
      .getByRole("button", { name: "创建资源库", exact: true })
      .click();
    await page.getByRole("textbox", { name: "名称", exact: true }).fill("字体验收");
    await page.getByRole("button", { name: "创建", exact: true }).click();
    await expect(page.locator(".ribbon-shell")).toBeVisible({ timeout: 30_000 });
    // 从索引创建后 Ribbon 停在「资源库」页签；切回「常用」以获得稳定的等宽计数样本。
    await page
      .locator(".ribbon-shell")
      .getByRole("tab", { name: "常用", exact: true })
      .click();

    const firstFamilies = () =>
      page.evaluate(() => {
        const selectors = [".ribbon-tab", ".nav-section-heading", ".workspace-title"];
        const firstFamily = (element: Element | null): string | null => {
          if (!element) return null;
          return (
            getComputedStyle(element).fontFamily.split(",")[0]?.trim().replace(/^["']|["']$/g, "") ??
            null
          );
        };
        const families = selectors.map((selector) =>
          firstFamily(document.querySelector(selector)),
        );
        const mono = firstFamily(document.querySelector(".ribbon-count"));
        return {
          families,
          mono,
          override: document.documentElement.style.getPropertyValue("--app-font-family"),
        };
      });

    // 2.5.5 默认界面字体改为 Noto Sans SC；跟随系统仍是可选项。
    const initial = await firstFamilies();
    expect(initial.override).toContain("Noto Sans SC Variable");
    expect(initial.families.every((family) => family === "Noto Sans SC Variable")).toBe(true);

    await openAppSettings(page);
    const settings = page.getByRole("dialog", { name: "通用设置" });
    await settings.getByRole("tab", { name: "外观", exact: true }).click();
    const group = settings.getByRole("radiogroup", { name: "界面字体" });
    await expect(group).toBeVisible();
    await expect(group.getByRole("radio", { name: /Noto Sans SC/ })).toHaveAttribute(
      "aria-checked",
      "true",
    );

    // 差分断言：选一个与平台默认首族不同的预设，真实文本节点必须全部切换。
    await group.getByRole("radio", { name: /微软雅黑/ }).click();
    await expect
      .poll(async () => (await firstFamilies()).families)
      .toEqual(["Microsoft YaHei UI", "Microsoft YaHei UI", "Microsoft YaHei UI"]);
    await shot(page, "stage7-font-picker-yahei");

    await group.getByRole("radio", { name: /Noto Sans SC/ }).click();
    await expect
      .poll(async () => (await firstFamilies()).families)
      .toEqual(["Noto Sans SC Variable", "Noto Sans SC Variable", "Noto Sans SC Variable"]);
    const noto = await firstFamilies();
    // 等宽语义区必须保持独立，不被界面字体污染。
    expect(noto.mono).toBe("IBM Plex Mono");
    await page.keyboard.press("Escape");

    // 跨重启恢复所选字体（localStorage 与首帧应用）。
    await page.reload();
    await page.waitForLoadState("domcontentloaded");
    await expect(page.locator(".ribbon-shell")).toBeVisible({ timeout: 30_000 });
    await expect
      .poll(async () => (await firstFamilies()).families[0] ?? null)
      .toBe("Noto Sans SC Variable");

    // 切回「跟随系统」后覆盖变量被移除，默认外观恢复。
    await openAppSettings(page);
    const settingsAfterReload = page.getByRole("dialog", { name: "通用设置" });
    await settingsAfterReload.getByRole("tab", { name: "外观", exact: true }).click();
    await settingsAfterReload
      .getByRole("radiogroup", { name: "界面字体" })
      .getByRole("radio", { name: /跟随系统/ })
      .click();
    await expect
      .poll(async () => (await firstFamilies()).override)
      .toBe("");
    await expect
      .poll(async () => (await firstFamilies()).families[0])
      .toBe("HarmonyOS Sans SC");
  } finally {
    await app.close();
  }
});

test("stage 2.5.2: taller ribbon, animated tab highlight, brand settings menu and layout transition", async () => {
  const root = mkdtempSync(path.join(tmpdir(), "super-ui-stage252-"));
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
      SUPER_E2E_OPEN_LIBRARY_PATH: path.join(root, "2.5.2资源库.super"),
    },
  });
  try {
    const page = await app.firstWindow();
    await page.waitForLoadState("domcontentloaded");
    await dismissQuickStart(page);
    await page.getByRole("button", { name: "创建资源库", exact: true }).click();
    await page.getByRole("textbox", { name: "名称", exact: true }).fill("2.5.2验收");
    await page.getByRole("button", { name: "创建", exact: true }).click();
    const ribbon = page.locator(".ribbon-shell");
    await expect(ribbon).toBeVisible({ timeout: 30_000 });

    // 1) 上侧边栏加高 + 立体感：112/120 展开态、品牌按钮与栏高成比例。
    const shellBox = await ribbon.boundingBox();
    expect(shellBox!.height).toBeGreaterThanOrEqual(112);
    const brandBox = await page.locator(".ribbon-app-btn").boundingBox();
    expect(brandBox!.width).toBeGreaterThanOrEqual(72);
    expect(brandBox!.height).toBe(brandBox!.width);

    // 2) 右上角设置齿轮与后台任务入口已移除；库胶囊移到第二层右侧且为 1:1。
    const tier1Right = ribbon.locator(".ribbon-tier1-right");
    await expect(tier1Right.getByRole("button", { name: "设置", exact: true })).toHaveCount(0);
    await expect(tier1Right.getByRole("button", { name: "后台任务", exact: true })).toHaveCount(0);
    const square = ribbon.locator(".ribbon-tier2-aside .ribbon-library-square");
    const squareBox = await square.boundingBox();
    expect(squareBox!.width).toBeCloseTo(squareBox!.height, 0);
    await expect(square).toBeVisible();

    // 3) 页签高光平滑位移（共用指示条），不是 class 瞬切。
    const indicator = page.locator(".ribbon-tab-indicator");
    const before = await indicator.evaluate((el) => getComputedStyle(el).transform);
    const transition = await indicator.evaluate((el) => getComputedStyle(el).transitionDuration);
    expect(transition).not.toMatch(/^0s/);
    await ribbon.getByRole("tab", { name: "资源库", exact: true }).click();
    await expect
      .poll(() => indicator.evaluate((el) => getComputedStyle(el).transform))
      .not.toBe(before);

    // 4) 品牌菜单：平滑展开，且按设置左导航拆分为七个分类。
    const brandButton = page.getByRole("button", { name: /应用菜单/ });
    await brandButton.click();
    const menu = page.getByRole("menu", { name: /应用菜单/ });
    await expect(menu).toBeVisible();
    await expect
      .poll(() =>
        page.locator(".ribbon-brand-popover").evaluate((el) => getComputedStyle(el).animationName),
      )
      .toContain("ribbon-menu-expand");
    for (const label of ["常规", "资产", "外观", "浏览", "AI", "MCP", "同步"]) {
      await expect(menu.getByRole("menuitem", { name: label, exact: true })).toBeVisible();
    }
    await shot(page, "stage252-brand-menu");
    await menu.getByRole("menuitem", { name: "外观", exact: true }).click();
    const settings = page.getByRole("dialog", { name: "通用设置" });
    await expect(settings).toBeVisible();
    await expect(settings.getByRole("tab", { name: "外观", exact: true })).toHaveAttribute(
      "aria-selected",
      "true",
    );
    await page.keyboard.press("Escape");

    // 5) 模块开关触发「切换布局中」遮罩，并在布局收敛后自动消失。
    // 先等上一轮菜单/设置关闭后的抑制窗口结束，避免同帧重排被合并。
    await page.waitForTimeout(350);
    const overlay = page.getByTestId("layout-transition-overlay");
    await ribbon.getByRole("tab", { name: "窗口与模块", exact: true }).click();
    await ribbon.getByRole("button", { name: "右侧检查器", exact: true }).click();
    await expect
      .poll(() => overlay.evaluate((el) => el.classList.contains("is-active")), { timeout: 3_000 })
      .toBe(true);
    await expect
      .poll(() => overlay.evaluate((el) => el.classList.contains("is-active")), { timeout: 5_000 })
      .toBe(false);
    await expect(page.locator(".app-shell")).toHaveClass(/right-collapsed/);
    await ribbon.getByRole("button", { name: "右侧检查器", exact: true }).click();

    // 6) 拖拽/修改窗口尺寸同样触发过渡。
    await app.evaluate(({ BrowserWindow }) => {
      BrowserWindow.getAllWindows()[0]?.setSize(1280, 840);
    });
    await expect
      .poll(() => overlay.evaluate((el) => el.classList.contains("is-active")), { timeout: 5_000 })
      .toBe(true);
    await expect
      .poll(() => overlay.evaluate((el) => el.classList.contains("is-active")), { timeout: 5_000 })
      .toBe(false);
    await shot(page, "stage252-ribbon");
  } finally {
    await app.close();
  }
});
