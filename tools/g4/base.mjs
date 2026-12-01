import fs from 'node:fs'
import path from 'node:path'
import { lark, root, readJSON, saveJSON } from '../g3/cli.mjs'

export { root, readJSON, saveJSON }
export const privateDir = path.join(root, 'logs/g4/feishu')
export const target = readJSON(path.join(root, 'config/feishu-targets.json')).base
export const mapFile = path.join(root, 'config/feishu-base-map.json')
export const runId = new Date().toISOString().replace(/[:.]/g, '-')
fs.mkdirSync(privateDir, { recursive: true })

export function base(command, args = [], label = command) {
  const record = path.join(privateDir, `${runId}-${label}.json`)
  try {
    const data = lark(['base', command, '--base-token', target.app_token, '--table-id', target.table_id, ...args])
    saveJSON(record, { status: 'success', data })
    return data
  } catch (error) {
    saveJSON(record, { status: 'failed', message: error.message, stdout: error.stdout, stderr: error.stderr })
    throw error
  }
}

export function payload(name, data) {
  const file = path.join(privateDir, name + '.json')
  saveJSON(file, data)
  return '@' + file
}

export function records(args = [], label = 'records') {
  const matrix = base('+record-list', ['--format', 'json', '--limit', '200', ...args], label)
  if (matrix.has_more) throw new Error('More than 200 records; handle the returned pagination before synchronizing')
  return matrix.record_id_list.map((id, index) => ({ id,
    fields: Object.fromEntries(matrix.fields.map((name, column) => [name, matrix.data[index][column]])),
  }))
}
