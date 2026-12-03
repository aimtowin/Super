# Super Lib 2.5.4 文档、截图与验收证据重做计划

> 状态：等待 2.5.4 发布后执行。基线：2.5.4（未发布）；当前仓库 HEAD `88c0010`（2.5.3 发布后的文档同步提交）。
> 起因：仓库文档在 2.3.17 → 2.5.3 之间累积了四层残留（旧截图、旧导航路径、旧版本指针、互相矛盾的验收数字）。2.5.4 是界面术语与交互收尾版，适合作为一次性重做的事实基线。

## 0. 协调边界（重要）

> 审计（[documentation-audit-2.5.3.md](../reference/documentation-audit-2.5.3.md)）提出三条待决边界，Lead 决策如下：
> 1. **`docs/qa/` 入库范围**：原始日志（`*.log`）与证据截图（`evidence/`）不进版本库，`.gitignore` 已排除；公开文档改为链接 `docs/qa/README.md` 与 `docs/qa/superlib-2.5.3/README.md` 两份说明页，并由 `docs/releases/v2.5.3-validation.md` 承载可发布结论。已同步修正 `2.5.x-overview.md` 的引用。
> 2. **`live-2.5.3/README.md` 三处前置链接**：目录与 README 已由截图管线产出，链接成立。
> 3. **`v2.5.3.md` 与验证记录的矛盾**：已按验证记录修正 flaky 与桌面副本两处表述。

同一工作区存在另一条并行会话，负责 2.5.4 的源码与发布。为避免互相覆盖，按以下规则分工：

| 区域 | 归属 | 说明 |
| --- | --- | --- |
| `src/**`、`tests/**`、`package.json` | 并行会话 | 本任务只读，不改代码、不打包 |
| `docs/releases/v2.5.4*.md`、`docs/releases/2.5.x-announcement.md` | 并行会话 | 本任务只消费其结论 |
| `docs/releases/2.5.x-overview.md` | 共享，先到先改 | 改动前在任务板登记 |
| `README.md`、`README.en.md`、`docs/README.md` | 本任务 | 2.5.4 发布后整体重写 |
| `docs/user-guide/**` | 本任务 | 中英双语重写 |
| `docs/assets/ui/live-2.5.4/**` | 本任务 | 新截图集 |
| `scripts/docs/capture-features-*.mjs` | 本任务 | 截图管线 |
| `docs/qa/**`、`docs/reference/documentation-audit-2.5.4.md` | 本任务 | 证据与审计 |

## 1. 验收标准

1. **可复现**：一条命令重新生成整套配图，脚本带版本断言（非目标版本直接退出非 0）。
2. **路径为真**：文档里每一条「入口 → 操作 → 结果」都能在 2.5.4 打包版上走通；不再出现「主菜单」「左下角资源库卡片」等 2.5.x 已移除的路径。
3. **双语一致**：中文页与英文页一一对应，标题层级与关键参数（版本号、尺寸、档位）一致。
4. **历史不冒充**：`plans/`、`architecture/`、`reference/ORIGINS*`、历史 release 记录保留原样，并在索引与页首标注「历史快照」。
5. **四道门禁通过**：断链、配图完整性、当前版本声明唯一、无本机绝对路径泄漏。
6. **体积可控**：新增截图总量目标 ≤ 40 MB，单张 ≤ 700 KB（2x 采集后优化入库）。

## 2. 信息架构

### 2.1 根层

| 文件 | 处置 | 要点 |
| --- | --- | --- |
| `README.md` / `README.en.md` | 重写 | 2.5.4 标题；首屏用新界面实拍；安装、功能概览、外观、文档索引、构建边界 |
| `docs/README.md` | 重写 | 六类导航：开始使用 / 界面与操作 / 功能 / 外观 / 进阶与扩展 / 历史与证据 |

### 2.2 使用手册（`docs/user-guide/`，中英各一份）

> 依据 [2.5.3 审计](../reference/documentation-audit-2.5.3.md)：现有 26 篇需全量重写、13 篇需定向修订、134 篇只需加「历史快照」标注；`features.md` 现 547 行 / 73 图，应拆分为专题页 + 一份 ≤120 行的功能地图。

