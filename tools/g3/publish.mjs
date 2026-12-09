import fs from 'node:fs'
import path from 'node:path'
import assert from 'node:assert/strict'
import { createRequire } from 'node:module'
import { lark, fetchDocument, root, privateDir, readJSON, saveJSON } from './cli.mjs'
import { renderPage, remoteHash } from './content.mjs'
import { publishPage, anchorsFor } from './sync.mjs'
import { registeredPages, parentToken, listPageNodes } from './hierarchy.mjs'

const mode = process.argv[2] || 'plan'
assert(['plan', 'targets', 'publish'].includes(mode), 'Use plan, targets, or publish')
const policy = readJSON(path.join(root, 'config/publish.yaml'))
const registry = readJSON(path.join(root, 'catalog/pages.json'))
const target = readJSON(path.join(root, 'config/feishu-targets.json'))
const mapFile = path.join(root, 'config/feishu-map.json')
const mapping = readJSON(mapFile)
const tree = readJSON(path.join(root, 'config/feishu-tree.json'))
const registered = registeredPages(registry)
const scope = policy.g3_inputs
assert(scope?.allow_feishu_write === true && target.identity === 'user')
const requested = process.argv.slice(3)
const ids = requested.length ? requested : scope.feishu_page_allowlist
assert(ids.every(id => scope.feishu_page_allowlist.includes(id)), 'Page outside Feishu allowlist')
assert.equal(new Set(ids).size, ids.length, 'Duplicate page selection')
mapping.allowed = scope.feishu_page_allowlist
mapping.web_base_url = policy.web.base_url
const pages = ids.map(id => {
  const page = registered.find(page => page.page_id === id)
  assert(page, 'Unregistered page: ' + id)
  assert(/^publish_feishu: true\r?$/m.test(fs.readFileSync(path.join(root, page.path), 'utf8')), 'Page publishing is disabled: ' + id)
  if (!mapping.pages[id]) mapping.pages[id] = { page_type: page.page_type }
  return page
})
fs.mkdirSync(privateDir, { recursive: true })
const runId = new Date().toISOString().replace(/[:.]/g, '-')
const run = { started_at: new Date().toISOString(), mode, scope: ids, pages: [] }
const save = state => saveJSON(mapFile, state)

if (mode === 'plan') {
  console.log(JSON.stringify({ mode, pages: pages.map(page => ({ page_id: page.page_id, type: page.page_type, source: page.path, mapped: Boolean(mapping.pages[page.page_id]?.wiki_node_token), parent_id: tree.parents[page.page_id] })), hierarchy: 'config/feishu-tree.json' }, null, 2))
  process.exit(0)
}

// Keep a protected checkpoint before any remote operation or mapping mutation.
saveJSON(path.join(privateDir, runId + '-mapping-before.json'), mapping)
const space = lark(['wiki', 'spaces', 'get', '--space-id', target.wiki.space_id], runId + '-space').space
assert.equal(space.visibility, 'private')
assert.equal(space.open_sharing, 'closed')
const listNodes = () => listPageNodes(pages, tree, mapping, target.wiki, runId + '-nodes')
let nodes = listNodes()

