# Super Lib 2.5.3 界面实拍证据

本目录是 **已发布 2.5.3 打包版**的真实界面截图证据，由参数化脚本
`scripts/docs/capture-features-253.mjs` 采集。本轮按 Lead 的成本约束只尝试 12 张高风险验证图，
其余 48 张标记为 deferred，留给 2.5.4 重拍。

## 运行体与断言

| 项目 | 实测值 |
| --- | --- |
| 可执行文件 | `out/Super-win32-x64/Super.exe`（打包版） |
| 版本断言 | `app.getVersion() === "2.5.3"` **且** `app.isPackaged === true`，否则拒绝拍摄、非 0 退出 |
| 版本断言证据 | 索引图底栏实际渲染 `v2.5.3`（界面内的真实版本号） |
| exe SHA-256 | `de423175793e21e5f68f84a485c84f80e67ae5e460a71ed5aa3432e0eae49f2e` |
| 隔离断言 | `app.getPath('userData')` 必须等于 `C:\Users\Public\SuperCapture253\profile` |

> 版本断言有两层：主进程 `app.getVersion()` 与界面上真实渲染的版本号。
> 后者可见于 `2.5.3-index-empty.png` 底栏。

## 一、可用参数与命令

脚本完全参数化，2.5.4 打包完成后无需改代码即可重跑。

### 参数

| 参数 | 环境变量 | 默认值 | 说明 |
| --- | --- | --- | --- |
| `--exe=<path>` | `SUPER_CAPTURE_EXE` | `out/Super-win32-x64/Super.exe` | 打包版可执行文件 |
| `--version=<x.y.z>` | `SUPER_CAPTURE_VERSION` | `2.5.3` | 期望版本，参与启动断言与文件名前缀 |
| `--out=<dir>` | `SUPER_CAPTURE_OUT` | `docs/assets/ui/live-<version>` | 输出目录（图片 + manifest/SHOTS/README） |
| `--work=<dir>` | `SUPER_CAPTURE_WORK` | `C:\Users\Public\SuperCapture<版本数字>` | 隔离工作根目录（userData + fixtures + fixture 库） |
| `--logs=<dir>` | `SUPER_CAPTURE_LOGS` | `docs/qa/capture-<version>` | 运行日志目录 |
| `--only=a,b` | `SUPER_CAPTURE_ONLY` | （空 = 全部） | 只拍指定图；仍会完成必要的前置建库流程 |
| `--reuse` | — | 关 | 复用上一次的隔离 profile 与 fixture 库，不重建库 |
| `--keep-work` | — | 关 | 结束后保留隔离工作目录（默认清理，仅清理本脚本命名的目录） |

### 常用命令

```powershell
# 本轮 2.5.3 的 12 张验证图（默认参数即可）
node scripts/docs/capture-features-253.mjs

# 只拍某几张（快速冒烟）
node scripts/docs/capture-features-253.mjs --only=index-empty,ribbon-home

# 复用隔离库重复拍、且保留现场
node scripts/docs/capture-features-253.mjs --reuse --keep-work
```

## 二、本次仅 2 张成功图的原因

已拍成功：`2.5.3-index-empty.png`、`2.5.3-ribbon-home.png`（均 3840×2160，自检全过）。

10 张全部失败于同一个 **2.5.3 打包版的真实界面缺陷**（不是选择器问题）：

- 点击「折叠功能区」折叠 Ribbon 后，`[data-testid="layout-transition-overlay"]` 的
  「正在切换布局…」遮罩一直保持 `is-active`；脚本轮询等待 **8000ms** 仍未消失，
  失败截图与 DOM 快照中都能看到该遮罩。
- 遮罩是纯视觉层、不拦截指针（品牌菜单/查看器/设置弹窗都能打开），但按截图纪律
  「不得把遮挡拍进去」，脚本在自检处拒绝拍摄；随后因折叠步骤未收尾（未展开回原状），
  Ribbon 保持折叠，又连锁导致第二层命令点击失败。
