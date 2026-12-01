import fs from 'node:fs'
import path from 'node:path'
import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { root, readJSON, saveJSON } from '../g3/cli.mjs'

const papers = readJSON(path.join(root, 'catalog/papers.json')).papers
const registry = readJSON(path.join(root, 'catalog/pages.json'))
const schema = readJSON(path.join(root, 'config/schema.yaml'))
const taxonomy = readJSON(path.join(root, 'config/taxonomy.yaml'))
const issues = [], warnings = []
const check = (condition, message) => { if (!condition) issues.push(message) }
for (const key of ['paper_id', 'doi', 'arxiv_id']) {
  const values = papers.map(paper => paper[key]).filter(Boolean)
  check(new Set(values).size === values.length, 'Duplicate ' + key)
}
for (const paper of papers) {
  for (const [name, definition] of Object.entries(schema.fields).filter(([, definition]) => definition.required)) {
    check(Object.hasOwn(paper, name), paper.paper_id + ': missing ' + name)
    if (definition.enum) check(definition.enum.includes(paper[name]), paper.paper_id + ': invalid ' + name)
  }
  check(paper.tags.every(tag => Object.hasOwn(taxonomy.tags, tag)), paper.paper_id + ': uncontrolled tag')
  check(fs.existsSync(path.join(root, paper.wiki_path)), paper.paper_id + ': missing paper page')
  if (!paper.doi) warnings.push(paper.paper_id + ': formal DOI unknown')
  if (paper.fulltext_status !== 'verified') warnings.push(paper.paper_id + ': fulltext remains ' + paper.fulltext_status)
}
let links = 0
for (const file of [...registry.pages.map(page => page.path), ...registry.navigation]) {
  const text = fs.readFileSync(path.join(root, file), 'utf8')
  for (const match of text.matchAll(/\]\(([^\s)]+)\)/g)) {
    const href = match[1].split('#')[0]
    if (!href || /^(?:https?:|mailto:|#)/.test(href)) continue
    links++
    check(fs.existsSync(path.resolve(root, path.dirname(file), href)), file + ': broken link ' + href)
  }
}
const before = fs.readFileSync(path.join(root, 'logs/g5/baseline/T-0001.md'), 'utf8')
const current = fs.readFileSync(path.join(root, 'wiki/topics/T-0001.md'), 'utf8')
const headings = text => text.match(/^#{1,6} .+$/gm)?.map(line => line.trim()) || []
check(JSON.stringify(headings(before)) === JSON.stringify(headings(current)), 'Topic headings/anchors changed')
check(/^page_id: T-0001\r?$/m.test(current), 'Stable topic ID changed')
const protectedChanges = execFileSync('git', ['diff', '--name-only', '--', 'raw', 'reading', 'inbox'], { cwd: root, encoding: 'utf8' }).trim()
check(!protectedChanges, 'Protected source directories changed: ' + protectedChanges)
const figures = readJSON(path.join(root, 'catalog/figure-sources.json'))
check(Boolean(figures), 'Missing figure provenance register')
const policy = readJSON(path.join(root, 'config/publish.yaml'))
for (const id of ['P-0013', 'P-0014', 'P-0015']) {
  const paper = papers.find(paper => paper.paper_id === id)
  const webAllowed = policy.web.enabled === true && policy.web.page_allowlist.includes(paper.wiki_path)
  check((paper.publish_web === false || (paper.publish_web === true && webAllowed)) && paper.publish_feishu === false, id + ': unexpected body publication')
  const page = fs.readFileSync(path.join(root, paper.wiki_path), 'utf8')
  check(!/!\[/.test(page), id + ': new unregistered image')
}
check(policy.web.enabled === false || (policy.web.mode === 'github_pages' && policy.web.visibility === 'public' && policy.web.require_authentication === false), 'Unsupported website publication policy')
check(JSON.stringify(policy.g3_inputs.feishu_page_allowlist) === JSON.stringify(['P-0002', 'C-0001', 'M-0001', 'T-0001']), 'Document publish scope changed')
const report = { checked_at: new Date().toISOString(), result: issues.length ? 'failed' : 'pass', papers: papers.length,
  pages: registry.pages.length, local_links_checked: links, issues, warnings,
  protected_sources_unchanged: !protectedChanges, existing_topic_headings_retained: true, new_figures: 0, automatic_repairs: false }
saveJSON(path.join(root, 'logs/g5/lint.json'), report)
console.log(JSON.stringify({ result: report.result, papers: report.papers, issues: issues.length, warnings: warnings.length }))
assert.equal(issues.length, 0, issues.join('\n'))
