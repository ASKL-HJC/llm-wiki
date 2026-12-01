# G3 飞书单向发布

使用 G1 已固定的 lark-cli 1.0.100、`research-wiki` profile 与 user 身份。运行环境沿用 `tools/format-audit` 和 `tools/quartz-runtime` 的锁定依赖。

首批范围为 P-0002、C-0001、M-0001、T-0001，白名单见 `config/publish.yaml` 的 `g3_inputs`。页面的 `publish_feishu` 同时为 true 才可发布。节点位于原 G1 私有测试父节点下，按稳定 ID 区分四类；已有 TAN 与专题沿用原节点。

```powershell
node tools/g3/publish.mjs plan
node tools/g3/publish.mjs targets
node tools/g3/publish.mjs publish
```

`targets` 创建缺失目标并立即保存映射；`publish` 先完成全部映射，再按比较、概念、论文、专题顺序写正文。写前回读远端正文，并把实际版本号交给写入 API。正文变化时报 conflict；无本地变化时也先检查远端，再跳过写入。写后比对正文、公式、表格、图片和链接，成功才更新同步基线。

目标已建而正文未写时，重跑同一命令沿用映射。远端写入完成但回读中断时，重试先核对该次正文，匹配后登记成功。正文不匹配且偏离上次成功基线时停止，保留远端内容。冲突处理：将远端变更另存提案、与本地 diff 比对，研究者确认后再更新主库和同步基线。

飞书兼容副本使用编号尾注、SVG 转 PNG。四页内链转换为真实 Wiki URL 和远端 block ID；其他论文保留 ID 与文字，链接到 DOI/arXiv。仅本地使用的目录保留标签。Markdown 正文及原始资料保持原位。

受保护映射在 `config/feishu-map.json`，原始响应、载荷、导出与检查图在 `logs/g3/feishu/`，均排除 Git。凭证仍由 CLI 管理。公开验收摘要不含远端 token。

必要验证：

```powershell
node --test tools/g3/sync.test.mjs
node tools/g3/verify.mjs
```

6 个代码用例覆盖远端修改拦截、版本变化、跳过、原页更新、失败基线和回读内容完整性。`verify` 只读远端核验四页和链接目标，在本机保存结果；版面沿用飞书服务端 PDF 导出检查。G3-06～08 的实际演练与四页整批同步均已通过，见 [G3阶段验收](../../docs/G3阶段验收_2026-12-01.md)。

演练使用独立的 G3-DRILL 页和本机 `config/feishu-g3-probes.local.json`，按顺序执行 `node tools/g3/drills.mjs create`、`resume`、`conflict`。`create` 在保存目标身份后有意退出，续跑 `resume`；已有演练结果保留，日常发布只运行前述正常命令。
