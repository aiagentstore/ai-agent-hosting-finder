import {comparison} from './compare.mjs'
import {evidence,readPartner,planSource,priorities,axes,duties,fx,noLimit,estimate,minutes,defaults,timeInputs,statusOf,initial,presets,measure,link,readView} from './model.mjs'
import {world,axisColors as accents} from './world.mjs'

const $=s=>document.querySelector(s)
const paths={
  compare:'M3 5h7v14H3zM14 5h7v14h-7z',
  swap:'M3 8h18l-4-4M21 16H3l4 4',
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
const listOrder=(a,b)=>Number(a.over)-Number(b.over)||b.coverage-a.coverage||a.p.name.localeCompare(b.p.name)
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
  let state=readView(location.hash,providers),data,selected,spinning=false,otherId,previousHost
  const scene=world($('#space'),select,()=>{
    state.yaw=Math.round(state.yaw);state.pitch=Math.round(state.pitch)
    render()
  })
  const budget=$('#budget')
  budget.oninput=()=>{state.budget=Number(budget.value);render()}
  $('#roles').oninput=e=>{state.roles=Number(e.target.value);render()}
  $('#mesh').onclick=()=>{state.mesh=true;render()}
  $('#lead').onclick=()=>{state.mesh=false;render()}
  $('#network').onclick=$('#timeline').onclick=()=>terms(0)
  const inputs=priorities.map(([name],i)=>{
    const row=el('div','',$('#sliders'))
    row.style.setProperty('--tone','#81b7eb')
    const info=el('button',name,row)
    info.append($('#guide svg').cloneNode(true))
    info.setAttribute('aria-label','How '+name+' is scored')
    info.onclick=()=>explain(i)
    const value=el('output','',row),input=el('input','',row)
    input.id='weight-'+i;value.htmlFor.add(input.id)
    input.type='range';input.min=0;input.max=10;input.setAttribute('aria-label',name)
    input.setAttribute('aria-describedby','weightHelp')
    input.oninput=()=>{state.weights[i]=Number(input.value);render()}
    return {value,input,row}
  })
  const preset=$('#preset')
  for(const name of Object.keys(presets))el('option',name,preset)
  el('option','Custom',preset).disabled=true
  preset.onchange=()=>{state.weights=[...presets[preset.value]];render()}
  $('#reset').onclick=()=>{Object.assign(state,{budget:noLimit,roles:initial.roles,mesh:true,grow:false,times:[...defaults],weights:[...initial.weights]});render()}
  function tune(open){
    $('#tune').setAttribute('aria-pressed',open)
    $('main').classList.toggle('tuning',open)
  }
  $('#tune').onclick=()=>tune(!$('main').classList.contains('tuning'))
  function select(id){
    tune(false)
    if(id!==state.host)previousHost=state.host
    state.host=id;render()
    if(state.list && matchMedia('(max-width:949px)').matches)$('#card').scrollIntoView({block:'nearest'})
  }
  for(const [selector,step] of [['#prev',-1],['#next',1]]){
    $(selector).onclick=()=>select(data[(data.indexOf(selected)+step+data.length)%data.length].p.id)
  }
  $('#count').textContent=providers.length+' platforms'
  function render(snap=false){
    data=providers.map(p=>measure(p,state.weights,state))
    $('#rolesValue').value=state.roles
    $('#roles').value=state.roles
    $('#roles').style.setProperty('--amount',(state.roles-1)/11*100+'%')
    $('#mesh').setAttribute('aria-pressed',state.mesh)
    $('#lead').setAttribute('aria-pressed',!state.mesh)
    const priced=data.filter(x=>x.quote.usd!==null)
    budget.value=state.budget
    budget.style.setProperty('--amount',state.budget/noLimit*100+'%')
    const limited=state.budget!==noLimit,overCount=priced.filter(x=>x.over).length
    $('#cap').value=limited?'$'+state.budget:'No limit'
    budget.setAttribute('aria-valuetext',limited?state.budget+' US dollars per month':'No limit')
    $('#budgetEffect').textContent=state.list?'Over-limit hosts appear last.':limited?'Hosts above your limit are dimmed.':'Slide left to dim hosts above your limit.'
    $('#countBudget').textContent=(limited?(priced.length-overCount)+' within limit · '+overCount+' over':priced.length+' priced')+' · '+(data.length-priced.length)+' unknown'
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
    const {quote,values,over,timing}=selected
    drawNetwork($('#network'),state,timing)
    drawTrend($('#timeline'),p,state)
    el('small','Compare time estimates ›',$('#timeline'))
    const rate=$('#rate')
    rate.replaceChildren()
    el('strong',quote.rate+'  ›',rate)
    if(quote.note||over)el('small',[quote.note,over?'$'+Number((quote.usd-state.budget).toFixed(2))+' over your limit':''].filter(Boolean).join(' · '),rate)
    el('span',p.comparison?.agents??'Agent count unknown',rate)
    el('span',p.comparison?.usage??'AI usage unverified',rate)
    if(p.comparison?.allowance)el('small',p.comparison.allowance.atLimit,rate).className='limit'
    for(const text of quote.alternatives)el('small','Optional · '+text,rate).className='prepay'
    rate.classList.toggle('over',over)
    rate.onclick=()=>terms(3)
    $('#exact').setAttribute('aria-pressed',state.exact)
    $('#exact').textContent=state.exact?'Show planets':'Exact points'
    $('#hint').textContent=state.exact?'Numbered points group ties · Tap again to cycle':'Drag to rotate · Planets spread out · White dot = exact position'
    const midpoints=data.map(d=>(d.timing.low+d.timing.high)/2)
    const range=minutes(Math.min(...midpoints),Math.max(...midpoints))
    $('#axisKey').setAttribute('aria-label','Coordinates for '+p.name+'. Select an axis for the calculation.')
    $('#axisKey button').title='Estimated midpoints across hosts · '+range
    const axisButtons=document.querySelectorAll('#axisKey button')
    $('#metrics').replaceChildren()
    axes.forEach((name,i)=>{
      const axis=axisButtons[i]
      axis.style.setProperty('--tone',accents[i])
      axis.querySelector('strong').textContent=values[i]+' ›'
      axis.onclick=()=>terms(i)
      const btn=el('button','',$('#metrics'))
      btn.style.setProperty('--tone',accents[i])
      el('span',i===0?'Est. setup time':name,btn)
      el('strong',values[i]+' ›',btn)
      btn.onclick=()=>terms(i)
    })
    $('#coverage').replaceChildren()
    const heading=el('div','',$('#coverage'));heading.className='row'
    el('span','Priority match',heading)
    el('strong',coverage===null?'—':coverage+'%',heading)
    const track=el('div','',$('#coverage')); track.className='track'
    el('div','',track).style.width=(coverage||0)+'%'
    const counts=[matches.length+' listed']
    if(conditional.length)counts.push(conditional.length+' conditional')
    if(unknown.length)counts.push(unknown.length+' unknown')
    if(planned.length)counts.push(planned.length+' planned')
    el('small',coverage===null?'Choose a priority to compare':counts.join(' · '),$('#coverage'))
    const e=evidence(p)
    const details=$('#details')
    details.replaceChildren()
    el('span','Evidence coverage',details)
    el('strong',e.documented+' / '+e.total+' ›',details)
    $('#visit').lastChild.textContent=own?'Visit AI Agent Teams':'Visit '+p.name
    $('#visit').href=own?p.sources.roles:p.sources[Object.values(p.features)[0][0]]
    if(state.list){
      const rows=$('#rows')
      rows.replaceChildren()
      for(const row of [...data].sort(listOrder)){
        const btn=el('button','',rows)
        btn.setAttribute('aria-pressed',row===selected)
        el('span',row.p.name,btn)
        const price=el('small',row.quote.rate+(row.over?' · Over':''),btn)
        if(row.quote.note)el('span',row.quote.note,price)
        el('span',row.p.comparison?.usage??'AI usage unverified',price)
        if(row.p.comparison?.allowance)el('span',row.p.comparison.allowance.atLimit,price).className='limit'
        for(const text of row.quote.alternatives)el('span','Optional · '+text,price).className='prepay'
        el('span',row.p.comparison?.agents??'Agent count unknown',price)
        price.classList.toggle('over',row.over)
        el('small','~'+row.values[0],btn)
        const match=el('strong',row.coverage===null?'—':row.coverage+'%',btn)
        const e=evidence(row.p)
        el('small',e.documented+'/'+e.total,match).title='Evidence coverage'
        btn.onclick=()=>{select(row.p.id);if(innerWidth>=950)$('#rows [aria-pressed=true]').focus()}
      }
    }else scene.update(state,data,snap)
  }
  function source(url,title,parent){
    const ref=el('a',title+' ↗',parent)
    ref.href=url;ref.target='_blank';ref.rel='noopener'
  }
  function terms(i){
    if(spinning)spin(false)
    const {p,quote,steps,records,values,timing}=selected
    const c=p.comparison
    dialog(i===3?'Price and usage limits':axes[i])
    el('h3',i===3?p.name:p.name+' · '+(i===0?'Estimated ':'')+values[i],body)
    if(i===0){
      el('p','This estimates how much time you spend launching agents, configuring roles and testing connections. Lower estimates mean less work for you. These estimates assume the host supports your workflow and exclude agent runtime. Check runtime, plan and connection support before purchasing.',body)
      const team=el('div','',body);team.className='pairTeam'
      const size=el('select','',team);size.setAttribute('aria-label','Team size')
      for(let n=1;n<=12;n++){
        const option=el('option',n+' role'+(n>1?'s':''),size)
        option.value=n;option.selected=state.roles===n
      }
      size.onchange=()=>{state.roles=Number(size.value);render();terms(0)}
      for(const [title,mesh] of [['One lead',false],['All pairs',true]]){
        const btn=el('button',title,team)
        btn.setAttribute('aria-pressed',mesh===state.mesh)
        btn.onclick=()=>{state.mesh=mesh;render();terms(0)}
      }
      const compare=el('select','',body)
      compare.setAttribute('aria-label','Compare setup time with')
      for(const alt of providers.filter(a=>a.id!==p.id).sort((a,b)=>a.name.localeCompare(b.name))){
        const option=el('option','Compare with '+alt.name,compare)
        option.value=alt.id;option.selected=otherId===alt.id
      }
      const comparison=el('div','',body)
      function compareTimes(){
        const alt=providers.find(a=>a.id===compare.value)
        otherId=alt.id
        history.replaceState(null,'',link(state)+'&compare='+otherId)
        comparison.replaceChildren()
        drawTrend(comparison,p,state,true,alt)
        const table=el('table','',comparison)
        const head=el('tr','',table)
        for(const label of ['Roles',p.name,alt.name])el('th',label,head)
        for(const n of new Set([1,state.roles,12])){
          const row=el('tr','',table)
          if(n===state.roles)row.className='current'
          el('th',n,row)
          for(const host of [p,alt]){
            const {low,high}=estimate(host,state,n)
            el('td',minutes(low,high),row)
          }
        }
        el('small','Shading spans uncertain setup work. Lines can overlap. Dots mark your team size.',comparison)
        const scenario=estimate(alt,state)
        el('p',alt.name+' · '+(scenario.shared?'Assumes a shared workflow using documented management and task tools.':'Shared routing is unverified. Estimates allow for both shared and manually wired connections.'),comparison)
        const buttons=el('div','',comparison);buttons.className='pairButtons'
        el('button','Swap hosts',buttons).onclick=()=>{
          otherId=p.id
          state.host=alt.id
          render(true);terms(0)
        }
        const share=el('button','Copy comparison link',buttons)
        share.onclick=async()=>{
          const address=location.href.split('#')[0]+link(state)+'&compare='+alt.id
          try{await navigator.clipboard.writeText(address);share.textContent='Copied!'}
          catch{window.prompt('Copy comparison link',address)}
        }
      }
      compare.onchange=compareTimes
      compareTimes()
      el('h3',p.name+' · calculation',body)
      el('p','The model allows '+minutes(...timing.launch)+' for launch. Each extra role needs configuration. One lead connects to each specialist. All pairs connects every pair once.',body)
      const entries=[
        ['First launch',minutes(...timing.launch)],
        ['Configure '+(state.roles-1)+' more roles',minutes(timing.configure)],
        [timing.links+' connections · test each',minutes(timing.sharedTime)],
        ['Extra manual wiring',minutes(0,timing.shared?0:timing.manualTime-timing.sharedTime)],
        ['Capacity change',minutes(...timing.scale)]
      ]
      for(const [name,value] of entries){
        const row=el('div','',body);row.className='row estimate'
        el('span',name,row);el('strong',value,row)
      }
      el('p',timing.shared?'Manager coordination and shared tasks are documented. We assume a common workflow can route handoffs after role setup. Direct pairwise permissions may still take extra work.':'Shared routing is unverified. The range spans common routing through manual wiring of every pair. It does not imply the host lacks team tools.',body)
      el('p','Unverified launch and expansion tasks add time only to the upper estimate. Waiting, testing task quality, training and ongoing supervision are excluded.',body)
      el('h3','Your assumptions · minutes',body)
      const form=el('form','',body);form.className='assumptions'
      const fields=timeInputs.map((title,k)=>{
        const label=el('label',title,form)
        const box=el('input','',label);box.type='number';box.min=0;box.max=99;box.required=true;box.value=state.times[k]
        return box
      })
      const label=el('label','Include a capacity upgrade for teams',form)
      const grow=el('input','',label);grow.type='checkbox';grow.checked=state.grow
      el('button','Update estimates',form).className='primary'
      form.onsubmit=e=>{
        e.preventDefault();state.times=fields.map(f=>Number(f.value));state.grow=grow.checked
        render();terms(0)
      }
      el('h3','Launch and expansion checks',body)
      steps.forEach((step,k)=>{
        const row=el('div','',body);row.className='question'
        el('strong',duties[k],row)
        el('span',{customer:'You',host:'No extra step',unknown:'Check'}[step],row).className=step==='host'?'listed':step
      })
      if(c){
        el('p',c.growth,body)
        c.sources.forEach((url,k)=>source(url,planSource(url,k),el('p','',body)))
      }
      return
    }
    if(i===3){
      if(!c){el('p','No offer verified yet.',body);return}
      el('h3',quote.rate+' · '+c.plan,body)
      el('p',c.usage,body)
      if(c.allowance){
        el('strong',c.allowance.atLimit,body).className='limit'
        el('p',c.allowance.details,body)
        el('h3','Worked example',body)
        el('p',c.allowance.example,body)
        el('h3','Billing and capacity',body)
      }
      for(const text of quote.alternatives)el('p','Optional · '+text,body).className='prepay'
      el('p',c.term+' · '+c.pricing,body)
      el('strong',c.agents,body)
      el('p',c.capacity,body)
      el('p',c.growth,body)
      el('p','Budget uses ongoing renewals or the regular published rate for one billing unit. Prepaid alternatives and introductory discounts are excluded. Other tools, setup, taxes and usage can cost extra. Capabilities may require another tier or runtime.',body)
      if(c.currency==='EUR'){
        el('p','About $'+quote.usd.toFixed(2)+' at $'+fx.eurUsd+' per euro on '+fx.date+'.',body)
        source(fx.source,'ECB reference rate',body)
      }
      el('h3','Checked '+c.reviewed,body)
      c.sources.forEach((url,k)=>source(url,planSource(url,k),el('p','',body)))
      return
    }
    el('p',i===1?'Each documented coordination tool counts once. Running more independent agents earns no points.':'Each documented way to customize the service counts once. Shell access can use SSH or a terminal. Runtime choice requires two documented options.',body)
    el('p','These checks cover the platform across plans. Unknown means unverified. Only listed features count.',body)
    for(const check of records[i-1]){
      const row=el('div','',body);row.className='question'
      el('strong',check.name,row)
      el('span',{listed:'Listed',unknown:'Unknown',conditional:'Conditional'}[check.status],row).className=check.status
      for(const id of check.ids.filter(id=>p.features[id])){
        const [ref,note]=p.features[id]
        el('p',note,row)
        const d=p.details[id]
        el('p',d.limits,row)
        source(p.sources[ref],(d.evidence==='maintainer-review'?'UI review · related page':'Provider documentation')+' · '+d.reviewed,row)
      }
    }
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
    const {p,values,unknown,conditional}=selected
    dialog(p.name)
    el('p',p.limit,body)
    const e=evidence(p)
    el('h3','Evidence coverage · '+e.documented+' of '+e.total,body)
    el('p',e.publicDocs+' from provider documents · '+e.ui+' from maintainer UI reviews. '+e.conditional+' conditional checks count toward coverage. '+e.unknown+' unknown and '+e.planned+' planned checks are excluded.',body)
    el('p','Coverage uses all '+e.total+' match checks even when a slider is off. Only listed features earn match points. An unknown means support is unverified.',body)
    el('h3','Your map coordinates',body)
    axes.forEach((name,i)=>{el('button',name+' · '+values[i]+' ›',body).onclick=()=>terms(i)})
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
    el('p','The shaded box runs from the origin to the selected point. Read setup time on X and control on Z along its base. Its height shows the number of team tools on Y. A zero score flattens the box along that axis. Farther along X means faster setup, Y means more team tools and Z means more control. Use Priority match for an overall comparison based on your preferences. Select an axis above the map for the calculation.',body)
    const descriptions=[
      'X measures the work you put into launching and connecting agents. Fewer minutes put a host closer to the arrowhead. The map uses the midpoint of each estimated range on a logarithmic scale. If every midpoint is equal, all hosts start at zero on X. Select your setup time to adjust the estimates.',
      'More team tools give you more ways to delegate work, review handoffs and approve actions. The score counts documented features across nine checks. Ease of use is untested. Agent counts are excluded.',
      'Fewer documented options → more options. Seven checks cover shell access, keys, runtimes, lifecycle controls, Docker, files and local models.'
    ]
    axes.forEach((axis,i)=>{
      el('h3','XYZ'[i]+' · '+axis,body).style.color=accents[i]
      el('p',descriptions[i],body)
    })
    el('h3','Max monthly price',body)
    el('p','The slider dims hosts above your limit and puts them last in the list. Unknown prices stay visible. A $10 plan billed per agent costs $50 for five agents. A $10 server can cover several agents if they fit. Both pass a $10 limit. The cap uses the one-month renewal or regular published rate, including monthly equivalents for metered offers and 30-day packages. Discounts and longer commitments are excluded. Select a rate to see terms and sources. Shared agents compete for resources. Agent examples depend on workload. Model use, servers and taxes may add cost.',body)
    el('p','Euro offers use the ECB rate on '+fx.date+' of $'+fx.eurUsd+' per euro.',body)
    el('h3','Priority match',body)
    el('p','Each slider weights five questions from 0 to 10. Zero skips them. Only listed answers earn points. Divide earned points by all active weights across the questions. Select any slider title to inspect its evidence. Unknown means unverified.',body)
    el('p','Larger planets have a stronger priority match. Selection enlarges one planet. When labels need space, a white line connects the selected planet to its exact position. Choose Exact points to remove spacing and see ties. Each number counts hosts at the same point.',body)
    el('p','AI Agent Store publishes this comparison. AI Agent Teams opens selected and has deeper coverage. All hosts use the same formula. The cost controls measure billing flexibility, not dollar amounts.',body)
    el('a','Inspect the dataset ↗',body).href='../providers.json'
  }
  $('#exact').onclick=()=>{
    state.exact=!state.exact
    if(state.exact&&state.zoom>100)state.zoom=100
    render(true)
  }
  const spin=value=>{
    spinning=value
    $('#spin').setAttribute('aria-pressed',value)
    scene.setSpin(value)
  }
  $('#spin').onclick=()=>{spin(!spinning);if(!spinning)render()}
  const compare=comparison({providers,groups,labels,el,source})
  function openPair(id){
    spin(false)
    const alt=data.find(row=>row.p.id===id&&id!==state.host)||
      data.filter(row=>row!==selected).sort(listOrder)[0]
    if(!alt)return
    compare(state,alt.p.id,(first,second)=>{
      state.host=first
      previousHost=second
      render(true)
    })
  }
  $('#compare').onclick=$('#compareSelected').onclick=()=>openPair(previousHost)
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
    el('p',selected.p.name+' · Your team, time assumptions, priorities, budget and camera are saved in the link. Results reflect the latest catalog.',body)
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
  function restore(){
    const hash=location.hash
    const comparison=new URLSearchParams(hash.slice(1)).get('compare')
    state=readView(hash,providers)
    if(modal.open)modal.close()
    if($('#pair').open)$('#pair').close()
    spin(false)
    render(true)
    const partner=readPartner(hash,state,providers)
    if(partner||new URLSearchParams(hash.slice(1)).get('pair')==='1')openPair(partner)
    else if(comparison!==state.host&&providers.some(p=>p.id===comparison)){
      otherId=comparison
      terms(0)
    }
  }
  $('#pair').addEventListener('close',()=>{
    if(!$('#pair').open&&location.hash.includes('&vs='))history.replaceState(null,'',link(state))
  })
  modal.addEventListener('close',()=>{
    if(!modal.open&&location.hash.includes('&compare='))history.replaceState(null,'',link(state))
  })
  window.onhashchange=restore
  $('#status').hidden=true
  restore()
}
function graphic(parent,w,h,markup){
  parent.innerHTML='<svg class="graphic" viewBox="0 0 '+w+' '+h+'" aria-hidden="true">'+markup+'</svg>'
}
function drawNetwork(parent,state,timing){
  const count=state.roles
  const pts=Array.from({length:count},(_,i)=>{
    const a=2*Math.PI*(i-(state.mesh?0:1))/Math.max(1,count-(state.mesh?0:1))
    return !i&&(!state.mesh||count===1)?[32,32]:[32+24*Math.sin(a),32-24*Math.cos(a)]
  })
  let lines='',dots=''
  pts.forEach(([x,y],i)=>{
    for(let j=0;j<i;j++)if(!j||state.mesh)lines+='<line x1="'+x+'" y1="'+y+'" x2="'+pts[j][0]+'" y2="'+pts[j][1]+'"/>'
    dots+='<circle cx="'+x+'" cy="'+y+'" r="3.3"/>'
  })
  graphic(parent,64,64,'<g stroke="#6b9fac" opacity=".6">'+lines+'</g><g fill="#88ffe4" stroke="#142338">'+dots+'</g>')
  const desc=el('span',timing.links+' connection'+(timing.links===1?'':'s'),parent)
  el('small','Edit time estimates ›',desc)
}
function drawTrend(parent,p,state,large=false,alt){
  const rows=Array.from({length:12},(_,i)=>estimate(p,state,i+1))
  const other=alt?Array.from({length:12},(_,i)=>estimate(alt,state,i+1)):[]
  const max=Math.max(1,rows.at(-1).high,other.at(-1)?.high||0), h=large?94:43
  const x=i=>6+228*i/11,y=v=>h+4-v/max*h
  const points=(key)=>rows.map((r,i)=>x(i)+','+y(r[key]))
  const low=points('low'),high=points('high')
  let markup=[0,.5,1].map(k=>'<path stroke="#b3d6fd33" d="M6 '+y(max*k)+'H234"/>').join('')
  markup+='<polygon points="'+low.concat(high.slice().reverse()).join(' ')+'" fill="#78ffde33" stroke="none"/>'
  const idx=state.roles-1
  markup+='<path stroke="#fff9" stroke-dasharray="2 2" d="M'+x(idx)+' 3V'+(h+5)+'"/>'
  for(const key of ['low','high']){
    markup+='<polyline stroke="#73f3d9" stroke-width="1.6" points="'+points(key).join(' ')+'"/>'
    markup+='<circle cx="'+x(idx)+'" cy="'+y(rows[idx][key])+'" r="3" fill="#bafff2" stroke="#113e47"/>'
  }
  if(alt){
    const curve=key=>other.map((r,i)=>x(i)+','+y(r[key]))
    markup+='<polygon points="'+curve('low').concat(curve('high').reverse()).join(' ')+'" fill="#ffb57d21"/>'
    for(const key of ['low','high']){
      markup+='<polyline stroke="#ffb57d" stroke-dasharray="3 2" stroke-width="1.25" points="'+curve(key).join(' ')+'"/>'
      markup+='<circle cx="'+x(idx)+'" cy="'+y(other[idx][key])+'" r="2" fill="#ffb57d"/>'
    }
  }
  graphic(parent,240,h+10,markup)
  if(large)return
  const label=el('span','',parent);label.className='trendLabels'
  el('span','1 role · '+minutes(...rows[0].launch),label)
  el('span','12 roles · '+minutes(rows[11].low,rows[11].high),label)
}
function download({p,coverage,values},state){
  const c=document.createElement('canvas'),s=$('#space'),ctx=c.getContext('2d')
  c.width=1600
  const h=Math.round(c.width*s.height/s.width)
  c.height=h+300
  ctx.fillStyle='#070e1e';ctx.fillRect(0,0,c.width,c.height)
  ctx.drawImage(s,0,0,c.width,h)
  ctx.fillStyle='#7bf4db';ctx.font='600 42px system-ui'
  ctx.fillText('Agent Atlas   /   '+p.name,55,h+66,950)
  ctx.fillStyle='white';ctx.font='26px system-ui'
  ctx.fillText(coverage===null?'No active priorities':coverage+'% match · '+(state.budget===noLimit?'Any budget':'$'+state.budget+' cap'),1110,h+63,435)
  const priorityLabels=priorities.map(([name],i)=>name+' '+state.weights[i])
  ctx.fillText(priorityLabels.slice(0,4).join('   ·   '),55,h+125,1490)
  ctx.fillText(priorityLabels.slice(4).join('   ·   '),55,h+165,1490)
  ctx.fillStyle='#a1adc3';ctx.font='21px system-ui'
  ctx.fillText(state.roles+' roles · '+(state.mesh?'All pairs':'One lead')+' · Estimated setup '+values[0]+' · Team management '+values[1]+' · Control '+values[2],55,h+212,1490)
  ctx.fillText(location.host+location.pathname+link(state),55,h+259,1490)
  const a=document.createElement('a')
  a.href=c.toDataURL();a.download='agent-atlas-'+p.id+'.png';a.click()
}
start().catch(e=>{
  console.error(e)
  $('#status').textContent='Map unavailable. '
  el('a','Open the text finder',$('#status')).href='../'
})
