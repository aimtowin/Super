import { _electron as electron, expect, test } from "@playwright/test";
import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";

test.describe.configure({ timeout: 180_000 });

const executable = process.env.SUPER_E2E_PACKAGED_EXECUTABLE;

test("packaged UI smoke", async () => {
  test.skip(!executable, "Set SUPER_E2E_PACKAGED_EXECUTABLE after packaging.");
  const root = mkdtempSync(path.join(tmpdir(), "super-252-packaged-"));
  const app = await electron.launch({
    executablePath: executable,
    args: [],
    env: {
      ...process.env,
      SUPER_E2E: "1",
      SUPER_ALLOW_MULTI_INSTANCE: "1",
      SUPER_E2E_USER_DATA_PATH: path.join(root, "user-data"),
      SUPER_E2E_CREATE_PARENT_PATH: root,
      SUPER_E2E_OPEN_LIBRARY_PATH: path.join(root, "packaged.super"),
    },
  });
  try {
    const page = await app.firstWindow();
    await page.waitForLoadState("domcontentloaded");
    await page.getByRole("button", { name: "跳过引导", exact: true }).click();
    // 2.5.3 打包版：品牌空页入口 + 1:1 索引浮窗 + 真实版本号。
    await page.getByRole("button", { name: "打开资源库索引", exact: true }).click();
    const packagedIndex = page.getByTestId("library-index-page");
    await expect(packagedIndex).toBeVisible();
    const packagedRatio = await packagedIndex.evaluate((el) => {
      const box = el.getBoundingClientRect();
      return box.width / box.height;
    });
    expect(packagedRatio).toBeCloseTo(1, 2);
    await expect(packagedIndex.locator(".library-index-footer")).toContainText("2.5.5");
    await packagedIndex
      .getByRole("button", { name: "关闭资源库索引", exact: true })
      .click();
    await page.getByRole("button", { name: "创建资源库", exact: true }).click();
    await page.getByRole("textbox", { name: "名称", exact: true }).fill("打包验收");
    await page.getByRole("button", { name: "创建", exact: true }).click();
    const ribbon = page.locator(".ribbon-shell");
    await expect(ribbon).toBeVisible({ timeout: 45_000 });
    const height = await ribbon.evaluate((el) => el.getBoundingClientRect().height);
    expect(height).toBeGreaterThanOrEqual(112);
    const square = page.locator(".ribbon-tier2-aside .ribbon-library-square");
    const box = await square.boundingBox();
    expect(box!.width).toBeCloseTo(box!.height, 0);
    expect(await ribbon.getByRole("button", { name: "设置", exact: true }).count()).toBe(0);

    await page.getByRole("button", { name: /应用菜单/ }).click();
    const menu = page.getByRole("menu", { name: /应用菜单/ });
    await expect(menu).toBeVisible();
    for (const label of ["常规", "资产", "外观", "浏览", "AI", "MCP", "同步"]) {
      await expect(menu.getByRole("menuitem", { name: label, exact: true })).toBeVisible();
    }
    await page.screenshot({ path: "docs/qa/evidence/superlib-2.5.5/packaged-brand-menu.png" });
    await menu.getByRole("menuitem", { name: "外观", exact: true }).click();
    const settings = page.getByRole("dialog", { name: "通用设置" });
    await settings.getByRole("tab", { name: "外观", exact: true }).click();
    await settings.getByRole("radiogroup", { name: "界面字体" }).getByRole("radio", { name: /Noto Sans SC/ }).click();
    await page.keyboard.press("Escape");
    await expect
      .poll(() =>
        page.evaluate(() => {
          const el = document.querySelector(".ribbon-tab");
          return el
            ? getComputedStyle(el).fontFamily.split(",")[0]?.trim().replace(/^["']|["']$/g, "") ?? null
            : null;
        }),
      )
      .toBe("Noto Sans SC Variable");
    await page.screenshot({ path: "docs/qa/evidence/superlib-2.5.5/packaged-font-noto.png" });
  } finally {
    await app.evaluate(({ app }) => app.exit(0)).catch(() => undefined);
    await app.close().catch(() => undefined);
  }
});