import fs from 'node:fs'
import path from 'node:path'
import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { fileURLToPath } from 'node:url'

const root = fileURLToPath(new URL('../../', import.meta.url))
const runtime = path.resolve(process.argv[2] ?? path.join(root, 'tools/quartz-runtime'))
const output = path.resolve(process.argv[3] ?? path.join(root, 'build/g2/accepted-output'))
const log = path.resolve(process.argv[4] ?? path.join(root, 'logs/g2/build'))
const target = process.argv[5] ?? 'local'
assert(output.startsWith(path.join(root, 'build') + path.sep), 'Output must stay inside this checkout’s build directory')
assert(fs.existsSync(path.join(runtime, 'quartz/bootstrap-cli.mjs')), 'Prepare the pinned Quartz runtime first')
fs.mkdirSync(log, { recursive: true })
const historical = path.join(root, 'logs/g2/pages/prepared.json')
const previous = fs.existsSync(historical) ? fs.readFileSync(historical) : null
let prepared
try {
  prepared = JSON.parse(execFileSync(process.execPath, ['tools/g2/prepare.mjs', target], { cwd: root, encoding: 'utf8' }))
} finally {
  if (previous) fs.writeFileSync(historical, previous)
  else if (fs.existsSync(historical)) fs.unlinkSync(historical)
}
prepared.output = output
fs.copyFileSync(prepared.config, path.join(runtime, 'quartz.config.ts'))
fs.writeFileSync(path.join(log, 'prepared.json'), JSON.stringify(prepared, null, 2) + '\n')
const descriptor = fs.openSync(path.join(log, 'quartz-build.log'), 'w')
try {
  execFileSync(process.execPath, ['quartz/bootstrap-cli.mjs', 'build', '-d', prepared.content, '-o', output, '--concurrency=1'], { cwd: runtime, stdio: ['ignore', descriptor, descriptor] })
} finally {
  fs.closeSync(descriptor)
}
// Quartz's static glob follows ancestor gitignore rules; restore only these pinned assets.
const bundledStatic = ['icon.png', 'og-image.png', 'giscus/dark.css', 'giscus/light.css']
for (const file of bundledStatic) {
  const target = path.join(output, 'static', file)
  fs.mkdirSync(path.dirname(target), { recursive: true })
  fs.copyFileSync(path.join(runtime, 'quartz/static', file), target)
}
const report = { built_at: new Date().toISOString(), result: 'pass', runtime, output, content: prepared.content, target, base_url: prepared.base_url, node: process.version, historical_prepared_preserved: true, bundled_static_assets: bundledStatic, deployment: false }
fs.writeFileSync(path.join(log, 'build.json'), JSON.stringify(report, null, 2) + '\n')
console.log(JSON.stringify(report))
