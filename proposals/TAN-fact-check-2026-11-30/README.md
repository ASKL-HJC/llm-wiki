# TAN Table I 纠错提案（未应用）

来源：P-0002 本地正式版 PDF 第 6 页，印刷页 3013，Table I *Terrestrial-Aerial Planning Comparison*。本轮目视核对表头和数据：加速度平方积分统计列为 Mean、Max、Std，Std 为 Proposed 20.50、Fan 46.69。

原 ChatGPT 归档、兼容阅读副本和 G1 已确认排版均把该行写作“最小加速度平方积分 | 25.50 | 46.69”。原归档中的错误已存在，本轮没有改写来源归档。该差异属于科研事实核验，G1 的格式保真与阅读验收记录仍保留。

建议将阅读内容中的一行改为：

```text
| 加速度平方积分标准差 | 20.50 | 46.69 |
```

- [兼容阅读版 diff](table-I-reading.diff)：仅针对 `reading/S-0002/review.md`。
- [已确认 G1 输入 diff](table-I-g1-input.diff)：仅针对 `inbox/g1-inputs/P-0002.md`。

两份 diff 已在库外副本中通过 `git apply --check` 及实际应用校验；正式工作区未应用，HTML、Quartz、飞书也未更新。diff 按字节保留 CRLF 上下文，避免 Git 换行规范化破坏可应用性。

项目约定 `AGENTS.md` 要求“`review_locked: true` 的正文默认只读。正文更改先生成 diff，由研究者确认后再应用。”因此本次只提交可审查的提案；研究者确认后再更新阅读副本及相关展示，来源归档继续保留原样。记录见 `catalog/topics/T-0001-discrepancies.json` 的 D-T0001-001。
