import fs from 'node:fs'
import path from 'node:path'
import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { root, readJSON, saveJSON } from '../g3/cli.mjs'
import { renderPage } from '../g3/content.mjs'

const proposalDir = path.join(root, 'proposals/G5-2026-12-01')
const baselineDir = path.join(root, 'logs/g5/baseline')
fs.mkdirSync(proposalDir, { recursive: true })
fs.mkdirSync(baselineDir, { recursive: true })
const topicFile = 'wiki/topics/T-0001.md'
const before = fs.readFileSync(path.join(root, topicFile), 'utf8')
const baselineFile = path.join(baselineDir, 'T-0001.md')
if (!fs.existsSync(baselineFile)) fs.writeFileSync(baselineFile, before)
assert.equal(fs.readFileSync(baselineFile, 'utf8'), before, 'Topic has moved since proposal preparation')
const papersFile = path.join(root, 'catalog/papers.json')
const pagesFile = path.join(root, 'catalog/pages.json')
const papers = readJSON(papersFile)
const registry = readJSON(pagesFile)
const mapping = readJSON(path.join(root, 'config/feishu-map.json'))
const oldRender = renderPage(registry.pages.find(page => page.page_id === 'T-0001'), registry, mapping, {})
fs.mkdirSync(path.join(root, 'logs/g5/feishu'), { recursive: true })
fs.writeFileSync(path.join(root, 'logs/g5/feishu/before.xml'), oldRender.xml)

