import fs from 'node:fs'
import path from 'node:path'
import os from 'node:os'
import assert from 'node:assert/strict'
import { createRequire } from 'node:module'
import { fileURLToPath } from 'node:url'

const root = fileURLToPath(new URL('../../', import.meta.url))
const read = file => fs.readFileSync(path.join(root, file), 'utf8')
const registry = JSON.parse(read('catalog/pages.json'))
const site = fs.mkdtempSync(path.join(os.tmpdir(), 'llm-wiki-g2-'))
const content = path.join(site, 'content')
fs.mkdirSync(content)

function copyInput(source, destination) {
  assert(!path.isAbsolute(destination) && !destination.split(/[\\/]/).includes('..'))
  const target = path.join(content, destination)
  fs.mkdirSync(path.dirname(target), { recursive: true })
  fs.copyFileSync(source, target)
}

for (const file of [...registry.pages.map(page => page.path), ...registry.navigation]) {
  assert(file.startsWith('wiki/') && file.endsWith('.md') && !file.split('/').includes('..'))
  let markdown = read(file)
  const page = registry.pages.find(page => page.path === file)
  if (page?.reading_body) {
    const source = page.reading_body.source
    assert(['reading/S-0001/review.md', 'inbox/g1-inputs/P-0002.md'].includes(source))
    const original = read(source)
    const heading = original.match(/^# .+\r?$/m)
    assert(heading, 'Missing source title: ' + source)
    let body = original.slice(heading.index + heading[0].length).trimStart()
    body = body.replace(/!\[([^\]]*)\]\(assets\/([^\s)]+)\)/g, (_, caption, name) => {
      return `![${caption}](assets/${page.page_id}/${name})\n\n*整理/重绘；核验范围见本页“专题证据定位”与证据矩阵。*`
    })
    const slot = /<!-- reading-body:start -->[\s\S]*?<!-- reading-body:end -->/
    assert(slot.test(markdown), 'Missing reading slot: ' + file)
    markdown = markdown.replace(slot, () => `**${heading[0].slice(2).trim()}**\n\n${body}`)
  }
  // Quartz supplies the page title from front matter.
  markdown = markdown.replace(/^# .+\r?\n/m, '')
  const destination = file.slice('wiki/'.length)
  // Resolve source-relative links before Quartz applies vault-root resolution.
  markdown = markdown.replace(/(\]\()([^\s)]+)(\))/g, (match, start, href, end) => {
    if (/^(?:[a-z][a-z\d+.-]*:|#|\/\/)/i.test(href)) return match
    const target = href.startsWith('/') ? href.slice(1) : path.posix.join(path.posix.dirname(destination), href)
    assert(!target.split('/').includes('..'), 'Link outside the G2 input: ' + href)
    return start + target + end
  })
  const target = path.join(content, destination)
  fs.mkdirSync(path.dirname(target), { recursive: true })
  fs.writeFileSync(target, markdown)
}

for (const asset of registry.local_build_assets) {
  assert(/^(reading\/S-0001\/assets|inbox\/g1-inputs\/assets)\/[^/]+\.svg$/.test(asset.source))
  copyInput(path.join(root, asset.source), asset.destination)
}

const requireQuartz = createRequire(new URL('../quartz-runtime/package.json', import.meta.url))
const katex = path.join(path.dirname(requireQuartz.resolve('katex/package.json')), 'dist')
copyInput(path.join(katex, 'katex.min.css'), 'assets/katex/katex.min.css')
for (const font of fs.readdirSync(path.join(katex, 'fonts'))) {
  copyInput(path.join(katex, 'fonts', font), 'assets/katex/fonts/' + font)
}

// G2 stages explicit vault paths; CSS stays rooted in its dedicated local output.
const baseConfig = read('config/quartz.config.ts')
assert.equal(baseConfig.split("content: './assets/katex/katex.min.css'").length, 2)
assert.equal(baseConfig.split("markdownLinkResolution: 'shortest'").length, 2)
const config = path.join(site, 'quartz.config.ts')
fs.writeFileSync(config, baseConfig
  .replace("content: './assets/katex/katex.min.css'", "content: '/assets/katex/katex.min.css'")
  .replace("markdownLinkResolution: 'shortest'", "markdownLinkResolution: 'absolute'"))
const output = path.join(root, 'build/g2/quartz-output')
const prepared = { prepared_at: new Date().toISOString(), content, output, config, pages: registry.pages.map(page => page.page_id), navigation: registry.navigation, local_only: true, remote_writes: false }
fs.mkdirSync(path.join(root, 'logs/g2/pages'), { recursive: true })
fs.writeFileSync(path.join(root, 'logs/g2/pages/prepared.json'), JSON.stringify(prepared, null, 2) + '\n')
console.log(JSON.stringify(prepared))
