import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { fileURLToPath } from 'node:url'
import test from 'node:test'

const root = fileURLToPath(new URL('../../', import.meta.url))
const registry = JSON.parse(fs.readFileSync(path.join(root, 'catalog/pages.json'), 'utf8'))
const walk = directory => fs.readdirSync(directory, { withFileTypes: true }).flatMap(entry => entry.isDirectory() ? walk(path.join(directory, entry.name)) : [path.join(directory, entry.name)])

function fixture(t) {
  const candidate = fs.mkdtempSync(path.join(os.tmpdir(), 'llm-wiki-pages-test-'))
  const files = ['catalog/pages.json', 'config/publish.yaml', 'config/quartz.config.ts', 'tools/g2/prepare.mjs', ...registry.pages.map(page => page.path), ...registry.navigation, ...registry.pages.filter(page => page.reading_body).map(page => page.reading_body.source), ...registry.local_build_assets.map(asset => asset.source)]
  for (const file of files) {
    const destination = path.join(candidate, file)
    fs.mkdirSync(path.dirname(destination), { recursive: true })
    fs.copyFileSync(path.join(root, file), destination)
  }
  fs.symlinkSync(path.join(root, 'tools/quartz-runtime'), path.join(candidate, 'tools/quartz-runtime'), 'junction')
  const staged = []
  t.after(() => {
    for (const directory of [...staged, candidate]) {
      assert.equal(path.dirname(directory), path.resolve(os.tmpdir()))
      fs.rmSync(directory, { recursive: true, force: true })
    }
  })
  return {
    candidate,
    prepare(target = 'pages') {
      const run = spawnSync(process.execPath, ['tools/g2/prepare.mjs', target], { cwd: candidate, encoding: 'utf8' })
      if (run.status === 0) staged.push(path.dirname(JSON.parse(run.stdout).content))
      return run
    },
  }
}

test('public staging includes only approved inputs and keeps the local preview configuration', t => {
  const { candidate, prepare } = fixture(t)
  for (const file of ['wiki/private-probe.md', 'raw/private-probe.md', 'inbox/g1-inputs/assets/private-probe.svg']) {
    const destination = path.join(candidate, file)
    fs.mkdirSync(path.dirname(destination), { recursive: true })
    fs.writeFileSync(destination, 'PRIVATE_PAGES_PROBE')
  }
  const run = prepare()
  assert.equal(run.status, 0, run.stderr)
  const prepared = JSON.parse(run.stdout)
  const files = walk(prepared.content)
  const approvedPages = JSON.parse(fs.readFileSync(path.join(candidate, 'config/publish.yaml'), 'utf8')).web.page_allowlist
  assert.equal(files.filter(file => file.endsWith('.md')).length, approvedPages.length)
  assert.equal(files.filter(file => file.endsWith('.svg')).length, registry.local_build_assets.length)
  assert(!files.some(file => fs.readFileSync(file).includes(Buffer.from('PRIVATE_PAGES_PROBE'))))
  const markdown = files.filter(file => file.endsWith('.md')).map(file => fs.readFileSync(file, 'utf8')).join('\n')
  assert(!/^- (?:本地原文|原文件)：/m.test(markdown))
  const config = fs.readFileSync(prepared.config, 'utf8')
  assert(config.includes('askl-hjc.github.io/llm-wiki'))
  assert(config.includes("content: '/llm-wiki/assets/katex/katex.min.css'"))
  const local = prepare('local')
  assert.equal(local.status, 0, local.stderr)
  const preview = JSON.parse(local.stdout)
  assert(fs.readFileSync(preview.config, 'utf8').includes("content: '/assets/katex/katex.min.css'"))
  assert(fs.readFileSync(path.join(preview.content, 'papers/P-0001.md'), 'utf8').includes('本地原文：'))
})

test('public staging rejects disabled publishing and an unapproved page', t => {
  const { candidate, prepare } = fixture(t)
  const policyFile = path.join(candidate, 'config/publish.yaml')
  const policy = JSON.parse(fs.readFileSync(policyFile, 'utf8'))
  policy.web.enabled = false
  fs.writeFileSync(policyFile, JSON.stringify(policy))
  assert.match(prepare().stderr, /Public Pages must be enabled explicitly/)
  policy.web.enabled = true
  fs.writeFileSync(policyFile, JSON.stringify(policy))
  const topic = path.join(candidate, 'wiki/topics/T-0001.md')
  fs.writeFileSync(topic, fs.readFileSync(topic, 'utf8').replace('publish_web: true', 'publish_web: false'))
  assert.match(prepare().stderr, /Page is not approved for web/)
})


test('new paper pages assemble their reading and corrections without exporting the raw archive', t => {
  const { prepare } = fixture(t)
  const run = prepare()
  assert.equal(run.status, 0, run.stderr)
  const content = JSON.parse(run.stdout).content
  const swift = fs.readFileSync(path.join(content, 'papers/P-0017.md'), 'utf8')
  assert(swift.includes('后续技术纠正：赛道信息、残差辨识与 zero-shot'))
  assert(swift.includes('原来的表述不够严谨') || swift.includes('重新核对了 Nature'))
  for (const id of ['P-0016', 'P-0017', 'P-0018', 'P-0019']) {
    const text = fs.readFileSync(path.join(content, 'papers', id + '.md'), 'utf8')
    assert(!text.includes('阅读正文由对应来源副本装配'))
  }
  assert(!fs.existsSync(path.join(content, 'raw')))
})

test('reading assembly rejects a raw archive as a reading body', t => {
  const { candidate, prepare } = fixture(t)
  const file = path.join(candidate, 'catalog/pages.json')
  const registry = JSON.parse(fs.readFileSync(file, 'utf8'))
  registry.pages.find(page => page.page_id === 'P-0017').reading_body.source = 'raw/private-probe.md'
  fs.writeFileSync(file, JSON.stringify(registry))
  fs.mkdirSync(path.join(candidate, 'raw'), { recursive: true })
  fs.writeFileSync(path.join(candidate, 'raw/private-probe.md'), '# Raw archive\nPRIVATE_SOURCE_PROBE')
  assert.match(prepare().stderr, /Unsupported reading body source/)
})
