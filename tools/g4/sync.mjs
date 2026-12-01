import path from 'node:path'
import assert from 'node:assert/strict'
import { fileURLToPath } from 'node:url'
import { base, records, payload, root, mapFile, readJSON, saveJSON, runId } from './base.mjs'
import { fieldsFor } from './model.mjs'

const normalize = value => {
  if (Array.isArray(value)) return value.length ? [...value].sort() : null
  // Base URL cells read back as Markdown links rather than bare URLs.
  return typeof value === 'string' ? (value.match(/^\[[^\]]+\]\((https?:\/\/[^)]+)\)$/)?.[1] || value) : value
}
export const equalCell = (a, b) => JSON.stringify(normalize(a)) === JSON.stringify(normalize(b))

export function syncPapers(papers, label = 'sync') {
  const report = { started_at: new Date().toISOString(), label, status: 'running', pages: [] }
  const log = path.join(root, 'logs/g4/runs', runId + '-' + label + '.json')
  try {
    const scope = readJSON(path.join(root, 'config/publish.yaml')).g4_inputs
    assert(scope?.allow_base_write === true, 'G4 Base publishing is disabled')
    assert(papers.every(paper => scope.paper_allowlist.includes(paper.paper_id)), 'Paper outside G4 metadata allowlist')
    const current = records([], label + '-before')
    const existing = new Map()
    for (const row of current.filter(row => row.fields.paper_id)) {
      assert(!existing.has(row.fields.paper_id), 'Duplicate paper_id: ' + row.fields.paper_id)
      existing.set(row.fields.paper_id, row)
    }
    const blank = current.filter(row => Object.values(row.fields).every(value => equalCell(value, null)))
    const updates = {}, creates = []
    for (const paper of papers) {
      const fields = fieldsFor(paper)
      const row = existing.get(paper.paper_id)
      if (row && Object.entries(fields).every(([name, value]) => equalCell(row.fields[name], value))) {
        report.pages.push({ paper_id: paper.paper_id, status: 'skipped_unchanged' })
      } else {
        const reused = row || blank.shift()
        if (reused) updates[reused.id] = fields
        else creates.push(fields)
        report.pages.push({ paper_id: paper.paper_id, status: row ? 'planned_update' : 'planned_create' })
      }
    }
    if (Object.keys(updates).length) base('+record-batch-update', ['--json', payload(label + '-updates', { update_records: updates })], label + '-updates')
    if (creates.length) base('+record-batch-create', ['--json', payload(label + '-creates', { create_records: creates })], label + '-creates')
    const after = (Object.keys(updates).length || creates.length) ? records([], label + '-after') : current
    const mapping = readJSON(mapFile)
    for (const paper of papers) {
      const matches = after.filter(row => row.fields.paper_id === paper.paper_id)
      assert.equal(matches.length, 1, 'Expected one record: ' + paper.paper_id)
      for (const [name, value] of Object.entries(fieldsFor(paper))) {
        assert(equalCell(matches[0].fields[name], value), 'Readback mismatch: ' + paper.paper_id + ' / ' + name)
      }
      mapping.papers[paper.paper_id] = { base_record_id: matches[0].id, last_verified_at: new Date().toISOString() }
    }
    saveJSON(mapFile, mapping)
    for (const page of report.pages) {
      if (page.status === 'planned_update') page.status = 'updated'
      if (page.status === 'planned_create') page.status = 'created'
    }
    Object.assign(report, { status: 'success', finished_at: new Date().toISOString(), total_rows: after.length,
      paper_rows: after.filter(row => /^P-\d+$/.test(row.fields.paper_id || '')).length,
      created: creates.length, updated_existing_rows: Object.keys(updates).length })
    saveJSON(log, report)
    console.log(JSON.stringify({ label, status: report.status, total_rows: report.total_rows,
      changed: report.pages.filter(page => page.status !== 'skipped_unchanged').length }))
    return report
  } catch (error) {
    report.status = 'failed'
    report.error = error.name === 'AssertionError' ? error.message : 'CLI request failed; raw response retained in logs/g4/feishu/'
    for (const page of report.pages) {
      if (page.status.startsWith('planned_')) page.status = 'unverified'
    }
    saveJSON(log, report)
    throw error
  }
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  syncPapers(readJSON(path.join(root, 'catalog/papers.json')).papers)
}
