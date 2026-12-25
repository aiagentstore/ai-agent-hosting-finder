// Perspective camera and a small software planet renderer. No remote assets.
const pi=Math.PI, turn=2*pi
const clamp=(v,lo,hi)=>Math.max(lo,Math.min(v,hi))
function rng(seed){
  return ()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
}
const random=rng(43)
const grid=Float32Array.from({length:65536},random)
function noise(x,y){
  let i=Math.floor(x),j=Math.floor(y)
  x-=i;y-=j;x*=x*(3-2*x);y*=y*(3-2*y)
  const a=(i+j*256)&65535
  return (grid[a]*(1-x)+grid[(a+1)&65535]*x)*(1-y)+(grid[(a+256)&65535]*(1-x)+grid[(a+257)&65535]*x)*y
}
function cloud(x,y){
  let sum=0
  for(let i=0,a=.5;i<6;i++,a*=.5){
    sum+=noise(x,y)*a
    const t=x*1.72-y*1.1
    y=x*1.1+y*1.72;x=t
  }
  return sum
}
function surface(w,h){
  const c=document.createElement('canvas')
  c.width=w;c.height=h
  return c.getContext('2d')
}
function cosmos(w,h){
  const bg=surface(w,h),small=surface(700,Math.round(h/w*700))
  const pixels=small.createImageData(small.canvas.width,small.canvas.height)
  for(let j=0,k=0;j<pixels.height;j++)for(let i=0;i<pixels.width;i++){
    const x=i/pixels.width,y=j/pixels.height
    const n=cloud(x*4,y*4),v=cloud(x*11+n,y*8+n)
    const band=Math.exp(-10*(y-.88+.72*x+.65*(n-.5))**2)
    const glow=band*(.2+v*v*2.7)*(.3+n)
    const purple=clamp(x*2-.5,0,1)
    pixels.data[k++]=4+glow*(6+28*purple)
    pixels.data[k++]=8+glow*(30-14*purple)
    pixels.data[k++]=19+glow*(45+23*purple)
    pixels.data[k++]=255
  }
  small.putImageData(pixels,0,0)
  bg.drawImage(small.canvas,0,0,w,h)
  const rand=rng(18)
  for(let i=0;i<w*h/170;i++){
    const x=rand()*w,y=rand()*h,r=.24+rand()**7*1.03
    bg.fillStyle=i%4?'#dfedff':'#8fc2ff'
    bg.globalAlpha=.16+rand()*.78
    bg.beginPath();bg.arc(x,y,r,0,turn);bg.fill()
    if(i%117===0){
      const size=rand()*9+3
      bg.fillRect(x-size/2,y-.36,size,.72)
      bg.fillRect(x-.36,y-size/2,.72,size)
      halo(bg,x,y,size,'#83bdff')
    }
  }
  return bg.canvas
}
function halo(ctx,x,y,r,color){
  const g=ctx.createRadialGradient(x,y,0,x,y,r)
  g.addColorStop(0,color+'aa');g.addColorStop(.4,color+'35');g.addColorStop(1,color+'00')
  ctx.fillStyle=g;ctx.fillRect(x-r,y-r,2*r,2*r)
}
const colors=['#4ceace','#c594fe','#5a9cff','#ffa651','#f3819b','#95d973','#9d88ff','#ec956f','#6ab2fa','#ffc780','#76e5ea','#ed7694','#518afe','#db92fb','#ff9377','#a2c6fc','#e4bc75','#8f9cf5','#f599ca','#7edde5']
function planet(index,color){
  const size=index===0?300:144
  const ctx=surface(size,size),img=ctx.createImageData(size,size)
  const rgb=color.slice(1).match(/../g).map(c=>parseInt(c,16))
  const offset=index*9.38
  for(let i=0,k=0;i<size;i++)for(let j=0;j<size;j++,k+=4){
    const x=(j+.5)*2/size-1,y=(i+.5)*2/size-1
    if(x*x+y*y>1)continue
    const z=Math.sqrt(1-x*x-y*y)
    const light=Math.max(0,-.52*x-.66*y+.54*z)
    const a=cloud(x*3+offset+z,y*3+offset+z)
    const lat=y+.26*x+.18*z+.22*a
    const b=cloud(lat*18+offset,a*2)
    const c=cloud(x*10+a*2,y*12+offset)
    const vapor=clamp((index%3===0?b*.8+a*.2:a*.6+c*.4)-.27,0,.65)
    const shine=clamp((vapor-.25)*3,0,.94)
    const rim=(1-z)**3
    for(let n=0;n<3;n++){
      const albedo=rgb[n]*(.48+vapor*1.75)
      img.data[k+n]=(albedo+(245-albedo)*shine)*(.07+1.14*light**.8)+rim*(55+light*155)+[1,2,9][n]
    }
    img.data[k+3]=255
  }
  ctx.putImageData(img,0,0)
  return ctx.canvas
}
function orbit(ctx,x,y,r,color,front){
  ctx.save();ctx.translate(x,y);ctx.rotate(-.29)
  for(let i=0;i<32;i++){
    const a=r*(1.25+i*.021)
    ctx.beginPath();ctx.ellipse(0,0,a,a*.22,0,front?0:pi,front?pi:turn)
    ctx.strokeStyle=i%4===0?'#ecfffc':color
    ctx.globalAlpha=(i>21&&i<25?.12:.35+.3*Math.cos(i*1.3))*(front?1:.76)
    ctx.lineWidth=r*.025;ctx.stroke()
  }
  ctx.restore()
}
export function camera([x,y,z],yaw,pitch){
  const a=yaw*pi/180,b=pitch*pi/180,d=x*Math.sin(a)+z*Math.cos(a)
  return [x*Math.cos(a)-z*Math.sin(a),d*Math.sin(b)-y*Math.cos(b),d*Math.cos(b)+y*Math.sin(b)]
}
const titles={'hostinger-managed-apps':'Hostinger','xcloud-white-label':'xCloud'}
export function world(canvas,onSelect,change){
  const ctx=canvas.getContext('2d')
  const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches
  let w,h,walls,view,points=[],targets=[],hover='',drag=null,spin=false,frame=0,last=0
  const textures=new Map()
  function resize(){
    const css=canvas.getBoundingClientRect()
    w=Math.round(css.width);h=Math.round(css.height)
    if(!w||!h)return
    const ratio=Math.min(2,window.devicePixelRatio||1)
    canvas.width=w*ratio;canvas.height=h*ratio
    ctx.setTransform(ratio,0,0,ratio,0,0)
    walls=cosmos(w,h)
    if(view) update(view,points.map(p=>p.item),true)
  }
  function update(state,data,snap=false){
    view=state
    points=data.map((item,i)=>{
      const id=item.p.id
      if(!textures.has(id)) textures.set(id,planet(i,colors[i%colors.length]))
      return {id,item,i,color:colors[i%colors.length],texture:textures.get(id),name:titles[id]||item.p.name}
    })
    if(!w||!h)return
    layout()
    if(snap||reduced||!targets.length) targets=points.map(p=>({...p}))
    schedule()
  }
  function layout(){
    const compact=w<950,phone=w<640
    const left=compact?5:Math.min(280,w*.203)+w*.019+8,right=compact?w-5:w-(Math.min(302,w*.22)+w*.019+8)
    const cx=(left+right)/2,cy=h*.47
    const width=right-left,height=h-(compact?100:156)
    const scale=Math.min(width,height*1.2)/650*view.zoom/100
    const vector=v=>camera(v,view.yaw,view.pitch)
    for(const p of points){
      const v=p.item.coordinates.map((value,i)=>Math.sqrt(value/100)*2-[1.28,.4,.91][i])
      // Tiny deterministic displacement rotates with neighboring hosts.
      const offset=p.i*2.39996
      const [x,y,z]=vector(v.map((n,k)=>n+.16*Math.cos(offset+k*2)))
      const perspective=1/(1-z*.13)
      const r=clamp((14+Math.sqrt(p.item.coverage??0)*2.65)*perspective*scale,phone?7:10,60)
      p.x=cx+x*width*.49*perspective*view.zoom/100
      p.y=cy+y*height*.34*perspective*view.zoom/100
      p.z=z;p.r=r;p.focus=p.id===view.host
      if(p.focus)p.r=Math.max(r*1.45,Math.min(width,height)*.082)
      p.r=Math.min(p.r,Math.min(width,height)*(p.focus?.128:.055))
      p.label=p.focus||(!phone&&(width*height>265000||p.i%4!==2))||(phone&&p.i%4===1&&height>290)
      p.half=Math.max(p.r*(p.focus?1.77:1)+3,p.label?Math.max(phone?56:52,p.name.length*(p.focus?4:3.25)+6):0)
      p.top=p.r+4;p.bottom=p.r+(p.label?56:5)
    }
    // Screen-space collision pass keeps coincident evidence vectors separately selectable.
    for(let step=0;step<55;step++){
      for(let i=0;i<points.length;i++){
        const a=points[i]
        for(let j=i+1;j<points.length;j++){
          const b=points[j],dx=b.x-a.x,dy=b.y-a.y
          const overlapX=a.half+b.half+(compact?5:9)-Math.abs(dx)
          const overlapY=(dy>0?a.bottom+b.top:b.bottom+a.top)+(compact?5:9)-Math.abs(dy)
          if(overlapX<=0||overlapY<=0)continue
          const f=a.focus?.18:b.focus?.82:.5
          if(overlapX<overlapY*(width>height?.99:1.55)){
            const d=(dx>=0?1:-1)*overlapX
            a.x-=d*f;b.x+=d*(1-f)
          }else{
            const d=(dy>0?1:-1)*overlapY
            a.y-=d*f;b.y+=d*(1-f)
          }
        }
        a.x=clamp(a.x,left+a.half,right-a.half)
        a.y=clamp(a.y,(compact?39:65)+a.top,h-(compact?56:114)-a.bottom)
      }
    }
    // Resolve residual label collisions near the viewport bounds, largest first.
    const placed=[]
    for(const p of points.slice().sort((a,b)=>b.focus-a.focus||b.r-a.r)){
      const free=(x,y)=>placed.every(b=>Math.abs(x-b.x)>=p.half+b.half||
        y+p.bottom<=b.y-b.top||y-p.top>=b.y+b.bottom)
      if(!free(p.x,p.y)){
        for(let i=1;i<=360;i++){
          const r=10*Math.sqrt(i)
          const x=clamp(p.x+Math.cos(i*2.4)*r,left+p.half,right-p.half)
          const y=clamp(p.y+Math.sin(i*2.4)*r,(compact?39:65)+p.top,h-(compact?56:114)-p.bottom)
          if(free(x,y)){p.x=x;p.y=y;break}
          if(i===240){p.label=false;p.half=p.r+2;p.bottom=p.r+3}
        }
      }
      placed.push(p)
    }
  }
  function draw(){
    ctx.drawImage(walls,0,0)
    const compact=w<950
    const radius=Math.min(w*(compact?.55:.32),h*.55)*view.zoom/100
    const project=v=>{
      const [x,y,z]=camera(v,view.yaw,view.pitch)
      const f=radius/(1-z*.13)
      return [w*.5+x*f,h*.49+y*f]
    }
    ctx.lineWidth=1
    for(let n=1;n<9;n++){
      ctx.strokeStyle=n%2?'#a1c9ff36':'#a1c9ff1c'
      ctx.setLineDash(n%2?[]:[3,6])
      ctx.beginPath()
      for(let i=0;i<=150;i++){
        const a=i/150*turn
        ctx.lineTo(...project([n*.155*Math.cos(a),-.14,n*.155*Math.sin(a)]))
      }
      ctx.stroke()
    }
    ctx.setLineDash([2,5])
    for(const axis of [[1,0,0],[0,1,0],[0,0,1]]){
      ctx.beginPath()
      ctx.moveTo(...project(axis.map(c=>-c*1.22)))
      ctx.lineTo(...project(axis.map(c=>c*1.22)))
      ctx.strokeStyle=axis[0]?'#73f3d961':axis[1]?'#97adff80':'#ef9dcd63';ctx.stroke()
    }
    ctx.setLineDash([])
    if(!compact&&h>=800&&w>=1120){
      const x=w-145,y=76
      ctx.textAlign='center';ctx.textBaseline='middle'
      ctx.font='550 11px system-ui'
      ;['Time','Team','Control'].forEach((label,i)=>{
        const [u,v]=camera([0,1,2].map(n=>Number(n===i)),view.yaw,view.pitch)
        const color=['#73f3d9','#97adff','#ef9dcd'][i]
        ctx.strokeStyle=color;ctx.fillStyle=color
        ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(x+u*50,y+v*45);ctx.stroke()
        ctx.beginPath();ctx.arc(x+u*50,y+v*45,3,0,turn);ctx.fill()
        ctx.fillText(label,x+u*78,y+v*57+(v>0?6:-5))
      })
    }
    const ordered=targets.slice().sort((a,b)=>a.z-b.z||a.i-b.i)
    for(const p of ordered){
      const {x,y,r,color,texture,focus,id}=p,over=id===hover
      ctx.globalAlpha=p.item.over&&!over&&!focus?.33:1
      halo(ctx,x,y,r*(focus?2.9:2.1),color)
      if(focus)orbit(ctx,x,y,r,color,false)
      ctx.drawImage(texture,x-r,y-r,2*r,2*r)
      if(focus)orbit(ctx,x,y,r,color,true)
      if(over||focus){
        ctx.beginPath();ctx.arc(x,y,r+5,0,turn);ctx.strokeStyle=color+'9d';ctx.stroke()
      }
    }
    ctx.globalAlpha=1
    ctx.textAlign='center';ctx.textBaseline='middle'
    for(const p of ordered.sort((a,b)=>Number(a.focus||a.id===hover)-Number(b.focus||b.id===hover))){
      const over=p.id===hover
      if(!p.label&&!over)continue
      const {x,y,r,focus,name,color}=p
      ctx.font=(focus?'650 14px':'500 12px')+' system-ui,sans-serif'
      const len=ctx.measureText(name).width+18,tx=clamp(x,len/2,w-len/2),ty=y+r+15
      if(focus||over){
        ctx.fillStyle='#061522ee';ctx.strokeStyle=color+'b0'
        ctx.beginPath();ctx.roundRect(tx-len/2,ty-12,len,25,8);ctx.fill();ctx.stroke()
      }
      ctx.shadowColor='#030611';ctx.shadowBlur=5
      ctx.fillStyle=focus||over?'white':'#e0e7f6';ctx.fillText(name,tx,ty+1)
      const price=p.item.quote
      ctx.font='550 11px system-ui'
      ctx.fillStyle=p.item.over?'#ffb998':focus?'#84ffe3':'#c6def2'
      const c=p.item.p.comparison
      const usage={included:'AI incl.',credits:'AI credits',separate:'AI extra',unknown:'AI ?'}[c?.billing]??'AI ?'
      const limit=Math.max(100,p.half*2-4)
      ctx.fillText((p.item.over?'↑ ':'')+price.label+price.term+' · '+usage,tx,ty+20,limit)
      ctx.fillText((c?.agents??'Agent count unknown').replace('10+ light-duty agents (example)','e.g. 10+ light agents').replace('1 personal agent example','e.g. 1 personal agent').replace('Agent count unknown','Agents unverified'),tx,ty+34,limit)
      ctx.shadowBlur=0
    }
  }
  function schedule(){if(!frame)frame=requestAnimationFrame(tick)}
  function tick(t){
    frame=0
    if(!w||!h||!view||canvas.parentElement.hidden)return
    if(spin&&t-last>33){
      view.yaw=(view.yaw+180.28)%360-180
      layout();last=t
    }
    let moving=false
    targets=points.map((p,i)=>{
      const prev=targets[i]||p,o={...p}
      for(const k of ['x','y','r']){
        const delta=prev[k]-p[k]
        if(!reduced&&Math.abs(delta)>.25){o[k]+=delta*.8;moving=true}
      }
      return o
    })
    draw()
    if(moving||spin)schedule()
  }
  function hit(e){
    const rect=canvas.getBoundingClientRect(),x=e.clientX-rect.left,y=e.clientY-rect.top
    return targets.find(p=>Math.hypot(p.x-x,p.y-y)<Math.max(14,p.r+3)||
      (p.label&&Math.abs(p.x-x)<p.half&&Math.abs(p.y+p.r+22-y)<20))?.id
  }
  function rotate(dx,dy){
    view.yaw=((view.yaw+dx+540)%360)-180
    view.pitch=clamp(view.pitch+dy,-70,70)
    layout();schedule()
  }
  canvas.onpointerdown=e=>{
    if(!e.isPrimary||e.button!==0)return
    canvas.setPointerCapture(e.pointerId)
    drag={x:e.clientX,y:e.clientY,moved:false}
  }
  canvas.onpointermove=e=>{
    if(!e.isPrimary)return
    if(!drag){
      const id=hit(e)
      if(id!==hover){hover=id;canvas.style.cursor=id?'pointer':'grab';schedule()}
      return
    }
    const dx=e.clientX-drag.x,dy=e.clientY-drag.y
    if(!drag.moved&&Math.hypot(dx,dy)<4)return
    drag={x:e.clientX,y:e.clientY,moved:true}
    hover='';rotate(dx*.44,dy*.36)
  }
  canvas.onpointerup=e=>{
    if(!drag||!e.isPrimary)return
    const id=hit(e)
    if(!drag.moved&&id)onSelect(id)
    else change()
    drag=null
  }
  canvas.onpointercancel=()=>{drag=null}
  canvas.onpointerleave=()=>{hover='';schedule()}
  canvas.onkeydown=e=>{
    const d={ArrowLeft:[-8,0],ArrowRight:[8,0],ArrowUp:[0,-6],ArrowDown:[0,6]}[e.key]
    if(d)rotate(...d)
    else if(['+','=','-'].includes(e.key))view.zoom=clamp(view.zoom+(e.key==='-'?-10:10),65,180)
    else return
    e.preventDefault();change()
  }
  new ResizeObserver(resize).observe(canvas)
  return {update,setSpin(value){spin=value;schedule()},resize}
}
