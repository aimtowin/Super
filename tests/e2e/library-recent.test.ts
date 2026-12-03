import { dismissQuickStart } from './electron-test-helpers';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";

import {
  _electron as electron,
  expect,
  test,
  type Page,
} from "@playwright/test";

import {
  closeLibraryViaSwitcher,
  importFilesThroughBridge,
  resolveElectronExecutablePath,
} from "./electron-test-helpers";

const VALID_PNG = Buffer.from(
  "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==",
  "base64",
);

test("lists other recent libraries in the switcher and opens one directly", async () => {
  const temporaryRoot = mkdtempSync(
    path.join(tmpdir(), "super-recent-libraries-test-"),
  );
  const profilePath = path.join(temporaryRoot, "profile");
  const firstParentPath = path.join(temporaryRoot, "first");
  const secondParentPath = path.join(temporaryRoot, "second");
  mkdirSync(profilePath);
  mkdirSync(firstParentPath);
  mkdirSync(secondParentPath);
  const firstName = "资源库甲";
  const secondName = "资源库乙";
  const executablePath = resolveElectronExecutablePath();
  const applicationDirectory =
    process.env.SUPER_E2E_APP_DIRECTORY ?? process.cwd();
  const launch = (createParentPath: string) =>
    electron.launch({
      args: [applicationDirectory],
      cwd: applicationDirectory,
      executablePath,
      env: {
        ...process.env,
        SUPER_E2E: "1",
        // Recent-library persistence is gated off under SUPER_E2E unless this
        // flag is set; the switcher section depends on the persisted store.
        SUPER_E2E_RESTORE_RECENT: "1",
        SUPER_E2E_USER_DATA_PATH: profilePath,
        SUPER_E2E_CREATE_PARENT_PATH: createParentPath,
      },
    });

  let application = await launch(firstParentPath);
  try {
    let window = await application.firstWindow();
    await dismissQuickStart(window);
    await expect(window.getByTestId("brand-empty-page")).toBeVisible();
    await window.getByRole("button", { name: "创建资源库" }).click();
    await window.getByRole("textbox", { name: "名称" }).fill(firstName);
    await window.getByRole("button", { name: "创建", exact: true }).click();
    const firstTrigger = window.getByRole("button", {
      name: /当前资源库/,
    });
    await expect(firstTrigger).toBeVisible();

    // With only the current library in the store, the 其他资源库 section hides.
    await firstTrigger.click();
    await expect(
      window.getByRole("menuitem", { name: "资源库索引" }),
    ).toBeVisible();
    await expect(window.getByText("其他资源库")).toHaveCount(0);
    await window.getByRole("menuitem", { name: "资源库索引" }).click();
    // 2.5.3：打开索引会自动退出当前库；关闭索引后回到无库品牌页，
    // 启动恢复目标随之清空（等价于旧版显式「关闭资源库」）。
    const indexPage = window.getByTestId("library-index-page");
    await expect(indexPage).toBeVisible();
    await expect(window.locator(".navigation-pane")).toBeHidden();
    await indexPage.getByRole("button", { name: "关闭资源库索引" }).click();
    await expect(window.getByTestId("brand-empty-page")).toBeVisible();
    await application.close();

    application = await launch(secondParentPath);
    window = await application.firstWindow();
    await expect(window.getByTestId("brand-empty-page")).toBeVisible();
    await window.getByRole("button", { name: "创建资源库" }).click();
    await window.getByRole("textbox", { name: "名称" }).fill(secondName);
    await window.getByRole("button", { name: "创建", exact: true }).click();
    const secondTrigger = window.getByRole("button", {
      name: /当前资源库/,
    });
    await expect(secondTrigger).toBeVisible();

    // The other library from the first session is listed; the open one is not.
    await secondTrigger.click();
    await expect(window.getByText("其他资源库")).toBeVisible();
    const firstMenuItem = window.getByRole("menuitem", { name: firstName });
    await expect(firstMenuItem).toBeVisible();
    await expect(
      window.getByRole("menuitem", { name: secondName }),
    ).toHaveCount(0);

    // Clicking the entry opens that library through the same open pipeline.
    await firstMenuItem.click();
    const restoredFirstTrigger = window.getByRole("button", {
      name: /当前资源库/,
    });
    await expect(restoredFirstTrigger).toBeVisible({ timeout: 15_000 });

    // After switching, the section refreshes and now lists the second library.
    await restoredFirstTrigger.click();
    await expect(
      window.getByRole("menuitem", { name: secondName }),
    ).toBeVisible();
    await expect(
      window.getByRole("menuitem", { name: firstName }),
    ).toHaveCount(0);
  } finally {
    await application.close();
    rmSync(temporaryRoot, { force: true, recursive: true });
  }
});

