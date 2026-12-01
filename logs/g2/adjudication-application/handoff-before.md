# G2-07 当前状态与后续交接

更新时间：2026-12-01T06:25:20.005Z。工作目录：E:/科研/vibe_reading/llm-wiki。先读根目录 AGENTS.md、本说明及 catalog/topics/T-0001-adjudication-2026-12-01.json。

## 已落实的研究者决定

> 能耗可比性一项，不同平台采用能耗统计手段不同，难以统一对比，所以只记录各自的测试任务、能耗测量手段的指标即可。

**045 与 §6.2 已正式应用并验证，无需再次确认或重复执行。** 正式专题按平台分别列测试任务、测量或估算手段及统计范围、原文指标与单位。TAN 单列为轨迹代理指标。研究者的记录口径确认单独登记，其他研究判断未被一并批准。

交付见 [能耗口径落实记录](G2能耗记录口径落实_2026-12-01.md)；已应用 diff 在 proposals/T-0001-energy-policy-2026-12-01/，是历史记录。原观点及用户原话保存在证据 JSON，审定 JSON 的状态为 partial_researcher_decision_implemented。

## 已完成验证

- 本次正式修改只涉及专题状态和 §6.2、045 数据、生成矩阵及渲染器状态显示；其他 44 个观点未改。12 篇、45 个观点、68 条来源关联保留。
- 独立构建 21 篇 Markdown / 98 个输出；局部浏览两页，7 个表内观点链接和 045 的 5 个论文链接通过，实际点击 045 正常，页面错误为 0。桌面和移动截图已目视检查；移动端可横向滚动，完整阅读验收仍在 G2-08。
- 记录位于 logs/g2/energy-policy/；输出 build/g2/energy-policy-output；隔离 runtime 在 E:/科研/vibe_reading/llm-wiki-g2-energy-policy-20261201/runtime。既有依赖通过 junction 复用，没有安装、提交或发布。
- 所有研究判断的 review_status 仍为 pending_researcher；045 的 recording_policy.status 为 confirmed。这是刻意区分记录口径与研究判断，不能将口径确认解释为新实验结果。

## 下一位 agent 处理

1. 当前没有待续的能耗实现。收到研究者后续决定后，只处理对应项目；不把 G2-07 整体提前勾选。
2. 041/042/043/044、§6.3 及 §5 的 M4→ATMO 关系仍待确认。004 的条件能量与 checkpoint 标准误补充保留为可选提案，不在当前 §6.2 内。
3. 剩余提案已重生成：proposals/T-0001-G2-07-2026-12-01/changes.diff 只改 004、027、041 与专题 §5；045、§6.2 保持正式基线。隔离实际应用检查见 logs/g2/energy-policy/remaining-proposal-check.json。应用前按该新记录核对基线。
4. 旧提案在同目录 history/before-energy-policy/，只作追溯。旧能耗措辞失效，不整套应用。tmp/g2-adjudication/propose.mjs 和 finish.mjs 仍含旧建议与空决定假设，禁止原样重跑；本轮 tmp/g2-energy-policy/ 脚本是单次执行记录，也不要直接重跑。
5. G2-08～10 仍待开展；不要将本次局部浏览检查当作全站阅读或资料隔离验收。

## 可复用证据与保护范围

- 原文定向复核见 logs/g2/adjudication/source-check.json：10 份 PDF 哈希、30 个定位页、12 个关键页图已核对，无需为相同事实重复读全文。
- 原始 PDF 保持 E:/检索论文汇总 原位；私有文本缓存 E:/科研/vibe_reading/llm-wiki-g2-evidence-20261130/text/；页图 E:/科研/vibe_reading/llm-wiki-g2-adjudication-20261201/screenshots/。不批量复制原文进 Git 或网页。
- TAN 锁定阅读纠错仍未获应用确认；Duawlfin 半径/直径冲突继续未知。raw、锁定阅读、G1 输入及历史阶段日志保留；保留所有既有未提交工作。
- 两个 publish 开关均 false。写作保持中文；nature-writing 与 anti-defensive-writing 是助手选用的写作技能，不是计划书指定的投稿格式。
- 新阶段构建使用自己的目录与日志；调用 tools/g2/prepare.mjs 时仍需在 finally 中恢复其历史 prepared.json。

自动化记忆：C:/Users/25891/.codex/automations/e-vibe-reading-llm-wiki-docs-g2-2026-11-30-md/memory.md。
