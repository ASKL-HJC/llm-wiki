import test from 'node:test'
import assert from 'node:assert/strict'
import { publishPage, ConflictError } from './sync.mjs'
import { hash, remoteHash, verifyReadback } from './content.mjs'

const xml = '<title>test</title><p>baseline <a href="https://example.org">source</a></p>'
function fixture(content = xml) {
  const page = { doc_token: 'doc', wiki_node_token: 'node', last_remote_hash: remoteHash(xml),
    last_successful_source_hash: 'same', last_successful_payload_hash: hash(xml) }
  const state = { pages: { 'T-0001': page } }
  const calls = []
  let remote = { content, revision_id: 7 }
  const adapter = {
    fetch: () => ({ ...remote }),
    save: () => calls.push('save'),
    write: (page, body, revision) => {
      calls.push({ doc: page.doc_token, revision })
      assert.equal(revision, remote.revision_id)
      remote = { content: body, revision_id: revision + 1 }
      return { result: 'success' }
    },
  }
  return { page, state, calls, adapter }
}

test('unchanged local content checks the remote body before skipping', () => {
  const f = fixture(xml.replace('baseline', 'human edit'))
  assert.throws(() => publishPage('T-0001', { xml, source_hash: 'same' }, f.state, f.adapter), ConflictError)
  assert.equal(f.page.status, 'conflict')
  assert(f.calls.every(call => call === 'save'))
})

test('revision-only changes with identical body can skip without writing', () => {
  const f = fixture()
  assert.equal(publishPage('T-0001', { xml, source_hash: 'same' }, f.state, f.adapter).status, 'skipped_unchanged')
  assert(f.calls.every(call => call === 'save'))
})

test('local update uses observed revision and retains target identity', () => {
  const f = fixture(), updated = xml.replace('baseline', 'local update')
  const result = publishPage('T-0001', { xml: updated, source_hash: 'new' }, f.state, f.adapter)
  assert.equal(result.status, 'body_written_and_readback_verified')
  assert.deepEqual(f.calls.find(call => typeof call === 'object'), { doc: 'doc', revision: 7 })
  assert.equal(f.page.wiki_node_token, 'node')
  assert.equal(f.page.revision_id, 8)
})

test('write failure preserves target and successful baseline for retry', () => {
  const f = fixture(), previous = f.page.last_remote_hash
  f.adapter.write = () => { throw new Error('permission denied') }
  assert.throws(() => publishPage('T-0001', { xml, source_hash: 'new' }, f.state, f.adapter), /permission denied/)
  assert.equal(f.page.status, 'body_failed')
  assert.equal(f.page.doc_token, 'doc')
  assert.equal(f.page.last_remote_hash, previous)
  assert.equal(f.page.last_successful_source_hash, 'same')
})

test('partial success and silent text or link loss cannot be accepted', () => {
  const f = fixture()
  f.adapter.write = () => ({ result: 'partial_success' })
  assert.throws(() => publishPage('T-0001', { xml, source_hash: 'new' }, f.state, f.adapter), /Partial/)
  assert.throws(() => verifyReadback(xml, xml.replace('baseline', '')), /Body text/)
  assert.throws(() => verifyReadback(xml, xml.replace('https://example.org', 'https://other.org')), /Link/)
})

test('body hash ignores block IDs but detects formula and link changes', () => {
  assert.equal(remoteHash(xml), remoteHash(xml.replace('<p>', '<p id="new-block">')))
  assert.notEqual(remoteHash(xml), remoteHash(xml.replace('https://example.org', 'https://other.org')))
  assert.notEqual(remoteHash('<p><latex>x^2</latex></p>'), remoteHash('<p><latex>x^3</latex></p>'))
})
