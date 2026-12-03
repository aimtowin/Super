#!/usr/bin/env node
/**
 * Super Lib 打包版界面实拍（参数化 / 2x DPR / 隔离 fixture 库）。
 *
 * 用途：为文档与宣传采集**真实打包版**界面截图。全程只在自己的隔离 userData
 * 与自建 fixture 资源库内操作，绝不打开、读取或写入用户的真实资源库。
 *
 * 设计要点
 * - 运行体、期望版本、输出目录、隔离工作根目录全部参数化：2.5.4 打包完成后
 *   只需改 --version / --out 即可整套重拍，不需要改脚本。
 * - 启动后先断言 app.getVersion() === 期望版本 且 app.isPackaged === true，
 *   并断言 userData 落在隔离工作根目录内，否则拒绝拍摄并以非 0 退出。
 * - 2x 采集：--force-device-scale-factor=2 + 窗口内容区 1920x1080，
 *   PNG 期望 3840x2160；若实际像素不同，以实测为准写入 manifest 与 README。
 * - 每张截图前做 DOM 自检：无 toast、无意外弹窗/菜单遮挡、无 hover 提示、
 *   无布局切换遮罩，并断言侧栏/检查器/画布完整；任何一项不满足即失败，
 *   不用裁剪或隐藏掩盖问题。
 * - 每次运行生成 manifest.json（文件名、界面、状态、像素、sha256、采集模式）
 *   与 SHOTS.md；README.md 仅在缺失时生成，避免覆盖手写说明。
 *
 * 用法
 *   node scripts/docs/capture-features-253.mjs
 *   node scripts/docs/capture-features-253.mjs --version=2.5.4 --out=docs/assets/ui/live-2.5.4
 *   node scripts/docs/capture-features-253.mjs --only=index-empty,workspace
 *   node scripts/docs/capture-features-253.mjs --reuse --keep-work
 *
 * 参数（同名环境变量见下）
 *   --exe=<path>      打包版 exe           SUPER_CAPTURE_EXE      默认 out/Super-win32-x64/Super.exe
 *   --version=<x.y.z> 期望版本             SUPER_CAPTURE_VERSION  默认 2.5.3
 *   --out=<dir>       输出目录             SUPER_CAPTURE_OUT      默认 docs/assets/ui/live-<version>
 *   --work=<dir>      隔离工作根目录       SUPER_CAPTURE_WORK     默认 C:\Users\Public\SuperCapture<版本数字>
 *   --logs=<dir>      运行日志目录         SUPER_CAPTURE_LOGS     默认 docs/qa/capture-<version>
 *   --only=a,b        只拍指定图（其余跳过；仍会完成必要的前置建库流程）
 *   --reuse           复用上一次的隔离 profile 与 fixture 库（不再建库/导入/播种）
 *   --keep-work       运行结束后保留隔离工作目录（默认清理）
 *
 * 隔离约定
 *   fixture 库固定建在 <work>/library/演示资源库，路径只出现在 C:\Users\Public 下，
 *   截图里不出现用户名、真实库名或私人素材；工作目录只由本脚本创建与清理。
 */
import fs from 'node:fs';
import path from 'node:path';
import { createHash } from 'node:crypto';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';
import { _electron as electron, expect } from '@playwright/test';

// ---------------------------------------------------------------------------
// 参数解析
// ---------------------------------------------------------------------------

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const argv = process.argv.slice(2);

function readArg(name, envName, fallback) {
  const inline = argv.find((item) => item === `--${name}` || item.startsWith(`--${name}=`));
  const envValue = envName ? process.env[envName] : undefined;
  if (inline === undefined) return envValue ?? fallback;
  const eq = inline.indexOf('=');
  return eq === -1 ? true : inline.slice(eq + 1);
}
function flag(name) {
  return argv.includes(`--${name}`);
}

const expectedVersion = String(readArg('version', 'SUPER_CAPTURE_VERSION', '2.5.3')).trim();
if (!/^\d+\.\d+\.\d+$/u.test(expectedVersion)) {
  throw new Error(`--version 必须是 x.y.z 形式，收到：${expectedVersion}`);
}
const executable = path.resolve(
  String(readArg('exe', 'SUPER_CAPTURE_EXE', path.join(root, 'out/Super-win32-x64/Super.exe'))),
);
const output = path.resolve(
  String(readArg('out', 'SUPER_CAPTURE_OUT', path.join(root, 'docs/assets/ui/live-' + expectedVersion))),
);
const work = path.resolve(
  String(
    readArg(
      'work',
      'SUPER_CAPTURE_WORK',
      path.join('C:\\Users\\Public', `SuperCapture${expectedVersion.replace(/\./gu, '')}`),
    ),
  ),
);
const logsDir = path.resolve(
  String(readArg('logs', 'SUPER_CAPTURE_LOGS', path.join(root, 'docs/qa/capture-' + expectedVersion))),
);
const onlyRaw = readArg('only', 'SUPER_CAPTURE_ONLY', '');
const only = String(onlyRaw)
  .split(',')
  .map((item) => item.trim())
  .filter((item) => item !== '' && item !== 'true');
const reuse = flag('reuse');
const keepWork = reuse || flag('keep-work');

// ---------------------------------------------------------------------------
// 安全边界：只允许在 C:\Users\Public\SuperCapture<n> 下建库，只写仓库内 docs 目录
// ---------------------------------------------------------------------------

function assertLayout() {
  if (!fs.existsSync(executable)) throw new Error(`找不到打包版可执行文件：${executable}`);
  const publicRoot = path.resolve('C:\\Users\\Public') + path.sep;
  if (!(work + path.sep).toLowerCase().startsWith(publicRoot.toLowerCase())) {
    throw new Error(`隔离工作目录必须位于 C:\\Users\\Public 下：${work}`);
  }
  if (path.resolve(work) === path.resolve(publicRoot)) {
    throw new Error('拒绝把 C:\\Users\\Public 本身当作工作目录。');
  }
  const docsRoot = path.join(root, 'docs') + path.sep;
  if (!(output + path.sep).startsWith(docsRoot)) {
    throw new Error(`输出目录必须位于仓库 docs/ 下：${output}`);
  }
  if (!(logsDir + path.sep).startsWith(docsRoot)) {
    throw new Error(`日志目录必须位于仓库 docs/ 下：${logsDir}`);
  }
}

function prepareDirectories() {
  fs.mkdirSync(output, { recursive: true });
  fs.mkdirSync(logsDir, { recursive: true });
  if (reuse) {
    if (!fs.existsSync(work)) throw new Error(`--reuse 需要已存在的隔离工作目录：${work}`);
    return;
  }
  if (fs.existsSync(work)) {
    const base = path.basename(work);
    if (!/^SuperCapture\d+$/u.test(base)) {
      throw new Error(`拒绝清理非本脚本命名的工作目录：${work}`);
    }
    fs.rmSync(work, { recursive: true, force: true });
  }
  fs.mkdirSync(work, { recursive: true });
}

