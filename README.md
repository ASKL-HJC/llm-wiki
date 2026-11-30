# 科研型 LLM Wiki

负责人：hjc  
本地主库：`E:\科研\vibe_reading\llm-wiki`  
启动日期：2026-11-29  
首个专题：陆空两栖平台的现有工作  
维护工具：Codex  
本轮投入上限：0.5 小时；订阅服务费用暂不单列。

截至 2026-11-30：**G0 已通过，G1 未开始。** 本轮范围已由研究者确认，12 篇论文与 3 个工程/工具来源已编目。见 [G0 验收报告](./docs/G0验收报告_2026-11-30.md)与[本地执行清单](./科研型_LLM_Wiki_本地执行清单_V1.0.md)。启动历史保留在[第 1 节记录](./启动记录_第1节_2026-11-29.md)。

## 当前操作入口

- 编目：[样本清单](./catalog/samples.md)、[论文索引](./catalog/papers.json)、[其他来源](./catalog/sources.json)。原文保持原位，按需核查首页之后的内容。
- 字段与标签：[说明](./docs/字段与标签规范.md)、[字段定义](./config/schema.yaml)、[受控词表](./config/taxonomy.yaml)。
- 原稿：[两份精读来源索引](./raw/ai-reviews/index.json)；保留原始页面、消息和提取文本。新修订先提出 diff。
- 下一步：[G1 两份输入与检查项目](./catalog/g1-inputs.json)。先执行 G1-01 固定一个基架，再构建独立输入并预览；本库尚无 Quartz 预览命令。
- 发布：[规则与字段映射](./config/publish.yaml)。两端开关和白名单均关闭；G1 再明确测试范围及验证写入，Git 无 remote。
- 备份：[本地位置与恢复步骤](./docs/备份与恢复.md)、[Git 与备份实测记录](./logs/g0/git-baseline.json)。

## 已准备的资料

| 样本 | 可直接阅读的兼容副本 | 原始文本与来源 |
|---|---|---|
| S-0001 DoubleBee | [HTML](./reading/S-0001/review.html) · [Markdown](./reading/S-0001/review.md) | [原始提取文本](./raw/ai-reviews/S-0001/assistant-01.md) · [来源登记](./raw/ai-reviews/S-0001/source.json) |
| S-0002 TAN | [HTML](./reading/S-0002/review.html) · [Markdown](./reading/S-0002/review.md) | [原始提取文本](./raw/ai-reviews/S-0002/assistant-02.md) · [来源登记](./raw/ai-reviews/S-0002/source.json) |

两份本地兼容副本已通过结构完整性与本地渲染检查：链接已恢复，交互图表转为静态图和数据表，外部配图保留来源链接。原始网页、消息数据与最初提取文本保持原样；科研事实仍待原文核验。[阅读版入口](./reading/index.html)

- [专题任务卡](./catalog/topics/T-0001-brief.md)
- [分享页读取问题与有效方法](./logs/diagnostics/share-fetch-findings.md)
- [飞书启动参数表](./docs/飞书启动参数.md)
- [两份精读格式保真核验记录](./docs/精读格式保真核验_2026-11-30.md)

## 本地论文来源

论文原文另有本地存储：[E:\检索论文汇总](E:/检索论文汇总)。后续需要补充 PDF、核查图表或原文证据时，优先按题名、DOI/arXiv 或文件名定向查找；入选工作见本库论文索引。

该目录保留为外部本地来源，原文件保持原位。本轮已定向核对 12 篇入选原文及一份译文的首页，建立最小编目；其余论文未批量读取。内容不因项目发布而自动进入网页或飞书。

默认仅本地保存，网页和飞书发布开关均关闭。项目 Git 初始版本在 G0 保存；Quartz 基架与版本在 G1 选择和固定。飞书目标配置与授权状态排除 Git，由库外私有备份保存。
