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
  inference_with_checked_sources: '依据已核对',
}
const review = {
  pending_researcher: '待研究者逐条审定',
  adopted_with_researcher_authorization: '已授权在本专题采用',
  recording_policy_confirmed: '记录口径已确认',
}
const version = source => source.version_kind === 'preprint'
  ? `arXiv ${source.arxiv_id}${source.source_version}`
  : '本地正式版'

let block = '## 核查口径\n\n'
block += `${matrix.sources.length} 篇、${matrix.claims.length} 个观点条目。作者陈述表示选定原文确有该描述；AI 综合表示执行者的跨论文解释。当前 ${matrix.claims.filter(claim => claim.review_status === 'adopted_with_researcher_authorization').length} 项综合判断已授权在本专题采用；${matrix.claims.filter(claim => claim.review_status === 'pending_researcher').length} 项原文陈述保留逐条审定状态。当前没有登记研究者个人结论。\n\n`
const confirmedPolicies = matrix.claims.filter(claim => claim.recording_policy?.status === 'confirmed')
if (confirmedPolicies.length) block += `研究者已确定 ${confirmedPolicies.map(claim => claim.claim_id).join('、')} 的记录口径，按平台分别保存任务、统计手段和原文指标。\n\n`

block += 'PDF 页码从文件第一页起计，表格/段落核对不代表实验复现或整篇论文核验。表中“条件”来自原文，“注”为执行者的解释边界。\n\n'
block += '| 论文 | 本轮所用全文 | 原文总页数 | 定向核查页 |\n|---|---|---|---|\n'
for (const source of matrix.sources) {
  block += `| [${source.paper_id}](../papers/${source.paper_id}.md) | ${version(source)} | ${source.pdf_pages} | ${source.targeted_pdf_pages.join('、')} |\n`
}

for (const section of matrix.sections) {
  if (section.legacy_anchor) block += `\n<span id="${cell(section.legacy_anchor)}"></span>\n`
  block += `\n## ${section.title}\n\n| 观点 | 命题与适用条件 | 原文定位 | 来源与核查 |\n|---|---|---|---|\n`
  for (const claim of matrix.claims.filter(claim => claim.section_id === section.section_id)) {
    assert(origin[claim.claim_origin] && checked[claim.verification], 'Unknown evidence state: ' + claim.claim_id)
    assert(review[claim.review_status], 'Unknown review state: ' + claim.claim_id)
    const evidence = claim.evidence.map(item => {
      const locator = item.source_locator
      assert(['supports', 'partial_support'].includes(item.relationship), 'Unknown support relation: ' + claim.claim_id)
      return `[${item.paper_id}](../papers/${item.paper_id}.md)，PDF p.${locator.pdf_pages.join('、')}，${cell(locator.section)}；定位短语：“${cell(item.evidence_anchor)}”（${item.relationship === 'partial_support' ? '部分支持综合' : '支持'}）`
    }).join('<br>')
    const policyNote = claim.recording_policy?.status === 'confirmed' && claim.review_status !== 'recording_policy_confirmed' ? '<br>记录口径已确认' : ''
    block += `| <span id="${claim.claim_id.toLowerCase()}"></span>${claim.claim_id} | ${cell(claim.statement)}<br>条件：${cell(claim.conditions)}${claim.caution ? '<br>注：' + cell(claim.caution) : ''} | ${evidence} | ${origin[claim.claim_origin]}<br>${checked[claim.verification]}${policyNote}<br>${review[claim.review_status]} |\n`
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
block += '\n本专题按上表的来源、条件和采用状态使用各项命题。定向段落核对与实验复现、整篇论文核验分别记录；G2-08 阅读体验已由研究者人工验证通过。\n'

const file = path.join(root, 'wiki/comparisons/M-0001.md')
const markdown = fs.readFileSync(file, 'utf8')
const marker = /<!-- evidence-matrix:start -->[\s\S]*?<!-- evidence-matrix:end -->/
assert(marker.test(markdown), 'Missing evidence matrix markers')
fs.writeFileSync(file, markdown.replace(marker, () => '<!-- evidence-matrix:start -->\n' + block + '<!-- evidence-matrix:end -->'))
console.log(JSON.stringify({ claims: matrix.claims.length, sources: matrix.sources.length, output: file }))