- 工作区里未提交的 2.5.4 源码 `src/renderer/use-layout-transition.ts` 文件头已写明
  「2.5.4：修复『正在切换布局…』偶发常驻」，与本轮实测互相印证。

完整证据（截图 + DOM 快照 + 日志 + 失败原文）见
`docs/qa/capture-2.5.3/layout-transition-overlay-stuck-2.5.3.md`；
`manifest.json` 的 `failures` 保留每一步的原始报错文本，`knownDefects` 汇总该缺陷。

另有一步非截图项失败：`seed-organization` 调用 `createSmartCollection` 返回
`INVALID_IMPORT_DECISION`（只影响侧栏播种，不影响已拍 2 张）。

## 三、2.5.4 重拍前需要确认的前置条件

1. **遮罩必须自行消失**：打开资源库 → 折叠 Ribbon → 展开 Ribbon → 等 2 秒，
   画面不得残留「正在切换布局…」；切换模块、改窗口尺寸同理。
   脚本每张图前都会轮询该遮罩（最多 8s），2.5.4 修复到位时这一步会自然通过。
2. **若仍偶发常驻**：按实际状态记录为新失败项（`manifest.failures`），不要用隐藏元素、
   裁剪或改 CSS 绕过；必要时把 2.5.4 的实测行为补进
   `docs/qa/capture-2.5.4/layout-transition-overlay-*.md`。
3. **修正播种调用**：`createSmartCollection` 需改用界面内「新建智能合集」或修正参数，
   否则侧栏智能合集区仍为空（不影响资产与文件夹截图）。
4. 重拍命令（打成 2.5.4 安装包后一条命令；版本、输出目录、工作目录一起换）：

```powershell
node scripts/docs/capture-features-253.mjs --version=2.5.4 --out=docs/assets/ui/live-2.5.4 --work=C:\Users\Public\SuperCapture254 --logs=docs/qa/capture-2.5.4
```

> 说明：打包版**故意不信任**开发期的 `SUPER_E2E_*` 路径钩子
> （`src/main/index.ts` 的 `isE2e: () => !app.isPackaged && SUPER_E2E === "1"`）。
> 脚本按仓库自己的 `tests/e2e/quick-start.test.ts:40` 同样做法，只在主进程内替换
> 「文件/目录选择结果」，不伪造任何界面状态；`SUPER_E2E_*` 环境变量仍按任务要求全部传入。

## 像素与采集口径

- 2x 采集：Chromium `--force-device-scale-factor=2`；`BrowserWindow` 内容区校准到
  **1920×1080 CSS px**，并断言 `devicePixelRatio === 2`。
- 落地 PNG：**3840×2160**（两张均实测一致；每张宽高、sha256、采集模式都记入
  `manifest.json` 的 `screenshots`）。
- 截图前 DOM 自检：无 toast、无意外弹窗/右键菜单、无 hover 提示、无布局切换遮罩；
  侧栏/检查器/画布完整性断言；不裁剪、不用旧图、不拼接。

## 隐私与隔离

- 只使用独立 userData（`C:\Users\Public\SuperCapture253\profile`）与自建 fixture 库
  （`…\library\演示资源库`）；**不打开、不读取、不写入用户的真实资源库**，也不读
  `%APPDATA%\Super`。
- 6 张演示素材由脚本即时生成（SVG→PNG，自有版权），界面内不出现用户名、真实库名或私人素材；
  自检会扫描 DOM 文本中的 `Administrator`、`AppData` 等标识，命中即失败。
- 运行结束后脚本会清理自己创建的隔离目录，并报告由本 exe 启动的残留进程数（本轮为 0）。

## 其他

- `SHOTS.md`：逐图说明、10 项失败原因、48 张 deferred 清单。
- `manifest.json`：机器可读清单（含 `deferred`、`failures`、`knownDefects`、`pixelVerification`、
  `rerunPrecondition`）。
- 本目录图集仅对应 **2.5.3**；2.5.4 发布后需按上面的命令重拍。