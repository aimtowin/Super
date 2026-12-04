# Super Lib 2.5.6 真实界面截图清单（SHOTS）

本文件由 `scripts/docs/capture-ui-shots.mjs` 生成。运行体：`out/Super-win32-x64/Super.exe`（ProductVersion 2.5.6，sha256 `fd46b3a594f9b63f33afee2411e1b00ad3c2535a56001a8ae34eda3d6273d5ad`）。

- 采集时间：2026-12-04T03:42:35.696Z
- 采集模式：打包版 Electron + 2x DPR（`--force-device-scale-factor=2`）
- 窗口内容区：2560×1440 CSS px，devicePixelRatio=2
- 原始落图：5120×2880；入库前按 Lanczos 下采样到 3840×2160
- 命令带宽度：2560px 窗口下上侧边栏不溢出，截图不带自动隐藏的横向滚动条
- 隔离库：`C:\Users\Public\SuperCapture256\library\演示资源库`（路径只出现在 C:\Users\Public 下）
- 悬浮预览窗：默认为 960×640 的可调整窗口，采集前调整为 2560×1440，与主窗口同口径
- 默认外观：dark + Vesper 预设（2.5.5 起的默认配色）

## 已拍（53 / 63 张）

| 文件 | 界面 | 界面状态与操作前提 | 实测像素 |
| --- | --- | --- | --- |
| 2.5.6-quickstart.png | onboarding/quickstart | 首次使用引导（第 1 步：欢迎）；四步引导的欢迎页；创建/打开资源库入口与说明完整 | 3840×2160 |
| 2.5.6-brand-empty.png | shell/brand-empty | 无资源库品牌空页；未打开资源库时的品牌页；「资源库索引」胶囊入口可见 | 3840×2160 |
| 2.5.6-index-empty.png | library-index/empty | 资源库索引（空状态）；无资源库记录；WebDAV 未配置；底栏显示真实版本号 | 3840×2160 |
| 2.5.6-webdav-guide.png | library-index/webdav-guide | WebDAV 配置指导；从零配置服务器、测试连接并选择远端资源库的分步指导（未联网） | 3840×2160 |
| 2.5.6-settings-general.png | settings/general | 通用设置 · 常规；设置左导航 8 类之首；语言、窗口与新手引导入口 | 3840×2160 |
| 2.5.6-quickstart-ribbon.png | onboarding/quickstart-tour-ribbon | 新手导览 · 认识工作区（第 1/5 步：上侧边栏）；五步导览首站高亮上侧边栏；导览卡在旁侧无遮挡 | 3840×2160 |
| 2.5.6-ribbon-home.png | ribbon/home | 上侧边栏 · 常用页签；三个页签 + 命令带 + 窗口控制；视图导航、导入、文件夹、编辑、智能命令组完整（分组小字已删除） | 3840×2160 |
| 2.5.6-ribbon-library.png | ribbon/library | 上侧边栏 · 资源库页签；资源库索引、同步远程仓库、创建/打开/导入导出与当前库维护 | 3840×2160 |
| 2.5.6-ribbon-window.png | ribbon/window | 上侧边栏 · 窗口与模块页签；左右面板显隐、自定义布局、后台任务与诊断日志入口 | 3840×2160 |
| 2.5.6-ribbon-collapsed.png | ribbon/collapsed | 上侧边栏 · 折叠态；折叠为 48px，仅保留页签层；命令带收起 | 3840×2160 |
| 2.5.6-brand-menu.png | ribbon/brand-popover | 品牌菜单（应用菜单）；设置 8 类（常规/资产/外观/浏览/AI/MCP/同步/插件）+ 插件管理 + 后台任务 + 关于/诊断/检查更新 | 3840×2160 |
| 2.5.6-capsule-menu.png | ribbon/library-popover | 右上资源库胶囊菜单；1:1 胶囊展开；其他资源库、资源库索引与同步状态徽标 | 3840×2160 |
| 2.5.6-hover-tip.png | ribbon/hover-tip | 右下角悬浮详解（hover 提示）；悬停「撤销上次操作」后在右下角显示完整说明与快捷键，不遮挡命令带 | 3840×2160 |
| 2.5.6-workspace.png | workspace/all-assets | 素材工作区；所有资产视图；左侧目录树与合集、右侧检查器空态、筛选栏与工作区页签完整 | 3840×2160 |
| 2.5.6-workspace-grid.png | workspace/grid | 平铺视图（网格）；平铺视图下的缩略图网格与卡片角标 | 3840×2160 |
| 2.5.6-inspector.png | workspace/inspector | 右侧检查器（选中素材）；选中海报设计.png；文件信息、评分、收藏、标签、来源与描述完整 | 3840×2160 |
| 2.5.6-asset-actions.png | workspace/asset-context-menu | 资产右键操作菜单；查看、复制、移动、标签、合集、AI 与删除等真实命令 | 3840×2160 |
| 2.5.6-folder-actions.png | workspace/folder-context-menu | 文件夹右键操作菜单；新建子文件夹、重命名、图标、移动到、回收站等真实命令 | 3840×2160 |
| 2.5.6-folder-icon.png | sidebar/folder-emoji | 自定义文件夹图标（Emoji）；场景参考设为 🎨；常用 Emoji 与颜色分组可用 | 3840×2160 |
| 2.5.6-smart-collection.png | sidebar/smart-collection-inline | 新建智能合集（内联编辑）；按当前查询保存智能合集；名称输入框聚焦、行内确认/取消可用 | 3840×2160 |
| 2.5.6-collection.png | workspace/collection | 合集视图；项目灵感合集虚拟分组；成员为演示 fixture 资产 | 3840×2160 |
| 2.5.6-collection-actions.png | workspace/collection-context-menu | 合集右键操作菜单；重命名、编辑详情、导出与删除合集结构（不删除资产） | 3840×2160 |
| 2.5.6-tag-manager.png | workspace/tag-manager | 标签管理工作区；标签列表、重命名、合并与批量操作入口 | 3840×2160 |
| 2.5.6-import-menu.png | ribbon/import-commands | 导入素材入口（Ribbon 常用页签）；2.5.4 无窗口内主菜单；导入入口为 导入文件 / 导入文件夹 / 导入链接文件夹 三个命令 | 3840×2160 |
| 2.5.6-import-conflicts.png | dialog/import-conflicts | 重复导入冲突处理；再次导入同一批 fixture 时的同名/内容重复冲突；处理策略与「记住选择」可见 | 3840×2160 |
| 2.5.6-search.png | workspace/search | 字段限定搜索；搜索结果与搜索语法提示；name 字段 + 排除标签，未提交外部请求 | 3840×2160 |
| 2.5.6-filter-color.png | filters/color | 颜色筛选条件；筛选维度弹出层；包含排除开关与可选项（不修改资源库内容） | 3840×2160 |
| 2.5.6-filter-tags.png | filters/tags | 标签筛选条件；筛选维度弹出层；包含排除开关与可选项（不修改资源库内容） | 3840×2160 |
| 2.5.6-filter-more.png | filters/more | 更多筛选条件；筛选维度弹出层；包含排除开关与可选项（不修改资源库内容） | 3840×2160 |
| 2.5.6-filter-summary.png | workspace/filter-chips | 生效筛选条件摘要；已应用的筛选条件以胶囊显示，可单项清除或全部清除 | 3840×2160 |
| 2.5.6-trash.png | workspace/trash | 回收站；已回收素材列表；恢复与永久删除入口不同，清空回收站可用 | 3840×2160 |
| 2.5.6-tools.png | workspace/tools-overflow | 更多工作区工具；后台任务与自动化脚本入口收纳在「更多工具」菜单 | 3840×2160 |
| 2.5.6-viewer-image.png | viewer/image | 图片查看器；双击打开；缩放、翻页、悬浮预览与背景控件完整 | 3840×2160 |
| 2.5.6-viewer-video.png | viewer/video | 视频查看器；双击打开；播放控件与时间轴（本地 fixture 视频） | 3840×2160 |
| 2.5.6-viewer-audio.png | viewer/audio | 音频查看器；双击打开；波形与播放控件（本地 fixture 音频） | 3840×2160 |
| 2.5.6-viewer-model.png | viewer/model | 3D 模型查看器；双击打开；三维预览与模型信息（自有 cube fixture） | 3840×2160 |
| 2.5.6-viewer-pdf.png | viewer/pdf | PDF 查看器；双击打开；分页与阅读控件（自有 fixture PDF） | 3840×2160 |
| 2.5.6-floating-image.png | viewer/floating-image | 图片查看器（悬浮预览入口）；图片查看器中的「悬浮预览」按钮；下一张图展示悬浮窗 | 3840×2160 |
| 2.5.6-floating-pdf.png | viewer/floating-pdf | PDF 查看器（悬浮预览入口）；PDF 查看器中的「悬浮预览」按钮；下一张图展示 PDF 悬浮窗 | 3840×2160 |
| 2.5.6-settings-assets.png | settings/assets | 通用设置 · 资产；设置左导航 资产 分类页（外部服务未连接，无网络请求） | 3840×2160 |
| 2.5.6-settings-browse.png | settings/browse | 通用设置 · 浏览；设置左导航 浏览 分类页（外部服务未连接，无网络请求） | 3840×2160 |
| 2.5.6-settings-ai.png | settings/ai | 通用设置 · AI；设置左导航 AI 分类页（外部服务未连接，无网络请求） | 3840×2160 |
| 2.5.6-settings-mcp.png | settings/mcp | 通用设置 · MCP；设置左导航 MCP 分类页（外部服务未连接，无网络请求） | 3840×2160 |
| 2.5.6-settings-sync.png | settings/sync | 通用设置 · 同步；设置左导航 同步 分类页（外部服务未连接，无网络请求） | 3840×2160 |
| 2.5.6-settings-plugins.png | settings/plugins | 通用设置 · 插件；设置左导航 插件 分类页（外部服务未连接，无网络请求） | 3840×2160 |
| 2.5.6-settings-appearance.png | settings/appearance | 通用设置 · 外观；主题、主题预设、对比度、界面字体与字号 | 3840×2160 |
| 2.5.6-background-jobs.png | dialog/background-jobs | 后台任务面板；媒体/AI/插件任务分组与状态；本次会话历史边界 | 3840×2160 |
| 2.5.6-diagnostics.png | dialog/diagnostics | 诊断日志；应用、后台任务与 AI 分析的近期失败记录；敏感信息自动隐藏 | 3840×2160 |
| 2.5.6-about-update.png | dialog/about | 关于与更新；产品名、真实版本号、检查更新与开源信息入口 | 3840×2160 |
| 2.5.6-automation-script.png | dialog/automation-script | 自动化脚本；受限脚本编辑与执行；仅可调用受限资产 API，无网络/文件权限 | 3840×2160 |
| 2.5.6-ai-search.png | dialog/ai-search | AI 素材查找（受限检索）；仅根据已分析素材的名称/标签/描述生成受限检索条件；未提交外部请求 | 3840×2160 |
| 2.5.6-theme-solarized.png | theme/solarized-dark | Solarized（日光）暗色工作区；预设 Solarized 的暗色变体；表面为经典 base03/base02 阶梯，2.5.5 修正后无异常幽蓝 | 3840×2160 |
| 2.5.6-theme-light.png | workspace/light-theme | 亮色主题工作区；同一资源库切到亮色主题；Ribbon、侧栏、画布与检查器完整 | 3840×2160 |

