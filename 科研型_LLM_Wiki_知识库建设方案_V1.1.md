# 科研型 LLM Wiki 知识库建设方案 V1.1

> 初版日期：2026-11-28；修订日期：2026-11-29  
> 目标：保留 ChatGPT / Gemini 等高质量科研解读与专题研究文章，以 Markdown + Git 为统一知识源，同时发布 Quartz 网页知识库和飞书知识库；通过 Codex / DeepSeek Harness 完成低成本归档、结构化、证据关联、专题创作辅助和专题增量维护。**优先保证专题页面具备参考站点那样的行文结构与阅读体验，而不仅是笔记堆积。**  
> 状态：**技术方案 / 待原型验证**。开源项目已根据公开仓库说明检索，不代表已经完成本地部署、接口联调或真实性能测试。

## 0. 执行摘要

本项目的核心不是“上传 PDF，然后每次重新提问”，而是让已有知识持续沉淀，并在此基础上**产出有论点、有分类、有比较、有证据链、可持续修订的专题综述文章**。系统区分 **内容生产** 与 **知识维护** 两个不同工序：

- **内容生产**：ChatGPT 按既定系统解读提示词精读论文，也可以按专题模板与人共同完成跨论文综述；Gemini 做长文档/独立视角分析；人工提供原文、评论、工程经验及研究判断。保留已经写得好的、适合人类阅读的单篇解读与专题正文。
- **知识维护**：Codex 或 DeepSeek Harness 做必要的元数据提取、去重、文件归档、交叉引用、证据索引、专题更新建议和多端发布。若已有高质量解读或专题成稿，不默认重读完整 PDF 或重新改写全文。**内容质量与科研证据可靠性分别审核**。
- **知识源**：Markdown + Git 是唯一权威版本；PDF、原始网页、ChatGPT 解读保留为来源或归档证据；跨平台发布是可重复的转换过程。
- **展示端**：Quartz（接近参考网页的三栏阅读、图谱、反链、全文搜索与文章目录）+ 飞书 Wiki（在线阅读、协作）+ 飞书多维表格 Base（文献属性筛选）。展示布局与文章叙事是两个独立验收目标。
- **边界**：第一版 **单向发布** Markdown → Quartz / 飞书。不实现飞书与 Markdown 自动双向写回。飞书中的临时评论和修改另行人工收集或通过明确的回收流程。

**最推荐的开源组合**：

1. `liangdabiao/llm-wiki` 或 `BraumAce/llm-wiki` —— LLM Wiki 工作流与 Quartz 展示脚手架；
2. `jiawei601/ResearchWiki` —— 科研文献模板、论文/方法/证据/Gap/综述组织结构；
3. `lkhfrgc/scholar-llm-wiki` —— DeepSeek Harness 兼容的审计脚本、标签词表、公式核验思路；
4. `larksuite/cli` —— 官方飞书操作底座；`dethan3/lark-wiki-kb` —— 飞书 Wiki + Base + Raw 架构参照；
5. `0xE1337/feishu-sync`、`Linssen-Kong/Feisu-Markdown-Sync-Skill`、`hoastyle/feishu-doc-tools` —— 飞书格式转换、增量同步与回写的备选参考，**需真实样本测试后再定主方案**。

---

## 1. 需求与验收标准

| 编号 | 需求 | 必须达到的结果 | 优先级 |
|---|---|---|---|
| R1 | 高质量解读保留 | ChatGPT 的论文系统解读保留原有章节、分析、公式与必要图表，不经另一个 LLM 大幅重写 | P0 |
| R2 | 统一知识资产 | 一份 Markdown 对应稳定知识 ID，ChatGPT 原稿、论文原文、专题页、飞书页面有明确关联 | P0 |
| R3 | 研究型知识组织 | 单篇论文、技术概念、方法对比、研究脉络、研究漏洞、工程经验分层管理 | P0 |
| R4 | 两端展示 | Quartz 网页能浏览、检索、点击交叉链接；飞书能阅读知识页面 | P0 |
| R5 | 结构化文献检索 | 飞书多维表格能够按年份、期刊、方法、实验类型、开源状态、阅读状态筛选 | P0 |
| R6 | 节省 Agent 消耗 | 已有系统解读优先轻量提取信息，不默认重复处理论文全文 | P0 |
| R7 | 文献溯源 | DOI/arXiv/原文链接、图表编号、证据核验状态、来源模型及版本能够追踪 | P0 |
| R8 | 可维护的自动化 | 增量发布、版本管理、失败可重试、不能因重新发布产生重复飞书页面 | P0 |
| R9 | 隐私 | 私人研究记录及未公开实验数据不能误发到公开网页 | P0 |
| R10 | 深度知识维护 | 新论文入库后可建议更新专题综述、比较表与研究问题，并显示修改差异供审核 | P0（原型专题）/ P1（批量自动化） |
| R11 | 多入口 | 接纳 ChatGPT、Gemini、人工 Markdown/PDF、博客、代码仓库 | P1 |
| R12 | 双向编辑 | 飞书端编辑自动与 Git 合并并解决冲突 | P2（明确不做首版） |
| R13 | **专题研究文章** | 至少一篇文章达到研究问题驱动、方法分类、研究脉络、横向比较、研究局限、来源追溯的结构标准 | **P0** |
| R14 | **参考站点阅读体验** | Quartz 的专题页支持导航目录、章节锚点、脚注/引用、公式表格、相关论文与反向链接；飞书端保证内容完整可读 | **P0** |
| R15 | 专题长期维护 | 新证据进入后生成章节级变更提案，保留稳定文章 ID 与审定段落，不无故全文重写 | P1 |

### 不做的事情（V1）

不自行训练模型、不建设专门向量数据库、不制作复杂知识图谱后端、不尝试自动抓取所有 ChatGPT/Gemini 私人对话、不用 Agent 重新生成全部已有论文笔记，也不把飞书作为 Markdown 主文件的唯一副本。

---

## 2. 已检索开源项目与技术职责

以下“支持”基于各仓库的公开 README/文档；部分项目规模较小、更新较快，必须在原型阶段验证维护情况与实际表现。

