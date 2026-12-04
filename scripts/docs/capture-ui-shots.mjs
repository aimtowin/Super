#!/usr/bin/env node
/**
 * Super Lib 打包版界面全量实拍（版本无关 / 2x DPR / 隔离 fixture 库）。
 *
 * 用途：为文档与宣传采集真实打包版界面截图。全程只在自己的隔离 userData 与
 * 自建 fixture 资源库内操作，绝不打开、读取或写入用户的真实资源库。
 *
 * 设计要点
 * - 运行体、期望版本、输出目录、工作根目录、日志目录全部参数化；下一版本打包后
 *   一条命令即可整套重拍，不需要改代码。
 * - 启动断言 app.getVersion() === 期望版本、app.isPackaged === true、
 *   userData 落在隔离工作根目录内，任何一项不满足即拒绝拍摄并非 0 退出。
 * - 采集口径：--force-device-scale-factor=2 + 窗口内容区 2560x1440 CSS px，
 *   原始落图 5120x2880，按 Lanczos 下采样到 3840x2160 入库；悬浮预览窗同一口径。
 *   宽度取 2560 是为了让上侧边栏命令带完整放下（1920 时内容需 2157px、可视 1849px，
 *   会触发自动隐藏的横向滚动条，截图里会留下滚动条残影）。
 * - 默认外观：2.5.5 起默认 dark + Vesper 预设 + Noto Sans SC；采集前显式固定该组合，
 *   保证整套图来自同一套「新默认主题配色」。
 * - 每张截图前 DOM 自检：无 toast、无意外弹窗/右键菜单遮挡、无 hover 提示、
 *   无「正在切换布局…」遮罩、侧栏/检查器/画布完整、界面文本无个人标识；
 *   任何一项不满足即失败，不用裁剪或隐藏掩盖。
 * - 每轮生成 manifest.json（文件名、surface、状态、像素、sha256、采集模式）、
 *   SHOTS.md；README.md 仅在缺失时生成，避免覆盖手写说明。
 *
 * 用法
 *   node scripts/docs/capture-ui-shots.mjs
 *   node scripts/docs/capture-ui-shots.mjs --version=2.5.4 --out=docs/assets/ui/live-2.5.4
 *   node scripts/docs/capture-ui-shots.mjs --only=index-empty,ribbon-home
 *   node scripts/docs/capture-ui-shots.mjs --reuse --keep-work
 *
 * 参数（同名环境变量见下）
 *   --exe=<path>      打包版 exe           SUPER_CAPTURE_EXE      默认 out/Super-win32-x64/Super.exe
 *   --version=<x.y.z> 期望版本             SUPER_CAPTURE_VERSION  默认取 package.json
 *   --out=<dir>       输出目录             SUPER_CAPTURE_OUT      默认 docs/assets/ui/live-<version>
 *   --work=<dir>      隔离工作根目录       SUPER_CAPTURE_WORK     默认 C:\Users\Public\SuperCapture<版本数字>
 *   --logs=<dir>      运行日志目录         SUPER_CAPTURE_LOGS     默认 docs/qa/capture-<version>
 *   --only=a,b        只拍指定图（其余跳过；仍会完成必要的前置流程）
 *   --reuse           复用上一次的隔离 profile 与 fixture 库
 *   --keep-work       结束后保留隔离工作目录（默认清理）
 */
import fs from 'node:fs';
import path from 'node:path';
import { createHash } from 'node:crypto';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';
import { _electron as electron, expect } from '@playwright/test';

// ---------------------------------------------------------------------------
// 参数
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
const flag = (name) => argv.includes(`--${name}`);

const expectedVersion = String(
  readArg('version', 'SUPER_CAPTURE_VERSION', JSON.parse(fs.readFileSync(path.join(root, 'package.json'), 'utf8')).version),
).trim();
if (!/^\d+\.\d+\.\d+$/u.test(expectedVersion)) {
  throw new Error(`--version 必须是 x.y.z 形式，收到：${expectedVersion}`);
}
const executable = path.resolve(
  String(readArg('exe', 'SUPER_CAPTURE_EXE', path.join(root, 'out/Super-win32-x64/Super.exe'))),
);
const output = path.resolve(
  String(readArg('out', 'SUPER_CAPTURE_OUT', path.join(root, `docs/assets/ui/live-${expectedVersion}`))),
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
  String(readArg('logs', 'SUPER_CAPTURE_LOGS', path.join(root, `docs/qa/capture-${expectedVersion}`))),
);
const only = String(readArg('only', 'SUPER_CAPTURE_ONLY', ''))
  .split(',')
  .map((item) => item.trim())
  .filter((item) => item !== '' && item !== 'true');
const reuse = flag('reuse');
const keepWork = reuse || flag('keep-work');
const versionPrefix = expectedVersion;

/** 采集窗口的内容区尺寸（CSS px）。2560 宽可让上侧边栏命令带完整放下、不出现滚动条。 */
const CAPTURE_CSS = { width: 2560, height: 1440 };
/** 入库成品尺寸：文档统一使用 3840x2160（16:9）。 */
const TARGET_PIXELS = { width: 3840, height: 2160 };
/** 2.5.5 起的默认外观，采集前显式固定，保证整套图是同一套配色。 */
const DEFAULT_APPEARANCE = { theme: 'dark', preset: 'vesper' };

// ---------------------------------------------------------------------------
// 安全边界
// ---------------------------------------------------------------------------

function assertLayout() {
  if (!fs.existsSync(executable)) throw new Error(`找不到打包版可执行文件：${executable}`);
  const publicRoot = path.resolve('C:\\Users\\Public') + path.sep;
  if (!(work + path.sep).toLowerCase().startsWith(publicRoot.toLowerCase())) {
    throw new Error(`隔离工作目录必须位于 C:\\Users\\Public 下：${work}`);
  }
  const docsRoot = path.join(root, 'docs') + path.sep;
  if (!(output + path.sep).startsWith(docsRoot)) throw new Error(`输出目录必须在仓库 docs/ 下：${output}`);
  if (!(logsDir + path.sep).startsWith(docsRoot)) throw new Error(`日志目录必须在仓库 docs/ 下：${logsDir}`);
}

