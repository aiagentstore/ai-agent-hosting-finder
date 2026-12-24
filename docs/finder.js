const one = selector => document.querySelector(selector)
const all = selector => Array.from(document.querySelectorAll(selector))
const boxes = all('input')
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
  one('#clear').disabled = total === 0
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
    const score = element.querySelector('.score')
    score.textContent = total ? (total - missing.length) + ' / ' + total + ' documented' : ''
    score.classList.toggle('full',total > 0 && !missing.length)
    element.querySelector('.matches').replaceChildren(...selected.filter(id => facts.has(id)).map(id => facts.get(id).cloneNode(true)))
    element.querySelector('.unknown').textContent = missing.length ? 'Unknown · ' + missing.map(id => labels.get(id)).join(', ') : ''
    return {element, gaps:missing.length}
  }).sort((a,b) => a.gaps - b.gaps)
  const exact = ranked.filter(c => !c.gaps).length
  one('#results h2').textContent = total ? exact === 0 ? 'No confirmed match' : exact + ' exact match' + (exact===1?'':'es') : 'All providers'
  one('#cards').replaceChildren(...ranked.map(c => c.element))
}

function select(ids) {
  for (const box of boxes) box.checked = ids.includes(box.value)
  render()
}

for (const button of all('[data-preset]')) button.onclick = () => select(button.dataset.preset.split(','))
one('aside').onchange = render
one('#clear').onclick = () => select([])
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
