import fs from 'node:fs'
import path from 'node:path'
import assert from 'node:assert/strict'
import os from 'node:os'
import { createRequire } from 'node:module'
import { fileURLToPath } from 'node:url'

const root = fileURLToPath(new URL('../../', import.meta.url))
const requireQuartz = createRequire(new URL('../quartz-runtime/package.json', import.meta.url))
const sharp = requireQuartz('sharp')
const MarkdownIt = createRequire(new URL('../format-audit/package.json', import.meta.url))('markdown-it')
const read = p => fs.readFileSync(path.join(root, p), 'utf8')
const write = (p, text) => fs.writeFileSync(path.join(root, p), text)
const escapeXml = text => text.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;')
const ids = ['P-0002', 'T-0001']
const imageNames = ['chart-1', 'chart-2', 'tan-technical-flow']
const policy = JSON.parse(read('config/publish.yaml')).g1_inputs
// Quartz honors ancestor .gitignore files; stage outside the ignored build directory.
const site = fs.mkdtempSync(path.join(os.tmpdir(), 'llm-wiki-g1-'))
const content = path.join(site, 'content')
fs.mkdirSync(path.join(content, 'assets'), { recursive: true })
fs.mkdirSync(path.join(root, 'build/g1/feishu/assets'), { recursive: true })
const katexDist = path.join(path.dirname(requireQuartz.resolve('katex/package.json')), 'dist')
fs.mkdirSync(path.join(content, 'assets/katex/fonts'), { recursive: true })
fs.copyFileSync(path.join(katexDist, 'katex.min.css'), path.join(content, 'assets/katex/katex.min.css'))
for (const font of fs.readdirSync(path.join(katexDist, 'fonts'))) fs.copyFileSync(path.join(katexDist, 'fonts', font), path.join(content, 'assets/katex/fonts', font))

for (const name of imageNames) {
  assert(policy.feishu_asset_allowlist.includes(name + '.svg'), 'Unapproved G1 asset: ' + name)
  const input = path.join(root, 'inbox/g1-inputs/assets', name + '.svg')
  fs.copyFileSync(input, path.join(content, 'assets', name + '.svg'))
  await sharp(input, { density: 200 }).png().toFile(path.join(root, 'build/g1/feishu/assets', name + '.png'))
}

const mapPath = path.join(root, 'config/feishu-map.json')
const mapping = fs.existsSync(mapPath) ? JSON.parse(fs.readFileSync(mapPath, 'utf8')) : null
for (const id of ids) {
  const input = read('inbox/g1-inputs/' + id + '.md')
  const front = input.match(/^---\r?\n([\s\S]*?)\r?\n---\r?\n/)
  assert(front, 'Missing sample metadata: ' + id)
  const body = input.slice(front[0].length)
  const title = body.match(/^# (.+)$/m)?.[1]
  assert(title, 'Missing sample title: ' + id)
  // Quartz renders the title from metadata; retain its text once on the page.
  fs.writeFileSync(path.join(content, id + '.md'), '---\ntitle: ' + JSON.stringify(title) + '\n' + front[1] + '\n---\n' + body.replace(/^# .+\r?\n/m, ''))

  if (mapping) {
    assert.equal(policy.allow_feishu_write, true)
    assert(policy.feishu_page_allowlist.includes(id))
    let remote = body
    for (const target of ids) {
      assert(mapping.pages[target]?.wiki_url, 'Missing registered target: ' + target)
      remote = remote.replaceAll('](' + target + '.md)', '](' + mapping.pages[target].wiki_url + ')')
    }
    const formulas = []
    remote = remote.replace(/\$\$([\s\S]*?)\$\$|\$([^$\n]+)\$/g, (_, block, inline) => {
      const marker = 'G1MATHTOKEN' + formulas.length + 'END'
      formulas.push((block ?? inline).trim())
      return marker
    })
    // Explicit endnotes preserve every source when the remote importer lacks footnotes.
    remote = remote.replace(/^\[\^([^\]]+)\]:\s*(.*)$/gm, '- **〔$1〕** $2').replace(/\[\^([^\]]+)\]/g, '〔$1〕')
    remote = remote.replace(/^# .+\r?\n/m, '')
    const md = new MarkdownIt({ html: false, breaks: true, xhtmlOut: true })
    md.renderer.rules.image = (tokens, index) => {
      const image = tokens[index]
      const src = image.attrGet('src')
      assert(imageNames.some(name => src === 'assets/' + name + '.svg'), 'Unapproved image: ' + src)
      return '<img path="@./build/g1/feishu/' + src.replace('.svg', '.png') + '" caption="' + escapeXml(image.content).replaceAll('"', '&quot;') + '"/>'
    }
    let xml = md.render(remote).replace(/<(\/?)strong>/g, '<$1b>').replace(/<(\/?)s>/g, '<$1del>')
    xml = xml.replace(/<(\/?)h([2-6])>/g, (_, close, level) => '<' + close + 'h' + (Number(level) - 1) + '>')
    xml = xml.replace(/<(td|th)>([\s\S]*?)<\/\1>/g, '<$1><p>$2</p></$1>')
    formulas.forEach((latex, index) => { xml = xml.replace('G1MATHTOKEN' + index + 'END', '<latex>' + escapeXml(latex) + '</latex>') })
    assert(!xml.includes('G1MATHTOKEN'))
    write('build/g1/feishu/' + id + '.xml', '<title>' + escapeXml(title) + '</title>\n' + xml)
  }
}
fs.writeFileSync(path.join(content, 'index.md'), '---\ntitle: 科研型 LLM Wiki G1 本地预览\n---\n\n本轮仅验证两份样本的阅读与互链。\n\n- [TAN 论文精读](P-0002.md)\n- [专题格式样章](T-0001.md)\n')
fs.copyFileSync(path.join(root, 'config/quartz.config.ts'), path.join(root, 'tools/quartz-runtime/quartz.config.ts'))
const output = path.join(root, 'build/g1/quartz-output')
write('logs/g1/prepared.json', JSON.stringify({ prepared_at: new Date().toISOString(), content, output, pages: ids, assets: imageNames.map(name => name + '.svg'), private_support_included: false }, null, 2) + '\n')
console.log(JSON.stringify({ content, output }))
