import fs from 'node:fs'
import path from 'node:path'
import assert from 'node:assert/strict'
import { fileURLToPath } from 'node:url'

const root = fileURLToPath(new URL('../../', import.meta.url))
const read = file => fs.readFileSync(path.join(root, file), 'utf8')
const matrix = JSON.parse(read('catalog/topics/T-0001-evidence.json'))
const issues = JSON.parse(read('catalog/topics/T-0001-discrepancies.json'))
const cell = text => String(text).replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('|', '\\|').replaceAll('\n', ' ')
const origin = { author_interpretation: '作者陈述', agent_inference: 'AI 综合', researcher_opinion: '研究者判断' }
const checked = {
  source_passage_checked: '原文段落已核对',
  table_and_context_checked: '原表与上下文已核对',
  checked_with_open_source_issue: '已核对，保留来源冲突',
  inference_with_checked_sources: '依据已核对，综合待审定',
}
const version = source => source.version_kind === 'preprint'
  ? `arXiv ${source.arxiv_id}${source.source_version}`
  : '本地正式版'

let block = '## 核查口径\n\n'
block += `${matrix.sources.length} 篇、${matrix.claims.length} 个观点条目。作者陈述表示选定原文确有该描述；AI 综合表示执行者的跨论文解释。所有研究判断均待研究者审定，当前没有登记研究者个人结论。\n\n`
block += 'PDF 页码从文件第一页起计，表格/段落核对不代表实验复现或整篇论文核验。表中“条件”来自原文，“注”为执行者的解释边界。\n\n'
block += '| 论文 | 本轮所用全文 | 原文总页数 | 定向核查页 |\n|---|---|---|---|\n'
for (const source of matrix.sources) {
  block += `| [${source.paper_id}](../papers/${source.paper_id}.md) | ${version(source)} | ${source.pdf_pages} | ${source.targeted_pdf_pages.join('、')} |\n`
}

for (const section of matrix.sections) {
  block += `\n## ${section.title}\n\n| 观点 | 命题与适用条件 | 原文定位 | 来源与核查 |\n|---|---|---|---|\n`
  for (const claim of matrix.claims.filter(claim => claim.section_id === section.section_id)) {
    assert(origin[claim.claim_origin] && checked[claim.verification], 'Unknown evidence state: ' + claim.claim_id)
    const evidence = claim.evidence.map(item => {
      const locator = item.source_locator
      assert(['supports', 'partial_support'].includes(item.relationship), 'Unknown support relation: ' + claim.claim_id)
      return `[${item.paper_id}](../papers/${item.paper_id}.md)，PDF p.${locator.pdf_pages.join('、')}，${cell(locator.section)}；定位短语：“${cell(item.evidence_anchor)}”（${item.relationship === 'partial_support' ? '部分支持综合' : '支持'}）`
    }).join('<br>')
    block += `| <span id="${claim.claim_id.toLowerCase()}"></span>${claim.claim_id} | ${cell(claim.statement)}<br>条件：${cell(claim.conditions)}${claim.caution ? '<br>注：' + cell(claim.caution) : ''} | ${evidence} | ${origin[claim.claim_origin]}<br>${checked[claim.verification]}<br>待研究者审定 |\n`
  }
}

block += '\n## 来源差异与写作约束\n\n'
for (const issue of issues.issues) {
  block += `- **${issue.issue_id} / ${issue.paper_id}**：${issue.source_locator}。`
  if (issue.kind === 'ai_review_vs_primary_source') {
    block += `原论文为“${issue.primary_source_value}”；既有解读为“${issue.existing_review_value}”。纠错 diff 已另存，尚未应用。\n`
  } else {
    block += `表题“${issue.table_caption_value}”与正文“${issue.body_value}”不一致；半径保持未知，待澄清。\n`
  }
}
block += '\n后续专题只使用带条件的命题；不把选定段落核对扩大成全部事实通过。完整专题与关键判断审定仍在 G2-06/07 进行。\n'

const file = path.join(root, 'wiki/comparisons/M-0001.md')
const markdown = fs.readFileSync(file, 'utf8')
const marker = /<!-- evidence-matrix:start -->[\s\S]*?<!-- evidence-matrix:end -->/
assert(marker.test(markdown), 'Missing evidence matrix markers')
fs.writeFileSync(file, markdown.replace(marker, () => '<!-- evidence-matrix:start -->\n' + block + '<!-- evidence-matrix:end -->'))
console.log(JSON.stringify({ claims: matrix.claims.length, sources: matrix.sources.length, output: file }))
