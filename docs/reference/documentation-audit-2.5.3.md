# Super Lib 2.5.3 文档与配图差距审计（只读）

> **审计基线**：Git HEAD `88c0010`（`docs: sync user guide and feature catalogue to v2.5.3`，2026-12-03 16:54，已推送），加上审计时工作区中未提交的 `docs/releases/**` 改动。`package.json` version = `2.5.3`（`package.json:4`）。
> **审计快照时间**：2026-12-03 16:46 – 17:20（Asia/Shanghai）。
> **审计范围**：仓库根 `README.md`、`README.en.md`、`PRODUCT.md`，以及 `docs/` 下 184 篇 Markdown。不评价 2.5.4 源码（工作区未提交的 `src/renderer/**` 改动）。
> **只读声明**：本次审计未修改除本文件外的任何文件，未启动应用，未运行测试/打包，未联网，未改动 Git 状态。所有结论来自 `read`/`grep`/`glob` 与只读 shell 检索；仅阅读了部分源码用于核实入口（不评价其实现）。
> **写作约定**：每条结论带 `file:line`（相对仓库根）。无法用现有材料确认的写「未核实」并说明缺什么证据。本文不出现"大概/可能"式结论。
> **边界**：`docs/qa/**` 与 `docs/releases/2.5.x-*.md` 正由并行任务（Lead，task-3）改写，本轮只记录其存在与内容摘要，不评价、不修改。2.5.4 相关新文件（`docs/releases/2.5.x-announcement.md`、`docs/plans/2026-12-03-docs-rebuild-2.5.4.md`）同样只作事实引用。

---

## 0. 摘要与统计

### 0.1 六条结论

1. **版本指针已"四处不同步"**：`88c0010` 只同步了 9 篇（`README*`、`user-guide/README*`、`features`、`appearance*`、`installation*`），仍有 **29 篇**声明低于 2.5.3，其中 `docs/README.md:7` 仍写「当前正式发行：**2.5.0**」，`user-guide` 中 15 篇仍写 `v2.3.21`（2026-10-13）。
2. **导航层是结构性失效，不是措辞问题**：2.5.1 用 Ribbon 取代了 Windows 窗口内主菜单，2.5.3 又把关闭/删除资源库移入资源库索引、把「拓展」从设置分类移除。文档里 **27 处「主菜单 → …」、5 处「设置 → 拓展」、7 处「窗口 → 后台任务」、4 处「左下角资源库卡片」** 在 2.5.3 已无对应入口（各条 `file:line` 见 §2）。
3. **配图全面过期且集中在单文件**：用户手册共 **118 次图片引用**，全部指向 `docs/assets/ui/live-2.3.17/`（64 张 2.3.17 实拍、1440×960），其中 `features.md` 独占 **73 次**；`docs/assets/ui/live-2.5.3/` **不存在**，而 2.5.3 的三篇文档已经链接它（§3.2）。
4. **断链 86 处 + 死锚点 14 处**：文件目标缺失 86 处（`docs/architecture/2026-10-08-stage-a/compatibility-matrix.md` 34 处本机绝对路径、`ORIGINS_AND_TECHNICAL_HISTORY.md` 49 处错写相对路径、3 处指向尚不存在的 `live-2.5.3/README.md`）；锚点断链 14 处，含**根 `README.md` 3 个死锚点**（`#floating-image-preview`、`#hover-hints`、`#clean-checkout-build-gap`）。
5. **双语组已单向漂移**：12 对中英页面中，中文侧被局部更新（`plugins.md` 2026-11-17、`installation.md` 2026-12-03），英文侧停在 2.3.21（`plugins.en.md:3`），`plugins.md` 英文缺「从服务器安装」渠道、中文却宣称"本地/GitHub 入口不再开放"——两侧都与 2.5.3 实际三渠道安装不符（`PluginSettingsPage.tsx:1226-1269`）。
6. **证据链仍有 2 处已发布文档在说假事**：`docs/releases/v2.5.3.md:40` 仍写「tray-watcher-recovery 单独重跑通过」（无任何重跑日志），`:49` 仍写桌面存在 `SuperSetup-2.5.3.exe`（实测不存在）。Lead 已在 `docs/releases/2.5.x-overview.md:20,193,216`、`docs/releases/v2.5.3-validation.md:32,64` 修正同源说法，但 `v2.5.3.md` 未同步。

### 0.2 统计表

| 指标 | 数值 | 口径 |
| --- | --- | --- |
| 审计快照 HEAD | `88c0010` | 2026-12-03 16:54，领先 v2.5.3 tag 2 个提交 |
| 仓库文档 Markdown（`docs/`） | **184 篇**（不含本审计文件） | 含本轮新增 5 篇（`docs/qa/README.md`、`docs/qa/superlib-2.5.3/README.md`、`docs/releases/2.5.x-announcement.md`、`docs/releases/v2.5.3-validation.md`、`docs/plans/2026-12-03-docs-rebuild-2.5.4.md`） |
| 根层用户文档 | 2 篇 | `README.md`、`README.en.md` |
| 文档目录分布 | releases 67 · plans 44 · user-guide 25 · reference 14 · manual 9 · architecture 7 · docs 根 8 · assets 8 · qa 2 | `docs/**` 计数 |
| **版本指针低于 2.5.3** | **29 篇** | §1.2 表 B；另有 9 篇已由 `88c0010` 同步 |
| 无效导航路径条目 | **43 条 / 16 篇** | §2.2：主菜单 27、设置→拓展 5、窗口→后台任务 7、左下角资源库卡片 4 |
| 旧图集引用总数 | **192 次** | `live-2.3.17` 125 · `live-2.2.8` 38 · `completion-20261010` 10 · `local-upgrades-20261010` 10 · `packaged-2.3.19` 5 · `review-2.3.18` 4 |
| 旧图引用（live-2.3.17 图片嵌入） | **118 次 / 64 张不同图 / 20 篇文档** | §4.2；user-guide 18 篇 116 次 + 根 README 2 篇 2 次；另有 1 次在历史审查页、6 次为目录链接（不计入 118） |
| `live-2.5.3/` 配图 | **0 张**（目录不存在） | 3 篇文档已链向它（§3.2） |
| 断链·文件目标缺失 | **86 处** | §3.2：本机绝对路径 34、相对路径错写 49、待建目录 3 |
| 断链·锚点不存在 | **14 处 / 10 篇** | §3.1；根 README 各 3 处 |
| 双语配对 | 12 对 + 1 篇无英文（`features.md`） | §5；仅 4 对两侧版本声明一致（3 对 2.5.3 + 1 对 2.4.2），其余 8 对落后 |
| 必须全量重写 | **26 篇** | §7.2 |
| 必须定向修订 | **13 篇（12 条）** | §7.3 |
| 建议新建 | **8 篇** | §7.5 |
| 只需加「历史快照」标注 | **134 篇** | §7.4；含 4 篇建议删除/合并项 |
| 当前发布记录（需事实校正） | **9 篇** | §7.4 注；含 Lead 正在改的 3 篇 |
| 维护者当前文档 / 内部证据 | 3 / 2 篇 | §7.4 注 |
| 建议删除/合并 | **4 篇** | §7.6（已计入 134） |

---

## 1. 版本指针矩阵（轻量）

> 本条按要求降权：`88c0010` 已改过的文件只标注状态，不重复列举已修条目。判定事实基线 = `package.json:4` version `2.5.3` + tag `v2.5.3`（HEAD 前 2 个提交）。

### 1.1 已同步至 2.5.3（9 篇，待 2.5.4 复核）

| 文件 | 当前声明 | 位置 |
| --- | --- | --- |
| `README.md` | `# Super Lib v2.5.3`；`本次源码版本为 v2.5.3` | `README.md:7`、`README.md:50` |
| `README.en.md` | `The current release is v2.5.3` | `README.en.md:50`（标题行 `README.en.md:7` 无版本号） |
| `docs/user-guide/README.md` | `v2.5.3`（2026-12-03） | `docs/user-guide/README.md:3` |
| `docs/user-guide/README.en.md` | `v2.5.3`（2026-12-03） | `docs/user-guide/README.en.md:3` |
| `docs/user-guide/features.md` | `v2.5.3（2026-12-03）` | `docs/user-guide/features.md:3`、`:7` |
| `docs/user-guide/appearance.md` / `.en.md` | `v2.5.3（2026-12-03）` | `appearance.md:3`、`appearance.en.md:3` |
| `docs/user-guide/installation.md` / `.en.md` | `v2.5.3（2026-12-03）` | `installation.md:3`、`installation.en.md:3` |

**但同步只到页首声明层**：`appearance.md` 正文仍是 2.3.17 的四项外观（`appearance.md:15,17,23,29` 全部引用旧图），没有任何 13 套预设 / 0–100 对比度 / 三色种子 / 预览卡内容；`installation.md` 正文仍以 2.5.0 增量链举例（`installation.md:9`）。属「版本号已改、内容未改」，在 §7.2 计入必须重写。

### 1.2 仍声明低于 2.5.3（29 篇）

| 组 | 文件 | 声明 | 位置 |
| --- | --- | --- | --- |
| user-guide 中文 | `ai.md`、`automation.md`、`basics.md`、`quick-start.md`、`search-and-filters.md`、`sync.md`、`troubleshooting.md` | `Super Lib v2.3.21（2026-10-13）` | 各文件 `:3` |
| user-guide 英文 | `ai.en.md`、`automation.en.md`、`basics.en.md`、`quick-start.en.md`、`search-and-filters.en.md`、`sync.en.md`、`troubleshooting.en.md` | `v2.3.21 on 2026-10-13` | 各文件 `:3` |
| user-guide 插件英文 | `plugins.en.md` | `v2.3.21 on 2026-10-13` | `plugins.en.md:3` |
| user-guide 插件中文 | `plugins.md` | 无版本号，只写 `2026-11-17` | `plugins.md:3` |
| user-guide 浏览器扩展 | `browser-extension.md`、`browser-extension.en.md` | `v2.4.2（2026-11-12）` / `v2.4.2` | `browser-extension.md:5`、`browser-extension.en.md:5` |
| 文档总索引 | `docs/README.md` | `当前正式发行：2.5.0` | `docs/README.md:7`；另 `:12` 只列到 2.5.0，`:28` 写「2.3.17 安装版实拍」，`:54` 以 2.5.0 验收为准，`:56` 写「使用手册…按 2.3.21 源码」 |
| 产品简报 | `PRODUCT.md` | 指向 `2.3.21 acceptance` | `PRODUCT.md:3` |
| 扩展作者手册总入口 | `docs/manual/README.md` | 2.3.21 验收 + 「2.3.21 发行没有修复」 | `docs/manual/README.md:5`、`:58` |
| 扩展作者手册页面 | `manual/plugins/{api-reference,best-practices,development}.md`、`manual/scripts/{api-reference,development}.md` | `核对版本：2.3.18（2026-10-10）` | 各文件第 3 行 |
| 扩展作者手册页面 | `manual/plugins/distribution-and-updates.md` | `原始规范 2026-08-01；安装/替换流程于 2026-10-09 对照 v2.3.17 源码复核` | 第 3 行 |
| 扩展作者手册页面 | `manual/mcp/api-reference.md`、`manual/mcp/development.md` | **无任何版本/核对声明** | 文件头 `:1-7` |

> 数量核对：user-guide 18（15 篇 2.3.21 + `plugins.md` 无版本 + `browser-extension` 2）+ `docs/README.md` 1 + `PRODUCT.md` 1 + manual 9 = **29**。
> 另：`docs/REPOSITORY_GUIDE.md:75` 仍以 `live-2.3.17` 作为「基础界面截图来源」，属配图指向而非版本指针，计入 §4。