assertLayout();
prepareDirectories();

const profile = path.join(work, 'profile');
const fixtures = path.join(work, 'fixtures');
const libraryParent = path.join(work, 'library');
const libraryPath = path.join(libraryParent, '演示资源库');
const libraryDisplayName = '演示资源库';
fs.mkdirSync(fixtures, { recursive: true });
fs.mkdirSync(libraryParent, { recursive: true });

// ---------------------------------------------------------------------------
// 日志
// ---------------------------------------------------------------------------

const stamp = new Date().toISOString().replace(/[:.]/gu, '-');
const logFile = path.join(logsDir, `run-${stamp}.log`);
fs.writeFileSync(logFile, '');
function log(message) {
  const line = `[${new Date().toISOString()}] ${message}`;
  console.log(line);
  fs.appendFileSync(logFile, line + '\n');
}

// ---------------------------------------------------------------------------
// 截图清单（本轮 12 张验证图 + 48 张 deferred）
// ---------------------------------------------------------------------------

const DEFERRED = [
  'ribbon-library',
  'ribbon-window',
  'hover-tip',
  'index-one',
  'brand-empty',
  'quickstart',
  'webdav-guide',
  'settings-general',
  'settings-assets',
  'settings-browse',
  'settings-ai',
  'settings-mcp',
  'settings-sync',
  'settings-plugins',
  'appearance-details',
  'workspace-grid',
  'inspector',
  'asset-actions',
  'folder-actions',
  'folder-icon',
  'tag-manager',
  'collection',
  'collection-actions',
  'smart-collection',
  'import-menu',
  'import-conflicts',
  'linked-folder',
  'search',
  'filter-color',
  'filter-tags',
  'filter-more',
  'filter-summary',
  'trash',
  'tools',
  'viewer-video',
  'viewer-audio',
  'viewer-model',
  'viewer-pdf',
  'floating-image',
  'floating-pdf',
  'background-jobs',
  'diagnostics',
  'about-update',
  'automation-script',
  'ai-search',
  'library-general',
  'library-ignore',
  'library-sync',
];

const LIBRARY_SHOTS = [
  'ribbon-home',
  'ribbon-collapsed',
  'brand-menu',
  'capsule-menu',
  'workspace',
  'viewer-image',
  'settings-appearance',
  'settings-appearance-presets',
  'index-tree',
  'index-menu',
  'theme-light',
];

function wanted(name) {
  return only.length === 0 || only.includes(name);
}
const needsLibrary = LIBRARY_SHOTS.some(wanted);

// ---------------------------------------------------------------------------
// fixture 素材（全部由本脚本生成，不含个人数据）
// ---------------------------------------------------------------------------

async function buildFixtures() {
  const pictures = [
    ['海报设计', 720, 1040, '#c9603f', 'FORM / 01'],
    ['蓝色建筑', 1080, 720, '#2d6f95', 'SPACE / 02'],
    ['植物参考', 900, 900, '#4f7f63', 'NATURE / 03'],
    ['紫色材质', 900, 900, '#6f5f9b', 'MATERIAL / 04'],
    ['橙色场景', 1080, 608, '#c58a33', 'LIGHT / 05'],
    ['编辑参考', 1080, 720, '#6b7280', 'STUDY / 06'],
  ];
  const files = [];
  for (const [name, width, height, color, label] of pictures) {
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}"><rect width="${width}" height="${height}" fill="${color}"/><circle cx="${width * 0.62}" cy="${height * 0.42}" r="${width * 0.28}" fill="#efe0c6"/><rect x="${width * 0.16}" y="${height * 0.26}" width="${width * 0.28}" height="${height * 0.46}" fill="#243a41"/><path d="M0 ${height * 0.86} L${width} ${height * 0.54} L${width} ${height} L0 ${height}" fill="#e2a882"/><text x="${width * 0.08}" y="${height * 0.12}" font-family="Arial" font-size="${width * 0.055}" fill="#ffffff">${label}</text><text x="${width * 0.08}" y="${height * 0.94}" font-family="Arial" font-size="${width * 0.024}" fill="#243a41">SUPER LIB DOCUMENTATION FIXTURE</text></svg>`;
    const file = path.join(fixtures, `${name}.png`);
    await sharp(Buffer.from(svg)).png().toFile(file);
    files.push(file);
  }
  fs.writeFileSync(
    path.join(fixtures, '说明.txt'),
    'Super Lib documentation fixture. Owned by the capture script; no personal data.\n',
  );
  return files;
}

// ---------------------------------------------------------------------------
// 采集状态
// ---------------------------------------------------------------------------

const screenshots = [];
const failures = [];
const capturedAt = new Date().toISOString();
const executableSha256 = createHash('sha256').update(fs.readFileSync(executable)).digest('hex');
let viewport = { width: 0, height: 0, dpr: 0 };
let expectedPixels = { width: 3840, height: 2160 };
let app;
let page;
let identity;

function relative(file) {
  return path.relative(root, file).split(path.sep).join('/');
}

function privacyProblems(bodyText) {
  const rules = [
    ['Administrator', /administrator/iu],
    ['AppData', /appdata/iu],
    ['真实用户桌面路径', /users\\administrator|users\/administrator/iu],
  ];
  return rules.filter(([, pattern]) => pattern.test(bodyText)).map(([label]) => label);
}

async function inspectOverlays() {
  return page.evaluate(() => {
    const visible = (element) =>
      Boolean(element && element.getClientRects().length > 0);
    return {
      toast: visible(document.querySelector('.workspace-notice')),
      quickStart: visible(document.querySelector('#quick-start-guide')),
      hoverTip: visible(document.querySelector('.hover-tip-corner')),
      layoutOverlay:
        document
          .querySelector('[data-testid="layout-transition-overlay"]')
          ?.classList.contains('is-active') ?? false,
      dialogBackdrops: Array.from(document.querySelectorAll('.dialog-backdrop')).filter(visible)
        .length,
      contextBackdrops: Array.from(document.querySelectorAll('.context-menu-backdrop')).filter(
        visible,
      ).length,
      shell: visible(document.querySelector('.app-shell')),
      ribbon: visible(document.querySelector('.ribbon-shell')),
      nav: visible(document.querySelector('.navigation-pane')),
      inspector: visible(document.querySelector('.inspector-pane')),
      cards: document.querySelectorAll('.asset-card').length,
      bodyText: document.body.innerText,
    };
  });
}

