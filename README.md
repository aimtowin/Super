<div align="center">

[English](README.en.md) | **简体中文**

</div>

# Super Lib v2.5.3

<div align="center">

<img src="docs/assets/ui/super-Logo.png" alt="Super Lib 标志" width="160" />

</div>

Super Lib 是一款完全免费的本地素材管理应用。把图片、视频、音频和模型放进一个工作区，用文件夹、标签、颜色筛选与合集整理素材，也可以按需配置 AI 分析和自己的界面外观。

> **[完整图文功能指南：从导入、整理到 AI、插件与自动化](docs/user-guide/features.md)**
> 每项功能配真实运行截图、入口、操作步骤和限制；原功能配图基于 Windows x64 **2.3.17**，补齐章节来自 **2.3.18 源码隔离进程**，新查看器配图来自 **2.3.19 实际成品**；拍摄版本与验收范围分别标注。

[下载 Windows 安装包](https://github.com/aimtowin/Super/releases/latest/download/SuperSetup.exe) · [查看版本与其他下载文件](https://github.com/aimtowin/Super/releases/latest) · [快速上手](docs/user-guide/quick-start.md) · [反馈问题](https://github.com/aimtowin/Super/issues)

![Super Lib 2.3.17：隔离演示资源库的画布、导航和属性面板](docs/assets/ui/live-2.3.17/04-workspace.png)

## 从一个本地资产库开始

1. 下载并安装 `SuperSetup.exe`，打开 Super Lib。
2. 在本机磁盘中选择位置创建资产库，建议使用固态硬盘，并为素材与预览缓存留出空间。
3. 按需在「设置 → AI」配置 AI 服务，在「设置 → 外观」调整主题、背景与字体大小。这两步都可以跳过。
4. 导入素材或链接已有文件夹，开始浏览、筛选和整理。

应用本身完全免费。可选的第三方 AI 服务可能另行收费，费用由所选服务商决定。

## 功能概览

- **多类型资产**：管理图片、视频、音频、3D 模型、文本及其他可识别文件；不支持内置预览的文件仍可纳入资源库并通过外部应用打开。
- **组织与发现**：文件夹、标签、评分、喜欢、描述、色卡、合集、过滤、排序和范围内全文检索。
- **本地优先**：托管导入会复制素材进入资源库；链接文件夹则原位引用外部目录。资源库数据保存在本机，可按需使用 WebDAV 在设备间同步。
- **浏览与预览**：缩略图、视频预览、资源信息、查看器和后台派生任务均以不阻塞浏览为原则。
- **结构与个性化**：Markdown 源码／渲染切换、ZIP 只读成员浏览、库内图片自选文件夹封面；查看器近边显示工具栏、全屏切图与可逆缺失链接隐藏，详见 [2.3.19 图文说明](docs/user-guide/features.md#2319-查看器与资源组织)。
- **悬浮参考内容**：将当前图片或 PDF 放入可移动、可缩放的置顶浮窗，同时自动最小化主窗口；详见[悬浮预览](docs/user-guide/basics.md#floating-image-preview)。
- **统一悬浮说明**：按钮、侧栏和素材名称等提示统一显示在右下角，避免重复浮层遮挡操作，详见[提示气泡](docs/user-guide/basics.md#hover-hints)。
- **可读的筛选与图标**：颜色、标签、形状等筛选支持包含/排除和条件摘要；文件夹、链接目录、合集和智能合集可设置 Emoji 图标。
- **自动化与扩展**：支持插件、受控自动化脚本和 MCP 本机连接；所有写入能力受权限、执行计划与风险确认约束。
- **AI 分析与查找**：为受支持媒体生成描述和标签，并用自然语言查找已分析素材、创建临时智能合集。AI 是可选功能，需自行配置服务。
- **自定义外观**：13 套明暗主题预设（45 语义 Token）、0–100 全局对比度、三色种子实时派生、自定义背景和 1–6 档应用字体大小（默认第 4 档）。
- **外部资源库**：可打开符合支持条件的外部资源库。

## 安装与使用

本次源码版本为 `v2.5.3`，详细变更见 [2.5.x 升级总览](docs/releases/2.5.x-overview.md) 与 [2.5.3 发行说明](docs/releases/v2.5.3.md)。更新源为服务器 IP 直连（`https://43.142.93.106`）；2.5.0–2.5.2 客户端可增量升级到 2.5.3（2.5.2 / 2.5.1 → 2.5.3 约 3.4 MB，2.5.0 → 2.5.3 约 4.2 MB），其余版本回退完整包。首次安装请下载 `SuperSetup.exe`；2.3.21 及更早版本无法自动发现新版本，需要手动覆盖安装一次。其他平台的安装包以发布页实际附件为准。

资产库保存在创建时选择的位置。导入会复制素材进入库；链接文件夹会引用原位置的文件，原目录需要保持可访问。详情见[快速上手](docs/user-guide/quick-start.md)。

详细的安装、导入、浏览、同步、AI、插件和故障排查说明见[使用手册](docs/user-guide/README.md)。

## 反馈与许可

遇到 Bug 可以在 [GitHub Issues](https://github.com/aimtowin/Super/issues) 提交，也可以通过作者发布 Super Lib 的社媒平台反馈。请附上应用版本、操作步骤、预期结果、实际结果和必要截图；具体格式见[故障排查](docs/user-guide/troubleshooting.md)。

Super Lib 免费使用。仓库代码许可见 [MIT LICENSE](LICENSE)，第三方组件和素材许可见 [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md)。

## 本地构建

需要 Node.js 24（见 `.nvmrc`）。原生开发目标为 macOS arm64 与 Windows x64；不要在 SMB/NAS 挂载目录中构建。

```bash
npm ci --registry=https://registry.npmjs.org
npm run rebuild:native
npm start
```

常用验证与打包命令：

打包前置边界：当前干净 checkout 不包含成品校验所需的 `docs/internal/skills/super-automation/automation-api.d.ts`，也没有可用的公开生成 CLI。缺少匹配声明时，`npm run package` 会在成品门禁失败；不要跳过校验或把旧本机文件视为公开 SDK。开发启动与类型检查成功不等于可直接完成发行构建，详见[构建准备缺口](docs/reference/known-issues-2.3.18.md#clean-checkout-build-gap)。

```bash
npm run lint
npm run typecheck
npm run test
npm run test:e2e
npm run package
npm run make:inno
```

`npm run make:inno` 在 Windows 生成 `out/make/inno/SuperSetup.exe`。构建、交付与扩展接口的边界以仓库脚本和[扩展作者手册](docs/manual/README.md)为准。

## 文档

2.5.1–2.5.3 的双层立体 Ribbon、1:1 流光玻璃资源库索引与 13 套主题色彩引擎见[2.5.x 升级总览](docs/releases/2.5.x-overview.md)与[2.5.3 发行说明](docs/releases/v2.5.3.md)；2.5.0 的启动更新自恢复、图片素材生成双渠道与流式下载进度及 2.4.x 性能/拓展演进见[2.5.0 更新说明](docs/releases/v2.5.0.md)与[验收记录](docs/releases/v2.5.0-validation.md)；2.4.2 的启动、布局与查看器按需加载改进见[2.4.2 更新说明](docs/releases/v2.4.2.md)与[验收记录](docs/releases/v2.4.2-validation.md)；自动更新验证与 2.3.21 性能改进见[2.4.1 更新公告](docs/releases/v2.4.1-announcement.md)与[验收记录](docs/releases/v2.4.1-validation.md)；[2.4.0 换源说明](docs/releases/v2.4.0.md)及[2.3.21 画布优先修复](docs/releases/v2.3.21.md)保留历史记录。此前[2.3.20 侧栏修复](docs/releases/v2.3.20.md)及[2.3.19 查看器升级](docs/releases/v2.3.19.md)保留历史记录。前轮[软件本体补齐结果](docs/reference/completion-results-2026-10-10.md)及首批结果保留历史语境。

| 文档 | 内容 |
| --- | --- |
| [当前已知问题](docs/reference/known-issues-2.3.18.md) · [当前文档审查](docs/reference/documentation-review-2.3.21.md) | 成品 Console 故障、构建准备缺口及当前核对边界 |
| [本地发布工具耗时复核](docs/reference/release-throughput-2026-10-12.md) | 本地增量阶段实测；优化源码尚未同步到公开 main，不是新版本发行或现成 CLI 指南 |
| [完整图文功能指南](docs/user-guide/features.md) | 每项用户功能的真实截图、入口、用法与边界 |
| [后续开发决策与优化里程碑](docs/POST_DEVELOPMENT_DECISIONS.md) | 接力开发的真实决策、52 个版本节点、349 条对话索引及未完成事项 |
| [审计后修复进度](docs/reference/followup-phase1-results-2026-10-09.md) · [分阶段升级计划](docs/plans/2026-10-09-followup-upgrades.md) | 历史第一阶段检查点；当前补齐及发布状态见本页上方最新结果 |
| [修复前缺陷快照](docs/plans/confirmed-unfixed-2026-10-09.md) | 保留隔离复现和已发行 2.3.17 的数据安全提醒 |
| [快速上手](docs/user-guide/quick-start.md) | 从下载安装到创建资产库、可选配置和第一次导入 |
| [外观设置](docs/user-guide/appearance.md) | 深浅主题、自定义背景、字体大小与实际界面配图 |
| [使用手册](docs/user-guide/README.md) | 安装、导入、浏览、搜索、标签、合集、同步、AI、插件与故障排查 |
| [扩展作者手册](docs/manual/README.md) | 插件、自动化脚本和 MCP 的开发指南与 API 参考 |
| [产品简报（历史规划）](docs/product-brief.md) | 产品方向与早期范围；当前操作请以使用手册为准 |
| [术语表](docs/glossary.md) | 资源库、自动化、插件、同步等领域定义 |

第三方组件、媒体运行时和素材的许可信息见 [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md) 及各组件随附的许可文件。

维护者可运行 `node --test scripts/docs/audit-docs.test.mjs` 与 `node scripts/docs/audit-docs.mjs` 检查本地文档引用。仓库分类与清理边界见[仓库指南](docs/REPOSITORY_GUIDE.md)，本次修订证据见[2.3.21 文档核对](docs/reference/documentation-review-2.3.21.md)；[2.3.18 审查](docs/reference/documentation-review-2.3.18.md)保留原时点。

[开发纪实](docs/DEVELOPMENT_STORY.md) · [开源致谢](docs/DEVELOPMENT_STORY.md#致谢)