| 页面 | 处置 | 内容 |
| --- | --- | --- |
| `README.md` | 重写 | 手册首页：四条主线入口 + 界面速览图 |
| `interface.md` | **新建** | 界面导览：Ribbon 三层、折叠、品牌菜单七分类、库胶囊、Esc 规则、悬浮提示、快捷键 |
| `library-index.md` | **新建** | 索引浮窗：单击展开/双击进入、目录树只读预览、右键六项、安全删除、WebDAV 引导、自动退出当前库 |
| `settings-center.md` | **新建** | 设置中心七个分类逐页速查 + 拓展设置 |
| `themes-and-contrast.md` | **不新建，并入 `appearance.md`** | 13 套预设、0–100 对比度、三色种子、字号 6 档、壁纸/透明度/阴影/亚克力。保留原文件名，避免无谓改名与断链 |
| `background-jobs.md` | **新建** | 扫描/缩略图/媒体/AI 队列、诊断日志入口（入口已三次搬迁） |
| `keyboard-shortcuts.md` | **新建** | 快捷键总表；Ribbon 已改为悬浮详解，不再把快捷键印在按钮上 |
| `quick-start.md` | 重写 | 下载安装 → 创建库 → 导入 → 认识界面 → 可选配置，全部走 2.5.4 真实入口 |
| `basics.md` | 重写（瘦身） | 库、导入、组织、浏览、查看器、文件操作；外观/设置/同步迁出 |
| `search-and-filters.md` | 重写 | 吸收 `features.md` 的 10 张筛选图，成为筛选主题唯一出处 |
| `viewers.md` | **新建** | 图片/视频/音频/3D/PDF/文本/HTML 查看器与浮窗预览（从 features 与 basics 合并，只写一处） |
| `ai.md` | 重写 | 入口改为品牌菜单 → 设置 → AI |
| `sync.md` | 重写 | 品牌菜单 → 设置 → 同步；补 WebDAV 四步指导 |
| `plugins.md` | 重写（不改名） | 术语跟随 2.5.4 定稿（统一为「插件」）；三渠道安装（本地 / GitHub / 服务器）。改名会引入断链，且 2.5.4 定稿「插件」后原文件名更贴切 |
| `automation.md` | 重写 | 脚本 Console 与 MCP 设置入口更新 |
| `troubleshooting.md` | 重写 | 诊断日志改品牌菜单入口；后台任务路径更新 |
| `installation.md` | 重写 | 2.5.4 制品、增量链、2.3.21 及更早需全量一次 |
| `features.md` | 重写为地图 | ≤120 行、0 张图：功能分类 + 一句话 + 链接；旧历史章节移入对应 release 记录 |
| `appendix/browser-extension.md` | 迁移 | 低频场景，移入手册附录 |

英文侧与上表一一对应（`X.en.md`），采用同一组截图与参数；`features.en.md` 为英文功能地图，指向中文图文页。

### 2.3 进阶与历史

- `docs/manual/**`：只更新失效导航与版本号，不重写 API 内容；保留「开发态接口」边界。
- `docs/releases/**`：新增 `v2.5.4.md` 与 `v2.5.4-validation.md`；2.5.3 及更早记录保持不变。
- `docs/plans/**`、`docs/architecture/**`、`docs/reference/ORIGINS_AND_TECHNICAL_HISTORY.md`、`docs/POST_DEVELOPMENT_DECISIONS.md`、`docs/DEVELOPMENT_STORY*.md`：保留，索引标注「历史快照，不代表当前界面」。
- `docs/reference/known-issues-*.md`：保留并在页首标注适用版本区间。

## 3. 配图规范