function prepareDirectories() {
  fs.mkdirSync(output, { recursive: true });
  fs.mkdirSync(logsDir, { recursive: true });
  if (reuse) {
    if (!fs.existsSync(work)) throw new Error(`--reuse 需要已存在的隔离工作目录：${work}`);
    return;
  }
  if (fs.existsSync(work)) {
    if (!/^SuperCapture\d+$/u.test(path.basename(work))) {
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
const linkedFolder = path.join(work, 'linked');
const libraryParent = path.join(work, 'library');
const libraryPath = path.join(libraryParent, '演示资源库');
const libraryDisplayName = '演示资源库';
fs.mkdirSync(fixtures, { recursive: true });
fs.mkdirSync(linkedFolder, { recursive: true });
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
// 目标图清单（63 张：60 沿用 + quickstart-ribbon / empty-workspace / remove-library-confirm）
// ---------------------------------------------------------------------------

const EXPECTED = [
  'ribbon-home', 'ribbon-library', 'ribbon-window', 'ribbon-collapsed',
  'brand-menu', 'capsule-menu', 'hover-tip',
  'index-empty', 'index-one', 'index-tree', 'index-menu', 'brand-empty',
  'quickstart', 'quickstart-ribbon', 'webdav-guide',
  'settings-general', 'settings-assets', 'settings-browse', 'settings-ai',
  'settings-mcp', 'settings-sync', 'settings-plugins', 'settings-appearance',
  'settings-appearance-presets', 'settings-appearance-details', 'theme-light',
  'workspace', 'workspace-grid', 'inspector', 'asset-actions', 'folder-actions',
  'folder-icon', 'tag-manager', 'collection', 'collection-actions',
  'smart-collection', 'import-menu', 'import-conflicts', 'linked-folder',
  'search', 'filter-color', 'filter-tags', 'filter-more', 'filter-summary',
  'trash', 'tools',
  'viewer-image', 'viewer-video', 'viewer-audio', 'viewer-model',
  'viewer-pdf', 'floating-image', 'floating-pdf',
  'background-jobs', 'diagnostics', 'about-update', 'automation-script',
  'ai-search', 'library-general', 'library-ignore', 'library-sync',
  'empty-workspace', 'remove-library-confirm',
];

const wanted = (name) => only.length === 0 || only.includes(name);

// ---------------------------------------------------------------------------
// fixture（全部由本脚本生成，自有版权，不含个人数据）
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
  fs.writeFileSync(
    path.join(fixtures, '参考.html'),
    '<!doctype html><html><body><h1>Super Lib reference</h1><p>Owned offline documentation fixture.</p></body></html>',
  );
  for (const name of ['cube.obj', 'cube.mtl', 'triangle.gltf', 'triangle.stl']) {
    fs.copyFileSync(path.join(root, 'tests/fixtures/models', name), path.join(fixtures, name));
  }
  const triangle = Buffer.alloc(42);
  [0, 0, 0, 1, 0, 0, 0, 1, 0].forEach((value, index) => triangle.writeFloatLE(value, index * 4));
  [0, 1, 2].forEach((value, index) => triangle.writeUInt16LE(value, 36 + index * 2));
  const gltf = JSON.parse(fs.readFileSync(path.join(fixtures, 'triangle.gltf'), 'utf8'));
  gltf.buffers[0].uri = `data:application/octet-stream;base64,${triangle.toString('base64')}`;
  fs.writeFileSync(path.join(fixtures, 'triangle.gltf'), JSON.stringify(gltf));
  const wav = Buffer.alloc(44 + 22050 * 4 * 2);
  wav.write('RIFF');
  wav.writeUInt32LE(wav.length - 8, 4);
  wav.write('WAVEfmt ', 8);
  wav.writeUInt32LE(16, 16);
  wav.writeUInt16LE(1, 20);
  wav.writeUInt16LE(1, 22);
  wav.writeUInt32LE(22050, 24);
  wav.writeUInt32LE(44100, 28);
  wav.writeUInt16LE(2, 32);
  wav.writeUInt16LE(16, 34);
  wav.write('data', 36);
  wav.writeUInt32LE(wav.length - 44, 40);
  for (let index = 0; index < (wav.length - 44) / 2; index += 1) {
    wav.writeInt16LE(Math.round(Math.sin((index * 2 * Math.PI * 440) / 22050) * 6000), 44 + index * 2);
  }
  fs.writeFileSync(path.join(fixtures, '提示音.wav'), wav);
  const pdfObjects = [
    '<< /Type /Catalog /Pages 2 0 R >>',
    '<< /Type /Pages /Kids [4 0 R 5 0 R] /Count 2 >>',
    '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>',
  ];
  for (let index = 0; index < 2; index += 1) {
    pdfObjects.push(`<< /Type /Page /Parent 2 0 R /MediaBox [0 0 600 800] /Contents ${6 + index} 0 R /Resources << /Font << /F1 3 0 R >> >> >>`);
  }
  for (let index = 0; index < 2; index += 1) {
    const stream = `0.15 0.35 0.4 rg 50 250 500 420 re f BT /F1 28 Tf 50 720 Td (SUPER LIB / REFERENCE ${index + 1}) Tj ET`;
    pdfObjects.push(`<< /Length ${stream.length} >>\nstream\n${stream}\nendstream`);
  }
  let pdf = '%PDF-1.4\n';
  const offsets = [0];
  for (const [index, object] of pdfObjects.entries()) {
    offsets.push(Buffer.byteLength(pdf));
    pdf += `${index + 1} 0 obj\n${object}\nendobj\n`;
  }
  const xref = Buffer.byteLength(pdf);
  pdf += `xref\n0 ${offsets.length}\n0000000000 65535 f \n${offsets.slice(1).map((offset) => `${String(offset).padStart(10, '0')} 00000 n \n`).join('')}trailer << /Size ${offsets.length} /Root 1 0 R >>\nstartxref\n${xref}\n%%EOF\n`;
  fs.writeFileSync(path.join(fixtures, '设计说明.pdf'), pdf);
  const video = path.join(fixtures, '场景演示.webm');
  if (!fs.existsSync(video)) {
    execFileSync(
      path.join(root, 'resources/ffmpeg/win32-x64/ffmpeg.exe'),
      ['-y', '-loop', '1', '-i', path.join(fixtures, '橙色场景.png'), '-t', '4', '-c:v', 'libvpx', '-deadline', 'realtime', '-pix_fmt', 'yuv420p', video],
      { stdio: 'pipe' },
    );
  }
  fs.copyFileSync(path.join(fixtures, '植物参考.png'), path.join(linkedFolder, '外部参考.png'));
  const all = fs
    .readdirSync(fixtures)
    .filter((name) => !name.endsWith('.mtl'))
    .map((name) => path.join(fixtures, name));
  return all;
}

// ---------------------------------------------------------------------------
// 采集状态
// ---------------------------------------------------------------------------

const screenshots = [];
const failures = [];
const capturedAt = new Date().toISOString();
const executableSha256 = createHash('sha256').update(fs.readFileSync(executable)).digest('hex');
let viewport = { width: 0, height: 0, dpr: 0 };
let expectedPixels = { ...TARGET_PIXELS };
let rawPixels = { ...TARGET_PIXELS };
let app;
let page;
let identity;

const relative = (file) => path.relative(root, file).split(path.sep).join('/');

async function inspectOverlays() {
  return page.evaluate(() => {
    const visible = (element) => Boolean(element && element.getClientRects().length > 0);
    return {
      toast: visible(document.querySelector('.workspace-notice')),
      quickStart: visible(document.querySelector('#quick-start-guide')),
      hoverTip: visible(document.querySelector('.hover-tip-corner')),
      layoutOverlay:
        document.querySelector('[data-testid="layout-transition-overlay"]')?.classList.contains('is-active') ?? false,
      dialogBackdrops: Array.from(document.querySelectorAll('.dialog-backdrop')).filter(visible).length,
      contextBackdrops: Array.from(document.querySelectorAll('.context-menu-backdrop')).filter(visible).length,
      shell: visible(document.querySelector('.app-shell')),
      ribbon: visible(document.querySelector('.ribbon-shell')),
      nav: visible(document.querySelector('.navigation-pane')),
      inspector: visible(document.querySelector('.inspector-pane')),
      cards: document.querySelectorAll('.asset-card').length,
      bodyText: document.body.innerText,
    };
  });
}

function privacyProblems(bodyText) {
  const rules = [
    ['Administrator', /administrator/iu],
    ['AppData', /appdata/iu],
    ['真实用户桌面路径', /users\\administrator|users\/administrator/iu],
  ];
  return rules.filter(([, pattern]) => pattern.test(bodyText)).map(([label]) => label);
}

async function parkPointer() {
  for (const [x, y] of [[1200, 1060], [960, 1060], [1500, 1060]]) {
    await page.mouse.move(x, y);
    await page.waitForTimeout(220);
    const tip = await page.evaluate(
      () => (document.querySelector('.hover-tip-corner')?.getClientRects().length ?? 0) > 0,
    );
    if (!tip) return;
  }
  // 兜底：提示层是自动化指针误触的瞬态，采集期临时隐藏（README 已说明）。
  await installCaptureStyles();
}

/** 收掉上一步遗留的对话框/遮罩，避免后续点击被 dialog-backdrop 拦截。 */
async function resetTransientUi() {
  if (!page) return;
  for (let attempt = 0; attempt < 4; attempt += 1) {
    const blocking = await page
      .evaluate(() => document.querySelectorAll('.dialog-backdrop').length > 0)
      .catch(() => false);
    if (!blocking) return;
    await page.keyboard.press('Escape').catch(() => undefined);
    await page.waitForTimeout(180);
  }
}

/** 采集期样式：隐藏悬停解说层，避免自动化指针误触把瞬态提示带进截图。 */
async function installCaptureStyles() {
  if (!page) return;
  await page
    .evaluate(() => {
      if (document.getElementById('capture-hide-hover-tips')) return;
      const style = document.createElement('style');
      style.id = 'capture-hide-hover-tips';
      style.textContent = '.hover-tip-corner{display:none!important}';
      document.head.appendChild(style);
    })
    .catch(() => undefined);
}

async function removeCaptureStyles() {
  if (!page) return;
  await page
    .evaluate(() => document.getElementById('capture-hide-hover-tips')?.remove())
    .catch(() => undefined);
}

/** 命令带溢出会带上自动隐藏的横向滚动条；这是采集口径问题，直接失败。 */
async function assertRibbonFits(stage) {
  const overflow = await page
    .evaluate(() => {
      const scroll = document.querySelector('.ribbon-tier2-scroll');
      return scroll ? scroll.scrollWidth - scroll.clientWidth : null;
    })
    .catch(() => null);
  if (overflow === null) return;
  if (overflow > 0) {
    throw new Error(
      `${stage}：上侧边栏命令带溢出 ${overflow}px，截图会带上横向滚动条；请加大 CAPTURE_CSS 宽度。`,
    );
  }
}

/** 固定「2.5.5 起的新默认外观」：dark + Vesper，保证整套图同一套配色。 */
async function pinDefaultAppearance() {
  await page.evaluate((appearance) => {
    localStorage.setItem('superApi.theme-prefs.v1', JSON.stringify({ version: 1, theme: appearance.theme }));
    localStorage.setItem(
      'superApi.theme-profile.v3',
      JSON.stringify({ version: 3, preset: appearance.preset, overrides: {} }),
    );
  }, DEFAULT_APPEARANCE);
  await page.reload();
  await page.waitForLoadState('domcontentloaded');
  await installCaptureStyles();
  await expect(page.locator('html')).toHaveAttribute('data-theme', DEFAULT_APPEARANCE.theme, { timeout: 20_000 });
  const applied = await page.evaluate(() => ({
    theme: document.documentElement.getAttribute('data-theme'),
    profile: localStorage.getItem('superApi.theme-profile.v3'),
  }));
  log(`APPEARANCE theme=${applied.theme} profile=${applied.profile}`);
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
        document.querySelector('[data-testid="layout-transition-overlay"]')?.classList.contains('is-active') ?? false,
    );
    if (!active) return;
    await page.waitForTimeout(120);
  }
  throw new Error('布局切换遮罩未在预期时间内消失');
}

/**
 * 截图前自检 + 落地 + 像素/哈希登记。
 * spec: { allowDialog?, allowMenu?, requireRibbon?, requireNav?, requireInspector?,
 *         minCards?, keepPointer?, check?, target? }
 */
async function capture(name, meta, spec = {}) {
  if (!wanted(name)) return;
  const target = spec.target ?? page;
  if (target === page) {
    // 采集期统一隐藏/恢复悬停解说层：提示层由自动化指针误触产生，不是产品状态。
    if (spec.allowHoverTip) await removeCaptureStyles();
    else await installCaptureStyles();
    await waitForNoToast();
    await waitForLayoutIdle();
    if (!spec.keepPointer) await parkPointer();
    await page.waitForTimeout(meta.settleMs ?? 320);
  }

  let problems = [];
  if (target === page) {
    const overlays = await inspectOverlays();
    if (overlays.toast) problems.push('存在未消失的 toast');
    if (overlays.hoverTip && !spec.allowHoverTip) problems.push('存在 hover 提示遮挡');
    if (overlays.layoutOverlay) problems.push('布局切换遮罩仍激活');
    if (overlays.dialogBackdrops > 0 && !spec.allowDialog) {
      problems.push(`存在意外弹窗遮罩 x${overlays.dialogBackdrops}`);
    }
    if (overlays.contextBackdrops > 0 && !spec.allowMenu) {
      problems.push(`存在意外右键菜单 x${overlays.contextBackdrops}`);
    }
    if (!overlays.shell && !spec.allowNoShell) problems.push('应用外壳缺失');
    if (spec.requireRibbon !== false && !overlays.ribbon) problems.push('Ribbon 缺失');
    if (spec.requireNav && !overlays.nav) problems.push('侧栏未显示');
    if (spec.requireInspector && !overlays.inspector) problems.push('检查器未显示');
    if (spec.minCards !== undefined && overlays.cards < spec.minCards) {
      problems.push(`资产卡片不足：${overlays.cards} < ${spec.minCards}`);
    }
    const privateHits = privacyProblems(overlays.bodyText);
    if (privateHits.length > 0) problems.push(`界面出现个人标识：${privateHits.join('、')}`);
  }
  if (spec.check) {
    try {
      await spec.check();
    } catch (error) {
      problems.push(`期望状态断言失败：${String(error).split('\n')[0]}`);
    }
  }
  if (problems.length > 0) throw new Error(`截图前自检失败 ${name}：${problems.join('；')}`);

  const file = path.join(output, `${versionPrefix}-${name}.png`);
  const rawFile = path.join(work, `${versionPrefix}-${name}.raw.png`);
  await target.screenshot({ path: rawFile, animations: 'disabled', timeout: 45_000 });
  const rawMeta = await sharp(rawFile).metadata();
  const wantedPixels = spec.pixels ?? expectedPixels;
  if (rawMeta.width !== wantedPixels.width || rawMeta.height !== wantedPixels.height) {
    throw new Error(
      `原始落图与实测视口不一致：${rawMeta.width}x${rawMeta.height}，期望 ${wantedPixels.width}x${wantedPixels.height}`,
    );
  }
  let metadata;
  if (rawMeta.width !== TARGET_PIXELS.width || rawMeta.height !== TARGET_PIXELS.height) {
    // 宽窗口采集后按 Lanczos 下采样到作品尺寸；这是缩小，不是放大补点。
    await sharp(rawFile)
      .resize(TARGET_PIXELS.width, TARGET_PIXELS.height, { fit: 'fill', kernel: 'lanczos3' })
      .png({ compressionLevel: 9 })
      .toFile(file);
    fs.rmSync(rawFile, { force: true });
    metadata = await sharp(file).metadata();
    log(`SCALE ${path.basename(file)} ${rawMeta.width}x${rawMeta.height} -> ${metadata.width}x${metadata.height} (lanczos3)`);
  } else {
    fs.renameSync(rawFile, file);
    metadata = rawMeta;
  }
  const entry = {
    file: path.basename(file),
    title: meta.title,
    surface: meta.surface,
    state: meta.state,
    width: metadata.width,
    height: metadata.height,
    sourcePixels: `${rawMeta.width}x${rawMeta.height}`,
    sha256: createHash('sha256').update(fs.readFileSync(file)).digest('hex'),
    captureMode: `packaged-electron / 2x DPR / ${CAPTURE_CSS.width}px CSS → 下采样 ${TARGET_PIXELS.width}px`,
    viewportCss: `${viewport.width}x${viewport.height}`,
    devicePixelRatio: viewport.dpr,
    capturedAt: new Date().toISOString(),
    standardSize: metadata.width === TARGET_PIXELS.width && metadata.height === TARGET_PIXELS.height,
  };
  screenshots.push(entry);
  log(`CAPTURED ${entry.file} ${entry.width}x${entry.height} (${meta.title})`);
}

async function runStep(name, fn) {
  try {
    await resetTransientUi();
    await fn();
  } catch (error) {
    failures.push({ step: name, error: String(error?.stack ?? error) });
    log(`FAILED ${name}: ${error}`);
    try {
      fs.writeFileSync(path.join(work, `${name}-dom.txt`), await page.locator('body').innerText());
      await page.screenshot({ path: path.join(work, `${name}-error.png`) });
    } catch {
      /* 诊断落盘失败不影响主流程 */
    }
    try {
      await page.keyboard.press('Escape');
    } catch {
      /* ignore */
    }
  }
}

// ---------------------------------------------------------------------------
// 通用流程辅助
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

async function forceTheme(theme) {
  await page.evaluate((value) => {
    localStorage.setItem('superApi.theme-prefs.v1', JSON.stringify({ version: 1, theme: value }));
  }, theme);
  await page.reload();
  await page.waitForLoadState('domcontentloaded');
  await installCaptureStyles();
  await expect(page.locator('html')).toHaveAttribute('data-theme', theme, { timeout: 20_000 });
}