### 1.3 版本指针带来的二次风险

- `docs/README.md` 是文档总入口，其 `:7` 与 `:56` 同时给出「2.5.0 已发布」与「手册按 2.3.21 复核」，读者会据以判断 2.5.1–2.5.3 只是无关版本；实际 2.5.1–2.5.3 是 UI 大改（`docs/releases/2.5.x-overview.md:24-54`）。
- `docs/README.md:11` 仍把 `documentation-review-2.3.21.md` 标为「**当前**文档审查」，该文件本身描述的是 2026-10-13 时点（`docs/reference/documentation-review-2.3.21.md:25` 仍写「左下角资源库卡片…修正真实入口」）。
- 29 篇中 15 篇是「当前使用手册」，一旦 2.5.4 发布，版本指针会再落后一次，因此 §7.2 要求重写时把版本声明改为**单一来源**（见 §8.4 的 doc-lint 规则）。

---

## 2. 2.5.x 已移除 / 改名的导航路径

### 2.1 2.5.3 的真实入口（核实依据）

| 界面 | 2.5.3 实际结构 | 代码/文档依据 |
| --- | --- | --- |
| 外壳 | Windows 上 `<Ribbon>` 取代整个 `app-toolbar`；macOS 仍走 `app-toolbar` 回退分支 | `src/renderer/App.tsx:10500`（`IS_WINDOWS_PLATFORM ? <Ribbon`）、`App.tsx:10752`（回退 `<header className="app-toolbar">`） |
| Ribbon 三层 | 品牌区（左上 80×80 图标）／第一层页签「常用 / 资源库 / 窗口与模块」+ 折叠按钮 + 右侧 38×38 库胶囊 + 窗口控制／第二层命令带 | `src/renderer/Ribbon.tsx:835-925`（品牌区）、`:927-1114`（第一层）；tab 文案 `src/renderer/i18n/catalogs/zh-CN.ts:23-25` |
| 品牌菜单 | 版本号 + **设置 7 分类**（AppSettingsCategories 平铺）+ 拓展管理 + 后台任务 + 关于 + 查看诊断日志 + 检查更新 | `Ribbon.tsx:849-923`；分类表 `src/renderer/app-settings-sections.ts:63-99`；文案 `zh-CN.ts:19-30` |
| 设置中心 | 7 分类：常规 / 资产 / 外观 / 浏览 / AI / MCP / 同步（**无「拓展」分类**） | `app-settings-sections.ts:63-99`；`App.tsx:10917-10918` 注释「设置导航已按 B 方案移除上方「拓展」分类」 |
| 拓展管理 | 独立窗口，入口 = 品牌菜单「拓展管理」或 Ribbon「常用 → 视图导航 → 拓展」 | `Ribbon.tsx:874-882`（品牌菜单项）、`Ribbon.tsx:395-410`（常用页签「拓展」）；`App.tsx:10518`、`:10620` |
| 库胶囊菜单 | 其他资源库（含「忘记记录」）+「资源库索引」+「同步远程仓库」；**不含关闭/删除** | `Ribbon.tsx:1053-1111` |
| 资源库索引 | 1:1 浮窗；右键六项（复制仓库 ID / 重命名 / 移动 / 在资源管理器中显示 / 从仓库列表中移除 / 从硬盘删除） | `docs/releases/2.5.x-overview.md:116-125`；`docs/releases/v2.5.3.md:20-26` |
| 关闭 / 删除资源库 | 由索引接管：点「资源库索引」先退出当前库，右键删除走二次确认 | `docs/releases/2.5.x-overview.md:124-129`；`docs/releases/v2.5.3.md:26` |
| 后台任务 | Ribbon「窗口与模块 → 系统监控 → 后台任务」，或品牌菜单「后台任务」 | `Ribbon.tsx:680-690`、`Ribbon.tsx:883-891`；文案 `zh-CN.ts:70`、`:34-37` |
| 诊断日志 | 品牌菜单「查看诊断日志」、Ribbon「窗口与模块 → 诊断日志」、常规设置页「诊断日志」卡、后台任务对话框内按钮 | `Ribbon.tsx:902-910`、`Ribbon.tsx:686-690`、`src/renderer/AppSettingsPages.tsx:156-168`、`src/renderer/MediaJobsDialog.tsx:451` |
| 自动更新提示 | **仍在窗口左下角**（`.app-update-ready-prompt { position:fixed; bottom:20px; left:20px }`），文案「更新已准备好」 | `src/renderer/styles.css:9398-9426`（`left: 20px` 在 `:9426`）；`zh-CN.ts:1303-1313` |

### 2.2 失效路径清单（43 条）

#### A. 「主菜单 / Main menu → …」（27 条，Windows 已无此菜单）

**失效原因**：`docs/releases/2.5.x-overview.md:54`「移除旧版窗口内主菜单与左下资源库菜单，统一到 Ribbon、品牌菜单与快捷键/系统菜单」；`App.tsx:10500` 在 Windows 用 Ribbon 替换 toolbar，原生菜单项 `main-menu-items.ts` 只在 macOS 回退路径可达（**macOS 未在 2.5.3 实机核实**）。

| # | 文档 | 行 | 原文（截取） | 2.5.3 正确路径 |
| --- | --- | --- | --- | --- |
| A1 | `docs/user-guide/ai.md` | 9 | 「Windows 从左上角 `主菜单 → 设置 → AI` 打开」 | 品牌菜单（左上应用图标）→「设置」分组的「AI」 |
| A2 | `docs/user-guide/ai.en.md` | 9 | 同 A1 | 同上（英文界面：brand menu → AI） |
| A3 | `docs/user-guide/basics.md` | 11 | 「从左上角「主菜单」→「资源库」创建、打开或导入资源库」 | Ribbon「资源库」页签 → 创建与导入导出（`Ribbon.tsx:589-618`），或无库页「资源库索引」胶囊 |
| A4 | `docs/user-guide/basics.md` | 39 | 「工具栏/主菜单中的「导入文件」「导入文件夹」」 | Ribbon「常用 → 导入素材」（`Ribbon.tsx:433-455`），工具栏文案在 2.5.3 已不存在 |
| A5 | `docs/user-guide/basics.en.md` | 11 | 同 A3 | 同 A3 |
| A6 | `docs/user-guide/browser-extension.md` | 13 | 「「主菜单 → 文件 → 导入文件」」 | Ribbon「常用 → 导入素材 → 导入文件」 |
| A7 | `docs/user-guide/browser-extension.en.md` | 13 | 同 A6 | 同 A6 |
| A8 | `docs/user-guide/quick-start.md` | 21 | 「『主菜单 → 资源库 → 新建资源库』」 | Ribbon「资源库」页签 →「创建资源库」（`Ribbon.tsx:590-595`） |
| A9 | `docs/user-guide/quick-start.md` | 33 | 「打开「主菜单 → 设置 → AI」」 | 品牌菜单 → AI |
| A10 | `docs/user-guide/quick-start.md` | 37 | 「打开「主菜单 → 设置 → 外观」」 | 品牌菜单 → 外观 |
| A11 | `docs/user-guide/quick-start.md` | 52 | 「「主菜单 → 文件」中也提供…三个入口」 | Ribbon「常用 → 导入素材」 |
| A12 | `docs/user-guide/quick-start.en.md` | 23 | `Main menu → Library → New library` | 同 A8 |
| A13 | `docs/user-guide/quick-start.en.md` | 29 | `Main menu → Settings → AI` | 品牌菜单 → AI |
| A14 | `docs/user-guide/quick-start.en.md` | 33 | `Main menu → Settings → Appearance` | 品牌菜单 → 外观 |
| A15 | `docs/user-guide/quick-start.en.md` | 48 | `Main menu → File` | 同 A11 |
| A16 | `docs/user-guide/sync.md` | 11 | 「**主菜单 → 设置 → 同步**」 | 品牌菜单 → 同步 |
| A17 | `docs/user-guide/sync.md` | 18 | 「打开「主菜单 → 设置 → 同步」」 | 同上 |
| A18 | `docs/user-guide/sync.en.md` | 11 | `Main menu → Settings → Sync` | 同上 |
| A19 | `docs/user-guide/sync.en.md` | 18 | 「Open `Main menu → Settings → Sync`」 | 同上 |
| A20 | `docs/user-guide/troubleshooting.md` | 19 | 「「主菜单 → 窗口 → 后台任务」」 | Ribbon「窗口与模块 → 系统监控 → 后台任务」或品牌菜单 → 后台任务 |
| A21 | `docs/user-guide/troubleshooting.md` | 57 | 「「主菜单 → 窗口 → 查看诊断日志」」 | 品牌菜单 → 查看诊断日志（或常规设置页诊断卡） |
| A22 | `docs/user-guide/troubleshooting.en.md` | 49 | `Main menu → Window`（诊断日志动作） | 同 A21 |
| A23 | `docs/user-guide/troubleshooting.en.md` | 68 | `Main menu → Window → Background jobs` | 同 A20 |
| A24 | `docs/user-guide/features.md` | 50 | 「主菜单的资源库分组也提供管理操作」 | 无此分组；管理操作在资源库索引右键六项 |
| A25 | `docs/user-guide/features.md` | 58 | 「「主菜单 → 资源库 → 资源库设置」」 | Ribbon「资源库 → 当前库维护 → 资源库设置」（`Ribbon.tsx:620-628`） |
| A26 | `docs/user-guide/README.md` | 31 | 「Windows 使用左上角「主菜单」承载文件、编辑、窗口、资源库和设置」 | 改为 Ribbon 三页签 + 品牌菜单 |
| A27 | `docs/user-guide/README.en.md` | 31 | 同 A26（`upper-left Main menu contains File, Edit, Window, Library, and Settings`） | 同上 |

> 已核查更正：根 `README.md:28` / `README.en.md:28` 的「设置 → AI」「设置 → 外观」在 2.5.3 仍成立（设置分类存在），不算失效路径，重写时只需补「品牌菜单 →」入口前缀。`88c0010` 已删除根 README 原「主菜单」描述句，根 README 当前**没有**失效导航条目。

#### B. 「左下角资源库卡片 / 菜单」（4 条文字 + 5 处死图）

**失效原因**：2.5.1 移除左下资源库菜单（`2.5.x-overview.md:54`），2.5.2 把库入口改为第二层右侧 38×38 库胶囊（`2.5.x-overview.md:77`），2.5.3 索引接管关闭/删除（`v2.5.3.md:26`）。

| # | 文档 | 行 | 原文 | 2.5.3 正确路径 |
| --- | --- | --- | --- | --- |
| B1 | `docs/user-guide/features.md` | 50 | 「点击左下角资源库卡片，进入切换、资源库索引或云端库入口」 | 顶部库胶囊（首字方块）→ 最近库 / 资源库索引 / 同步远程仓库 |
| B2 | `docs/user-guide/features.md` | 345 | 「通过左下角资源库菜单打开远端同步库」 | 库胶囊 →「同步远程仓库」，或资源库索引右侧「同步」按钮 |
| B3 | `docs/user-guide/sync.md` | 14 | 「左下角资源库卡片内显示连接状态图标（绿色链接/灰色断开）」 | 库胶囊右下角同步状态点（`Ribbon.tsx:1046-1051`），说明由 `title`/悬浮提示给出 |
| B4 | `docs/user-guide/features.md` | 407 | 「左下角也提供就绪更新操作」 | **仍有效**（`styles.css:9426` `left:20px`）；不要按"左下角已删"误改 |
| 图 | `features.md:52`、`:68`、`:349`；`basics.md:35`；`sync.md:56`（及 `.en` 对应行） | — | `21-library-menu.png`「左下角资源库菜单／外部库管理入口／打开远端库入口」 | 该界面已不存在，需重拍为「库胶囊展开菜单」 |

