# 维护者参考索引

本目录保存维护者视角的核对记录、已知问题与历史档案。区分两类内容：

## 当前有效

| 文档 | 用途 |
| --- | --- |
| [当前已知问题](known-issues-2.3.18.md) | 成品构建缺口、Console 依赖缺失等仍成立的问题（页首标注适用版本区间） |
| [文档与配图审计](documentation-audit-2.5.3.md) | 本次文档重做的差距表、分类判定与处置清单（历史快照，含统计口径） |
| [更新源迁移记录](../releases/2026-10-22-update-source-migration-complete.md) | 2026-10-22 起更新源改为服务器 IP 直连的事实与影响 |
| [发布工具耗时复核](release-throughput-2026-10-12.md) | 本地增量与哈希耗时实测；优化源码未同步到公开 main |

## 历史快照

以下记录保留当时结论与证据，不做回溯修改：

- [技术来源与历史档案](ORIGINS_AND_TECHNICAL_HISTORY.md)
- [2.3.18 文档清单](documentation-inventory-2.3.18.md) · [2.3.18 文档审查](documentation-review-2.3.18.md) · [2.3.17 文档审查](documentation-review-2.3.17.md) · [2.3.21 文档审查](documentation-review-2.3.21.md)
- [阶段 1 结果](followup-phase1-results-2026-10-09.md) · [本体补齐首批结果](local-upgrades-results-2026-10-10.md) · [软件本体补齐结果](completion-results-2026-10-10.md)
- [2.2.8 用户手册审查](user-guide-review-2.2.8.md) · [磁盘变化同步问题记录](disk-sync-issues-2026-10-22.md)

## 使用建议

1. 判断"当前是否已知问题"时先看本页「当前有效」分组，再看对应文档页首的适用版本区间。
2. 历史档案用于追溯决策与证据，不作为当前界面或能力的说明。
3. 新增核对记录请写明：审计对象、HEAD 提交、时间范围、只读声明与无法核实项。