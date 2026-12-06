# Super 文档

本目录随源码版本维护，覆盖产品使用、界面导览、扩展开发与版本证据。第一次使用请从[快速上手](user-guide/quick-start.md)开始；计划、架构与历史记录只供追溯，不代表当前界面。

**当前版本：2.5.9**（2026-12-06 发布）。版本指针只在本页维护一次，其他页面不得各自声明"当前版本"。

## 一、开始使用

| 文档 | 内容 |
| --- | --- |
| [快速上手](user-guide/quick-start.md) | 下载安装 → 创建资源库 → 导入第一批素材 → 认识界面 → 可选配置 |
| [安装与更新](user-guide/installation.md) | Windows 安装、增量更新链、回退完整包、旧版本手动安装一次的条件 |
| [界面导览](user-guide/interface.md) | 上侧边栏（Ribbon）三个页签、品牌菜单、库胶囊、窗口控制、Esc 与悬浮提示 |
| [使用手册总目录](user-guide/README.md) | 全部章节入口与推荐阅读顺序 |

## 二、界面与操作

| 文档 | 内容 |
| --- | --- |
| [资源库索引](user-guide/library-index.md) | 1:1 浮窗、单击展开一级目录、双击进入、右键六项、安全删除、自动退出当前库 |
| [基本使用](user-guide/basics.md) | 资源库、导入与冲突、文件夹/标签/合集、浏览与选择、文件操作、回收站、撤销 |
| [搜索与筛选](user-guide/search-and-filters.md) | 搜索语法、颜色/标签/形状/评分/格式筛选、包含与排除、条件摘要、Shift 多选 |
| [查看器与浮窗](user-guide/viewers.md) | 图片、视频、音频、3D、PDF、文本与 HTML 查看器；置顶浮窗参考；缩略图条 |
| [设置中心](user-guide/settings-center.md) | 八个分类逐页速查：常规、资产、外观、浏览、AI、MCP、同步、插件 |
| [快捷键与悬浮提示](user-guide/keyboard-shortcuts.md) | 常用快捷键总表；2.5.x 起快捷键改为右下角悬浮详解 |
| [后台任务与诊断](user-guide/background-jobs.md) | 扫描/缩略图/媒体/AI 队列、诊断日志、慢请求排查 |

## 三、功能

| 文档 | 内容 |
| --- | --- |
| [AI 分析与查找](user-guide/ai.md) | 手动/自动分析、重分析确认、自然语言查找、智能合集 |
| [WebDAV 同步](user-guide/sync.md) | 服务器配置、库绑定、自动同步、远端库、失败排查 |
| [插件](user-guide/plugins.md) | 安装（本地 / GitHub / 服务器）、启用、更新、回滚、安全模式 |
| [自动化脚本与 MCP](user-guide/automation.md) | 脚本 Console、MCP 本机连接、权限与执行计划 |
| [外观与主题](user-guide/appearance.md) | 13 套预设、0–100 对比度、三色种子、6 档字号、壁纸与透明度 |
| [功能地图](user-guide/features.md) | 一页看全功能分类，逐项链到对应章节 |

## 四、进阶与扩展

| 文档 | 内容 |
| --- | --- |
| [扩展作者手册](manual/README.md) | 插件、脚本、MCP 的开发指南与 API 参考 |
| [术语表](glossary.md) | 资源库、工作区、插件、自动化、同步等领域定义 |
| [仓库指南](REPOSITORY_GUIDE.md) | 目录职责、清理边界与新增文档的放置规则 |
| [附录：浏览器扩展说明](user-guide/appendix/browser-extension.md) | 低频场景说明；桌面端不依赖浏览器扩展 |

## 五、版本与证据

| 文档 | 内容 |
| --- | --- |
| [2.5.9 更新说明](releases/v2.5.9.md) · [2.5.8 更新说明](releases/v2.5.8.md) | 2.5.7–2.5.9：默认外观与 Solarized、窗口自适应、磁盘同步与全屏预览、Ribbon 收起菜单、悬浮预览缩放/拖拽 |
| [2.5.x 更新公告](releases/2.5.x-announcement.md) · [2.5.x 升级总览](releases/2.5.x-overview.md) | 2.5.0–2.5.4 的版本主线与逐版细节 |
| [发行记录索引](releases/README.md) | 全部版本记录，按当前/归档分组 |
| [文档与配图审计](reference/documentation-audit-2.5.3.md) | 本次重做的差距表、分类判定与处置清单（历史快照） |
| [QA 证据目录](qa/README.md) | 测试证据的组织方式与隐私边界；原始日志不进版本库 |

## 六、历史归档

以下内容保留当时语境，**不代表当前界面与能力**，阅读时以本页的当前版本指针为准：

- [开发纪实与开源致谢](DEVELOPMENT_STORY.md) · [项目决策与发行时间线](PROJECT_DECISION_AND_RELEASE_HISTORY.md)
- [历史技术档案](reference/ORIGINS_AND_TECHNICAL_HISTORY.md) · [后续开发决策](POST_DEVELOPMENT_DECISIONS.md)
- [产品简报（早期规划）](product-brief.md) · [开发计划](plans/README.md) · [架构快照](architecture/)
- [维护者索引](reference/README.md)：当前排查与历史快照分列

## 文档维护原则

1. **版本指针唯一**：当前版本只在本页与根 README 出现；其余页面不在页首自报版本，改为链接本页。
2. **配图同版**：面向用户的界面配图统一来自 `assets/ui/live-2.5.6/`（2.5.7–2.5.9 未改变主界面布局，沿用该图集），由 `scripts/docs/capture-ui-shots.mjs` 采集；旧版本图集只在历史记录中使用并标注版本。
3. **历史快照标注**：`plans/`、`architecture/`、`reference/ORIGINS*`、旧版发行记录不改写，页首标「历史快照」。
4. **操作路径可验证**：每条「入口 → 操作」以 2.5.9 打包版实机为准（界面配图沿用 2.5.6，主布局未变）；不得出现已移除的入口。
5. **双语配对**：`X.md` 与 `X.en.md` 一一对应、互相链接、参数一致；英文以中文为源语言。

## 文档门禁

```bash
node --test scripts/docs/audit-docs.test.mjs
node scripts/docs/audit-docs.mjs            # 断链 / 版本指针 / 配图完整性 / 本机路径
node scripts/docs/audit-docs.mjs --strict   # 额外要求每张实拍图都被正文引用
```

门禁检查：断链与死锚点、当前版本声明唯一、配图存在且尺寸/哈希与 manifest 一致、面向用户的文档不出现本机绝对路径、引用图必须来自当前版本的采集目录。