## 未拍到

- `2.5.6-index-one.png`
- `2.5.6-index-tree.png`
- `2.5.6-index-menu.png`
- `2.5.6-settings-appearance-presets.png`
- `2.5.6-settings-appearance-details.png`
- `2.5.6-linked-folder.png`
- `2.5.6-library-general.png`
- `2.5.6-library-ignore.png`
- `2.5.6-library-sync.png`
- `2.5.6-empty-workspace.png`
- `2.5.6-remove-library-confirm.png`

## 失败项（原始错误）

- `linked-folder`：Error: 截图前自检失败 linked-folder：存在意外弹窗遮罩 x1
- `floating-image`：Error: expect(locator).toHaveCount(expected) failed
- `floating-image-final`：Error: 缺少悬浮图片窗口截图
- `floating-pdf`：Error: expect(locator).toHaveCount(expected) failed
- `floating-pdf-final`：Error: 缺少悬浮 PDF 窗口截图
- `settings-appearance-presets`：locator.scrollIntoViewIfNeeded: Timeout 15000ms exceeded.
- `settings-appearance-details`：locator.evaluate: Timeout 15000ms exceeded.
- `library-general`：locator.click: Timeout 15000ms exceeded.
- `library-ignore`：locator.click: Timeout 15000ms exceeded.
- `library-sync`：locator.click: Timeout 15000ms exceeded.
- `index-one`：locator.click: Timeout 15000ms exceeded.
- `index-tree`：locator.click: Timeout 15000ms exceeded.
- `index-menu`：locator.click: Timeout 15000ms exceeded.
- `remove-library-confirm`：locator.click: Timeout 15000ms exceeded.
- `empty-workspace`：locator.click: Timeout 15000ms exceeded.