#### C. 「设置 → 拓展 / Settings → Plugins」（5 条）

**失效原因**：设置导航已移除「拓展」分类（`App.tsx:10917-10918` 注释；`app-settings-sections.ts:63-99` 仅 7 类），拓展管理改为独立窗口（`2.5.2` 第 7 项：`docs/releases/v2.5.2.md:11`）。

| # | 文档 | 行 | 原文 | 2.5.3 正确路径 |
| --- | --- | --- | --- | --- |
| C1 | `docs/user-guide/features.md` | 325 | 「「设置 → 拓展」管理拓展」 | 品牌菜单 →「拓展管理」，或 Ribbon「常用 → 视图导航 → 拓展」 |
| C2 | `docs/user-guide/features.md` | 534 | 「2.4.9 起打开「设置 → 拓展」自动检查并独立更新」 | 打开「拓展管理」窗口时检查（`PluginSettingsPage.tsx:326`、`:330`） |
| C3 | `docs/user-guide/plugins.md` | 9 | 「也可以从「设置」→「拓展」进入」 | 同 C1；另外「左侧导航『标签管理』下方『拓展』」在 Windows 不存在（侧栏页脚入口仅非 Windows 保留，`App.tsx:10916-10927` 注释） |
| C4 | `docs/user-guide/plugins.md` | 36 | 「打开「设置 → 拓展」时会检查服务器目录」 | 同 C1 |
| C5 | `docs/user-guide/troubleshooting.md` | 37 | 「打开「设置 → 拓展」查看拓展状态和信任提示」 | 同 C1 |

#### D. 「窗口 → 后台任务」（7 条）

失效原因同 A：Windows 无「窗口」菜单。`窗口与模块` 是 Ribbon 页签名，`系统监控` 是其内分组名。

| # | 文档 | 行 | 原文 | 正确路径 |
| --- | --- | --- | --- | --- |
| D1 | `docs/user-guide/ai.md` | 80 | 「从 `窗口 → 后台任务` 查看…」 | 「窗口与模块 → 系统监控 → 后台任务」，或品牌菜单 → 后台任务 |
| D2 | `docs/user-guide/ai.en.md` | 80 | `Window → Background jobs` | 同上 |
| D3 | `docs/user-guide/troubleshooting.md` | 11 | 「打开「窗口 → 后台任务」」 | 同上 |
| D4 | `docs/user-guide/troubleshooting.md` | 19 | 「「主菜单 → 窗口 → 后台任务」」 | 同 D1（同时属 A 类） |
| D5 | `docs/user-guide/troubleshooting.en.md` | 11 | `Window → Background jobs` | 同上 |
| D6 | `docs/user-guide/troubleshooting.en.md` | 68 | `Main menu → Window → Background jobs` | 同上 |
| D7 | `docs/user-guide/features.md` | 395 | 「「窗口 → 后台任务」查看扫描、缩略图…」 | 同上 |

#### E. 其他已核对为「仍然有效」的入口（**不要改**）

| 文档 | 行 | 写法 | 核实依据 |
| --- | --- | --- | --- |
| `features.md`、`basics.md`、`troubleshooting.md` 等 | 多处 | 「设置 → AI / 资产 / 外观 / 浏览 / 常规 / 同步 / MCP」 | 7 分类均存在（`app-settings-sections.ts:63-99`），只是入口改为品牌菜单；**只需修「主菜单→」前缀，不必改分类名** |
| `troubleshooting.md` | 41 | 「「更多工具 → 自动化脚本」」 | 画布工具栏溢出菜单仍存在（`App.tsx:11415-11430`，含 `background-jobs`、`script-sandbox-preview`） |
| `features.md` | 407 | 「左下角也提供就绪更新操作」 | 更新提示仍固定在左下（`styles.css:9398-9426`，`left:20px`） |
| `manual/*` | 多处 | 「设置 → MCP」 | MCP 仍是设置分类（`app-settings-sections.ts:89-93`），`AppSettingsPages` 内渲染（`AppSettingsDialog.tsx:243`） |

### 2.3 术语漂移（会在 2.5.4 再翻一次）

| 术语 | 2.5.3 实际 | 文档现状 | 风险 |
| --- | --- | --- | --- |
| 「拓展」vs「插件」 | UI 一律「拓展」（`zh-CN.ts` 内 `拓展` 81 处、`插件` 2 处）；安装按钮为「本地安装 / 从 GitHub 安装 / 从服务器安装」（`zh-CN.ts:1446,1451-1453,1470-1476`） | `plugins.md`/`features.md` 用「拓展」；`docs/glossary.md:83-95` 用「插件」；`README.md:43` 写「插件」 | 2.5.4 计划把界面术语统一为「插件」（`docs/releases/2.5.x-announcement.md:16`）；`docs/plans/2026-12-03-docs-rebuild-2.5.4.md:51` 也按「插件」定稿。**2.5.3 审计不要把「拓展」判为错误**，重写目标取 2.5.4 术语 |
| 「常规」vs「通用」 | UI 为「常规」（`zh-CN.ts:1424`） | `features.md:23,351,355,357,359` 用「通用设置」；`quick-start.md:13`、`troubleshooting.md:19,57` 用「常规」 | 同一产品两套称呼，重写时统一为「常规」 |
| 「资源库索引 / 库索引 / 索引」 | UI「资源库索引」（`zh-CN.ts:65`） | `features.md:50,52`、`sync.md:56` 与图注混用「资源库索引」「索引」 | 统一为「资源库索引」 |
| 「库胶囊」 | 无正式 UI 文案，只有 `aria-label`「当前资源库」（`zh-CN.ts:31`）；overview 称「库胶囊」 | 文档未出现该词 | 新 IA 需为它定义术语并进 `glossary.md` |

---

## 3. 断链与不存在的目标

### 3.1 锚点不存在（14 处 / 10 篇）

| # | 文档:行 | 链接 | 实际标题 | 说明 |
| --- | --- | --- | --- | --- |
| 1 | `README.md:40` | `docs/user-guide/basics.md#floating-image-preview` | `basics.md:89` 标题为「悬浮预览（v2.3.2 更新）」 | 中文页用英文锚点，根 README 首屏可见 |
| 2 | `README.md:41` | `docs/user-guide/basics.md#hover-hints` | `basics.md:108` 为「右下角提示气泡（当前行为）」 | 同上 |
| 3 | `README.md:74` | `docs/reference/known-issues-2.3.18.md#clean-checkout-build-gap` | `known-issues-2.3.18.md:59` 为「干净 checkout 的构建准备缺口」 | 英文锚点指向中文标题 |
| 4 | `README.en.md:40` | `basics.en.md#floating-image-preview` | `basics.en.md:88` 为「Floating preview (updated in v2.3.2)」 | 英文页标题已改名 |
| 5 | `README.en.md:41` | `basics.en.md#hover-hints` | `basics.en.md:107` 为「Corner hint bubble (current behavior)」 | 同上 |
| 6 | `README.en.md:76` | `known-issues-2.3.18.md#clean-checkout-build-gap` | 该文件为中文标题 | 同 3 |
| 7 | `docs/user-guide/README.md:5` | `basics.md#floating-image-preview` | 同 1 | 手册首页导航 |
| 8 | `docs/user-guide/README.md:5` | `basics.md#hover-hints` | 同 2 | 手册首页导航 |
| 9 | `docs/user-guide/README.en.md:5` | `basics.en.md#floating-image-preview` | 同 4 | 手册首页导航 |
| 10 | `docs/user-guide/README.en.md:5` | `basics.en.md#hover-hints` | 同 5 | 手册首页导航 |
| 11 | `docs/manual/plugins/api-reference.md:284` | `../scripts/api-reference.md#content-read` | `manual/scripts/api-reference.md` 无 `content-read` 标题（只有 `assets.readContent(assetId, options?)`，`:218`） | 3 处同源 |
| 12 | `docs/manual/plugins/best-practices.md:74` | 同 11 | 同 11 | 同 11 |
| 13 | `docs/manual/plugins/development.md:395` | 同 11 | 同 11 | 同 11 |
| 14 | `docs/reference/automatic-update-porting-guide.md:337` | `known-issues-2.3.18.md#clean-checkout-build-gap` | 同 3 | 维护者文档 |

> 复核说明：另有 2 处（`docs/user-guide/features.md:66` → `basics.md#打开外部资源库eagle--billfish`；`docs/user-guide/search-and-filters.md:68` 与 `.en.md:68` → `features.md#包含--排除条件摘要与清空`）在宽松 slug 规则下会误报。GitHub 会把 `/` 两侧空格各转一个 `-`（`包含 / 排除` → `包含--排除`），目标标题确实存在（`basics.md:25`、`features.md:200`），已排除。本表 14 条为按 GitHub slug 规则复核后的真实断链。

### 3.2 文件目标缺失（86 处）

| 组 | 数量 | 典型位置 | 性质 | 处置 |
| --- | --- | --- | --- | --- |
| 本机绝对路径 **写入正文** | 34 | `docs/architecture/2026-10-08-stage-a/compatibility-matrix.md:7,21-26,34-57`（`C:/Users/Administrator/Desktop/Super-main/...`） | 真实缺陷：机器可读索引里写死了个人绝对路径，换机/他人克隆即 404；同文件还有 `tmp/...` 临时目录链接（`:21-26`） | P1（见 R-19）：改为仓库相对路径或删除链接保留文字 |
| `ORIGINS` 相对路径错写 | 49 | `docs/reference/ORIGINS_AND_TECHNICAL_HISTORY.md:1635,1641,1655,1663,1667,1679-1695,1892-1902,1992,2013,2028,2030,2046,2060,2082,2105,2115,2138` | 文件位于 `docs/reference/`，但链接按 `docs/` 根书写（`reference/xxx.md`、`plans/xxx.md`），实际解析成 `docs/reference/reference/...` | P3：历史档案，加归档横幅时顺手修或明确标注「链接为历史原样」 |
| 待建截图集 | 3 | `docs/qa/README.md:5`、`docs/releases/v2.5.3.md:4`、`docs/releases/v2.5.3-validation.md:75` → `docs/assets/ui/live-2.5.3/README.md` | 依赖 task-2 产出（`docs/assets/ui/live-2.5.3/` 当前不存在） | P1：与 task-2 联调；图集落地前这 3 处是死链 |
| 根 LICENSE | 2 | `ORIGINS_AND_TECHNICAL_HISTORY.md:1403`（`LICENSE`）、`:1415`（`../LICENSE`） | 从 `docs/reference/` 出发应写 `../../LICENSE` | P3 |
| 其他 | 0 | — | 其余均归入以上四组 | — |

> `ORIGINS` 自身在第 1631 行保留旧结论「142 份 Markdown/567 处引用零断链」。该结论在当时成立，但按当前快照已不成立（86 处缺失）。归档标注时应写明"该行描述 2026-10 时点"。

### 3.3 「引用不存在的 QA 目录」类陈述的现状

- `docs/qa/superlib-2.5.3/` **现已存在**（仅 `README.md`），`docs/qa/evidence/superlib-2.5.3/` 存在 30 张 PNG。原「引用不存在目录」问题在 Lead（task-3）本轮修复中已部分落地：`docs/releases/2.5.x-overview.md:198` 已改指 `docs/qa/README.md` 与 `v2.5.3-validation.md`。
- **仍存在的矛盾**：`docs/qa/README.md:3` 自述「它是**内部质量证据**，不是用户文档」，但 `docs/releases/2.5.x-overview.md:198` 把它当作公开文档链接目标；而 `git status` 显示 `docs/qa/` 整目录 **untracked**（未跟踪），在 GitHub 上不存在 URL。即：公开 Release 文档链接到仓库里永远不会出现的目录。P1（R-21）。
- `docs/qa/README.md:9` 声明「日志与原始截图不进版本库」，其中 `*.log` 已被 `.gitignore` 忽略、`docs/qa/evidence/` 单独忽略；但 `superlib-2.5.3-unit.txt` 与两份 `README.md` 是"应入库"文件，当前也未 add。P1。