| 项目 | 仓库 | 已公开的核心能力 | 在方案中的作用 | 需要额外解决的问题 |
|---|---|---|---|---|
| **Karpathy LLM Wiki** | [原始 Gist](https://gist.github.com/karpathy/442a6bf555914893e9891c11519de94f) | ingest/query/lint 这一类“编译知识”的思路 | 方法论基准 | 非完整部署产品 |
| **liangdabiao/llm-wiki** | [GitHub](https://github.com/liangdabiao/llm-wiki) | URL/PDF/文本入库、批量入库、digest、lint、Quartz 静态网页 | **首选网页与知识构建脚手架** | 原项目以 Claude Agent SDK 为辅助路线；适配 DeepSeek/Codex 并增加飞书出口 |
| **BraumAce/llm-wiki** | [GitHub](https://github.com/BraumAce/llm-wiki) | Markdown Wiki、Quartz v4、同步构建、nginx/rsync 发布脚本 | 更简洁的 Quartz 集成备选 | 没有飞书同步，适合借脚本 |
| **jiawei601/ResearchWiki** | [GitHub](https://github.com/jiawei601/ResearchWiki) | Zotero/PDF 入库、Paper、Synthesis、Gap、Review、Lint Agent | **科研文献结构、模板和专题工作流** | 原生定位本地 Obsidian，需要剥离依赖并适配页面 schema |
| **lkhfrgc/scholar-llm-wiki** | [GitHub](https://github.com/lkhfrgc/scholar-llm-wiki) | DeepSeek Harness `.dsh`、词表审计、模板检查、PDF 公式核验 | DSH 规则与校验工具参考 | 原项目基于 Obsidian/DSH 目录习惯，不能原样照搬 |
| **dethan3/lark-wiki-kb** | [GitHub](https://github.com/dethan3/lark-wiki-kb) | Feishu Drive Raw + Wiki + Base Index/Log 三层设计 | **飞书端组织模型** | 原设计更偏飞书主存储；本方案需要调整成 Markdown 主存储 |
| **harryzhz/llm-wiki-lark** | [GitHub](https://github.com/harryzhz/llm-wiki-lark) | 飞书 Skill、sources/entities/concepts/comparisons/overviews、日志与健康检查 | 飞书页面分类与 Skill 参考 | 同上；缺少科研领域字段与双端映射 |
| **larksuite/cli** | [GitHub](https://github.com/larksuite/cli) | 官方 Docs、Wiki、Drive、Base、Markdown 等命令和 Agent Skills | **飞书 API 执行层** | 权限管理、格式保真、Wiki 节点关系、增量更新需验证 |
| **0xE1337/feishu-sync** | [GitHub](https://github.com/0xE1337/feishu-sync) | Markdown ↔ 飞书导入导出、元数据缓存、公式转换 | 同步原型参考 | 部分上传路线会生成新文档，需要检验稳定 ID 更新与链接 |
| **Linssen-Kong/Feisu-Markdown-Sync-Skill** | [GitHub](https://github.com/Linssen-Kong/Feisu-Markdown-Sync-Skill) | Wiki/Doc Markdown、差异补丁、图片恢复等工作流 | **已有文档的局部更新 / diff** 参考 | 项目较小，CLI 版本依赖、异常路径与媒体保真需测试 |
| **hoastyle/feishu-doc-tools** | [GitHub](https://github.com/hoastyle/feishu-doc-tools) | Markdown 批量飞书文档导入、Wiki、图表/表格/公式 | 批量迁移备选 | 与官方 CLI 能力重叠；避免同时引入多个写入层 |
| **jackyzha0/quartz** | [GitHub](https://github.com/jackyzha0/quartz) | Markdown 静态站、反向链接、图谱、搜索 | 网页展示层 | 发布内容过滤、版本锁定、图片资源保护 |
| **Zotero** | [官网](https://www.zotero.org/) | PDF、书目信息、引用条目及 citekey 生态 | 可选 PDF 与 BibTeX 主档 | 与本地稳定 ID 做映射；不需要一开始就强依赖 |

**选型意见**：不要直接把 10 个仓库拼在一起。建议选 **一个 Markdown/Quartz 基架 + 一个飞书操作层**，将其他项目作为模板/算法/脚本的代码参考。具体优先顺序：

- 基架优先调研 `liangdabiao/llm-wiki`；若与现有工作流耦合过重，则使用更简单的 `BraumAce/llm-wiki`，或直接部署 Quartz v4。
- 飞书操作优先 `larksuite/cli`；增量更新等功能先对照 `Feisu-Markdown-Sync-Skill`，不要无必要重复造 API 封装。
- 科研 Agent 模板优先 `ResearchWiki`，仅挑选可复用的页面类型与 Agent 任务。
- DSH 规则和模板检查从 `scholar-llm-wiki` 取思路，而非要求整套知识库必须使用 Obsidian。

**重要格式区分**：官方 `lark-cli markdown +create` 创建的是飞书云空间中的原生 `.md` 文件，**不等于**转换成可直接在线排版和协作编辑的 Docx 知识库页面。若要后者，应评估 `drive +import --type docx` 或 `docs +create/+update` 路线；这一点须用真实页面测试。[官方指南](https://github.com/larksuite/cli/blob/main/skills/lark-drive/SKILL.md)

---

## 3. 总体系统架构

```mermaid
flowchart TD
    A[ChatGPT 论文系统解读] --> I[Inbox / 资料收件箱]
    B[Gemini 调研与长文解读] --> I
    C[人工 PDF / Blog / Repo / 经验] --> I
    D[其他 Agent 产出] --> I
    I --> R{输入类型与可信度}
    R -->|已有高质量解读| P[保留原稿 + 轻量提取 metadata]
    R -->|只有原文| Q[按需执行论文解读 / 摘要]
    R -->|专题调研或 Blog| S[整理来源和观点]
    P --> G[去重 / 标注证据 / 关联知识]
    Q --> G
    S --> G
    G --> M[(Markdown + Git 主知识库)]
    M --> W[Quartz 构建与发布]
    M --> L[飞书 Docx / Wiki 同步]
    M --> T[飞书 Base 文献表同步]
    W --> U[网页检索 / 图谱 / 反向链接]
    L --> V[飞书阅读与协作]
    T --> X[文献筛选 / 统计]
```

### 组件职责与写权限

| 组件 | 允许做什么 | 默认禁止什么 |
|---|---|---|
| ChatGPT/Gemini | 深度阅读、按研究者视角写论文解读、形成新洞见 | 自动覆写其他已确认文献页 |
| Codex/DSH ingest | 文件归档、识别 metadata、去重、建立双向关联、建议专题更新 | 默认重写原解读正文；臆测 DOI/指标 |
| Codex/DSH synthesis | 读取既有笔记，生成方法对比、主题综述、研究漏洞草稿 | 不经审核修改已确定的个人研究判断 |
| Markdown Git 仓库 | 存储权威正文、结构化记录、修订历史、同步映射 | 存储云端访问密钥或把敏感 PDF 直接公开 |
| Quartz 构建脚本 | 只读取允许发布的 Markdown + assets | 对私有实验目录全量构建 |
| 飞书同步脚本 | 按稳定 page_id 找到对应 Wiki 节点并更新正文 | 无故生成重复文档、无条件覆写人工更改 |
| 飞书 Base 同步脚本 | upsert 文献字段、保存链接、维护视图 | 用 Base 取代 Markdown 正文 |

---

## 4. 特别设计：ChatGPT 系统解读的直接入库

### 4.1 不要把“AI 生成的文章”视为待总结垃圾

对于已经按固定系统提示词完成、读起来流畅、经过多轮交互打磨的论文解读，它既是论文知识的解释，也是研究者的阅读路径和思考成果。因此应作为**一等资产**。

建议每篇重要论文保留三个层次（不是必须生成三个冗长页面）：

1. **原始证据**：PDF、DOI/arXiv、论文页面和官方开源代码等。
2. **已完成解读**：ChatGPT 的系统解读 Markdown，尽可能逐字保留正文，附注来源模型、日期、是否全文核验及修改版本。
3. **机器可用索引**：少量 YAML/JSON 字段、关联方法、实验类型、核心贡献、问题标签、主题关系。该层可以由 Codex/DSH 提取，绝不覆盖第二层。

当完整解读已存在时，Agent 只需读取 **结构化提取所必需**的段落。对于缺少出处或存在明显冲突的字段，记录为 `unknown` / `needs_verification`，后续才定向打开 PDF 核查。

### 4.2 三条输入路径

| 输入情形 | 操作流程 | 不做的事情 |
|---|---|---|
| A：ChatGPT 已系统解读论文 | 导出/粘贴为 `.md` → 保存原始版 → 轻量提取 metadata → 注册单篇论文页 → 更新对应专题 | **不重新阅读整篇 PDF；不再写一篇替代原解读的摘要** |
| B：只有 PDF/DOI | 读取元数据 → 人决定精读还是粗读 → 选择 ChatGPT/DSH 等工具 → 生成论文解读或待阅读卡片 | 不强迫所有论文进入相同深度的精读流程 |
| C：Gemini 报告 / Blog / 经验帖 / GitHub | 存原文/链接 → 标记信息类型和证据级别 → 提取主题/实体 → 建立索引和必要专题更新 | 不把 AI 综述中的引用一律当成经过原论文核实的事实 |

### 4.3 推荐的论文页面组成

**阅读正文**保持可读性，不为了结构化而变成一堆机器字段。建议：

```
# AirCrab｜姿态优先的控制分配（示例）

> 文献全称 / 期刊年份 / DOI / PDF / 源解读版本 / 核验状态

## 一、论文要解决什么问题
## 二、研究背景与现有方法不足
## 三、方法与系统架构
## 四、关键公式与直觉理解
## 五、实验设计与结果
## 六、文章的实质贡献与局限
## 七、审稿视角评价
## 八、对当前研究的借鉴价值
## 九、原文图表与引文核查
## 十、相关概念、方法和专题
```

正文应服从你已有的论文系统解读提示词，而不是要求所有论文都机械固定成完全相同的标题。上述是支持性的内容规范，**不是强制改写模板**。

对于特别有价值、已多轮修订的 ChatGPT 解读，可把正文视为 `review_locked: true`：Agent 只更新 YAML、末尾“相关专题”链接或旁侧机器索引；若确需修改正文，必须给出 Git diff，待人工确认。

### 4.4 对 ChatGPT 已成稿专题的处理（V1.1 补充）

除了“单篇论文系统解读”，由 ChatGPT 与研究者多轮讨论形成的**专题综述成稿**也应视为一等知识资产，走 `topic-import` 路径：

1. 保存**原始专题版本**与来源会话/导出文件，不改写原文。
2. 登记 `topic_id`、覆盖范围、主要参考论文、编写日期、审核状态。
3. 执行轻量的章节结构检查、文内引用与 DOI 对照，不默认重新生成文章。
4. 将需要补全的证据、关联论文、术语别名、交叉链接作为**附加修改提案**。
5. 通过人工审核后将已有内容映射为可发布 Markdown；如有需要，生成飞书版本的兼容排版，而非改变权威正文。

“完成系统解读”或“已成稿”仅代表**阅读文本质量较高**，并不自动代表其中的事实、引文或论文结论已经核实。

### 4.5 源头、图表与可信度

不得用未经核实的网络图片替代论文原始 Fig./Table。对于原文图表，记录具体 Fig./Table 编号、原图标题、来源章节和获取方式；未取得原图则仅保留文字解释。凡属 AI 自绘总结图应明确标记“整理/重绘”。研究判断还应注明是作者观点、AI 推断还是个人判断。

ChatGPT/Gemini 的分享会话链接可作为来源辅助，但不能当成长期唯一存档：保留 Markdown 本地文件，必要时另存原始会话导出和引用链接。私有会话链接不要自动公开。

---

## 5. Markdown 仓库结构

建议以**页面类型**为一级目录，而非将论文一股脑放进不同学科目录。多领域交叉由 metadata/标签/专题页面解决。

```text
research-llm-wiki/
├── README.md
├── AGENTS.md                      # Agent 守则与写入边界
├── .gitignore
├── config/
│   ├── schema.yaml               # 页面/元数据字段规范
│   ├── taxonomy.yaml             # 受控标签词表
│   ├── publish.yaml              # 发布规则、字段映射
│   └── feishu-map.json           # 本地 page_id -> 飞书 token 映射（非密钥）
├── inbox/
│   ├── pending/
│   └── processed/
├── raw/
│   ├── papers/                   # PDF，可用 Git LFS 或私有外部存储
│   ├── ai-reviews/               # ChatGPT/Gemini 原版解读存档
│   ├── webpages/
│   ├── repos/
│   └── notes/
├── wiki/
│   ├── index.md
│   ├── papers/                   # 人可读论文解读（权威）
│   ├── concepts/                 # 技术原理
│   ├── methods/                  # 控制/学习/规划方法
│   ├── comparisons/              # 多方法比较
│   ├── topics/                   # 研究脉络与综述
│   ├── entities/                 # 团队、学者、开源项目
│   ├── gaps/                     # 研究漏洞/开放问题
│   ├── engineering/              # PX4/ROS/Isaac Lab 等经验
│   ├── reports/                  # 专项调研
│   └── writing/                  # 学术写作方法
├── catalog/
│   ├── papers/                   # 可选：分离机器 metadata
│   └── sources/
├── assets/
│   ├── figures/                  # 确认来源的图片
│   └── diagrams/                 # 明确标记的自绘图
├── skills/
│   ├── ingest/
│   ├── paper-index/
│   ├── relate/
│   ├── synthesis/
│   ├── lint/
│   └── publish/
├── scripts/
│   ├── validate.py
│   ├── build_catalog.py
│   ├── publish_quartz.py
│   ├── sync_feishu_docs.py
│   └── sync_feishu_base.py
├── quartz/                        # 展示项目，不作为知识主库
└── logs/
    ├── ingest-log.jsonl
    └── sync-log.jsonl
```

所有目录名/脚本名为**建议接口**，不是上述开源项目已经存在的文件。

### 5.1 稳定论文主键

推荐 `paper_id`（内部唯一 ID）+ DOI/arXiv（外部识别）双层身份：

- 内部：`P-000123`，不因标题/文件名变化而变化。
- 外部：清洗后的 DOI（优先）、arXiv ID（若存在）、其他来源 URL。
- 一篇文章多个版本（arXiv v1/v2、正式发表版）聚合至同一文献条目，保留不同 `version` 的核验信息；只有实质不同的工作才另建 ID。
- 重名文章不能仅靠标题去重；同题不同刊、勘误、扩展版需人工复核。

### 5.2 页面 metadata 示例

```yaml
---
id: P-000123
type: paper
title: "Example Research Paper"
short_title: "ExamplePaper"
year: 2025
venue: null
doi: null
arxiv_id: null
method_tags: [reinforcement-learning, control-allocation]
experiment_tags: [simulation, hardware]
read_status: reviewed
review_authoring: chatgpt-system-review
review_locked: true
source_review: raw/ai-reviews/P-000123/chatgpt-review.md
source_pdf: raw/papers/P-000123.pdf
verification: needs_fulltext_check
publish_web: false
publish_feishu: true
related_topics: [land-air-control, continuous-allocation]
---
```

该 YAML 是展示字段结构的例子，**不代表 ExamplePaper 的客观论文事实**。正式入库时缺失字段保持 `null`，不可自动编造。

### 5.3 专题页面与目录的关系

- `wiki/papers/`：单篇论文系统解读；它是主要**资料与阅读资产**，不是所有专题文章的替代。
- `wiki/comparisons/`：围绕两类或多类方法的**直接横向比较**，可以是简短方法矩阵。
- `wiki/topics/`：以研究问题为主线的**长篇专题文章**，可以包括研究脉络、分类、方法比较和研究趋势；这是重现参考网页内容体验的主要入口。
- `wiki/reports/`：一次有时间边界的调研交付物，保留当时的调研范围、时间和版本。
- `wiki/topic-evidence/`：可选的机器可读证据表，不必在网页目录中公开显示。

避免相同内容在 `topics/`、`comparisons/`、`reports/` 重复维护；采用**一篇主专题 + 若干对比子页 + 单篇文献页**的组织方式。参考网站把长篇研究脉络放在 `comparisons/` 下，不代表本项目必须逐字复制该目录名；最终网页路径可通过发布层别名或重定向调整。

### 5.4 文献多维表格字段

| 字段组 | 字段 |
|---|---|
| 身份 | `paper_id`、完整标题、简称、DOI、arXiv ID、正式发表链接 |
| 书目 | 年份、期刊/会议、作者、研究团队、引用管理 ID |
| 方法 | 研究问题、研究对象、方法大类、关键技术、是否统一控制、是否连续分配 |
| 证据 | 仿真/实机、实验指标、对比基线、数据与代码开源、原文图表核验状态 |
| 工作流 | 阅读状态、优先级、解读来源、复核状态、最后更新 |
| 跳转 | Markdown 相对路径、飞书知识页 URL、Quartz 页面 URL、Zotero 链接 |
| 分析 | 关联专题、关联研究漏洞、个人研究价值 |

多维表格作为**查询索引**，而非另一套手工编辑的论文数据库；脚本以 `paper_id` 做 upsert，避免重复记录。推荐建立“按研究方法”“按验证强度”“按研究团队”“待复核”“高相关性”等视图。

---

## 6. Agent Skills 与执行约束

| Skill | 输入 | 输出 | 核心限制 |
|---|---|---|---|
| `ingest` | Markdown、PDF、URL、ChatGPT 解读 | `inbox` 状态、来源登记、去重候选 | 默认不写入正式论文正文 |
| `paper-index` | 已完成解读 + 必要元数据 | metadata、Base 字段、少量标签 | 优先复用解读；未经核实字段写 unknown |
| `relate` | 新页及相关页面的摘要 | 双向链接、关联概念、候选专题 | 只能添加证实有关联的链接 |
| `synthesis` | 多篇已整理论文 | **证据矩阵、方法分类、研究共识/差异** | 先形成可靠材料，不直接以摘要拼接冒充综述 |
| `topic-writing` | 主题问题、证据矩阵、已有笔记/ChatGPT 成稿 | 专题提纲、长篇综述草稿或原稿入库 | 已有优质成稿只做兼容与核查，不重写 |
| `topic-update` | 新文献、旧专题、章节级引用 | 带证据与 diff 的局部修改建议 | 保护已审定段落、稳定标题锚点与人工判断 |
| `research-gap` | 专题综述 + 方法对比 + 证据 | 待验证研究问题和实验思路 | 不能把“没有检索到”当成“没有人做过” |
| `lint` | 全部 Markdown 和 metadata | 死链、重复 ID、空字段、图源、未核实数据报告 | 不直接批量删除或覆盖知识 |
| `publish` | 已获批准的页面 | Quartz 与飞书同步状态及日志 | 必须检查公开权限、增量更新、重复 ID |

`AGENTS.md` 中必须写明：

> 对 `review_locked: true` 的论文正文默认只读；允许编辑独立 metadata 与关联专题；任何修改原解读正文须先生成 diff 并取得人工确认。凡不能从原始论文或可信来源核实的信息，必须明确标注待核验，不得把推测写成论文结论。若更新一篇专题综述，不允许无证据删除原本成立的研究结论。

### 6.1 推荐处理状态机

```text
Inbox
  ↓
classified（已分类）
  ↓
indexed（已编目）
  ↓
linked（已关联）
  ↓
review_pending（等待必要审核）
  ↓
accepted（正式入库）
  ↓
published_web / published_feishu
```

同步失败只更新失败状态并记录原因；不可将“本地成功生成 Markdown”误记成“飞书发布成功”。

---

## 7. 专题研究文章：内容生产、叙事结构与持续更新（V1.1 核心新增）

> **定位**：这是与“资料归档”和“多端发布”并列的 P0 能力。参考站点的价值不只是 Quartz 页面外观，还在于文章能够以**问题驱动的长篇综述**解释研究趋势，并将论点追溯到具体论文与原始材料。

### 7.1 将“知识综合”和“专题写作”拆成两步

| 工序 | 目标 | 应生成的交付物 | 判断质量的标准 |
|---|---|---|---|
| `synthesis`（知识综合） | 从多篇论文中建立可核查的研究认识 | 论文集合、研究时间线、方法分类、证据矩阵、争议与空白清单 | 覆盖范围、证据真实、分类合理、不混淆观点 |
| `topic-writing`（专题写作） | 面向读者解释**为什么重要、方法如何演进、比较说明了什么** | 结构清晰、可读的专题长文 | 论点连贯、跨文献比较、引用恰当、结论有边界 |
| `topic-update`（专题维护） | 新文献出现时保持内容持续有效 | 分章节修改建议、证据增补、版本变化说明 | 不丢历史结论、不引入新幻觉、可回滚 |

**不能把“把 20 篇论文摘要拼在一起”视为专题综述成功。** Agent 提供可核查的综合材料，ChatGPT 可以协助完成高质量叙事，研究者保留对重要结论的最终审定权。

### 7.2 三种专题创建入口

1. **直接归档已写好的 ChatGPT 专题（优先）**：保存原稿，提取目录与引用，只增补元数据、可点击文献链接、必要的证据标识和格式适配。无须让 Codex 再执行完整调研和全文重写。
2. **基于已有知识库的 AI 辅助写作**：先按主题筛选关联论文，再生成证据矩阵和提纲；ChatGPT/研究者负责组织段落，Agent 做引文检查和发布。
3. **批量半自动综合**：当已有几十篇论文时，Agent 先按检索范围与方法类别分批阅读，输出专题草稿；草稿必须经过证据和叙事审核才能标记为正式文章。

### 7.3 推荐专题页面的行文结构

采用“研究问题驱动”而不是“逐篇论文罗列”，保留对不同专题灵活调整的空间：

```markdown
# 陆空两栖机器人连续动力分配：从分模态控制到学习增强协调

> 研究范围｜更新日期｜覆盖文献｜核验状态｜作者/整理者

## 摘要与核心结论
## 1. 研究背景：为什么需要连续动力协调？
## 2. 研究范围与材料选择（检索边界、时间范围）
## 3. 技术发展脉络与代表性工作
## 4. 方法分类及核心机理
### 4.1 状态机与分模态控制
### 4.2 统一建模与连续优化分配
### 4.3 学习增强型动力协调
## 5. 横向比较：控制架构、约束、实验验证、局限
## 6. 研究共识、存在争议与证据不足
## 7. 开放问题及潜在研究方向
## 8. 结论与未来更新方向
## 参考文献与相关知识页面
## 版本变更记录
```

重点是**每个章节承担不同论证功能**：背景建立问题、脉络解释发展、分类提供理解框架、比较支持判断、开放问题呈现依据与局限。允许部分章节按具体专题删改，不强制生成虚假的“发展趋势”。

### 7.4 证据链：从专题结论回到论文与原文

最低限度的证据记录：

| 字段 | 含义 | 示例（示意，不表示已核实） |
|---|---|---|
| `claim_id` | 专题观点的稳定标识 | `C-LA-001` |
| `topic_id` / `section_id` | 该观点属于哪一篇专题、哪一节 | `T-0001 / 5` |
| `paper_id` | 支撑或反驳该观点的论文 ID | `P-000123` |
| `source_locator` | 原文定位 | `Section IV-B`、`Fig. 6`、页码 |
| `relationship` | 支持、反例、部分支持、待核实 | `partial_support` |
| `claim_origin` | 作者原结论 / AI 推断 / 个人判断 | `agent_inference` |
| `verification` | 证据是否对照论文全文 | `needs_fulltext_check` |

实现上可以先使用轻量 YAML/CSV/Markdown 表格，而非建设图数据库。正文里展示正常的 `[论文简称](../papers/...)` 引用或脚注；内部证据表供 Agent 检查，不必把机器字段全部暴露给读者。

**规则**：不把论文作者的主张、AI 对多篇论文的综合推断、研究者个人假设混为一谈。“目前未检索到相关工作”也不能写成“该领域尚不存在此方法”。没有足够证据时应明确给出检索限制和不确定性。

### 7.5 专题的完整生产流程

```mermaid
flowchart TD
    A[研究问题与范围 Topic Brief] --> B{是否已有 ChatGPT 专题成稿?}
    B -->|是| C[保存原文 + 提取引用/章节]
    B -->|否| D[筛选已有论文与补充检索]
    D --> E[证据矩阵 + 方法分类 + 研究脉络]
    E --> F[文章提纲与专题草稿]
    C --> G[引用核验、逻辑与结构审查]
    F --> G
    G --> H[人工/ChatGPT 审定结论与叙事]
    H --> I[Markdown 定稿 + Git 版本]
    I --> J[Quartz / 飞书发布]
    J --> K[新文献触发章节级更新建议]
    K --> G
```

**Topic Brief（专题任务卡）**至少记录：核心问题、目标读者、纳入/排除边界、时间范围、希望比较的维度、来源目录、是否允许自动写正文、预计公开状态。该任务卡不是最终文章正文，适合存于 `catalog/topics/`。

### 7.6 专题元数据与长期维护

```yaml
---
id: T-0001
type: topic
title: "陆空两栖机器人连续动力分配：方法、演进与研究空白"
status: reviewed               # draft / reviewed / published
source_type: chatgpt-assisted   # imported-chatgpt / chatgpt-assisted / agent-draft
review_locked: true
coverage_start: null
coverage_end: null
related_papers: [P-000123]
evidence_status: partial
last_evidence_review: null
publish_web: false
publish_feishu: true
---
```

对于已审定的专题，新增论文后：

1. `relate` 判断是否与该专题的具体章节有关；
2. `synthesis` 只读取相关论文的 metadata、已有解读及必要证据；
3. `topic-update` 生成**影响评估 + 章节差异 + 新引文**，而不是整篇全文重写；
4. 若新论文推翻旧结论，明确记录“旧观点—新证据—修订理由”；
5. 审核通过后提交 Git 并发布，保留稳定 `topic_id` 和网页链接；
6. 更新文章页首的“资料覆盖日期”和文末变更记录。

这样长篇文章可以持续维护，且不会因反复生成而丧失最初的叙事质量。

### 7.7 与示例网页对齐的展示与验收标准

**Quartz 网页端**：优先复现三栏式或相近的阅读布局（左侧目录树、中间文章、右侧当前文章 TOC），以及搜索、主题分类、可点击的论文/概念页、反向链接、脚注、表格、数学公式和知识图谱。应以实际选定 Quartz 版本测试，不把所有视觉细节理解为开箱即用。

**飞书端**：使用同一篇已审定的文章，但允许因飞书文档能力不同而采取兼容版式；关键是章节结构、正文内容、引文与跳转完整，不要求像素级复刻 Quartz 三栏布局或知识图谱。

**P0 原型测试（建议）**：至少选取 8–15 篇论文，完成一个真实专题；文章必须有：

- 明确的研究问题与纳入范围，不能只有论文列表；
- 一套能解释技术差异的方法分类，以及对应的代表性研究；
- 至少一个横向对比表，覆盖方法、控制/规划架构、实验验证与局限；
- 一条有来源支撑的研究演进脉络，并说明可能的反例和不确定性；
- 重要科研事实和趋势判断可回到具体文献或明确标注待核验；
- Quartz 的导航、章节锚点、引用链接、表格、公式正常；飞书版本可完整阅读；
- 已有 ChatGPT 论文解读和专题原稿未被自动重写；
- 新增一篇相关文献后能产生可审核的**局部更新**，不另建重复专题。

### 7.8 成本控制

将“高质量论文阅读/专题讨论”与“机械整理和同步”明确分工：

- ChatGPT/Gemini 已给出成熟的解读或专题文章 → 只做轻量编目、索引与校验；
- 先查询专题、文献 ID 和 evidence 摘要 → 再按需读取相关章节，而非每次全库扫描；
- Topic 综合尽量复用已有高质量论文解读，只有关键缺失或争议才回到 PDF；
- Agent 变更只输出章节差异、受影响文件列表与证据，不默认重写全篇；
- 大规模自动检索或扩展性实现放到 P1，先证明单个专题的质量与全链路可复用。

---

## 8. 双端发布与同步架构
### 8.1 Quartz 网页
- 固定使用已经测试过的 Quartz 版本：若追求示例站的版式，可先从 Quartz v4 系列和已发现的两套 v4 项目入手；实际升级需重新做回归测试。
- 发布前运行 `validate`、隐私过滤、链接解析和构建，成功后再部署到 GitHub Pages/私有服务器。
- 可用 `publish_web` 标记公开页面，并输出一个**独立、仅含获批内容**的网页构建目录；不能简单把整个私有仓库直接发布。
- 交叉链接可采用 Markdown 相对链接为标准，Quartz 构建阶段生成图谱和反向链接；若沿用 `[[wikilinks]]`，需在转换端保证兼容。

### 8.2 飞书 Wiki / Docx
- 推荐导入成 **在线 Docx 类型知识库节点**（可阅读、编辑），而不是在 Wiki 里放原生 `.md` 附件。
- 通过官方 `lark-cli` 处理应用/用户身份授权、Wiki 节点创建、文档读取/创建/更新、Base 行记录操作。
- 同步脚本维护稳定映射：`paper_id → wiki_node_token / doc_token / base_record_id / last_source_hash`。
- 首次创建先登记返回 token；后续以 token 定位原页面并增量更新，不依据文档标题重复创建。
- 写入前计算内容哈希；无改动则跳过。若飞书远端近期被人工改过，默认报冲突并停止，不能直接覆盖。
- 在飞书文档中创建“相关论文 / 相关专题”链接前，需把内部 Markdown 链接换成目标飞书 URL，采用**两阶段发布**：先创建目标页面、采集 token，再填充交叉链接。
- 先用单篇含图片、公式、表格和长链接的论文解读做格式保真测试，再决定使用 `drive +import`、`docs +create/+update` 或社区转换器。

**重要现实限制**：Markdown 到飞书 Docx、飞书 Docx 再导回 Markdown，不保证完全无损；原生表格、图片定位、标题编号、LaTeX 公式、Mermaid、脚注可能出现差异。把 Markdown 作为权威版本，就无需追求首版双向无损，重点是可读性和可重复单向发布。

### 8.3 单向同步对飞书人工编辑的影响
V1 策略：飞书端**允许浏览和评论**；若在飞书端修订正文，应明确标记为“待回收修改”，通过人工复制或单独的反向导出对比流程提交回 Git，而不是立即触发自动双向同步。下一次发布前检查远端修改时间；发现异常先停止覆写。

### 8.4 原始 PDF、图片和版权
- 自己下载的论文 PDF 可以保留在私有文件库/Zotero；**不因创建公开 Markdown 页面就公开整份论文 PDF**。
- 原文图、曲线、表格需核验来源并确认使用/传播权限；公开展示最好使用必要的文字解释、原文链接或有合法授权的图。
- 内部工程数据、实验室研究记录、尚未发表研究想法默认仅在私有 Git 与飞书，不自动进入公开 Quartz 输出。
- 请特别核查静态站是否把整个 `assets` 复制到 public：即便页面被过滤，附件仍可能被发布；建议网页构建时实行严格白名单拷贝。

---

## 9. 主要技术难点与优先级
| 难点 | 实际风险 | 建议解决方案 | 等级 |
|---|---|---|---|
| **D1：已有 ChatGPT 解读怎样导出** | 生成的长文含公式、表格、图片；直接复制可能损失格式 | 支持手动复制 Markdown/导出文本；保存原版；图片单独下载入 `assets`；不承诺能自动读取所有私人聊天 | P0 |
| **D2：不同模型输出风格不统一** | Gemini/ChatGPT/人工总结难以统一编目 | 标准化 YAML/独立索引，正文保留原风格；建立少量必需字段而非统一重写 | P0 |
| **D3：一篇论文重复入库** | DOI 缺失、arXiv 与期刊版不一致 | 内部 ID + DOI/arXiv + 标题归一化组合去重；模糊匹配交人工复核 | P0 |
| **D4：双端链接** | Quartz 相对链接不能直接用于飞书 | 建稳定 ID 到 URL 的映射，双阶段发布 + 链接转换 | P0 |
| **D5：飞书格式保真** | LaTeX、图、表、长文、Mermaid 发生损坏 | 建格式回归样本；比较 `lark-cli` 与转换器；同步后抽样核查渲染 | P0 |
| **D6：不覆盖飞书人工编辑** | 单向覆盖导致评论修改丢失 | 哈希/版本检查；默认冲突停止；首版不自动双向 | P0 |
| **D7：证据真实性** | AI 引用幻觉、引用错误论文、图表错配 | 为核心结论添加原文出处与核验状态；区分一手/二手；定向核查 | P0 |
| **D8：私有资料误公开** | PDF、实验参数和个人笔记被同步到公网 | 独立公开构建目录 + 显式发布白名单 + 构建产物扫描 | P0 |
| **D9：专题更新退化** | Agent 重新生成综述，删除旧结论或扩大错误 | 只提交差异；每条重要变更附来源；人工审核研究判断 | P1 |
| **D10：标签膨胀** | 相近技术被标成各种不同名称，筛选失效 | 受控术语表 + 映射别名 + lint 审计 | P1 |
| **D11：Agent token 与上下文** | 全库读取导致浪费、上下文污染 | 首先查目录与元数据；只读关联页面；已有优质解读不重跑 PDF；批处理和缓存 | P1 |
| **D12：开源依赖碎片化** | 多个 Skill 的依赖和路径规则冲突 | 一个主基架；按模块抽取功能；锁版本；接口先行而非复制全仓库 | P1 |
| **D13：跨 Windows/WSL/Jetson** | 路径、编码、同步环境不一致 | 主库放 Windows/WSL 可访问的稳定位置，Git 统一版本；Jetson 不必参与知识库服务 | P1 |
| **D14：稳定书目及引用** | 后续论文写作难以整理 BibTeX | 先保留 DOI/arXiv/citekey；规模增长后连接 Zotero | P1 |
| **D15：缺少持续维护机制** | 随着文献变多，出现断链、过时结论 | 每次提交 `lint`；定期扫描待核验记录与关联专题 | P1 |

| **D16：专题退化为摘要拼接** | 文章没有主线，读者难以理解研究演进 | 强制 Topic Brief、方法分类、横向比较与问题驱动大纲；人工审稿 | **P0** |
| **D17：趋势判断无来源** | 将 AI 推断冒充论文共识，结论失真 | 观点—论文—原文位置证据表；对推断标注边界 | **P0** |
| **D18：专题反复更新后失去叙事** | 章节重排、标题锚点断裂、人工分析被覆盖 | `topic_id`、章节级 diff、review lock、变更日志及回滚 | **P0** |
| **D19：网页可渲染但难读** | 只验收展示组件，不检验文章逻辑和排版 | 参考站对照清单、样本文章可读性审核、长表格/公式实测 | **P0** |

### 9.1 不同类型的“正确性”不能混淆
- `metadata_verified`：题名、作者、期刊、年份等已经核实。
- `fulltext_checked`：方法与实验解读核查过论文全文。
- `figure_checked`：引用的图表已对照 Fig./Table 编号与来源。
- `author_interpretation`：论文作者的结论。
- `agent_inference`：基于资料的 AI 推断。
- `researcher_opinion`：自己的研究判断。

一篇已完成 ChatGPT 系统解读的文章可以先进入 `reviewed_but_needs_verification`，不因为它写得好就默认所有引文均已核验。

---

## 10. 原型建设路线（先小样本，后自动化）
### Phase 0：确认模板与样本

选 10–15 篇有代表性的论文，建议包括：已有 ChatGPT 精读、只有 PDF、带复杂公式/图表、横跨多个研究方向、多个版本的 arXiv/期刊文章；再加入 2–3 个 Blog/GitHub/工程经验样本。

交付：字段 schema、标签词表、两篇系统解读原样保存、一个 Topic Brief、专题写作模板、基本目录、隐私规则。

**验收**：ChatGPT 原始解读对照入库版，正文核心段落未被自动改写，所有图表明确来源。

### Phase 1：本地 Markdown Wiki + Quartz

从 `liangdabiao/llm-wiki` 或简化的 Quartz 脚手架起步，建立文献、概念、方法对比、专题等页面；**把一篇完整的示范专题文章放到本地网站**，优先检验参考站式阅读体验与长文的叙事结构。

**验收**：至少 10 篇论文可浏览，支持搜索、页面交叉链接、知识图谱；至少一篇有研究背景、演进脉络、分类、横向比较、研究空白、可溯源参考文献的**完整专题长文**；目录、锚点、公式与表格显示正常。

### Phase 2：飞书 Wiki 文档同步

先创建一个飞书知识库空间，通过 `larksuite/cli` 连接。用**一篇高复杂度论文解读 + 一篇完整专题长文**测试标题、表格、公式、图片、引文与内部链接。建立远端 token 映射后再逐步扩展批量增量同步。

**验收**：每篇 Markdown 对应一个固定飞书节点，重复发布不产生额外副本；改动会更新已有页面；失败有日志。

### Phase 3：飞书 Base 文献索引

建立含 `paper_id` 的多维表格，使用 upsert 推送结构化字段和双端链接，建立多种视图。

**验收**：同一篇论文只占一条记录，文献可按方法、年份、实验验证等条件筛选，并可跳转到原文解读。

### Phase 4：Agent 自动维护

实现 `paper-index`、`relate`、`synthesis`、`topic-writing`、`topic-update`、`lint`。对已有 ChatGPT 解读/专题成稿优先轻量处理；针对 3–5 篇新论文演示“入库后提议更新具体章节”。

**验收**：专题更新 diff 可审查、能指出来源、不会在无人确认时覆盖锁定正文。

### Phase 5（未来可选）

Zotero 集成、复杂公式差异校验、飞书修订的选择性回收、全文本地检索/混合检索、专门研究脉络 Dashboard、单独的公开科研作品站点。

---

## 11. 第一版最小可行产品（MVP）
**建议严格只做：**

| 模块 | V1 实现 |
|---|---|
| 输入 | ChatGPT Markdown、人工论文 PDF、Gemini 研究报告、URL |
| 整理 | 稳定 ID、核心元数据、去重、手动/半自动标签 |
| 知识 | 论文、概念、对比、专题四类页面；**至少一篇参考站式完整专题长文** |
| AI | 已有论文解读与专题成稿轻量索引；知识综合→专题写作分离；生成章节级更新建议 |
| 网页 | Quartz v4 本地预览和可选发布；验收目录树、文章 TOC、长文叙事、引用、公式和表格 |
| 飞书 | 单向 Wiki Docx 同步 + Base 文献筛选 |
| 质量 | 去重、死链、来源状态、公开资料过滤 |
| 版本 | Git + 同步日志 + 远端映射 |

**不建议一开始就做**：两端实时双向编辑、自动保存所有私人聊天记录、每篇论文都自动重做深度综述、任意自然语言驱动的无约束批量重写、复杂知识图谱数据库。

### 示例场景 A：一篇已有 ChatGPT 解读的陆空机器人论文入库

1. 将已完成的 ChatGPT 系统解读复制为 `inbox/pending/aircrab-chatgpt.md`，可附论文 PDF/链接。
2. Agent 检查是否已经存在同一 DOI/arXiv 文献；若没有，分配内部 ID。
3. 保留解读正文并将原稿存档；只提取文献元数据、技术标签、实机验证情况及关联主题。
4. 在 `wiki/papers/` 建正式页面，保存原解读，必要时添加不干扰原文的页头和链接区。
5. 推荐更新“陆空两栖控制分配方法对比”专题，对比 AirCrab 与已有研究，附证据与待核验项。
6. 审核并提交 Git 变更。
7. 编译 Quartz；同步飞书 Wiki Docx 和 Base 条目；生成双端 URL。
8. 后续查阅时优先直接阅读已有高质量解读，不需要让 Codex 再从 PDF 开始总结。

### 示例场景 B：将已有研究积累写成参考站风格的专题

1. 研究者指定专题“陆空两栖机器人连续动力分配：方法与趋势”，并填写 Topic Brief。
2. 若 ChatGPT 已有成熟的专题成稿，走**原稿保留 + 证据/链接核验**路径；否则从论文索引中选择关联文献。
3. `synthesis` 建立方法分类、研究脉络、横向比较表和证据矩阵。
4. ChatGPT/研究者按专题模板完成长文叙事；`topic-writing` 可生成初稿或提出行文结构调整建议。
5. Agent 进行引用链接、图表、元数据和章节结构检查；研究者审定结论。
6. 发布同一篇 Markdown：Quartz 展示文章目录、链接、反链及知识图谱；飞书展示兼容排版的知识库文档。
7. 新论文入库后，`topic-update` 输出“第 4.3 节增加新方法”“第 5 节比较表补充实机结果”等**局部修订建议**，由研究者确认后更新同一文章。


---

## 12. 需要预先决定的几个边界
| 决策项 | 当前建议 | 调整条件 |
|---|---|---|
| 主数据源 | Markdown + Git | 只有在未来团队主要通过飞书在线编辑时才评估改变 |
| ChatGPT 深度解读 | 默认保留为权威阅读正文 | 已发现事实错误时人工确认修订 |
| 新论文默认处理 | 先轻量登记，价值高时精读 | 当自动化成熟后增加自动分级 |
| 网站可见性 | 默认私有；显式挑选公开内容 | 已清理版权/隐私并准备科研对外分享时 |
| 飞书编辑 | V1 单向发布、编辑冲突拦截 | 需求明确且验证回滚安全后实施双向 |
| Zotero | 推荐但不强制 | 文献量增长、正式写论文需要 BibTeX 时 |
| Agent | Codex / DSH 二选一作初期主维护者 | 跑通稳定工作流后再尝试多 Agent 分工 |

---

## 13. 参考资料与实施入口
### 思路源头与展示

- Karpathy, *llm-wiki.md*：https://gist.github.com/karpathy/442a6bf555914893e9891c11519de94f
- Quartz：https://github.com/jackyzha0/quartz
- 示例知识库（需自行验证当前站点可访问性）：https://jadeiin.github.io/llm-wiki/comparisons/robot-uncertainty-handling-trends
- Quartz 显式发布/隐私参考（不同版本配置不同）：https://github.com/jackyzha0/quartz/blob/v5/docs/features/private%20pages.md

### 最重要的开源实现

- LLM Wiki + Quartz：https://github.com/liangdabiao/llm-wiki
- 简化版 LLM Wiki + Quartz：https://github.com/BraumAce/llm-wiki
- 科研文献 ResearchWiki：https://github.com/jiawei601/ResearchWiki
- DeepSeek Harness / Obsidian 科研 Wiki：https://github.com/lkhfrgc/scholar-llm-wiki
- 飞书原生 LLM Wiki：https://github.com/dethan3/lark-wiki-kb
- 飞书 LLM Wiki Skill：https://github.com/harryzhz/llm-wiki-lark

### 飞书 API / Markdown 同步

- 官方 lark-cli：https://github.com/larksuite/cli
- 官方 CLI 文档导入类型说明：https://github.com/larksuite/cli/blob/main/skills/lark-drive/SKILL.md
- 飞书双向 Markdown 工具：https://github.com/0xE1337/feishu-sync
- 飞书 Git-friendly 同步/补丁 Skill：https://github.com/Linssen-Kong/Feisu-Markdown-Sync-Skill
- 批量飞书文档工具：https://github.com/hoastyle/feishu-doc-tools
- 表格转换工具：https://github.com/ASauler/md-to-feishu

**V1.1 修订理由**：相较 V1.0，本版补足专题文章作为**独立交付物**的内容结构、证据链、写作流程、增量维护、阅读体验与原型验收；既保留 ChatGPT 已完成的单篇系统解读，也保留已成稿的专题综述。技术基础（Markdown + Git → Quartz + 飞书）不变。

**实施注意**：开源 README 陈述的能力不是现成系统集成保证。最应该先做的技术验证是“已有 ChatGPT 长篇 Markdown → 飞书原生 Docx + Quartz，两端可读、关联不丢、更新不重建”，验证成功后再投入精力开发 Agent 的自动专题维护。
