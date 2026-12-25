import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {initial, link, readView, priorities, measure, presets} from './docs/explorer/model.mjs'
import {camera} from './docs/explorer/world.mjs'
const {providers,capabilities}=JSON.parse(readFileSync('docs/providers.json'))

test('map questions have published evidence and equal weight capacity',()=>{
  const keys=priorities.flatMap(([,keys])=>keys)
  assert.equal(new Set(keys).size,40)
  for(const key of keys)assert(Object.hasOwn(capabilities,key))
  for(const [,keys] of priorities)assert.equal(keys.length,5)
  for(const weights of Object.values(presets)){
    for(const p of providers){
      const m=measure(p,weights)
      assert(m.coordinates.every(v=>v>=0&&v<=100))
      assert(m.coverage>=0&&m.coverage<=100)
      assert.equal(m.matches.length+m.conditional.length+m.unknown.length+m.planned.length,5*weights.filter(Boolean).length)
    }
  }
})
test('conditional, unknown, disabled and roadmap claims are distinct',()=>{
  const p={features:{ssh:[],terminal:[]},details:{ssh:{availability:'listed'},terminal:{availability:'conditional'}},roadmap:[{id:'docker'}]}
  const result=measure(p,[0,0,10,0,0,0])
  assert.deepEqual(result.coordinates,[0,10,0])
  assert.equal(result.coverage,20)
  assert.deepEqual(result.conditional,['terminal'])
  assert.deepEqual(result.unknown,['capacity','lifecycle'])
  assert.deepEqual(result.planned,['docker'])
  assert.equal(measure(p,[0,0,0,0,0,0]).coverage,null)
  assert.equal(measure(p,[0,0,2,6,0,0]).coverage,5)
  assert.deepEqual(measure({...p,id:'ai-agent-teams'},[0,0,10,0,0,0]).coordinates,result.coordinates)
})
test('shared map and list views round-trip and invalid links fall back safely',()=>{
  for(const {id} of providers){
    for(const list of [true,false]){
      const state={weights:[0,1,2,6,10,7,3,9],host:id,yaw:-103,pitch:57,zoom:115,list}
      assert.deepEqual(readView(link(state),providers),state)
    }
  }
  assert.deepEqual(readView('#host=__proto__&w=0,0,0,12,0,-1&yaw=bad&zoom=3.0',providers),initial)
  assert.equal(readView('#pitch=999',providers).pitch,70)
  assert.equal(readView('#zoom=-90',providers).zoom,65)
})
test('orbit moves depth into the horizontal plane without scaling the data',()=>{
  const [x,y,z]=camera([1,2,3],90,0)
  assert(Math.abs(x+3)<1e-8 && y===-2 && Math.abs(z-1)<1e-8)
})
test('legacy links preserve six priorities and leave new weights off',()=>{
  const parsed=readView('#host=goclaw&w=7,1,10,8,0,3&yaw=62&view=list',providers)
  assert.deepEqual(parsed.weights,[7,1,10,8,0,3,0,0])
  assert.equal(parsed.host,'goclaw')
  assert.equal(parsed.list,true)
  assert.deepEqual(readView(link(parsed),providers),parsed)
})
test('mobile access distinguishes planned iOS, available iOS, messaging and browser layout',()=>{
  const score=id=>measure(providers.find(p=>p.id===id),presets['Mobile only'])
  const teams=score('ai-agent-teams')
  assert.deepEqual(teams.planned,['ios'])
  assert.equal(teams.coverage,80)
  assert.deepEqual(score('goclaw').matches,['android','ios','channels'])
  assert.deepEqual(score('clawhosters').matches,['mobile-web','channels'])
  assert(score('clawhosters').unknown.includes('mobile-layout'))
})
test('business questions do not duplicate white label or award points for conditional setups',()=>{
  const score=measure(providers.find(p=>p.id==='clawhosters'),presets['Business only'])
  assert.deepEqual(score.conditional,['tasks'])
  assert.deepEqual(score.matches,['billing'])
  assert.equal(score.coverage,20)
  const ids=priorities.flatMap(([,ids])=>ids)
  const all=Object.fromEntries(ids.map(k=>[k,{availability:'listed'}]))
  const full=measure({features:all,details:all},priorities.map(()=>10))
  assert.equal(full.coverage,100)
  assert.deepEqual(full.coordinates,[100,100,100])
})