### 3.4 其他核对结果

- `docs/user-guide/features.md:540` 指向 `docs/assets/ui/live-2.3.17/manifest.json`，该文件存在（15.4 KB），但只描述 2.3.17 图集，不覆盖 2.5.3。
- `docs/releases/v2.5.3-validation.md:79` 起的「证据位置」小节点名的 `docs/qa/**` 全部属于未跟踪目录（见 3.3）。
- `docs/user-guide/appearance.md` 等 4 处「引用 `settings-*.png`」的文件在磁盘上均存在（`docs/assets/ui/live-2.3.17/` 64 张 PNG 全部被引用，无孤立图）。

---

## 4. 旧截图引用清单（决定 2.5.4 重拍范围）

### 4.1 总量与分布

- 图片引用（`![]()`）指向 `docs/assets/ui/live-2.3.17/`：**118 次**，覆盖 **64 张不同 PNG**（目录内 66 个文件 = 64 PNG + `manifest.json` + `README.md`；无未被引用的图）。
- 该目录被引用合计 **125 处**：除上述 118 次图片嵌入外，另有 1 次历史审查页图片（`docs/reference/documentation-review-2.3.17.md:39`）与 6 处目录/清单链接（`docs/user-guide/features.md:5`、`:540`、`docs/plans/2026-10-09-repository-docs-refresh.md:32`、`docs/reference/documentation-inventory-2.3.18.md:31`、`docs/reference/ORIGINS_AND_TECHNICAL_HISTORY.md:1840`、`docs/REPOSITORY_GUIDE.md:75`）。
- 其余图集：`docs/assets/ui/live-2.2.8/` 38 次、`completion-20261010/` 10 次、`local-upgrades-20261010/` 10 次、`packaged-2.3.19/` 5 次、`review-2.3.18/` 4 次（其中 `live-2.2.8` 1 个文件、`completion` 8 个文件等，体量远小于 2.3.17）。
- 2.5.3 新界面配图：`docs/assets/ui/live-2.5.3/` **0 张**（目录不存在）。

### 4.2 按文档分组（行号 → 图名 → 该图要表达的功能）

#### `docs/user-guide/features.md`（73 次，重拍主体）

| 行 | 图名 | 功能 |
| --- | --- | --- |
| 38 | 01-onboarding.png | 首次使用四步引导 |
| 44 | 02-library-start.png | 无库启动页/资源库启动入口 |
| 46 | 03-create-library.png | 创建资源库并填写显示名称 |
| 52 | 21-library-menu.png | 左下角资源库菜单（**界面已不存在**） |
| 54 | 22-library-index.png | 资源库索引（内嵌页形态，**2.5.3 已改为 1:1 浮窗**） |
| 60 | library-general.png | 资源库设置：位置/改名 |
| 62 | library-ignore.png | 忽略规则 |
| 68 | 21-library-menu.png | 外部库/本地库管理入口（**已不存在**） |
| 76 | 20-import-menu.png | 导入文件/文件夹/链接导入菜单 |
| 82 | 25-import-conflicts.png | 重复内容冲突处理窗口 |
| 88 | settings-assets.png | 资产设置：序列检测 |
| 94 | 24-linked-folder.png | 链接目录右键菜单 |
| 102 | 07-folder-actions.png | 文件夹操作与快捷键 |
| 108 | 08-folder-icon.png | Emoji 图标编辑（旧单 Emoji 版） |
| 114 | 09-tag-manager.png | 标签管理 |
| 120 | 17-collection.png | 普通合集分组 |
| 122 | 18-collection-actions.png | 合集右键菜单 |
| 128 | 19-smart-collection.png | 智能合集创建入口 |
| 136 | 04-workspace.png | 工作区总览 |
| 142 | 29-grid-view.png | 平铺/网格视图 |
| 148 | 05-inspector.png | 属性面板 |
| 156 | 23-search.png | 字段限定搜索 |
| 162 | filter-color.png | 颜色筛选 |
| 168 | filter-tags.png | 标签筛选 |
| 174 | filter-shape.png | 形状/比例筛选 |
| 180 | filter-rating.png | 评分筛选 |
| 186 | filter-analysis.png | AI 状态筛选 |
| 192 | filter-format.png | 格式/扩展名筛选 |
| 198 | filter-more.png | 更多结构化筛选 |
| 204 | filter-exclusion.png | 排除模式 |
| 206 | filter-summary.png | 条件摘要与清空 |
| 214 | viewer-image.png | 图片查看器 |
| 220 | floating-image.png | 图片悬浮预览 |
| 226 | viewer-video.png | 视频查看器 |
| 232 | viewer-audio.png | 音频播放器 |
| 238 | viewer-model.png | 3D 模型查看器 |
| 244 | viewer-pdf.png | PDF 查看器 |
| 246 | floating-pdf.png | PDF 悬浮预览 |
| 252 | viewer-text.png | 文本编辑 |
| 254 | viewer-html.png | HTML 预览 |
| 262 | 06-asset-actions.png | 资产右键菜单 |
| 264 | 11-tools.png | 更多工具/批量命令 |
| 270 | 26-trash.png | 回收站 |
| 272 | 27-trash-actions.png | 恢复/永久删除 |
| 280 | settings-ai.png | AI 配置 |
| 286 | settings-ai-details.png | AI 高级设置 |
| 288 | 07-folder-actions.png | 手动分析入口 |
| 294 | 05-inspector.png | AI 结果在属性面板 |
| 300 | 16-ai-search.png | AI 素材查找框 |
| 308 | 15-automation-script.png | 脚本 Console |
| 319 | 28-script-runtime-error.png | 脚本运行失败证据 |
| 327 | settings-plugins.png | 拓展管理/安装入口（**2.5.3 为独立窗口 + 三渠道**） |
| 333 | settings-mcp.png | MCP 设置 |
| 341 | settings-sync.png | 全局 WebDAV 设置 |
| 347 | library-sync.png | 库级云同步配置 |
| 349 | 21-library-menu.png | 打开远端库入口（**已不存在**） |
| 357 | settings-general.png | 常规设置 |
| 359 | settings-general-details.png | 常规设置下半页 |
| 365 | settings-assets.png | 资产设置 |
| 367 | settings-browse.png | 浏览设置 |
| 373 | settings-appearance.png | 亮色外观 |
| 375 | 31-dark-theme.png | 暗色外观 |
| 381 | 32-background.png | 背景配置 |
| 383 | settings-appearance-details.png | 字体/层级 |
| 389 | 07-folder-actions.png | 菜单内快捷键提示 |
| 397 | 12-background-jobs.png | 后台任务面板 |
| 403 | 13-diagnostics.png | 诊断面板 |
| 409 | 14-about-update.png | 关于与更新入口 |
| 413 | updater-progress.png | 更新进度窗（安全预览） |
| 415 | updater-completed.png | 更新完成窗（安全预览） |
| 421 | 20-import-menu.png | 本地导入（不依赖扩展） |

#### `docs/user-guide/basics.md`（3 次）

| 行 | 图名 | 功能 |
| --- | --- | --- |
| 35 | 21-library-menu.png | 打开外部资源库（Eagle/Billfish）入口 |
| 71 | 05-inspector.png | 资源库/Inspector/过滤/AI 总览 |
| 85 | viewer-model.png | 3D 查看器 |

#### `docs/user-guide/basics.en.md`（3 次）

`L35 → 21-library-menu.png`（外部资源库入口）· `L70 → 05-inspector.png`（总览）· `L84 → viewer-model.png`（3D 查看器）

#### `docs/user-guide/ai.md`（5 次）

`L11 → settings-ai.png`（AI 配置）· `L62 → 06-asset-actions.png`（资产右键）· `L66 → 05-inspector.png`（AI 结果位置）· `L72 → 16-ai-search.png`（AI 查找）· `L76 → 19-smart-collection.png`（智能合集入口）

#### `docs/user-guide/ai.en.md`（5 次）

同上五行（`L11/L62/L66/L72/L76`），图名一致。

#### `docs/user-guide/appearance.md`（4 次）

`L15 → 31-dark-theme.png`（暗色外观）· `L17 → settings-appearance.png`（亮色外观）· `L23 → 32-background.png`（背景设置）· `L31 → settings-appearance-details.png`（字体/层级）

#### `docs/user-guide/appearance.en.md`（4 次）

`L15/L17/L23/L31`，图名同上。

#### `docs/user-guide/automation.md` / `.en.md`（各 2 次）

`L18 → 15-automation-script.png`（脚本面板）· `L36 → settings-mcp.png`（MCP 设置）

#### `docs/user-guide/sync.md` / `.en.md`（各 3 次）

`L25 → settings-sync.png`（全局 WebDAV）· `L38 → library-sync.png`（库级同步）· `L56 → 21-library-menu.png`（打开远端库入口，**界面已不存在**）

#### `docs/user-guide/quick-start.md`（3 次）

`L23 → 03-create-library.png`（创建库对话框）· `L54 → 20-import-menu.png`（文件菜单导入入口）· `L58 → 04-workspace.png`（主界面）

#### `docs/user-guide/quick-start.en.md`（3 次）

`L25 / L50 / L54`，图名同上。

#### `docs/user-guide/README.md` / `README.en.md`（各 1 次）

`L33 → 04-workspace.png`（资源库总览）

#### `docs/user-guide/plugins.en.md`（1 次）

`L19 → settings-plugins.png`（插件设置为空）。注意：`plugins.md`（中文）**无任何配图**——双语配图不对称。

#### `docs/user-guide/search-and-filters.md` / `.en.md`（各 1 次）

`L7 → filter-color.png`（颜色筛选调色盘）

#### 根 `README.md` / `README.en.md`（各 1 次）

`L22 → 04-workspace.png`（2.3.17 工作区，作为仓库首屏大图）——**仓库门面第一张图展示的是已不存在的界面**。

#### 维护者文档（图片 1 次 + 文本引用 4 次）

- `docs/reference/documentation-review-2.3.17.md:39 → 28-script-runtime-error.png`（历史审查引用，保留）
- 纯文本/链接提及（非配图）：`docs/plans/2026-10-09-repository-docs-refresh.md:32`、`docs/reference/documentation-inventory-2.3.18.md:31`、`docs/REPOSITORY_GUIDE.md:75`、`docs/reference/ORIGINS_AND_TECHNICAL_HISTORY.md:1840`

### 4.3 重拍优先级（按"图在讲已消失的界面"排序）

| 档 | 图（去重） | 理由 |
| --- | --- | --- |
| 必须重拍·界面已变 | `21-library-menu.png`（5 处）、`22-library-index.png`、`settings-plugins.png`、`settings-appearance*.png`（4 处）、`31-dark-theme.png`、`32-background.png`、`settings-general*.png`、`settings-sync.png`、`library-sync.png`、`12-background-jobs.png`、`13-diagnostics.png`、`14-about-update.png`、`10-*`(无) | 入口/布局/设置中心已重构，旧图会直接误导操作路径 |
| 必须重拍·界面已变但功能仍在 | `01-onboarding.png`（四步引导已重写，`2.5.x-overview.md:102-104`）、`02-library-start.png`（品牌空页已改）、`04-workspace.png`（Ribbon 外壳）、`07-folder-actions.png`、`08-folder-icon.png`（2.3.18 已扩到 11 类/200+ Emoji/24 图形/8 色，见 `features.md:106`） | 操作可用，画面与现状不符 |
| 可复用·界面差异小 | 查看器系列（`viewer-*`、`floating-*`）、筛选系列（`filter-*`）、回收站 `26/27`、`05-inspector`、`06-asset-actions`、`11-tools` | 2.5.1–2.5.3 未改这些面板的结构；若配图需统一为 2.5.4 视觉，也应重拍，但优先级低于上两档 |

