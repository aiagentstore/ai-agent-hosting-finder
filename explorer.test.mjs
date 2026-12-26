import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {evidence, pairLink, readPartner, initial, link, readView, priorities, measure, presets, estimate, position, price, teamChecks, controlChecks} from './docs/explorer/model.mjs'
import {axisColors,camera,chart} from './docs/explorer/world.mjs'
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
  assert.equal(result.values[2],'1 of 7')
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
      const state={...initial,roles:11,grow:true,exact:true,mesh:false,budget:42,times:[0,1,2,3,4,5,6,7],weights:[0,1,2,6,10,7,3,9],host:id,yaw:-103,pitch:57,zoom:115,list}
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
  assert.deepEqual(position({features:all,details:all}).coordinates,full.coordinates)
})
const host=id=>providers.find(p=>p.id===id)
test('a solo launch has no connections or capacity charges, regardless of topology',()=>{
  const solo=estimate(host('deployclaw'),{...initial,roles:1,grow:true})
  assert.equal(solo.links,0)
  assert.deepEqual(solo.scale,[0,0])
  assert.equal(solo.low,25)
  assert.equal(solo.low,solo.high)
})
test('topology scales with distinct role pairs and input assumptions',()=>{
  const unknown=host('nova')
  const lead=estimate(unknown,{...initial,roles:10,mesh:false})
  const mesh=estimate(unknown,{...initial,roles:10,mesh:true})
  assert.equal(lead.links,9)
  assert.equal(mesh.links,45)
  assert.equal(mesh.low,10+27+45)
  assert.equal(mesh.high,mesh.low+45*4)
  assert.equal(estimate(unknown,{...initial,times:initial.times.map(()=>0)}).high,0)
  const shared=estimate(host('hostinger-managed-apps'))
  assert(shared.shared)
  assert.equal(shared.high,shared.low)
  assert.equal(shared.high,27)
  assert.equal(estimate(host('ai-agent-teams')).high,shared.high)
  assert.deepEqual(estimate(host('bearhost'),{...initial,grow:true}).scale,[0,35])
})
test('team infrastructure is independent of host identity, price and capacity',()=>{
  const p={features:{capacity:[],sharing:[]},details:{capacity:{availability:'listed'},sharing:{availability:'listed'}}}
  assert.equal(position(p).coordinates[1],0)
  assert.deepEqual(position({...p,id:'ai-agent-teams'}),position(p))
  for(const [, ...keys] of [...teamChecks,...controlChecks])for(const key of keys)assert(capabilities[key])
  for(const p of providers){
    assert.deepEqual(measure(p,presets.Agency).coordinates,measure(p,presets.Developer).coordinates)
    assert.equal(position(p).coordinates[1],position(p,{...initial,roles:12}).coordinates[1])
  }
})
test('budget handles euros and inclusive cutoffs without hiding unpriced offers',()=>{
  assert.equal(price(host('clawhosters')).usd,20.32)
  assert.equal(price(host('hosting-com')).usd,null)
  const over=(id,budget)=>measure(host(id),initial.weights,{...initial,budget}).over
  assert(!over('hosting-com',0))
  assert(!over('ai-agent-teams',199))
  assert(over('ai-agent-teams',198))
  assert(over('clawhosters',20))
  assert(!over('clawhosters',21))
  const parsed=readView('#roles=80&budget=-1&times=oops',providers)
  assert.equal(parsed.roles,12)
  assert.equal(parsed.budget,0)
  assert.deepEqual(parsed.times,initial.times)
})

test('every advertised rate identifies AI billing and distinguishes capacity examples',()=>{
  const plans=new Map(providers.filter(p=>p.comparison).map(p=>[p.id,p.comparison]))
  for(const c of plans.values()){
    assert.match(c.usage,/AI/)
    assert.ok(c.agents && c.capacity)
    if(c.billing==='separate')assert.equal(c.usage,'No AI usage included')
    if(c.billing==='unknown')assert.match(c.usage,/unverified/)
  }
  assert.match(plans.get('ai-agent-teams').agents,/light-duty.*example/)
  assert.equal(plans.get('cloudways').agents,'1 agent')
  assert.equal(plans.get('hostinger-managed-apps').billing,'unknown')
})

test('the map distinguishes vendor credits, tokens, capped models and shared allowances',()=>{
  const included=providers.filter(p=>p.comparison?.billing==='included')
  for(const p of included){
    assert.equal(price(p).lines[1],p.comparison.allowance.map)
    assert.notEqual(price(p).lines[1],'AI usage included')
  }
  assert.equal(price(host('getclaw')).rate,'$20/30d per VPS')
  assert.equal(price(host('getclaw')).lines[1],'20k AI credits/mo')
  assert.equal(price(host('goclaw')).lines[1],'7k AI credits/mo')
  assert.equal(price(host('zap-hosting')).lines[1],'500k AI tokens/mo')
  assert.match(price(host('clawhosters')).lines[1],/daily .* monthly caps/)
})

