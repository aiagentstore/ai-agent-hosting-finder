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
    if(p.comparison){
      const c=p.comparison
      date(c.reviewed)
      checkText(c.plan,c.term,c.pricing,c.growth,c.usage,c.agents,c.capacity,c.mapAgents,c.unit)
      assert(['standard','renewal','metered','unknown','unavailable'].includes(c.basis))
      assert.equal(c.monthly===null,['unknown','unavailable'].includes(c.basis))
      if(c.billing==='separate')assert.equal(c.usage,'No AI usage included')
      if(c.billing==='included'){
        const {map,atLimit,details,example}=c.allowance??{}
        checkText(map,atLimit,details,example)
        assert(map.length<=24)
      }else assert.equal(c.allowance,undefined)
      if(c.prepay){
        assert(Array.isArray(c.prepay)&&c.prepay.length)
        for(const offer of c.prepay){
          assert(Number.isInteger(offer.months)&&offer.months>=2)
          assert(Number.isFinite(offer.total)&&offer.total>0)
          if(offer.renewalMonthly!=null)assert(Number.isFinite(offer.renewalMonthly)&&offer.renewalMonthly>0)
        }
      }
      assert(['included','credits','separate','unknown'].includes(c.billing))
      assert(['USD','EUR'].includes(c.currency))
      assert(c.monthly===null||(Number.isFinite(c.monthly)&&c.monthly>=0))
      assert(Array.isArray(c.steps)&&c.steps.length===4)
      assert(c.steps.every(x=>['host','customer','unknown'].includes(x)))
      assert(Array.isArray(c.sources)&&c.sources.length>0)
      for(const src of c.sources){
        const url=new URL(src)
        assert(url.protocol==='https:' && !url.username && !url.password)
      }
    }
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
