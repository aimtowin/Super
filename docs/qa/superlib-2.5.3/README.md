# Super Lib 2.5.3 验证证据索引

本页是 2.5.3 的**证据索引**，说明每条数字来自哪个文件、能不能公开引用。可发布的事实结论统一写在 [2.5.3 验证记录](../../releases/v2.5.3-validation.md)。

## 版本与制品

| 项目 | 值 | 证据 |
| --- | --- | --- |
| 版本 | 2.5.3 | `package.json`、`out/Super-win32-x64/Super.exe` 产品版本 |
| 安装器 | `out/make/inno/SuperSetup.exe`，190.69 MB | SHA-256 `63ED1262A3837AFD1E135E2B61E537CCAEBED6AAE02733DD7693B4893BEFC0B2` |
| 更新包 | `out/make/Super-win-x86-64-2.5.3-setup.zip`，190.06 MB | SHA-256 `02C091C4D92F6E42C6B99B5262136440C8AA74B149A8FC4F61C57449C14C91BF` |

两个哈希均在本轮用 `Get-FileHash -Algorithm SHA256` 重新计算，与 [2.5.3 更新说明](../../releases/v2.5.3.md) 记录一致。

## 测试证据

| 项目 | 结果 | 文件 | 能否公开引用 |
| --- | --- | --- | --- |
| 单元测试 | 554 passed / 14 skipped（568 文件）；5110 passed / 25 skipped（5135 用例） | `docs/qa/superlib-2.5.3-unit.txt` | 可以（文本摘要） |
| E2E 串行 | 94 passed / 1 failed / 12 skipped（约 8.8 分钟） | `docs/qa/superlib-2.5.3-e2e-serial.log` | 不直接引用；结论写入验证记录 |
| 静态检查 | `npm run typecheck` exit 0、`npx eslint .` exit 0（2026-12-03 复核） | `docs/qa/superlib-2.5.3-static-checks.log` | 不直接引用；结论写入验证记录 |

## 截图证据

`docs/qa/evidence/superlib-2.5.3/` 是 2.5.3 E2E 过程中落盘的 30 张界面证据（1440×900）。它们用于验证界面状态确实存在，**不用于用户文档**：

- 分辨率不是 2x，推近后文字发虚。
- 部分截图包含本机绝对路径（资源库索引列表会显示库路径）、E2E 触发的 toast 提示与半透明遮罩。
- 主题、字体等部分图像依赖运行环境，不代表默认外观。

面向用户的配图使用 `docs/assets/ui/live-2.5.3/`（2.5.3 打包版、隔离演示库、2x 采集）。

## 未关闭事项

- `tests/e2e/tray-watcher-recovery.test.ts:9` 在串行 E2E 中失败（日志第 782 行附近）。文档此前声称"单独重跑通过"，但仓库没有对应的重跑日志；本轮不沿用该未核实结论。