test('ongoing rates exclude introductory and prepaid discounts from the budget',()=>{
  const vm=host('hostinger-managed-apps')
  assert.equal(price(vm).rate,'$14.99/mo per VM')
  assert.deepEqual(price(vm).alternatives,['$119.76 upfront for 24 mo · renews at $239.76 for 24 mo'])
  assert(measure(vm,initial.weights,{...initial,budget:14}).over)
  assert(!measure(vm,initial.weights,{...initial,budget:15}).over)
  assert.equal(price(host('xcloud-white-label')).usd,50)
  assert.equal(price(host('getclaw')).usd,20)
  assert.deepEqual(price(host('getclaw')).alternatives,['$200 upfront for 12 mo'])
  assert.equal(price(host('bearhost')).usd,null)
  assert.equal(price(host('bearhost')).rate,'Coming soon')
})
test('rate labels distinguish shared hosting from per-agent billing and flag unknown usage',()=>{
  const checks=[
    ['cloudways','per agent','No AI usage included'],
    ['hostinger-managed-apps','per VM','AI usage unverified'],
    ['ai-agent-teams','per computer','Weekly AI pool'],
    ['molted','per agent','No AI usage included']
  ]
  for(const [id,unit,usage] of checks){
    const q=price(host(id))
    assert.ok(q.rate.endsWith(unit))
    assert.equal(q.lines[1],usage)
  }
  for(const p of providers.filter(p=>p.comparison)){
    const c=p.comparison,q=price(p)
    assert.notEqual(c.agents,'Multiple possible')
    if(q.usd!==null)assert.ok(q.rate.endsWith('per '+c.unit))
    for(const text of q.alternatives)assert.match(text,/upfront for \d+ mo/)
  }
})

