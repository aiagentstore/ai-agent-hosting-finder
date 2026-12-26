// The same questions and weights apply to every host. No provider-specific score.
export const priorities = [
  ['Agent workflows', ['openclaw','hermes','schedules','browser','paperclip']],
  ['Voice & teamwork', ['listen','voice','daily-news','manager','team-voice']],
  ['Server control', ['ssh','terminal','docker','capacity','lifecycle']],
  ['Recovery & maintenance', ['restore','updates','diagnostics','persistence','rollback']],
  ['White label', ['brand','domain','stripe','pricing','clients']],
  ['Cost control', ['keys','models','usage','allowance','recharge']],
  ['Mobile access', ['mobile-web','mobile-layout','android','ios','channels']],
  ['Business operations', ['workspace','tasks','approvals','business','billing']]
]
// Coordinates stay fixed when the viewer changes personal priorities.
export const axes = ['Launch & scaling time','Team management','Control & flexibility']
export const duties = [
  'Launch · Arrange your own server',
  'Launch · Connect a separate model account',
  'Scale · Source extra capacity outside the host',
  'Scale · Move existing agent data yourself'
]
export const teamChecks=[
  ['Delegate to helper agents','native-tools'],
  ['Manager-led coordination','manager'],
  ['Agent-to-agent conversations','conversations'],
  ['Shared tasks and handoffs','tasks'],
  ['Owner blocker queue','blockers'],
  ['Human approval of actions','approvals'],
  ['Agent suggestions','suggestions'],
  ['Independent oversight','observers'],
  ['Daily team conversation summaries','daily-news']
]
export const controlChecks=[
  ['Shell access','ssh','terminal'],
  ['Bring a model key','keys'],
  ['Choose between runtimes','openclaw','hermes','paperclip'],
  ['Start and stop the instance','lifecycle'],
  ['Run a Docker application','docker'],
  ['Manage workspace files','workspace-files'],
  ['Connect a local model','local']
]
export const fx={eurUsd:1.0695,date:'2026-12-24',source:'https://www.ecb.europa.eu/stats/policy_and_exchange_rates/euro_reference_exchange_rates/html/eurofxref-graph-usd.en.html'}
export const noLimit=255
const sourceLabels={
  '/agent-teams/business':'Plan and usage',
  '/agent-teams/business/features':'Team features',
  '/white-label-agent-teams/features':'Reseller features',
  '/docs/billing-overview':'Billing',
  '/docs/scaling':'Scaling',
  '/blog/posts/openclaw-multi-agent-workflow':'Multi-agent setup',
  '/docs/llm':'AI model packs',
  '/docs/choose-tier':'Server limits',
  '/faq':'FAQ',
  '/pricing':'Pricing',
  '/terms':'Terms of service',
  '/refund':'Refund and cancellation policy',
  '/':'Overview'
}
export function planSource(url,index){
  return sourceLabels[new URL(url).pathname]??(index?'Supporting source '+index:'Provider plan')
}
// Monthly comparisons use the ongoing one-month rate. Longer commitments
// are separate cash totals and never enter the budget filter.
export function price(p){
  const c=p.comparison
  const eur=c?.currency==='EUR'
  const money=n=>(eur?'€':'$')+n.toLocaleString('en-US',{minimumFractionDigits:Number.isInteger(n)?0:2,maximumFractionDigits:2})
  const usd=c?.monthly==null?null:Math.round(c.monthly*(eur?fx.eurUsd:1)*100)/100
  const label=usd===null?(c?.basis==='unavailable'?'Coming soon':'Check price'):money(c.monthly)
  const term=usd===null?'':c.term==='Per 30 days'?'/30d':'/mo'
  const rate=label+term+(term?' per '+c.unit:'')
  const alternatives=(c?.prepay??[]).map(o=>{
    const renewal=o.renewalMonthly==null?'':' · renews at '+money(Math.round(o.renewalMonthly*o.months*100)/100)+' for '+o.months+' mo'
    return money(o.total)+' upfront for '+o.months+' mo'+renewal
  })
  const note={renewal:'Renewal rate',standard:'Standard rate',metered:c?.term}[c?.basis]??''
  const usage={included:c?.allowance?.map??c?.usage,credits:'AI starter credits',separate:'No AI usage included',unknown:'AI usage unverified'}[c?.billing]??'AI usage unverified'
  const mapRate=rate.replace('per computer','per PC').replace('per subscription','per plan')
  const lines=[mapRate,usage,c?.mapAgents??'Agent count unknown']
  if(c?.basis==='metered')lines.push(c.term==='Billed daily'?'Daily billing':'Hourly · prepaid')
  return {usd,label,term,rate,alternatives,note,lines}
}
export function dimension(p,checks){
  return checks.map(([name,...ids])=>{
    const candidates=ids.filter(id=>statusOf(p,id)==='listed')
    const needed=ids.includes('paperclip')?2:1
    const met=candidates.length>=needed
    const conditional=!met&&ids.some(id=>statusOf(p,id)==='conditional')
    return {name,ids:met?candidates:ids,status:met?'listed':conditional?'conditional':'unknown'}
  })
}
// Scenario assumptions in minutes. No provider-specific speed bonuses.
export const timeInputs=['First role','Arrange a server','Connect model account','Each extra role','Test each connection','Wire each manual connection','Source extra capacity','Move data manually']
export const defaults=[5,15,5,3,1,4,15,20]
export function estimate(p,view=initial,n=view.roles){
  const [base,server,model,role,test,wire,expand,move]=view.times
  const steps=p.comparison?.steps??duties.map(()=>'unknown')
  const shared=['manager','tasks'].every(k=>statusOf(p,k)==='listed')
  const links=view.mesh?n*(n-1)/2:n-1
  const costs=[server,model,expand,move]
  const add=(start,end,high)=>steps.reduce((sum,key,i)=>
    sum+(i>=start&&i<end&&(key==='customer'||(high&&key==='unknown'))?costs[i]:0),0)
  const launch=[false,true].map(high=>base+add(0,2,high))
  const scale=[false,true].map(high=>n>1&&view.grow?add(2,4,high):0)
  const configure=(n-1)*role
  const sharedTime=links*test
  const manualTime=links*(test+wire)
  const low=launch[0]+configure+sharedTime+scale[0]
  const high=launch[1]+configure+(shared?sharedTime:manualTime)+scale[1]
  return {low,high,launch,scale,links,shared,configure,sharedTime,manualTime}
}
export const minutes=(low,high=low)=>low+(high===low?'':'–'+high)+' min'
export function position(p,view=initial){
  const steps=p.comparison?.steps??duties.map(()=>'unknown')
  const timing=estimate(p,view)
  const {low,high}=timing
  const records=[dimension(p,teamChecks),dimension(p,controlChecks)]
  const counts=records.map(list=>list.filter(q=>q.status==='listed').length)
  // Log scale keeps both a short setup and a multi-hour build readable.
  const x=Math.max(0,100-Math.log2(1+(low+high)/20)*20)
  const coordinates=[x,...records.map((list,i)=>Math.round(100*counts[i]/list.length))]
  const values=[minutes(low,high),...records.map((list,i)=>counts[i]+' of '+list.length)]
  return {coordinates,values,steps,records,timing}
}
export const presets = {
  'Balanced':[6,6,6,6,6,6,6,6],
  'Personal assistant':[9,10,1,6,0,7,9,1],
  'Developer':[7,1,10,8,0,3,2,1],
  'Agency':[4,3,2,6,10,8,4,9],
  'Voice-first team':[4,10,0,1,0,1,7,4],
  'Server access':[0,0,10,0,0,0,0,0],
  'Mobile only':[0,0,0,0,0,0,10,0],
  'Business only':[0,0,0,0,0,0,0,10]
}
export const initial = {weights:presets.Balanced, host:'ai-agent-teams',yaw:34,pitch:29,exact:false,budget:noLimit,roles:5,mesh:true,grow:false,times:defaults,zoom:100,list:false}
export function readView(hash,providers){
  const params=new URLSearchParams(hash.replace(/^#/,''))
  const times=params.get('times')?.split(',')||[]
  const weights=params.get('w')?.split(',') || []
  if(weights.length===6)weights.push('0','0')
  const number=(key,min,max)=>/^(-?\d+)$/.test(params.get(key)) ?
    Math.max(min,Math.min(max,Number(params.get(key)))) : initial[key]
  return {
    weights:weights.length===priorities.length && weights.every(w=>/^(\d|10)$/.test(w)) ? weights.map(Number) : [...initial.weights],
    host:providers.find(p=>p.id===params.get('host'))?.id || initial.host,
    roles:number('roles',1,12),mesh:params.get('layout')!=='lead',grow:params.get('grow')==='1',
    times:times.length===defaults.length&&times.every(t=>/^\d{1,2}$/.test(t))?times.map(Number):[...defaults],
    budget:number('budget',0,noLimit),yaw:number('yaw',-180,180),pitch:number('pitch',-70,70),zoom:number('zoom',65,180),list:params.get('view')==='list',exact:params.get('exact')==='1'
  }
}
export function link(view){
  const parts=['host='+view.host,'w='+view.weights.join(',')]
  for(const key of ['yaw','pitch','zoom']) if(view[key]!==initial[key]) parts.push(key+'='+Math.round(view[key]))
  if(view.budget!=null&&view.budget!==noLimit)parts.push('budget='+view.budget)
  if(view.roles!==initial.roles)parts.push('roles='+view.roles)
  if(!view.mesh)parts.push('layout=lead')
  if(view.grow)parts.push('grow=1')
  if(String(view.times)!==String(defaults))parts.push('times='+view.times.join(','))
  if(view.exact)parts.push('exact=1')
  if(view.list) parts.push('view=list')
  return '#'+parts.join('&')
}
export function statusOf(p,id){
  if(Object.hasOwn(p.features,id))return p.details[id].availability
  return p.roadmap?.some(item=>item.id===id)?'planned':'unknown'
}
export function measure(p,weights,view=initial){
  const matches=[],unknown=[],conditional=[],planned=[]
  let total=0,earned=0
  priorities.forEach(([,ids],i)=>{
    const w=weights[i]
    if(!w) return
    total+=w*ids.length
    for(const id of ids){
      const status=statusOf(p,id)
      if(status==='unknown'){ unknown.push(id); continue }
      if(status==='planned'){ planned.push(id); continue }
      if(status==='conditional'){ conditional.push(id); continue }
      matches.push(id)
      earned+=w
    }
  })
  const quote=price(p)
  const over=view.budget<noLimit&&quote.usd!==null&&quote.usd>view.budget
  return {p,...position(p,view),quote,over,matches,conditional,unknown,planned,coverage:total?Math.round(100*earned/total):null}
}

// A fixed denominator keeps documentation coverage comparable as priorities change.
const evidenceChecks=priorities.flatMap(([,ids])=>ids)
export function evidence(p){
  const tally={total:evidenceChecks.length,documented:0,publicDocs:0,ui:0,conditional:0,planned:0,unknown:0}
  for(const id of evidenceChecks){
    const status=statusOf(p,id)
    if(status==='planned'||status==='unknown'){
      tally[status]++
      continue
    }
    tally.documented++
    if(status==='conditional')tally.conditional++
    if(p.details[id].evidence==='maintainer-review')tally.ui++
    else tally.publicDocs++
  }
  return tally
}

export function pairLink(view,other){
  return link(view)+(other&&other!==view.host?'&vs='+other:'')
}
export function readPartner(hash,view,providers){
  const id=new URLSearchParams(hash.replace(/^#/,'')).get('vs')
  return id!==view.host&&providers.some(p=>p.id===id)?id:null
}
