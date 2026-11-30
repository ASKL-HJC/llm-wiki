# 科研型 LLM Wiki

负责人：hjc  
本地主库：`E:\科研\vibe_reading\llm-wiki`  
启动日期：2026-11-29  
首个专题：陆空两栖平台的现有工作  
维护工具：Codex  
本轮投入上限：0.5 小时；订阅服务费用暂不单列。

截至 2026-11-30：**G0、G1 已通过；G2 进行中，G2-01～05 的内容整理已完成，G2-05 阅读验证待续。** 12 篇文献身份已复核，四类页面与核验看板已建立；2 篇保留已有精读，10 篇按研究者选择完成专题定向核验；[证据矩阵](./wiki/comparisons/M-0001.md)含 45 个观点与 68 条来源关联。见[知识库首页](./wiki/index.md)、[页面与状态报告](./docs/G2页面组织与核验状态_2026-11-30.md)及 [G2 身份复核报告](./docs/G2文献身份与来源复核_2026-11-30.md)。见[G2-05 交付与续跑说明](./docs/G2证据矩阵_2026-11-30.md)。按研究者要求先保存重要结果，浏览器阅读验证留后续；完整专题和研究判断仍待 G2-06/07。G1 验收沿用，见 [G1 验收报告](./docs/G1验收报告_2026-11-30.md)与[执行和成本记录](./logs/G1执行与成本记录_2026-11-30.md)。详见[本地执行清单](./科研型_LLM_Wiki_本地执行清单_V1.0.md)；启动历史保留在[第 1 节记录](./启动记录_第1节_2026-11-29.md)。

## 当前操作入口

- 编目：[样本清单](./catalog/samples.md)、[论文索引](./catalog/papers.json)、[其他来源](./catalog/sources.json)。原文保持原位，按需核查首页之后的内容。
- 身份复核：[G2-01/02 报告](./docs/G2文献身份与来源复核_2026-11-30.md)、[逐篇版本与来源记录](./catalog/g2-identity-audit.json)。已有精读保留；其余 10 篇本轮采用专题定向核验。
- G2 页面：[首页](./wiki/index.md)、[核验看板](./wiki/quality.md)、[页面登记](./catalog/pages.json)、[图表来源](./catalog/figure-sources.json)。独立本地装配见[使用说明](./tools/g2/README.md)，G1 预览保持原样。
- 字段与标签：[说明](./docs/字段与标签规范.md)、[字段定义](./config/schema.yaml)、[受控词表](./config/taxonomy.yaml)。
- 原稿：[两份精读来源索引](./raw/ai-reviews/index.json)；保留原始页面、消息和提取文本。新修订先提出 diff。
- G1 阅读：[本地 TAN 页面](http://127.0.0.1:8731/P-0002)、[已确认的阅读排版记录](./proposals/TAN-reading-2026-11-30/README.md)；两份输入与后续验收项目见 [G1 输入清单](./catalog/g1-inputs.json)。
- 依赖审计：[中文说明与完整包清单](./docs/G1依赖审计说明_2026-11-30.md)、[原始 npm 输出](./logs/g1/npm-audit.json)。完整依赖审计已由 18 项降为 0，安装与独立恢复验证通过（`69b6f63`）。
- 发布：[规则与字段映射](./config/publish.yaml)。默认发布关闭；G1 仅放行两份测试输入及指定图片，网页仅本地预览。Git 无 remote。
- 备份：[本地位置与恢复步骤](./docs/备份与恢复.md)、[Git 与备份实测记录](./logs/g0/git-baseline.json)。

## 已准备的资料

| 样本 | 可直接阅读的兼容副本 | 原始文本与来源 |
|---|---|---|
| S-0001 DoubleBee | [HTML](./reading/S-0001/review.html) · [Markdown](./reading/S-0001/review.md) | [原始提取文本](./raw/ai-reviews/S-0001/assistant-01.md) · [来源登记](./raw/ai-reviews/S-0001/source.json) |
| S-0002 TAN | [HTML](./reading/S-0002/review.html) · [Markdown](./reading/S-0002/review.md) | [原始提取文本](./raw/ai-reviews/S-0002/assistant-02.md) · [来源登记](./raw/ai-reviews/S-0002/source.json) |

两份本地兼容副本已通过结构完整性与本地渲染检查：链接已恢复，交互图表转为静态图和数据表，外部配图保留来源链接。原始网页、消息数据与最初提取文本保持原样；G2-05 已核对选定事实，TAN Table I 纠错提案尚未应用。[阅读版入口](./reading/index.html)

- [专题任务卡](./catalog/topics/T-0001-brief.md)
- [分享页读取问题与有效方法](./logs/diagnostics/share-fetch-findings.md)
- [飞书启动参数表](./docs/飞书启动参数.md)
- [两份精读格式保真核验记录](./docs/精读格式保真核验_2026-11-30.md)

## 本地论文来源

论文原文另有本地存储：[E:\检索论文汇总](E:/检索论文汇总)。后续需要补充 PDF、核查图表或原文证据时，优先按题名、DOI/arXiv 或文件名定向查找；入选工作见本库论文索引。

该目录保留为外部本地来源，原文件保持原位。本轮已定向核对 12 篇入选原文及一份译文的首页，建立最小编目；其余论文未批量读取。内容不因项目发布而自动进入网页或飞书。

默认发布开关保持关闭，G1 单独放行两份测试输入。项目 Git 初始版本已在 G0 保存，G1 阶段材料已收口，提交和库外备份见 [G1 验收报告](./docs/G1验收报告_2026-11-30.md)。飞书目标配置与授权状态排除 Git，由库外私有备份保存。
