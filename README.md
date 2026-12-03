<div align="center">

[English](README.en.md) | **简体中文**

</div>

# Super Lib v2.5.4

<div align="center">

<img src="docs/assets/ui/super-Logo.png" alt="Super Lib 标志" width="160" />

</div>

Super Lib 是一款完全免费的本地素材管理应用。把图片、视频、音频和模型放进一个工作区，用文件夹、标签、颜色筛选与合集整理素材，也可以按需配置 AI 分析和自己的界面外观。

2.5.4 完成了界面外层的收尾：上侧边栏放大到 144px 并去掉命令分组小字、排序与 AI 查找改为 1:1 图标按钮；「拓展」在全界面统一改名为「插件」，设置左导航增至八类；资源库索引单击只展开一级目录；关闭最后一个工作区会进入空白欢迎页；「正在切换布局…」遮罩偶发常驻的问题已修复。

> **[使用手册](docs/user-guide/README.md)** · **[界面导览](docs/user-guide/interface.md)** · **[功能地图](docs/user-guide/features.md)**
> 全部界面配图为 Windows x64 **2.5.4 打包版**在隔离演示库中的实拍，2 倍分辨率采集，不含真实素材与本机路径。

[下载 Windows 安装包](https://github.com/aimtowin/Super/releases/latest/download/SuperSetup.exe) · [查看版本与其他下载文件](https://github.com/aimtowin/Super/releases/latest) · [2.5.4 更新说明](docs/releases/v2.5.4.md) · [快速上手](docs/user-guide/quick-start.md)

![Super Lib 2.5.4：上侧边栏、演示资源库画布与右侧属性面板](docs/assets/ui/live-2.5.4/2.5.4-workspace.png)

## 从一个本地资源库开始

1. 下载并安装 `SuperSetup.exe`，打开 Super Lib。
2. 在品牌空页选择「创建资源库」，在本机磁盘中选择位置。建议使用固态硬盘，并为素材与预览缓存留出空间。
3. 按需从左上角应用图标打开品牌菜单，进入「外观」「AI」等设置分类。这两步都可以跳过。
4. 导入素材或链接已有文件夹，开始浏览、筛选和整理。

应用本身完全免费。可选的第三方 AI 服务可能另行收费，费用由所选服务商决定。

## 界面速览

- **上侧边栏（Ribbon）**：展开时高 144px，第一层是常用 / 资源库 / 窗口与模块三个页签，第二层是命令带；折叠后只留 48px。命令带可横向滚动，滚动条悬停才出现。
- **品牌菜单**：左上角应用图标打开，含八个设置分类（常规、资产、外观、浏览、AI、MCP、同步、插件），以及插件管理、后台任务、关于 Super Lib、查看诊断日志、检查更新。
- **库胶囊**：第二层右侧的 1:1 方形按钮，显示当前库首字与同步状态，点开切换最近资源库。
- **资源库索引**：1:1 浮窗，左列「我的资源库」列出全部登记库；单击展开该库的一级目录，双击进入；右键提供复制仓库 ID、重命名、移动、在资源管理器中显示、从列表移除、从硬盘删除（二次确认）。
- **设置中心**：左侧八类目录 + 右侧内容；「插件」分类页里有插件管理入口与已安装插件列表。

![上侧边栏：三个页签、命令带与库胶囊](docs/assets/ui/live-2.5.4/2.5.4-ribbon-home.png)

## 功能概览

- **多类型资产**：图片、视频、音频、3D 模型、文本及其他可识别文件；不支持内置预览的文件仍可纳入资源库并通过外部应用打开。
- **组织与发现**：文件夹、标签、评分、喜欢、描述、色卡、合集、智能合集、筛选、排序与范围内全文检索。
- **本地优先**：托管导入复制素材进库；链接文件夹原位引用外部目录。数据保存在本机，可按需用 WebDAV 在设备间同步。
- **浏览与预览**：缩略图、视频预览、属性面板、查看器与后台派生任务以不阻塞浏览为原则。
- **查看器**：图片、视频、音频、3D、PDF、文本与 HTML 各有对应视图；缩略图条只滚动自身；图片与 PDF 可放入置顶浮窗参考。
- **统一悬浮提示**：按钮、侧栏与素材名称的提示统一显示在右下角，内容为「操作 + 快捷键」。
- **可读的筛选与图标**：颜色、标签、形状等筛选支持包含/排除与条件摘要；文件夹、链接目录、合集与智能合集可设置 Emoji 图标。
- **自动化与扩展**：插件（本地 / GitHub / 服务器三渠道安装）、受控自动化脚本、MCP 本机连接；写入能力受权限、执行计划与风险确认约束。
- **AI 分析与查找**：为受支持媒体生成描述与标签，再用自然语言查找已分析素材、创建临时智能合集。AI 可选，需自行配置服务。
- **自定义外观**：13 套主题预设（各含明暗两套）、0–100 全局对比度、三色种子实时派生、背景壁纸、6 档应用字号。
- **外部资源库**：可打开符合支持条件的外部资源库。

## 安装与使用

本次源码版本为 `v2.5.4`，验证范围见 [2.5.4 验证记录](docs/releases/v2.5.4-validation.md)，逐项变更见 [2.5.4 更新说明](docs/releases/v2.5.4.md)。更新源为服务器 IP 直连（`https://43.142.93.106`）；2.5.0 / 2.5.1 / 2.5.2 / 2.5.3 客户端可增量升级到 2.5.4（单包 3.3–4.4 MB），其余版本回退完整包。首次安装请下载 `SuperSetup.exe`；2.3.21 及更早版本无法自动发现新版本，需要手动覆盖安装一次。其他平台的安装包以发布页实际附件为准。

资源库保存在创建时选择的位置。导入会复制素材进库；链接文件夹引用原位置的文件，原目录需要保持可访问。详见[快速上手](docs/user-guide/quick-start.md)与[安装与更新](docs/user-guide/installation.md)。

## 文档

| 文档 | 内容 |
| --- | --- |
| [使用手册](docs/user-guide/README.md) | 全部章节入口与推荐阅读顺序 |
| [界面导览](docs/user-guide/interface.md) | 上侧边栏、品牌菜单、库胶囊、资源库索引、设置中心、Esc 与悬浮提示 |
| [功能地图](docs/user-guide/features.md) | 一页看全功能分类，逐项链到对应章节 |
| [文档总索引](docs/README.md) | 使用、进阶、版本证据与历史归档的完整导航 |
| [2.5.4 更新说明](docs/releases/v2.5.4.md) · [验证记录](docs/releases/v2.5.4-validation.md) · [2.5.x 更新公告](docs/releases/2.5.x-announcement.md) | 本版变更、验证范围与版本主线 |
| [扩展作者手册](docs/manual/README.md) | 插件、脚本与 MCP 的开发指南与 API 参考 |
| [术语表](docs/glossary.md) | 资源库、工作区、插件、自动化、同步等领域定义 |

第三方组件、媒体运行时与素材的许可信息见 [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md) 及各组件随附的许可文件。

维护者可运行 `node scripts/docs/audit-docs.mjs` 与 `node --test scripts/docs/audit-docs.test.mjs` 检查文档引用与配图完整性；仓库分类与清理边界见[仓库指南](docs/REPOSITORY_GUIDE.md)。

[开发纪实](docs/DEVELOPMENT_STORY.md) · [开源致谢](docs/DEVELOPMENT_STORY.md#致谢)

## 反馈与许可

遇到 Bug 可以在 [GitHub Issues](https://github.com/aimtowin/Super/issues) 提交，也可以通过作者发布 Super Lib 的社媒平台反馈。请附上应用版本、操作步骤、预期结果、实际结果和必要截图；具体格式见[故障排查](docs/user-guide/troubleshooting.md)。

Super Lib 免费使用。仓库代码许可见 [MIT LICENSE](LICENSE)，第三方组件与素材许可见 [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md)。

## 本地构建

需要 Node.js 24（见 `.nvmrc`）。原生开发目标为 macOS arm64 与 Windows x64；不要在 SMB/NAS 挂载目录中构建。

```bash
npm ci --registry=https://registry.npmjs.org
npm run rebuild:native
npm start
```

常用验证与打包命令：

```bash
npm run lint
npm run typecheck
npm run test
npm run test:e2e
npm run package
npm run make:inno
```

打包前置边界：当前干净 checkout 不包含成品校验所需的 `docs/internal/skills/super-automation/automation-api.d.ts`，也没有可用的公开生成 CLI。缺少匹配声明时 `npm run package` 会在成品门禁失败；不要跳过校验或把旧本机文件视为公开 SDK。详见[构建准备缺口](docs/reference/known-issues-2.3.18.md#clean-checkout-build-gap)。

`npm run make:inno` 在 Windows 生成 `out/make/inno/SuperSetup.exe`；构建、交付与扩展接口的边界以仓库脚本和[扩展作者手册](docs/manual/README.md)为准。