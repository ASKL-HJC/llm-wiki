# 两份精读的兼容转换与核验

输入是 `raw/ai-reviews/S-0001`、`S-0002` 中的现有归档。构建只解析页面结构，不执行归档中的 JavaScript 或点击处理函数；输出写入 `reading/`，验证记录写入 `logs/format-audit/`。

在项目根目录运行：

```powershell
npm ci --prefix tools/format-audit --ignore-scripts
node tools/format-audit/build.cjs
node tools/format-audit/verify.cjs 'C:/Program Files/WindowsApps/OpenAI.CodexPrimaryRuntime.v26-1123-915-0_26.1123.915.0_x64__3k8sg7r9htsxt/dependencies/node/node_modules/playwright'
```

依赖版本固定在 `package-lock.json`。验证使用本机 Edge 和 Codex 捆绑的 Playwright；更换运行环境时，验证命令的参数改为实际 Playwright 模块路径。

检查包括原始归档一致性、文字覆盖、公式及显示方式、图表数值、写作组件、引用、流程箭头和页面渲染。遇到未支持的来源组件会停止并报错。外部配图仅保留归档中的来源链接；原始来源文件保持不变。
