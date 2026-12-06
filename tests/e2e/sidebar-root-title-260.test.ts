import { _electron as electron, expect, test } from "@playwright/test";
import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { dismissQuickStart, resolveElectronExecutablePath } from "./electron-test-helpers";

test("2.6.0 sidebar title returns to library root", async () => {
  const root = mkdtempSync(path.join(tmpdir(), "super-root-title-"));
  const app = await electron.launch({
    args: [process.cwd()], cwd: process.cwd(), executablePath: resolveElectronExecutablePath(),
    env: { ...process.env, SUPER_E2E: "1", SUPER_E2E_USER_DATA_PATH: path.join(root, "user-data"), SUPER_E2E_CREATE_PARENT_PATH: root },
  });
  try {
    const page = await app.firstWindow();
    await page.waitForLoadState("domcontentloaded");
    await dismissQuickStart(page);
    await page.getByRole("button", { name: "创建资源库" }).click();
    await page.getByRole("textbox", { name: "名称" }).fill("根目录返回验收");
    await page.getByRole("button", { name: "创建", exact: true }).click();
    await expect(page.locator(".navigation-pane")).toBeVisible({ timeout: 30_000 });
    await page.getByRole("button", { name: "新建文件夹", exact: true }).click();
    await page.getByLabel("新文件夹名称").fill("测试子目录");
    await page.getByLabel("新文件夹名称").press("Enter");
    await page.locator(".navigation-pane .nav-row-label", { hasText: /^测试子目录$/ }).locator("xpath=ancestor::button[contains(@class, 'nav-row')]").click();
    await expect(page.locator(".scope-crumb-label.is-current")).toHaveText("测试子目录");
    const heading = page.locator(".nav-section-title-action.is-identifier");
    await expect(heading).toHaveText("根目录返回验收");
    await expect(heading).toHaveAttribute("data-hover-tip", "点击返回当前库根目录");
    await heading.click();
    await expect(page.locator(".scope-crumb-label.is-current")).toHaveText("资源库根目录");
    await expect(heading).toHaveText("根目录返回验收");
    await expect(heading).toHaveAttribute("aria-pressed", "true");
    await page.screenshot({ path: "docs/qa/evidence/superlib-2.6.0/sidebar-root-title.png" });
  } finally { await app.close(); }
});