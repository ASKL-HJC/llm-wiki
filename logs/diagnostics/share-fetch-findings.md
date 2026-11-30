# ChatGPT 分享页读取问题记录

记录日期：2026-11-29  
样本：用户提供的两个分享链接  
结论：本次通过常规桌面浏览器请求头成功获取两份页面和嵌入消息数据。尚需解决富文本到阅读用 Markdown 的保真问题。

## 已观察到的结果

| 请求方式 | S-0001 DoubleBee | S-0002 TAN |
|---|---|---|
| 网页读取工具 | 只有“来看看这段聊天”，没有正文 | 同左 |
| 默认 PowerShell HTTP 请求 | HTTP 200，约 2,833 个字符；仅预览元信息和指回自身的链接 | 同左 |
| 桌面浏览器请求头组合 | HTTP 200，约 110 万个字符；有真实标题和嵌入会话 JSON | HTTP 200，约 185 万个字符；有真实标题和嵌入会话 JSON |

成功请求使用常规 Chrome 桌面 User-Agent、`Accept: text/html,application/xhtml+xml` 及 `Accept-Language: zh-CN,zh;q=0.9,en;q=0.8`。本轮验证了这组请求头的有效性，未单独隔离哪一个字段决定返回版本，因此不将效果归因于唯一字段。

默认响应没有 HTTP 403，也没有发现 Cloudflare 挑战页特征；不能据此断言是反爬拦截、链接失效或登录权限不足。更准确的现象是：**不同请求条件得到不同内容版本，自动读取工具得到的是元信息预览页。**

本轮浏览器控制服务两次连接超时，未获得浏览器页面状态。这与分享链接本身的可用性分别记录；后续 HTTP 获取已成功。

## 如何提取与保留

完整页面位于 `raw/ai-reviews/S-0001/` 和 `S-0002/`。页面内 `__WEB_MOBILE_DATA__` JSON 的 `conversation.messages` 包含消息，提取时只解析 JSON，不执行网页脚本或富文本代码。

- `share-page.html`：本次服务端返回的完整页面快照。
- `conversation.json`：页面内的会话数据，含引用、富文本结构、图表数据和链接信息。
- `assistant-*.md`：消息 `content` 字段逐字保存；TAN 的主要精读是 `assistant-02.md`。
- `assistant-02.fallback.md`：TAN 页面另行提供的回退 Markdown，与消息 `content` 不同，因此独立保留。
- `source.json`：来源地址、抓取日期、消息 ID、核验状态与发布开关。

两份主要消息的 `source.markdown` 为空，富文本信息另存于 `source.dil`。DoubleBee 的消息文本与其回退 Markdown 相同；TAN 的两种文本不同。纯文本中可见空的论文/DOI 链接位置、被拉平的指标卡和交互组件标记，因此本轮只验收“归档及精确提取”，不验收“原页面阅读效果无损”。

后续优先检查富文本结构中已有的链接、图表和公式，另生成兼容阅读副本；保留当前归档不改写。若仍有缺口，可由用户提供该回复的原始导出或视觉对照。生成模型版本和原始生成日期未明确暴露，均保持未知；科研事实等待定向查原文。

## 官方资料与 issue 能支持的结论

- [openai/codex issue 17462](https://github.com/openai/codex/issues/17462)：记录了 Codex 读取 ChatGPT 分享会话的需求；页面显示作为功能请求关闭为 not planned。评论也报告自动请求读取困难。该 issue 没有提供已发布的通用修复，不能当作本样本唯一病因的证明。
- [OpenAI 分享说明](https://help.openai.com/en/articles/7925741-sharing-conversations-and-scheduled-tasks-in-chatgpt)：个人账户与受管理工作区的可访问范围不同，删除原对话也会影响分享链接。本次已经获取正文，不能把当前现象归为链接被删除。
- [OpenAI 数据导出说明](https://help.openai.com/en/articles/7260999-exporting-your-chatgpt-history-and-data)：提供账户数据导出路线，可作为后续备选；本次没有触发全账户导出。

本次成功方法适用于这两个样本及当前页面版本；后续页面结构变化时应保留失败证据，再决定调整提取路线。
