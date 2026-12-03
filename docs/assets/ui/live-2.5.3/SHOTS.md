# Super Lib 2.5.3 真实界面截图清单（SHOTS）

本文件对应 `scripts/docs/capture-features-253.mjs` 在 **已发布 2.5.3 打包版**上的实拍结果。
本轮按 Lead 的成本约束只尝试 12 张高风险验证图，其余 48 张记为 deferred（2.5.4 重拍）。

## 基本信息

- 运行体：`out/Super-win32-x64/Super.exe`（打包版，`app.isPackaged === true`，`app.getVersion() === "2.5.3"`）
- exe SHA-256：`de423175793e21e5f68f84a485c84f80e67ae5e460a71ed5aa3432e0eae49f2e`
- 采集模式：打包版 Electron + `--force-device-scale-factor=2`（2x DPR）
- 窗口内容区：1920×1080 CSS px，`devicePixelRatio = 2`
- 落地像素：**3840×2160**（两张均实测通过，与 manifest.json 一致）
- 隔离：userData `C:\Users\Public\SuperCapture253\profile`；fixture 库 `C:\Users\Public\SuperCapture253\library\演示资源库`
- 采集时间：2026-12-03（见 manifest.json 的 `capturedAt`）

## 已拍（2 张，全部通过自检）

| 文件 | 界面 | 界面状态与操作前提 | 实测像素 |
| --- | --- | --- | --- |
| `2.5.3-index-empty.png` | `library-index/empty` | 无资源库记录的空状态资源库索引浮窗；品牌空页为背景；浮窗宽高比 ≈1:1；底栏显示真实版本 `v2.5.3`；无 toast、无其他弹窗 | 3840×2160 |
| `2.5.3-ribbon-home.png` | `ribbon/home` | 演示资源库已打开，「常用」页签选中；视图导航/导入素材/文件夹与目录/编辑与选择/智能命令组完整；左侧栏与右侧检查器完整；6 张 fixture 卡片 | 3840×2160 |

两张图拍摄前均通过 DOM 自检：无 toast、无意外弹窗/右键菜单、无 hover 提示、无布局遮罩、
侧栏与检查器尺寸正常、界面文本不含 `Administrator` / `AppData` 等个人标识。

## 请求但失败（10 张，均为 2.5.3 真实缺陷连锁）

共同根因：折叠 Ribbon 后 `[data-testid="layout-transition-overlay"]` 的
「正在切换布局…」遮罩常驻不消失（等待 8000ms 仍激活）。完整证据见
[`docs/qa/capture-2.5.3/layout-transition-overlay-stuck-2.5.3.md`](../../../qa/capture-2.5.3/layout-transition-overlay-stuck-2.5.3.md)。

| 文件 | 失败原因 |
| --- | --- |
| `2.5.3-ribbon-collapsed.png` | 折叠动作本身成功（`data-ribbon-collapsed=true`、行高 40px），但遮罩常驻，截图自检拒绝 |
| `2.5.3-brand-menu.png` | 品牌菜单已展开，遮罩仍常驻，截图自检拒绝 |
| `2.5.3-capsule-menu.png` | 上一步未收尾 → Ribbon 保持折叠 → `.ribbon-library-square` 不可见 |
| `2.5.3-workspace.png` | 折叠 Ribbon 拦截第二层「所有资产」点击 |
| `2.5.3-viewer-image.png` | 查看器已打开，遮罩仍常驻，截图自检拒绝 |
| `2.5.3-settings-appearance.png` | 设置弹窗已打开，遮罩仍常驻，截图自检拒绝 |
| `2.5.3-settings-appearance-presets.png` | 上一步失败 → 「通用设置」未打开 |
| `2.5.3-index-tree.png` | 折叠 Ribbon 后的级联点击失败 |
| `2.5.3-index-menu.png` | 折叠 Ribbon 后的级联点击失败 |
| `2.5.3-theme-light.png` | 折叠 Ribbon 后的级联点击失败 |

另有一步 API 播种失败（非截图项，不影响已拍两张）：
`seed-organization` 的 `createSmartCollection` 返回 `INVALID_IMPORT_DECISION`。
原文见 `manifest.json` 的 `failures`。

## deferred：48 张留待 2.5.4 重拍

