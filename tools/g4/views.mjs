import path from 'node:path'
import { base, payload, root, readJSON, saveJSON, mapFile } from './base.mjs'

const definitions = [
  { name: '按方法', group: '方法' },
  { name: '按实验验证', group: '实验类型' },
  { name: '待阅读', filter: { logic: 'and', conditions: [['阅读状态', 'intersects', ['not_read', 'targeted_read']]] } },
  { name: '待核验', filter: { logic: 'and', conditions: [['全文核验', 'intersects', ['not_checked', 'partial']]] } },
]
const existing = base('+view-list').views
const missing = definitions.filter(view => !existing.some(item => item.name === view.name))
if (missing.length) base('+view-create', ['--json', payload('views', missing.map(view => ({ name: view.name, type: 'grid' })))])
const actual = base('+view-list', [], 'view-mapping').views
const mapping = readJSON(mapFile)
const visible = readJSON(path.join(root, 'config/g4-base-schema.json')).fields.map(field => field.name)
for (const definition of definitions) {
  const view = actual.find(view => view.name === definition.name)
  if (definition.group) base('+view-set-group', ['--view-id', view.id, '--json', payload('view-group', { group_config: [{ field: definition.group, desc: false }] })], definition.name + '-group')
  if (definition.filter) base('+view-set-filter', ['--view-id', view.id, '--json', payload('view-filter', definition.filter)], definition.name + '-filter')
  base('+view-set-visible-fields', ['--view-id', view.id, '--json', payload('view-fields', { visible_fields: visible })], definition.name + '-fields')
  mapping.views[definition.name] = view.id
}
saveJSON(mapFile, mapping)
saveJSON(path.join(root, 'config/g4-base-views.json'), definitions)
console.log(JSON.stringify({ views: definitions.map(view => view.name), created: missing.length }))
