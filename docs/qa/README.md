# Super Lib QA 证据目录

本目录保存 2.5.1–2.5.3 的自动化验证原始证据：E2E 串行日志、单元测试摘要、界面证据截图。它是**内部质量证据**，不是用户文档，也不是产品配图来源。

## 先读这三条边界

1. **公开文档不引用本目录的原始文件。** 面向用户的界面配图统一使用 [`docs/assets/ui/live-2.5.3/`](../assets/ui/live-2.5.3/README.md)（2.5.3 打包版、2x、隔离演示库实拍）。本目录的截图来自 E2E 流程，可能包含本机绝对路径、临时库名、测试 toast 与半透明背景遮挡，不适合出现在 README、Release 说明或宣传物料里。
2. **可对外发布的事实写在 Markdown 里。** 版本验收数据见 [2.5.3 验证记录](../releases/v2.5.3-validation.md)，逐版本变更见 [2.5.x 总览](../releases/2.5.x-overview.md)。日志用于本地追溯，不作为文档链接目标。
3. **日志与原始截图不进版本库。** 仓库 `.gitignore` 全局忽略 `*.log`，并单独忽略 `docs/qa/evidence/`。这些文件只为本地复现与排障保留，因此 GitHub 上不存在对应的 URL。

## 文件清单

| 文件 | 内容 | 进入版本库 |
| --- | --- | --- |
| `superlib-2.5.3-unit.txt` | `npm run test` 摘要：Test Files / Tests 统计与命令 | 是 |
| `superlib-2.5.3-static-checks.log` | `npm run typecheck` 与 `npx eslint .` 的本轮复核退出码与输出 | 否（`*.log`） |
| `superlib-2.5.1/2.5.2/2.5.3-e2e-serial.log` | Node 串行 E2E 全量日志（passed / failed / skipped 明细） | 否（`*.log`） |
| `evidence/superlib-2.5.1/`、`2.5.2/`、`2.5.3/` | E2E 过程中落盘的界面证据截图（1440×900，桌面/开发态） | 否（内部证据） |
| `superlib-2.5.3/README.md` | 2.5.3 证据索引与数字口径 | 是 |

## 数字口径

- **单元测试**：`npm test` 的 Vitest 摘要（`superlib-2.5.3-unit.txt`）。Test Files 与 Tests 两行分别统计文件数与用例数，skipped 单列。
- **E2E**：`npm run test:e2e` 串行执行后的 Playwright 汇总，行尾 `passed` / `failed` / `skipped` 是权威计数；单条用例名出现在失败块中。
- **静态检查**：以退出码为准（`0` 为通过），不把「没有输出」当成通过。

## 复现方式

```bash
npm run typecheck
npx eslint .
npm run test
npm run test:e2e
```

E2E 会启动 Electron 实例并写入 `docs/qa/evidence/`、`test-results/`。不要在真实资源库上运行；脚本使用隔离用户数据目录与临时库。

## 未关闭事项

- `tests/e2e/tray-watcher-recovery.test.ts` 的 `tray restore serves directory reads while coalesced file changes are reconciled` 在 2.5.3 串行 E2E 中失败一次。仓库未保留单独重跑记录，该用例的"环境性 flaky"结论需要重跑证据才能成立。状态与后续处理见 [2.5.3 验证记录](../releases/v2.5.3-validation.md)。