/** 把指针移到不会触发 hover 提示的空闲点，并确认没有残留提示。 */
async function parkPointer() {
  const candidates = [
    [1500, 1000],
    [900, 1035],
    [1750, 1035],
    [640, 1040],
  ];
  for (const [x, y] of candidates) {
    await page.mouse.move(x, y);
    await page.waitForTimeout(180);
    const tip = await page.evaluate(
      () => (document.querySelector('.hover-tip-corner')?.getClientRects().length ?? 0) > 0,
    );
    if (!tip) return;
  }
  throw new Error('指针移动后仍有 hover 提示残留');
}

async function waitForNoToast(timeoutMs = 20_000) {
  const deadline = Date.now() + timeoutMs;
  while (Date.now() < deadline) {
    const toast = await page.evaluate(
      () => (document.querySelector('.workspace-notice')?.getClientRects().length ?? 0) > 0,
    );
    if (!toast) return;
    await page.waitForTimeout(250);
  }
  throw new Error('等待 toast 消失超时');
}

async function waitForLayoutIdle(timeoutMs = 8_000) {
  const deadline = Date.now() + timeoutMs;
  while (Date.now() < deadline) {
    const active = await page.evaluate(
      () =>
        document
          .querySelector('[data-testid="layout-transition-overlay"]')
          ?.classList.contains('is-active') ?? false,
    );
    if (!active) return;
    await page.waitForTimeout(120);
  }
  throw new Error('布局切换遮罩未在预期时间内消失');
}

/**
 * 截图前自检 + 落地 + 像素/哈希登记。
 * expect: { allowDialog?: true, allowMenu?: true, requireNav?, requireInspector?,
 *           minCards?, check?: async () => void }
 */
async function capture(name, meta, expectSpec) {
  if (!wanted(name)) return;
  await waitForNoToast();
  await waitForLayoutIdle();
  if (!expectSpec.allowDialog && !expectSpec.allowMenu) await parkPointer();
  await page.waitForTimeout(meta.settleMs ?? 350);

  const overlays = await inspectOverlays();
  const problems = [];
  if (overlays.toast) problems.push('存在未消失的 toast');
  if (!expectSpec.allowQuickStart && overlays.quickStart) problems.push('快速开始引导仍显示');
  if (overlays.hoverTip) problems.push('存在 hover 提示遮挡');
  if (overlays.layoutOverlay) problems.push('布局切换遮罩仍激活');
  if (expectSpec.allowDialog) {
    if (overlays.dialogBackdrops === 0) problems.push('预期弹窗但未检测到弹窗遮罩');
  } else if (overlays.dialogBackdrops > 0) {
    problems.push(`存在意外弹窗遮罩 x${overlays.dialogBackdrops}`);
  }
  if (expectSpec.allowMenu) {
    if (overlays.contextBackdrops === 0) problems.push('预期右键菜单但未检测到菜单遮罩');
  } else if (overlays.contextBackdrops > 0) {
    problems.push(`存在意外右键菜单 x${overlays.contextBackdrops}`);
  }
  if (!overlays.shell) problems.push('应用外壳缺失');
  if (expectSpec.requireRibbon !== false && !overlays.ribbon) problems.push('Ribbon 缺失');
  if (expectSpec.requireNav && !overlays.nav) problems.push('侧栏未显示');
  if (expectSpec.requireInspector && !overlays.inspector) problems.push('检查器未显示');
  if (expectSpec.minCards !== undefined && overlays.cards < expectSpec.minCards) {
    problems.push(`资产卡片不足：${overlays.cards} < ${expectSpec.minCards}`);
  }
  const privateHits = privacyProblems(overlays.bodyText);
  if (privateHits.length > 0) problems.push(`界面出现个人标识：${privateHits.join('、')}`);

  if (problems.length === 0 && expectSpec.check) await expectSpec.check();
  if (problems.length > 0) throw new Error(`截图前自检失败 ${name}：${problems.join('；')}`);

  if (expectSpec.parkMouse === false) {
    // 保留当前指针位置（菜单/弹出层需要保持打开时）。
  }
  const file = path.join(output, `${expectedVersion}-${name}.png`);
  await page.screenshot({ path: file, animations: 'disabled' });
  const metadata = await sharp(file).metadata();
  if (metadata.width !== expectedPixels.width || metadata.height !== expectedPixels.height) {
    throw new Error(
      `像素与实测视口不一致：${metadata.width}x${metadata.height}，期望 ${expectedPixels.width}x${expectedPixels.height}`,
    );
  }
  const entry = {
    file: path.basename(file),
    title: meta.title,
    surface: meta.surface,
    state: meta.state,
    width: metadata.width,
    height: metadata.height,
    sha256: createHash('sha256').update(fs.readFileSync(file)).digest('hex'),
    captureMode: 'packaged-electron / 2x DPR',
    viewportCss: `${viewport.width}x${viewport.height}`,
    devicePixelRatio: viewport.dpr,
    capturedAt: new Date().toISOString(),
    standardSize: metadata.width === 3840 && metadata.height === 2160,
  };
  screenshots.push(entry);
  log(
    `CAPTURED ${entry.file} ${entry.width}x${entry.height} (${meta.title}) sha256=${entry.sha256.slice(0, 12)}…`,
  );
}

async function runStep(name, fn) {
  try {
    await fn();
  } catch (error) {
    failures.push({ step: name, error: String(error?.stack ?? error) });
    log(`FAILED ${name}: ${error}`);
    try {
      fs.writeFileSync(
        path.join(work, `${name}-dom.txt`),
        await page.locator('body').innerText(),
      );
      await page.screenshot({ path: path.join(work, `${name}-error.png`) });
    } catch {
      /* 诊断用的落盘失败不影响主流程 */
    }
    try {
      await page.keyboard.press('Escape');
    } catch {
      /* ignore */
    }
  }
}

// ---------------------------------------------------------------------------
// 建库 / 导入 / 播种
// ---------------------------------------------------------------------------

async function dismissQuickStart() {
  await page.waitForFunction(() => {
    const raw = localStorage.getItem('superApi.quick-start.v1');
    if (raw && JSON.parse(raw).status === 'done') return true;
    return Boolean(document.querySelector('#quick-start-guide')?.getClientRects().length);
  });
  const guide = page.locator('#quick-start-guide');
  if (await guide.isVisible()) {
    await page.getByRole('button', { name: '跳过引导', exact: true }).click();
    await guide.waitFor({ state: 'hidden' });
  }
}

/** 显式写主题偏好并重载，确保整套图默认暗色、且亮色图可复现。 */
async function forceTheme(theme) {
  await page.evaluate((value) => {
    localStorage.setItem(
      'superApi.theme-prefs.v1',
      JSON.stringify({ version: 1, theme: value }),
    );
  }, theme);
  await page.reload();
  await page.waitForLoadState('domcontentloaded');
  await expect(page.locator('html')).toHaveAttribute('data-theme', theme, { timeout: 20_000 });
}

