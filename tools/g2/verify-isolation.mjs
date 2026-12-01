import fs from 'node:fs'
import path from 'node:path'
import os from 'node:os'
import assert from 'node:assert/strict'
import crypto from 'node:crypto'
import { execFileSync } from 'node:child_process'
import { fileURLToPath } from 'node:url'

const root = fileURLToPath(new URL('../../', import.meta.url))
const log = path.resolve(process.argv[2] ?? path.join(root, 'logs/g2/isolation'))
const scratch = fs.mkdtempSync(path.join(os.tmpdir(), 'llm-wiki-g2-isolation-'))
const candidate = path.join(scratch, 'candidate')
const runtime = path.join(scratch, 'runtime')
const registry = JSON.parse(fs.readFileSync(path.join(root, 'catalog/pages.json'), 'utf8'))
const hash = bytes => crypto.createHash('sha256').update(bytes).digest('hex')
const privateMarker = 'PRIVATE_CANARY_' + crypto.randomUUID().replaceAll('-', '')
const publicMarker = 'PUBLIC_CONTROL_' + crypto.randomUUID().replaceAll('-', '')
const privateFiles = ['private/private-do-not-export.md', 'raw/private-do-not-export.md', 'raw/private-do-not-export.pdf', 'wiki/private-do-not-export.md', 'wiki/assets/private-do-not-export.svg', 'reading/S-0001/assets/private-do-not-export.svg', 'logs/private-do-not-export.md', 'config/access.local.json', '.env']
fs.mkdirSync(log, { recursive: true })
function write(relative, content) {
  const target = path.join(candidate, relative)
  fs.mkdirSync(path.dirname(target), { recursive: true })
  fs.writeFileSync(target, content)
}
const inputs = [...new Set(['catalog/pages.json', 'config/quartz.config.ts', 'tools/g2/prepare.mjs', 'tools/g2/build.mjs', ...registry.pages.map(p => p.path), ...registry.navigation, ...registry.pages.filter(p => p.reading_body).map(p => p.reading_body.source), ...registry.local_build_assets.map(a => a.source)])]
for (const file of inputs) write(file, fs.readFileSync(path.join(root, file)))
for (const file of privateFiles) write(file, '---\ntitle: Private isolation probe\n---\n' + privateMarker + '\n')
const topic = registry.pages.find(p => p.page_id === 'T-0001').path
fs.appendFileSync(path.join(candidate, topic), '\n\n' + publicMarker + '\n')