async function openLibraryIndexFromBrand() {
  await page.getByRole('button', { name: '打开资源库索引', exact: true }).click();
  await expect(page.getByTestId('library-index-page')).toBeVisible({ timeout: 15_000 });
  return page.getByTestId('library-index-page');
}

async function openLibraryIndexFromRibbon() {
  const ribbon = page.locator('.ribbon-shell');
  await ribbon.getByRole('tab', { name: '资源库', exact: true }).click();
  await ribbon.getByRole('button', { name: '资源库索引', exact: true }).click();
  const index = page.getByTestId('library-index-page');
  await expect(index).toBeVisible({ timeout: 15_000 });
  return index;
}

async function reopenLibraryFromIndex() {
  const index = page.getByTestId('library-index-page');
  if (!(await index.isVisible())) return;
  const row = index.locator('.library-index-row-button[data-library-path]').first();
  await row.dblclick();
  await expect(page.locator('.navigation-pane')).toBeVisible({ timeout: 30_000 });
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

async function closeSettings() {
  await page.keyboard.press('Escape');
  await expect(page.getByRole('dialog', { name: '通用设置' })).toHaveCount(0);
}

async function showAllAssets() {
  await page.getByRole('button', { name: /^所有资产/ }).first().click();
  await page.waitForTimeout(500);
}

/** 从资源库索引浮窗创建演示资源库（E2E 目录由主进程桩提供）。 */
async function createLibraryFromIndex(index) {
  await index.getByRole('button', { name: '创建资源库', exact: true }).click();
  await page.getByRole('textbox', { name: '名称', exact: true }).fill(libraryDisplayName);
  await page.getByRole('button', { name: '创建', exact: true }).click();
  await expect(page.locator('.navigation-pane')).toBeVisible({ timeout: 45_000 });
  log('LIBRARY created');
}

/** 保证当前处于「资源库已打开」状态；必要时兜底建库（防止前置步骤失败级联）。 */
async function ensureLibraryOpen() {
  await dismissQuickStart();
  if (await page.locator('.navigation-pane').isVisible()) return;
  const brandIndex = page.getByRole('button', { name: '打开资源库索引', exact: true });
  if (await brandIndex.isVisible()) await brandIndex.click();
  const index = page.getByTestId('library-index-page');
  await expect(index).toBeVisible({ timeout: 15_000 });
  const create = index.getByRole('button', { name: '创建资源库', exact: true });
  await expect(create).toBeEnabled({ timeout: 15_000 });
  await createLibraryFromIndex(index);
}

async function reloadRenderer({ expectCards = true } = {}) {
  await page.reload();
  await page.waitForLoadState('domcontentloaded');
  await installCaptureStyles();
  await expect(page.locator('.ribbon-shell')).toBeVisible({ timeout: 45_000 });
  await expect(page.locator('.navigation-pane')).toBeVisible({ timeout: 30_000 });
  if (expectCards) await expect(page.locator('.asset-card').first()).toBeVisible({ timeout: 60_000 });
}

async function seedLibrary(assetNames) {
  const seeded = await page.evaluate(async (names) => {
    const api = globalThis.super.library;
    const must = (result, label) => {
      if (!result || result.ok !== true) throw new Error(label + ':' + JSON.stringify(result?.error ?? result));
      return result.value;
    };
    const libraryId = must(await api.listOpen(), 'listOpen')[0].libraryId;
    const assets = must(await api.listAssets({ libraryId, recursive: true }), 'listAssets');
    const byName = (target) => {
      const hit = assets.find((asset) => asset.displayName === target);
      if (!hit) throw new Error('missing fixture asset: ' + target);
      return hit;
    };
    const sceneFolder = must(await api.createFolder({ libraryId, name: '场景参考' }), 'createFolder 场景参考');
    must(await api.createFolder({ libraryId, name: '角色设定' }), 'createFolder 角色设定');
    const conceptTag = must(await api.createTag({ libraryId, name: '概念设计' }), 'createTag 概念设计');
    must(await api.createTag({ libraryId, name: '氛围参考' }), 'createTag 氛围参考');
    const poster = byName(names.poster);
    const metadata = must(await api.getAssetMetadata({ libraryId, assetId: poster.assetId }), 'getAssetMetadata');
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
      await api.assignTags({ libraryId, assetIds: [poster.assetId], tagIds: [conceptTag.tagId] }),
      'assignTags',
    );
    const collection = must(await api.createCollection({ libraryId, name: '项目灵感' }), 'createCollection');
    must(
      await api.addCollectionAssets({
        libraryId,
        collectionId: collection.collectionId,
        assetIds: [byName(names.poster).assetId, byName(names.architecture).assetId, byName(names.plants).assetId],
      }),
      'addCollectionAssets',
    );
    must(
      await api.moveAssets({
        libraryId,
        assetIds: [byName(names.architecture).assetId, byName(names.plants).assetId],
        targetFolderId: sceneFolder.folderId,
      }),
      'moveAssets',
    );
    return { libraryId, collectionId: collection.collectionId, assets: assets.length };
  }, assetNames);
  fs.writeFileSync(path.join(work, 'seed.json'), JSON.stringify(seeded, null, 2));
  log(`SEEDED ${JSON.stringify(seeded)}`);
}

async function viewerShot(name, file, spec, title, state, options = {}) {
  await runStep(name, async () => {
    const card = page.locator(`.asset-card[title="${file}"]`);
    await expect(card).toBeVisible({ timeout: 25_000 });
    await card.dblclick();
    const viewer = page.getByRole('region', { name: new RegExp(file.replace(/[.*+?^${}()|[\]\\]/gu, '\\$&')) });
    await expect(viewer).toBeVisible({ timeout: 25_000 });
    await page.waitForTimeout(options.waitMs ?? 1_600);
    await page.mouse.move(700, 520);
    await capture(name, { title, surface: spec, state }, {
      requireNav: true,
      requireInspector: false,
      check: options.check,
    });
    if (options.floating) {
      // 查看器控件在指针静止约 2s 后自动隐藏；先把指针移回查看器唤醒 chrome 再点。
      await page.mouse.move(700, 520);
      await expect(page.locator('.workspace-viewer.is-chrome-idle')).toHaveCount(0, { timeout: 6_000 });
      const floatButton = page.getByRole('button', { name: '悬浮预览', exact: true });
      await floatButton.scrollIntoViewIfNeeded();
      await floatButton.click().catch(async () => {
        await page.mouse.move(720, 500);
        await page.waitForTimeout(300);
        await floatButton.click({ force: true });
      });
      await page.waitForTimeout(1_200);
      const floating = (await app.windows()).find((candidate) => candidate.url().includes('floating-preview.html'));
      if (!floating) throw new Error('缺少悬浮预览窗口');
      // 悬浮窗默认可调整尺寸：与主窗一致校准到 CAPTURE_CSS（高 DPI 舍入 1px 时补偿）。
      let floatingMetrics = { width: 0, height: 0, dpr: 0 };
      for (let attempt = 0; attempt < 6; attempt += 1) {
        await app.evaluate(({ BrowserWindow }, size) => {
          const window = BrowserWindow.getAllWindows().find((candidate) =>
            candidate.webContents.getURL().includes('floating-preview'),
          );
          if (window && !window.isDestroyed()) window.setSize(size.width, size.height);
        }, {
          width: CAPTURE_CSS.width + (attempt === 0 ? 0 : CAPTURE_CSS.width - floatingMetrics.width),
          height: CAPTURE_CSS.height + (attempt === 0 ? 0 : CAPTURE_CSS.height - floatingMetrics.height),
        });
        await floating.waitForTimeout(500);
        floatingMetrics = await floating.evaluate(() => ({
          width: window.innerWidth,
          height: window.innerHeight,
          dpr: window.devicePixelRatio,
        }));
        if (floatingMetrics.width === CAPTURE_CSS.width && floatingMetrics.height === CAPTURE_CSS.height) break;
      }
      log(`FLOATING viewport=${floatingMetrics.width}x${floatingMetrics.height} dpr=${floatingMetrics.dpr}`);
      if (floatingMetrics.dpr !== 2) throw new Error(`悬浮窗 DPR 非 2：${floatingMetrics.dpr}`);
      await floating.waitForTimeout(500);
      await capture(options.floatingName, { title: options.floatingTitle, surface: 'viewer/floating', state: options.floatingState }, {
        target: floating,
        keepPointer: true,
        pixels: {
          width: Math.round(floatingMetrics.width * floatingMetrics.dpr),
          height: Math.round(floatingMetrics.height * floatingMetrics.dpr),
        },
      });
      await floating.getByRole('button', { name: '关闭悬浮预览', exact: true }).click();
      await page.waitForTimeout(500);
    }
    await page.keyboard.press('Escape');
    await expect(viewer).toHaveCount(0);
  });
}

// ---------------------------------------------------------------------------
// 主流程
// ---------------------------------------------------------------------------

