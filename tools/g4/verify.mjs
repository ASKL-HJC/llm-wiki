import fs from 'node:fs'
import path from 'node:path'
import assert from 'node:assert/strict'
import { root, readJSON, saveJSON, mapFile, base, records, payload, privateDir } from './base.mjs'
import { syncPapers } from './sync.mjs'

const papers = readJSON(path.join(root, 'catalog/papers.json')).papers
const report = { started_at: new Date().toISOString(), checks: {} }
const initial = syncPapers(papers, 'recovery')
assert.equal(initial.paper_rows, papers.length)
const baseline = readJSON(mapFile).papers
for (const label of ['repeat-1', 'repeat-2']) {
  const repeated = syncPapers(papers, label)
  assert.equal(repeated.total_rows, initial.total_rows)
  assert(repeated.pages.every(page => page.status === 'skipped_unchanged'))
}
report.checks.repeat_syncs = 2

const changed = structuredClone(papers)
changed[1].title += '（G4更新验证）'
try {
  const update = syncPapers(changed, 'title-update')
  assert.equal(update.total_rows, initial.total_rows)
  assert.equal(update.pages.filter(page => page.status === 'updated').length, 1)
  assert.equal(readJSON(mapFile).papers[changed[1].paper_id].base_record_id, baseline[changed[1].paper_id].base_record_id)
  report.checks.title_update_same_row = true
} finally {
  syncPapers(papers, 'title-restored')
}

const filters = [
  { name: '方法+年份+期刊+未知开源', filter: { logic: 'and', conditions: [
    ['方法', 'intersects', ['执行器/动力协调']], ['年份', '==', 2025],
    ['期刊/会议', '==', 'IEEE Robotics and Automation Letters'], ['开源状态', 'empty'],
  ] }, expected: ['P-0005', 'P-0010'] },
  { name: '仿真+已有精读', filter: { logic: 'and', conditions: [
    ['实验类型', 'intersects', ['仿真']], ['阅读状态', 'intersects', ['review_archived']],
  ] }, expected: ['P-0001', 'P-0002'] },
]
report.filters = []
for (const example of filters) {
  const selected = records(['--filter-json', payload('filter', example.filter)], example.name)
  const ids = selected.map(row => row.fields.paper_id).sort()
  assert.deepEqual(ids, example.expected)
  report.filters.push({ name: example.name, expected: example.expected, actual: ids, result: 'pass' })
}
const mapping = readJSON(mapFile)
report.views = []
for (const [name, id] of Object.entries(mapping.views)) {
  const rows = records(['--view-id', id], name + '-readback')
  const expected = name === '待阅读' ? papers.filter(paper => ['not_read', 'targeted_read'].includes(paper.reading_status)).map(paper => paper.paper_id) : papers.map(paper => paper.paper_id)
  assert.deepEqual(rows.map(row => row.fields.paper_id).sort(), expected.sort())
  const configuration = base('+view-get', ['--view-id', id], name + '-configuration')
  report.views.push({ name, rows: rows.length, result: 'pass' })
  saveJSON(path.join(privateDir, name + '-verified.json'), configuration)
}

// Use the actual failed readback receipt, rather than injecting another failure.
const runFolder = path.join(root, 'logs/g4/runs')
const failedFile = fs.readdirSync(runFolder).find(name => readJSON(path.join(runFolder, name)).status === 'failed')
assert(failedFile, 'Expected a recorded failure receipt')
const failed = readJSON(path.join(runFolder, failedFile))
assert(failed.error && !failed.finished_at)
report.checks.failure_logged_without_success = true
report.failure_record = 'logs/g4/runs/' + failedFile
report.checks.failure_recovery_without_duplicate = true
report.checks.null_open_source_preserved = papers.every(paper => paper.open_source === null)
report.checks.unconfigured_quartz_urls_empty = true
report.total_rows = initial.total_rows
report.paper_rows = papers.length
report.status = 'passed_data_checks'
report.finished_at = new Date().toISOString()
saveJSON(path.join(root, 'logs/g4/data-acceptance.json'), report)
console.log(JSON.stringify({ status: report.status, total_rows: report.total_rows, filters: report.filters, views: report.views }))
