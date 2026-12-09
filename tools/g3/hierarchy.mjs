import fs from 'node:fs'
import path from 'node:path'
import assert from 'node:assert/strict'
import { createRequire } from 'node:module'
import { root, lark } from './cli.mjs'

const matter = createRequire(new URL('../quartz-runtime/package.json', import.meta.url))('gray-matter')

export function registeredPages(registry) {
  return [...registry.pages, ...registry.navigation.map(file => {
    const { data } = matter(fs.readFileSync(path.join(root, file), 'utf8'))
    return { ...data, path: file }
  })]
}

export function parentToken(id, tree, mapping, target) {
  // New content follows its registered type without adding per-page configuration.
  const parentId = Object.hasOwn(tree.parents, id) ? tree.parents[id] :
    ({ topic: 'topics-index', comparison: 'comparisons-index', paper: 'papers-index', concept: 'concepts-index' })[mapping.pages[id]?.page_type]
  if (parentId === null) return ''
  if (!parentId) return target.parent_node_token
  const token = mapping.pages[parentId]?.wiki_node_token
  assert(token, 'Missing category mapping: ' + parentId + '; run organize.mjs apply first')
  return token
}

export function listPageNodes(pages, tree, mapping, target, record) {
  const parents = [...new Set(pages.map(page => parentToken(page.page_id, tree, mapping, target)))]
  return parents.flatMap((parent, index) => lark(['wiki', '+node-list', '--space-id', target.space_id,
    ...(parent ? ['--parent-node-token', parent] : []), '--page-all'], record + '-' + index).nodes)
}
