import fs from 'node:fs'
import path from 'node:path'
import os from 'node:os'
import assert from 'node:assert/strict'
import { createRequire } from 'node:module'
import { fileURLToPath } from 'node:url'

const root = fileURLToPath(new URL('../../', import.meta.url))
const read = file => fs.readFileSync(path.join(root, file), 'utf8')
const registry = JSON.parse(read('catalog/pages.json'))
const target = process.argv[2] ?? 'local'
assert(['local', 'pages'].includes(target), 'Build target must be local or pages')
const web = target === 'pages' ? JSON.parse(read('config/publish.yaml')).web : null
const registeredFiles = [...registry.pages.map(page => page.path), ...registry.navigation]
if (target === 'pages') {
  assert(web?.enabled === true && web.visibility === 'public' && web.require_authentication === false, 'Public Pages must be enabled explicitly')
  assert(web.page_allowlist.every(file => registeredFiles.includes(file)), 'Unregistered page in web allowlist')
  assert(web.asset_allowlist.every(file => registry.local_build_assets.some(asset => asset.source === file)), 'Unregistered asset in web allowlist')
}
const pageFiles = web ? registeredFiles.filter(file => web.page_allowlist.includes(file)) : registeredFiles
const assets = web ? registry.local_build_assets.filter(asset => web.asset_allowlist.includes(asset.source)) : registry.local_build_assets
assert(pageFiles.includes('wiki/index.md'), 'The build requires a homepage')
const siteUrl = web ? new URL(web.base_url) : null
const requireQuartz = createRequire(new URL('../quartz-runtime/package.json', import.meta.url))
const matter = requireQuartz('gray-matter')
const site = fs.mkdtempSync(path.join(os.tmpdir(), 'llm-wiki-g2-'))
const content = path.join(site, 'content')
fs.mkdirSync(content)

function copyInput(source, destination) {
  assert(!path.isAbsolute(destination) && !destination.split(/[\\/]/).includes('..'))
  const target = path.join(content, destination)
  fs.mkdirSync(path.dirname(target), { recursive: true })
  fs.copyFileSync(source, target)
}

for (const file of pageFiles) {
  assert(file.startsWith('wiki/') && file.endsWith('.md') && !file.split('/').includes('..'))
  let markdown = read(file)
  if (web) assert(matter(markdown).data.publish_web === true, 'Page is not approved for web: ' + file)
  const page = registry.pages.find(page => page.path === file)
  if (page?.reading_body) {
    const source = page.reading_body.source
    assert(/^reading\/S-\d{4,}\/review\.md$/.test(source) || source === 'inbox/g1-inputs/P-0002.md', 'Unsupported reading body source: ' + source)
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
  if (web) markdown = markdown.replace(/^- (?:本地原文|原文件)：.*(?:\r?\n|$)/gm, '')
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

for (const asset of assets) {
  assert(/^(reading\/S-0001\/assets|inbox\/g1-inputs\/assets|wiki\/topics\/assets\/T-\d{4,})\/[^/]+\.svg$/.test(asset.source))
  copyInput(path.join(root, asset.source), asset.destination)
}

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
let buildConfig = baseConfig
  .replace("content: './assets/katex/katex.min.css'", `content: '${siteUrl ? siteUrl.pathname.replace(/\/$/, '') : ''}/assets/katex/katex.min.css'`)
  .replace("markdownLinkResolution: 'shortest'", "markdownLinkResolution: 'absolute'")
if (siteUrl) buildConfig = buildConfig.replace('configuration: {', `configuration: {\n    baseUrl: ${JSON.stringify(siteUrl.host + siteUrl.pathname.replace(/\/$/, ''))},`)
fs.writeFileSync(config, buildConfig)
const output = path.join(root, 'build/g2/quartz-output')
const prepared = { prepared_at: new Date().toISOString(), content, output, config, pages: registry.pages.filter(page => pageFiles.includes(page.path)).map(page => page.page_id), navigation: registry.navigation.filter(file => pageFiles.includes(file)), assets: assets.map(asset => asset.destination), target, base_url: web?.base_url ?? null, local_only: !web, remote_writes: false }
fs.mkdirSync(path.join(root, 'logs/g2/pages'), { recursive: true })
fs.writeFileSync(path.join(root, 'logs/g2/pages/prepared.json'), JSON.stringify(prepared, null, 2) + '\n')
console.log(JSON.stringify(prepared))