async function openLibraryIndexFromBrand() {
  await page.getByRole('button', { name: '打开资源库索引', exact: true }).click();
  await expect(page.getByTestId('library-index-page')).toBeVisible({ timeout: 15_000 });
}

async function createLibraryFromIndex() {
  const index = page.getByTestId('library-index-page');
  await index.getByRole('button', { name: '创建资源库', exact: true }).click();
  await page.getByRole('textbox', { name: '名称', exact: true }).fill(libraryDisplayName);
  await page.getByRole('button', { name: '创建', exact: true }).click();
  await expect(page.locator('.ribbon-shell')).toBeVisible({ timeout: 45_000 });
  await expect(page.locator('.navigation-pane')).toBeVisible({ timeout: 30_000 });
}

/** 通过 preload 公开 API 播种：托管文件夹、标签、元数据、合集、智能合集。 */
async function seedLibrary(assetNames) {
  const seeded = await page.evaluate(async (names) => {
    const api = globalThis.super.library;
    const must = (result, label) => {
      if (!result || result.ok !== true) {
        throw new Error(label + ':' + JSON.stringify(result?.error ?? result));
      }
      return result.value;
    };
    const libraryId = must(await api.listOpen(), 'listOpen')[0].libraryId;
    const assets = must(await api.listAssets({ libraryId, recursive: true }), 'listAssets');
    const byName = (target) => {
      const hit = assets.find((asset) => asset.displayName === target);
      if (!hit) throw new Error('missing fixture asset: ' + target);
      return hit;
    };
    const sceneFolder = must(
      await api.createFolder({ libraryId, name: '场景参考' }),
      'createFolder 场景参考',
    );
    const posterFolder = must(
      await api.createFolder({ libraryId, name: '角色设定' }),
      'createFolder 角色设定',
    );
    const conceptTag = must(await api.createTag({ libraryId, name: '概念设计' }), 'createTag 概念设计');
    const moodTag = must(await api.createTag({ libraryId, name: '氛围参考' }), 'createTag 氛围参考');
    const poster = byName(names.poster);
    const metadata = must(
      await api.getAssetMetadata({ libraryId, assetId: poster.assetId }),
      'getAssetMetadata',
    );
    must(
      await api.setAssetMetadata({
        libraryId,
        assetId: poster.assetId,
        expectedVersion: metadata.entityVersion,
        description: '文档演示用自有插画，不包含个人数据。',
        rating: 5,
        favorite: true,
        author: 'Super Lib 演示',
        sourcePageUrl: 'https://example.com/reference',
      }),
      'setAssetMetadata',
    );
    must(
      await api.assignTags({
        libraryId,
        assetIds: [poster.assetId],
        tagIds: [conceptTag.tagId, moodTag.tagId],
      }),
      'assignTags',
    );
    const collection = must(
      await api.createCollection({ libraryId, name: '项目灵感' }),
      'createCollection',
    );
    must(
      await api.addCollectionAssets({
        libraryId,
        collectionId: collection.collectionId,
        assetIds: [byName(names.poster).assetId, byName(names.architecture).assetId, byName(names.plants).assetId],
      }),
      'addCollectionAssets',
    );
    must(
      await api.createSmartCollection({
        libraryId,
        name: '最近添加',
        queryDefinitionJson: JSON.stringify({ matchAll: true }),
      }),
      'createSmartCollection',
    );
    must(
      await api.moveAssets({
        libraryId,
        assetIds: [byName(names.architecture).assetId, byName(names.plants).assetId],
        targetFolderId: sceneFolder.folderId,
      }),
      'moveAssets',
    );
    return {
      libraryId,
      folders: [sceneFolder.folderId, posterFolder.folderId],
      tags: [conceptTag.tagId, moodTag.tagId],
      collectionId: collection.collectionId,
      assets: assets.length,
    };
  }, {
    poster: assetNames.poster,
    architecture: assetNames.architecture,
    plants: assetNames.plants,
  });
  fs.writeFileSync(path.join(work, 'seed.json'), JSON.stringify(seeded, null, 2));
  log(`SEEDED ${JSON.stringify(seeded)}`);
}

async function reloadRenderer() {
  await page.reload();
  await page.waitForLoadState('domcontentloaded');
  await expect(page.locator('.ribbon-shell')).toBeVisible({ timeout: 45_000 });
  await expect(page.locator('.navigation-pane')).toBeVisible({ timeout: 30_000 });
}

async function showAllAssets() {
  await page.getByRole('button', { name: /^所有资产/ }).first().click();
  await page.waitForTimeout(600);
}

async function openAppSettings(categoryName) {
  await page.getByRole('button', { name: /应用菜单/ }).click();
  const menu = page.getByRole('menu', { name: /应用菜单/ });
  await expect(menu).toBeVisible({ timeout: 10_000 });
  await menu.getByRole('menuitem', { name: categoryName, exact: true }).click();
  const dialog = page.getByRole('dialog', { name: '通用设置' });
  await expect(dialog).toBeVisible({ timeout: 15_000 });
  return dialog;
}

async function openLibraryIndexFromRibbon() {
  const ribbon = page.locator('.ribbon-shell');
  await ribbon.getByRole('tab', { name: '资源库', exact: true }).click();
  await ribbon.getByRole('button', { name: '资源库索引', exact: true }).click();
  const index = page.getByTestId('library-index-page');
  await expect(index).toBeVisible({ timeout: 15_000 });
  return index;
}

// ---------------------------------------------------------------------------
// 主流程
// ---------------------------------------------------------------------------

