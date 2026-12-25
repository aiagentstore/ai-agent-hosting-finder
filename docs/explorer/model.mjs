// The same questions and weights apply to every host. No provider-specific score.
export const priorities = [
  ['Agent workflows', ['openclaw','hermes','schedules','browser','paperclip']],
  ['Voice & teamwork', ['channels','voice','daily-news','manager','android']],
  ['Server control', ['ssh','terminal','docker','capacity','lifecycle']],
  ['Reliability', ['restore','updates','diagnostics','persistence','rollback']],
  ['White label', ['brand','domain','stripe','pricing','clients']],
  ['Cost control', ['keys','models','usage','allowance','recharge']]
]
export const axes = ['Agent capabilities','Infrastructure','Business tools']
export const presets = {
  'Balanced':[6,6,6,6,6,6],
  'Personal assistant':[9,10,1,6,0,7],
  'Developer':[7,1,10,8,0,3],
  'Agency':[4,3,2,6,10,8],
  'Voice-first team':[4,10,0,1,0,1],
  'Server access':[0,0,10,0,0,0]
}
export const initial = {weights:presets.Balanced, host:'ai-agent-teams',yaw:24,pitch:-23,zoom:100,list:false}
export function readView(hash,providers){
  const params=new URLSearchParams(hash.replace(/^#/,''))
  const weights=params.get('w')?.split(',') || []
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
export function measure(p,weights){
  const coordinates=[0,0,0], matches=[],unknown=[],conditional=[]
  let total=0,earned=0
  priorities.forEach(([,ids],i)=>{
    const w=weights[i]
    if(!w) return
    total+=w*ids.length
    for(const id of ids){
      if(!Object.hasOwn(p.features,id)){ unknown.push(id); continue }
      if(p.details[id].availability==='conditional'){ conditional.push(id); continue }
      matches.push(id)
      earned+=w
      coordinates[Math.floor(i/2)]+=w
    }
  })
  // Each pair of five-question sliders spans one axis, up to 100 points.
  return {p,coordinates,matches,conditional,unknown,coverage:total?Math.round(100*earned/total):null}
}
