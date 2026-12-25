import assert from 'node:assert/strict'

export function validate(data) {
  function date(value) {
    assert.match(value, /^\d{4}-\d{2}-\d{2}$/)
    assert.equal(new Date(value).toISOString().slice(0,10),value)
  }
  function checkText(...values) {
    for(const text of values) {
      assert(typeof text === 'string' && text.trim().length > 1)
      assert(!/[<>|\r\n]/.test(text))
    }
  }
  const slug = /^[a-z]+(?:-[a-z]+)*$/
  const { groups, providers, capabilities } = data
  assert.equal(data.schemaVersion,'1.1')
  date(data.reviewed)
  const ids = Object.values(groups).flatMap(Object.keys)
  assert.deepEqual(ids.slice().sort(),Object.keys(capabilities).sort())
  for(const [name,group] of Object.entries(groups)) {
    checkText(name,...Object.values(group))
    for(const id of Object.keys(group)) {
      assert.match(id,slug)
      const {problem,useCase,value} = capabilities[id]
      checkText(problem,useCase,value)
      assert(providers.some(p=>Object.hasOwn(p.features,id)),id)
    }
  }
  assert.equal(new Set(providers.map(p=>p.id)).size,providers.length)
  for(const p of providers) {
    assert.match(p.id,slug)
    checkText(p.name,p.vendor,p.summary,p.limit)
    assert.deepEqual(Object.keys(p.features).sort(),Object.keys(p.details).sort())
    for(const [key,pair] of Object.entries(p.features)) {
      assert(ids.includes(key),key)
      assert(Array.isArray(pair) && pair.length===2)
      const [ref,note] = pair
      const {where,limits,reviewed,availability,evidence} = p.details[key]
      checkText(note,where,limits)
      date(reviewed)
      assert(['listed','conditional'].includes(availability))
      assert(['public-documentation','maintainer-review'].includes(evidence))
      const url = new URL(p.sources[ref])
      assert(url.protocol==='https:' && !url.username && !url.password)
    }
    for(const item of p.roadmap) {
      assert.match(item.id,slug)
      assert(!Object.hasOwn(p.features,item.id))
      assert.equal(item.status,'coming-soon')
      assert.equal(item.evidence,'maintainer-announcement')
      checkText(item.name,item.note)
      date(item.reviewed)
    }
  }
}
