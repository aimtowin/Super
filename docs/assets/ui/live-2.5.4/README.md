# Super Lib 2.5.4 界面实拍证据

本目录由 `scripts/docs/capture-ui-shots.mjs` 生成，用于文档配图与发布证据。

## 运行体

- 可执行文件：`out/Super-win32-x64/Super.exe`（打包版）
- 版本断言：`app.getVersion() === "2.5.4"` 且 `app.isPackaged === true`，否则脚本拒绝拍摄并非 0 退出
- 运行体 sha256：`47d490f83de9b834f149cd2375651f7a3947747ea8843f20954dc4427686e955`

## 拍摄口径

- 2x 采集：Chromium `--force-device-scale-factor=2`，窗口内容区 1920×1080 CSS px
- 落地 PNG：3840×2160（每张由 sharp 实测校验，sha256 记入 manifest.json）
- 悬浮预览窗默认为 960×640 的可调整窗口，采集前调整为 1920×1080，与主窗口统一 2x 口径
- 截图前 DOM 自检：无 toast、无意外弹窗/右键菜单、无 hover 提示、无布局切换遮罩；侧栏/检查器/画布完整性断言
- 隔离：独立 userData + 自建 fixture 库，库名固定为「演示资源库」，位于 `C:\Users\Public\SuperCapture<版本数字>` 下
- 隐私：图中不出现用户名、真实库名、私人素材；自检扫描 DOM 文本中的 `Administrator` / `AppData` 等标识

## 重拍（后续版本）

```powershell
node scripts/docs/capture-ui-shots.mjs --version=<x.y.z> --out=docs/assets/ui/live-<x.y.z> --work=C:\Users\Public\SuperCapture<xyz> --logs=docs/qa/capture-<x.y.z>
```

可选参数：`--exe`、`--only=index-empty,workspace`、`--reuse`、`--keep-work`。
