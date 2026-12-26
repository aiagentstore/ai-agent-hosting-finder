import { readFileSync, writeFileSync } from 'node:fs'
import assert from 'node:assert/strict'

import {evidence,planSource,price} from './docs/explorer/model.mjs'
import {validate} from './validate.mjs'
import {escape,profile,guide,state} from './sections.mjs'

const data = JSON.parse(readFileSync('docs/providers.json'))
const { reviewed, groups, providers } = data
const features = Object.assign({}, ...Object.values(groups))
const keys = Object.keys(features)
validate(data)
const teams = providers.find(p=>p.id==='ai-agent-teams')
writeFileSync('AI-AGENT-TEAMS.md',guide(data,teams))

function compareLink(p){
  const e=evidence(p)
  return `<p class="hint">Atlas evidence coverage · ${e.documented} of ${e.total} checks · <a href="explorer/#host=${p.id}&amp;pair=1">Compare side by side ↗</a></p>`
}
function planCard(p){
  const c=p.comparison
  if(!c)return ''
  const q=price(p)
  const allowance=c.allowance
  const usage=allowance?'<br>'+escape(allowance.atLimit):''
  const alternatives=q.alternatives.map(t=>'<br><b>Optional · '+escape(t)+'</b>').join('')
  const card=`<p><b>${escape(q.rate)} · ${escape(c.usage)}</b>${usage}<br>${escape(c.agents)} · ${escape(q.note||c.term)}${alternatives}<br><small>${escape(c.pricing)} ${escape(c.capacity)}</small></p>`
  if(!allowance)return card
  const sources=c.sources.map((url,i)=>`<a href="${escape(url)}">${escape(planSource(url,i))} ↗</a>`)
  return card+`<details><summary>How far does the included AI go?</summary>
<p>${escape(allowance.details)}</p>
<p><b>Example</b> · ${escape(allowance.example)}</p>
<p>${sources.join(' · ')}</p></details>`
}

const presets = {
  'Mixed agent team': ['hermes','openclaw','mixed'],
  'Morning briefing': ['daily-news','news-audio','voice'],
  'Review decisions': ['blockers','suggestions','suggestion-progress'],
  'Android app': ['android','listen','mobile-alerts'],
  'Browser work': ['browser','takeover','sessions'],
  'White-label sales': ['brand','domain','stripe','pricing'],
  'Developer access': ['openclaw','ssh','keys'],
  'Connect a local model': ['local']
}
const html = `<!doctype html>
<html lang="en"><head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>AI Agent Hosting Finder · Compare OpenClaw, Hermes and white-label hosting</title>
<meta name="description" content="Compare managed AI agent hosting for OpenClaw, Hermes Agent and Paperclip. Filter by browser control, SSH, white-label resale, Stripe billing and more.">
<link rel="icon" href="explorer/mark.svg">
<link rel="stylesheet" href="style.css">
<link rel="alternate" type="application/json" href="providers.json">
<script src="finder.js" defer></script></head>
<body><header><nav><strong><svg viewBox="0 0 32 32" width="32" height="32" aria-hidden="true"><rect width="32" height="32" rx="9" fill="#304bc2"/><path d="M8 11h16M8 16h11M8 21h6" stroke="white" stroke-width="3" stroke-linecap="round"/></svg> AI Agent Hosting Finder</strong>
<a href="providers.json">JSON</a><a href="https://github.com/aiagentstore/ai-agent-hosting-finder">GitHub ↗</a></nav></header>
<main>
<div class="intro"><small>HOSTING DIRECTORY &nbsp; / &nbsp; ${providers.length} PROVIDERS</small>
<h1>Where should your agents run?</h1>
<a class="explorer" href="explorer/">Explore the 3D hosting map ↗</a>
<p>Choose what you need from an OpenClaw, Hermes or Paperclip host. Search ${keys.length} capabilities and see how each one works, where to find it and what limits apply.</p></div>
<div class="presets" hidden>${Object.entries(presets).map(([name,list]) => {
  assert(list.every(k => keys.includes(k)))
  return `<button data-preset="${list.join(',')}" aria-pressed="false">${escape(name)}</button>`
}).join('')}</div>
<div class="layout">
<aside hidden><div class="row"><h2>Requirements</h2><button id="clear">Clear all</button></div>
<label class="search">Find a feature<input id="search" type="search" autocomplete="off" placeholder="Try voice, blockers, invoices"></label>
<div id="found" role="status"></div>
${Object.entries(groups).map(([group,items],i) =>
  `<details ${group==='Hosting'?'open':''}><summary>${escape(group)} <span></span></summary>
  ${Object.entries(items).map(([id,name]) => `<label><input type="checkbox" value="${id}">${escape(name)}</label>`).join('')}</details>`).join('')}
<button class="jump">View results ↓</button></aside>
<section id="results"><div class="row"><h2 aria-live="polite">All providers</h2><button id="share" hidden>Copy search link</button></div>
<div id="active"></div>
<p class="hint">Unknown means we could not confirm support. Conditional features require extra checks. Atlas evidence coverage counts listed and conditional features across the same 40 checks for every host. AI Agent Store maintains this comparison and covers its own product in more detail.</p>
<noscript>All profiles are available below. Enable JavaScript to filter them.</noscript>
<div id="cards">
${providers.map(p => `<article data-planned="${p.roadmap.map(item=>item.id).join(',')}"><div class="row"><h3>${escape(p.name)}</h3><span class="score"></span></div>
${p.name!==p.vendor?`<small>BY ${escape(p.vendor.toUpperCase())}</small>`:''}
<p>${escape(p.summary)}</p><p class="limit">${escape(p.limit)}</p>
${planCard(p)}
${compareLink(p)}
<div class="matches"></div><p class="unknown"></p>
<details><summary>All documented features (${Object.keys(p.features).length})</summary>
${profile(data,p)}</details>
${p.id==='ai-agent-teams'?`<p class="mobile"><a href="${escape(p.sources.android)}">Android on Google Play ↗</a> · ${p.roadmap.map(item=>escape(item.name)+' coming soon').join(', ')}</p>`:''}</article>`).join('')}
</div></section></div>
<footer>Maintained by <a href="https://aiagentstore.ai/">AI Agent Store</a>, maker of AI Agent Teams. Reviewed ${reviewed} using provider documentation and maintainer UI review. A related page may omit details observed in the UI. We have not tested every setup. <a href="https://github.com/aiagentstore/ai-agent-hosting-finder/issues">Suggest a correction ↗</a></footer>
</main></body></html>\n`
writeFileSync('docs/index.html',html)

