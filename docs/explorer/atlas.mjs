import {priorities,axes,axisOf,statusOf,initial,presets,measure,link,readView} from './model.mjs'
import {world} from './world.mjs'

const $=s=>document.querySelector(s)
const paths={
  globe:'M22 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0M2 12h20M12 2c-6 6-6 14 0 20 6-6 6-14 0-20',
  list:'M8 5h13M8 12h13M8 19h13M3 5h.2M3 12h.2M3 19h.2',
  github:'M9 22v-4c-4 1-4-2-6-3M15 22v-4q0-2-1-2c5-1 7-3 7-7 0-2-1-3-2-4l.1-3-4 1.5a11 11 0 0 0-6 0L5 2l.1 3C4 6 3 7 3 9c0 4 2 6 7 7q-1 0-1 2',
  share:'M8 11l8-5M8 13l8 5M8 12a3 3 0 1 1-6 0 3 3 0 1 1 6 0M22 5a3 3 0 1 1-6 0 3 3 0 1 1 6 0M22 19a3 3 0 1 1-6 0 3 3 0 1 1 6 0',
  external:'M6 18 18 6M6 6h12v12',left:'m15 6-6 6 6 6',right:'m9 6 6 6-6 6',close:'M5 5l14 14M5 19 19 5',
  plus:'M4 12h16M12 4v16',minus:'M4 12h16',rotate:'M3 11a9 9 0 1 1 2 7M3 4v7h7',
  center:'M3 9V3h6M15 3h6v6M21 15v6h-6M9 21H3v-6M15 12a3 3 0 1 1-6 0 3 3 0 1 1 6 0',
  sliders:'M3 6h4m4 0h10M3 12h11m4 0h3M3 18h6m4 0h8M11 6a2 2 0 1 1-4 0 2 2 0 1 1 4 0M18 12a2 2 0 1 1-4 0 2 2 0 1 1 4 0M13 18a2 2 0 1 1-4 0 2 2 0 1 1 4 0',
  info:'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0M12 11v5M12 7h.01'
}
for(const el of document.querySelectorAll('[data-icon]')){
  el.insertAdjacentHTML('afterbegin','<svg aria-hidden="true" viewBox="0 0 24 24"><path d="'+paths[el.dataset.icon]+'"/></svg>')
}
function el(tag,text,parent){
  const node=document.createElement(tag)
  node.textContent=text
  parent.append(node)
  return node
}
const modal=$('#modal'),body=$('#content')
function dialog(title){
  body.replaceChildren()
  el('h2',title,body).id='dialog-title'
  modal.setAttribute('aria-labelledby','dialog-title')
  modal.showModal()
  modal.scrollTop=0
}
modal.onclick=e=>{if(e.target===modal&&e.clientX<modal.getBoundingClientRect().left)modal.close()}
const accents=['#62edd6','#97adff','#ef9dcd']
const explanations=[
  'Hosted runtimes, recurring work and web automation. Check whether the selected tools can run together.',
  'Spoken replies, voice conversations, briefings and coordination across agents.',
  'Ways to inspect, customize or operate the server.',
  'Recovery tools and maintenance features. These checks do not measure outages, uptime or recovery speed.',
  'Tools for selling a branded service to clients.',
  'Billing options and usage controls. This score does not compare subscription prices.',
  'Phone browser support and a layout built for small screens count separately. Messaging apps count once, independently of the provider’s Android and iOS apps. These checks do not measure usability.',
  'Tools for a team to assign work, review actions, track customers and administer billing. Check your own compliance and purchasing requirements separately.'
]
async function start(){
  const response=await fetch('../providers.json')
  if(!response.ok)throw Error('catalog unavailable')
  const {providers,groups,capabilities}=await response.json()
  const labels=Object.assign({},...Object.values(groups))
  let state=readView(location.hash,providers),data,selected,spinning=false
  const scene=world($('#space'),select,()=>{
    state.yaw=Math.round(state.yaw);state.pitch=Math.round(state.pitch)
    render()
  })
  const inputs=priorities.map(([name],i)=>{
    const row=el('div','',$('#sliders'))
    row.style.setProperty('--tone',accents[axisOf[i]])
    const info=el('button',name,row)
    info.append($('#guide svg').cloneNode(true))
    info.setAttribute('aria-label','How '+name+' is scored')
    info.onclick=()=>explain(i)
    const value=el('output','',row),input=el('input','',row)
    input.id='weight-'+i;value.htmlFor.add(input.id)
    input.type='range';input.min=0;input.max=10;input.setAttribute('aria-label',name)
    input.oninput=()=>{state.weights[i]=Number(input.value);render()}
    return {value,input,row}
  })
  // Keep keyboard focus order consistent with the visible axis groups.
  axes.forEach((_,axis)=>inputs.forEach(({row},i)=>{
    if(axisOf[i]===axis)$('#sliders').append(row)
  }))
  const preset=$('#preset')
  for(const name of Object.keys(presets))el('option',name,preset)
  el('option','Custom',preset).disabled=true
  preset.onchange=()=>{state.weights=[...presets[preset.value]];render()}
  $('#reset').onclick=()=>{state.weights=[...initial.weights];render()}
  function tune(open){
    $('#tune').setAttribute('aria-pressed',open)
    $('main').classList.toggle('tuning',open)
  }
  $('#tune').onclick=()=>tune(!$('main').classList.contains('tuning'))
  function select(id){
    tune(false)
    state.host=id;render()
    if(state.list && matchMedia('(max-width:949px)').matches)$('#card').scrollIntoView({block:'nearest'})
  }
  for(const [selector,step] of [['#prev',-1],['#next',1]]){
    $(selector).onclick=()=>select(data[(data.indexOf(selected)+step+data.length)%data.length].p.id)
  }
  $('#count').textContent=providers.length+' platforms'
  function render(snap=false){
    data=providers.map(p=>measure(p,state.weights))
    selected=data.find(d=>d.p.id===state.host)
    const {p,coverage,matches,conditional,unknown,planned}=selected
    document.title=p.name+' · Agent Atlas'
    if(location.hash!==link(state))history.replaceState(null,'',link(state))
    preset.value=Object.keys(presets).find(k=>String(presets[k])===String(state.weights))||'Custom'
    inputs.forEach(({input,value},i)=>{
      input.value=state.weights[i];value.value=input.value
      input.style.setProperty('--amount',input.value*10+'%')
    })
    $('#map').setAttribute('aria-pressed',!state.list)
    $('#list').setAttribute('aria-pressed',state.list)
    $('#results').hidden=!state.list
    $('#sky').hidden=state.list
    $('#card').hidden=false
    const own=p.id==='ai-agent-teams'
    $('#tag').textContent=own?'Publisher’s platform':'Selected platform'
    $('#name').textContent=p.name
    $('#description').textContent=own?'Listen to daily agent briefings, ask Voice Manager about blockers and run Hermes alongside OpenClaw.':p.summary
    $('#coverage').replaceChildren()
    const heading=el('div','',$('#coverage'));heading.className='row'
    el('span','Documented coverage',heading)
    el('strong',coverage===null?'—':coverage+'%',heading)
    const track=el('div','',$('#coverage')); track.className='track'
    el('div','',track).style.width=(coverage||0)+'%'
    const counts=[matches.length+' listed']
    if(conditional.length)counts.push(conditional.length+' conditional')
    if(unknown.length)counts.push(unknown.length+' unknown')
    if(planned.length)counts.push(planned.length+' planned')
    el('small',coverage===null?'Choose a priority to compare':counts.join(' · '),$('#coverage'))
    $('#examples').replaceChildren()
    const samples=own?['daily-news','voice','brand']:matches.slice(0,3)
    for(const id of samples){
      const btn=el('button',labels[id],$('#examples'))
      btn.onclick=()=>details(id)
    }
    $('#visit').lastChild.textContent=own?'Visit AI Agent Teams':'Visit '+p.name
    $('#visit').href=own?p.sources.roles:p.sources[Object.values(p.features)[0][0]]
    if(state.list){
      const rows=$('#rows')
      rows.replaceChildren()
      for(const row of [...data].sort((a,b)=>b.coverage-a.coverage||a.p.name.localeCompare(b.p.name))){
        const btn=el('button','',rows)
        btn.setAttribute('aria-pressed',row===selected)
        el('span',row.p.name,btn);el('strong',row.coverage===null?'—':row.coverage+'%',btn)
        btn.onclick=()=>{select(row.p.id);if(innerWidth>=950)$('#rows [aria-pressed=true]').focus()}
      }
    }else scene.update(state,data,snap)
  }
  function explain(i){
    const [name,ids]=priorities[i], {p}=selected
    dialog(name)
    el('p',explanations[i],body)
    const w=state.weights[i],count=ids.filter(id=>statusOf(p,id)==='listed').length
    el('h3',p.name+' · '+count+' of '+ids.length+' listed',body)
    el('p',w?count+' × '+w+' weight = '+count*w+' of '+ids.length*w+' points. Only listed features earn points.':'This slider is off. These questions are excluded from coverage.',body)
    for(const id of ids){
      const status=statusOf(p,id)
      const row=el('div','',body)
      row.className='question'
      el('strong',labels[id],row)
      el('span',{listed:'Listed',conditional:'Conditional',planned:'Coming soon',unknown:'Unknown'}[status],row).className=status
      if(p.features[id]){
        const [ref,note]=p.features[id]
        el('p',note,row)
        const d=p.details[id]
        el('p',d.limits,row)
        const source=el('a',(d.evidence==='maintainer-review'?'UI review · related page':'Provider documentation')+' · '+d.reviewed+' ↗',row)
        source.href=p.sources[ref];source.target='_blank';source.rel='noopener'
      }else if(status==='planned')el('p',p.roadmap.find(r=>r.id===id).note,row)
    }
    el('p','Unknown means we have not verified support. AI Agent Store covers its own platform in greater detail.',body)
  }
  function details(id){
    const {p,coordinates,unknown,conditional}=selected
    dialog(p.name)
    el('p',p.limit,body)
    el('h3','Your map coordinates',body)
    axes.forEach((name,i)=>el('p',name+' · '+coordinates[i]+' / 100',body))
    if(selected.planned.length)el('p','Coming soon · '+selected.planned.map(k=>labels[k]).join(', '),body)
    if(conditional.length)el('p','Conditional · '+conditional.map(k=>labels[k]).join(', '),body)
    if(unknown.length)el('p','Unknown · '+unknown.map(k=>labels[k]).join(', '),body)
    el('h3','All documented features',body)
    const filter=el('input','',body)
    filter.type='search';filter.placeholder='Search this platform';filter.setAttribute('aria-label',filter.placeholder)
    const items=[]
    for(const key of Object.keys(p.features)){
      const [source,note]=p.features[key],d=p.details[key],c=capabilities[key]
      const entry=el('details','',body)
      items.push(entry)
      el('summary',labels[key]+(d.availability==='conditional'?' · Conditional':''),entry)
      el('p',note,entry);el('p',c.problem+' '+c.useCase+' '+c.value,entry)
      el('p',d.where+' · '+d.limits,entry)
      const ref=el('a',(d.evidence==='maintainer-review'?'UI review · related page':'Provider documentation')+' · '+d.reviewed+' ↗',entry)
      ref.href=p.sources[source];ref.target='_blank';ref.rel='noopener'
      if(key===id){entry.open=true;requestAnimationFrame(()=>entry.scrollIntoView({block:'center'}))}
    }
    filter.oninput=()=>items.forEach(item=>item.hidden=!item.textContent.toLowerCase().includes(filter.value.toLowerCase().trim()))
  }
  $('#details').onclick=()=>details()
  $('#guide').onclick=()=>{
    dialog('Reading the map')
    el('p','Each slider weights five questions from 0 to 10. Zero skips them. Each listed match earns that weight. Coverage divides earned points by all active weights across the questions.',body)
    el('p','Conditional, planned and unknown features earn no points. Unknown means unverified. Plans and eligibility vary. Coverage measures documentation, not performance or price.',body)
    el('p','Select a slider name to inspect its evidence. Each color groups an axis. Axis values are weighted points as a percentage of the maximum with all its sliders at 10. Planets grow with active listed matches. Perspective, selection rings and spacing for overlapping labels also affect the view. Choose List to compare exact percentages.',body)
    axes.forEach((axis,i)=>{
      el('h3','XYZ'[i]+' · '+axis,body).style.color=accents[i]
      for(const [name,ids] of priorities.filter((_,k)=>axisOf[k]===i)){
        el('strong',name,body);el('p',ids.map(id=>labels[id]).join(' · '),body)
      }
    })
    el('p','AI Agent Store publishes this comparison. AI Agent Teams opens selected and has deeper coverage. All hosts use the same formula. The cost controls measure billing flexibility, not dollar amounts.',body)
    el('a','Inspect the dataset ↗',body).href='../providers.json'
  }
  const spin=value=>{
    spinning=value
    $('#spin').setAttribute('aria-pressed',value)
    scene.setSpin(value)
  }
  $('#spin').onclick=()=>{spin(!spinning);if(!spinning)render()}
  $('#home').onclick=()=>{spin(false);for(const k of ['zoom','yaw','pitch'])state[k]=initial[k];render()}
  $('#in').onclick=()=>{state.zoom=Math.min(180,state.zoom+15);render()}
  $('#out').onclick=()=>{state.zoom=Math.max(65,state.zoom-15);render()}
  $('#map').onclick=()=>{state.list=false;render(true)}
  $('#list').onclick=()=>{spin(false);state.list=true;render()}
  $('#share').onclick=()=>{
    spin(false)
    state.yaw=Math.round(state.yaw)
    render(true)
    const url=location.href
    dialog('Share this view')
    el('p',selected.p.name+' · Your priorities, view and camera are saved in the link. Results reflect the latest catalog.',body)
    const field=el('input','',body);field.value=url;field.readOnly=true;field.setAttribute('aria-label','View URL')
    field.onclick=()=>field.select()
    function action(text,fn){
      const btn=el('button',text,body)
      btn.className='more';btn.onclick=()=>fn(btn)
      return btn
    }
    async function copy(text,btn){
      field.value=text;field.select()
      try{await navigator.clipboard.writeText(text);btn.textContent='Copied!'}catch{btn.textContent='Select and copy above'}
    }
    action('Copy link',btn=>copy(url,btn)).className='primary'
    if(navigator.share)action('Share via device',async()=>{
      try{await navigator.share({title:document.title,url})}catch(e){if(e.name!=='AbortError')field.select()}
    })
    action('Copy embed code',btn=>copy('<iframe src="'+url.replaceAll('&','&amp;')+'" title="Agent Atlas" width="100%" height="780" loading="lazy"></iframe>',btn))
    if(!state.list)action('Download map image',()=>requestAnimationFrame(()=>download(selected,state)))
  }
  window.onhashchange=()=>{state=readView(location.hash,providers);spin(false);render(true)}
  $('#status').hidden=true
  render(true)
}
function download({p,coverage},state){
  const c=document.createElement('canvas'),s=$('#space'),ctx=c.getContext('2d')
  c.width=1600
  const h=Math.round(c.width*s.height/s.width)
  c.height=h+270
  ctx.fillStyle='#070e1e';ctx.fillRect(0,0,c.width,c.height)
  ctx.drawImage(s,0,0,c.width,h)
  ctx.fillStyle='#7bf4db';ctx.font='600 42px system-ui'
  ctx.fillText('Agent Atlas   /   '+p.name,55,h+66)
  ctx.fillStyle='white';ctx.font='26px system-ui'
  ctx.fillText(coverage===null?'No active priorities':coverage+'% documented coverage',1160,h+63)
  const values=priorities.map(([name],i)=>name+' '+state.weights[i])
  ctx.fillText(values.slice(0,4).join('   ·   '),55,h+125,1490)
  ctx.fillText(values.slice(4).join('   ·   '),55,h+165,1490)
  ctx.fillStyle='#a1adc3';ctx.font='21px system-ui'
  ctx.fillText(location.host+location.pathname+link(state),55,h+225,1490)
  const a=document.createElement('a')
  a.href=c.toDataURL();a.download='agent-atlas-'+p.id+'.png';a.click()
}
start().catch(e=>{
  console.error(e)
  $('#status').textContent='Map unavailable. '
  el('a','Open the text finder',$('#status')).href='../'
})
