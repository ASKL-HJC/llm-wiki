import test from 'node:test'
import assert from 'node:assert/strict'
import { readJSON, root } from './cli.mjs'
import path from 'node:path'
import { registeredPages, parentToken } from './hierarchy.mjs'
import { renderPage, inspectXML } from './content.mjs'

const registry = readJSON(path.join(root, 'catalog/pages.json'))
const tree = readJSON(path.join(root, 'config/feishu-tree.json'))
const pages = registeredPages(registry)
const ids = ['home', 'topics-index', 'comparisons-index', 'papers-index', 'concepts-index', 'maintenance-index', 'P-0002', 'C-0001', 'T-0001', 'T-0002', 'T-0003', 'M-0001', 'M-0002', 'M-0003']
const mapping = { allowed: ids, web_base_url: 'https://askl-hjc.github.io/llm-wiki/', pages: Object.fromEntries(ids.map(id => [id, {
  wiki_node_token: id, wiki_url: 'https://example.org/wiki/' + id, page_type: pages.find(page => page.page_id === id).page_type,
}])) }

test('existing and future pages resolve to their category; homepage retains its root', () => {
  assert.equal(parentToken('home', tree, mapping, {}), '')
  assert.equal(parentToken('T-0002', tree, mapping, {}), 'topics-index')
  assert.equal(parentToken('topics-index', tree, mapping, {}), 'home')
  assert.equal(parentToken('P-0002', tree, mapping, {}), 'papers-index')
  const future = {...mapping, pages: {...mapping.pages, 'T-0004': {page_type: 'topic'}}}
  assert.equal(parentToken('T-0004', tree, future, {}), 'topics-index')
  assert.throws(() => parentToken('T-0001', tree, {pages: {}}, {}), /Missing category mapping/)
})

test('all navigation renders working Wiki or Pages links, with 19 distinct paper entries', () => {
  const rendered = Object.fromEntries(ids.filter(id => pages.find(page => page.page_id === id).page_type === 'navigation').map(id => {
    const result = renderPage(pages.find(page => page.page_id === id), registry, mapping, {})
    assert.deepEqual(result.unresolved, [])
    return [id, inspectXML(result.xml)]
  }))
  for (const id of ['T-0001', 'T-0002', 'T-0003', 'M-0001', 'M-0002', 'M-0003', 'topics-index', 'comparisons-index', 'papers-index', 'concepts-index']) {
    assert(rendered.home.links.includes('https://example.org/wiki/' + id), id)
  }
  const papers = rendered['papers-index']
  assert(papers.links.includes('https://example.org/wiki/P-0002'))
  assert.equal(papers.links.filter(link => /\/papers\/P-\d{4}\.html$/.test(link)).length, 18)
  assert(papers.text.includes('P-0001 · 能耗学习（Pages）'))
  assert(rendered.home.links.includes('https://askl-hjc.github.io/llm-wiki/quality.html'))
})
