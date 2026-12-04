import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { _electron as electron, expect, test } from "@playwright/test";
import { resolveElectronExecutablePath } from "./electron-test-helpers";

test.describe.configure({ timeout: 120_000 });

test("2.5.7 disk changes do not blank the workspace or exit an open fullscreen viewer", async () => {
  const root = mkdtempSync(path.join(tmpdir(), "super-disk-preview-257-"));
  const source = path.join(root, "source");
  const profile = path.join(root, "profile");
  const { mkdirSync } = await import("node:fs");
  mkdirSync(source);
  mkdirSync(profile);
  // 1x1 PNG so the viewer can actually resolve a real image source.
  writeFileSync(
    path.join(source, "preview.png"),
    Buffer.from(
      "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==",
      "base64",
    ),
  );
  const application = await electron.launch({
    args: [process.cwd()],
    cwd: process.cwd(),
    executablePath: resolveElectronExecutablePath(),
    env: {
      ...process.env,
      SUPER_E2E: "1",
      SUPER_E2E_USER_DATA_PATH: profile,
      SUPER_E2E_CREATE_PARENT_PATH: root,
      SUPER_E2E_LINKED_SOURCE: source,
    },
  });
  try {
    const page = await application.firstWindow();
    await expect(page.locator("#quick-start-guide")).toBeVisible();
    await page.getByRole("button", { name: "跳过引导", exact: true }).click();
    await page.getByRole("button", { name: "创建资源库" }).click();
    await page.getByRole("textbox", { name: "名称" }).fill("磁盘变化预览回归");
    await page.getByRole("button", { name: "创建", exact: true }).click();
    await page.getByRole("button", { name: "导入链接文件夹", exact: true }).click();
    await expect(page.getByRole("button", { name: "source", exact: true })).toBeVisible();
    await page.keyboard.press("Escape");
    await page.getByRole("button", { name: "source", exact: true }).click();
    await expect(page.getByText("preview.png", { exact: true }).first()).toBeVisible();
    await page.getByText("preview.png", { exact: true }).first().dblclick();
    const viewer = page.locator(".preview-modal").first();
    await expect(viewer).toBeVisible({ timeout: 20_000 });
    const fullscreenButton = page.getByRole("button", { name: "全屏", exact: true }).first();
    if (await fullscreenButton.isVisible()) {
      await fullscreenButton.click();
      await expect.poll(() => page.evaluate(() => Boolean(document.fullscreenElement)), { timeout: 10_000 }).toBe(true);
    }
    const viewerBefore = await viewer.boundingBox();

    // External disk change while the viewer stays open.
    writeFileSync(path.join(source, "added-while-viewing.txt"), "external change");
    await page.waitForTimeout(2_500);

    await expect(viewer).toBeVisible();
    const fullscreenAfter = await page.evaluate(() => Boolean(document.fullscreenElement));
    if (await fullscreenButton.isVisible()) expect(fullscreenAfter).toBe(true);
    const viewerAfter = await viewer.boundingBox();
    expect(viewerAfter?.width).toBe(viewerBefore?.width);
    expect(viewerAfter?.height).toBe(viewerBefore?.height);
    // No canvas loading veil / blank workspace replaced the viewer.
    await expect(page.locator(".workspace-canvas [aria-busy='true']")).toHaveCount(0);
    await page.screenshot({ path: "docs/qa/evidence/superlib-2.5.7/disk-change-preview.png" });
  } finally {
    await application.close();
    rmSync(root, { recursive: true, force: true });
  }
});