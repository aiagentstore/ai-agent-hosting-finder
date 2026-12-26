import {priorities,statusOf,measure,evidence,pairLink,planSource,presets,noLimit} from './model.mjs'

const $=id=>document.getElementById(id)
const statusLabels={listed:'Listed',conditional:'Conditional',planned:'Planned',unknown:'Unknown'}
export function comparison({providers,groups,labels,el,source}){
  const pair=$('pair'),copy=$('pairCopy'),selectors=[$('firstHost'),$('secondHost')]
  const scope=$('scope'),filter=$('findCheck'),different=$('different')
  const all=Object.entries(groups).map(([name,group])=>[name,Object.keys(group)])
  const total=evidence(providers[0]).total
  el('option',total+' match checks',scope).value='match'
  el('option','All '+Object.keys(labels).length+' features',scope).value='all'
  const sorted=[...providers].sort((a,b)=>a.name.localeCompare(b.name))
  for(const select of selectors){
    for(const p of sorted)el('option',p.name,select).value=p.id
  }
  $('pairClose').onclick=()=>pair.close()
  copy.onclick=async()=>{
    const address=location.href
    try{
      await navigator.clipboard.writeText(address)
      if(location.href===address)copy.lastChild.textContent='Copied!'
    }catch{window.prompt('Copy comparison link',address)}
  }
  function block(parent,style,text=''){
    const node=el('div',text,parent)
    node.className=style
    return node
  }
  function evidenceCell(cell,p,key){
    const status=statusOf(p,key)
    if(status==='unknown'){
      el('p','Support is unverified.',cell)
    }else if(status==='planned'){
      const item=p.roadmap.find(r=>r.id===key)
      el('p',item.note,cell)
      el('small','Roadmap · '+item.reviewed,cell)
    }else{
      const [ref,note]=p.features[key],d=p.details[key]
      el('p',note,cell)
      el('p',d.limits,cell)
      source(p.sources[ref],(d.evidence==='maintainer-review'?'UI review · related page':'Provider documentation')+' · '+d.reviewed,cell)
    }
  }
  function features(hosts,view){
    const rows=$('featureRows'),query=filter.value.trim().toLowerCase()
    rows.replaceChildren()
    const weighted=scope.value==='match'
    let count=0
    for(const [i,[name,ids]] of (weighted?priorities:all).entries()){
      const section=document.createElement('section')
      const weight=view.weights[i]
      const header=el('h4','',section)
      const title=el('span',name,header)
      for(const p of hosts)el('span',p.name,header)
      if(weighted)el('small',weight?'Priority '+weight+'/10':'Off',title)
      for(const key of ids){
        const values=hosts.map(p=>statusOf(p,key))
        if(different.checked&&values[0]===values[1])continue
        if(query&&!(name+' '+labels[key]+' '+key).toLowerCase().includes(query))continue
        count++
        const detail=el('details','',section)
        detail.dataset.feature=key
        const summary=el('summary','',detail)
        el('span',labels[key],summary)
        values.forEach((value,i)=>{
          const tag=el('span',statusLabels[value],summary)
          tag.className=value
          tag.setAttribute('aria-label',hosts[i].name+' · '+statusLabels[value])
        })
        detail.ontoggle=()=>{
          if(!detail.open||detail.children.length>1)return
          const cells=block(detail,'columns proof')
          hosts.forEach(p=>{
            const cell=block(cells,'')
            el('strong',p.name,cell)
            evidenceCell(cell,p,key)
          })
        }
      }
      if(section.children.length>1)rows.append(section)
    }
    $('compareCount').textContent=count?count+' '+(count===1?'feature':'features')+' · Open a row for sources and limitations.':'No features match these filters.'
  }
  function overview(hosts,view){
    const root=$('overview')
    root.replaceChildren()
    const scores=hosts.map(p=>measure(p,view.weights,view))
    const columns=block(root,'columns scores')
    const preset=Object.keys(presets).find(k=>String(presets[k])===String(view.weights))||'Custom'
    for(const {p,coverage} of scores){
      const card=block(columns,'scoreCard')
      const e=evidence(p)
      el('strong',p.name,card)
      block(card,'metric','Priority match · '+preset)
      block(card,'percent',coverage===null?'—':coverage+'%')
      block(card,'metric','Evidence coverage')
      const count=block(card,'fraction',e.documented+' / '+e.total)
      const track=block(count,'track')
      block(track,'').style.width=e.documented/e.total*100+'%'
      el('small',e.publicDocs+' from docs · '+e.ui+' from UI reviews',card)
    }
    el('p','Coverage counts listed and conditional features across all '+total+' checks. Only listed features earn match points. An unknown feature may still be available.',root)
    if(hosts.some(p=>p.id==='ai-agent-teams'))el('p','AI Agent Store publishes this comparison and covers its own platform in greater detail.',root).className='disclosure'
    function row(name,fill,parent=root){
      const line=block(parent,'columns fact')
      for(const item of scores){
        const cell=block(line,'')
        block(cell,'metric',name)
        fill(cell,item)
      }
    }
    row('Ongoing price',(cell,{p,quote,over})=>{
      const c=p.comparison
      el('strong',quote.rate,cell).className=over?'over':''
      if(!c)return
      el('small',[c.plan,quote.note,over?'Over $'+view.budget+' limit':''].filter(Boolean).join(' · '),cell)
      for(const text of quote.alternatives)el('small','Optional · '+text,cell).className='prepay'
    })
    row('Agent capacity',(cell,{p})=>el('span',p.comparison?.agents??'Agent count unknown',cell))
    row('AI usage',(cell,{p})=>{
      el('span',p.comparison?.usage??'AI usage unverified',cell)
      if(p.comparison?.allowance)el('small',p.comparison.allowance.atLimit,cell).className='limit'
    })
    const terms=el('details','',root)
    el('summary','Plan limits, examples and sources',terms)
    const termsGrid=block(terms,'columns proof')
    for(const p of hosts){
      const c=p.comparison,cell=block(termsGrid,'')
      el('strong',p.name,cell)
      el('p',p.limit,cell)
      if(!c)continue
      el('p',c.pricing,cell)
      el('p',c.capacity,cell)
      if(c.allowance){
        el('p',c.allowance.details,cell)
        el('p',c.allowance.example,cell)
      }
      el('small','Checked '+c.reviewed,cell)
      c.sources.forEach((url,i)=>source(url,planSource(url,i),cell))
    }
    const roles=view.roles===1?'1 role':view.roles+' roles · '+(view.mesh?'all pairs':'one lead')
    el('h3','Your setup · '+roles,root)
    const metrics=block(root,'columns measures')
    const metricNames=['Est. setup time','Team management','Control & flexibility']
    for(const {values} of scores){
      const col=block(metrics,'')
      metricNames.forEach((label,i)=>{
        const field=block(col,'')
        el('span',label,field)
        el('strong',values[i],field)
      })
    }
    el('p','Features can span plans. Prices cover one billing unit'+(view.budget===noLimit?'':' with a $'+view.budget+' limit')+'. Setup times use your estimates.',root)
  }
  return (view,other,onChange)=>{
    selectors[0].value=view.host
    selectors[1].value=other
    filter.value=''
    different.checked=false
    scope.value='match'
    function refresh(){
      const hosts=selectors.map(s=>providers.find(p=>p.id===s.value))
      selectors.forEach((s,i)=>{
        for(const opt of s.options)opt.disabled=opt.value===hosts[1-i].id
      })
      const [first,second]=hosts
      onChange(first.id,second.id)
      history.replaceState(null,'',pairLink(view,second.id))
      copy.lastChild.textContent='Copy link'
      overview(hosts,view)
      filter.oninput=scope.onchange=different.onchange=()=>features(hosts,view)
      features(hosts,view)
      pair.scrollTop=0
    }
    for(const selector of selectors)selector.onchange=refresh
    $('swap').onclick=()=>{
      const [left,right]=selectors
      const old=left.value
      left.value=right.value
      right.value=old
      refresh()
    }
    refresh()
    pair.showModal()
  }
}
