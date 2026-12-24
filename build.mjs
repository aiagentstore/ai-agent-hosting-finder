import { readFileSync, writeFileSync } from 'node:fs'
import assert from 'node:assert/strict'

const data = JSON.parse(readFileSync('docs/providers.json'))
const { reviewed, groups, providers } = data
const features = Object.assign({}, ...Object.values(groups))
const keys = Object.keys(features)
const count = arr => new Set(arr).size
assert.equal(keys.length, Object.values(groups).flatMap(Object.keys).length)
assert.equal(count(providers.map(p => p.name)), providers.length)
assert.match(reviewed, /^\d{4}-\d{2}-\d{2}$/)
for (const p of providers) {
  for (const [key, [ref, note]] of Object.entries(p.features)) {
    assert(Object.hasOwn(features, key), key)
    assert.equal(new URL(p.sources[ref]).protocol, 'https:')
    assert(note.length > 10)
  }
}
for (const key of keys) {
  assert.match(key, /^[a-z-]+$/)
  assert(providers.some(p => p.features[key]), key)
}

const escape = s => s.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
const presets = {
  'Mixed agent team': ['hermes','openclaw','mixed'],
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
<link rel="stylesheet" href="style.css">
<link rel="alternate" type="application/json" href="providers.json">
<script src="finder.js" defer></script></head>
<body><header><nav><strong><svg viewBox="0 0 32 32" width="32" height="32" aria-hidden="true"><rect width="32" height="32" rx="9" fill="#304bc2"/><path d="M8 11h16M8 16h11M8 21h6" stroke="white" stroke-width="3" stroke-linecap="round"/></svg> AI Agent Hosting Finder</strong>
<a href="providers.json">JSON</a><a href="https://github.com/aiagentstore/ai-agent-hosting-finder">GitHub ↗</a></nav></header>
<main>
<div class="intro"><small>HOSTING DIRECTORY &nbsp; / &nbsp; ${providers.length} PROVIDERS</small>
<h1>Where should your agents run?</h1>
<p>Choose what you need from an OpenClaw, Hermes or Paperclip host. Check the evidence behind every match.</p></div>
<div class="presets" hidden>${Object.entries(presets).map(([name,list]) => {
  assert(list.every(k => keys.includes(k)))
  return `<button data-preset="${list.join(',')}" aria-pressed="false">${escape(name)}</button>`
}).join('')}</div>
<div class="layout">
<aside hidden><div class="row"><h2>Requirements</h2><button id="clear">Clear all</button></div>
${Object.entries(groups).map(([group,items],i) =>
  `<details ${i===0?'open':''}><summary>${escape(group)} <span></span></summary>
  ${Object.entries(items).map(([id,name]) => `<label><input type="checkbox" value="${id}">${escape(name)}</label>`).join('')}</details>`).join('')}
<button class="jump">View results ↓</button></aside>
<section id="results"><div class="row"><h2 aria-live="polite">All providers</h2><button id="share" hidden>Copy search link</button></div>
<div id="active"></div>
<p class="hint">Unknown means the sources reviewed did not confirm a feature. Plans and add-ons vary.</p>
<noscript>All profiles are available below. Enable JavaScript to filter them.</noscript>
<div id="cards">
${providers.map(p => `<article><div class="row"><h3>${escape(p.name)}</h3><span class="score"></span></div>
${p.name!==p.vendor?`<small>BY ${escape(p.vendor.toUpperCase())}</small>`:''}
<p>${escape(p.summary)}</p><p class="limit">${escape(p.limit)}</p>
<div class="matches"></div><p class="unknown"></p>
<details><summary>All documented features (${Object.keys(p.features).length})</summary>
${Object.entries(p.features).map(([key,[ref,note]]) =>
  `<div class="fact" data-id="${key}"><strong>${escape(features[key])}</strong> · <a href="${escape(p.sources[ref])}">Source ↗</a><br>${escape(note)}</div>`).join('')}</details></article>`).join('')}
</div></section></div>
<footer>Maintained by <a href="https://aiagentstore.ai/">AI Agent Store</a>, maker of AI Agent Teams. Reviewed ${reviewed} using provider documentation. We have not tested every setup. <a href="https://github.com/aiagentstore/ai-agent-hosting-finder/issues">Suggest a correction ↗</a></footer>
</main></body></html>\n`
writeFileSync('docs/index.html',html)

const matrix = ['# AI agent hosting comparison', '',
  `Reviewed ${reviewed} by AI Agent Store, which makes AI Agent Teams. Each **Yes** links to vendor documentation. A dash means unknown. Coverage varies by provider. Confirm the combination and plan with the vendor before buying.`, '',
  '[Find a host](https://aiagentstore.github.io/ai-agent-hosting-finder/) · [Read the evidence notes](docs/providers.json)']
for (const [group, items] of Object.entries(groups)) {
  matrix.push('', '## ' + group, '', '| Capability | ' + providers.map(p => p.name).join(' | ') + ' |',
    '|---|' + '---|'.repeat(providers.length))
  for (const [key,label] of Object.entries(items)) {
    const cells = providers.map(p => p.features[key] ? `[Yes](${p.sources[p.features[key][0]]})` : '—')
    matrix.push(`| ${label} | ${cells.join(' | ')} |`)
  }
}
writeFileSync('COMPARISON.md',matrix.join('\n') + '\n')
