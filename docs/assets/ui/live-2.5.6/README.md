# Super Lib 2.5.6 界面实拍证据

本目录由 `scripts/docs/capture-ui-shots.mjs` 生成，用于文档配图与发布证据。

## 运行体

- 可执行文件：`out/Super-win32-x64/Super.exe`（打包版）
- 版本断言：`app.getVersion() === "2.5.6"` 且 `app.isPackaged === true`，否则脚本拒绝拍摄并非 0 退出
- 运行体 sha256：`fd46b3a594f9b63f33afee2411e1b00ad3c2535a56001a8ae34eda3d6273d5ad`

## 拍摄口径

- 2x 采集：Chromium `--force-device-scale-factor=2`，窗口内容区 **2560×1440 CSS px**（上侧边栏命令带完整放下，1920 时内容需 2157px、可视 1849px，会带出自动隐藏的横向滚动条）
- 原始落图 5120×2880，按 Lanczos 下采样到 **3840×2160** 入库（每张由 sharp 实测校验，sha256 记入 manifest.json）
- 悬浮预览窗默认为 960×640 的可调整窗口，采集前调整为 2560×1440，与主窗口同口径
- 默认外观：**dark + Vesper 预设 + Noto Sans SC**（2.5.5 起的默认配色），采集前显式固定并断言
- 截图前 DOM 自检：无 toast、无意外弹窗/右键菜单、无 hover 提示、无布局切换遮罩；侧栏/检查器/画布完整性断言
- 隔离：独立 userData + 自建 fixture 库，库名固定为「演示资源库」，位于 `C:\Users\Public\SuperCapture<版本数字>` 下
- 隐私：图中不出现用户名、真实库名、私人素材；自检扫描 DOM 文本中的 `Administrator` / `AppData` 等标识

## 重拍（后续版本）

```powershell
node scripts/docs/capture-ui-shots.mjs --version=<x.y.z> --out=docs/assets/ui/live-<x.y.z> --work=C:\Users\Public\SuperCapture<xyz> --logs=docs/qa/capture-<x.y.z>
```

可选参数：`--exe`、`--only=index-empty,workspace`、`--reuse`、`--keep-work`。
