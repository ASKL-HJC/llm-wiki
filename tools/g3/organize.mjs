import fs from 'node:fs'
import path from 'node:path'
import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { lark, fetchDocument, readJSON, saveJSON, root, privateDir } from './cli.mjs'
import { registeredPages, parentToken } from './hierarchy.mjs'
import { remoteHash } from './content.mjs'

const mode = process.argv[2] || 'plan'
assert(['plan', 'apply'].includes(mode), 'Use plan or apply')
const tree = readJSON(path.join(root, 'config/feishu-tree.json'))
const targetFile = path.join(root, 'config/feishu-targets.json')
const target = readJSON(targetFile)
const mapFile = path.join(root, 'config/feishu-map.json')
let mapping = readJSON(mapFile)
const registry = readJSON(path.join(root, 'catalog/pages.json'))
const scope = readJSON(path.join(root, 'config/publish.yaml')).g3_inputs
assert(scope.allow_feishu_write === true && target.identity === 'user')
const pages = registeredPages(registry).filter(page => scope.feishu_page_allowlist.includes(page.page_id))
const navigation = pages.filter(page => page.page_type === 'navigation').toSorted((a, b) => {
  if (a.page_id === 'home') return -1
  if (b.page_id === 'home') return 1
  return a.title.localeCompare(b.title)
})
const content = pages.filter(page => page.page_type !== 'navigation')
if (mode === 'plan') {
  console.log(JSON.stringify({ navigation: navigation.map(page => page.page_id), moves: content.map(page => ({page_id: page.page_id, parent_id: tree.parents[page.page_id]})), fixtures: tree.fixtures.length }, null, 2))
  process.exit(0)
}

const runId = new Date().toISOString().replace(/[:.]/g, '-')
const directory = path.join(privateDir, 'hierarchy-' + runId)
const getNode = token => {
  const result = lark(['wiki', '+node-get', '--node-token', token, '--space-id', target.wiki.space_id])
  return typeof result === 'string' ? JSON.parse(result) : result
}
const fixtures = tree.fixtures.map(fixture => {
  const page = readJSON(path.join(root, fixture.mapping)).pages[fixture.page_id]
  assert(page?.wiki_node_token && page.doc_token, 'Missing fixture mapping: ' + fixture.mapping)
  return { ...page, page_id: fixture.mapping }
})
const existing = [...content.map(page => ({...mapping.pages[page.page_id], page_id: page.page_id})), ...fixtures]
const snapshot = { started_at: new Date().toISOString(), target, mapping, pages: [] }
saveJSON(path.join(directory, 'before.json'), snapshot)
for (const page of [...existing, {page_id: 'home', doc_token: target.wiki.parent_obj_token, wiki_node_token: target.wiki.parent_node_token}]) {
  const node = getNode(page.wiki_node_token)
  assert.equal(node.obj_token, page.doc_token, 'Existing target identity mismatch')
  const document = fetchDocument(page)
  snapshot.pages.push({page_id: page.page_id, node, document})
  saveJSON(path.join(directory, 'before.json'), snapshot)
}

if (!mapping.pages.home) {
  const home = snapshot.pages.find(page => page.page_id === 'home')
  // The researcher approved replacing the default homepage template, not arbitrary edits.
  assert(home.document.content.includes('在首页你可以对空间进行说明') && home.document.content.includes('愿景和目标'), 'Homepage is no longer the approved default template')
  mapping.pages.home = {
    wiki_node_token: home.node.node_token, doc_token: home.node.obj_token,
    wiki_url: `https://my.feishu.cn/wiki/${home.node.node_token}`,
    url: `https://my.feishu.cn/docx/${home.node.obj_token}`,
    space_id: target.wiki.space_id, parent_node_token: home.node.parent_node_token,
    page_type: 'navigation', source_path: 'wiki/index.md',
    last_remote_hash: remoteHash(home.document.content), revision_id: home.document.revision_id,
    status: 'existing_home_adopted',
  }
  saveJSON(mapFile, mapping)
}
execFileSync(process.execPath, ['tools/g3/publish.mjs', 'targets', ...navigation.map(page => page.page_id)], {cwd: root, stdio: 'inherit'})
mapping = readJSON(mapFile)
const moves = []
for (const page of existing) {
  const parent = content.some(item => item.page_id === page.page_id) ? parentToken(page.page_id, tree, mapping, target.wiki) : mapping.pages['maintenance-index'].wiki_node_token
  const before = getNode(page.wiki_node_token)
  if (before.parent_node_token !== parent) {
    lark(['wiki', '+move', '--node-token', page.wiki_node_token, '--source-space-id', target.wiki.space_id,
      '--target-space-id', target.wiki.space_id, '--target-parent-token', parent], 'hierarchy-' + runId + '-move-' + moves.length)
  }
  const after = getNode(page.wiki_node_token)
  assert.equal(after.node_token, before.node_token)
  assert.equal(after.obj_token, before.obj_token)
  assert.equal(after.parent_node_token, parent)
  if (mapping.pages[page.page_id]) {
    mapping.pages[page.page_id].parent_node_token = parent
    saveJSON(mapFile, mapping)
  }
  moves.push({page_id: page.page_id, changed: before.parent_node_token !== parent, before, after})
  saveJSON(path.join(directory, 'moves.json'), moves)
  console.log(JSON.stringify({page_id: page.page_id, moved: before.parent_node_token !== parent}))
}
target.wiki.maintenance_node_token = mapping.pages['maintenance-index'].wiki_node_token
saveJSON(targetFile, target)
for (const page of existing) {
  const before = snapshot.pages.find(item => item.page_id === page.page_id).document
  const after = fetchDocument(page)
  assert.equal(remoteHash(after.content), remoteHash(before.content), 'Body changed during move: ' + page.page_id)
  assert.equal(after.revision_id, before.revision_id, 'Document revision changed during move')
}
const report = { completed_at: new Date().toISOString(), result: 'pass', moved: moves.filter(move => move.changed).length,
  formal_pages: content.length, fixtures: fixtures.length, original_ids_and_bodies_preserved: true,
  navigation: navigation.map(page => page.page_id), private_snapshot: path.relative(root, directory).replaceAll('\\', '/') }
saveJSON(path.join(directory, 'result.json'), report)
console.log(JSON.stringify(report))
