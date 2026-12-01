# G5 增量维护

六项人工触发任务的接口见 [G5任务接口](../../docs/G5任务接口.md)。本轮材料与结果见 [阶段验收](../../docs/G5阶段验收_2026-12-01.md)。

```powershell
node tools/g5/prepare.mjs
node tools/g5/lint.mjs
```

`prepare` 是本轮三篇已选文献的准备入口，保存审定前正文、书目、卡片、关联记录和独立 diff。正文一旦移动，原提案不自动重放。日常新增文献按任务接口准备新的来源记录和提案目录。

研究者审定后，先把明确决定写入 `logs/g5/researcher-decision.json`，再运行 `apply.mjs`。该入口仅应用本轮已接受的 P-0013 diff，不接受未确认或已移动的正文。按明确文件清单保存 Git 后，使用 G3 更新原专题、G4 更新相关索引。

```powershell
node tools/g5/apply.mjs
node tools/g3/publish.mjs publish
node tools/g4/sync.mjs
node tools/g5/rollback.mjs
```

`rollback` 要求 `logs/g5/application.json` 中有接受记录和 Git 提交。它在独立本地文件及单个独立 Wiki 测试页上恢复旧版并重新发布，再恢复接受版；正式专题不回滚。测试映射在 `config/feishu-g5-rollback.local.json`，原始 API 回执和载荷在 `logs/g5/feishu/`，均排除 Git。

本轮源文献和既有精读只读。新图件为 0，已审定的 45 项观点及旧章节标题保持。验证集中于内容更新后的构建、原页回读、Base 原样核验、必要 lint 和一次完整回滚演练，日常运行不重复验收。
