import fs from 'node:fs'
import path from 'node:path'
import { base, payload, root, readJSON, saveJSON, mapFile } from './base.mjs'

const taxonomy = readJSON(path.join(root, 'config/taxonomy.yaml'))
const single = (name, options) => ({ name, type: 'select', multiple: false, options: options.map(name => ({ name })) })
const multiple = (name, options) => ({ ...single(name, options), multiple: true })
const fields = [
  { name: 'paper_id', type: 'text' }, { name: '标题', type: 'text' }, { name: '年份', type: 'number' },
  { name: '期刊/会议', type: 'text' }, multiple('方法', Object.values(taxonomy.tags)), multiple('实验类型', taxonomy.experiment_types),
  single('开源状态', ['已开源', '未开源']), single('阅读状态', taxonomy.reading_status),
  single('书目核验', taxonomy.bibliography_status), single('全文核验', taxonomy.fulltext_status),
  single('图表核验', taxonomy.figure_status), single('解读质量', taxonomy.review_quality),
  { name: '本地相对路径', type: 'text' }, { name: '飞书页面 URL', type: 'text', style: { type: 'url' } },
  { name: 'Quartz URL', type: 'text', style: { type: 'url' } },
]
let existing = base('+field-list').fields
const primary = existing.find(field => field.name === '文本')
if (!existing.some(field => field.name === 'paper_id') && primary) {
  base('+field-update', ['--field-id', primary.id, '--json', payload('primary-field', { name: 'paper_id', type: primary.type, style: primary.style }), '--yes'])
  existing = existing.map(field => field.id === primary.id ? { ...field, name: 'paper_id' } : field)
}
const missing = fields.filter(field => !existing.some(item => item.name === field.name))
if (missing.length) base('+field-create', ['--json', payload('fields', missing)])
const actual = base('+field-list', [], 'field-mapping').fields
const mapping = fs.existsSync(mapFile) ? readJSON(mapFile) : { papers: {}, views: {} }
mapping.fields = Object.fromEntries(actual.map(field => [field.name, field.id]))
saveJSON(mapFile, mapping)
saveJSON(path.join(root, 'config/g4-base-schema.json'), { fields,
  null_policy: '未知开源、年份、期刊和未配置 URL 为 null；未登记实验为 []',
  authoritative_source: 'catalog/papers.json', experiment_source: 'catalog/g4-experiments.json',
  page_links: '仅采用已成功发布的飞书映射；Quartz 未部署时为空',
})
console.log(JSON.stringify({ fields: actual.length, created: missing.length, primary_field: 'paper_id' }))