test("keeps decoded previews isolated when switching between libraries", async () => {
  const temporaryRoot = mkdtempSync(
    path.join(tmpdir(), "super-library-switch-preview-test-"),
  );
  const profilePath = path.join(temporaryRoot, "profile");
  const firstParentPath = path.join(temporaryRoot, "first");
  const secondParentPath = path.join(temporaryRoot, "second");
  const firstSourcePath = path.join(temporaryRoot, "first.png");
  const secondSourcePath = path.join(temporaryRoot, "second.png");
  mkdirSync(profilePath);
  mkdirSync(firstParentPath);
  mkdirSync(secondParentPath);
  writeFileSync(firstSourcePath, VALID_PNG);
  writeFileSync(secondSourcePath, VALID_PNG);
  const firstName = "切换预览甲";
  const secondName = "切换预览乙";
  const executablePath = resolveElectronExecutablePath();
  const applicationDirectory =
    process.env.SUPER_E2E_APP_DIRECTORY ?? process.cwd();
  const launch = (
    createParentPath: string,
    libraryPath: string,
    importPath: string,
  ) =>
    electron.launch({
      args: [applicationDirectory],
      cwd: applicationDirectory,
      executablePath,
      env: {
        ...process.env,
        SUPER_E2E: "1",
        SUPER_E2E_RESTORE_RECENT: "1",
        SUPER_E2E_USER_DATA_PATH: profilePath,
        SUPER_E2E_CREATE_PARENT_PATH: createParentPath,
        SUPER_E2E_OPEN_LIBRARY_PATH: libraryPath,
        SUPER_E2E_IMPORT_FILES: importPath,
      },
    });

  const expectDecodedCard = async (
    window: Page,
    fileName: string,
  ) => {
    const card = window.locator(`[data-asset-id][title="${fileName}"]`);
    await expect(card).toBeVisible({ timeout: 15_000 });
    const image = card.locator(`img[alt="${fileName}"]`);
    await expect(image).toBeVisible({ timeout: 15_000 });
    await expect
      .poll(
        () =>
          image.evaluate((element) => {
            return (
              element instanceof HTMLImageElement &&
              element.complete &&
              element.naturalWidth > 0 &&
              element.naturalHeight > 0
            );
          }),
        { timeout: 15_000 },
      )
      .toBe(true);
  };

  let application = await launch(
    firstParentPath,
    path.join(firstParentPath, firstName),
    firstSourcePath,
  );
  try {
    let window = await application.firstWindow();
    await dismissQuickStart(window);
    await expect(window.getByTestId("brand-empty-page")).toBeVisible();
    await window.getByRole("button", { name: "创建资源库" }).click();
    await window.getByRole("textbox", { name: "名称" }).fill(firstName);
    await window.getByRole("button", { name: "创建", exact: true }).click();
    await expect(
      window.getByRole("button", { name: /当前资源库/ }),
    ).toBeVisible();
    await importFilesThroughBridge(window);
    await expectDecodedCard(window, "first.png");

    await closeLibraryViaSwitcher(window, firstName);
    await application.close();

    application = await launch(
      secondParentPath,
      path.join(secondParentPath, secondName),
      secondSourcePath,
    );
    window = await application.firstWindow();
    await expect(window.getByTestId("brand-empty-page")).toBeVisible();
    await window.getByRole("button", { name: "创建资源库" }).click();
    await window.getByRole("textbox", { name: "名称" }).fill(secondName);
    await window.getByRole("button", { name: "创建", exact: true }).click();
    await expect(
      window.getByRole("button", { name: /当前资源库/ }),
    ).toBeVisible();
    await importFilesThroughBridge(window);
    await expectDecodedCard(window, "second.png");

    const secondTrigger = window.getByRole("button", {
      name: /当前资源库/,
    });
    await secondTrigger.click();
    await window.getByRole("menuitem", { name: firstName }).click();
    await expect(
      window.getByRole("button", { name: /当前资源库/ }),
    ).toBeVisible({ timeout: 15_000 });
    await expectDecodedCard(window, "first.png");

    const firstTrigger = window.getByRole("button", {
      name: /当前资源库/,
    });
    await firstTrigger.click();
    await window.getByRole("menuitem", { name: secondName }).click();
    await expect(
      window.getByRole("button", { name: /当前资源库/ }),
    ).toBeVisible({ timeout: 15_000 });
    await expectDecodedCard(window, "second.png");
  } finally {
    await application.close();
    rmSync(temporaryRoot, { force: true, recursive: true });
  }
});
