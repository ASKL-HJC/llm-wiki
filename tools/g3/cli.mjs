import fs from 'node:fs'
import path from 'node:path'
import { execFileSync } from 'node:child_process'
import { fileURLToPath } from 'node:url'

export const root = fileURLToPath(new URL('../../', import.meta.url))
export const privateDir = path.join(root, 'logs/g3/feishu')
export const readJSON = file => JSON.parse(fs.readFileSync(file, 'utf8'))
export function saveJSON(file, value) {
  fs.mkdirSync(path.dirname(file), { recursive: true })
  fs.writeFileSync(file + '.tmp', JSON.stringify(value, null, 2) + '\n')
  fs.renameSync(file + '.tmp', file)
}

export function lark(args, record, identity = 'user') {
  const entry = path.join(process.env.APPDATA, 'npm/node_modules/@larksuite/cli/scripts/run.js')
  let output
  try {
    output = execFileSync(process.execPath, [entry, ...args, '--as', identity, '--profile', 'research-wiki'], {
      cwd: root, encoding: 'utf8', maxBuffer: 16 * 1024 * 1024, timeout: 120000, stdio: ['ignore', 'pipe', 'pipe'],
    })
  } catch (error) {
    if (record) saveJSON(path.join(privateDir, record + '.json'), { exit_code: error.status, stdout: error.stdout, stderr: error.stderr })
    throw error
  }
  const response = JSON.parse(output)
  if (record) saveJSON(path.join(privateDir, record + '.json'), response)
  if (!response.ok) throw new Error(JSON.stringify(response))
  return response.data
}

export function fetchDocument(page, record) {
  return lark(['docs', '+fetch', '--doc', page.doc_token, '--detail', 'full', '--doc-format', 'xml'], record).document
}
