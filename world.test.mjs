import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {world} from './docs/explorer/world.mjs'
import {initial,measure} from './docs/explorer/model.mjs'

// Simulate the browser discarding the drawing state and backing stores
// while an external link is open. No DOM or graphics packages required.
test('a restored map clears the full Retina canvas and repaints discarded layers',t=>{
  const frames=[],calls=[]
  const noop=()=>{}
  function surface(){
    const canvas=new EventTarget()
    const ctx={
      canvas,
      createImageData:(width,height)=>({width,height,data:new Uint8ClampedArray(width*height*4)}),
      createRadialGradient:()=>({addColorStop:noop}),
      measureText:s=>({width:s.length*6}),
      setTransform:(...args)=>calls.push(['scale',...args]),
      clearRect:(...args)=>calls.push(['clear',...args]),
      drawImage:layer=>{if(canvas===screen)calls.push(['paint',layer])}
    }
    for(const key of 'putImageData fillRect save restore beginPath closePath rect clip arc ellipse fill stroke moveTo lineTo setLineDash translate rotate fillText strokeText roundRect'.split(' '))ctx[key]=noop
    canvas.getContext=()=>ctx
    return canvas
  }
  const screen=surface()
  screen.parentElement={hidden:false}
  screen.getBoundingClientRect=()=>({width:1024,height:600})
  const globals={
    window:Object.assign(new EventTarget(),{devicePixelRatio:2}),
    document:Object.assign(new EventTarget(),{createElement:surface}),
    matchMedia:()=>({matches:true}),
    ResizeObserver:class {observe(){}},
    requestAnimationFrame:cb=>frames.push(cb)
  }
  Object.assign(globalThis,globals)
  t.after(()=>{for(const key of Object.keys(globals))delete globalThis[key]})
  const {providers}=JSON.parse(readFileSync('docs/providers.json'))
  const view={...initial,host:'getclaw'}
  const scene=world(screen,noop,noop)
  scene.resize()
  scene.update(view,[measure(providers.find(p=>p.id===view.host),view.weights)])
  function next(){
    calls.length=0
    frames.shift()(100)
    assert.deepEqual(calls.slice(0,2),[['scale',2,0,0,2,0,0],['clear',0,0,1024,600]])
    return calls.filter(([op])=>op==='paint').map(([,layer])=>layer)
  }
  const before=next()
  assert.equal(before.length,2)
  document.hidden=true
  screen.dispatchEvent(new Event('contextrestored'))
  calls.length=0
  frames.shift()(110)
  assert.equal(calls.length,0)
  document.hidden=false
  document.dispatchEvent(new Event('visibilitychange'))
  const after=next()
  assert.equal(after.length,2)
  after.forEach((layer,i)=>assert.notEqual(layer,before[i]))
  after[1].dispatchEvent(new Event('contextrestored'))
  assert.notEqual(next()[1],after[1])
  assert.equal(view.host,'getclaw')
})