const candidates = [
  {
    paper_id: 'P-0013', short: '自主探索',
    title: 'Autonomous Exploration With Terrestrial-Aerial Bimodal Vehicles',
    authors: ['Yuman Gao', 'Ruibin Zhang', 'Tiancheng Lai', 'Yanjun Cao', 'Chao Xu', 'Fei Gao'],
    year: 2025, online_year: null, venue: 'IEEE Robotics and Automation Letters',
    doi: '10.1109/lra.2025.3597510', arxiv_id: '2507.21338', version: 'v1',
    filename: 'Autonomous Exploration with Terrestrial-Aerial Bimodal Vehicles.pdf',
    tags: ['motion_planning'], pages: [1, 2, 4, 7], selected: [1, 4],
    statement: '作者提出 BM-MCTS，在能量和时间约束下联合选择地空模式与探索视点顺序，并与改进的双模态运动规划器组成分层探索系统。',
    locator: 'PDF p.1 摘要/贡献；p.4 §V Bimodal Monte Carlo Tree Search',
    source_quote: 'to select the optimal viewpoint sequence with two potential modalities',
    section: '5 演进脉络：接口沿用与问题分化', affected: ['CL-T0001-034', 'CL-T0001-042'],
    paragraph: '自主探索还把模式选择放到视点序列规划中。Gao 等提出 BM-MCTS，在能量和时间约束下联合选择地空模式与探索视点顺序，并与改进的双模态运动规划器组成分层系统。这里补充的是探索任务层的决策机制，执行器层动力协调仍按原有研究职责比较。[P-0013](../papers/P-0013.md)（本轮核对 arXiv:2507.21338v1，PDF p.1、p.4 §V）。',
    reason: '既有 TAN 解读已在后续工作段落提到该论文；新增原文定位把探索任务层纳入专题，保留原有模式机制与控制分配区分。',
    notes: '正式书目由 Crossref 题名、六位作者及 DOI 核对；本轮实际阅读仍为本地 arXiv v1。正式版与该稿的内容差异未核对。',
  },
  {
    paper_id: 'P-0014', short: 'OMEGA',
    title: 'OMEGA: Efficient Occlusion-Aware Navigation for Air-Ground Robots in Dynamic Environments via State Space Model',
    authors: ['Junming Wang', 'Xiuxian Guan', 'Zekai Sun', 'Tianxiang Shen', 'Dong Huang', 'Fangming Liu', 'Heming Cui'],
    year: 2025, online_year: 2024, venue: 'IEEE Robotics and Automation Letters',
    doi: '10.1109/lra.2024.3518076', arxiv_id: null, version: null,
    filename: 'OMEGA_Efficient_Occlusion-Aware_Navigation_for_Air-Ground_Robots_in_Dynamic_Environments_via_State_Space_Model.pdf',
    tags: ['motion_planning', 'learning'], pages: [1, 2, 5, 8], selected: [1, 2, 5, 8],
    statement: 'OMEGA 以 OccMamba 的分支式语义/占据预测和 BEV 特征融合更新局部地图，再用 ESDF-free AGR-Planner 生成空地轨迹；论文将动态环境作为验证场景。',
    locator: 'PDF p.1 摘要；p.2 系统说明；p.5 §IV-B；p.8 结论及参考文献[4]',
    source_quote: 'we tested OMEGA ... in simulated and real dynamic environments',
    section: '4 规划—控制接口：把可行运动变成可跟踪参考', affected: ['CL-T0001-034', 'CL-T0001-043'],
    paragraph: '动态遮挡环境中的地图与规划接口，可补充 OMEGA 的分层处理。其 OccMamba 将语义与占据预测分支建模，在 BEV 空间融合特征后更新局部地图；AGR-Planner 结合地面曲率约束与 ESDF-free 轨迹优化生成空地参考。作者在仿真与实机动态场景中验证该系统，评价对象仍是导航链路。[P-0014](../papers/P-0014.md)（本地正式版 PDF p.1–2、p.5、p.8）。',
    reason: '在 AGRNav 的遮挡环境讨论后补充动态环境、地图更新和 ESDF-free 规划，保留导航链路与执行器分配的比较层级。',
    notes: '卷期年 2025，首页记载在线发表日期为 2024-12-16。源码页面有作者声明，但本轮未核实仓库可用性，open_source 仍未知。',
  },
  {
    paper_id: 'P-0015', short: '耦合建模与融合控制',
    title: 'Coupled Modeling and Fusion Control for a Multi-modal Deformable Land-air Robot',
    authors: ['Xinyu Zhang', 'Yuanhao Huang', 'Kangyao Huang', 'Ziqi Zhao', 'Jingwei Li', 'Huaping Liu', 'Jun Li'],
    year: 2022, online_year: null, venue: null, doi: null, arxiv_id: '2211.04185', version: 'v3',
    filename: 'Coupled Modeling and Fusion Control for a Multi-modal Deformable Land-air Robot.pdf',
    tags: ['platform_design', 'mode_transition', 'model_based'], pages: [1, 2, 8, 9], selected: [1, 2, 8, 9],
    statement: '论文建立旋翼、底盘、悬架及变形结构的耦合模型，并结合 LQR 与 JLT 研究坡地起降；地面行驶实机与坡地切换硬件在环验证分别报告。',
    locator: 'PDF p.1 摘要；p.2 贡献；p.8 §IV-A/B；p.9 Fig.11及坡地验证说明',
    source_quote: 'A high-fidelity model constructed in ADAMS communicated with the PX4 through Simulink',
    section: '7 局限与开放问题', affected: ['CL-T0001-044', 'CL-T0001-045'],
    paragraph: '近地过渡还需要记录耦合模型覆盖的结构和验证层级。Coupled Modeling and Fusion Control 工作把旋翼、底盘、悬架与变形结构纳入模型，结合 LQR 和 JLT 处理坡地起降。其地面行驶报告实机测试，坡地切换则使用 ADAMS/Simulink 与 PX4 构成的硬件在环平台；两类证据应分开记录。[P-0015](../papers/P-0015.md)（本地 arXiv:2211.04185v3，PDF p.1–2、p.8–9）。',
    reason: '补充近地过渡的结构耦合与验证层级，不据硬件在环结果扩大实机自主过渡结论。',
    notes: '本地稿首页标记 arXiv:2211.04185v3，2022-12-02。页眉的 JOURNAL OF LATEX CLASS FILES / AUGUST 2021 是模板文字，不能作为期刊和发表年；正式出版信息保持未知。',
  },
]

