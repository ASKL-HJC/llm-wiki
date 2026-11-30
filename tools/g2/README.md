# G2 本地页面装配

`node tools/g2/prepare.mjs` 从仓库根目录运行，读取 `catalog/pages.json` 中明确列出的页面、两份已有阅读正文和 5 张 SVG，生成库外临时构建输入及 `logs/g2/pages/prepared.json`。需要已恢复的 `tools/quartz-runtime` 依赖提供 KaTeX 本地资源，不安装新依赖。

维护入口为 `wiki/index.md`；四类主页面和导航分别登记。论文书目与质量状态以 `catalog/papers.json` 为准，图表来源以 `catalog/figure-sources.json` 为准。论文页的 `reading-body` 标记引用已有精读；装配将原阅读标题保留为加粗文字、移去 G1 输入前缀，将本地链接转换为构建路径，并为整理图增加来源状态标记。原始文本与已确认输入不改写。

本轮共装配 15 个内容页、6 个导航/状态页。G2-05 后，10 篇 PDF-only 论文为专题定向核验卡，已有两份阅读正文保留；M-0001 展示证据矩阵。完整专题与研究判断仍待 G2-06/07。

`node tools/g2/render-evidence.mjs` 从 `catalog/topics/T-0001-evidence.json` 和差异登记生成 M-0001 的指定矩阵区块。维护观点先修改 JSON，再运行渲染脚本与装配；矩阵外的比较口径保留。脚本不读取 PDF、不复制原文、不写远端。G2-05 的构建与浏览验证另存 `logs/g2/evidence/`，保留先前 G2-03/04 日志。

## 构建约定

使用隔离的 Quartz 4.5.2 运行副本，把 `prepared.json` 指定的 `config` 复制为该副本的 `quartz.config.ts`，再在副本中运行：

```powershell
$g2Prepared = Get-Content -Raw -Encoding UTF8 'E:/科研/vibe_reading/llm-wiki/logs/g2/pages/prepared.json' | ConvertFrom-Json
node quartz/bootstrap-cli.mjs build -d $g2Prepared.content -o $g2Prepared.output --concurrency=1
```

生成的 G2 配置对嵌套页面使用显式库根链接和库根 KaTeX CSS；原有 G1 配置保留。输出为 `build/g2/quartz-output`，不覆盖 G1 输出。脚本仅准备本地构建，没有飞书写入、服务启动或对外发布步骤；页面发布开关均保持 false。

本轮实测的隔离环境与检查结果见 `logs/g2/pages/build-environment.json`、`quartz-build.log`、`browser.json` 和 `validation.json`。页面/资源白名单隔离的完整演练仍在 G2-09 进行；独立恢复验收仍在 G2-10 进行。