// Exercise sitemap output in the probe; the normal local configuration disables it.
const configFile = path.join(candidate, 'config/quartz.config.ts')
let config = fs.readFileSync(configFile, 'utf8')
assert(config.includes('enableSiteMap: false'))
config = config.replace('enableSiteMap: false', 'enableSiteMap: true').replace("pageTitle: '科研型 LLM Wiki',", "pageTitle: '科研型 LLM Wiki',\n    baseUrl: 'isolation.invalid',")
fs.writeFileSync(configFile, config)
const originalRuntime = path.join(root, 'tools/quartz-runtime')
fs.cpSync(originalRuntime, runtime, { recursive: true, filter: file => !file.split(/[\\/]/).some(part => ['node_modules', '.quartz-cache', '.git'].includes(part)) })
fs.symlinkSync(fs.realpathSync(path.join(originalRuntime, 'node_modules')), path.join(runtime, 'node_modules'), 'junction')
fs.mkdirSync(path.join(candidate, 'tools'), { recursive: true })
fs.symlinkSync(originalRuntime, path.join(candidate, 'tools/quartz-runtime'), 'junction')
const output = path.join(candidate, 'build/isolation-output')
const buildLog = path.join(scratch, 'build-log')
execFileSync(process.execPath, ['tools/g2/build.mjs', runtime, output, buildLog], { cwd: candidate, stdio: 'pipe' })
const prepared = JSON.parse(fs.readFileSync(path.join(buildLog, 'prepared.json'), 'utf8'))
function filesIn(directory, base = directory) {
  return fs.readdirSync(directory).flatMap(name => {
    const target = path.join(directory, name)
    return fs.statSync(target).isDirectory() ? filesIn(target, base) : [path.relative(base, target).replaceAll('\\', '/')]
  })
}
const expectedMarkdown = [...registry.pages.map(p => p.path), ...registry.navigation].map(file => file.slice(5)).sort()
assert.deepEqual(filesIn(prepared.content).filter(f => f.endsWith('.md')).sort(), expectedMarkdown)
const allowedReadingAssets = registry.local_build_assets.map(a => a.destination).sort()
assert.deepEqual(filesIn(prepared.content).filter(f => f.startsWith('papers/assets/')).sort(), allowedReadingAssets)
const scan = () => {
  const files = filesIn(output)
  const leaks = files.filter(file => file.includes('private-do-not-export') || fs.readFileSync(path.join(output, file)).includes(Buffer.from(privateMarker)))
  assert.deepEqual(leaks, [], 'Private probe escaped the build allowlist')
  return files
}
let files = scan()
assert(fs.readFileSync(path.join(output, 'topics/T-0001.html'), 'utf8').includes(publicMarker), 'Positive HTML control missing')
const indexFile = files.find(file => file.endsWith('contentIndex.json'))
assert(indexFile, 'Search index missing')
const index = JSON.parse(fs.readFileSync(path.join(output, indexFile), 'utf8'))
assert.equal(Object.keys(index).length, expectedMarkdown.length)
assert(fs.readFileSync(path.join(output, indexFile), 'utf8').includes(publicMarker), 'Positive search control missing')
const sitemap = fs.readFileSync(path.join(output, 'sitemap.xml'), 'utf8')
assert(sitemap.includes('topics/T-0001'))
assert.equal((sitemap.match(/<url>/g) ?? []).length, expectedMarkdown.length)
for (const asset of registry.local_build_assets) assert.equal(hash(fs.readFileSync(path.join(root, asset.source))), hash(fs.readFileSync(path.join(output, asset.destination))), 'Asset changed: ' + asset.destination)
assert(!files.some(file => file.endsWith('.pdf') || file.endsWith('.env') || file.endsWith('conversation.json')))

// A deliberately contaminated output must be rejected by the same scanner.
const contamination = path.join(output, 'scanner-negative-control.txt')
try {
  fs.writeFileSync(contamination, privateMarker)
  assert.throws(scan, /Private probe escaped/)
} finally {
  fs.unlinkSync(contamination)
}
files = scan()
const report = { checked_at: new Date().toISOString(), result: 'pass', scope: 'Current local-preview page registry and asset allowlist; no deployment or publication flags changed', scratch, private_probe_files: privateFiles, private_marker: privateMarker, positive_marker: publicMarker, expected_markdown_pages: expectedMarkdown.length, actual_markdown_pages: expectedMarkdown.length, source_assets_allowlisted: allowedReadingAssets.length, staged_reading_assets_exact: true, output_files_scanned: files.length, html_files_scanned: files.filter(f => f.endsWith('.html')).length, search_index_entries: Object.keys(index).length, sitemap_urls: (sitemap.match(/<url>/g) ?? []).length, sitemap_probe_enabled_only_in_isolation: true, private_marker_occurrences: 0, private_file_names_in_output: 0, scanner_negative_control_detected: true, positive_html_and_search_controls_found: true, original_sources_modified: false, original_dependency_installation_changed: false, public_publication_approved: false, remote_writes: false }
fs.writeFileSync(path.join(log, 'result.json'), JSON.stringify(report, null, 2) + '\n')
fs.copyFileSync(path.join(buildLog, 'quartz-build.log'), path.join(log, 'quartz-build.log'))
fs.writeFileSync(path.join(log, 'output-inventory.json'), JSON.stringify(files, null, 2) + '\n')
console.log(JSON.stringify({ result: report.result, pages: expectedMarkdown.length, assets: allowedReadingAssets.length, output_files: files.length, leaks: 0, negative_control: 'detected' }))
