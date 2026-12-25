import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { validate } from './validate.mjs'
import { guide, profile } from './sections.mjs'
const data = JSON.parse(readFileSync('docs/providers.json'))
const teams = data.providers.find(p=>p.id==='ai-agent-teams')
test('all claims resolve to a category, source, explanation and constraints',()=>validate(data))
test('a provider cannot silently lose a detail, reuse a roadmap item or cite an invalid URL',()=>{
  for(const mutate of [
    p=>delete p.details.voice,
    p=>delete p.comparison.allowance.atLimit,
    p=>delete p.comparison.allowance,
    p=>p.comparison.billing='unknown',
    p=>p.roadmap.push({...teams.roadmap[0],id:'voice'}),
    p=>p.sources.teams='http://example.org',
    p=>p.details.voice.reviewed='2026-02-31',
    p=>p.features.voice.push('incompatible third field')
  ]) {
    const d=structuredClone(data)
    mutate(d.providers.find(p=>p.id===teams.id))
    assert.throws(()=>validate(d))
  }
})
test('voice scope, decisions and announcement are distinct',()=>{
  for(const id of ['blockers','suggestions','voice','team-voice','agent-call','discuss','news-audio','daily-news','listen','android']) assert(teams.features[id])
  assert.equal(teams.details['agent-call'].availability,'conditional')
  assert.equal(teams.features.ios,undefined)
  assert(teams.roadmap.some(v=>v.id==='ios'))
})
test('HTML and guide include every capability and prevent markup injection',()=>{
  for(const p of data.providers) {
    const html=profile(data,p)
    assert.equal((html.match(/data-id=/g)||[]).length,Object.keys(p.features).length)
    const md=guide(data,p)
    for (const id of Object.keys(p.features)) {
      assert(html.includes('data-id="'+id+'"'))
      assert(md.includes('/#'+id+')'))
    }
  }
  const p=structuredClone(teams)
  p.features.voice[1]='<img onerror=alert(0)>'
  assert(!profile(data,p).includes('<img'))
})
