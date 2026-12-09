import fs from 'node:fs'
import path from 'node:path'
import assert from 'node:assert/strict'
import { lark, fetchDocument, readJSON, saveJSON, root, privateDir } from './cli.mjs'
import { hash, remoteHash } from './content.mjs'
import { publishPage, ConflictError } from './sync.mjs'

const action = process.argv[2]
assert(['create', 'resume', 'conflict'].includes(action), 'Use create, resume, or conflict')
const target = readJSON(path.join(root, 'config/feishu-targets.json')).wiki
const parent = target.maintenance_node_token || target.parent_node_token
const file = path.join(root, 'config/feishu-g3-probes.local.json')
const state = fs.existsSync(file) ? readJSON(file) : { pages: {} }
const save = () => saveJSON(file, state)
const id = 'G3-DRILL'
const title = '[G3-DRILL] 同步失败恢复与编辑冲突验证'
const list = () => lark(['wiki', '+node-list', '--space-id', target.space_id,
  '--parent-node-token', parent, '--page-all'], 'drill-nodes').nodes
const xml = `<title>${title}</title><p>G3_PROBE=baseline</p>`
const rendered = { xml, source_hash: hash(xml) }
const payload = path.join(privateDir, 'drill-body.xml')
fs.writeFileSync(payload, xml)
const write = (page, body, revision, record, identity = 'user') => {
  fs.writeFileSync(payload, body)
  return lark(['docs', '+update', '--doc', page.doc_token, '--command', 'overwrite', '--doc-format', 'xml',
    '--revision-id', String(revision), '--content', '@' + payload], record + '-write', identity)
}
const adapter = { fetch: fetchDocument, save, write }

if (action === 'create') {
  assert(!state.pages[id], 'Probe already recorded; use resume')
  const existing = list().filter(node => node.title === title)
  assert(existing.length <= 1)
  const node = existing[0] || lark(['wiki', '+node-create', '--space-id', target.space_id,
    '--parent-node-token', parent, '--obj-type', 'docx', '--title', title], 'drill-create')
  state.pages[id] = { doc_token: node.obj_token, wiki_node_token: node.node_token, status: 'target_created' }
  save()
  state.interruption = { created_at: new Date().toISOString(), status: 'target_created', body_written: false, nodes: list().length }
  save()
  console.log('Target identity saved; deliberately exiting before body publication (75).')
  process.exitCode = 75
} else if (action === 'resume') {
  const page = state.pages[id]
  assert(page && state.interruption?.body_written === false)
  const nodes = list()
  assert.equal(nodes.length, state.interruption.nodes)
  assert.equal(nodes.filter(node => node.title === title && node.node_token === page.wiki_node_token).length, 1)
  const blank = fetchDocument(page, 'drill-blank')
  assert(!blank.content.replace(/<title[^>]*>[^]*?<\/title>/, '').replace(/<[^>]+>/g, '').trim())
  page.last_remote_hash = remoteHash(blank.content)
  save()
  let denied
  try {
    publishPage(id, rendered, state, { ...adapter, write: (page, body, revision) => write(page, body, revision, 'drill-permission', 'bot') })
  } catch (error) { denied = error }
  assert(denied, 'Limited identity unexpectedly wrote the probe')
  const failure = readJSON(path.join(privateDir, 'drill-permission-write.json'))
  const detail = JSON.stringify(failure)
  assert(/permission|forbidden|access denied|scope|99991672|1770032|99991663/i.test(detail), 'Failure was not a permission denial; inspect protected response')
  assert.equal(page.status, 'body_failed')
  assert(!page.last_successful_sync_at)
  const failedStatus = page.status
  const recovered = publishPage(id, rendered, state, adapter)
  assert.equal(recovered.status, 'body_written_and_readback_verified')
  assert.equal(list().length, state.interruption.nodes)
  saveJSON(path.join(root, 'logs/g3/recovery-drill.json'), {
    tested_at: new Date().toISOString(), result: 'pass', actual_limited_identity_denial: true,
    created_then_process_exited: true, before_recovery_status: failedStatus,
    recovered_status: recovered.status, same_target_reused: true, duplicate_targets: 0,
    raw_failure: 'logs/g3/feishu/drill-permission-write.json',
  })
  console.log('Permission denial and creation-interruption recovery passed; same target reused.')
} else {
  const page = state.pages[id]
  assert(page?.last_successful_sync_at, 'Run resume first')
  lark(['docs', '+update', '--doc', page.doc_token, '--command', 'str_replace', '--pattern', 'G3_PROBE=baseline',
    '--content', 'G3_PROBE=human-edit', '--doc-format', 'xml'], 'drill-human-edit')
  const edited = fetchDocument(page, 'drill-human-edited-body')
  assert(edited.content.includes('G3_PROBE=human-edit'))
  let writes = 0
  assert.throws(() => publishPage(id, rendered, state, { ...adapter, write: () => { writes++; throw new Error('Unexpected overwrite') } }), ConflictError)
  assert.equal(writes, 0)
  const retained = fetchDocument(page, 'drill-conflict-preserved')
  assert.equal(remoteHash(edited.content), remoteHash(retained.content))
  assert.equal(page.status, 'conflict')
  const proposal = path.join(root, 'proposals/G3-remote-edit-drill-2026-12-01')
  fs.mkdirSync(proposal, { recursive: true })
  fs.writeFileSync(path.join(proposal, 'remote-edit.diff'), '--- local-test-body\n+++ remote-test-body\n@@ -1 +1 @@\n-G3_PROBE=baseline\n+G3_PROBE=human-edit\n')
  saveJSON(path.join(root, 'logs/g3/conflict-drill.json'), {
    tested_at: new Date().toISOString(), result: 'pass', page_id: id, remote_edit_retained: true,
    local_source_unchanged: true, attempted_overwrites: writes, status: page.status,
    recovery_proposal: 'proposals/G3-remote-edit-drill-2026-12-01/remote-edit.diff',
  })
  console.log('Remote edit conflict intercepted; edited remote body retained and diff saved.')
}
