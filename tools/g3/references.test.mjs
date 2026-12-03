import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'
import { createRequire } from 'node:module'
import { root } from './cli.mjs'
import { renderPage, inspectXML } from './content.mjs'
import { anchorsFor } from './sync.mjs'

test('reference headings expose short aliases and retain full heading slugs', () => {
  const anchors = anchorsFor('<h1 id="block-1">R01 PPO</h1><h1 id="block-2">R41 Model-free RL</h1>')
  assert.equal(anchors.r01, 'block-1')
  assert.equal(anchors['r01-ppo'], 'block-1')
  assert.equal(anchors.r41, 'block-2')
})

test('new topic renders its evidence links, diagram, tables and math without literal HTML anchors', () => {
  const registry = JSON.parse(fs.readFileSync(path.join(root, 'catalog/pages.json'), 'utf8'))
  const mapping = { allowed: ['M-0002', 'T-0002'], pages: {
    'M-0002': { wiki_url: 'https://example.org/wiki/matrix', anchors: Object.fromEntries(Array.from({length:41}, (_, i) => [`r${String(i + 1).padStart(2, '0')}`, `block-${i + 1}`])) },
    'T-0002': { wiki_url: 'https://example.org/wiki/topic' },
    'T-0001': { wiki_url: 'https://example.org/wiki/previous-topic' },
  } }
  const diagram = 'wiki/topics/assets/T-0002/T-0002-control-architecture.svg'
  const topic = renderPage(registry.pages.find(page => page.page_id === 'T-0002'), registry, mapping, { [diagram]: 'diagram.png' })
  const content = inspectXML(topic.xml)
  assert.deepEqual(topic.unresolved, [])
  assert.equal(content.tables, 7)
  assert.equal(content.formulas.length, 9)
  const katex = createRequire(new URL('../quartz-runtime/package.json', import.meta.url))('katex')
  for (const formula of content.formulas) katex.renderToString(formula.replace(/\r?\n/g, ''), { throwOnError: true })
  assert.equal(content.images.length, 1)
  assert(content.links.includes('https://example.org/wiki/matrix#block-41'))
  const matrix = renderPage(registry.pages.find(page => page.page_id === 'M-0002'), registry, mapping, {})
  assert(!matrix.xml.includes('&lt;a id='))
  assert.equal(inspectXML(matrix.xml).headings.filter(heading => /^R\d{2}\b/.test(heading.text)).length, 41)
})
