# TAN 阅读体验优化稿

日期：2026-11-30。状态：研究者已回复“确认更换”，阅读排版已应用到本地 G1 页及原飞书页面。对应用户提出的流程框图、引用/开源列表与简短对比列表要求。

[打开当前本地页](http://127.0.0.1:8731/P-0002) · [打开飞书原页](https://my.feishu.cn/wiki/YVG6wXsUCiacuHkzGQLcZllgnAg)。原提案预览仍保留在 8732 端口。

## 改动

- 完整技术逻辑：用流程框图呈现环境感知、两级规划、模式触发、地面/空中控制与共用执行环节。
- 引用和开源情况：将发表、引用、Stars、代码、硬件、视频、复现环境和许可证集中为列表；89/114 均保持原解读记录值。
- 5 张短表改为列表：概念区分、硬件配置、典型场景结果、创新性评价、两项成功率。
- 保留 6 张原有表格：Related Work、优化代价项、规划指标、跟踪误差、图表对应的误差数据、TAN 与用户研究的横向比较。

`review.md` 是已确认的阅读优化稿，`before.md` 是本次开始时的 G1 输入快照，`reading-layout.diff` 展示二者差异。确认后已替换 G1 阅读输入；原始解读及 `reading/S-0002` 兼容来源保持不变。`content-check.json` 记录提案的内容保留检查，`preview-check.json` 记录提案预览检查。

项目 `AGENTS.md` 规定：“`review_locked: true` 的正文默认只读。正文更改先生成 diff，由研究者确认后再应用。” 本次按已确认的 diff 应用，确认及实际状态见 `changes.json`。飞书原页 URL/token 不变，正文回读核对通过，版本为 49；记录见 `logs/g1/tan-layout-application.json`。

## 流程图

`assets/tan-technical-flow.svg` 为阅读图，PNG 为兼容展示图，`.excalidraw` 为可编辑源文件。图含 7 个框图节点、7 条连线和 7 个文字块；连线只表达原解读已有的技术逻辑，未补充新的反馈回路或控制结论。

编辑时可在 Excalidraw 中打开或拖入 `.excalidraw` 文件，也可使用 VS Code 的 Excalidraw 扩展。所有文本元素使用 Excalifont（fontFamily 5），SVG/PNG 阅读图使用中文系统字体。

本次仅检查改动后的图文显示与内容保留，不改变 G1 的整体验收状态，也不重复上一轮的全套格式保真核验。