> 结论：64 张旧图中，**至少 27 张**（21-library-menu、22-library-index、settings-plugins、settings-appearance、settings-appearance-details、31-dark-theme、32-background、settings-general、settings-general-details、settings-sync、library-sync、12-background-jobs、13-diagnostics、14-about-update、01-onboarding、02-library-start、04-workspace、07-folder-actions、08-folder-icon、settings-assets、settings-browse、settings-ai、settings-ai-details、settings-mcp、20-import-menu、09-tag-manager、19-smart-collection）对应的界面在 2.5.1–2.5.3 有可见改动，必须重拍；其余 37 张按 2.5.4 统一视觉决定是否重拍。

---

## 5. 双语配对与陈旧度

### 5.1 配对现状（12 对 + 1 篇无英文）

| 页面 | 中文行/图 | 英文行/图 | 中文声明版本 | 英文声明版本 | 判定 |
| --- | --- | --- | --- | --- | --- |
| `ai` | 88 / 5 | 88 / 5 | v2.3.21 | v2.3.21 | 同步陈旧 |
| `appearance` | 33 / 4 | 33 / 4 | v2.5.3 | v2.5.3 | 版本已同步，正文都缺 2.5.3 外观能力 |
| `automation` | 46 / 2 | 46 / 2 | v2.3.21 | v2.3.21 | 同步陈旧 |
| `basics` | 185 / 3 | 184 / 3 | v2.3.21 | v2.3.21 | 同步陈旧 |
| `browser-extension` | 15 / 0 | 15 / 0 | v2.4.2 | v2.4.2 | 同步陈旧（内部开发态） |
| `installation` | 37 / 0 | 33 / 0 | v2.5.3 | v2.5.3 | **行数差 4**：中文多一段升级说明（`installation.md:9`） |
| `plugins` | 57 / 0 | 41 / 1 | 无版本（2026-11-17） | v2.3.21 | **严重漂移**：英文缺「服务器安装」渠道、多 1 张旧图 |
| `quick-start` | 72 / 3 | 68 / 3 | v2.3.21 | v2.3.21 | 同步陈旧；中文第 13 行「设置→常规」与英文「Settings→General」同为旧路径 |
| `README` | 59 / 1 | 59 / 1 | v2.5.3 | v2.5.3 | 版本已同步，正文第 31 行两侧都写「主菜单」 |
| `search-and-filters` | 76 / 1 | 74 / 1 | v2.3.21 | v2.3.21 | 同步陈旧 |
| `sync` | 75 / 3 | 64 / 3 | v2.3.21 | v2.3.21 | **行数差 11**：中文有 2.3.18 补充节（`sync.md:58`起）与更长限制说明 |
| `troubleshooting` | 72 / 0 | 76 / 11 个二级标题 | v2.3.21 | v2.3.21 | **结构不同**：英文多一节（11 h2 vs 10 h2） |
| `features` | 547 / 73 | — | v2.5.3 | **无英文** | 缺口：唯一完整图文目录只有中文 |

### 5.2 具体内容差异（可逐条核对）

1. **`plugins` 中英事实相反**：`plugins.md:3`「安装通道已改为服务器目录；GitHub 与本地安装入口不再对用户开放」 vs `plugins.en.md:9-10`「Settings → Plugins → Install；choose a local folder, a local ZIP, or a GitHub address」。2.5.3 实际三渠道全开（`PluginSettingsPage.tsx:1226-1269`：本地 / GitHub / 服务器），**两侧都不完整，中文侧还多一句错误否定**。
2. **`sync` 中文有、英文无**：`sync.md:58-75`「2.3.18 的元数据、缺失与取消处理」；`sync.en.md:58-64` 只有标题「2.3.18 metadata, missing sources and cancellation」+ 1 段（`sync.en.md:64`），无中文侧的 5 条具体操作说明。英文读者拿不到同样的验收边界。
3. **`installation` 中文多出**：`installation.md:9`「从 2.3.21 及更早版本升级…手动下载并覆盖安装一次 2.4.x」，英文 `installation.en.md` 无对应段落（比对 `:3-33`）。
4. **`troubleshooting` 英文多一节**：英文 11 个二级标题（`troubleshooting.en.md:11,19,21,25,29,33,49,68,76` 等），中文 10 个；差异集中在「ZIP/EXE 缩略图」与「加载慢」两节的中英拆分不同（`troubleshooting.md:11,15,19` vs `.en.md:11,76`）。
5. **共同陈旧点（中英都错）**：字体档位。`quick-start.md:37`「字体大小只有 `1`–`4` 四档」、`quick-start.en.md:33` `text-size levels 1–4`，而 2.4.5 已扩到 6 档（`features.md:533`、`docs/releases/v2.4.5.md`），设置页外观提供 6 档（`docs/releases/v2.5.x-overview.md:164`）。

### 5.3 结论与建议

- 中文侧是唯一被持续维护的版本（2026-11-17 / 2026-12-03 两次更新），英文侧最后统一更新停在 2.3.21（2026-10-13）。**当前 12 对双语中只有 4 对的版本声明一致**（appearance、installation、README、browser-extension），且这 4 对正文同样陈旧。
- 建议：本轮重写把英文范围收敛到 **5 篇高频页**（`README.en.md`、`quick-start.en.md`、`installation.en.md`、`troubleshooting.en.md`、`features` 摘要页），其余 `.en.md` 在页首明确「本页为 v2.3.21 译文，尚未与 2.5.4 对齐」或直接下线并在 `docs/README.md` 说明。理由：12 对全量维护在本轮 26 篇重写量下不现实，且现有英文侧已无法逐条对应（§5.2）。

---

## 6. 证据缺口

### 6.1 已由并行修复覆盖（记录，不重复列）

| 原问题 | 现状 | 位置 |
| --- | --- | --- |
| 单测 5109 vs 5110 | 已统一为 5110 | `docs/releases/2.5.x-overview.md:19,191`、`docs/releases/v2.5.3-validation.md:28`、`docs/releases/v2.5.3.md:38`、`docs/qa/superlib-2.5.3-unit.txt:3`（`Tests 5110 passed / 25 skipped`） |
| 桌面 `SuperSetup-2.5.3.exe` | 已改为如实记录「已不在桌面」 | `docs/releases/2.5.x-overview.md:214`、`docs/releases/v2.5.3-validation.md:64`；实测 `Test-Path` = False（2026-12-03 17:00） |
| flaky「重跑通过」 | 已改为「仓库未保留重跑记录」 | `docs/releases/2.5.x-overview.md:20,193,216`、`docs/qa/README.md:45-47` |
| `docs/qa/superlib-2.5.3/` 不存在 | 目录已建（仅 `README.md`） | `docs/qa/superlib-2.5.3/README.md` |
| 静态检查无证据 | 已补日志（typecheck/eslint exit 0） | `docs/qa/superlib-2.5.3-static-checks.log:6,13` |

### 6.2 仍存在的证据缺口（P1）

| # | 缺口 | 位置 | 事实 |
| --- | --- | --- | --- |
| E1 | 已发布发行说明仍宣称 flaky「单独重跑通过」 | `docs/releases/v2.5.3.md:40` | 仓库内只有一次 2.5.3 串行 E2E 日志；末尾为 `1 failed … 94 passed (8.8m)`（`docs/qa/superlib-2.5.3-e2e-serial.log:823-826`），无第二份重跑日志。与 `v2.5.3-validation.md:32` 直接矛盾 |
| E2 | 已发布发行说明仍列桌面安装包备份 | `docs/releases/v2.5.3.md:49` | 与 `v2.5.3-validation.md:64` 矛盾；文件实测不存在 |
| E3 | `docs/qa/` 整目录未跟踪 | `git status --porcelain` 输出 `?? docs/qa/` | 公开文档 `2.5.x-overview.md:198` 链接的 `docs/qa/README.md` 在 GitHub 上不存在 |
| E4 | QA 日志内含本机绝对路径 | `docs/qa/superlib-2.5.3-e2e-serial.log:811`（`<repo>\tests\...`）、`docs/qa/superlib-2.5.3-static-checks.log:8`（`<repo>\src\renderer\App.tsx`） | 若入库会泄漏个人路径；`.gitignore` 只忽略 `*.log`，`unit.txt` 与 `README.md` 仍会被提交，需确认脱敏口径 |
| E5 | 2.5.1 / 2.5.2 无独立验收记录 | 目录只有 `v2.5.0-validation.md`、`v2.5.3-validation.md` | `v2.5.1.md:17`「单元测试与 E2E 全量回归通过（详见仓库 docs/qa/ 日志）」无数字；`v2.5.2.md:16` 同样只有结论。两份 release 的 E2E 日志实际为 `95 passed / 12 skipped`（`docs/qa/superlib-2.5.1-e2e-serial.log` 末尾、`…2.5.2…` 末尾），但未在文档中给出 |
| E6 | `features.md` 宣称的 2.5.3 能力无对应配图 | `features.md:537-545` 新增「2.5.1–2.5.3 Ribbon、流光索引与 13 套主题」小节点名 73 张旧图；`live-2.5.3/` 不存在 | 图文目录出现"新能力 + 全部旧图"的组合，属于图文不符 |
| E7 | `v2.5.1.md:9` 与 2.5.3 实际设置中心不一致 | `v2.5.1.md:9` 列「设置中心…/ 同步 / 拓展设置」为分类 | 2.5.3 设置中心仅 7 类、无拓展分类（`app-settings-sections.ts:63-99`）；同版本内的证据图名 `docs/qa/evidence/superlib-2.5.3/stage3-settings-without-extensions-category.png` 亦指向"无拓展分类" |

### 6.3 未核实项（明确缺证据）

| # | 事项 | 为什么未核实 | 需要什么 |
| --- | --- | --- | --- |
| U1 | macOS 上「主菜单 → 设置」是否仍可达 | 本机为 Windows；Ribbon 仅在 Windows 渲染（`App.tsx:10500`），macOS 回退 toolbar 与原生菜单未实机验证 | macOS 实机截图或源码级菜单注册核验 |
| U2 | `docs/qa/evidence/**` 截图是否含本机路径/toast 遮挡 | 本轮只读审计未逐张读图（75 张 PNG：2.5.1 22、2.5.2 23、2.5.3 30）；其自述见 `docs/qa/README.md:9`（含本机绝对路径、临时库名、测试 toast 与遮挡） | task-2 重拍前的逐张人工复核，或 OCR/路径检测脚本 |
| U3 | 2.5.3 视觉套件 8/8、验收 3/3、打包 UI 冒烟 1/1 的日志 | 仓库内无对应日志文件（`docs/qa/` 只保留 e2e/unit/static 三类） | 2.5.3 视觉与冒烟测试输出 |
| U4 | 「2.3.21 及更早需手动全量安装一次」在 2.5.3 更新源下是否仍成立 | 依赖更新源 `latest.json` 实际内容；审计不联网 | 服务器 `latest.json` 与增量清单快照 |
| U5 | `docs/assets/ui/live-2.2.8/`、`completion-20261010/` 等 4 个图集是否仍被用户文档引用 | 本轮统计到引用 67 次，但仅核对了它们存在，未逐图核对是否描述当前界面 | 逐图集内容审计（低优先级） |

