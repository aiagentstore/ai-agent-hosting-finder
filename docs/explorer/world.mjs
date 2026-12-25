// Orthographic camera and a small software planet renderer. No remote assets.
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
export const axisColors=['#62edd6','#a8baff','#ff9ed7']
const basis=[[1,0,0],[0,1,0],[0,0,1]]
const zero=[0,0,0]
// Use the same camera and plot bounds for the axes, guides and evidence.
// An orthographic projection keeps parallel guides parallel during rotation.
export function chart(view,items,{left,right,top,bottom}){
  const times=items.map(d=>(d.timing.low+d.timing.high)/2)
  const low=Math.min(...times),high=Math.max(...times)
  const log=t=>Math.log2(1+t/10)
  // Shorter estimates extend farther along X. Equal estimates share the origin.
  const slowest=log(high),spanX=slowest-log(low)
  const normalize=d=>[
    spanX===0?0:(slowest-log((d.timing.low+d.timing.high)/2))/spanX,
    ...d.records.map(list=>list.filter(r=>r.status==='listed').length/list.length)
  ]
  const vectors=basis.map(v=>camera(v,view.yaw,view.pitch))
  const span=i=>vectors.reduce((s,v)=>s+Math.abs(v[i]),0)
  const zoom=view.zoom/100
  const sx=(right-left)*zoom/span(0),sy=(bottom-top)*zoom/span(1)
  const center=[(left+right)/2,(top+bottom)/2]
  function project(v){
    const [x,y,z]=camera(v.map(n=>n-.5),view.yaw,view.pitch)
    return [center[0]+x*sx,center[1]+y*sy,z]
  }
  // Keep the origin in frame while zooming. Clip arrows to the chart boundary.
  const projected=project(zero)
  center[0]+=clamp(projected[0],left,right)-projected[0]
  center[1]+=clamp(projected[1],top,bottom)-projected[1]
  const origin=project(zero)
  function clip([x,y]){
    const [ox,oy]=origin,dx=x-ox,dy=y-oy
    const f=Math.min(1,dx?((dx>0?right:left)-ox)/dx:1,dy?((dy>0?bottom:top)-oy)/dy:1)
    return [ox+dx*f,oy+dy*f]
  }
  // Keep the same corners through every rotation. Choosing just one path
  // across the top face creates a hairpin that flips as the camera turns.
  function guides([x,y,z]){
    const point=project([x,y,z]),floor=project([x,0,z])
    const marks=[project([x,0,0]),project([0,y,0]),project([0,0,z])]
    const footprint=x&&z?[origin,marks[0],floor,marks[2]]:[]
    const level=[],segments=[]
    if(y && (x||z)){
      segments.push([point,floor,axisColors[1]])
      // One zero horizontal coordinate collapses the top face to an edge.
      if(footprint.length)level.push(marks[1],project([x,y,0]),point,project([0,y,z]))
      else level.push(marks[1],point)
    }
    if(footprint.length){
      segments.push([floor,marks[0],axisColors[0]],[floor,marks[2],axisColors[2]])
    }
    return {marks,segments,floor,footprint,level}
  }
  return {normalize,project,guides,origin,ends:basis.map(v=>clip(project(v))),low,high,clip}
}
function line(ctx,[x,y],[u,v],color,width=1){
  ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(u,v)
  ctx.strokeStyle=color;ctx.lineWidth=width;ctx.stroke()
}
function dot(ctx,[x,y],r,color){
  ctx.beginPath();ctx.arc(x,y,r,0,turn);ctx.fillStyle=color;ctx.fill()
}
function face(ctx,corners,fill,stroke){
  if(!corners.length)return
  ctx.beginPath()
  for(const [x,y] of corners)ctx.lineTo(x,y)
  ctx.closePath()
  ctx.fillStyle=fill;ctx.fill()
  if(stroke){ctx.strokeStyle=stroke;ctx.lineWidth=1.2;ctx.stroke()}
}
const badgeFont='650 11px system-ui'
function badge(ctx,x,y,text,color,width){
  ctx.font=badgeFont;ctx.textAlign='center';ctx.textBaseline='middle'
  ctx.beginPath();ctx.roundRect(x-width/2,y-11,width,22,7)
  ctx.fillStyle='#061322f5';ctx.fill()
  ctx.strokeStyle=color+'ad';ctx.lineWidth=1;ctx.stroke()
  ctx.fillStyle=color;ctx.fillText(text,x,y,width-8)
}
const titles={'hostinger-managed-apps':'Hostinger','xcloud-white-label':'xCloud'}
export function world(canvas,onSelect,change){
  const ctx=canvas.getContext('2d')
  const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches
  let w,h,walls,projection,view,points=[],targets=[],hover='',drag=null,spin=false,frame=0,last=0
  const textures=new Map()
  // The browser can discard both the visible canvas and its cached layers
  // while a provider tab is active. Coalesce restoration events into one frame.
  let rebuild=false
  function restore(){
    rebuild=true
    drag=null
    hover=''
    schedule()
  }
  function layer(surface){
    surface.addEventListener('contextrestored',restore)
    return surface
  }
  function resize(){
    const css=canvas.getBoundingClientRect()
    w=Math.round(css.width);h=Math.round(css.height)
    if(!w||!h)return
    const ratio=Math.min(2,window.devicePixelRatio||1)
    canvas.width=w*ratio;canvas.height=h*ratio
    if(rebuild)textures.clear()
    rebuild=false
    walls=layer(cosmos(w,h))
    if(view) update(view,points.map(p=>p.item),true)
  }
  function update(state,data,snap=false){
    view=state
    points=data.map((item,i)=>{
      const id=item.p.id
      if(!textures.has(id)) textures.set(id,layer(planet(i,colors[i%colors.length])))
      return {id,item,i,color:colors[i%colors.length],texture:textures.get(id),name:titles[id]||item.p.name}
    })
    if(!w||!h)return
    layout()
    if(snap||view.exact||reduced||!targets.length) targets=points.map(p=>({...p}))
    schedule()
  }
  function layout(){
    const compact=w<950,phone=w<640
    const left=compact?5:Math.min(280,w*.203)+w*.019+8,right=compact?w-5:w-(Math.min(302,w*.22)+w*.019+8)
    const cx=(left+right)/2,width=right-left
    const top=compact?117:99, bottom=h-(compact?66:104)
    const height=bottom-top
    const scale=Math.min(width,height*1.2)/650*view.zoom/100
    const margin=Math.min(46,width*.12)
    projection=chart(view,points.map(p=>p.item),{left:left+margin,right:right-margin,top:top+20,bottom:bottom-26})
    projection.bounds={left,right,top,bottom}
    const {origin,ends,normalize,project,high,low}=projection
    const focus=points.find(p=>p.id===view.host)
    const scores=focus && normalize(focus.item)
    const guides=scores&&projection.guides(scores)
    projection.guidesForSelection=guides
    const labels=[low===high?'Same setup time':'Faster setup','More team tools','More control']
    // Reserve room for the arrowheads and captions, including edge-on views.
    const reserved=[]
    ctx.font=badgeFont
    ends.forEach(([x,y],i)=>{
      const dx=x-origin[0],dy=y-origin[1],length=Math.hypot(dx,dy)
      const value=scores?.[i]===1&&Math.hypot(guides.marks[i][0]-x,guides.marks[i][1]-y)<1?' · '+focus.item.values[i].replace(' of ','/') : ''
      const text='XYZ'[i]+' · '+labels[i]+value
      const half=Math.ceil(ctx.measureText(text).width/2)+8
      const tag={x:clamp(x,left+half,right-half),y:clamp(y,top+12,bottom-12),half,top:14,bottom:14,text,i}
      if(length<36)tag.y=clamp(origin[1]+31,top+12,bottom-12)
      for(let j=0;j<4&&reserved.some(q=>Math.abs(q.x-tag.x)<q.half+half+4&&Math.abs(q.y-tag.y)<28);j++){
        tag.y+=y<(top+bottom)/2?29:-29
      }
      reserved.push(tag)
    })
    projection.tags=reserved
    const size=view.zoom/100
    for(const p of points){
      p.vector=normalize(p.item)
      p.anchor=project(p.vector)
      const [x,y,z]=p.anchor
      p.x=x;p.y=y;p.z=z;p.focus=p.id===view.host
      const r=clamp((14+Math.sqrt(p.item.coverage??0)*2.65)*scale,phone?7:10,60)
      p.r=Math.min(r,Math.min(width,height)*.052*size)
      if(p.focus)p.r=clamp(Math.min(width,height)*.096*size,16,Math.min(width,height)*.121)
      p.label=p.focus||(!phone&&(width*height>265000||p.i%4!==2))||(phone&&p.i%4===1&&height>290)
      p.half=Math.max(p.r*(p.focus?1.77:1)+3,p.label?Math.max(phone?56:52,p.name.length*(p.focus?4:3.25)+6):0)
      p.top=p.r+4;p.bottom=p.r+(p.label?29+14*p.item.quote.lines.length:5)
    }
    // Place small value labels at intermediate ticks without covering the ends.
    const corners=guides?[...guides.marks,guides.floor]:[]
    guides?.marks.forEach(([x,y],i)=>{
      if(scores[i]===1||x<left||x>right||y<top||y>bottom)return
      const text=focus.item.values[i].replace(' of ','/')
      const half=Math.ceil(ctx.measureText(text).width/2)+7
      const offsets=i===1?[[-half-9,0],[half+9,0]]:[[0,20],[0,-20]]
      for(const [dx,dy] of offsets){
        const tx=x+dx,ty=y+dy
        if(tx-half<left||tx+half>right||ty-12<top||ty+12>bottom)continue
        if([focus.anchor,...corners].some(([u,v])=>Math.abs(u-tx)<half+7&&Math.abs(v-ty)<18))continue
        if(reserved.some(q=>Math.abs(q.x-tx)<q.half+half+4&&Math.abs(q.y-ty)<28))continue
        reserved.push({x:tx,y:ty,half,top:14,bottom:14,text,i})
        break
      }
    })
    if(view.exact)return
    const blocked=[...reserved,{x:origin[0],y:origin[1],half:13,top:13,bottom:13}]
    for(const [x,y] of corners)blocked.push({x,y,half:6,top:6,bottom:6})
    // Prioritize nearby placements. When hosts tie, shorten or hide a
    // secondary label before moving its planet far from the plotted point.
    const placed=blocked
    for(const p of points.slice().sort((a,b)=>b.focus-a.focus||b.r-a.r)){
      const [ax,ay]=projection.clip(p.anchor)
      const gap=compact?3:6
      function place(radius){
        let fallback
        const fits=(x,y)=>placed.every(b=>Math.abs(x-b.x)>=p.half+b.half+gap||
          y+p.bottom+gap<=b.y-b.top||y-p.top-gap>=b.y+b.bottom)
        for(let i=0;i<420;i++){
          const distance=radius*Math.sqrt(i/420)
          const x=clamp(ax+Math.cos(i*2.4)*distance,left+p.half,right-p.half)
          const y=clamp(ay+Math.sin(i*2.4)*distance,top+p.top,bottom-p.bottom)
          if(!fits(x,y))continue
          // Prefer the side or top for the leader. On a tight screen retain
          // the full price label even if the line has to pass behind it.
          if(p.focus && p.label && ay-y>p.r && Math.abs(ax-x)*p.r<(ay-y)*p.half){
            fallback??={x,y}
            continue
          }
          p.x=x;p.y=y;return true
        }
        if(fallback){Object.assign(p,fallback);return true}
        return false
      }
      if(!place((p.focus?.52:.34)*Math.min(width,height))){
        p.short=true
        p.half=Math.max(p.r+3,p.name.length*3.25+5)
        p.bottom=p.r+25
        if(place(.4*Math.min(width,height))){
          p.label=true
          placed.push(p)
          continue
        }
        p.label=false;p.half=p.r+2;p.bottom=p.r+3
        if(!place(.45*Math.min(width,height)))place(Math.hypot(width,height))
      }
      placed.push(p)
    }
  }
  function draw(){
    // A reset drops the pixel scale. A transparent background must never
    // leave the previous frame behind, even before restoration completes.
    ctx.setTransform(canvas.width/w,0,0,canvas.height/h,0,0)
    ctx.clearRect(0,0,w,h)
    ctx.drawImage(walls,0,0)
    const {origin,ends,tags,project}=projection
    const {left,right,top,bottom}=projection.bounds
    ctx.save()
    ctx.beginPath();ctx.rect(left,top-4,right-left,bottom-top+8);ctx.clip()
    for(let i=0;i<=6;i++){
      const n=i/6
      line(ctx,project([n,0,0]),project([n,0,1]),'#c6dcff30')
      line(ctx,project([0,0,n]),project([1,0,n]),'#c6dcff30')
    }
    const active=targets.find(p=>p.focus)
    const guides=projection.guidesForSelection
    if(guides){
      const {footprint,level}=guides
      face(ctx,footprint,'#78cff517')
      if(level.length===4){
        face(ctx,level,'#87afff1e','#a8baff86')
        for(const i of [1,3])line(ctx,footprint[i],level[i],'#a8baff65')
      }else if(level.length===2){
        line(ctx,level[0],level[1],'#a8baff86',1.2)
      }
    }
    ends.forEach((end,i)=>{
      const color=axisColors[i],dx=end[0]-origin[0],dy=end[1]-origin[1]
      const len=Math.hypot(dx,dy)
      if(len<1)return
      const u=dx/len,v=dy/len
      line(ctx,origin,end,color+'30',6)
      line(ctx,origin,end,color+'e6',1.8)
      const ticks=active?.item.records[i-1]?.length||5
      for(let j=1;j<ticks;j++){
        const [x,y]=project(basis[i].map(n=>n*j/ticks))
        if(Math.hypot(x-origin[0],y-origin[1])>=len)break
        line(ctx,[x-v*3,y+u*3],[x+v*3,y-u*3],color,1.3)
      }
      const offset=Math.min(len*.5,Math.min(tags[i].half/Math.abs(u),12/Math.abs(v))+6)
      const x=end[0]-u*offset,y=end[1]-v*offset
      for(const sign of [-1,1])line(ctx,[x,y],[x-u*8+sign*v*4,y-v*8-sign*u*4],color,2.4)
    })
    dot(ctx,origin,5,'#93a9c5')
    dot(ctx,origin,3,'#09162a')
    if(active){
      const {marks,segments,floor}=guides
      for(const [a,b,color] of segments){
        // At an edge-on angle the floor guides lie directly on the axes.
        // Fade those duplicate strokes while keeping the true ticks visible.
        if(color!==axisColors[1])ctx.globalAlpha=clamp(Math.abs(view.pitch)/6,0,1)
        line(ctx,a,b,'#061021b8',3.5)
        ctx.setLineDash([5,4])
        line(ctx,a,b,color,1.6)
        ctx.setLineDash([])
        ctx.globalAlpha=1
      }
      if(active.vector.every(n=>n>0))dot(ctx,floor,3,axisColors[1])
      marks.forEach((mark,i)=>{
        if(active.vector[i]===0)return
        dot(ctx,mark,5,'#09162a')
        dot(ctx,mark,3.5,axisColors[i])
      })
    }
    ctx.restore()
    if(view.exact){
      ctx.save()
      ctx.beginPath();ctx.rect(left,top-4,right-left,bottom-top+8);ctx.clip()
      drawExact()
      ctx.restore()
      return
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
    if(active){
      const anchor=projection.clip(active.anchor)
      const dx=active.x-anchor[0],dy=active.y-anchor[1],length=Math.hypot(dx,dy)
      if(length>active.r){
        const edge=[active.x-dx*active.r/length,active.y-dy*active.r/length]
        line(ctx,anchor,edge,'#08112698',3)
        line(ctx,anchor,edge,'#ffffffcd',1.3)
      }
    }
    ctx.textAlign='center';ctx.textBaseline='middle'
    for(const p of ordered.sort((a,b)=>Number(a.focus||a.id===hover)-Number(b.focus||b.id===hover))){
      const over=p.id===hover
      if(!p.label&&!over)continue
      if(over&&(!p.label||p.short)&&!p.focus){
        const width=p.name.length*7+18
        badge(ctx,clamp(p.x,left+width/2,right-width/2),p.y+(p.y<top+50?p.r+17:-p.r-17),p.name,p.color,width)
        continue
      }
      const {x,y,r,focus,name,color}=p
      ctx.font=(focus?'650 14px':'500 12px')+' system-ui,sans-serif'
      const len=ctx.measureText(name).width+18,tx=clamp(x,len/2,w-len/2),ty=y+r+15
      if(focus||over){
        ctx.fillStyle='#061522ee';ctx.strokeStyle=color+'b0'
        ctx.beginPath();ctx.roundRect(tx-len/2,ty-12,len,25,8);ctx.fill();ctx.stroke()
      }
      // A dark outline separates small text from the guides behind it.
      ctx.save()
      ctx.lineWidth=3;ctx.lineJoin='round';ctx.strokeStyle='#050e20d9'
      ctx.strokeText(name,tx,ty+1)
      ctx.fillStyle=focus||over?'white':'#e0e7f6';ctx.fillText(name,tx,ty+1)
      if(p.short){ctx.restore();continue}
      const price=p.item.quote
      ctx.font='550 11px system-ui'
      ctx.fillStyle=p.item.over?'#ffb998':focus?'#84ffe3':'#c6def2'
      const limit=Math.max(100,p.half*2-4)
      price.lines.forEach((text,i)=>{
        const label=(i===0&&p.item.over?'↑ ':'')+text
        ctx.strokeText(label,tx,ty+20+14*i,limit)
        ctx.fillText(label,tx,ty+20+14*i,limit)
      })
      ctx.restore()
    }
    drawTags()
    if(active){
      const anchor=projection.clip(active.anchor)
      if(Math.hypot(anchor[0]-active.anchor[0],anchor[1]-active.anchor[1])<.01){
        dot(ctx,anchor,5.5,'#081126')
        dot(ctx,anchor,3.5,'#fff')
      }else badge(ctx,anchor[0],anchor[1],'Zoom out','#fff',69)
    }
  }
  function drawTags(){
    for(const t of projection.tags)badge(ctx,t.x,t.y,t.text,axisColors[t.i],2*t.half)
  }
  function groups(){
    const bins=new Map()
    for(const p of targets){
      const key=p.vector.join(',')
      if(!bins.has(key))bins.set(key,[])
      bins.get(key).push(p)
    }
    return [...bins.values()].sort((a,b)=>a.some(p=>p.focus)-b.some(p=>p.focus))
  }
  function drawExact(){
    drawTags()
    let labeled
    for(const group of groups()){
      const p=group.find(p=>p.focus)||group.find(p=>p.id===hover)||group[0]
      if(p.id===hover||(!labeled&&p.focus))labeled=p
      const [x,y]=p.anchor,r=p.focus?12:9
      ctx.globalAlpha=group.every(p=>p.item.over)&&!p.focus?.45:1
      halo(ctx,x,y,r*3,p.color)
      dot(ctx,p.anchor,r+2,p.focus?'white':'#95b3d5')
      dot(ctx,p.anchor,r,'#0c182b')
      if(group.length>1){
        ctx.fillStyle='white';ctx.font='650 12px system-ui'
        ctx.fillText(group.length,x,y)
      }else dot(ctx,p.anchor,r-3,p.color)
      ctx.globalAlpha=1
    }
    if(labeled){
      const {top,bottom,left,right}=projection.bounds
      const [x,y]=labeled.anchor
      const width=labeled.name.length*7+18
      badge(ctx,clamp(x,left+width/2,right-width/2),clamp(y+(y<top+50?34:-34),top+12,bottom-12),labeled.name,'#ffffff',width)
    }
  }
  function schedule(){if(!frame)frame=requestAnimationFrame(tick)}
  function tick(t){
    frame=0
    if(document.hidden||canvas.parentElement.hidden||ctx.isContextLost?.())return
    if(rebuild)resize()
    if(!w||!h||!view)return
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
  function hit(e,preview=false){
    const rect=canvas.getBoundingClientRect(),x=e.clientX-rect.left,y=e.clientY-rect.top
    if(view.exact){
      const dist=g=>Math.hypot(g[0].anchor[0]-x,g[0].anchor[1]-y)
      const group=groups().sort((a,b)=>dist(a)-dist(b))[0]
      if(group&&dist(group)<17){
        const index=group.findIndex(p=>p.id===view.host)
        return group[preview?Math.max(index,0):(index+1)%group.length].id
      }
      return
    }
    return targets.find(p=>Math.hypot(p.x-x,p.y-y)<Math.max(14,p.r+3)||
      (p.label&&Math.abs(p.x-x)<p.half&&y>p.y+p.r&&y<p.y+p.bottom))?.id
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
      const id=hit(e,true)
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
  canvas.addEventListener('contextrestored',restore)
  document.addEventListener('visibilitychange',()=>{if(!document.hidden)restore()})
  window.addEventListener('pageshow',e=>{if(e.persisted)restore()})
  new ResizeObserver(resize).observe(canvas)
  return {update,setSpin(value){spin=value;schedule()},resize}
}
