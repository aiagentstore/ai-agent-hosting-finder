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
export const axes = ['Agent capabilities','Infrastructure','Business tools']
// Stable URL order. Visually group sliders by their axis in the UI.
export const axisOf = [0,0,1,1,2,2,0,2]
const maximum = axes.map((_,axis)=>priorities.reduce((n,[,ids],i)=>n+(axisOf[i]===axis?10*ids.length:0),0))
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
export const initial = {weights:presets.Balanced, host:'ai-agent-teams',yaw:24,pitch:-23,zoom:100,list:false}
export function readView(hash,providers){
  const params=new URLSearchParams(hash.replace(/^#/,''))
  const weights=params.get('w')?.split(',') || []
  if(weights.length===6)weights.push('0','0')
  const number=(key,min,max)=>/^(-?\d+)$/.test(params.get(key)) ?
    Math.max(min,Math.min(max,Number(params.get(key)))) : initial[key]
  return {
    weights:weights.length===priorities.length && weights.every(w=>/^(\d|10)$/.test(w)) ? weights.map(Number) : [...initial.weights],
    host:providers.find(p=>p.id===params.get('host'))?.id || initial.host,
    yaw:number('yaw',-180,180),pitch:number('pitch',-70,70),zoom:number('zoom',65,180),list:params.get('view')==='list'
  }
}
export function link(view){
  const parts=['host='+view.host,'w='+view.weights.join(',')]
  for(const key of ['yaw','pitch','zoom']) if(view[key]!==initial[key]) parts.push(key+'='+Math.round(view[key]))
  if(view.list) parts.push('view=list')
  return '#'+parts.join('&')
}
export function statusOf(p,id){
  if(Object.hasOwn(p.features,id))return p.details[id].availability
  return p.roadmap?.some(item=>item.id===id)?'planned':'unknown'
}
export function measure(p,weights){
  const coordinates=[0,0,0], matches=[],unknown=[],conditional=[],planned=[]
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
      coordinates[axisOf[i]]+=w
    }
  })
  // Normalize axes to a common 0–100 scale without changing coverage weights.
  maximum.forEach((max,i)=>coordinates[i]=Math.round(100*coordinates[i]/max))
  return {p,coordinates,matches,conditional,unknown,planned,coverage:total?Math.round(100*earned/total):null}
}
