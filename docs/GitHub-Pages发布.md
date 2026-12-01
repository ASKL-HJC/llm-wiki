# GitHub Pages 发布

公开站点地址：`https://askl-hjc.github.io/llm-wiki/`。源码仓库保持原有可见性；当前只准备发布，尚未推送或部署。

## 范围与触发

本轮公开当前登记的 24 个页面和 5 个来源 SVG。页面路径、来源附件及站点地址固定在 `config/publish.yaml` 的 `web` 项；页面还必须有布尔 `publish_web: true`。后续新增页面不会自动进入白名单。

公开副本包含已有两份解读的阅读正文、论文卡、概念、证据矩阵、专题与导航。原始 PDF、本机路径、来源目录和受保护配置不进入站点；论文原文件位置仍在本地 Markdown 中。发布授权只更新网页元数据，审定正文、观点和飞书范围保持。

工作流 `Deploy public Wiki to Pages` 仅手动触发。构建使用固定 Quartz 4.5.2、Node 24 和 npm 11；生成独立输入，在 `/llm-wiki/` 子路径下提供公式样式和字体。

## 本地构建

已有运行环境时，在仓库根目录执行：

```powershell
node --test tools/pages/prepare.test.mjs
node tools/g2/build.mjs tools/quartz-runtime build/pages/quartz-output logs/pages/build pages
node tools/pages/verify.mjs
```

新检出先执行 `./tools/g1/setup-quartz.ps1`。默认 `node tools/g2/build.mjs` 仍构建本地预览。

输出位于 `build/pages/quartz-output`，校验记录位于 `logs/pages/verification.json`。工作流只上传该静态输出目录。

## GitHub 操作

1. 将本轮配置、脚本、页面网页元数据和 `.github/workflows/deploy.yml` 提交并推送到 `main`。
2. 打开仓库 **Settings → Pages → Build and deployment → Source**，选择 **GitHub Actions**。
3. 打开 **Actions → Deploy public Wiki to Pages → Run workflow**，选择 `main` 后运行。
4. 构建与校验通过后，部署任务使用 `github-pages` 环境和工作流内置权限；不需要另建个人令牌。
5. 从部署结果打开站点，查看首页、T-0001、TAN 的公式和图片。首次上线后，才把实际可用网页链接写入相关索引。

后续更新仍在 Actions 手动运行。需要恢复旧站点时，在 `main` 恢复已确认的内容版本，提交并重新运行该工作流。

GitHub Pages 设置与工作流权限依据：[GitHub 官方文档](https://docs.github.com/en/pages/getting-started-with-github-pages/using-custom-workflows-with-github-pages)。
