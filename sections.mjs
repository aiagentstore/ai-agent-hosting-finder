export const escape = s => s.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
export const context = item => item.evidence === 'maintainer-review' ? 'Maintainer UI review · related page' : 'Provider documentation'
export const state = item => item.availability === 'conditional' ? 'Conditional' : 'Listed'

export function profile(data,p) {
  return Object.entries(data.groups).map(([group,features])=>{
    const ids = Object.keys(features).filter(k=>Object.hasOwn(p.features,k))
    if (!ids.length) return ''
    return `<details class="topic"><summary>${escape(group)} (${ids.length})</summary>${ids.map(k=>{
      const [source,note] = p.features[k]
      const info = p.details[k]
      const c = data.capabilities[k]
      return `<section class="fact" data-id="${k}" data-state="${info.availability}">
      <h4>${escape(features[k])}</h4>
      <p>${escape(note)}</p>
      <dl>${[['Problem',c.problem],['Example',c.useCase],['Value',c.value],['Where',info.where],['Limits',info.limits]].map(([label,v])=>`<dt>${label}</dt><dd>${escape(v)}</dd>`).join('')}</dl>
      <div>${state(info)} · <a href="${escape(p.sources[source])}">${context(info)} ↗</a> · ${info.reviewed}</div>
      </section>`
    }).join('')}</details>`
  }).join('')
}

export function guide(data,p) {
  const lines = ['# '+p.name+' feature guide','',
    'Published by '+p.vendor+'. This guide covers customer workflows. Examples illustrate possible uses. Availability depends on your plan, software, permissions and connected accounts. A maintainer UI review describes product controls seen in code. The related page provides context and may omit those details.','',
    '[Search all hosts](https://aiagentstore.github.io/ai-agent-hosting-finder/) · [Comparison](COMPARISON.md) · [Structured data](docs/providers.json)','']
  for(const item of p.roadmap) lines.push('**Coming soon — '+item.name+'**. '+item.note+' This announcement is excluded from current matches.','')
  for(const [group,features] of Object.entries(data.groups)) {
    const ids=Object.keys(features).filter(k=>Object.hasOwn(p.features,k))
    if(!ids.length) continue
    lines.push('## '+group,'')
    for(const k of ids) {
      const [ref,description]=p.features[k]
      const detail=p.details[k]
      const cap=data.capabilities[k]
      lines.push('### '+features[k],'',cap.problem+' '+description,'',
        '**Example** — '+cap.useCase+' '+cap.value,'',
        '**Where** — '+detail.where+'','', '**Limits** — '+detail.limits,'',
        `[${context(detail)}](${p.sources[ref]}) · ${state(detail)} · Reviewed ${detail.reviewed} · [Compare this capability](https://aiagentstore.github.io/ai-agent-hosting-finder/#${k})`,'')
    }
  }
  return lines.join('\n')
}
