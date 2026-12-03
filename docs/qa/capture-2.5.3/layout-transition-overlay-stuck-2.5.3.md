# 实测缺陷：2.5.3 打包版「正在切换布局…」遮罩常驻

本文件记录 `P2 截图管线` 在 **已发布的 Super Lib 2.5.3 打包版**上实拍时撞到的真实界面缺陷，
与截图脚本的选择器无关。文件、截图与日志均为本轮运行当场留下的证据。

## 运行体与采集条件

- 可执行文件：`out\Super-win32-x64\Super.exe`（`app.isPackaged === true`）
- 版本断言：`app.getVersion() === "2.5.3"`
- exe SHA-256：`de423175793e21e5f68f84a485c84f80e67ae5e460a71ed5aa3432e0eae49f2e`
- 窗口内容区：1920×1080 CSS px；`--force-device-scale-factor=2`（实测 `devicePixelRatio = 2`）
- 隔离：`SUPER_E2E_USER_DATA_PATH = C:\Users\Public\SuperCapture253\profile`，
  fixture 库 `C:\Users\Public\SuperCapture253\library\演示资源库`
- 运行日志：`docs/qa/capture-2.5.3/run-2026-12-03T09-42-16-766Z.log`

## 复现步骤（按本轮真实操作顺序）

1. 启动打包版，跳过快速开始，显式切换到暗色主题（`localStorage.superApi.theme-prefs.v1`）。
2. 从品牌空页打开「资源库索引」，拍下 `${version}-index-empty.png`（此时遮罩不存在，自检通过）。
3. 通过 E2E 钩子创建 `演示资源库` 并导入 6 张自有 fixture 图；拍下 `${version}-ribbon-home.png`（自检通过）。
4. 点击 Ribbon 右上「折叠功能区」：`data-ribbon-collapsed` 正确变为 `true`，
   `.app-shell` 的 `grid-template-rows` 也如设计变为 `40px`。
5. **此后 `[data-testid="layout-transition-overlay"]` 一直保持 `is-active`**，
   可见文本为「正在切换布局…」，位置在画布中央（见截图）。

## 实测数据

| 项目 | 实测结果 |
| --- | --- |
| 遮罩选择器 | `[data-testid="layout-transition-overlay"]`，同时带 `class="… is-active"` |
| 遮罩可见文本 | `正在切换布局…`（DOM 文本快照可见，见附件 dom.txt） |
| 状态持续时间 | 脚本轮询等待 **8000 ms** 仍未摘除 `is-active`；到失败截图时仍处于激活态 |
| 触发动作 | 折叠 Ribbon 导致 `.app-shell` 行高过渡（120px→40px）后立即出现，之后不再消失 |
| 指针影响 | 遮罩为纯视觉层，**不拦截**指针：`brand-menu`、`viewer-image`、`settings-appearance` 三个步骤里菜单/查看器/设置弹窗都已能正常打开，只是截图前自检因遮罩未消失而拒绝拍摄 |
| 本步骤后的连锁 | `ribbon-collapsed` 的「展开功能区」收尾未执行 → Ribbon 保持折叠 → 第二层右侧的库胶囊 `.ribbon-library-square` 不可见（`capsule-menu` 点击超时）；折叠态下「所有资产」等第二层点击被 `.ribbon-shell` 拦截（`workspace` / `index-tree` / `index-menu` / `theme-light` 依次失败） |

失败原文（`manifest.failures` 同步保留）：

```
FAILED ribbon-collapsed: Error: 布局切换遮罩未在预期时间内消失
FAILED brand-menu: Error: 布局切换遮罩未在预期时间内消失
FAILED viewer-image: Error: 布局切换遮罩未在预期时间内消失
FAILED settings-appearance: Error: 布局切换遮罩未在预期时间内消失
FAILED capsule-menu: TimeoutError: locator.click: Timeout 10000ms exceeded.  (.ribbon-library-square 不可见)
FAILED workspace: TimeoutError: locator.click: Timeout 10000ms exceeded.  (第二层点击被折叠 Ribbon 拦截)
FAILED settings-appearance-presets: TimeoutError: locator.scrollIntoViewIfNeeded: Timeout 10000ms exceeded.
FAILED index-tree / index-menu / theme-light: TimeoutError: locator.click: Timeout 10000ms exceeded.
```

## 现场证据

- `layout-transition-overlay-stuck-ribbon-collapsed.png`：折叠 Ribbon 之后、等待 8s 仍显示「正在切换布局…」的整窗截图（3840×2160）。
- `layout-transition-overlay-stuck-brand-menu.png`：品牌菜单已展开、遮罩仍常驻（同一状态未恢复）。
- `layout-transition-overlay-stuck-settings-appearance.png`：设置弹窗已打开、遮罩仍常驻。
- `layout-transition-overlay-stuck-dom.txt`：失败时 `document.body.innerText` 快照，第 48 行即 `正在切换布局…`。

## 归属判断（为什么值得单独记录）

当前工作区里 **2.5.4 的未提交源码**（`src/renderer/use-layout-transition.ts`）文件头注释已明确写着：

> 2.5.4：修复「正在切换布局…」偶发常驻：
> - 窗口最小化/切后台时 rAF 会暂停，增加独立失效定时器兜底；
> - 连续布局变化超过上限后进入「等待安静」抑制态……
> - 页面隐藏时直接结束，避免恢复窗口时看到残留遮罩。

即：这是 2.5.3 打包版里真实存在、2.5.4 正在修的问题；本轮并非脚本误判。

## 对 2.5.4 重拍的直接影响

1. 脚本已经内置等待逻辑：每张截图前轮询 `[data-testid="layout-transition-overlay"]` 的
   `is-active`，最多 8000 ms，消失后才拍；若 2.5.4 修复到位，这一步应正常通过。
2. 2.5.4 重拍前的确认项：
   - 折叠 Ribbon / 切换模块 / 改窗口尺寸之后，遮罩必须在 1s 内自行消失；
   - 若仍偶发常驻，先按 2.5.4 的实际行为记录（不要用隐藏元素或裁剪绕过），并把该状态
     作为新的失败项 `/failed` 交付；
   - 可在重拍前加一条人工冒烟：打开库 → 折叠 → 展开 → 等 2s，确认画面无「正在切换布局…」。
3. 另有一个与本缺陷无关、但同样阻断了 sidebar 播种的 API 失败：
   `createSmartCollection` 返回 `INVALID_IMPORT_DECISION`（见 `manifest.failures` 的
   `seed-organization`）。它不影响已成功拍到的两张图；2.5.4 重拍前建议改用界面内「新建智能合集」
   或修正该调用参数。