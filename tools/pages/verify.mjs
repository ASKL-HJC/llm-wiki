import fs from 'node:fs'
import path from 'node:path'
import assert from 'node:assert/strict'
import { fileURLToPath } from 'node:url'

const root = fileURLToPath(new URL('../../', import.meta.url))
const read = file => JSON.parse(fs.readFileSync(path.join(root, file), 'utf8'))
const web = read('config/publish.yaml').web
const output = path.join(root, 'build/pages/quartz-output')
const prepared = read('logs/pages/build/prepared.json')
const base = new URL(web.base_url)
const walk = directory => fs.readdirSync(directory, { withFileTypes: true }).flatMap(entry => entry.isDirectory() ? walk(path.join(directory, entry.name)) : [path.join(directory, entry.name)])
const relative = file => path.relative(output, file).replaceAll('\\', '/')
const files = walk(output)
const html = files.filter(file => file.endsWith('.html'))
const staged = walk(prepared.content)
const expected = web.page_allowlist.map(file => file.slice('wiki/'.length)).sort()
assert.deepEqual(staged.filter(file => file.endsWith('.md')).map(file => path.relative(prepared.content, file).replaceAll('\\', '/')).sort(), expected)
assert.deepEqual(html.map(relative).sort(), [...expected.map(file => file.replace(/\.md$/, '.html')), '404.html', 'tags/index.html'].sort())
assert(!files.some(file => /(?:^|\/)(?:raw|reading|inbox|config|logs|private)(?:\/|$)|\.pdf$|(?:^|\/)\.env/.test(relative(file))))
const indexFile = path.join(output, 'static/contentIndex.json')
assert.equal(Object.keys(JSON.parse(fs.readFileSync(indexFile, 'utf8'))).length, expected.length)
let localReferences = 0
for (const file of [...html, indexFile]) {
  const text = fs.readFileSync(file, 'utf8')
  assert(!/(?:file:\/\/\/|[A-Z]:[\\/](?:检索论文汇总|Users|科研))/.test(text), 'Local path exposed in ' + relative(file))
  if (!file.endsWith('.html')) continue
  const current = new URL(relative(file), base)
  for (const match of text.matchAll(/\b(?:href|src)="([^"<>]+)"/g)) {
    const url = new URL(match[1].replaceAll('&amp;', '&'), current)
    if (url.origin !== base.origin) continue
    const publicPath = url.pathname === base.pathname.replace(/\/$/, '') ? base.pathname : url.pathname
    assert(publicPath.startsWith(base.pathname), 'URL escapes project path: ' + url.href)
    const target = path.join(output, decodeURIComponent(publicPath.slice(base.pathname.length)))
    const exists = fs.existsSync(target) && fs.statSync(target).isFile()
    assert(exists || fs.existsSync(target + '.html') || fs.existsSync(path.join(target, 'index.html')), 'Missing public reference: ' + url.href)
    localReferences++
  }
}
assert(fs.readFileSync(path.join(output, 'topics/T-0001.html'), 'utf8').includes('BM-MCTS'))
assert(fs.existsSync(path.join(output, 'assets/katex/fonts/KaTeX_Main-Regular.woff2')))
const report = { checked_at: new Date().toISOString(), result: 'pass', base_url: web.base_url, registered_pages: expected.length, html_pages: html.length, source_svg_assets: prepared.assets.length, local_references_checked: localReferences, local_paths_exposed: false, private_source_directories_exported: false, deployment: false }
fs.mkdirSync(path.join(root, 'logs/pages'), { recursive: true })
fs.writeFileSync(path.join(root, 'logs/pages/verification.json'), JSON.stringify(report, null, 2) + '\n')
console.log(JSON.stringify(report))
