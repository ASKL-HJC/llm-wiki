# G2 本地构建与验收工具

G2 本地阶段已通过：G2-08 由研究者人工阅读验收，G2-09 隔离和 G2-10 独立重建通过。当前依据见[收口报告](../../docs/G2隔离与恢复验收_2026-12-01.md)。

## 常规构建

在仓库根目录执行：

```powershell
./tools/g1/setup-quartz.ps1
node tools/g2/build.mjs
```

安装器要求 Node 24、npm 11，按 [固定来源与版本](../../config/quartz-runtime/source.json)、补丁和受管 lockfile 创建 tools/quartz-runtime；拒绝覆盖非空运行目录。已有对应运行环境时直接构建。

源码归档可用于离线源码恢复：先核对版本和哈希，再执行 `./tools/g1/setup-quartz.ps1 -SourceArchive '已校验源码归档的绝对路径'`。支持 ZIP 或 tar.gz，依赖仍按锁文件从 npm 缓存或网络安装；实际缓存与校验值见[备份说明](../../docs/备份与恢复.md)。

构建默认输出 build/g2/accepted-output，日志 logs/g2/build。三个可选位置参数依次为 runtime、输出目录、日志目录；输出必须位于当前检出的 build/ 下。脚本生成独立输入、复制构建配置，并在 finally 中恢复历史 logs/g2/pages/prepared.json。

Quartz 的 Static glob 会遵循上层 .gitignore。构建入口固定补齐 icon.png、og-image.png 及两份 giscus CSS，解决受忽略运行目录下的漏拷；只复制这 4 个固定内置资源。

## 页面、来源与附件

[pages.json](../../catalog/pages.json)明确列出 15 个内容页、6 个导航/状态页，以及 5 个来源 SVG。论文页阅读槽引用两份已有正文，保留原文字、公式和数据；不维护另一份可独立修改的精读。其余 10 篇为定向核验卡，论文事实与图表核验范围由 catalog/papers.json 限定。

`node tools/g2/render-evidence.mjs` 从证据 JSON 和差异登记更新 M-0001 的指定区块。先修改规范数据，再生成矩阵。041–044 的授权采用、045 的口径确认和作者陈述逐条审定分别显示；旧综合章节锚点保留。

直接运行 prepare.mjs 只生成暂存输入及准备记录，不完成构建。常规使用 build.mjs，以保留旧阶段日志、采用独立输出并补齐内置资源。

## 私有资料隔离

`node tools/g2/verify-isolation.mjs` 在临时副本放入虚构私有探针，执行当前页面和附件白名单装配，扫描 HTML、搜索索引、站点地图与静态资源；结果保存 logs/g2/isolation。探针会单独启用 sitemap，正常配置保持原状。

检查包含公开正对照、私有污染负对照和图件哈希核对。当前通过范围是本地预览集合；外部发布仍需按实际批准的页面和附件集合复查，工具不会打开网页或飞书发布开关。

## 历史记录

G2-03/04、05、06、07 记录分别保存在 logs/g2/pages/、evidence/、topic/、adjudication-application/。本轮隔离及恢复记录在 logs/g2/isolation/、recovery/、closeout/。已归档的一次性 tmp 脚本不作为当前构建或验收入口。