### 6.4 2.5.4 相关新文件（只记录）

| 文件 | 内容摘要 |
| --- | --- |
| `docs/releases/2.5.x-announcement.md`（未跟踪，219 行） | 2.5.0→2.5.4 分版本公告；声明 2.5.3 单测 5110、E2E `94 passed / 1 环境 flaky / 12 skipped`（`:161`），2.5.4 为「界面术语统一为『插件』、危险操作补确认、缩略图条与布局遮罩动效、上侧边栏缩放对齐」（`:16`） |
| `docs/releases/v2.5.3-validation.md`（未跟踪，79 行） | 2.5.3 验收记录：区分「发布时记录」与「本轮复核」；明确未重跑单测/E2E/视觉、未实装安装器（`:72-76`） |
| `docs/plans/2026-12-03-docs-rebuild-2.5.4.md`（未跟踪，100+ 行） | 2.5.4 文档/截图/验收重做计划：协调边界、六条验收标准、IA（新建 `interface.md`、重写 `features.md`）、配图规范 |

---

## 7. 分类判定：必须重写 / 只需标注

### 7.1 判定标准（四条可检验规则）

一条文档被判为「必须重写」需满足任一：
- **R1 入口失效**：包含 §2 表中的失效路径，且该路径是读者完成任务的唯一指引；
- **R2 图文不符**：正文描述的能力/界面与 2.5.3 实际不符（含版本指针、术语、档位数字）；
- **R3 面向当前用户**：目标读者是"现在要使用 2.5.3 的人"，而不是"追溯历史的人"；
- **R4 门面位置**：出现在仓库首页、文档首页或手册首页。

判为「只需加标注」需同时满足：读者为维护者/追溯者、内容为某时点记录、不指导当前操作；处置 = 页首「历史快照」横幅 + 索引分区，不改正文。

### 7.2 A1 · 必须全量重写（26 篇）

| # | 文件 | 命中规则 | 重写要点 | 读者 | 语言 |
| --- | --- | --- | --- | --- | --- |
| A1-01 | `README.md` | R1/R2/R4 | 首屏换 2.5.4 实拍（现 `README.md:22` 为 2.3.17 工作区）；功能清单去掉「主菜单」（`:31`）；修 3 个死锚点（`:40,41,74`）；保留构建边界段（`:74`） | 新用户/评估者 | 中文 |
| A1-02 | `README.en.md` | 同上 | 与 A1-01 同步；标题行补版本 | 英文新用户 | 英文 |
| A1-03 | `docs/README.md` | R1/R2/R4 | 总入口重写：版本指针 2.5.4、六类导航、`current` 文档审查换新 | 全员 | 中文 |
| A1-04 | `docs/user-guide/README.md` | R1/R2/R4 | 手册首页：四条主线 + 界面速览（Ribbon 外壳图） | 新用户 | 中文 |
| A1-05 | `docs/user-guide/README.en.md` | 同上 | 与 A1-04 对应；`:31` 主菜单描述 | 英文新用户 | 英文 |
| A1-06 | `docs/user-guide/quick-start.md` | R1/R2 | 4 条失效路径（`:21,33,37,52`）；字体 `1–4` → `1–6`（`:37`）；入口全部改 Ribbon/品牌菜单 | 新用户 | 中文 |
| A1-07 | `docs/user-guide/quick-start.en.md` | R1/R2 | 同上（`:23,29,33,48` + `:33` 档位） | 英文新用户 | 英文 |
| A1-08 | `docs/user-guide/basics.md` | R1/R2 | `:11,:39` 主菜单；`:169` 路径可保留；补 Ribbon 下的"新建根目录文件夹"位置（原为侧栏标题点击，需按 2.5.3 侧栏核实）；换 3 张图 | 使用者 | 中文 |
| A1-09 | `docs/user-guide/basics.en.md` | R1/R2 | 同上（`:11,:57`） | 使用者 | 英文 |
| A1-10 | `docs/user-guide/appearance.md` | R2 | 重写为 2.5.3 外观：13 预设（`2.5.x-overview.md:133-148`）、0–100 对比度（`:155-159`）、三色种子（`:165`）、6 档字号（`:164`）、预览卡/无障碍下拉（`:161-166`）；`appearance.md:3` 已声明的 v2.5.3 与正文不符 | 使用者 | 中文 |
| A1-11 | `docs/user-guide/appearance.en.md` | R2 | 同上 | 使用者 | 英文 |
| A1-12 | `docs/user-guide/features.md` | R2/R4 | 拆分（见 §8.3）；历史四节（`:423-527`）移出；73 张图全部换新 | 使用者/评估 | 中文 |
| A1-13 | `docs/user-guide/ai.md` | R1/R2 | `:9` 主菜单、`:80` 窗口菜单；补「AI 结果在 Inspector」现状核对 | 使用者 | 中文 |
| A1-14 | `docs/user-guide/ai.en.md` | R1/R2 | 同上 | 使用者 | 英文 |
| A1-15 | `docs/user-guide/sync.md` | R1 | `:11,:18` 主菜单；`:14` 左下卡片（改为库胶囊状态点）；补 2.5.3 索引内嵌 WebDAV 教程（`2.5.x-overview.md:104`） | 使用者 | 中文 |
| A1-16 | `docs/user-guide/sync.en.md` | R1 | 同上 | 使用者 | 英文 |
| A1-17 | `docs/user-guide/plugins.md` | R1/R2 | `:3` 三渠道事实错误、`:9` 双入口错误、`:36` 设置→拓展；术语按 2.5.4 定稿（`插件`）；补「从服务器安装」 | 使用者 | 中文 |
| A1-18 | `docs/user-guide/plugins.en.md` | R2 | 补服务器渠道；与 A1-17 对齐结构 | 使用者 | 英文 |
| A1-19 | `docs/user-guide/automation.md` | R1 | `:18` 旧脚本面板图；MCP 入口语境改品牌菜单 | 进阶用户 | 中文 |
| A1-20 | `docs/user-guide/automation.en.md` | R1 | 同上 | 进阶用户 | 英文 |
| A1-21 | `docs/user-guide/search-and-filters.md` | R2 | 换 1 张图 + 补 2.5.3 条件摘要/反选位置核对 | 使用者 | 中文 |
| A1-22 | `docs/user-guide/search-and-filters.en.md` | R2 | 同上 | 使用者 | 英文 |
| A1-23 | `docs/user-guide/troubleshooting.md` | R1 | `:11,:19,:57` 窗口菜单/主菜单；`:37` 设置→拓展；`:41` 更多工具（有效，保留） | 使用者 | 中文 |
| A1-24 | `docs/user-guide/troubleshooting.en.md` | R1 | 同上（`:11,:49,:68,:29`） | 使用者 | 英文 |
| A1-25 | `docs/user-guide/browser-extension.md` | R1 | `:13` 主菜单→文件；内容仍为内部开发态，可降为「附录」 | 使用者 | 中文 |
| A1-26 | `docs/user-guide/browser-extension.en.md` | R1 | 同上 | 使用者 | 英文 |

> 说明：`installation.md` / `.en.md` 已由 `88c0010` 同步页首版本，但正文增量链仍是 2.5.0→2.5.3 的旧例子（`installation.md:9`：「2.4.9 → 2.5.0 约 4 MB」）；2.5.4 发布后需按新制品表重写 **0.5 篇**（只改「版本升级链」段），故计入 §7.3 而非 A1。

### 7.3 A2 · 必须定向修订（12 条 / 覆盖 13 篇，不必重写主体）

| # | 文件 | 修订点 | 读者 | 语言 |
| --- | --- | --- | --- | --- |
| A2-01 | `docs/user-guide/installation.md` | 升级链/制品表段（`:9`、`:20`）改 2.5.4 | 新用户 | 中文 |
| A2-02 | `docs/user-guide/installation.en.md` | 同上 | 新用户 | 英文 |
| A2-03 | `docs/glossary.md` | 增补 Ribbon/品牌菜单/库胶囊/资源库索引/主题预设/全局对比度/三色种子；统一「插件/拓展」口径（现 `:83-95` 用「插件」） | 全员 | 中文 |
| A2-04 | `PRODUCT.md` | 仅改 `:3` 的版本指针（指向 2.5.4 用户指南） | 维护者 | 英文 |
| A2-05 | `docs/manual/README.md` | `:5`、`:58` 版本指针；入口统一「品牌菜单 → 设置」 | 扩展作者 | 中文 |
| A2-06 | `docs/manual/plugins/development.md` | 3 行版本头 → 新基线；`:395` 死锚点；`:417,419`「后台任务入口」描述按 2.5.3 改写 | 扩展作者 | 中文 |
| A2-07 | `docs/manual/plugins/api-reference.md` | 版本头；`:284` 死锚点；`:367` 工具栏后台任务描述 | 扩展作者 | 中文 |
| A2-08 | `docs/manual/plugins/best-practices.md` | 版本头；`:74` 死锚点 | 扩展作者 | 中文 |
| A2-09 | `docs/manual/plugins/distribution-and-updates.md` | `:25,:32,:154`「设置 → 插件」三处入口；补服务器目录渠道；GitHub 流程标注"2.4.6 起非主渠道、2.5.2 恢复入口" | 扩展作者 | 中文 |
| A2-10 | `docs/manual/scripts/development.md` | 版本头（2.3.18） | 扩展作者 | 中文 |
| A2-11 | `docs/manual/scripts/api-reference.md` | 版本头（2.3.18） | 扩展作者 | 中文 |
| A2-12 | `docs/manual/mcp/{api-reference,development}.md` | **补版本/核对声明**（两篇都没有）；`:7`/`:12` 的「设置 → MCP」入口补「品牌菜单」前缀 | 扩展作者 | 中文 |

### 7.4 B · 只需加「历史快照」标注（134 篇）

| 组 | 篇数 | 文件/目录 | 标注落点 |
| --- | --- | --- | --- |
| 历史发行说明（2.3.x、2.4.x） | 58 | `docs/releases/v2.3.*`（39）、`docs/releases/v2.4.*`（19） | 各页首一行「本页为 X 版本发布记录，界面与入口以当时版本为准」；不逐篇改正文 |
| 开发计划 | 44 | `docs/plans/**` | 目录级：`docs/plans/README.md` 顶部加「历史计划，不代表当前实现」；`2026-12-03-*` 两篇为当前工作文档，保留 |
| 架构快照 | 7 | `docs/architecture/**` | 同 plans；`compatibility-matrix.md` 另需修 34 处绝对路径（见 R-19） |
| 历史审查/结果/边界记录 | 12 | `docs/reference/{documentation-review-2.3.17,2.3.18,2.3.21}.md`、`user-guide-review-2.2.8.md`、`documentation-inventory-2.3.18.md`、`completion-results-2026-10-10.md`、`followup-phase1-results-2026-10-09.md`、`local-upgrades-results-2026-10-10.md`、`release-throughput-2026-10-12.md`、`disk-sync-issues-2026-10-22.md`、`server-filesystem-2026-10-22.md`、`ORIGINS_AND_TECHNICAL_HISTORY.md` | 页首横幅；`documentation-review-2.3.21.md` 需从 `docs/README.md:11` 的「当前文档审查」位置撤下 |
| 决策/时间线/开发纪实 | 5 | `docs/POST_DEVELOPMENT_DECISIONS.md`、`docs/PROJECT_DECISION_AND_RELEASE_HISTORY.md`、`docs/DEVELOPMENT_STORY.md`、`docs/DEVELOPMENT_STORY.en.md`、`docs/product-brief.md` | 页首横幅 + 写明"叙事截止版本" |
| 图集说明 | 8 | `docs/assets/README.md`、6 个 `docs/assets/ui/*/README.md`、`docs/assets/ui/screenshot-audit-2.2.8.md` | 在 `docs/assets/README.md` 顶部加「2.3.17/2.3.18/2.3.19 为历史图集，当前图集见 `live-2.5.x/`」 |