const matrix = ['# AI agent hosting comparison', '',
  `Reviewed ${reviewed} by AI Agent Store, which makes AI Agent Teams. Each listing links to provider documentation or a related page for maintainer-reviewed features. Conditional entries depend on eligibility. See the [feature guide](AI-AGENT-TEAMS.md) for evidence and limits. A dash means unknown. Coverage varies by provider. Confirm the combination and plan with the vendor before buying.`, '',
  '[Find a host](https://aiagentstore.github.io/ai-agent-hosting-finder/) · [Read the evidence notes](docs/providers.json)']
matrix.push('', '## What the ongoing price covers', '', 'Examples vary by workload. A server or an app may support several roles. Check concurrency and renewals. Compare regular monthly renewals or published standard rates per billing unit. Prepaid options show the full term cost. Taxes and extra usage may apply.', '', '| Plan | Ongoing rate | AI usage | Agent capacity | Terms |', '|---|---|---|---|---|')
for(const p of providers.filter(p=>p.comparison)){
  const c=p.comparison,q=price(p)
  matrix.push(`| [${p.name} · ${c.plan}](${c.sources[0]}) | ${q.rate} | ${[c.usage,c.allowance?.atLimit].filter(Boolean).join(' · ')} | ${c.agents}. ${c.capacity} | ${[c.term,...q.alternatives.map(t=>'Optional '+t),c.pricing].join(' · ')} |`)
}
matrix.push('', '## How far does the included AI go?', '', 'A scheduled job can call a model several times. Its history, tool results and output can all consume the allowance. Each provider sets its own credit rates. These examples illustrate the arithmetic and do not predict performance.')
for(const {name,comparison:c} of providers.filter(p=>p.comparison?.allowance)){
  const a=c.allowance
  const sources=c.sources.map((url,i)=>`[${planSource(url,i)}](${url})`)
  matrix.push('',`### ${name} · ${c.plan}`, '', `**${c.usage}** · ${a.atLimit}`, '', a.details, '', `**Example** · ${a.example}`, '', sources.join(' · '))
}
for (const [group, items] of Object.entries(groups)) {
  matrix.push('', '## ' + group, '', '| Capability | ' + providers.map(p => p.name).join(' | ') + ' |',
    '|---|' + '---|'.repeat(providers.length))
  for (const [key,label] of Object.entries(items)) {
    const cells = providers.map(p => Object.hasOwn(p.features,key) ? `[${state(p.details[key])}](${p.sources[p.features[key][0]]})` : p.roadmap.some(item=>item.id===key) ? 'Coming soon' : '—')
    matrix.push(`| ${label} | ${cells.join(' | ')} |`)
  }
}
writeFileSync('COMPARISON.md',matrix.join('\n') + '\n')
