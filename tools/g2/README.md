# G2 本地页面装配

`node tools/g2/prepare.mjs` 从仓库根目录运行，读取 `catalog/pages.json` 中明确列出的页面、两份已有阅读正文和 5 张 SVG，生成库外临时构建输入及 `logs/g2/pages/prepared.json`。需要已恢复的 `tools/quartz-runtime` 依赖提供 KaTeX 本地资源，不安装新依赖。

维护入口为 `wiki/index.md`；四类主页面和导航分别登记。论文书目与质量状态以 `catalog/papers.json` 为准，图表来源以 `catalog/figure-sources.json` 为准。论文页的 `reading-body` 标记引用已有精读；装配将原阅读标题保留为加粗文字、移去 G1 输入前缀，将本地链接转换为构建路径，并为整理图增加来源状态标记。原始文本与已确认输入不改写。

本轮共装配 15 个内容页、6 个导航/状态页。G2-05 后，10 篇 PDF-only 论文为专题定向核验卡，已有两份阅读正文保留；M-0001 展示证据矩阵。G2-06 已在 T-0001 形成完整专题草稿，其历史构建日志在 `logs/g2/topic/`；G2-07 关键判断复核及授权修订已完成，本轮独立构建和验证日志在 `logs/g2/adjudication-application/`。

`node tools/g2/render-evidence.mjs` 从 `catalog/topics/T-0001-evidence.json` 和差异登记生成 M-0001 的指定矩阵区块。维护观点先修改 JSON，再运行渲染脚本与装配；矩阵外的比较口径保留。脚本不读取 PDF、不复制原文、不写远端。G2-05 的构建与浏览验证另存 `logs/g2/evidence/`，保留先前 G2-03/04 日志。

G2-07 已落实 045 与 §6.2 的能耗记录口径，独立构建及局部验证保存在 `logs/g2/energy-policy/`。渲染器从观点的 `recording_policy.status` 读取口径确认状态，与研究判断的审定分别显示；本轮进一步按 `review_status` 显示 041–044 的授权采用与 045 的口径确认；40 项作者陈述保留逐条审定状态，旧综合章节锚点通过兼容标记保留。

## 构建约定

使用隔离的 Quartz 4.5.2 运行副本，把 `prepared.json` 指定的 `config` 复制为该副本的 `quartz.config.ts`，再在副本中运行：

```powershell
$g2Prepared = Get-Content -Raw -Encoding UTF8 'E:/科研/vibe_reading/llm-wiki/logs/g2/pages/prepared.json' | ConvertFrom-Json
node quartz/bootstrap-cli.mjs build -d $g2Prepared.content -o $g2Prepared.output --concurrency=1
```

生成的 G2 配置对嵌套页面使用显式库根链接和库根 KaTeX CSS；原有 G1 配置保留。输出为 `build/g2/quartz-output`，不覆盖 G1 输出。脚本仅准备本地构建，没有飞书写入、服务启动或对外发布步骤；页面发布开关均保持 false。

本轮实测的隔离环境与检查结果见 `logs/g2/pages/build-environment.json`、`quartz-build.log`、`browser.json` 和 `validation.json`。页面/资源白名单隔离的完整演练仍在 G2-09 进行；独立恢复验收仍在 G2-10 进行。


## 可恢复构建与隔离检查

在新检出中先执行 `./tools/g1/setup-quartz.ps1`，按固定上游版本和受管锁文件恢复 tools/quartz-runtime。随后运行 `node tools/g2/build.mjs`，默认输出 build/g2/accepted-output，日志 logs/g2/build；三个可选位置参数依次是独立 runtime、输出目录和日志目录。输出必须位于当前检出的 build/ 下。该入口会恢复历史 prepared.json，不覆写旧阶段记录。

`node tools/g2/verify-isolation.mjs` 在临时副本执行当前页面/附件白名单的私有探针检查，结果保存 logs/g2/isolation。它只操作虚构探针，正常站点的 sitemap 与发布开关不变。

固定源码归档可用于离线源码恢复：先按归档清单校验版本与哈希，再执行 ./tools/g1/setup-quartz.ps1 -SourceArchive <已校验的ZIP或tar.gz绝对路径>。安装器仍校验归档根目录、Quartz 版本及补丁适用性，依赖按锁文件在新目录安装；未指定归档时仍从固定上游 URL 下载。