- **运行体**：2.5.4 打包版 `out/Super-win32-x64/Super.exe`，启动后断言 `app.getVersion() === 目标版本` 且 `app.isPackaged`。
- **分辨率**：`--force-device-scale-factor=2`、窗口 1920×1080，落地 3840×2160；入库前用无损压缩优化体积。
- **隔离**：独立 `SUPER_E2E_USER_DATA_PATH`；fixture 库位于 `C:\Users\Public\SuperCapture<version>\`；不出现 `Administrator` 等个人标识；不打开真实资源库。
- **成图要求**：无 toast、无弹窗遮挡、侧栏完整；拍摄前做 DOM 断言；不允许裁剪掩盖。
- **命名**：`2.5.4-<surface>.png`，同一界面多状态用 `-<state>` 后缀。
- **清单**：`manifest.json`（文件、界面、状态、尺寸、SHA-256、采集模式）+ `SHOTS.md`（中文说明每张图的入口与前提）+ `README.md`（拍摄口径、运行体哈希、版本断言）。

必须覆盖的界面集合（与 2.5.3 集保持一致，便于对比）：

1. 外壳：三页签、折叠态、品牌菜单、库胶囊、悬浮提示
2. 资源库索引：空、单库、展开目录、右键菜单、品牌空页
3. 引导：四步上手、WebDAV 配置指导
4. 设置中心：常规、资产、外观（含预设下拉/对比度/三色种子/高级分项）、浏览、AI、MCP、同步、插件（拓展设置）
5. 工作区：总览、网格、属性面板、资产右键、文件夹右键与图标、标签、合集、智能合集、导入菜单与冲突、链接目录、搜索、筛选系列、回收站、工具菜单
6. 查看器：图片、视频、音频、3D、PDF、图片浮窗、PDF 浮窗
7. 系统：后台任务、诊断日志、关于与更新、自动化脚本、AI 查找、资源库设置/忽略规则/云同步
8. 主题：至少 dark/light 各一张关键页 + 一张跨预设对比图

## 4. 双语

- 中文为源语言；英文页按同一 IA 重写，不做逐句直译，保留同一组截图与参数。
- `features.md` 的英文版采用「英文目录 + 精简说明 + 指向中文图文页」的形式，避免维护两份 500 行长页；若后续要求完整英译，再单独立项。
- 双语配对检查纳入门禁：每页顶部互相链接，标题层级数量一致。

## 5. 执行顺序

| 阶段 | 产出 | 验收 |
| --- | --- | --- |
| P0 审计 | `docs/reference/documentation-audit-2.5.4.md` | 每条问题带 file:line；含分类与 IA 建议 |
| P1 事实链 | `v2.5.4-validation.md`、总览纠错、QA 证据组织 | 数字可追溯；无未核实结论 |
| P2 截图 | 新图集 + manifest + SHOTS | 脚本重跑一致；逐张无遮挡/无隐私 |
| P3 重写 | 根 README、docs/README、user-guide 双语 26 页 | 每条路径实机验证；双语互链 |
| P4 门禁 | `scripts/docs/audit-docs.mjs` 扩展 + 看图 | 四道门禁 exit 0；体积达标 |

## 6. 门禁设计（P4）

在现有 `scripts/docs/audit-docs.mjs` 上增加：

1. **链接**：所有 Markdown 相对链接与图片目标存在。
2. **配图**：`live-<version>` 目录下每张图被至少一处引用；manifest 尺寸与文件一致；宽 ≥ 2560。
3. **版本一致**：README、docs/README、user-guide 首页声明的当前版本必须一致，且等于 `package.json`。
4. **泄漏**：仓库内 Markdown 与新增图片清单中不得出现 `C:\Users\<用户名>`、token、密钥形态文本。
5. **双语**：`X.md` 存在时 `X.en.md` 必须存在并互链（`features.md` 除外，按第 4 节处理）。

## 7. 风险

| 风险 | 处理 |
| --- | --- |
| 2.5.4 发布前 UI 文案继续变动 | 截图在发布后执行；脚本参数化，一条命令重拍 |
| 与并行会话写同一文件 | 第 0 节分工；共享文件先登记后改 |
| 2x 图片体积膨胀 | 采集后压缩，单张 ≤700 KB、总量 ≤40 MB；超限时对非关键页降采样到 2560 宽 |
| 2.5.4 改术语（拓展 → 插件） | 文档与截图同时对齐；历史记录不改写 |
| 真实库隐私 | 只用 fixture 库；禁止出现个人路径与私人素材 |

## 8. 执行结果（2026-12-03 完成）

| 阶段 | 结果 |
| --- | --- |
| P0 审计 | `docs/reference/documentation-audit-2.5.3.md`（771 行）：版本漂移 29 篇、失效导航 43 条、断链 100 处、旧图引用 118 次、必须重写 26 篇、处置表 35 条 |
| P1 事实链 | 新增 `v2.5.3-validation.md`、`v2.5.4-validation.md`；修正总览与发行说明中的单测数字、断链、桌面副本、flaky 表述；建立 `docs/qa/README.md` 与 2.5.3 证据索引；`.gitignore` 排除原始证据 |
| P2 截图 | `scripts/docs/capture-ui-shots.mjs` 参数化管线；2.5.4 打包版 **52 张 3840×2160** 入库，manifest/SHOTS/README/VIEWS 齐全；12 个界面自动化失败并按证据记录 |
| P3 重写 | 根 README 双语、`docs/README.md`、`releases/README.md`、`reference/README.md`；手册 18 组页面中英同构（新增 interface / library-index / settings-center / background-jobs / keyboard-shortcuts / viewers，features 收敛为功能地图） |
| P4 门禁 | `scripts/docs/audit-docs.mjs` 扩展为四道门禁（断链 / 版本指针唯一 / 配图完整 / 无本机路径）+ `--strict`；`node --test` 5/5、默认与 strict 均 exit 0 |

遗留与边界：

- 12 个界面（索引交互、资源库设置、空白工作区、移除库确认等）未拍出：自动化下稳定复现「点击被 dialog-backdrop 拦截 / 元素持续滚动」。文档已改用同批已落地实拍或纯文字描述，未用旧图替代。
- 本次改动全部未提交；发布前需按第 0 节分工与并行会话确认后再 `git add`。