async function main() {
  log(`RUN version=${expectedVersion} exe=${executable} out=${relative(output)} work=${work}`);
  const fixtureFiles = needsLibrary ? await buildFixtures() : [];
  const fixtureNames = {
    poster: '海报设计.png',
    architecture: '蓝色建筑.png',
    plants: '植物参考.png',
    material: '紫色材质.png',
    scene: '橙色场景.png',
    study: '编辑参考.png',
  };

  const env = Object.fromEntries(
    Object.entries(process.env).filter(
      ([key, value]) => key !== 'ELECTRON_RUN_AS_NODE' && typeof value === 'string',
    ),
  );
  const launchEnv = {
    ...env,
    SUPER_E2E: '1',
    SUPER_E2E_USER_DATA_PATH: profile,
    SUPER_ALLOW_MULTI_INSTANCE: '1',
    SUPER_E2E_LOCALE: 'zh-CN',
    SUPER_E2E_THEME: 'dark',
    SUPER_E2E_CREATE_PARENT_PATH: libraryParent,
    SUPER_E2E_OPEN_LIBRARY_PATH: libraryPath,
    SUPER_PREVIEW_CACHE_FORCE: '1',
    ...(fixtureFiles.length > 0
      ? { SUPER_E2E_IMPORT_FILES: fixtureFiles.join(path.delimiter) }
      : {}),
  };
  app = await electron.launch({
    executablePath: executable,
    args: ['--force-device-scale-factor=2'],
    cwd: path.dirname(executable),
    env: launchEnv,
  });

  identity = await app.evaluate(({ app: electronApp }) => ({
    version: electronApp.getVersion(),
    packaged: electronApp.isPackaged,
    userData: electronApp.getPath('userData'),
  }));
  log(
    `IDENTITY version=${identity.version} packaged=${identity.packaged} userData=${identity.userData}`,
  );
  if (identity.version !== expectedVersion) {
    throw new Error(`版本断言失败：实际 ${identity.version}，期望 ${expectedVersion}；拒绝拍摄。`);
  }
  if (identity.packaged !== true) {
    throw new Error('运行体不是打包版（app.isPackaged !== true）；拒绝拍摄。');
  }
  if (path.resolve(identity.userData) !== path.resolve(profile)) {
    throw new Error(
      `隔离断言失败：userData=${identity.userData}，期望 ${profile}；拒绝拍摄。`,
    );
  }

  page = await app.firstWindow();
  page.setDefaultTimeout(10_000);
  await page.waitForLoadState('domcontentloaded');

  // 打包版故意不信任开发期的 SUPER_E2E_* 路径钩子（src/main/index.ts:2400
  // isE2e: () => !app.isPackaged && SUPER_E2E === '1'）。仓库自己的
  // tests/e2e/quick-start.test.ts:40 也是用同样的方式在主进程内只替换
  // 「文件/目录选择结果」，不伪造任何界面状态。这里同样只提供路径：
  //   - 需要目录时 → 隔离工作根目录（创建资源库的父目录）
  //   - 需要文件时 → 本脚本生成的 fixture 列表
  await app.evaluate(
    ({ dialog }, options) => {
      globalThis.__capturePathPick = options;
      dialog.showOpenDialog = async (...args) => {
        const dialogOptions = args.at(-1) ?? {};
        const properties = Array.isArray(dialogOptions.properties) ? dialogOptions.properties : [];
        const wantsDirectory =
          properties.includes('openDirectory') && !properties.includes('openFile');
        return {
          canceled: false,
          filePaths: wantsDirectory ? [options.directory] : options.files,
        };
      };
    },
    { directory: libraryParent, files: fixtureFiles },
  );
  log('DIALOG_STUB installed (packaged build ignores dev path env overrides)');

  // Windows 在高 DPI 下可能把内容区舍入成 1919px；按实测差额补偿，直到恰好 1920x1080。
  let metrics = { width: 0, height: 0, dpr: 0 };
  for (let attempt = 0; attempt < 4; attempt += 1) {
    await app.evaluate(({ BrowserWindow }, size) => {
      const window = BrowserWindow.getAllWindows()[0];
      if (!window) throw new Error('no window');
      if (window.isMaximized()) window.unmaximize();
      window.setSize(size.width, size.height);
    }, { width: 1920 + (attempt === 0 ? 0 : 1920 - metrics.width), height: 1080 + (attempt === 0 ? 0 : 1080 - metrics.height) });
    await page.waitForTimeout(700);
    metrics = await page.evaluate(() => ({
      width: window.innerWidth,
      height: window.innerHeight,
      dpr: window.devicePixelRatio,
    }));
    if (metrics.width === 1920 && metrics.height === 1080) break;
  }
  viewport = metrics;
  log(`VIEWPORT css=${metrics.width}x${metrics.height} dpr=${metrics.dpr}`);
  if (metrics.dpr !== 2) {
    throw new Error(`2x DPR 断言失败：devicePixelRatio=${metrics.dpr}；拒绝拍摄。`);
  }
  expectedPixels = {
    width: Math.round(metrics.width * metrics.dpr),
    height: Math.round(metrics.height * metrics.dpr),
  };
  if (expectedPixels.width !== 3840 || expectedPixels.height !== 2160) {
    log(
      `WARN 视口不是 1920x1080（实测 ${metrics.width}x${metrics.height}），落图实际像素 ${expectedPixels.width}x${expectedPixels.height}；以实测为准写入 manifest/README。`,
    );
  }

  await dismissQuickStart();
  await forceTheme('dark');
  await expect(page.getByTestId('brand-empty-page')).toBeVisible({ timeout: 20_000 });
  await runStep('index-empty', async () => {
    await openLibraryIndexFromBrand();
    const index = page.getByTestId('library-index-page');
    const ratio = await index.evaluate((element) => {
      const box = element.getBoundingClientRect();
      return box.width / box.height;
    });
    if (Math.abs(ratio - 1) > 0.05) throw new Error(`资源库索引浮窗不是 1:1：比例 ${ratio}`);
    await expect(index.locator('.library-index-footer')).toContainText(expectedVersion);
    await capture(
      'index-empty',
      {
        title: '资源库索引（空状态）',
        surface: 'library-index-overlay',
        state: '无资源库记录；WebDAV 未配置；底栏显示真实版本号',
      },
      {
        requireNav: false,
        requireInspector: false,
        check: async () => {
          await expect(index.getByText('我的资源库', { exact: true })).toBeVisible();
          await expect(index.locator('.library-index-empty')).toBeVisible();
        },
      },
    );
  });

  if (!needsLibrary) {
    log('只请求了不需要资源库的图，跳过建库/导入/播种。');
    return;
  }

  if (!reuse) {
    await runStep('create-library', async () => {
      await createLibraryFromIndex();
      log('LIBRARY created');
    });
    await runStep('import-fixtures', async () => {
      const ribbon = page.locator('.ribbon-shell');
      await ribbon.getByRole('tab', { name: '常用', exact: true }).click();
      await ribbon.getByRole('button', { name: '导入文件', exact: true }).click();
      await expect(page.locator('.asset-card')).toHaveCount(fixtureFiles.length, {
        timeout: 120_000,
      });
      log(`IMPORTED ${fixtureFiles.length} fixtures`);
    });
    await runStep('seed-organization', async () => {
      await seedLibrary(fixtureNames);
      await reloadRenderer();
      await expect(page.locator('.asset-card')).toHaveCount(fixtureFiles.length, {
        timeout: 60_000,
      });
    });
  } else {
    log('REUSE 跳过建库/导入/播种，直接使用已存在的隔离库。');
    await expect(page.locator('.asset-card')).toHaveCount(fixtureFiles.length > 0 ? fixtureFiles.length : 6, {
      timeout: 60_000,
    }).catch(async () => {
      await reloadRenderer();
      await expect(page.locator('.asset-card').first()).toBeVisible({ timeout: 60_000 });
    });
  }

  await runStep('ribbon-home', async () => {
    const ribbon = page.locator('.ribbon-shell');
    await ribbon.getByRole('tab', { name: '常用', exact: true }).click();
    await showAllAssets();
    await capture(
      'ribbon-home',
      {
        title: '上侧边栏 · 常用页签',
        surface: 'ribbon/home',
        state: '资源库已打开；视图导航、导入素材、编辑与选择、智能命令组完整',
      },
      {
        requireNav: true,
        requireInspector: true,
        minCards: 4,
        check: async () => {
          await expect(ribbon.getByRole('button', { name: '导入文件', exact: true })).toBeVisible();
          await expect(ribbon.getByRole('tab', { name: '常用', exact: true })).toHaveAttribute(
            'aria-selected',
            'true',
          );
          const box = await ribbon.boundingBox();
          if (!box || box.height < 100) throw new Error(`Ribbon 展开高度异常：${box?.height}`);
        },
      },
    );
  });

  await runStep('ribbon-collapsed', async () => {
    const ribbon = page.locator('.ribbon-shell');
    await ribbon.getByRole('button', { name: '折叠功能区', exact: true }).click();
    try {
      await expect(ribbon).toHaveAttribute('data-ribbon-collapsed', 'true');
      await expect
        .poll(
          () =>
            page.locator('.app-shell').evaluate((element) =>
              Number.parseFloat(getComputedStyle(element).gridTemplateRows),
            ),
          { timeout: 5_000 },
        )
        .toBeLessThan(60);
      await capture(
        'ribbon-collapsed',
        {
          title: '上侧边栏 · 折叠态',
          surface: 'ribbon/collapsed',
          state: '命令带收起，仅保留页签层；应用外壳行高过渡到 48px',
        },
        {
          requireNav: true,
          requireInspector: true,
          minCards: 4,
          check: async () => {
            const box = await ribbon.boundingBox();
            if (!box || box.height >= 100) throw new Error(`折叠后 Ribbon 仍过高：${box?.height}`);
          },
        },
      );
    } finally {
      await ribbon
        .getByRole('button', { name: '展开功能区', exact: true })
        .click()
        .catch(() => undefined);
      await expect(ribbon).toHaveAttribute('data-ribbon-collapsed', 'false').catch(() => undefined);
    }
  });

  await runStep('brand-menu', async () => {
    await page.getByRole('button', { name: /应用菜单/ }).click();
    const menu = page.getByRole('menu', { name: /应用菜单/ });
    await expect(menu).toBeVisible({ timeout: 10_000 });
    await capture(
      'brand-menu',
      {
        title: '品牌菜单（应用菜单）',
        surface: 'ribbon/brand-popover',
        state: '设置按左导航拆分为分类项 + 拓展管理/后台任务 + 关于/诊断/检查更新',
      },
      {
        allowMenu: false,
        requireNav: true,
        requireInspector: true,
        minCards: 4,
        parkMouse: false,
        check: async () => {
          for (const label of ['常规', '资产', '外观', '浏览', 'AI', 'MCP', '同步']) {
            await expect(menu.getByRole('menuitem', { name: label, exact: true })).toBeVisible();
          }
          await expect(menu.getByRole('menuitem', { name: '关于 Super Lib' })).toBeVisible();
        },
      },
    );
    await page.keyboard.press('Escape');
    await expect(menu).toHaveCount(0);
  });

  await runStep('capsule-menu', async () => {
    await page.locator('.ribbon-library-square').click();
    const popover = page.locator('.ribbon-library-popover');
    await expect(popover).toBeVisible({ timeout: 10_000 });
    await capture(
      'capsule-menu',
      {
        title: '右上资源库胶囊菜单',
        surface: 'ribbon/library-popover',
        state: '1:1 胶囊展开；含其他资源库、资源库索引与同步状态徽标',
      },
      {
        requireNav: true,
        requireInspector: true,
        minCards: 4,
        check: async () => {
          await expect(popover.locator('.ribbon-popover-badge').first()).toBeVisible();
          const box = await popover.boundingBox();
          if (!box) throw new Error('胶囊菜单未渲染');
          if (box.x + box.width > viewport.width + 1) throw new Error('胶囊菜单超出窗口右边界');
        },
      },
    );
    await page.keyboard.press('Escape');
    await expect(popover).toHaveCount(0);
  });

  await runStep('workspace', async () => {
    await showAllAssets();
    await capture(
      'workspace',
      {
        title: '素材工作区',
        surface: 'workspace/all-assets',
        state: '所有资产视图；左侧目录树与合集完整、右侧检查器空态、筛选栏可见',
      },
      {
        requireNav: true,
        requireInspector: true,
        minCards: 6,
        check: async () => {
          const nav = await page.locator('.navigation-pane').boundingBox();
          const inspector = await page.locator('.inspector-pane').boundingBox();
          if (!nav || nav.width < 180) throw new Error(`侧栏宽度异常：${nav?.width}`);
          if (!inspector || inspector.width < 240) throw new Error(`检查器宽度异常：${inspector?.width}`);
          await expect(page.locator('.dimension-filter-bar')).toBeVisible();
          await expect(page.getByRole('button', { name: '场景参考', exact: true })).toBeVisible();
          await expect(page.getByRole('button', { name: '项目灵感', exact: true })).toBeVisible();
        },
      },
    );
  });

  await runStep('viewer-image', async () => {
    const card = page.locator('.asset-card[title="海报设计.png"]');
    await expect(card).toBeVisible({ timeout: 20_000 });
    await card.dblclick();
    const viewer = page.getByRole('region', { name: '海报设计.png 查看页面' });
    await expect(viewer).toBeVisible({ timeout: 20_000 });
    await page.waitForTimeout(1_500);
    await page.mouse.move(700, 520);
    await capture(
      'viewer-image',
      {
        title: '图片查看器',
        surface: 'viewer/image',
        state: '双击打开图片查看器；单张图片、控件与提示完整',
      },
      {
        requireNav: true,
        requireInspector: false,
        check: async () => {
          await expect(viewer.locator('.preview-nav.is-next').first()).toBeVisible();
        },
      },
    );
    await page.keyboard.press('Escape');
    await expect(viewer).toHaveCount(0);
  });

  await runStep('settings-appearance', async () => {
    const dialog = await openAppSettings('外观');
    await expect(dialog.getByRole('tab', { name: '外观', exact: true })).toHaveAttribute(
      'aria-selected',
      'true',
    );
    await dialog
      .locator('.app-settings-content')
      .evaluate((element) => {
        element.scrollTop = 0;
      })
      .catch(() => undefined);
    await page.waitForTimeout(300);
    await capture(
      'settings-appearance',
      {
        title: '通用设置 · 外观',
        surface: 'settings/appearance',
        state: '主题、主题预设、对比度与字体区域',
      },
      {
        allowDialog: true,
        requireNav: false,
        requireInspector: false,
        check: async () => {
          const box = await dialog.boundingBox();
          if (!box || box.width < 700 || box.height < 420) {
            throw new Error(`设置弹窗尺寸异常：${box?.width}x${box?.height}`);
          }
        },
      },
    );
  });

  await runStep('settings-appearance-presets', async () => {
    const dialog = page.getByRole('dialog', { name: '通用设置' });
    const trigger = dialog.getByRole('button', { name: '主题预设', exact: true });
    await trigger.scrollIntoViewIfNeeded();
    await trigger.click();
    const listbox = dialog.getByRole('listbox', { name: '主题预设' });
    await expect(listbox).toBeVisible({ timeout: 10_000 });
    const optionCount = await listbox.getByRole('option').count();
    log(`PRESETS optionCount=${optionCount}`);
    if (optionCount < 5) throw new Error(`主题预设数量异常：${optionCount}`);
    await capture(
      'settings-appearance-presets',
      {
        title: '通用设置 · 外观 · 主题预设下拉',
        surface: 'settings/appearance/presets',
        state: `主题预设列表展开（实测 ${optionCount} 项）`,
      },
      {
        allowDialog: true,
        requireNav: false,
        requireInspector: false,
        parkMouse: false,
        check: async () => {
          await expect(listbox.getByRole('option').first()).toBeVisible();
          await expect(listbox.getByRole('option', { selected: true }).first()).toBeVisible();
        },
      },
    );
    await page.keyboard.press('Escape');
    await page.keyboard.press('Escape');
    await expect(dialog).toHaveCount(0);
  });

  await runStep('index-tree', async () => {
    const index = await openLibraryIndexFromRibbon();
    const row = index.locator('.library-index-row-button[data-library-path]').first();
    await expect(row).toBeVisible({ timeout: 15_000 });
    await row.click();
    await expect
      .poll(() => index.locator('.library-index-tree-row').count(), { timeout: 20_000 })
      .toBeGreaterThan(0);
    await capture(
      'index-tree',
      {
        title: '资源库索引 · 展开目录树',
        surface: 'library-index/tree',
        state: '单击资源库行展开真实目录树；当前库箭头与状态标记可见',
      },
      {
        requireNav: false,
        requireInspector: false,
        check: async () => {
          await expect(index.locator('.library-index-current-arrow')).toBeVisible();
          await expect(index.locator('.library-index-tree-row').first()).toBeVisible();
          await expect(index.locator('.library-index-footer')).toContainText(expectedVersion);
        },
      },
    );
  });

  await runStep('index-menu', async () => {
    const index = page.getByTestId('library-index-page');
    const row = index.locator('.library-index-row-button[data-library-path]').first();
    await row.click({ button: 'right' });
    const menu = page.getByRole('menu', { name: '资源库操作菜单' });
    await expect(menu).toBeVisible({ timeout: 10_000 });
    await capture(
      'index-menu',
      {
        title: '资源库索引 · 右键操作菜单',
        surface: 'library-index/context-menu',
        state: '复制仓库 ID、重命名、移动、显示文件夹、移除与从硬盘删除',
      },
      {
        allowMenu: true,
        requireNav: false,
        requireInspector: false,
        parkMouse: false,
        check: async () => {
          for (const label of [
            /复制仓库 ID/u,
            /重命名仓库…/u,
            /移动仓库…/u,
            /在资源管理器中显示仓库文件夹/u,
            /从仓库列表中移除/u,
            /从硬盘删除资源库…/u,
          ]) {
            await expect(menu.getByRole('menuitem', { name: label })).toBeVisible();
          }
        },
      },
    );
    await page.keyboard.press('Escape');
    await expect(menu).toHaveCount(0);
  });

  await runStep('theme-light', async () => {
    const index = page.getByTestId('library-index-page');
    if (await index.isVisible()) {
      const row = index.locator('.library-index-row-button[data-library-path]').first();
      await row.dblclick();
      await expect(page.locator('.navigation-pane')).toBeVisible({ timeout: 30_000 });
    }
    await forceTheme('light');
    await expect(page.locator('.ribbon-shell')).toBeVisible({ timeout: 45_000 });
    await expect(page.locator('.navigation-pane')).toBeVisible({ timeout: 30_000 });
    await showAllAssets();
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'light');
    await capture(
      'theme-light',
      {
        title: '亮色主题工作区',
        surface: 'workspace/light-theme',
        state: '同一资源库切换到亮色主题；Ribbon、侧栏、画布与检查器完整',
      },
      {
        requireNav: true,
        requireInspector: true,
        minCards: 6,
        check: async () => {
          await expect(page.locator('html')).toHaveAttribute('data-theme', 'light');
        },
      },
    );
  });
}