const frame={left:35,right:810,top:102,bottom:652}
test('guides and exact positions use the same camera across rotation',()=>{
  const data=providers.map(p=>measure(p,initial.weights))
  for(const [yaw,pitch] of [[34,29],[0,0],[-90,0],[-123,48],[180,-70]]){
    const {origin,ends,normalize,project}=chart({...initial,yaw,pitch},data,frame)
    for(const item of data){
      const fractions=normalize(item),point=project(fractions)
      assert(fractions.every(v=>v>=0&&v<=1))
      for(const i of [0,1]){
        const fromAxes=fractions.reduce((sum,n,k)=>sum+n*(ends[k][i]-origin[i]),origin[i])
        assert(Math.abs(fromAxes-point[i])<1e-8)
      }
    }
  }
})
test('each reading is marked on its axis at the selected score',()=>{
  const data=providers.map(p=>measure(p,initial.weights))
  for(const [yaw,pitch,zoom] of [[34,29,100],[-45,20,100],[93,-30,180],[0,0,65]]){
    const plot=chart({...initial,yaw,pitch,zoom},data,frame)
    for(const vector of [[0,0,0],[1,1,1],[.25,.7,.5],...data.map(plot.normalize)]){
      const [x,y,z]=vector
      assert.deepEqual(plot.guides(vector).marks,[
        plot.project([x,0,0]),plot.project([0,y,0]),plot.project([0,0,z])
      ])
    }
  }
})
test('the same four corners define the selected height through rotation and zoom',()=>{
  const data=providers.map(p=>measure(p,initial.weights))
  for(const [yaw,pitch,zoom] of [[-118,-24,100],[34,29,100],[-45,20,100],[93,-30,180],[0,0,65],[180,70,100]]){
    const {guides,project,origin}=chart({...initial,yaw,pitch,zoom},data,frame)
    for(const [x,y,z] of [[1,1,1],[.25,.7,.5],[1,1,4/7]]){
      const {segments,marks,floor,footprint,level}=guides([x,y,z])
      const point=project([x,y,z])
      assert.deepEqual(floor,project([x,0,z]))
      assert.deepEqual(footprint,[origin,marks[0],floor,marks[2]])
      assert.deepEqual(level,[marks[1],project([x,y,0]),point,project([0,y,z])])
      // All four verticals must be parallel to Y and show the same score.
      for(let i=0;i<4;i++){
        assert.equal(level[i][0],footprint[i][0])
        assert(Math.abs(level[i][1]-footprint[i][1]-(marks[1][1]-origin[1]))<1e-8)
      }
      assert.deepEqual(segments,[
        [point,floor,axisColors[1]],[floor,marks[0],axisColors[0]],[floor,marks[2],axisColors[2]]
      ])
    }
  }
})
test('zero scores collapse the box without drawing duplicate guides',()=>{
  const data=providers.map(p=>measure(p,initial.weights))
  const {guides,project}=chart(initial,data,frame)
  for(const v of [[0,0,0],[1,0,0],[0,1,0],[0,0,1]]){
    const {level,footprint,segments}=guides(v)
    assert.deepEqual([level,footprint,segments],[[],[],[]])
  }
  for(const v of [[0,1,1],[1,1,0]]){
    const {level,footprint,segments}=guides(v)
    assert.deepEqual(level,[project([0,1,0]),project(v)])
    assert.deepEqual(footprint,[])
    assert.equal(segments.length,1)
  }
  const flat=guides([1,0,1])
  assert.deepEqual(flat.level,[])
  assert.equal(flat.footprint.length,4)
  assert.equal(flat.segments.length,2)
})
test('faster setup, more team tools and more control all extend farther along their arrows',()=>{
  const hostWith=(low,high,listed)=>({
    timing:{low,high},
    records:[teamChecks,controlChecks].map(checks=>checks.map((_,i)=>({status:i<listed?'listed':'unknown'})))
  })
  const data=[hostWith(60,90,0),hostWith(5,45,2),hostWith(10,10,9)]
  const {normalize}=chart(initial,data,frame)
  const [slow,mid,fast]=data.map(normalize)
  assert.deepEqual(slow,[0,0,0])
  assert.deepEqual(fast,[1,1,1])
  assert(mid.every(n=>n>0&&n<1))
  assert.deepEqual(normalize(hostWith(25,25,2)),mid)
  const host=providers[0]
  assert(position(host,{...initial,roles:1}).coordinates[0]>position(host,initial).coordinates[0])
})
test('equal setup time, ties and changes in priorities preserve exact positions',()=>{
  const data=providers.map(p=>measure(p,initial.weights))
  const {normalize}=chart(initial,data,frame)
  const point=id=>normalize(data.find(item=>item.p.id===id))
  assert.deepEqual(point('ai-agent-teams'),[1,1,4/7])
  assert.deepEqual(point('nova'),point('molted'))
  assert.deepEqual(point('nova'),normalize(measure(host('nova'),presets.Agency)))
  const tied=data.map(item=>({...item,timing:{low:0,high:0}}))
  const plot=chart(initial,tied,frame)
  assert(tied.every(d=>plot.normalize(d)[0]===0))
})

test('evidence uses a fixed denominator and includes conditional support without scoring it',()=>{
  const keys=priorities.flatMap(([,ids])=>ids)
  for(const p of providers){
    const e=evidence(p)
    assert.equal(e.total,40)
    assert.equal(e.documented+e.planned+e.unknown,e.total)
    assert.equal(e.publicDocs+e.ui,e.documented)
    assert.equal(e.documented,keys.filter(key=>Object.hasOwn(p.details,key)).length)
    const result=measure(p,presets.Balanced)
    assert.equal(e.documented,result.matches.length+result.conditional.length)
    assert.equal(e.conditional,result.conditional.length)
    assert.equal(e.planned,result.planned.length)
    assert.equal(e.unknown,result.unknown.length)
    assert.equal(measure(p,priorities.map(()=>0)).coverage,null)
    assert.deepEqual(evidence(p),e)
  }
  const sample={features:{ssh:[],terminal:[],local:[]},details:{
    ssh:{availability:'listed',evidence:'public-documentation'},
    terminal:{availability:'conditional',evidence:'maintainer-review'},
    local:{availability:'listed',evidence:'public-documentation'}
  },roadmap:[{id:'docker'}]}
  assert.deepEqual(evidence(sample),{total:40,documented:2,publicDocs:1,ui:1,conditional:1,planned:1,unknown:37})
  assert.equal(measure(sample,presets['Server access']).coverage,20)
})

test('shared pairs keep the setup and reject invalid or duplicate partners',()=>{
  for(const {id:host} of providers){
    const state={...initial,host,roles:7,budget:80,mesh:false,weights:presets.Developer,list:true}
    for(const {id} of providers){
      const hash=pairLink(state,id)
      assert.deepEqual(readView(hash,providers),state)
      assert.equal(readPartner(hash,state,providers),id===host?null:id)
    }
    for(const suffix of ['&vs=__proto__','&vs='+host,'&compare=goclaw','&vs=']){
      assert.equal(readPartner(link(state)+suffix,state,providers),null)
    }
  }
})
