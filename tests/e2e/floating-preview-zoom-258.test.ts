import { mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { _electron as electron, expect, test } from "@playwright/test";
import { dismissQuickStart, resolveElectronExecutablePath } from "./electron-test-helpers";

test.describe.configure({ timeout: 120_000 });

test("2.5.8 floating preview wheel zoom is local and resets", async () => {
  const root = mkdtempSync(path.join(tmpdir(), "super-float-zoom-"));
  const image = path.join(root, "zoom.png");
  writeFileSync(image, Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==", "base64"));
  const app = await electron.launch({
    args: [process.cwd()], cwd: process.cwd(), executablePath: resolveElectronExecutablePath(),
    env: { ...process.env, SUPER_E2E: "1", SUPER_E2E_USER_DATA_PATH: path.join(root, "user-data"), SUPER_E2E_CREATE_PARENT_PATH: root, SUPER_E2E_IMPORT_FILES: image },
  });
  try {
    const page = await app.firstWindow();
    await page.waitForLoadState("domcontentloaded");
    await dismissQuickStart(page);
    await page.getByRole("button", { name: "创建资源库" }).click();
    await page.getByRole("textbox", { name: "名称" }).fill("悬浮缩放验收");
    await page.getByRole("button", { name: "创建", exact: true }).click();
    await page.getByRole("button", { name: "导入文件", exact: true }).first().click();
    await expect(page.getByText("zoom.png", { exact: true }).first()).toBeVisible();
    await page.getByText("zoom.png", { exact: true }).first().dblclick();
    await expect(page.locator(".preview-modal")).toBeVisible();
    const float = page.getByRole("button", { name: "悬浮预览", exact: true }).first();
    const newWindowPromise = app.waitForEvent("window");
    await float.click();
    const floating = await newWindowPromise;
    await floating.waitForLoadState("domcontentloaded");
    await expect(floating.locator(".floating-preview-shell")).toBeVisible({ timeout: 20_000 });
    await expect(floating.getByText("正在打开预览…")).toHaveCount(0, { timeout: 20_000 });
    const shell = floating.locator(".floating-preview-shell");
    const before = await floating.locator(".floating-preview-zoom-layer").evaluate((el) => getComputedStyle(el).transform);
    await shell.hover({ position: { x: 100, y: 100 } });
    await floating.mouse.wheel(0, -480);
    await expect
      .poll(() => floating.locator(".floating-preview-zoom-layer").evaluate((el) => getComputedStyle(el).transform), { timeout: 5_000 })
      .not.toBe(before);
    const zoomed = await floating.locator(".floating-preview-zoom-layer").evaluate((el) => getComputedStyle(el).transform);
    expect(zoomed).not.toBe("none");
    await expect(floating.locator(".floating-preview-zoom-badge")).toHaveText(/%/);
    // 2.5.9：放大后可拖拽移动图片内容，而不是只能拖窗口边界。
    const box = await shell.boundingBox();
    await floating.mouse.move(box!.x + box!.width / 2, box!.y + box!.height / 2);
    await floating.mouse.down();
    await floating.mouse.move(box!.x + box!.width / 2 + 80, box!.y + box!.height / 2 + 40, { steps: 6 });
    await floating.mouse.up();
    const panned = await floating.locator(".floating-preview-zoom-layer").evaluate((el) => getComputedStyle(el).transform);
    expect(panned).not.toBe(zoomed);
    await shell.dblclick({ position: { x: 100, y: 100 } });
    await expect
      .poll(() => floating.locator(".floating-preview-zoom-layer").evaluate((el) => getComputedStyle(el).transform), { timeout: 5_000 })
      .toBe("matrix(1, 0, 0, 1, 0, 0)");
    await floating.screenshot({ path: "docs/qa/evidence/superlib-2.5.8/floating-preview-zoom.png" });
  } finally {
    await app.close();
  }
});