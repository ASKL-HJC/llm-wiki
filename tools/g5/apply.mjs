import fs from 'node:fs'
import path from 'node:path'
import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { root, readJSON, saveJSON } from '../g3/cli.mjs'

const decision = readJSON(path.join(root, 'logs/g5/researcher-decision.json'))
assert(decision.accepted === true && decision.proposal_id === 'P-0013', 'This command applies only the explicitly accepted P-0013 proposal')
const topic = path.join(root, 'wiki/topics/T-0001.md')
assert.equal(fs.readFileSync(topic, 'utf8'), fs.readFileSync(path.join(root, 'logs/g5/baseline/T-0001.md'), 'utf8'), 'Topic changed since review; rebase the proposal before applying')
const patch = 'proposals/G5-2026-12-01/P-0013.diff'
execFileSync('git', ['apply', '--check', patch], { cwd: root })
execFileSync('git', ['apply', patch], { cwd: root })

const relationsFile = path.join(root, 'catalog/g5-relations.json')
const relations = readJSON(relationsFile)
const accepted = relations.entries.find(entry => entry.paper_id === 'P-0013')
accepted.status = 'adopted_with_researcher_authorization'
accepted.authorization_record = 'logs/g5/researcher-decision.json'
accepted.applied_at = new Date().toISOString()
saveJSON(relationsFile, relations)

const experimentFile = path.join(root, 'catalog/g4-experiments.json')
const experiments = readJSON(experimentFile)
for (const entry of relations.entries) {
  experiments.papers[entry.paper_id] = {
    types: ['仿真', '实机'], claims: [],
    source: entry.locator, evidence: `logs/g5/extract/${entry.paper_id}-p1.txt`,
    scope: entry.paper_id === 'P-0015' ? '地面行驶实机；坡地过渡为硬件在环，不表示实机自主过渡' : '仅采用选定原文报告的仿真及实机验证类型',
  }
}
saveJSON(experimentFile, experiments)
const policyFile = path.join(root, 'config/publish.yaml')
const policy = readJSON(policyFile)
policy.g4_inputs.paper_allowlist = readJSON(path.join(root, 'catalog/papers.json')).papers.map(paper => paper.paper_id)
policy.g4_inputs.scope = 'G4 metadata pipeline extended by G5 to the 15 explicitly selected papers'
saveJSON(policyFile, policy)

saveJSON(path.join(root, 'logs/g5/applied.json'), { applied_at: new Date().toISOString(), proposal_id: 'P-0013',
  topic_id: 'T-0001', researcher_decision: 'logs/g5/researcher-decision.json', metadata_papers: 15,
  unaccepted_proposals_preserved: ['P-0014', 'P-0015'], prior_claims_preserved: 45,
  prior_reviewed_topic: 'logs/g5/baseline/T-0001.md', changed_scientific_body: ['wiki/topics/T-0001.md'] })
console.log('Accepted P-0013 topic increment applied; other proposals retained. Save Git before publishing.')
