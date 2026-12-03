import assert from 'node:assert/strict'
import { remoteHash, verifyReadback, inspectXML, hash } from './content.mjs'

export class ConflictError extends Error {
  constructor(id, revision) {
    super(`${id}: remote body changed at revision ${revision}; collect the remote edit before publishing`)
    this.name = 'ConflictError'
  }
}

export function anchorsFor(xml) {
  const content = inspectXML(xml)
  const anchors = {}
  for (const heading of content.headings) {
    const slug = heading.text.toLowerCase().replace(/[^\p{L}\p{N}\s_-]/gu, '').replace(/\s/g, '-')
    if (heading.id) anchors[slug] = heading.id
    const reference = heading.text.match(/^(R\d{2,})\b/)
    if (reference && heading.id) anchors[reference[1].toLowerCase()] = heading.id
    if (heading.text === '跨论文综合与记录口径' && heading.id) anchors['跨论文综合待审定'] = heading.id
  }
  // Evidence IDs occur inside table paragraphs; use real remote paragraph IDs.
  for (const match of xml.matchAll(/<p\b[^>]*\bid="([^"]+)"[^>]*>\s*(?:<code>)?(CL-T0001-\d{3})(?:<\/code>)?\s*<\/p>/g)) {
    anchors[match[2].toLowerCase()] = match[1]
  }
  return anchors
}

export function publishPage(id, rendered, state, adapter) {
  const page = state.pages[id]
  assert(page?.doc_token && page?.wiki_node_token, 'Two-stage target mapping is required')
  const before = adapter.fetch(page, id + '-before')
  const currentHash = remoteHash(before.content)
  page.last_observed_revision_id = before.revision_id
  // A write may have succeeded before its acknowledgement/readback was lost.
  // Accept it only when the current remote body matches that exact attempt.
  if (['writing_body', 'body_failed'].includes(page.status) && page.last_attempt_payload_hash === hash(rendered.xml)) {
    try {
      const verified = verifyReadback(rendered.xml, before.content)
      Object.assign(page, {
        status: 'body_written_and_readback_verified',
        last_successful_source_hash: rendered.source_hash,
        last_successful_payload_hash: hash(rendered.xml),
        last_remote_hash: currentHash, revision_id: before.revision_id,
        last_successful_sync_at: new Date().toISOString(), anchors: anchorsFor(before.content),
      })
      delete page.last_error
      adapter.save(state)
      return { page_id: id, status: page.status, recovered_completed_write: true, remote_revision: before.revision_id, ...verified }
    } catch { /* A nonmatching body still goes through the conflict check below. */ }
  }
  if (!page.last_remote_hash || currentHash !== page.last_remote_hash) {
    page.status = 'conflict'
    adapter.save(state)
    throw new ConflictError(id, before.revision_id)
  }
  if (page.last_successful_source_hash === rendered.source_hash && page.last_successful_payload_hash === hash(rendered.xml)) {
    page.status = 'skipped_unchanged'
    adapter.save(state)
    return { page_id: id, status: page.status, remote_revision: before.revision_id }
  }
  page.status = 'writing_body'
  page.last_attempt_payload_hash = hash(rendered.xml)
  adapter.save(state)
  try {
    // The revision read above is passed through: never write unconditionally to latest.
    const write = adapter.write(page, rendered.xml, before.revision_id, id)
    assert.equal(write.result, 'success', 'Partial or failed remote write')
    assert.equal(write.warnings?.length || 0, 0, 'Remote write returned degradation warnings')
    const after = adapter.fetch(page, id + '-after')
    const verified = verifyReadback(rendered.xml, after.content)
    Object.assign(page, {
      status: 'body_written_and_readback_verified',
      last_successful_source_hash: rendered.source_hash,
      last_successful_payload_hash: hash(rendered.xml),
      last_remote_hash: remoteHash(after.content),
      revision_id: after.revision_id,
      last_successful_sync_at: new Date().toISOString(),
      anchors: anchorsFor(after.content),
    })
    delete page.last_error
    adapter.save(state)
    return { page_id: id, status: page.status, remote_revision: after.revision_id, ...verified }
  } catch (error) {
    // Keep target identity and the previous successful baseline on every failure.
    page.status = 'body_failed'
    page.last_error = error.message
    adapter.save(state)
    throw error
  }
}
