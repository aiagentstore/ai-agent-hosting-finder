const one = selector => document.querySelector(selector)
const all = selector => Array.from(document.querySelectorAll(selector))
const boxes = all('input[type=checkbox]')
const labels = new Map(boxes.map(box => [box.value,box.parentElement.textContent]))
const cards = all('article').map(element => ({
  element,
  facts: new Map(Array.from(element.querySelectorAll('[data-id]'), el => [el.dataset.id,el]))
}))

function render() {
  const selected = boxes.filter(box => box.checked).map(box => box.value)
  const total = selected.length
  const hash = selected.join(',')
  if (location.hash.slice(1) !== hash) history.replaceState(null,'',location.pathname + location.search + (hash ? '#' + hash : ''))
  one('#share').textContent = 'Copy search link'
  one('#clear').disabled = total === 0 && !one('#search').value
  for (const preset of all('[data-preset]')) {
    const ids = preset.dataset.preset.split(',')
    preset.setAttribute('aria-pressed', ids.length===total && ids.every(id => selected.includes(id)))
  }
  for (const group of all('aside details')) {
    const n = group.querySelectorAll(':checked').length
    group.querySelector('span').textContent = n || ''
  }
  one('#active').replaceChildren(...selected.map(id => {
    const chip = document.createElement('button')
    chip.textContent = labels.get(id) + ' ×'
    chip.setAttribute('aria-label','Remove ' + labels.get(id))
    chip.onclick = () => select(selected.filter(k => k!==id))
    return chip
  }))
  const ranked = cards.map(({element,facts}) => {
    const missing = selected.filter(id => !facts.has(id))
    const conditional = selected.filter(id => facts.get(id)?.dataset.state==='conditional')
    const score = element.querySelector('.score')
    score.textContent = total ? (total - missing.length) + ' / ' + total + (conditional.length ? ' · check eligibility' : ' covered') : ''
    score.classList.toggle('full',total > 0 && !missing.length && !conditional.length)
    element.querySelector('.matches').replaceChildren(...selected.filter(id => facts.has(id)).map(id => facts.get(id).cloneNode(true)))
    const planned = new Set((element.dataset.planned || '').split(','))
    const unverified = missing.filter(id => !planned.has(id))
    const upcoming = missing.filter(id => planned.has(id))
    element.querySelector('.unknown').textContent = [
      unverified.length ? 'Unknown · ' + unverified.map(id => labels.get(id)).join(', ') : '',
      upcoming.length ? 'Coming soon · ' + upcoming.map(id => labels.get(id)).join(', ') : ''
    ].filter(Boolean).join(' / ')
    return {element, gaps:missing.length, conditional:conditional.length}
  }).sort((a,b) => a.gaps - b.gaps || Number(!!a.conditional) - Number(!!b.conditional) || a.element.querySelector('h3').textContent.localeCompare(b.element.querySelector('h3').textContent))
  const exact = ranked.filter(c => !c.gaps && !c.conditional).length
  one('#results h2').textContent = total ? exact === 0 ? ranked.some(c=>!c.gaps) ? 'Check eligibility' : 'No confirmed match' : exact + ' exact match' + (exact===1?'':'es') : 'All providers'
  one('#cards').replaceChildren(...ranked.map(c => c.element))
}

function select(ids) {
  for (const box of boxes) box.checked = ids.includes(box.value)
  render()
}

for (const button of all('[data-preset]')) button.onclick = () => select(button.dataset.preset.split(','))
one('aside').onchange = render
const search = one('#search')
const index = boxes.map(box => {
  const id = box.value
  const texts = cards.map(c=>c.facts.get(id)?.textContent || '')
  return {box, text:[id,labels.get(id),...texts].join(' ').toLowerCase()}
})
let expanded
function filter() {
  const query = search.value.toLowerCase().trim()
  const groups = all('aside details')
  if (query && !expanded) expanded = groups.map(g=>g.open)
  let matches = 0
  for (const {box,text} of index) {
    const visible = query.split(/\s+/).every(word => text.includes(word))
    box.parentElement.hidden = !visible
    if (visible) matches++
  }
  groups.forEach((g,i) => {
    g.hidden = !g.querySelector('label:not([hidden])')
    if (query) g.open = !g.hidden
    else if (expanded) g.open = expanded[i]
  })
  if (!query) expanded = null
  one('#found').textContent = query ? matches ? matches + ' found · select to compare' : 'No features found. Try fewer words.' : ''
  one('#clear').disabled = !search.value && !boxes.some(b=>b.checked)
}
search.oninput = filter
one('#clear').onclick = () => {
  search.value = ''
  filter()
  select([])
}
one('#share').onclick = async function () {
  try {
    await navigator.clipboard.writeText(location.href)
    this.textContent = 'Copied!'
  } catch {
    window.prompt('Copy this link',location.href)
  }
}
function restore() {
  select(location.hash.slice(1).split(','))
}
window.addEventListener('hashchange',restore)
if (matchMedia('(max-width:850px)').matches) one('aside details').open = false
restore()
for (const widget of all('[hidden]')) widget.hidden = false
one('.jump').onclick = () => one('#results').scrollIntoView()
