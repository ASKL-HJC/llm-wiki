import fs from 'node:fs'
import path from 'node:path'
import os from 'node:os'
import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { root, lark, readJSON, saveJSON } from '../g3/cli.mjs'
import { hash, remoteHash } from '../g3/content.mjs'
import { publishPage } from '../g3/sync.mjs'

const application = readJSON(path.join(root, 'logs/g5/application.json'))
assert(application.researcher_accepted && application.commit, 'Accepted Git revision required')
const privateDir = path.join(root, 'logs/g5/feishu')
fs.mkdirSync(privateDir, { recursive: true })
const oldMarkdown = execFileSync('git', ['show', application.commit + ':logs/g5/baseline/T-0001.md'], { cwd: root, encoding: 'utf8' })
const newMarkdown = execFileSync('git', ['show', application.commit + ':wiki/topics/T-0001.md'], { cwd: root, encoding: 'utf8' })
const normalize = text => text.replaceAll('\r\n', '\n')
assert.equal(normalize(oldMarkdown), normalize(fs.readFileSync(path.join(root, 'logs/g5/baseline/T-0001.md'), 'utf8')))
assert.notEqual(normalize(oldMarkdown), normalize(newMarkdown))
const sandbox = fs.mkdtempSync(path.join(os.tmpdir(), 'llm-wiki-g5-rollback-'))
const restoredFile = path.join(sandbox, 'T-0001.md')
fs.writeFileSync(restoredFile, newMarkdown)
fs.writeFileSync(restoredFile, oldMarkdown)
assert.equal(fs.readFileSync(restoredFile, 'utf8'), oldMarkdown)
assert(/^page_id: T-0001$/m.test(oldMarkdown) && /^page_id: T-0001$/m.test(newMarkdown))

const before = fs.readFileSync(path.join(privateDir, 'before.xml'), 'utf8')
const accepted = fs.readFileSync(path.join(root, 'logs/g3/feishu/T-0001-payload.xml'), 'utf8')
assert.notEqual(before, accepted)
const target = readJSON(path.join(root, 'config/feishu-targets.json')).wiki
const parent = target.maintenance_node_token || target.parent_node_token
const mapFile = path.join(root, 'config/feishu-g5-rollback.local.json')
const state = fs.existsSync(mapFile) ? readJSON(mapFile) : { pages: {} }
const id = 'T-0001'
const call = (args, name) => {
  const data = lark(args)
  saveJSON(path.join(privateDir, name + '.json'), data)
  return data
}
const nodes = () => call(['wiki', '+node-list', '--space-id', target.space_id,
  '--parent-node-token', parent, '--page-all'], 'rollback-nodes').nodes
if (!state.pages[id]) {
  const title = '[G5-ROLLBACK] T-0001 增量回滚验证'
  const existing = nodes().filter(node => node.title === title)
  assert(existing.length <= 1)
  const node = existing[0] || call(['wiki', '+node-create', '--space-id', target.space_id,
    '--parent-node-token', parent, '--obj-type', 'docx', '--title', title], 'rollback-create')
  state.pages[id] = { doc_token: node.obj_token, wiki_node_token: node.node_token, status: 'target_created' }
  saveJSON(mapFile, state)
}
const page = state.pages[id]
const fetch = (page, name) => call(['docs', '+fetch', '--doc', page.doc_token, '--detail', 'full', '--doc-format', 'xml'], name).document
if (!page.last_remote_hash) page.last_remote_hash = remoteHash(fetch(page, 'rollback-initial').content)
saveJSON(mapFile, state)
const initialCount = nodes().length
const identity = { doc_token: page.doc_token, wiki_node_token: page.wiki_node_token }
const adapter = {
  fetch, save: () => saveJSON(mapFile, state),
  write(page, xml, revision, name) {
    const file = path.join(privateDir, 'rollback-body.xml')
    fs.writeFileSync(file, xml)
    return call(['docs', '+update', '--doc', page.doc_token, '--command', 'overwrite', '--doc-format', 'xml',
      '--revision-id', String(revision), '--content', '@' + file], name + '-write')
  },
}
const results = []
for (const [name, xml] of [['baseline', before], ['accepted', accepted], ['rollback', before], ['restore_accepted', accepted]]) {
  const testXML = xml.replace('<title>', '<title>[G5回滚演练] ')
  const result = publishPage(id, { xml: testXML, source_hash: hash(name === 'baseline' || name === 'rollback' ? oldMarkdown : newMarkdown) }, state, adapter)
  assert.equal(result.status, 'body_written_and_readback_verified')
  assert.equal(page.doc_token, identity.doc_token)
  assert.equal(page.wiki_node_token, identity.wiki_node_token)
  results.push({ phase: name, status: result.status, revision: result.remote_revision })
}
assert.equal(nodes().length, initialCount)
fs.writeFileSync(restoredFile, newMarkdown)
saveJSON(path.join(root, 'logs/g5/rollback.json'), { tested_at: new Date().toISOString(), result: 'pass',
  accepted_commit: application.commit, local_test_copy_restored_from_git: true, stable_topic_id: id,
  one_test_target_reused: true, nodes_created_during_version_changes: 0, final_version: 'accepted', phases: results,
  scope: 'Independent local copy and one independent test Wiki node; production topic not rolled back' })
console.log(JSON.stringify({ result: 'pass', phases: results, new_nodes_during_version_changes: 0 }))