// ---------------------------------------------------------------------------
// 交付物
// ---------------------------------------------------------------------------

function writeManifest() {
  const standardSize = screenshots.every((entry) => entry.standardSize);
  const manifest = {
    version: expectedVersion,
    packaged: identity?.packaged ?? null,
    executable: relative(executable),
    executableSha256,
    capturedAt,
    captureMode: 'packaged-electron / 2x DPR (--force-device-scale-factor=2)',
    viewportCss: `${viewport.width}x${viewport.height}`,
    devicePixelRatio: viewport.dpr,
    expectedPixels: `${expectedPixels.width}x${expectedPixels.height}`,
    standardTargetPixels: '3840x2160',
    standardTargetMet: standardSize,
    sourceTag: `v${expectedVersion}`,
    isolation: {
      workRoot: work,
      userData: profile,
      fixtureLibrary: libraryPath,
      libraryDisplayName,
      note: '全部写入隔离 userData 与自建 fixture 库；未打开用户真实资源库，未读取 %APPDATA%\\Super。',
    },
    fixtureOwnership:
      'Generated illustrations (SVG→PNG via sharp) owned by this script; no third-party or personal media.',
    externalServices:
      'No AI provider, WebDAV server, MCP credential or third-party plugin connected; no network requests.',
    privacy:
      'Fixture library path lives under C:\\Users\\Public; screenshots contain no user name, no real library name and no private assets.',
    recaptureNote:
      expectedVersion === '2.5.3'
        ? '本次采集对应版本 2.5.3（已发布版本证据）；2.5.4 发布后需用同一脚本重拍整套图（--version=2.5.4）。'
        : `本次采集对应版本 ${expectedVersion}；若版本界面变化需按同一脚本重拍。`,
    rerunExample:
      `node scripts/docs/capture-features-253.mjs --version=<x.y.z> --out=docs/assets/ui/live-<x.y.z> --work=C:\\Users\\Public\\SuperCapture<xyz>`,
    deferred: DEFERRED.map((name) => `${expectedVersion}-${name}.png`),
    screenshots,
    failures: failures.map((failure) => ({ step: failure.step, error: failure.error })),
  };
  const file = path.join(output, 'manifest.json');
  fs.writeFileSync(file, JSON.stringify(manifest, null, 2) + '\n');
  log(`MANIFEST ${relative(file)} screenshots=${screenshots.length} failures=${failures.length}`);
  return manifest;
}

