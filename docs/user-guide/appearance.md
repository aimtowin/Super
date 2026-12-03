# 外观设置

> 文档核对：Super Lib v2.5.3（2026-12-03），依据当前源码及 [2.5.x 升级总览](../releases/2.5.x-overview.md)、[2.5.3 发行说明](../releases/v2.5.3.md)。下方旧配图保留实际拍摄版本。

[English](appearance.en.md) · [使用手册](README.md)

从左上角立体品牌菜单进入「外观」（设置中心左侧第 3 项）。设置即时生效，右侧迷你预览卡可实时联动观察效果。

## 主题预设、对比度与三色种子

- **13 套主题预设（明暗 26 态）**：除保留 Super、VS Code、柔和 3 套旧预设外，新增 Catppuccin、Dracula、Everforest、Gruvbox Material、Monokai、Nord、One Dark Pro、Neon Nightfall、Solarized、Vesper，每套包含 45 个 `--ui-*` 语义 token 并通过 WCAG AA 校验。
- **全局对比度（0–100）**：默认 50（恒等不变），步长 5，提供柔和 25 / 标准 50 / 清晰 75 / 高对比 100 快捷刻度。
- **三色种子派生**：可自由调整背景、前景、强调三组 `#HEX` 种子色并自动派生整套面板/文字/边框交互色；折叠区内仍保留 7 项高级分项微调与一键清除。

![同一隔离实例的暗色外观设置](../assets/ui/live-2.3.17/31-dark-theme.png)

![同一实例切换至浅色外观](../assets/ui/live-2.3.17/settings-appearance.png)

## 应用背景

展开「应用背景」，查看背景预览并按界面选项更换图片、调整不透明度。背景较复杂时，可以降低其可见程度，让文件名和工具栏更容易阅读。

![展开应用背景设置](../assets/ui/live-2.3.17/32-background.png)

## 字体大小与层级效果

- 「应用字体大小」为 `1`–`6` 六档（默认第 4 档 1.2 倍，最高第 6 档 1.4 倍），仅改变 Super Lib 内的文字，不改变 Windows 或其他应用的缩放。
- 「层级投影」控制面板间的阴影强度。
- 向下滚动可找到右键菜单亚克力设置，用于调整菜单的透明和模糊效果。

![字体与层级设置下半页](../assets/ui/live-2.3.17/settings-appearance-details.png)

截图只使用独立演示配置，不读取真实用户外观设置。
