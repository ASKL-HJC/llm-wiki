# G4 Base 文献同步

现有 Research Papers - DEV 为文献筛选端；`catalog/papers.json` 继续作为字段权威来源。使用已安装的 lark-cli、research-wiki profile 与 user 身份，复用 G3 的 CLI 调用工具，不增加依赖。

```powershell
node tools/g4/setup.mjs
node tools/g4/sync.mjs
node tools/g4/views.mjs
```

首次使用先建字段，再同步和配置视图；日常只需运行 `sync.mjs`。G4 开关及 12 篇白名单见 `config/publish.yaml:g4_inputs`。

`sync` 先读取远端 paper_id，按 ID 更新原行，匹配内容时跳过。完全空白的初始行可复用；其他行和未管理字段保留。创建或更新后回读全部受管字段，成功才保存记录映射；失败写入 failed，未核实的行标为 unverified，重试时重新按 paper_id 定位。对当前 12 篇无需逐行哈希或额外缓存。

字段定义见 `config/g4-base-schema.json`，方法标签沿用 `config/taxonomy.yaml`。实验类型及证据条目见 `catalog/g4-experiments.json`：未登记为空，不能解释为没有实验。未知开源状态为空，不写成未开源。Quartz 尚未部署，因此 URL 均为空；飞书 URL 只采用 G3 已成功发布的论文页。

四个视图均为 grid：按方法、按实验验证进行分组；待阅读包含 not_read 和 targeted_read，即仍待阅读全文的论文；待核验包含全文状态 not_checked 或 partial。年份、期刊/会议、开源状态均可继续组合筛选。

受保护记录映射在 `config/feishu-base-map.json`，原始响应与载荷在 `logs/g4/feishu/`，均排除 Git。可提交的运行摘要位于 `logs/g4/runs/`，不包含远端资源标识。

必要验收入口为 `node tools/g4/verify.mjs`：两次重复同步、单条标题更新与恢复、两组组合筛选、四视图结果和实际失败回执检查。日常同步无需重复验收。结果见 [G4阶段验收](../../docs/G4阶段验收_2026-12-01.md)。