function writeShotsDoc(manifest) {
  const lines = [];
  lines.push(`# Super Lib ${expectedVersion} 真实界面截图清单（SHOTS）`);
  lines.push('');
  lines.push(
    `本文件由 \`scripts/docs/capture-features-253.mjs\` 生成。运行体：\`${manifest.executable}\`（ProductVersion ${expectedVersion}，sha256 \`${executableSha256}\`）。`,
  );
  lines.push('');
  lines.push(`- 采集时间：${capturedAt}`);
  lines.push(`- 采集模式：打包版 Electron + 2x DPR（\`--force-device-scale-factor=2\`）`);
  lines.push(`- 窗口内容区：${viewport.width}×${viewport.height} CSS px，devicePixelRatio=${viewport.dpr}`);
  lines.push(`- 落地像素：${expectedPixels.width}×${expectedPixels.height}（标准目标 3840×2160，达标：${manifest.standardTargetMet ? '是' : '否'}）`);
  lines.push(`- 隔离库：\`${libraryPath}\`（路径只出现在 C:\\Users\\Public 下）`);
  lines.push('');
  lines.push(`## 本轮已拍（${screenshots.length} 张）`);
  lines.push('');
  lines.push('| 文件 | 界面 | 界面状态与操作前提 | 实测像素 |');
  lines.push('| --- | --- | --- | --- |');
  for (const entry of screenshots) {
    lines.push(
      `| ${entry.file} | ${entry.surface} | ${entry.title}；${entry.state} | ${entry.width}×${entry.height} |`,
    );
  }
  if (screenshots.length === 0) lines.push('| （本次未拍摄） | - | - | - |');
  lines.push('');
  lines.push(`## deferred：${DEFERRED.length} 张留待后续版本重拍`);
  lines.push('');
  lines.push(
    '以下界面本轮**未拍摄**，按 Lead 的成本约束记为 deferred；2.5.4 打包完成后用同一脚本（改 --version/--out）整套重拍：',
  );
  lines.push('');
  for (const name of DEFERRED) lines.push(`- \`${expectedVersion}-${name}.png\` — deferred: 2.5.4 重拍`);
  lines.push('');
  if (failures.length > 0) {
    lines.push('## 失败项');
    lines.push('');
    for (const failure of failures) {
      lines.push(`- ${failure.step}: ${String(failure.error).split('\n')[0]}`);
    }
    lines.push('');
  }
  const file = path.join(output, 'SHOTS.md');
  fs.writeFileSync(file, lines.join('\n'));
  log(`SHOTS ${relative(file)}`);
}

