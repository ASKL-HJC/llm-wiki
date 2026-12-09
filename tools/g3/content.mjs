import fs from 'node:fs'
import path from 'node:path'
import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { createRequire } from 'node:module'
import { root } from './cli.mjs'
import { registeredPages } from './hierarchy.mjs'

const requireMarkdown = createRequire(new URL('../format-audit/package.json', import.meta.url))
const requireQuartz = createRequire(new URL('../quartz-runtime/package.json', import.meta.url))
const MarkdownIt = requireMarkdown('markdown-it')
const { DOMParser } = requireQuartz('@xmldom/xmldom')
export const hash = value => createHash('sha256').update(value).digest('hex')
export const escapeXML = value => String(value).replace(/[&<>"']/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&apos;' })[ch])

export function parseXML(xml) {
  const errors = []
  const doc = new DOMParser({ errorHandler: { warning: message => errors.push(message), error: message => errors.push(message), fatalError: message => errors.push(message) } }).parseFromString('<root>' + xml + '</root>', 'text/xml')
  assert.equal(errors.length, 0, errors.join('\n'))
  return doc
}

// Block IDs, column widths and image display sizes are presentation metadata.
// All body text, links, formula text, image identities and table structure participate.
export function remoteHash(xml) {
  const doc = parseXML(xml)
  function canonical(node) {
    if (node.nodeType === 3) return node.data.trim() ? node.data : ''
    if (node.nodeType !== 1) return ''
    if (node.tagName === 'latex') return ['latex', node.textContent]
    const attrs = ['href', 'src', 'token', 'caption', 'alt', 'colspan', 'rowspan', 'lang', 'done']
      .filter(name => node.hasAttribute(name)).map(name => [name, node.getAttribute(name)])
    return [node.tagName, attrs, Array.from(node.childNodes).map(canonical).filter(Boolean)]
  }
  return hash(JSON.stringify(canonical(doc.documentElement)))
}

export function inspectXML(xml) {
  const doc = parseXML(xml)
  const elements = tag => Array.from(doc.getElementsByTagName(tag))
  const headings = Array.from(doc.getElementsByTagName('*')).filter(node => /^h[1-9]$/.test(node.tagName))
  const cells = Array.from(doc.getElementsByTagName('*')).filter(node => ['td', 'th'].includes(node.tagName))
  return {
    text: doc.documentElement.textContent,
    headings: headings.map(node => ({ text: node.textContent, id: node.getAttribute('id') })),
    formulas: elements('latex').map(node => node.textContent),
    tables: elements('table').length,
    cells: cells.map(node => node.textContent),
    images: elements('img').map(node => ({ src: node.getAttribute('src'), path: node.getAttribute('path'), caption: node.getAttribute('caption') })),
    links: elements('a').map(node => node.getAttribute('href')),
  }
}

export function sourceFor(page, registry) {
  let markdown = fs.readFileSync(path.join(root, page.path), 'utf8')
  const inputs = { [page.path]: hash(markdown) }
  if (page.reading_body) {
    const source = fs.readFileSync(path.join(root, page.reading_body.source), 'utf8')
    inputs[page.reading_body.source] = hash(source)
    const body = source.slice(source.search(/^# /m)).replace(/^# ([^\n]+)\r?\n/, '**$1**\n\n')
      .replace(/!\[([^\]]*)\]\(assets\/([^\s)]+)\)/g, (_, caption, name) => {
        const asset = registry.local_build_assets.find(asset => asset.destination === `${page.reading_body.asset_directory}/${name}`)
        assert(asset, 'Unregistered image: ' + name)
        return `![${caption}](${path.posix.relative(path.posix.dirname(page.path), asset.source)})`
      })
    markdown = markdown.replace(/<!-- reading-body:start -->[\s\S]*?<!-- reading-body:end -->/, () => body)
  }
  markdown = markdown.replace(/^---\r?\n[\s\S]*?\r?\n---\r?\n/, '')
    .replace(/^# .+\r?\n/m, '')
    .replace(/^\[首页\].+\r?\n/m, line => page.page_type === 'navigation' ? line : '')
    .replace(/<!--[^]*?-->/g, '')
    .replace(/<(span|a) id="[^"]+"><\/\1>/g, '')
  return { markdown, inputs }
}

export function renderPage(page, registry, mapping, assets) {
  const source = sourceFor(page, registry)
  const registered = registeredPages(registry)
  const webURL = linked => new URL(linked.path.slice('wiki/'.length).replace(/\.md$/, '.html'), mapping.web_base_url).href
  const math = []
  let markdown = source.markdown.replace(/\$\$\s*([\s\S]*?)\s*\$\$/g, (_, formula) => {
    math.push(formula.trim().replace(/\r?\n/g, ' ')); return `\n\nG3MATH${math.length - 1}END\n\n`
  }).replace(/(?<!\\)\$([^$\n]+?)(?<!\\)\$/g, (_, formula) => {
    math.push(formula); return `G3MATH${math.length - 1}END`
  })
  // G1's accepted compatibility convention: explicit numbered endnotes.
  markdown = markdown.replace(/^\[\^([^\]]+)\]:\s*(.+)$/gm, '**〔$1〕** $2').replace(/\[\^([^\]]+)\]/g, '〔$1〕')
  const md = new MarkdownIt({ html: false, linkify: false })
  const rewrites = []
  const unresolved = []
  md.renderer.rules.link_open = (tokens, index) => {
    const token = tokens[index], href = token.attrGet('href')
    let target = href
    if (!/^https?:\/\//i.test(href)) {
      const [file, fragment] = href.split('#')
      const resolved = file ? path.posix.normalize(path.posix.join(path.posix.dirname(page.path), file)) : page.path
      const linked = registered.find(item => item.path === resolved)
      if (linked && mapping.pages[linked.page_id]) {
        const mapped = mapping.pages[linked.page_id]
        target = mapped.wiki_url
        if (fragment) {
          const block = mapped.anchors?.[decodeURIComponent(fragment)]
          if (block) target += '#' + block
          else unresolved.push({ page_id: linked.page_id, fragment })
        }
      } else if (linked?.page_type === 'paper') {
        const paper = fs.readFileSync(path.join(root, linked.path), 'utf8')
        target = page.page_type === 'navigation' && mapping.web_base_url ? webURL(linked) :
          paper.match(/https:\/\/doi\.org\/[^\s)]+/)?.[0] || paper.match(/https:\/\/arxiv\.org\/abs\/[^\s)]+/)?.[0]
        if (page.page_type === 'navigation' && mapping.web_base_url) tokens[index + 1].content += '（Pages）'
        assert(target, 'Unpublished paper has no public source: ' + linked.page_id)
      } else if (registry.navigation.includes(resolved)) {
        if (mapping.web_base_url && linked.publish_web === true) {
          target = webURL(linked)
          tokens[index + 1].content += '（Pages）'
          rewrites.push({ source: href, target })
          return `<a href="${escapeXML(target)}">`
        }
        // Navigation pages remain local; retain their labels without dead links.
        const close = tokens.find((item, next) => next > index && item.type === 'link_close')
        close.tag = 'span'
        rewrites.push({ source: href, target: null })
        return '<span>'
      } else {
        throw new Error('Link has no published target or public paper source: ' + href)
      }
      rewrites.push({ source: href, target })
    }
    assert(/^https?:\/\//i.test(target), 'Unsupported link protocol')
    return `<a href="${escapeXML(target)}">`
  }
  md.renderer.rules.link_close = (tokens, index) => tokens[index].tag === 'span' ? '</span>' : '</a>'
  md.renderer.rules.image = (tokens, index) => {
    const token = tokens[index]
    const sourcePath = path.posix.normalize(path.posix.join(path.posix.dirname(page.path), token.attrGet('src')))
    assert(assets[sourcePath], 'Image not allowlisted: ' + sourcePath)
    source.inputs[sourcePath] = hash(fs.readFileSync(path.join(root, sourcePath)))
    return `<img path="@${escapeXML(assets[sourcePath])}" caption="${escapeXML(token.content)}"/>`
  }
  md.renderer.rules.heading_open = (tokens, index) => `<h${Math.max(1, Number(tokens[index].tag.slice(1)) - 1)}>`
  md.renderer.rules.heading_close = (tokens, index) => `</h${Math.max(1, Number(tokens[index].tag.slice(1)) - 1)}>\n`
  let xml = md.render(markdown).replace(/G3MATH(\d+)END/g, (_, index) => `<latex>${escapeXML(math[index])}</latex>`)
  xml = xml.replace(/<(td|th)(?: style="[^"]*")?>\s*/g, '<$1><p>').replace(/\s*<\/(td|th)>/g, '</p></$1>')
    .replace(/<strong>/g, '<b>').replace(/<\/strong>/g, '</b>').replace(/<s>/g, '<del>').replace(/<\/s>/g, '</del>')
    .replace(/<hr>/g, '<hr/>').replace(/<br>/g, '<br/>')
  const navigation = Object.entries(mapping.pages).filter(([id, value]) => id !== page.page_id && mapping.allowed.includes(id) && value.page_type !== 'navigation')
    .map(([id, value]) => `<a href="${escapeXML(value.wiki_url)}">${id}</a>`).join(' · ')
  if (page.page_id === 'home' && mapping.pages['maintenance-index']) {
    xml += `<p><a href="${escapeXML(mapping.pages['maintenance-index'].wiki_url)}">90 维护与归档</a></p>`
  }
  xml = `<title>${escapeXML(page.title)}</title>` + (page.page_type === 'navigation' ? '' : `<p>相关页面：${navigation}</p>`) + xml
  parseXML(xml)
  return { xml, source_hash: hash(JSON.stringify(source.inputs)), inputs: source.inputs, rewrites, unresolved }
}

export function verifyReadback(expectedXML, actualXML) {
  const expected = inspectXML(expectedXML), actual = inspectXML(actualXML)
  const normalize = text => text.replace(/\s+/g, '')
  assert.equal(normalize(actual.text), normalize(expected.text), 'Body text changed during publication')
  const formulaText = formula => formula.replace(/\r?\n/g, '')
  assert.deepEqual(actual.formulas.map(formulaText), expected.formulas.map(formulaText), 'Formula mismatch')
  assert.deepEqual(actual.cells.map(normalize), expected.cells.map(normalize), 'Table cell mismatch')
  assert.equal(actual.tables, expected.tables, 'Table count mismatch')
  assert.equal(actual.images.length, expected.images.length, 'Image count mismatch')
  assert.deepEqual(actual.images.map(image => normalize(image.caption)), expected.images.map(image => normalize(image.caption)), 'Image caption mismatch')
  assert.deepEqual(actual.links.map(link => new URL(link).href), expected.links.map(link => new URL(link).href), 'Link mismatch')
  return { formulas: actual.formulas.length, tables: actual.tables, cells: actual.cells.length, images: actual.images.length, links: actual.links.length, headings: actual.headings.length }
}