> 134 的算法：58 + 44 + 7 + 12 + 5 + 8 = 134。全仓口径核对：**187 篇**（`docs/**` 184 + 根 `README.md`/`README.en.md` 2 + `PRODUCT.md` 1）= A1 26 + A2 13 + B 134 + C 9 + 维护者当前 3 + 内部证据 2。
> C（当前发布记录，9 篇，需事实校正而非标注）= `v2.5.0.md`、`v2.5.0-validation.md`、`v2.5.1.md`、`v2.5.2.md`、`v2.5.3.md`、`v2.5.3-validation.md`、`2.5.x-overview.md`、`2.5.x-announcement.md`、`2026-10-22-update-source-migration-complete.md`。
> 维护者当前文档（3 篇）= `docs/reference/known-issues-2.3.18.md`、`docs/reference/automatic-update-porting-guide.md`、`docs/REPOSITORY_GUIDE.md`；内部证据（2 篇）= `docs/qa/README.md`、`docs/qa/superlib-2.5.3/README.md`。本审计文件自身不计入 187。

### 7.5 E · 建议新建（8 篇，补 2.5.3 起的文档空白）

| # | 建议文件 | 为什么必须新建 | 读者 | 语言 |
| --- | --- | --- | --- | --- |
| E-01 | `docs/user-guide/interface.md` | Ribbon 三层、品牌菜单 7 分类、库胶囊、折叠、悬浮提示、Esc 规则目前**零文档**（只在 `2.5.x-overview.md` 内部变更记录里） | 全部用户 | 中文（英文摘要） |
| E-02 | `docs/user-guide/library-index.md` | 资源库索引已接管"关闭/删除库"，是 2.5.3 最危险操作所在（安全删除、二次确认），文档只在发行说明里提过一次 | 使用者 | 中文 |
| E-03 | `docs/user-guide/settings-center.md` | 设置 7 分类 + 入口改品牌菜单；现文档把设置内容散落在 features/basics/ai/sync | 使用者 | 中文 |
| E-04 | `docs/user-guide/themes-and-contrast.md` | 13 预设 / 0–100 对比度 / 三色种子是 2.5.3 最大新增能力，现只在 `features.md:537-545` 一段 | 使用者 | 中文 |
| E-05 | `docs/user-guide/background-jobs.md` | 「后台任务」入口三次搬迁（工具栏→右上→品牌菜单/窗口页签），文档只零散提及 | 使用者 | 中文 |
| E-06 | `docs/releases/README.md` | 67 篇发行记录**没有索引**；读者无法判断哪个是当前版本 | 维护者/用户 | 中文 |
| E-07 | `docs/reference/README.md` | 14 篇维护者文档无索引，无法区分"当前排查"与"历史快照" | 维护者 | 中文 |
| E-08 | `docs/user-guide/keyboard-shortcuts.md` | 快捷键散落（`features.md:386-389` 一张旧图 + 各处行内），Ribbon 后提示改为悬浮说明（`2.5.x-overview.md:108`） | 使用者 | 中文 |

### 7.6 D · 建议删除或合并（4 篇）

| # | 文件 | 建议 | 依据 |
| --- | --- | --- | --- |
| D-01 | `docs/reference/documentation-inventory-2.3.18.md`（22.3 KB） | 合并进 `documentation-review-2.3.18.md` 或删除 | 2.3.18 时点的"文档清单"，已被 2.3.21 审查与本审计取代；正文含 1 处指向 `live-2.3.17/README.md` 的相对路径 |
| D-02 | `docs/reference/user-guide-review-2.2.8.md` | 删除 | 2.2.8 时点的用户手册审查，早于当前所有配图，无检索价值 |
| D-03 | `docs/assets/ui/screenshot-audit-2.2.8.md` | 删除 | 同上，针对 2.2.8 图集 |
| D-04 | `docs/assets/ui/live-2.2.8/` | 目录内仅 1 个 `README.md`（无图），但被 38 处引用 | 38 处引用均来自历史文档（`docs/reference/ORIGINS…`、`docs/releases/v2.2.x`）；删除前先确认引用都属历史组，或在 README 中标注"2.2.8 图集已不在版本库" |

---

## 8. 建议的新 IA 与 `features.md` 拆分方案

> 与 `docs/plans/2026-12-03-docs-rebuild-2.5.4.md:39-56` 的既有 IA 对齐：该计划已决定新建 `interface.md`、重写 `features.md`、`manual/**` 只更新入口。本节在其基础上补齐**缺口页、拆分映射与门禁**，不改变其分工边界。
> 与计划唯一命名差异：计划保留 `plugins.md` 文件名（`docs/plans/2026-12-03-docs-rebuild-2.5.4.md:51`），本审计建议改名 `extensions.md`；若以 URL 稳定为先，可保留文件名只改标题与术语。

### 8.1 目标 IA（目录树）

```
README.md / README.en.md          ← 门面：2.5.4 实拍首图 + 4 条能力 + 安装 + 文档地图
docs/
  README.md                       ← 文档地图（六类导航 + 版本指针单一来源 + 证据边界）
  user-guide/                     ← 面向当前用户（中文全量；英文 5 篇）
    README.md / README.en.md      ← 手册首页：四条主线 + 界面速览
    quick-start.md / .en.md       ← 安装→建库→导入→认识界面→可选配置
    interface.md                  ← 【新】Ribbon 三层、品牌菜单、库胶囊、折叠、悬浮提示、Esc、快捷键
    library-index.md              ← 【新】索引浮窗、目录树预览、右键六项、安全删除、WebDAV 引导、自动退出当前库
    settings-center.md            ← 【新】7 分类导航 + 各分类一页速查
    themes-and-contrast.md        ← 【新】13 预设 / 对比度 / 三色种子 / 字号 6 档 / 壁纸与透明度
    basics.md / .en.md            ← 库、导入、组织、浏览、查看器（瘦身，去掉外观/设置/同步章节）
    search-and-filters.md / .en.md
    ai.md / .en.md
    extensions.md / .en.md        ← 由 plugins.md 改名（2.5.4 术语定稿后）
    sync.md / .en.md
    automation.md / .en.md
    background-jobs.md            ← 【新】扫描/缩略图/媒体/AI 队列 + 诊断日志入口
    troubleshooting.md / .en.md
    features.md                   ← 功能地图（≤120 行，只做索引与一句话）
    appendix/                     ← 低频/内部态
      browser-extension.md / .en.md
  manual/                         ← 扩展作者（中文；API 契约不动，只改入口与版本头）
  releases/
    README.md                     ← 【新】发行索引：当前 2.5.4，2.5.x，2.4.x 归档，2.3.x 归档
    v2.5.4.md / v2.5.4-validation.md
    v2.5.x-overview.md / 2.5.x-announcement.md
    v2.5.3.md / -validation.md …
    archive/                      ← 2.4.x、2.3.x（只加横幅，不移动文件也可）
  reference/                      ← 维护者档案
    README.md                     ← 【新】索引：当前排查（known-issues、porting-guide）/ 历史快照
    known-issues-*.md             ← 页首标适用版本区间
    ORIGINS_AND_TECHNICAL_HISTORY.md  ← 历史快照横幅
  assets/ui/live-<ver>/           ← 每版一套：manifest.json + SHOTS.md + README.md
  qa/                             ← 内部证据（不进用户导航；README 说明隐私边界）
```

### 8.2 每类文档的读者/语言/位置

| 类 | 目标读者 | 语言 | 位置 | 维护节奏 |
| --- | --- | --- | --- | --- |
| 门面（README*） | 新建库前评估者 | 中 + 英 | 仓库根 | 每个功能版本 |
| 使用手册·核心 | 普通使用者 | 中全量 + 英 5 篇 | `docs/user-guide/` | 每个 UI 版本 |
| 使用手册·界面导览 | 新用户/回归用户 | 中（英摘要） | `docs/user-guide/interface.md` | UI 改版时 |
| 使用手册·低频 | 特定场景用户 | 中 | `appendix/` | 按需 |
| 扩展作者手册 | 插件/脚本/MCP 开发者 | 中（API 标识英文） | `docs/manual/` | API 变更时 |
| 发行记录 | 维护者 + 升级用户 | 中 | `docs/releases/` | 每版本 |
| 维护者档案 | 维护者 | 中 | `docs/reference/` + `plans/` + `architecture/` | 只增不改 |
| 证据 | 维护者 | 中（日志英文） | `docs/qa/` | 每次验证 |
| 配图 | — | 图内文案中文 | `docs/assets/ui/live-<ver>/` | 每版本重拍 |

### 8.3 `features.md` 拆分映射（现 547 行 / 73 图 → 11 个页面）

| 现章节（行） | 图数 | 去向 |
| --- | --- | --- |
| `:32` 安装、引导与资源库 | 8（`:38,44,46,52,54,60,62,68`） | `quick-start.md`（引导/建库）+ `library-index.md`（索引/库菜单）+ `basics.md`（库设置/忽略） |
| `:70` 导入、冲突与原位链接 | 4（`:76,82,94` + `:88`） | `basics.md`（导入/冲突/链接目录/资产设置） |
| `:96` 文件夹、标签、合集与图标 | 6（`:102,108,114,120,122,128`） | `basics.md` 组织段 |
| `:130` 浏览、选择与资产属性 | 3（`:136,142,148`） | `basics.md` 浏览段 |
| `:150` 搜索、筛选、排除与反选 | 10（`:156,162,168,174,180,186,192,198,204,206`） | 并入现有 `search-and-filters.md`（该页目前只有 1 张图，正好吸收） |
| `:208` 媒体查看器与悬浮预览 | 9（`:214,220,226,232,238,244,246,252,254`） | 新建 `viewers.md`（或 `basics.md#查看器`，二选一，不要两处都写） |
| `:256` 文件操作、回收站与撤销 | 4（`:262,264,270,272`） | `basics.md` 文件操作段 |
| `:274` AI 分析与自然语言查找 | 5（`:280,286,288,294,300`） | 并入 `ai.md` |
| `:302` 脚本、拓展与 MCP | 4（`:308,319,327,333`） | 拆入 `automation.md`（脚本/MCP）+ `extensions.md`（拓展） |
| `:335` WebDAV 同步 | 3（`:341,347,349`） | 并入 `sync.md`（注意 `:349` 为已失效的「左下角资源库菜单」入口图，需替换） |
| `:351` 外观交互与通用设置 | 9（`:357,359,365,367,373,375,381,383,389`） | 拆入 `themes-and-contrast.md`（`:373,375,381,383`）+ `settings-center.md`（`:357,359,365,367`）+ `interface.md`（`:389` 快捷键悬浮提示） |
| `:391` 后台任务诊断与更新 | 5（`:397,403,409,413,415`） | 新建 `background-jobs.md`（`:397,403`）+ 更新段保留在 `installation.md`/关于（`:409,413,415`） |
| `:421` 浏览器扩展 | 1（`:421`） | `appendix/browser-extension.md` |
| `:423-491` 2.3.18 补齐（历史） | 0（就地引用 2.3.18 图集） | 移入 `docs/releases/v2.3.18.md` 或 `docs/reference/legacy-feature-notes.md` |
| `:492-518` 2.3.19 查看器/组织（历史） | 3（`packaged-2.3.19/`） | 同上，移入 `v2.3.19.md` |
| `:519-526` 2.3.21 加载状态（历史） | 0 | 同上，移入 `v2.3.21.md` |
| `:527-545` 2.4.x–2.5.3 升级说明 | 0 | 保留指针，正文改链 `2.5.x-overview.md` |
| `:546` 覆盖与维护说明 | 0 | 保留为 `features.md` 末尾 |