function writeReadmeIfMissing(manifest) {
  const file = path.join(output, 'README.md');
  if (fs.existsSync(file)) {
    log('README 已存在，保留手写版本。');
    return;
  }
  const lines = [
    `# Super Lib ${expectedVersion} 界面实拍证据`,
    '',
    '本目录由 `scripts/docs/capture-features-253.mjs` 生成，用于文档配图与发布证据。',
    '',
    '## 运行体',
    '',
    `- 可执行文件：\`${manifest.executable}\`（打包版）`,
    `- 版本断言：\`app.getVersion() === "${expectedVersion}"\` 且 \`app.isPackaged === true\`，否则脚本拒绝拍摄并非 0 退出`,
    `- 运行体 sha256：\`${executableSha256}\``,
    '',
    '## 拍摄口径',
    '',
    `- 2x 采集：Chromium \`--force-device-scale-factor=2\`，窗口内容区 1920×1080 CSS px`,
    `- 落地 PNG：${expectedPixels.width}×${expectedPixels.height}（每张由 sharp 实测校验，sha256 记入 manifest.json）`,
    '- 截图前 DOM 自检：无 toast、无意外弹窗/右键菜单、无 hover 提示、无布局切换遮罩；侧栏/检查器/画布完整性断言',
    '- 隔离：独立 userData + 自建 fixture 库，库名固定为「演示资源库」，路径固定在 `C:\\Users\\Public\\SuperCapture<版本数字>` 下',
    '- 隐私：图中不出现用户名、真实库名、私人素材；界面自检会扫描 DOM 文本中的 `Administrator` / `AppData` 等标识',
    '',
    '## 重拍（2.5.4 及以后）',
    '',
    '```powershell',
    `node scripts/docs/capture-features-253.mjs --version=<x.y.z> --out=docs/assets/ui/live-<x.y.z>`,
    '```',
    '',
    '可选参数：`--exe`、`--work`、`--logs`、`--only=index-empty,workspace`、`--reuse`、`--keep-work`。',
    '',
  ];
  fs.writeFileSync(file, lines.join('\n'));
  log(`README ${relative(file)}`);
}

// ---------------------------------------------------------------------------
// 收尾
// ---------------------------------------------------------------------------

function reportProcesses() {
  try {
    const script = `$p = Get-Process Super -ErrorAction SilentlyContinue | Where-Object { $_.Path -eq '${executable.replace(/'/gu, "''")}' }; if ($null -eq $p) { '0' } else { @($p).Count }`;
    const outputText = execFileSync('powershell.exe', ['-NoProfile', '-NonInteractive', '-Command', script], {
      encoding: 'utf8',
    });
    log(`OWNED_PROCESSES_LEFT ${outputText.trim()}`);
  } catch (error) {
    log(`OWNED_PROCESSES_LEFT unknown (${error})`);
  }
}

async function cleanup() {
  if (app) {
    await app.evaluate(({ app: electronApp }) => electronApp.exit(0)).catch(() => undefined);
    await app.close().catch(() => undefined);
  }
  reportProcesses();
  if (keepWork) {
    log(`KEEP work=${work}`);
    return;
  }
  const base = path.basename(work);
  if (!/^SuperCapture\d+$/u.test(base)) {
    log(`SKIP cleanup（非本脚本命名）：${work}`);
    return;
  }
  fs.rmSync(work, { recursive: true, force: true });
  log(`CLEANED work=${work}`);
}

try {
  await main();
  const manifest = writeManifest();
  writeShotsDoc(manifest);
  writeReadmeIfMissing(manifest);
  if (failures.length > 0) {
    log(`DONE with ${failures.length} failure(s) / ${screenshots.length} screenshot(s).`);
    process.exitCode = 1;
  } else {
    log(`DONE ${screenshots.length} screenshot(s), 0 failure.`);
  }
} catch (error) {
  failures.push({ step: 'fatal', error: String(error?.stack ?? error) });
  log(`FATAL ${error?.stack ?? error}`);
  try {
    const manifest = writeManifest();
    writeShotsDoc(manifest);
    writeReadmeIfMissing(manifest);
  } catch (writeError) {
    log(`FATAL writing manifest: ${writeError}`);
  }
  process.exitCode = 1;
} finally {
  await cleanup();
}