async function main() {
  log(`RUN version=${expectedVersion} exe=${executable} out=${relative(output)} work=${work}`);
  const fixtureFiles = await buildFixtures();
  log(`FIXTURES ${fixtureFiles.length} files`);

  const env = Object.fromEntries(
    Object.entries(process.env).filter(([key, value]) => key !== 'ELECTRON_RUN_AS_NODE' && typeof value === 'string'),
  );
  app = await electron.launch({
    executablePath: executable,
    args: ['--force-device-scale-factor=2'],
    cwd: path.dirname(executable),
    env: {
      ...env,
      SUPER_E2E: '1',
      SUPER_E2E_USER_DATA_PATH: profile,
      SUPER_ALLOW_MULTI_INSTANCE: '1',
      SUPER_E2E_LOCALE: 'zh-CN',
      SUPER_E2E_THEME: 'dark',
      SUPER_E2E_CREATE_PARENT_PATH: libraryParent,
      SUPER_E2E_OPEN_LIBRARY_PATH: libraryPath,
      SUPER_E2E_IMPORT_FILES: fixtureFiles.join(path.delimiter),
      SUPER_PREVIEW_CACHE_FORCE: '1',
    },
  });

  identity = await app.evaluate(({ app: electronApp }) => ({
    version: electronApp.getVersion(),
    packaged: electronApp.isPackaged,
    userData: electronApp.getPath('userData'),
  }));
  log(`IDENTITY version=${identity.version} packaged=${identity.packaged} userData=${identity.userData}`);
  if (identity.version !== expectedVersion) {
    throw new Error(`版本断言失败：实际 ${identity.version}，期望 ${expectedVersion}；拒绝拍摄。`);
  }
  if (identity.packaged !== true) throw new Error('运行体不是打包版；拒绝拍摄。');
  if (path.resolve(identity.userData) !== path.resolve(profile)) {
    throw new Error(`隔离断言失败：userData=${identity.userData}，期望 ${profile}；拒绝拍摄。`);
  }

  page = await app.firstWindow();
  page.setDefaultTimeout(15_000);
  await page.waitForLoadState('domcontentloaded');
  await installCaptureStyles();
  await pinDefaultAppearance();

  // 打包版不信任开发期路径钩子（src/main/index.ts isE2e: !isPackaged），
  // 按 tests/e2e/quick-start.test.ts:40 的做法只替换文件/目录选择结果。
  await app.evaluate(
    ({ dialog }, options) => {
      dialog.showOpenDialog = async (...args) => {
        const dialogOptions = args.at(-1) ?? {};
        const properties = Array.isArray(dialogOptions.properties) ? dialogOptions.properties : [];
        const wantsDirectory = properties.includes('openDirectory') && !properties.includes('openFile');
        // 文件选择一律返回 fixture 列表；目录选择按「本次采集自己的三个目录」返回，
        // 三个目录都不是用户数据目录（parent / library / linked 全在隔离工作根内）。
        if (!wantsDirectory) return { canceled: false, filePaths: options.files };
        const title = String(dialogOptions.title ?? '');
        if (/链接/u.test(title)) return { canceled: false, filePaths: [options.linked] };
        if (/打开/u.test(title)) return { canceled: false, filePaths: [options.library] };
        return { canceled: false, filePaths: [options.parent] };
      };
    },
    { parent: libraryParent, library: libraryPath, linked: linkedFolder, fixtures, files: fixtureFiles },
  );
  log('DIALOG_STUB installed (properties-based)');

  // 2x DPR：内容区校准到 CAPTURE_CSS（Windows 高 DPI 会舍入 1px，按差额补偿）
  let metrics = { width: 0, height: 0, dpr: 0 };
  for (let attempt = 0; attempt < 6; attempt += 1) {
    await app.evaluate(({ BrowserWindow }, size) => {
      const window = BrowserWindow.getAllWindows()[0];
      if (!window) throw new Error('no window');
      if (window.isMaximized()) window.unmaximize();
      window.setSize(size.width, size.height);
    }, {
      width: CAPTURE_CSS.width + (attempt === 0 ? 0 : CAPTURE_CSS.width - metrics.width),
      height: CAPTURE_CSS.height + (attempt === 0 ? 0 : CAPTURE_CSS.height - metrics.height),
    });
    await page.waitForTimeout(650);
    metrics = await page.evaluate(() => ({ width: window.innerWidth, height: window.innerHeight, dpr: window.devicePixelRatio }));
    if (metrics.width === CAPTURE_CSS.width && metrics.height === CAPTURE_CSS.height) break;
  }
  viewport = metrics;
  log(`VIEWPORT css=${metrics.width}x${metrics.height} dpr=${metrics.dpr}`);
  if (metrics.dpr !== 2) throw new Error(`2x DPR 断言失败：devicePixelRatio=${metrics.dpr}；拒绝拍摄。`);
  rawPixels = { width: Math.round(metrics.width * metrics.dpr), height: Math.round(metrics.height * metrics.dpr) };
  expectedPixels = { ...rawPixels };
  log(`PIXELS raw=${rawPixels.width}x${rawPixels.height} -> target=${TARGET_PIXELS.width}x${TARGET_PIXELS.height}（Lanczos 下采样）`);

  // 命令带若溢出，自动隐藏的横向滚动条会进入截图；这属于采集口径问题，必须拦住。
  await assertRibbonFits('启动后');

  // ---------------------------------------------------------------- 引导 / 空态
  await runStep('quickstart', async () => {
    const guide = page.locator('#quick-start-guide');
    await expect(guide).toBeVisible({ timeout: 20_000 });
    await capture('quickstart', {
      title: '首次使用引导（第 1 步：欢迎）',
      surface: 'onboarding/quickstart',
      state: '四步引导的欢迎页；创建/打开资源库入口与说明完整',
    }, {
      allowDialog: true,
      requireRibbon: false,
      check: async () => {
        await expect(guide).toBeVisible();
        await expect(page.getByText('欢迎使用 Super Lib')).toBeVisible();
      },
    });
  });

  await runStep('brand-empty', async () => {
    await dismissQuickStart();
    await expect(page.getByTestId('brand-empty-page')).toBeVisible({ timeout: 20_000 });
    await capture('brand-empty', {
      title: '无资源库品牌空页',
      surface: 'shell/brand-empty',
      state: '未打开资源库时的品牌页；「资源库索引」胶囊入口可见',
    }, {
      requireNav: false,
      requireInspector: false,
      check: async () => {
        await expect(page.getByRole('button', { name: '打开资源库索引', exact: true })).toBeVisible();
      },
    });
  });

  await runStep('index-empty', async () => {
    const index = await openLibraryIndexFromBrand();
    const ratio = await index.evaluate((element) => {
      const box = element.getBoundingClientRect();
      return box.width / box.height;
    });
    if (Math.abs(ratio - 1) > 0.05) throw new Error(`资源库索引浮窗不是 1:1：比例 ${ratio}`);
    await expect(index.locator('.library-index-footer')).toContainText(expectedVersion);
    await capture('index-empty', {
      title: '资源库索引（空状态）',
      surface: 'library-index/empty',
      state: '无资源库记录；WebDAV 未配置；底栏显示真实版本号',
    }, {
      requireNav: false,
      requireInspector: false,
      check: async () => {
        await expect(index.getByText('我的资源库', { exact: true })).toBeVisible();
        await expect(index.locator('.library-index-empty')).toBeVisible();
      },
    });
  });

  await runStep('webdav-guide', async () => {
    const index = page.getByTestId('library-index-page');
    await index.getByRole('button', { name: /WebDAV 配置指导/u }).click();
    const guide = page.getByTestId('webdav-setup-guide');
    await expect(guide).toBeVisible({ timeout: 10_000 });
    await capture('webdav-guide', {
      title: 'WebDAV 配置指导',
      surface: 'library-index/webdav-guide',
      state: '从零配置服务器、测试连接并选择远端资源库的分步指导（未联网）',
    }, {
      requireNav: false,
      requireInspector: false,
      check: async () => {
        await expect(guide).toBeVisible();
      },
    });
    await page.getByRole('button', { name: '关闭 WebDAV 配置指导', exact: true }).click();
    await page.keyboard.press('Escape');
    await expect(page.getByTestId('library-index-page')).toHaveCount(0);
  });

  // ---------------------------------------------------------------- 常规设置 + 新手导览
  await runStep('settings-general', async () => {
    const dialog = await openAppSettings('常规');
    await dialog.locator('.app-settings-content').evaluate((element) => { element.scrollTop = 0; }).catch(() => undefined);
    await page.waitForTimeout(250);
    await capture('settings-general', {
      title: '通用设置 · 常规',
      surface: 'settings/general',
      state: '设置左导航 8 类之首；语言、窗口与新手引导入口',
    }, {
      allowDialog: true,
      requireNav: false,
      requireInspector: false,
      check: async () => {
        await expect(dialog.getByRole('tab', { name: '常规', exact: true })).toHaveAttribute('aria-selected', 'true');
        await expect(page.getByRole('button', { name: '重新查看引导', exact: true })).toBeVisible();
      },
    });
  });

  await runStep('quickstart-ribbon', async () => {
    let replay = page.getByRole('button', { name: '重新查看引导', exact: true });
    if (!(await replay.isVisible().catch(() => false))) {
      // 上一步若失败，兜底重新打开「常规」设置，保证导览入口可用。
      const settings = await openAppSettings('常规');
      await expect(settings).toBeVisible({ timeout: 15_000 });
      replay = page.getByRole('button', { name: '重新查看引导', exact: true });
    }
    await replay.click();
    const guide = page.locator('#quick-start-guide');
    await expect(guide).toBeVisible({ timeout: 15_000 });
    // 欢迎步 → 创建资源库 → 第 2 步 → 继续 → 导览第 1 站（上侧边栏）
    await guide.getByRole('button', { name: '创建资源库', exact: true }).click();
    await page.getByRole('textbox', { name: '名称', exact: true }).fill(libraryDisplayName);
    await page.getByRole('button', { name: '创建', exact: true }).click();
    await expect(guide.getByText('放入第一批素材')).toBeVisible({ timeout: 30_000 });
    await guide.getByRole('button', { name: '继续 / 稍后添加', exact: true }).click();
    await expect(page.locator('.quick-start-highlight')).toBeVisible({ timeout: 15_000 });
    await expect(guide.getByText(/1 \/ 5 · 认识工作区/u)).toBeVisible({ timeout: 10_000 });
    await page.waitForTimeout(600);
    await capture('quickstart-ribbon', {
      title: '新手导览 · 认识工作区（第 1/5 步：上侧边栏）',
      surface: 'onboarding/quickstart-tour-ribbon',
      state: '五步导览首站高亮上侧边栏；导览卡在旁侧无遮挡',
    }, {
      allowDialog: true,
      check: async () => {
        await expect(guide).toBeVisible();
        await expect(page.locator('.quick-start-highlight')).toBeVisible();
      },
    });
  });

  // ---------------------------------------------------------------- 建库 / 导入 / 播种
  await runStep('skip-onboarding', async () => {
    const guide = page.locator('#quick-start-guide');
    if (await guide.isVisible()) {
      await page.getByRole('button', { name: '跳过引导', exact: true }).click();
      await guide.waitFor({ state: 'hidden' });
    }
    await ensureLibraryOpen();
  });

  if (!reuse) {
    await runStep('import-fixtures', async () => {
      await ensureLibraryOpen();
      const ribbon = page.locator('.ribbon-shell');
      await ribbon.getByRole('tab', { name: '常用', exact: true }).click();
      await ribbon.getByRole('button', { name: '导入文件', exact: true }).click();
      await expect
        .poll(() => page.locator('.asset-card').count(), { timeout: 180_000 })
        .toBeGreaterThanOrEqual(12);
      log(`IMPORTED ${await page.locator('.asset-card').count()} assets`);
    });
    await runStep('seed-organization', async () => {
      await seedLibrary({ poster: '海报设计.png', architecture: '蓝色建筑.png', plants: '植物参考.png' });
      await reloadRenderer();
    });
  } else {
    await reloadRenderer();
  }

  // ---------------------------------------------------------------- Ribbon
  await runStep('ribbon-home', async () => {
    const ribbon = page.locator('.ribbon-shell');
    await ribbon.getByRole('tab', { name: '常用', exact: true }).click();
    await showAllAssets();
    await capture('ribbon-home', {
      title: '上侧边栏 · 常用页签',
      surface: 'ribbon/home',
      state: '三个页签 + 命令带 + 窗口控制；视图导航、导入、文件夹、编辑、智能命令组完整（分组小字已删除）',
    }, {
      requireNav: true,
      requireInspector: true,
      minCards: 6,
      check: async () => {
        const box = await ribbon.boundingBox();
        if (!box || box.height < 132) throw new Error(`Ribbon 展开高度异常：${box?.height}`);
        await expect(ribbon.getByRole('button', { name: '导入文件', exact: true })).toBeVisible();
        await expect(ribbon.getByRole('tab', { name: '常用', exact: true })).toHaveAttribute('aria-selected', 'true');
        await expect(ribbon.getByRole('button', { name: /排序：/u })).toBeVisible();
        await expect(ribbon.getByRole('button', { name: 'AI 查找', exact: true })).toBeVisible();
      },
    });
  });

  await runStep('ribbon-library', async () => {
    const ribbon = page.locator('.ribbon-shell');
    await ribbon.getByRole('tab', { name: '资源库', exact: true }).click();
    await assertRibbonFits('资源库页签');
    await capture('ribbon-library', {
      title: '上侧边栏 · 资源库页签',
      surface: 'ribbon/library',
      state: '资源库索引、同步远程仓库、创建/打开/导入导出与当前库维护',
    }, {
      requireNav: true,
      requireInspector: true,
      minCards: 6,
      check: async () => {
        await expect(ribbon.getByRole('button', { name: '资源库索引', exact: true })).toBeVisible();
        await expect(ribbon.getByRole('button', { name: '移除资源库', exact: true })).toBeVisible();
      },
    });
  });

  await runStep('ribbon-window', async () => {
    const ribbon = page.locator('.ribbon-shell');
    await ribbon.getByRole('tab', { name: '窗口与模块', exact: true }).click();
    await assertRibbonFits('窗口与模块页签');
    await capture('ribbon-window', {
      title: '上侧边栏 · 窗口与模块页签',
      surface: 'ribbon/window',
      state: '左右面板显隐、自定义布局、后台任务与诊断日志入口',
    }, {
      requireNav: true,
      requireInspector: true,
      minCards: 6,
      check: async () => {
        await expect(ribbon.getByRole('button', { name: '左侧目录树', exact: true })).toBeVisible();
        await expect(ribbon.getByRole('button', { name: '后台任务', exact: true })).toBeVisible();
      },
    });
    await ribbon.getByRole('tab', { name: '常用', exact: true }).click();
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
        .toBeLessThan(70);
      await capture('ribbon-collapsed', {
        title: '上侧边栏 · 折叠态',
        surface: 'ribbon/collapsed',
        state: '折叠为 48px，仅保留页签层；命令带收起',
      }, {
        requireNav: true,
        requireInspector: true,
        minCards: 6,
        check: async () => {
          const box = await ribbon.boundingBox();
          if (!box || box.height >= 110) throw new Error(`折叠后 Ribbon 仍过高：${box?.height}`);
        },
      });
    } finally {
      await ribbon.getByRole('button', { name: '展开功能区', exact: true }).click().catch(() => undefined);
      await expect(ribbon).toHaveAttribute('data-ribbon-collapsed', 'false').catch(() => undefined);
    }
  });

  await runStep('brand-menu', async () => {
    await page.getByRole('button', { name: /应用菜单/ }).click();
    const menu = page.getByRole('menu', { name: /应用菜单/ });
    await expect(menu).toBeVisible({ timeout: 10_000 });
    await capture('brand-menu', {
      title: '品牌菜单（应用菜单）',
      surface: 'ribbon/brand-popover',
      state: '设置 8 类（常规/资产/外观/浏览/AI/MCP/同步/插件）+ 插件管理 + 后台任务 + 关于/诊断/检查更新',
    }, {
      keepPointer: true,
      requireNav: true,
      requireInspector: true,
      minCards: 6,
      check: async () => {
        for (const label of ['常规', '资产', '外观', '浏览', 'AI', 'MCP', '同步', '插件']) {
          await expect(menu.getByRole('menuitem', { name: label, exact: true })).toBeVisible();
        }
        await expect(menu.getByRole('menuitem', { name: '插件管理', exact: true })).toBeVisible();
        await expect(menu.getByRole('menuitem', { name: '关于 Super Lib' })).toBeVisible();
      },
    });
    await page.keyboard.press('Escape');
    await expect(menu).toHaveCount(0);
  });

  await runStep('capsule-menu', async () => {
    await page.locator('.ribbon-library-square').click();
    const popover = page.locator('.ribbon-library-popover');
    await expect(popover).toBeVisible({ timeout: 10_000 });
    await capture('capsule-menu', {
      title: '右上资源库胶囊菜单',
      surface: 'ribbon/library-popover',
      state: '1:1 胶囊展开；其他资源库、资源库索引与同步状态徽标',
    }, {
      requireNav: true,
      requireInspector: true,
      minCards: 6,
      check: async () => {
        await expect(popover.locator('.ribbon-popover-badge').first()).toBeVisible();
        const box = await popover.boundingBox();
        if (!box) throw new Error('胶囊菜单未渲染');
        if (box.x + box.width > viewport.width + 1) throw new Error('胶囊菜单超出窗口右边界');
      },
    });
    await page.keyboard.press('Escape');
    await expect(popover).toHaveCount(0);
  });

  await runStep('hover-tip', async () => {
    await removeCaptureStyles();
    const undo = page.locator('.ribbon-shell').getByRole('button', { name: '撤销上次操作', exact: true });
    await undo.hover();
    const tip = page.locator('.hover-tip-corner');
    await expect(tip).toBeVisible({ timeout: 6_000 });
    await capture('hover-tip', {
      title: '右下角悬浮详解（hover 提示）',
      surface: 'ribbon/hover-tip',
      state: '悬停「撤销上次操作」后在右下角显示完整说明与快捷键，不遮挡命令带',
    }, {
      allowHoverTip: true,
      keepPointer: true,
      requireNav: true,
      requireInspector: true,
      minCards: 6,
      check: async () => {
        await expect(tip).toBeVisible();
        await expect(tip).toContainText(/Ctrl\+Z/u);
      },
    });
    await page.mouse.move(1500, 1000);
    await page.waitForTimeout(400);
    await installCaptureStyles();
  });

  // ---------------------------------------------------------------- 工作区
  await runStep('workspace', async () => {
    const ribbon = page.locator('.ribbon-shell');
    await ribbon.getByRole('tab', { name: '常用', exact: true }).click();
    await showAllAssets();
    await capture('workspace', {
      title: '素材工作区',
      surface: 'workspace/all-assets',
      state: '所有资产视图；左侧目录树与合集、右侧检查器空态、筛选栏与工作区页签完整',
    }, {
      requireNav: true,
      requireInspector: true,
      minCards: 10,
      check: async () => {
        const nav = await page.locator('.navigation-pane').boundingBox();
        const inspector = await page.locator('.inspector-pane').boundingBox();
        if (!nav || nav.width < 180) throw new Error(`侧栏宽度异常：${nav?.width}`);
        if (!inspector || inspector.width < 240) throw new Error(`检查器宽度异常：${inspector?.width}`);
        await expect(page.locator('.dimension-filter-bar')).toBeVisible();
        await expect(page.getByRole('button', { name: '场景参考', exact: true })).toBeVisible();
        await expect(page.getByRole('button', { name: '项目灵感', exact: true })).toBeVisible();
      },
    });
  });

  await runStep('workspace-grid', async () => {
    await page.getByRole('button', { name: '平铺视图', exact: true }).click();
    await page.waitForTimeout(900);
    await capture('workspace-grid', {
      title: '平铺视图（网格）',
      surface: 'workspace/grid',
      state: '平铺视图下的缩略图网格与卡片角标',
    }, {
      requireNav: true,
      requireInspector: true,
      minCards: 10,
    });
    await page.getByRole('button', { name: '瀑布流视图', exact: true }).click();
    await page.waitForTimeout(700);
  });

  await runStep('inspector', async () => {
    const card = page.locator('.asset-card[title="海报设计.png"]');
    await card.click();
    const inspector = page.locator('.inspector-pane');
    await expect(inspector.getByText('海报设计.png').first()).toBeVisible({ timeout: 15_000 });
    await capture('inspector', {
      title: '右侧检查器（选中素材）',
      surface: 'workspace/inspector',
      state: '选中海报设计.png；文件信息、评分、收藏、标签、来源与描述完整',
    }, {
      requireNav: true,
      requireInspector: true,
      minCards: 10,
      check: async () => {
        await expect(inspector.locator('.inspector-hero-preview').first()).toBeVisible();
        await expect(inspector.getByText('海报设计.png').first()).toBeVisible();
      },
    });
  });

  await runStep('asset-actions', async () => {
    const card = page.locator('.asset-card[title="海报设计.png"]');
    await card.click({ button: 'right' });
    const menu = page.getByRole('menu', { name: /资产操作/u });
    await expect(menu).toBeVisible({ timeout: 10_000 });
    await capture('asset-actions', {
      title: '资产右键操作菜单',
      surface: 'workspace/asset-context-menu',
      state: '查看、复制、移动、标签、合集、AI 与删除等真实命令',
    }, {
      allowMenu: true,
      keepPointer: true,
      requireNav: true,
      requireInspector: true,
      minCards: 10,
      check: async () => {
        await expect(menu.getByRole('menuitem', { name: /移入回收站/u })).toBeVisible();
      },
    });
    await page.keyboard.press('Escape');
  });

  await runStep('folder-actions', async () => {
    const folder = page.locator('[data-nav-folder-id]').filter({ hasText: '场景参考' }).first();
    await folder.click({ button: 'right' });
    const menu = page.getByRole('menu', { name: /文件夹操作/u });
    await expect(menu).toBeVisible({ timeout: 10_000 });
    await capture('folder-actions', {
      title: '文件夹右键操作菜单',
      surface: 'workspace/folder-context-menu',
      state: '新建子文件夹、重命名、图标、移动到、回收站等真实命令',
    }, {
      allowMenu: true,
      keepPointer: true,
      requireNav: true,
      requireInspector: true,
      minCards: 6,
      check: async () => {
        await expect(menu.getByRole('menuitem', { name: /设置文件夹图标/u })).toBeVisible();
      },
    });
    await page.keyboard.press('Escape');
  });

  await runStep('folder-icon', async () => {
    const folder = page.locator('[data-nav-folder-id]').filter({ hasText: '场景参考' }).first();
    await folder.click({ button: 'right' });
    await page.getByRole('menuitem', { name: /设置文件夹图标/u }).click();
    const input = page.locator('#sidebar-emoji-input');
    await expect(input).toBeVisible({ timeout: 10_000 });
    await input.fill('🎨');
    await page.waitForTimeout(500);
    await capture('folder-icon', {
      title: '自定义文件夹图标（Emoji）',
      surface: 'sidebar/folder-emoji',
      state: '场景参考设为 🎨；常用 Emoji 与颜色分组可用',
    }, {
      allowDialog: true,
      requireNav: false,
      requireInspector: false,
      check: async () => {
        await expect(page.locator('#sidebar-emoji-input')).toHaveValue('🎨');
      },
    });
    await page.getByRole('button', { name: '保存', exact: true }).click();
    await page.waitForTimeout(400);
  });

  await runStep('smart-collection', async () => {
    const addButton = page.getByRole('button', { name: '新建智能合集', exact: true });
    await addButton.scrollIntoViewIfNeeded();
    await addButton.click();
    const input = page.getByLabel('新智能合集名称');
    await expect(input).toBeVisible({ timeout: 10_000 });
    await input.fill('最近添加');
    await page.waitForTimeout(300);
    await capture('smart-collection', {
      title: '新建智能合集（内联编辑）',
      surface: 'sidebar/smart-collection-inline',
      state: '按当前查询保存智能合集；名称输入框聚焦、行内确认/取消可用',
    }, {
      requireNav: true,
      requireInspector: true,
      minCards: 6,
      check: async () => {
        await expect(input).toHaveValue('最近添加');
      },
    });
    await input.press('Enter');
    await expect(page.getByRole('button', { name: /最近添加/u }).first()).toBeVisible({ timeout: 15_000 });
  });

  await runStep('collection', async () => {
    await page.locator('[data-nav-collection-id]').filter({ hasText: '项目灵感' }).first().click();
    await page.waitForTimeout(900);
    await capture('collection', {
      title: '合集视图',
      surface: 'workspace/collection',
      state: '项目灵感合集虚拟分组；成员为演示 fixture 资产',
    }, {
      requireNav: true,
      requireInspector: true,
      minCards: 3,
      check: async () => {
        await expect(page.getByText(/项目灵感/u).first()).toBeVisible();
      },
    });
  });

  await runStep('collection-actions', async () => {
    const row = page.locator('[data-nav-collection-id]').filter({ hasText: '项目灵感' }).first();
    await row.click({ button: 'right' });
    const menu = page.getByRole('menu', { name: /合集操作/u });
    await expect(menu).toBeVisible({ timeout: 10_000 });
    await capture('collection-actions', {
      title: '合集右键操作菜单',
      surface: 'workspace/collection-context-menu',
      state: '重命名、编辑详情、导出与删除合集结构（不删除资产）',
    }, {
      allowMenu: true,
      keepPointer: true,
      requireNav: true,
      requireInspector: true,
      minCards: 3,
      check: async () => {
        await expect(menu.getByRole('menuitem', { name: /重命名合集/u })).toBeVisible();
      },
    });
    await page.keyboard.press('Escape');
    await showAllAssets();
  });

  await runStep('tag-manager', async () => {
    await page.locator('.ribbon-shell').getByRole('tab', { name: '常用', exact: true }).click();
    await page.locator('.ribbon-shell').getByRole('button', { name: '标签管理', exact: true }).click();
    const workspace = page.getByTestId('tag-management-workspace');
    await expect(workspace).toBeVisible({ timeout: 15_000 });
    await capture('tag-manager', {
      title: '标签管理工作区',
      surface: 'workspace/tag-manager',
      state: '标签列表、重命名、合并与批量操作入口',
    }, {
      requireNav: true,
      requireInspector: false,
      check: async () => {
        await expect(workspace.getByText('概念设计').first()).toBeVisible();
      },
    });
    await page.locator('.ribbon-shell').getByRole('button', { name: '所有资产', exact: true }).click();
    await page.waitForTimeout(600);
  });

  await runStep('import-menu', async () => {
    const ribbon = page.locator('.ribbon-shell');
    await ribbon.getByRole('tab', { name: '常用', exact: true }).click();
    await runtimeScrollToImport();
    await capture('import-menu', {
      title: '导入素材入口（Ribbon 常用页签）',
      surface: 'ribbon/import-commands',
      state: '2.5.4 无窗口内主菜单；导入入口为 导入文件 / 导入文件夹 / 导入链接文件夹 三个命令',
    }, {
      requireNav: true,
      requireInspector: true,
      minCards: 6,
      check: async () => {
        await expect(ribbon.getByRole('button', { name: '导入文件', exact: true })).toBeVisible();
        await expect(ribbon.getByRole('button', { name: '导入文件夹', exact: true })).toBeVisible();
        await expect(ribbon.getByRole('button', { name: '导入链接文件夹', exact: true })).toBeVisible();
      },
    });
  });

  await runStep('import-conflicts', async () => {
    const ribbon = page.locator('.ribbon-shell');
    await ribbon.getByRole('button', { name: '导入文件', exact: true }).click();
    const dialog = page.getByRole('dialog');
    await expect(dialog.first()).toBeVisible({ timeout: 20_000 });
    const title = await dialog.first().innerText();
    await page.waitForTimeout(500);
    await capture('import-conflicts', {
      title: '重复导入冲突处理',
      surface: 'dialog/import-conflicts',
      state: '再次导入同一批 fixture 时的同名/内容重复冲突；处理策略与「记住选择」可见',
    }, {
      allowDialog: true,
      requireNav: false,
      requireInspector: false,
      check: async () => {
        await expect(dialog.first()).toBeVisible();
        if (!/同名|内容重复|冲突/u.test(title)) throw new Error(`冲突对话框文案异常：${title.slice(0, 80)}`);
      },
    });
    const cancel = page.getByRole('button', { name: /取消本次导入/u });
    if (await cancel.isVisible()) await cancel.click();
    // 冲突流可能连续出现第二个对话框（内容重复/同名）；逐个取消直到遮罩清空。
    for (let attempt = 0; attempt < 10; attempt += 1) {
      if ((await page.locator('.dialog-backdrop').count()) === 0) break;
      const cancelButton = page.getByRole('button', { name: /取消本次导入|取消/u }).last();
      if (await cancelButton.isVisible().catch(() => false)) {
        await cancelButton.click({ force: true }).catch(() => undefined);
      } else {
        await page.keyboard.press('Escape');
      }
      await page.waitForTimeout(450);
    }
    if ((await page.locator('.dialog-backdrop').count()) > 0) {
      log('WARN 导入冲突对话框残留，重载渲染进程恢复干净状态');
      await reloadRenderer();
    }
    await page.waitForTimeout(400);
  });

  await runStep('linked-folder', async () => {
    const ribbon = page.locator('.ribbon-shell');
    await ribbon.getByRole('button', { name: '导入链接文件夹', exact: true }).click();
    const row = page.locator('[data-nav-folder-kind="linked"]').first();
    await expect(row).toBeVisible({ timeout: 30_000 });
    await row.scrollIntoViewIfNeeded();
    await page.waitForTimeout(400);
    await row.click({ button: 'right' }).catch(async () => {
      await row.evaluate((element) => {
        element.dispatchEvent(new MouseEvent('contextmenu', { bubbles: true, cancelable: true }));
      });
    });
    const menu = page.getByRole('menu', { name: /文件夹操作/u });
    await expect(menu).toBeVisible({ timeout: 10_000 });
    await capture('linked-folder', {
      title: '链接文件夹（原位引用）',
      surface: 'sidebar/linked-folder',
      state: '链接目录保持原位；右键含链接规则、在浏览器中显示、解除引用与移除',
    }, {
      allowMenu: true,
      keepPointer: true,
      requireNav: true,
      requireInspector: true,
      minCards: 6,
      check: async () => {
        await expect(menu.getByRole('menuitem', { name: /链接规则/u })).toBeVisible();
      },
    });
    await page.keyboard.press('Escape');
  });

  await runStep('search', async () => {
    await page.keyboard.press('Control+f');
    const input = page.getByPlaceholder('搜索', { exact: true });
    await expect(input).toBeVisible({ timeout: 10_000 });
    await input.fill('name:海报 -tag:草图');
    await page.waitForTimeout(1_000);
    await capture('search', {
      title: '字段限定搜索',
      surface: 'workspace/search',
      state: '搜索结果与搜索语法提示；name 字段 + 排除标签，未提交外部请求',
    }, {
      requireNav: true,
      requireInspector: true,
      check: async () => {
        await expect(input).toHaveValue('name:海报 -tag:草图');
      },
    });
    await input.fill('');
    await page.waitForTimeout(500);
    await page.keyboard.press('Escape');
  });

  for (const dimension of ['color', 'tags', 'more']) {
    await runStep(`filter-${dimension}`, async () => {
      const button = page.locator(`.dimension-filter-dim[data-dimension="${dimension}"] > button`).first();
      await button.click();
      const popover = page.locator(`.dimension-filter-popover[data-dimension="${dimension}"]`);
      await expect(popover).toBeVisible({ timeout: 10_000 });
      await page.waitForTimeout(350);
      await capture(`filter-${dimension}`, {
        title: `${dimension === 'color' ? '颜色' : dimension === 'tags' ? '标签' : '更多'}筛选条件`,
        surface: `filters/${dimension}`,
        state: '筛选维度弹出层；包含排除开关与可选项（不修改资源库内容）',
      }, {
        keepPointer: true,
        requireNav: true,
        requireInspector: true,
        check: async () => {
          await expect(popover).toBeVisible();
        },
      });
      await button.click();
      await page.waitForTimeout(350);
    });
  }

  await runStep('filter-summary', async () => {
    const button = page.locator('.dimension-filter-dim[data-dimension="color"] > button').first();
    await button.click();
    const popover = page.locator('.dimension-filter-popover[data-dimension="color"]');
    await expect(popover).toBeVisible({ timeout: 10_000 });
    for (const index of [0, 1, 2]) {
      const swatch = popover.locator('.dimension-color-swatch').nth(index);
      if ((await swatch.count()) === 0) continue;
      await swatch.scrollIntoViewIfNeeded().catch(() => undefined);
      await swatch.click().catch(async () => {
        await swatch.focus().catch(() => undefined);
        await swatch.press('Enter').catch(() => undefined);
      });
      await page.waitForTimeout(700);
      if (await page.locator('.dimension-active-chip').first().isVisible().catch(() => false)) break;
    }
    // 关闭弹出层：优先点该维度的按钮；若仍打开则点空白画布。
    await button.click();
    await page.waitForTimeout(500);
    if (await popover.isVisible().catch(() => false)) {
      await page.mouse.click(300, 900);
      await page.waitForTimeout(500);
    }
    const chips = page.locator('.dimension-filter-chips');
    await expect(chips).toBeVisible({ timeout: 10_000 });
    await capture('filter-summary', {
      title: '生效筛选条件摘要',
      surface: 'workspace/filter-chips',
      state: '已应用的筛选条件以胶囊显示，可单项清除或全部清除',
    }, {
      requireNav: true,
      requireInspector: true,
      check: async () => {
        await expect(page.locator('.dimension-active-chip').first()).toBeVisible();
      },
    });
    const clearAll = page.getByRole('button', { name: '全部清除', exact: true });
    if (await clearAll.isVisible()) await clearAll.click();
    await page.waitForTimeout(500);
  });

  await runStep('trash', async () => {
    await ensureLibraryOpen();
    await showAllAssets();
    // 不用海报设计：它还要在后面的查看器/检查器图里出现。
    const card = page.locator('.asset-card[title="编辑参考.png"]');
    await expect(card).toBeVisible({ timeout: 20_000 });
    await card.click({ button: 'right' }).catch(async () => {
      await card.dispatchEvent('contextmenu');
    });
    await page.getByRole('menuitem', { name: /移入回收站/u }).click();
    await page.waitForTimeout(900);
    await page.locator('.ribbon-shell').getByRole('button', { name: '回收站', exact: true }).click();
    await page.waitForTimeout(900);
    await expect(page.locator('.asset-card').first()).toBeVisible({ timeout: 15_000 });
    await capture('trash', {
      title: '回收站',
      surface: 'workspace/trash',
      state: '已回收素材列表；恢复与永久删除入口不同，清空回收站可用',
    }, {
      requireNav: true,
      requireInspector: true,
      minCards: 1,
      check: async () => {
        await expect(page.getByRole('button', { name: '清空回收站', exact: true })).toBeVisible();
      },
    });
    await showAllAssets();
  });

  await runStep('tools', async () => {
    const tools = page.locator('.workspace-tools-overflow').getByRole('button', { name: '更多工具', exact: true });
    await tools.click();
    const menu = page.locator('.workspace-tools-overflow-menu');
    await expect(menu).toBeVisible({ timeout: 10_000 });
    await capture('tools', {
      title: '更多工作区工具',
      surface: 'workspace/tools-overflow',
      state: '后台任务与自动化脚本入口收纳在「更多工具」菜单',
    }, {
      allowMenu: true,
      keepPointer: true,
      requireNav: true,
      requireInspector: true,
      minCards: 6,
      check: async () => {
        await expect(menu.getByRole('menuitem', { name: '后台任务', exact: true })).toBeVisible();
        await expect(menu.getByRole('menuitem', { name: '自动化脚本', exact: true })).toBeVisible();
      },
    });
    await page.keyboard.press('Escape');
  });

  // ---------------------------------------------------------------- 查看器
  await viewerShot('viewer-image', '海报设计.png', 'viewer/image', '图片查看器', '双击打开；缩放、翻页、悬浮预览与背景控件完整');
  await viewerShot('viewer-video', '场景演示.webm', 'viewer/video', '视频查看器', '双击打开；播放控件与时间轴（本地 fixture 视频）');
  await viewerShot('viewer-audio', '提示音.wav', 'viewer/audio', '音频查看器', '双击打开；波形与播放控件（本地 fixture 音频）');
  await viewerShot('viewer-model', 'cube.obj', 'viewer/model', '3D 模型查看器', '双击打开；三维预览与模型信息（自有 cube fixture）');
  await viewerShot('viewer-pdf', '设计说明.pdf', 'viewer/pdf', 'PDF 查看器', '双击打开；分页与阅读控件（自有 fixture PDF）');
  await viewerShot('floating-image', '海报设计.png', 'viewer/floating-image', '图片查看器（悬浮预览入口）', '图片查看器中的「悬浮预览」按钮；下一张图展示悬浮窗', {
    floating: true,
    floatingName: 'floating-image-window',
    floatingTitle: '图片悬浮预览窗',
    floatingState: '置顶悬浮参考窗；960×640 默认可调整尺寸，按 1920×1080 统一 2x 口径采集',
  });
  await runStep('floating-image-final', async () => {
    // 上面 viewerShot 已拍成 viewer/floating-image + floating-image-window；这里正式产出 floating-image。
    const windowShot = screenshots.find((entry) => entry.file.endsWith('floating-image-window.png'));
    if (!windowShot) throw new Error('缺少悬浮图片窗口截图');
    const target = path.join(output, `${versionPrefix}-floating-image.png`);
    fs.copyFileSync(path.join(output, windowShot.file), target);
    fs.rmSync(path.join(output, windowShot.file));
    windowShot.file = path.basename(target);
    windowShot.title = '图片悬浮预览窗';
    windowShot.surface = 'viewer/floating-image';
    windowShot.sha256 = createHash('sha256').update(fs.readFileSync(target)).digest('hex');
    log('CAPTURED floating-image (renamed from floating-image-window)');
  });
  await viewerShot('floating-pdf', '设计说明.pdf', 'viewer/floating-pdf', 'PDF 查看器（悬浮预览入口）', 'PDF 查看器中的「悬浮预览」按钮；下一张图展示 PDF 悬浮窗', {
    floating: true,
    floatingName: 'floating-pdf-window',
    floatingTitle: 'PDF 悬浮预览窗',
    floatingState: '置顶悬浮 PDF 参考窗；按 1920×1080 统一 2x 口径采集',
  });
  await runStep('floating-pdf-final', async () => {
    const windowShot = screenshots.find((entry) => entry.file.endsWith('floating-pdf-window.png'));
    if (!windowShot) throw new Error('缺少悬浮 PDF 窗口截图');
    const target = path.join(output, `${versionPrefix}-floating-pdf.png`);
    fs.copyFileSync(path.join(output, windowShot.file), target);
    fs.rmSync(path.join(output, windowShot.file));
    windowShot.file = path.basename(target);
    windowShot.title = 'PDF 悬浮预览窗';
    windowShot.surface = 'viewer/floating-pdf';
    windowShot.sha256 = createHash('sha256').update(fs.readFileSync(target)).digest('hex');
    log('CAPTURED floating-pdf (renamed from floating-pdf-window)');
  });

  // ---------------------------------------------------------------- 设置（8 类）
  for (const [name, label] of [
    ['settings-assets', '资产'],
    ['settings-browse', '浏览'],
    ['settings-ai', 'AI'],
    ['settings-mcp', 'MCP'],
    ['settings-sync', '同步'],
    ['settings-plugins', '插件'],
  ]) {
    await runStep(name, async () => {
      const dialog = await openAppSettings(label);
      await dialog.locator('.app-settings-content').evaluate((element) => { element.scrollTop = 0; }).catch(() => undefined);
      await page.waitForTimeout(300);
      await capture(name, {
        title: `通用设置 · ${label}`,
        surface: `settings/${name.replace('settings-', '')}`,
        state: `设置左导航 ${label} 分类页（外部服务未连接，无网络请求）`,
      }, {
        allowDialog: true,
        requireNav: false,
        requireInspector: false,
        check: async () => {
          await expect(dialog.getByRole('tab', { name: label, exact: true })).toHaveAttribute('aria-selected', 'true');
        },
      });
      await closeSettings();
    });
  }

  await runStep('settings-appearance', async () => {
    const dialog = await openAppSettings('外观');
    await dialog.locator('.app-settings-content').evaluate((element) => { element.scrollTop = 0; }).catch(() => undefined);
    await page.waitForTimeout(300);
    await capture('settings-appearance', {
      title: '通用设置 · 外观',
      surface: 'settings/appearance',
      state: '主题、主题预设、对比度、界面字体与字号',
    }, {
      allowDialog: true,
      requireNav: false,
      requireInspector: false,
      check: async () => {
        await expect(dialog.getByRole('tab', { name: '外观', exact: true })).toHaveAttribute('aria-selected', 'true');
      },
    });
  });

  await runStep('settings-appearance-presets', async () => {
    const dialog = page.getByRole('dialog', { name: '通用设置' });
    const trigger = dialog.getByRole('button', { name: '主题预设', exact: true });
    await trigger.scrollIntoViewIfNeeded();
    await trigger.click();
    const listbox = dialog.getByRole('listbox', { name: '主题预设' });
    await expect(listbox).toBeVisible({ timeout: 10_000 });
    const count = await listbox.getByRole('option').count();
    log(`PRESETS ${count}`);
    await capture('settings-appearance-presets', {
      title: '外观 · 主题预设下拉',
      surface: 'settings/appearance/presets',
      state: `主题预设列表展开（实测 ${count} 项）`,
    }, {
      allowDialog: true,
      keepPointer: true,
      requireNav: false,
      requireInspector: false,
      check: async () => {
        await expect(listbox.getByRole('option').first()).toBeVisible();
        if (count < 5) throw new Error(`主题预设数量异常：${count}`);
      },
    });
    await page.keyboard.press('Escape');
    await page.waitForTimeout(300);
  });

  await runStep('settings-appearance-details', async () => {
    const dialog = page.getByRole('dialog', { name: '通用设置' });
    await dialog.locator('.app-settings-content').evaluate((element) => { element.scrollTop = element.scrollHeight; });
    await page.waitForTimeout(500);
    await capture('settings-appearance-details', {
      title: '外观设置 · 下半页',
      surface: 'settings/appearance/details',
      state: '界面字体、字号、模块布局与高级外观选项',
    }, {
      allowDialog: true,
      requireNav: false,
      requireInspector: false,
    });
    await closeSettings();
  });

  // ---------------------------------------------------------------- 系统面板
  await runStep('background-jobs', async () => {
    await page.getByRole('button', { name: /应用菜单/ }).click();
    await page.getByRole('menu', { name: /应用菜单/ }).getByRole('menuitem', { name: '后台任务', exact: true }).click();
    const dialog = page.getByRole('dialog', { name: '后台媒体任务' });
    await expect(dialog).toBeVisible({ timeout: 15_000 });
    await capture('background-jobs', {
      title: '后台任务面板',
      surface: 'dialog/background-jobs',
      state: '媒体/AI/插件任务分组与状态；本次会话历史边界',
    }, {
      allowDialog: true,
      requireNav: false,
      requireInspector: false,
      check: async () => {
        await expect(dialog).toBeVisible();
      },
    });
    await page.keyboard.press('Escape');
    await expect(dialog).toHaveCount(0);
  });

  await runStep('diagnostics', async () => {
    await page.getByRole('button', { name: /应用菜单/ }).click();
    await page.getByRole('menu', { name: /应用菜单/ }).getByRole('menuitem', { name: '查看诊断日志', exact: true }).click();
    const dialog = page.getByRole('dialog', { name: '诊断日志' });
    await expect(dialog).toBeVisible({ timeout: 15_000 });
    await capture('diagnostics', {
      title: '诊断日志',
      surface: 'dialog/diagnostics',
      state: '应用、后台任务与 AI 分析的近期失败记录；敏感信息自动隐藏',
    }, {
      allowDialog: true,
      requireNav: false,
      requireInspector: false,
      check: async () => {
        await expect(dialog).toBeVisible();
      },
    });
    await page.keyboard.press('Escape');
    await expect(dialog).toHaveCount(0);
  });

  await runStep('about-update', async () => {
    await page.getByRole('button', { name: /应用菜单/ }).click();
    await page.getByRole('menu', { name: /应用菜单/ }).getByRole('menuitem', { name: '关于 Super Lib' }).click();
    const dialog = page.getByRole('dialog').filter({ hasText: 'Super Lib' }).first();
    await expect(dialog).toBeVisible({ timeout: 15_000 });
    await capture('about-update', {
      title: '关于与更新',
      surface: 'dialog/about',
      state: '产品名、真实版本号、检查更新与开源信息入口',
    }, {
      allowDialog: true,
      requireNav: false,
      requireInspector: false,
      check: async () => {
        await expect(page.getByRole('dialog').filter({ hasText: `版本 ${expectedVersion}` }).first()).toBeVisible();
      },
    });
    await page.keyboard.press('Escape');
  });

  await runStep('automation-script', async () => {
    const tools = page.locator('.workspace-tools-overflow').getByRole('button', { name: '更多工具', exact: true });
    await tools.click();
    await page.getByRole('menuitem', { name: '自动化脚本', exact: true }).click();
    const dialog = page.getByRole('dialog', { name: '自动化脚本' });
    await expect(dialog).toBeVisible({ timeout: 15_000 });
    await capture('automation-script', {
      title: '自动化脚本',
      surface: 'dialog/automation-script',
      state: '受限脚本编辑与执行；仅可调用受限资产 API，无网络/文件权限',
    }, {
      allowDialog: true,
      requireNav: false,
      requireInspector: false,
      check: async () => {
        await expect(dialog).toBeVisible();
      },
    });
    await page.keyboard.press('Escape');
  });

  await runStep('ai-search', async () => {
    const entry = page.getByRole('button', { name: /AI 查找已分析素材/u }).first();
    await entry.scrollIntoViewIfNeeded();
    await entry.click();
    const dialog = page.locator('#ai-smart-collection-dialog');
    await expect(dialog).toBeVisible({ timeout: 15_000 });
    await capture('ai-search', {
      title: 'AI 素材查找（受限检索）',
      surface: 'dialog/ai-search',
      state: '仅根据已分析素材的名称/标签/描述生成受限检索条件；未提交外部请求',
    }, {
      allowDialog: true,
      requireNav: false,
      requireInspector: false,
      check: async () => {
        await expect(dialog).toBeVisible();
      },
    });
    await page.keyboard.press('Escape');
  });

  // ---------------------------------------------------------------- 资源库设置
  for (const [name, tabId, label] of [
    ['library-general', 'general', '基本信息'],
    ['library-ignore', 'ignore', '忽略规则'],
    ['library-sync', 'sync', '同步'],
  ]) {
    await runStep(name, async () => {
      const ribbon = page.locator('.ribbon-shell');
      await ribbon.getByRole('tab', { name: '资源库', exact: true }).click();
      await ribbon.getByRole('button', { name: '资源库设置', exact: true }).click();
      const dialog = page.getByRole('dialog', { name: '资源库设置' });
      await expect(dialog).toBeVisible({ timeout: 15_000 });
      await page.locator(`#library-settings-tab-${tabId}`).click();
      await page.waitForTimeout(400);
      await capture(name, {
        title: `资源库设置 · ${label}`,
        surface: `library-settings/${tabId}`,
        state: `当前演示资源库的 ${label} 设置（隔离 fixture 库，未连接外部服务）`,
      }, {
        allowDialog: true,
        requireNav: false,
        requireInspector: false,
        check: async () => {
          await expect(page.locator(`#library-settings-tab-${tabId}`)).toHaveAttribute('aria-selected', 'true');
        },
      });
      await page.keyboard.press('Escape');
      await expect(dialog).toHaveCount(0);
    });
  }

  // ---------------------------------------------------------------- 索引（有库）
  await runStep('index-one', async () => {
    const index = await openLibraryIndexFromRibbon();
    const row = index.locator('.library-index-row-button[data-library-path]').first();
    await expect(row).toBeVisible({ timeout: 15_000 });
    await capture('index-one', {
      title: '资源库索引（单库）',
      surface: 'library-index/one-library',
      state: '一个资源库记录，当前库箭头与磁盘状态标记可见；底栏真实版本号',
    }, {
      requireNav: false,
      requireInspector: false,
      check: async () => {
        await expect(index.locator('.library-index-current-arrow')).toBeVisible();
        await expect(index.locator('.library-index-footer')).toContainText(expectedVersion);
      },
    });
  });

  await runStep('index-tree', async () => {
    const index = page.getByTestId('library-index-page');
    const row = index.locator('.library-index-row-button[data-library-path]').first();
    await row.click();
    await expect
      .poll(() => index.locator('.library-index-tree-row').count(), { timeout: 20_000 })
      .toBeGreaterThan(0);
    await capture('index-tree', {
      title: '资源库索引 · 展开目录层级',
      surface: 'library-index/tree',
      state: '单击资源库行展开目录层级（2.5.4 首次只展开一级目录）',
    }, {
      requireNav: false,
      requireInspector: false,
      check: async () => {
        await expect(index.locator('.library-index-tree-row').first()).toBeVisible();
      },
    });
  });

  await runStep('index-menu', async () => {
    const index = page.getByTestId('library-index-page');
    const row = index.locator('.library-index-row-button[data-library-path]').first();
    await row.click({ button: 'right' });
    const menu = page.getByRole('menu', { name: '资源库操作菜单' });
    await expect(menu).toBeVisible({ timeout: 10_000 });
    await capture('index-menu', {
      title: '资源库索引 · 右键操作菜单',
      surface: 'library-index/context-menu',
      state: '复制仓库 ID、重命名、移动、显示文件夹、从列表移除、从硬盘删除（常态标红）',
    }, {
      allowMenu: true,
      keepPointer: true,
      requireNav: false,
      requireInspector: false,
      check: async () => {
        const danger = menu.getByRole('menuitem', { name: /从硬盘删除资源库/u });
        await expect(danger).toBeVisible();
        const color = await danger.evaluate((element) => getComputedStyle(element).color);
        if (!/rgb\(2[0-9]{2},/.test(color) && !/rgb\(21[0-9],/.test(color)) {
          throw new Error(`「从硬盘删除资源库」未呈危险色：${color}`);
        }
      },
    });
    await page.keyboard.press('Escape');
    await expect(menu).toHaveCount(0);
    await reopenLibraryFromIndex();
  });

  // ---------------------------------------------------------------- 2.5.4 新增界面
  await runStep('remove-library-confirm', async () => {
    const ribbon = page.locator('.ribbon-shell');
    await ribbon.getByRole('tab', { name: '资源库', exact: true }).click();
    await ribbon.getByRole('button', { name: '移除资源库', exact: true }).click();
    const dialog = page.getByRole('dialog', { name: '从最近列表移除资源库？' });
    await expect(dialog).toBeVisible({ timeout: 15_000 });
    await capture('remove-library-confirm', {
      title: '移除资源库确认对话框',
      surface: 'dialog/remove-library-confirm',
      state: '确认关闭并从最近列表移除；明确提示磁盘文件不会被删除',
    }, {
      allowDialog: true,
      requireNav: false,
      requireInspector: false,
      check: async () => {
        await expect(dialog).toContainText('磁盘上的文件不会被删除');
        await expect(dialog.getByRole('button', { name: '取消', exact: true })).toBeVisible();
      },
    });
    await dialog.getByRole('button', { name: '取消', exact: true }).click();
    await expect(dialog).toHaveCount(0);
  });

  await runStep('empty-workspace', async () => {
    const closeButton = page.locator('.workspace-tabs').getByRole('button', { name: '关闭工作区', exact: true }).first();
    await closeButton.click();
    const empty = page.getByTestId('empty-workspace-page');
    await expect(empty).toBeVisible({ timeout: 20_000 });
    await page.waitForTimeout(500);
    await capture('empty-workspace', {
      title: '空白工作区欢迎页',
      surface: 'workspace/empty',
      state: '关闭最后一个工作区后的空白欢迎页；「新建工作区」胶囊与「从左侧树目录访问」提示',
    }, {
      requireNav: false,
      requireInspector: false,
      check: async () => {
        await expect(page.getByText('从左侧树目录访问')).toBeVisible();
        await expect(page.getByRole('button', { name: '新建工作区', exact: true })).toBeVisible();
      },
    });
    await page.getByRole('button', { name: '新建工作区', exact: true }).click();
    await expect(page.locator('.asset-card').first()).toBeVisible({ timeout: 30_000 });
  });

  // ---------------------------------------------------------------- Solarized 暗色（2.5.5 修正）
  await runStep('theme-solarized', async () => {
    await page.evaluate(() => {
      localStorage.setItem(
        'superApi.theme-profile.v3',
        JSON.stringify({ version: 3, preset: 'solarized', overrides: {} }),
      );
    });
    await page.reload();
    await page.waitForLoadState('domcontentloaded');
    await installCaptureStyles();
    await expect(page.locator('.ribbon-shell')).toBeVisible({ timeout: 45_000 });
    await expect(page.locator('.navigation-pane')).toBeVisible({ timeout: 30_000 });
    await showAllAssets();
    await page.waitForTimeout(1_200);
    await capture('theme-solarized', {
      title: 'Solarized（日光）暗色工作区',
      surface: 'theme/solarized-dark',
      state: '预设 Solarized 的暗色变体；表面为经典 base03/base02 阶梯，2.5.5 修正后无异常幽蓝',
    }, {
      requireNav: true,
      requireInspector: true,
      minCards: 6,
      check: async () => {
        const preset = await page.evaluate(() => localStorage.getItem('superApi.theme-profile.v3'));
        if (!preset || !preset.includes('solarized')) throw new Error(`预设未切到 solarized：${preset}`);
      },
    });
    // 还原新默认外观，避免影响后续步骤
    await page.evaluate((appearance) => {
      localStorage.setItem(
        'superApi.theme-profile.v3',
        JSON.stringify({ version: 3, preset: appearance.preset, overrides: {} }),
      );
    }, DEFAULT_APPEARANCE);
    await page.reload();
    await page.waitForLoadState('domcontentloaded');
    await installCaptureStyles();
    await page.waitForTimeout(1_000);
  });

  // ---------------------------------------------------------------- 亮色主题
  await runStep('theme-light', async () => {
    await forceTheme('light');
    await expect(page.locator('.ribbon-shell')).toBeVisible({ timeout: 45_000 });
    await expect(page.locator('.navigation-pane')).toBeVisible({ timeout: 30_000 });
    await showAllAssets();
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'light');
    await capture('theme-light', {
      title: '亮色主题工作区',
      surface: 'workspace/light-theme',
      state: '同一资源库切到亮色主题；Ribbon、侧栏、画布与检查器完整',
    }, {
      requireNav: true,
      requireInspector: true,
      minCards: 6,
      check: async () => {
        await expect(page.locator('html')).toHaveAttribute('data-theme', 'light');
      },
    });
  });
}

