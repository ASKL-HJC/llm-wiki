import path from 'node:path'
import assert from 'node:assert/strict'
import { root, privateDir, readJSON, saveJSON, lark, fetchDocument } from './cli.mjs'
import { renderPage, verifyReadback, remoteHash, inspectXML } from './content.mjs'
import { anchorsFor } from './sync.mjs'
import { registeredPages, listPageNodes } from './hierarchy.mjs'

const policy = readJSON(path.join(root, 'config/publish.yaml')).g3_inputs
const registry = readJSON(path.join(root, 'catalog/pages.json'))
const mapping = readJSON(path.join(root, 'config/feishu-map.json'))
const target = readJSON(path.join(root, 'config/feishu-targets.json'))
const registered = registeredPages(registry)
const pages = policy.feishu_page_allowlist.map(id => registered.find(page => page.page_id === id))
const tree = readJSON(path.join(root, 'config/feishu-tree.json'))
const nodes = listPageNodes(pages, tree, mapping, target.wiki, 'acceptance-nodes')
const space = lark(['wiki', 'spaces', 'get', '--space-id', target.wiki.space_id], 'acceptance-space').space
assert.equal(space.visibility, 'private')
assert.equal(space.open_sharing, 'closed')
const assets = Object.fromEntries(policy.feishu_asset_allowlist.map(source => [source, path.join(privateDir, path.basename(source, '.svg') + '.png')]))
const report = { verified_at: new Date().toISOString(), scope: 'G3-01–05', remote_nodes: nodes.length,
  visibility: space.visibility, open_sharing: space.open_sharing, pages: [],
  checks: { remote_readback: true, real_anchor_targets: true,
    visual_method: 'Feishu server-exported PDF; representative formula, graph, flowchart and topic table pages',
    browser_click_verification: 'unavailable: browser tool could not reliably identify the current URL' } }
const documents = {}
for (const id of policy.feishu_page_allowlist) {
  const mapped = mapping.pages[id]
  assert(nodes.some(node => node.node_token === mapped.wiki_node_token && node.obj_token === mapped.doc_token && node.obj_type === 'docx'))
  const doc = documents[id] = fetchDocument(mapped, id + '-acceptance')
  const expected = renderPage(registered.find(page => page.page_id === id), registry, mapping, assets)
  assert.equal(expected.unresolved.length, 0, 'Unresolved anchor: ' + id)
  assert.equal(expected.source_hash, mapped.last_successful_source_hash, 'Source changed since publication')
  const counts = verifyReadback(expected.xml, doc.content)
  const permission = lark(['drive', '+permission-get-setting', '--token', mapped.doc_token, '--type', 'docx'], id + '-permission').permission_public
  assert.equal(permission.external_access_entity, 'closed')
  Object.assign(mapped, { last_remote_hash: remoteHash(doc.content), anchors: anchorsFor(doc.content),
    last_readback_verified_at: report.verified_at, last_observed_revision_id: doc.revision_id })
  delete mapped.last_error
  report.pages.push({ page_id: id, page_type: mapped.page_type, revision: doc.revision_id, ...counts,
    external_access: permission.external_access_entity, source_hash: mapped.last_successful_source_hash })
}
for (const [id, doc] of Object.entries(documents)) {
  for (const href of inspectXML(doc.content).links.filter(href => href.startsWith('https://my.feishu.cn/wiki/'))) {
    const url = new URL(href)
    const mapped = Object.values(mapping.pages).find(page => page.wiki_node_token === url.pathname.split('/').at(-1))
    assert(mapped, 'Unknown linked Wiki target from ' + id)
    if (url.hash) {
      const targetId = policy.feishu_page_allowlist.find(key => mapping.pages[key] === mapped)
      assert(documents[targetId].content.includes(`id="${url.hash.slice(1)}"`), 'Missing remote anchor: ' + href)
    }
  }
}
assert.equal(Object.keys(mapping.pages['M-0001'].anchors).filter(key => /^cl-t0001-\d{3}$/.test(key)).length, 45)
saveJSON(path.join(root, 'config/feishu-map.json'), mapping)
saveJSON(path.join(root, 'logs/g3/acceptance-01-05.json'), report)
console.log(JSON.stringify(report, null, 2))