for (const candidate of candidates) {
  const sourcePath = 'E:/检索论文汇总/' + candidate.filename
  assert(fs.existsSync(sourcePath))
  if (!papers.papers.some(paper => paper.paper_id === candidate.paper_id)) {
    assert(!papers.papers.some(paper => (candidate.doi && paper.doi === candidate.doi) || (candidate.arxiv_id && paper.arxiv_id === candidate.arxiv_id)))
    papers.papers.push({
      paper_id: candidate.paper_id, title: candidate.title, authors: candidate.authors, year: candidate.year,
      online_year: candidate.online_year, venue: candidate.venue, doi: candidate.doi, arxiv_id: candidate.arxiv_id,
      sources: [{ kind: 'local_pdf', path: sourcePath, version: candidate.version,
        version_kind: candidate.version ? 'preprint' : 'published', authority: candidate.version ? 'author_original' : 'publisher_original',
        evidence: `logs/g5/extract/${candidate.paper_id}-p1.txt` }],
      review_source_ids: [], review_path: null, tags: candidate.tags,
      tag_basis: 'G5 选定原文段落；定位见 evidence_check', reading_status: 'targeted_read', review_quality: 'not_assessed',
      bibliography_status: 'metadata_checked', fulltext_status: 'partial', figure_status: 'not_checked', open_source: null,
      review_locked: true, publish_web: false, publish_feishu: false, notes: candidate.notes,
      wiki_path: `wiki/papers/${candidate.paper_id}.md`,
      evidence_check: { stage: 'G5', depth: 'topic_targeted', catalog: 'catalog/g5-relations.json',
        targeted_pdf_pages: candidate.selected, scope: candidate.locator, review_status: 'pending_researcher' },
    })
    registry.pages.push({ page_id: candidate.paper_id, page_type: 'paper', path: `wiki/papers/${candidate.paper_id}.md`,
      title: `${candidate.paper_id} · ${candidate.short}`, content_status: 'targeted_read', related_topics: ['T-0001'] })
  }
  const sourceURL = candidate.doi ? `https://doi.org/${candidate.doi}` : `https://arxiv.org/abs/${candidate.arxiv_id}${candidate.version}`
  const card = `---\npage_id: ${candidate.paper_id}\npage_type: paper\ntitle: "${candidate.paper_id} · ${candidate.short}"\nreview_locked: true\npublish_web: false\npublish_feishu: false\n---\n\n# ${candidate.paper_id} · ${candidate.short}\n\n[论文目录](index.md) · [专题入口](../topics/T-0001.md)\n\n## 文献与版本\n\n**${candidate.title}**\n\n${candidate.authors.join('；')}。${candidate.venue || '正式出版信息待核实'}，${candidate.year}。\n\n- [DOI/arXiv 来源](${sourceURL})\n- 实际阅读：${candidate.version ? '本地 arXiv ' + candidate.version : '本地正式版'}。\n- 原文件：\`${sourcePath}\`。\n\n${candidate.notes}\n\n## 定向证据\n\n**作者陈述：** ${candidate.statement}\n\n定位：${candidate.locator}。检索锚点：\`${candidate.source_quote}\`。\n\n## 阅读与核验\n\n阅读为 targeted_read，书目为 metadata_checked，全文为 partial，图表 not_checked，开源未知；未导入图件或全文。\n\n## 专题关联\n\n关联 §${candidate.section}。${candidate.reason} 章节提案等待研究者审定，既有 45 项观点保持原状态。\n`
  fs.writeFileSync(path.join(root, `wiki/papers/${candidate.paper_id}.md`), card)
  const eol = before.includes('\r\n') ? '\r\n' : '\n'
  let after = before.replaceAll('\r\n', '\n')
  const anchor = candidate.paper_id === 'P-0013' ? '\n## 6 横向比较' : candidate.paper_id === 'P-0014' ? '\n## 5 演进脉络' : '\n### 7.2 '
  after = after.replace(anchor, '\n' + candidate.paragraph + '\n' + anchor)
  after = after.replace('本文综合 12 篇选定论文', `本文以原 12 篇选定论文为基线，并增补 ${candidate.paper_id}`)
  after = after.replace('## 1 研究问题与材料范围', `资料覆盖更新：2026-12-01。本次新增 ${candidate.paper_id} 的定向证据；原 12 项横向比较与 45 项观点保留。\n\n## 1 研究问题与材料范围`)
  after += `\n13. [${candidate.paper_id}](../papers/${candidate.paper_id}.md). ${candidate.authors[0]} 等. *${candidate.title}*. ${candidate.year}；本轮 ${candidate.version ? 'arXiv ' + candidate.version : '本地正式版'}。\n`
  after = after.replaceAll('\n', eol)
  const afterFile = path.join(proposalDir, candidate.paper_id + '-after.md')
  fs.writeFileSync(afterFile, after)
  let diff
  try { diff = execFileSync('git', ['diff', '--no-index', '--', baselineFile, afterFile], { encoding: 'utf8', maxBuffer: 1024 * 1024 }) }
  catch (error) { if (error.status !== 1) throw error; diff = error.stdout }
  const lines = diff.split('\n').filter(line => !line.startsWith('diff --git ') && !line.startsWith('index '))
    .map(line => line.startsWith('--- ') ? '--- a/' + topicFile : line.startsWith('+++ ') ? '+++ b/' + topicFile : line)
  fs.writeFileSync(path.join(proposalDir, candidate.paper_id + '.diff'), lines.join('\n'))
}
papers.paper_count = papers.papers.length
saveJSON(papersFile, papers)
saveJSON(pagesFile, registry)
saveJSON(path.join(root, 'catalog/g5-relations.json'), { prepared_at: new Date().toISOString(), topic_id: 'T-0001',
  reused_context: { source: 'inbox/g1-inputs/P-0002.md', lines: [766, 786], purpose: '仅复用后续探索工作的索引及必要段落' },
  entries: candidates.map(candidate => ({ ...candidate, status: 'proposal_pending', changes_existing_claims: false,
    diff: `proposals/G5-2026-12-01/${candidate.paper_id}.diff` })),
})
let index = fs.readFileSync(path.join(root, 'wiki/papers/index.md'), 'utf8')
index = index.replace('12 个不同工作', '15 个不同工作')
for (const candidate of candidates) if (!index.includes(`./${candidate.paper_id}.md`)) index += `\n- [${candidate.paper_id} · ${candidate.short}](./${candidate.paper_id}.md)：${candidate.title}（G5 定向核验卡）。\n`
fs.writeFileSync(path.join(root, 'wiki/papers/index.md'), index)
let home = fs.readFileSync(path.join(root, 'wiki/index.md'), 'utf8')
home = home.replace('查阅本轮 12 项工作。资料覆盖截至 2026-11-30 的已选样本。', '查阅 15 项已选工作。G2 的 12 篇主体覆盖截至 2026-11-30；G5 于 2026-12-01 增补 3 篇索引，专题正文提案另经审定。')
home = home.replace('12 个稳定工作页；2 篇链接已有解读，10 篇完成专题定向核验并提供观点入口。', '15 个稳定工作页；2 篇链接已有解读，其余为专题定向核验卡。')
fs.writeFileSync(path.join(root, 'wiki/index.md'), home)
let quality = fs.readFileSync(path.join(root, 'wiki/quality.md'), 'utf8')
for (const candidate of candidates) if (!quality.includes(`papers/${candidate.paper_id}.md`)) quality += `\n| [${candidate.paper_id} · ${candidate.short}](papers/${candidate.paper_id}.md) | 专题定向阅读 | 未评价 | 首页/元数据有依据 | 部分核对 | 待核验 |\n`
fs.writeFileSync(path.join(root, 'wiki/quality.md'), quality)
console.log(JSON.stringify({ papers: papers.paper_count, new_ids: candidates.map(candidate => candidate.paper_id), topic_modified: false, proposals: 3 }))