拆分后 `features.md` 目标：**≤120 行、0 张图**，只保留「功能地图 + 每类一句话 + 链接 + 版本指针」。图文细节全部下沉到 11 个专题页，每页 3–10 张新图。

### 8.4 建议的四道文档门禁（防再次累积）

| 门禁 | 检查内容 | 失败示例（当前快照） |
| --- | --- | --- |
| G1 断链 | 所有相对链接与锚点可解析 | 14 死锚点 + 86 缺失目标；根 README 3 处 |
| G2 版本指针唯一 | 除 `releases/**` 与历史档案外，任何页首不得出现 < 当前版本的版本号；当前版本只允许在一处定义 | 29 篇低于 2.5.3；`docs/README.md:7` 仍写 2.5.0 |
| G3 配图完整性 | 文档引用的图必须在 `assets/ui/live-<当前版本>/` 内，且 `manifest.json` 有记录 | 118 次引用全部指向 2.3.17；`live-2.5.3/` 不存在 |
| G4 无本机路径 | 文档与入库证据不得含 `C:\Users\<name>`、`/home/<name>`、`tmp/...` | `compatibility-matrix.md` 34 处；`docs/qa/*.log` 2 处 |

---

## 9. 逐条处置建议表

> 优先级只分两档：**P1** = 在 2.5.4 文档重写/发布前必须完成；**P3** = 随 2.5.4 之后的整理批次完成（归档标注类）。

| # | 问题 | 位置 | 处置 | 级 |
| --- | --- | --- | --- | --- |
| R-01 | `docs/README.md` 仍称「当前正式发行 2.5.0」，且列表止于 2.5.0 | `docs/README.md:7,12,28,54,56` | 改为 2.5.4 基线 + 六类导航 | P1 |
| R-02 | 15 篇 user-guide 版本头停在 v2.3.21 | `ai/automation/basics/quick-start/search-and-filters/sync/troubleshooting` 中英 `:3` | 重写时统一版本头（与 A1 合并执行） | P1 |
| R-03 | `plugins.md:3` 三渠道事实错误 | `docs/user-guide/plugins.md:3` | 删「GitHub 与本地入口不再开放」，改为三渠道并列（`PluginSettingsPage.tsx:1226-1269`） | P1 |
| R-04 | `plugins.en.md` 缺服务器渠道 | `docs/user-guide/plugins.en.md:9-10` | 补「Install from server」 | P1 |
| R-05 | 27 处「主菜单 →」 | §2.2 表 A | 按新路径逐条改；「设置 → X」保留分类名 | P1 |
| R-06 | 5 处「设置 → 拓展」 | §2.2 表 C | 改「品牌菜单 → 拓展管理 / 常用 → 拓展」 | P1 |
| R-07 | 7 处「窗口 → 后台任务」 | §2.2 表 D | 改「窗口与模块 → 系统监控 → 后台任务」或品牌菜单 | P1 |
| R-08 | 4 处 + 5 图「左下角资源库卡片」 | §2.2 表 B | 文字改库胶囊；图重拍 | P1 |
| R-09 | 118 次旧图引用 | §4.2；`features.md` 73 次 | 随 task-2 新图集整体替换；`features.md` 拆分后按 §8.3 分配 | P1 |
| R-10 | 根 README 首屏是 2.3.17 旧界面 | `README.md:22`、`README.en.md:22` | 换 2.5.4 工作区/外壳实拍 | P1 |
| R-11 | 根 README 3 个死锚点（中英各 3） | `README.md:40,41,74`；`README.en.md:40,41,76` | 锚点改为实际标题 slug，或给标题加显式 `<a id>` | P1 |
| R-12 | 手册首页 4 个死锚点 | `docs/user-guide/README.md:5`、`README.en.md:5` | 同上 | P1 |
| R-13 | `manual` 3 处 `#content-read` 死锚点 | `manual/plugins/api-reference.md:284`、`best-practices.md:74`、`development.md:395` | 改指 `manual/scripts/api-reference.md:218`（`assets.readContent`） | P1 |
| R-14 | 3 处链接指向不存在的 `live-2.5.3/README.md` | `docs/qa/README.md:5`、`docs/releases/v2.5.3.md:4`、`docs/releases/v2.5.3-validation.md:75` | 等 task-2 交付；未交付前改为文字说明 | P1 |
| R-15 | `v2.5.3.md` 宣称 flaky 重跑通过 | `docs/releases/v2.5.3.md:40` | 改为与 `v2.5.3-validation.md:32` 一致 | P1 |
| R-16 | `v2.5.3.md` 宣称桌面安装包备份存在 | `docs/releases/v2.5.3.md:49` | 改为「曾复制用于核对，当前不存在」 | P1 |
| R-17 | `docs/qa/` 未跟踪但被公开文档链接 | `2.5.x-overview.md:198`、`docs/qa/README.md:3` | 决定：入库最小集（README + unit.txt + superlib-2.5.3/README.md）并把 `*.log`/`evidence` 保持忽略；或从公开文档移除链接 | P1 |
| R-18 | QA 日志含本机绝对路径 | `docs/qa/superlib-2.5.3-e2e-serial.log:811`、`static-checks.log:8` | 入库前替换为 `<repo>`；或在 `docs/qa/README.md` 标注"本机路径不脱敏，不入库"并确认已忽略 | P1 |
| R-19 | `compatibility-matrix.md` 34 处本机绝对路径 + `tmp/` 死链 | `docs/architecture/2026-10-08-stage-a/compatibility-matrix.md:7,21-26,34-57` | 改仓库相对路径或去掉链接保留文字 | P1（会进公开仓库） |
| R-20 | `v2.5.1.md:9` 与 2.5.3 设置中心不符 | `docs/releases/v2.5.1.md:9` | 加注「2.5.2 起设置中心不再含拓展分类」 | P3 |
| R-21 | 2.5.1/2.5.2 无验收记录 | `docs/releases/` | 新增 `v2.5.1-validation.md`/`v2.5.2-validation.md`，至少记录日志中的 `95 passed / 12 skipped` | P3 |
| R-22 | `features.md` 547 行 / 73 图混历史 | `docs/user-guide/features.md` | 按 §8.3 拆分 | P1 |
| R-23 | 4 篇历史页需加「历史快照」横幅 | §7.4 | 逐页首行加横幅（可在 2.5.4 发布后批次做） | P3 |
| R-24 | `ORIGINS` 49 处相对路径错写 + 「零断链」旧结论 | `docs/reference/ORIGINS_AND_TECHNICAL_HISTORY.md:1631,1635…` | 归档横幅中说明；顺手修 `reference/`→`../` 前缀 | P3 |
| R-25 | `documentation-review-2.3.21.md` 被标为「当前文档审查」 | `docs/README.md:11` | 撤下「当前」定位，改指 `documentation-audit-2.5.3.md` | P1 |
| R-26 | 2 篇 MCP 手册无版本声明 | `manual/mcp/*` 文件头 | 补「核对版本」行 | P3 |
| R-27 | 术语「通用/常规」混用 | `features.md:23,351,355,357,359` | 统一「常规」 | P1 |
| R-28 | 「拓展/插件」待定 | 全仓 | 按 2.5.4 定稿后一次性替换；本审计不改 | P1（2.5.4 后） |
| R-29 | 字体档位 `1–4` vs `1–6` | `quick-start.md:37`、`quick-start.en.md:33` | 改 6 档 | P1 |
| R-30 | 4 篇可删/可合并文档 | §7.6 | 按 D-01…D-04 处置 | P3 |
| R-31 | 8 篇应新建页面 | §7.5 | 随 2.5.4 重写补齐（`interface.md` 已在其计划内） | P1 |
| R-32 | 无发行索引 / 无 reference 索引 | `docs/releases/README.md`（缺）、`docs/reference/README.md`（缺） | 新建两份索引 | P3 |
| R-33 | 双语英文侧落后 1–2 版 | §5 | 收敛英文范围（5 篇）或逐页加「译文未与当前版本对齐」声明 | P1 |
| R-34 | `docs/qa/evidence/**` 截图未逐张核验 | `docs/qa/evidence/`（75 张 PNG：2.5.1 22、2.5.2 23、2.5.3 30） | task-2 重拍时不做复用；如需保留，逐张核路径/toast | P3 |
| R-35 | 四道门禁未落地 | §8.4 | 在截图/文档流水线里加 G1–G4 检查 | P1 |

---

## 附：审计方法与可复现命令

| 检查 | 方法 | 结果 |
| --- | --- | --- |
| 文件清单 | `Get-ChildItem docs -Recurse -File -Filter *.md` | 184 篇 |
| 版本指针 | 逐文件读前 3–6 行 + `Select-String` 版本号 | 29 篇漂移 |
| 失效导航 | 对 user-facing 文档筛查主菜单／左下角／设置→／窗口→ 四类路径 | 43 条 |
| 断链·文件 | 解析全部 `[]()` 目标，`Test-Path` 相对解析 | 86 处缺失 |
| 断链·锚点 | GitHub slug 规则（字母数字/汉字/`-`/`_` 保留，空格逐字转 `-`）比对标题 | 14 处 |
| 旧图引用 | `!\[([^\]]*)\]\([^)]*assets/ui/…/([^)\s]+)\)` 提取行号/图名 | 118 次 / 64 图 |
| 入口核实 | 只读阅读 `Ribbon.tsx`、`App.tsx`、`app-settings-sections.ts`、`PluginSettingsPage.tsx`、`zh-CN.ts` | §2.1 |
| 证据核实 | 读 `docs/qa/*`、`Test-Path` 桌面安装包、`git status` | §6 |

> 复现说明：以上均为只读操作；`Test-Path "$env:USERPROFILE\Desktop\SuperSetup-2.5.3.exe"` 返回 `False`（2026-12-03 17:00 实测）。

---

## 统计表（验收用汇总）

| 指标 | 数值 | 口径 / 明细位置 |
| --- | --- | --- |
| **版本漂移条数** | **29 篇** | §1.2；另有 9 篇已由 `88c0010` 同步至 2.5.3 |
| **断链数** | **100 处** = 文件目标缺失 **86** + 锚点不存在 **14** | §3.1（14 条逐行列出行号）、§3.2（86 条按组给出） |
| **旧图引用数** | **118 次图片嵌入 / 64 张不同图**（`live-2.3.17`），全部旧图集合计 **192 次引用** | §4.1、§4.2（按文档逐行列出）；`live-2.5.3/` 现有 0 张 |
| **必须重写文件数** | **26 篇**（全量重写）+ **13 篇**（定向修订）= **39 篇** | §7.2、§7.3（逐篇给出重写要点） |
| **只需标注文件数** | **134 篇**（含 4 篇建议删除/合并） | §7.4（按 6 组给出篇数与落点） |
| 建议新建 | 8 篇 | §7.5 |
| 当前发布记录需事实校正 | 9 篇 | §7.4 注 |
| 失效导航路径条目 | 43 条 / 16 篇 | §2.2（A 27 / B 4 / C 5 / D 7） |
| 双语配对 | 12 对 + 1 篇无英文；4 对版本声明一致 | §5.1 |
| 未核实事项 | 5 项（U1–U5） | §6.3 |

> 全仓口径：187 篇 = A1 26 + A2 13 + B 134 + C 9 + 维护者当前 3 + 内部证据 2。本审计文件自身不计入。