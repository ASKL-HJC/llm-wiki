import path from 'node:path'
import { root, readJSON } from './base.mjs'

const taxonomy = readJSON(path.join(root, 'config/taxonomy.yaml'))
const experiments = readJSON(path.join(root, 'catalog/g4-experiments.json'))
const pages = readJSON(path.join(root, 'config/feishu-map.json')).pages

export function fieldsFor(paper) {
  return {
    paper_id: paper.paper_id,
    '标题': paper.title,
    '年份': paper.year,
    '期刊/会议': paper.venue,
    '方法': paper.tags.map(tag => taxonomy.tags[tag]),
    '实验类型': experiments.papers[paper.paper_id]?.types || [],
    '开源状态': paper.open_source === null ? null : [paper.open_source ? '已开源' : '未开源'],
    '阅读状态': [paper.reading_status],
    '书目核验': [paper.bibliography_status],
    '全文核验': [paper.fulltext_status],
    '图表核验': [paper.figure_status],
    '解读质量': [paper.review_quality],
    '本地相对路径': paper.wiki_path,
    '飞书页面 URL': pages[paper.paper_id]?.last_successful_sync_at ? pages[paper.paper_id].wiki_url : null,
    'Quartz URL': null,
  }
}
