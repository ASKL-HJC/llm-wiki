# 科研型 LLM Wiki

围绕“陆空两栖平台的现有工作”维护论文、术语、证据矩阵和专题。Markdown + Git 为权威知识源。

## 当前状态

G0、G1、G2 本地阶段已通过。当前有 12 篇论文、45 个观点、68 条来源关联；G2-08 阅读由研究者人工验收，G2-09 私有资料隔离与 G2-10 独立恢复检查通过。论文全文核验保持 partial，见[阶段验收](docs/G2隔离与恢复验收_2026-12-01.md)。

## 阅读入口

- [知识库首页](wiki/index.md)
- [完整专题 T-0001](wiki/topics/T-0001.md)
- [证据矩阵 M-0001](wiki/comparisons/M-0001.md)
- [论文目录与核验状态](wiki/quality.md)
- [两份兼容精读](reading/index.html)

## 维护入口

- [执行清单](科研型_LLM_Wiki_本地执行清单_V1.0.md)：当前阶段、待办与验收标准。
- [文档目录](docs/README.md)：现行规则、G2 报告和历史验收记录。
- [建设方案](科研型_LLM_Wiki_知识库建设方案_V1.1.md)：目标与架构；[启动记录](启动记录_第1节_2026-11-29.md)保留历史。
- [G2 装配与构建](tools/g2/README.md)、[页面登记](catalog/pages.json)、[来源与质量](catalog/papers.json)。

## 访问与发布

后续网页仅供自己或指定人员访问，需要身份验证；私有 GitHub 仓库不等于私有 GitHub Pages 网站。已确认使用 GitHub Pro；托管与网页可见性按后续明确范围确定，网页和飞书的默认发布开关仍关闭，具体配置见 [publish.yaml](config/publish.yaml)。本地预览不等于已部署私有网站。

网页部署只使用明确选定的页面与附件输出。原始 PDF 保持 E:/检索论文汇总 原位，原始会话、内部资料和受保护配置按 [AGENTS.md](AGENTS.md) 管理。

## 目录维护

正式正文在 wiki/，编目在 catalog/，有效脚本和配置在 tools/、config/。raw/、reading/、inbox/ 保留来源与已有阅读材料；logs/ 保存验收证据，proposals/ 保存修改历史和待审提案。

build/、tmp/、本地依赖和预览进程日志不作为源码提交。已停用的临时脚本与旧构建已移到库外私有归档，完成阶段的报告集中在 docs/archive/；归档位置及恢复说明见 [备份与恢复](docs/备份与恢复.md)。