async function runtimeScrollToImport() {
  await page.evaluate(() => {
    const scroller = document.querySelector('.ribbon-tier2-scroll');
    if (scroller) scroller.scrollLeft = 180;
  });
  await page.waitForTimeout(300);
}

// ---------------------------------------------------------------------------
// 交付物
// ---------------------------------------------------------------------------

function writeManifest() {
  const capturedNames = new Set(
    screenshots.map((entry) => entry.file.replace(`${versionPrefix}-`, '').replace(/\.png$/u, '')),
  );
  const notCaptured = EXPECTED.filter((name) => !capturedNames.has(name));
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
      linkedFixture: linkedFolder,
      libraryDisplayName,
      note: '全部写入隔离 userData 与自建 fixture 库；未打开用户真实资源库，未读取 %APPDATA%\\Super。',
    },
    fixtureOwnership:
      'Generated illustrations (SVG→PNG via sharp), self-made WAV/PDF/video and repository-owned model fixtures; no third-party or personal media.',
    externalServices:
      'No AI provider, WebDAV server, MCP credential or third-party plugin connected; no network requests.',
    privacy:
      'Fixture paths live under C:\\Users\\Public; screenshots contain no user name, no real library name and no private assets.',
    floatingPreviewNote:
      '悬浮预览窗默认为 960×640 且可调整尺寸；为与主窗口统一 2x 口径，采集前调整为 1920×1080，落图同为 3840×2160。',
    recaptureNote: `本次采集对应版本 ${expectedVersion}；后续版本以 --version/--out/--work 一条命令重拍。`,
    rerunExample:
      'node scripts/docs/capture-ui-shots.mjs --version=<x.y.z> --out=docs/assets/ui/live-<x.y.z> --work=C:\\Users\\Public\\SuperCapture<xyz> --logs=docs/qa/capture-<x.y.z>',
    expected: EXPECTED.map((name) => `${versionPrefix}-${name}.png`),
    notCaptured: notCaptured.map((name) => `${versionPrefix}-${name}.png`),
    screenshots,
    failures: failures.map((failure) => ({ step: failure.step, error: failure.error })),
  };
  const file = path.join(output, 'manifest.json');
  fs.writeFileSync(file, JSON.stringify(manifest, null, 2) + '\n');
  log(`MANIFEST ${relative(file)} screenshots=${screenshots.length} failures=${failures.length} notCaptured=${notCaptured.length}`);
  return manifest;
}