以下界面本轮**未拍摄**，按成本约束记为 deferred；2.5.4 打包完成后用同一脚本
（改 `--version` / `--out` / `--work`）整套重拍：

- `2.5.3-ribbon-library.png` — deferred: 2.5.4 重拍
- `2.5.3-ribbon-window.png` — deferred: 2.5.4 重拍
- `2.5.3-hover-tip.png` — deferred: 2.5.4 重拍
- `2.5.3-index-one.png` — deferred: 2.5.4 重拍
- `2.5.3-brand-empty.png` — deferred: 2.5.4 重拍
- `2.5.3-quickstart.png` — deferred: 2.5.4 重拍
- `2.5.3-webdav-guide.png` — deferred: 2.5.4 重拍
- `2.5.3-settings-general.png` — deferred: 2.5.4 重拍
- `2.5.3-settings-assets.png` — deferred: 2.5.4 重拍
- `2.5.3-settings-browse.png` — deferred: 2.5.4 重拍
- `2.5.3-settings-ai.png` — deferred: 2.5.4 重拍
- `2.5.3-settings-mcp.png` — deferred: 2.5.4 重拍
- `2.5.3-settings-sync.png` — deferred: 2.5.4 重拍
- `2.5.3-settings-plugins.png` — deferred: 2.5.4 重拍
- `2.5.3-appearance-details.png` — deferred: 2.5.4 重拍
- `2.5.3-workspace-grid.png` — deferred: 2.5.4 重拍
- `2.5.3-inspector.png` — deferred: 2.5.4 重拍
- `2.5.3-asset-actions.png` — deferred: 2.5.4 重拍
- `2.5.3-folder-actions.png` — deferred: 2.5.4 重拍
- `2.5.3-folder-icon.png` — deferred: 2.5.4 重拍
- `2.5.3-tag-manager.png` — deferred: 2.5.4 重拍
- `2.5.3-collection.png` — deferred: 2.5.4 重拍
- `2.5.3-collection-actions.png` — deferred: 2.5.4 重拍
- `2.5.3-smart-collection.png` — deferred: 2.5.4 重拍
- `2.5.3-import-menu.png` — deferred: 2.5.4 重拍
- `2.5.3-import-conflicts.png` — deferred: 2.5.4 重拍
- `2.5.3-linked-folder.png` — deferred: 2.5.4 重拍
- `2.5.3-search.png` — deferred: 2.5.4 重拍
- `2.5.3-filter-color.png` — deferred: 2.5.4 重拍
- `2.5.3-filter-tags.png` — deferred: 2.5.4 重拍
- `2.5.3-filter-more.png` — deferred: 2.5.4 重拍
- `2.5.3-filter-summary.png` — deferred: 2.5.4 重拍
- `2.5.3-trash.png` — deferred: 2.5.4 重拍
- `2.5.3-tools.png` — deferred: 2.5.4 重拍
- `2.5.3-viewer-video.png` — deferred: 2.5.4 重拍
- `2.5.3-viewer-audio.png` — deferred: 2.5.4 重拍
- `2.5.3-viewer-model.png` — deferred: 2.5.4 重拍
- `2.5.3-viewer-pdf.png` — deferred: 2.5.4 重拍
- `2.5.3-floating-image.png` — deferred: 2.5.4 重拍
- `2.5.3-floating-pdf.png` — deferred: 2.5.4 重拍
- `2.5.3-background-jobs.png` — deferred: 2.5.4 重拍
- `2.5.3-diagnostics.png` — deferred: 2.5.4 重拍
- `2.5.3-about-update.png` — deferred: 2.5.4 重拍
- `2.5.3-automation-script.png` — deferred: 2.5.4 重拍
- `2.5.3-ai-search.png` — deferred: 2.5.4 重拍
- `2.5.3-library-general.png` — deferred: 2.5.4 重拍
- `2.5.3-library-ignore.png` — deferred: 2.5.4 重拍
- `2.5.3-library-sync.png` — deferred: 2.5.4 重拍

> 命名说明：原任务清单中的 `appearance` / `appearance-presets` 在 Lead 的 12 张验证图口径里
> 记为 `settings-appearance` / `settings-appearance-presets`；原清单里的 `appearance-details`
> 仍保留在 deferred，文件名 `2.5.3-appearance-details.png`。