for (const page of pages) {
  let mapped = mapping.pages[page.page_id]
  const parent = parentToken(page.page_id, tree, mapping, target.wiki)
  if (!mapped?.wiki_node_token) {
    const title = page.page_type === 'navigation' ? page.title : `[${page.page_id}] ${page.title}`
    const existing = nodes.filter(node => node.title === title && node.parent_node_token === parent)
    assert(existing.length <= 1, 'Ambiguous existing target: ' + page.page_id)
    const node = existing[0] || lark(['wiki', '+node-create', '--space-id', target.wiki.space_id,
      '--parent-node-token', parent, '--obj-type', 'docx', '--title', title], page.page_id + '-create')
    assert(node?.node_token && node?.obj_token)
    mapped = mapping.pages[page.page_id] = {
      wiki_node_token: node.node_token, doc_token: node.obj_token,
      wiki_url: `https://my.feishu.cn/wiki/${node.node_token}`,
      url: `https://my.feishu.cn/docx/${node.obj_token}`,
      space_id: target.wiki.space_id, parent_node_token: parent,
      status: 'target_created',
    }
    save(mapping) // Persist returned identity BEFORE fetching or writing body.
    nodes.push(node)
  }
  const node = nodes.find(node => node.node_token === mapped.wiki_node_token)
  assert(node && node.obj_token === mapped.doc_token && node.obj_type === 'docx' && node.parent_node_token === parent, 'Mapped target identity or parent mismatch')
  mapped.page_type = page.page_type
  mapped.source_path = page.path
  if (!mapped.last_remote_hash) {
    if (mapped.status === 'target_created') {
      const blank = fetchDocument(mapped, page.page_id + '-initial')
      assert(!blank.content.replace(/<title[^>]*>[^]*?<\/title>/, '').replace(/<[^>]+>/g, '').trim(), 'Recovered target is not blank; manual reconciliation required')
      mapped.last_remote_hash = remoteHash(blank.content)
      mapped.revision_id = blank.revision_id
      save(mapping)
      continue
    }
    const known = page.page_id === 'P-0002' ? 'P-0002-layout-fetch.json' : 'T-0001-final-fetch.json'
    assert(['P-0002', 'T-0001'].includes(page.page_id), 'Missing trusted remote baseline')
    const prior = readJSON(path.join(root, 'logs/g1/feishu', known)).data.document
    const current = fetchDocument(mapped, page.page_id + '-g1-baseline-check')
    assert.equal(remoteHash(current.content), remoteHash(prior.content), 'G1 remote body changed: ' + page.page_id)
    mapped.g1_baseline_revision = prior.revision_id
    mapped.last_remote_hash = remoteHash(current.content)
    mapped.revision_id = current.revision_id
    mapped.anchors = anchorsFor(current.content)
  }
  save(mapping)
}
mapping.scope = scope.scope
save(mapping)

if (mode === 'targets') {
  console.log(JSON.stringify({ mode, mapped_pages: ids, remote_nodes: nodes.length }))
  process.exit(0)
}

const requireQuartz = createRequire(new URL('../quartz-runtime/package.json', import.meta.url))
const sharp = requireQuartz('sharp')
const assets = {}
for (const source of scope.feishu_asset_allowlist) {
  assert(registry.local_build_assets.some(asset => asset.source === source), 'Unregistered asset: ' + source)
  const output = path.join(privateDir, path.basename(source, '.svg') + '.png')
  await sharp(path.join(root, source), { density: 180 }).png().toFile(output)
  assets[source] = output
}
const adapter = {
  fetch: fetchDocument,
  save,
  write(page, xml, revision, id) {
    const file = path.join(privateDir, id + '-payload.xml')
    fs.writeFileSync(file, xml)
    return lark(['docs', '+update', '--doc', page.doc_token, '--command', 'overwrite', '--doc-format', 'xml',
      '--revision-id', String(revision), '--content', '@' + file], id + '-write')
  },
}

try {
  // Matrix first supplies real evidence block IDs for paper/topic hyperlinks.
  const order = { comparison: 0, concept: 1, paper: 2, topic: 3, navigation: 4 }
  for (const page of pages.toSorted((a, b) => order[a.page_type] - order[b.page_type])) {
    const id = page.page_id
    const rendered = renderPage(page, registry, mapping, assets)
    fs.writeFileSync(path.join(privateDir, id + '-prepared.xml'), rendered.xml)
    saveJSON(path.join(privateDir, id + '-source-inputs.json'), rendered.inputs)
    saveJSON(path.join(privateDir, id + '-link-rewrites.json'), rendered.rewrites)
    const result = publishPage(id, rendered, mapping, adapter)
    run.pages.push({ ...result, unresolved_anchors: rendered.unresolved })
    saveJSON(path.join(privateDir, runId + '-run.json'), run)
    console.log(JSON.stringify(run.pages.at(-1)))
  }
  run.finished_at = new Date().toISOString()
  run.nodes_after = listNodes().length
  saveJSON(path.join(privateDir, runId + '-run.json'), run)
} catch (error) {
  run.error = error.message
  saveJSON(path.join(privateDir, runId + '-run.json'), run)
  throw error
}