function writeShotsDoc(manifest) {
  const lines = [];
  lines.push(`# Super Lib ${expectedVersion} 真实界面截图清单（SHOTS）`);
  lines.push('');
  lines.push(`本文件由 \`scripts/docs/capture-ui-shots.mjs\` 生成。运行体：\`${manifest.executable}\`（ProductVersion ${expectedVersion}，sha256 \`${executableSha256}\`）。`);
  lines.push('');
  lines.push(`- 采集时间：${capturedAt}`);
  lines.push('- 采集模式：打包版 Electron + 2x DPR（`--force-device-scale-factor=2`）');
  lines.push(`- 窗口内容区：${viewport.width}×${viewport.height} CSS px，devicePixelRatio=${viewport.dpr}`);
  lines.push(`- 原始落图：${expectedPixels.width}×${expectedPixels.height}；入库前按 Lanczos 下采样到 ${TARGET_PIXELS.width}×${TARGET_PIXELS.height}`);
  lines.push(`- 命令带宽度：${CAPTURE_CSS.width}px 窗口下上侧边栏不溢出，截图不带自动隐藏的横向滚动条`);
  lines.push(`- 隔离库：\`${libraryPath}\`（路径只出现在 C:\\Users\\Public 下）`);
  lines.push(`- 悬浮预览窗：默认为 960×640 的可调整窗口，采集前调整为 ${CAPTURE_CSS.width}×${CAPTURE_CSS.height}，与主窗口同口径`);
  lines.push(`- 默认外观：dark + ${DEFAULT_APPEARANCE.preset} 预设（2.5.5 起的默认配色）`);
  lines.push('');
  lines.push(`## 已拍（${screenshots.length} / ${manifest.expected.length} 张）`);
  lines.push('');
  lines.push('| 文件 | 界面 | 界面状态与操作前提 | 实测像素 |');
  lines.push('| --- | --- | --- | --- |');
  for (const entry of screenshots) {
    lines.push(`| ${entry.file} | ${entry.surface} | ${entry.title}；${entry.state} | ${entry.width}×${entry.height} |`);
  }
  if (screenshots.length === 0) lines.push('| （本次未拍摄） | - | - | - |');
  lines.push('');
  if (manifest.notCaptured.length > 0) {
    lines.push('## 未拍到');
    lines.push('');
    for (const file of manifest.notCaptured) lines.push(`- \`${file}\``);
    lines.push('');
  }
  if (failures.length > 0) {
    lines.push('## 失败项（原始错误）');
    lines.push('');
    for (const failure of failures) {
      lines.push(`- \`${failure.step}\`：${String(failure.error).split('\n')[0]}`);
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
    '本目录由 `scripts/docs/capture-ui-shots.mjs` 生成，用于文档配图与发布证据。',
    '',
    '## 运行体',
    '',
    `- 可执行文件：\`${manifest.executable}\`（打包版）`,
    `- 版本断言：\`app.getVersion() === "${expectedVersion}"\` 且 \`app.isPackaged === true\`，否则脚本拒绝拍摄并非 0 退出`,
    `- 运行体 sha256：\`${executableSha256}\``,
    '',
    '## 拍摄口径',
    '',
    '- 2x 采集：Chromium `--force-device-scale-factor=2`，窗口内容区 2560×1440 CSS px（命令带完整放下，不出现横向滚动条）',
    `- 原始落图 ${expectedPixels.width}×${expectedPixels.height}，按 Lanczos 下采样到 ${TARGET_PIXELS.width}×${TARGET_PIXELS.height} 入库（每张由 sharp 实测校验，sha256 记入 manifest.json）`,
    `- 悬浮预览窗默认为 960×640 的可调整窗口，采集前调整为 ${CAPTURE_CSS.width}×${CAPTURE_CSS.height}，与主窗口同口径`,
    `- 默认外观：dark + ${DEFAULT_APPEARANCE.preset} 预设（2.5.5 起的默认配色），采集前显式固定并断言`,
    '- 截图前 DOM 自检：无 toast、无意外弹窗/右键菜单、无 hover 提示、无布局切换遮罩；侧栏/检查器/画布完整性断言',
    '- 隔离：独立 userData + 自建 fixture 库，库名固定为「演示资源库」，位于 `C:\\Users\\Public\\SuperCapture<版本数字>` 下',
    '- 隐私：图中不出现用户名、真实库名、私人素材；自检扫描 DOM 文本中的 `Administrator` / `AppData` 等标识',
    '',
    '## 重拍（后续版本）',
    '',
    '```powershell',
    'node scripts/docs/capture-ui-shots.mjs --version=<x.y.z> --out=docs/assets/ui/live-<x.y.z> --work=C:\\Users\\Public\\SuperCapture<xyz> --logs=docs/qa/capture-<x.y.z>',
    '```',
    '',
    '可选参数：`--exe`、`--only=index-empty,workspace`、`--reuse`、`--keep-work`。',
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
    const out = execFileSync('powershell.exe', ['-NoProfile', '-NonInteractive', '-Command', script], { encoding: 'utf8' });
    log(`OWNED_PROCESSES_LEFT ${out.trim()}`);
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
  if (!/^SuperCapture\d+$/u.test(path.basename(work))) {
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