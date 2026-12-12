import {seedRandom,clamp,encode,decode} from './map.js'

// 笔锋由中心湿墨、洇边、分岔的干刷和延迟渗入纸纤维的墨点组成。
export function brush(sound,notify){
  const ink=document.querySelector('#ink'),ctx=ink.getContext('2d')
  const undo=document.querySelector('#undo'),clear=document.querySelector('#clear')
  const build=document.querySelector('#build'),width=document.querySelector('#width')
  const redo=document.querySelector('#redo'),eraser=document.querySelector('#eraser')
  const past=[],future=[]
  function eraseMode(on){
    eraser.setAttribute('aria-pressed',String(on))
    ink.style.cursor=on?'pointer':'crosshair'
    width.disabled=on
  }
  let paths=[],current,id,wet=[],startTime=0,frame
  // 只恢复尚未生成的草稿。重画、撤销和接续别人作品都在独立的笔迹副本上操作。
  const draftKey='inkworld.draft.v1'
  function persist(){
    try{
      if(paths.length)localStorage.setItem(draftKey,encode(paths))
      else localStorage.removeItem(draftKey)
    }catch{} // 无痕模式下仍可创作和导出。
  }
  function stamp(a,b,n,bleed){
    const r=seedRandom(n*1317+47)
    const x=a[0]*10,z=a[1]*10,X=b[0]*10,Z=b[1]*10
    const size=12+25*b[2]
    ctx.lineCap='round'
    for(let j=0;j<15;j++){
      const dx=(r()-.5)*size*.29,dz=(r()-.5)*size*.29
      ctx.strokeStyle=j===0?'#252922':'rgba(20,31,29,'+(.05+r()*.26)+')'
      ctx.lineWidth=j===0?size*.83:size*(.33+r()*.73)
      ctx.beginPath();ctx.moveTo(x+dx,z+dz);ctx.lineTo(X+dx,Z+dz);ctx.stroke()
    }
    for(let j=0;j<38;j++){
      const t=r(),theta=r()*6.283
      const u=Math.cos(theta),v=Math.sin(theta)
      const A=x+(X-x)*t+u*size*.48,B=z+(Z-z)*t+v*size*.48
      const p={x:A,z:B,u,v,strength:r()*7.5,life:0}
      if(bleed)wet.push(p)
      else diffuse(p,1)
    }
  }
  function diffuse(p,f){
    ctx.fillStyle='rgba(24,39,35,'+(.11*(1-.8*f))+')'
    ctx.beginPath()
    ctx.arc(p.x+p.u*p.strength*f,p.z+p.v*p.strength*f,1.3+f*2,0,2*Math.PI)
    ctx.fill()
  }
  function tick(){
    for(const p of wet){p.life+=.045;diffuse(p,p.life)}
    wet=wet.filter(p=>p.life<1).slice(-2000)
    frame=wet.length?requestAnimationFrame(tick):0
  }
  function refresh(){
    build.disabled=clear.disabled=!paths.length||!!current
    undo.disabled=!past.length||!!current
    redo.disabled=!future.length||!!current
    eraser.disabled=!paths.length||!!current
    if(!paths.length)eraseMode(false)
    document.querySelector('#placeholder').hidden=paths.length>0
  }
  function redraw(){
    wet=[]
    ctx.clearRect(0,0,1000,1000)
    for(const line of paths)line.forEach((p,i)=>stamp(line[i-1]||p,p,i,false))
    refresh()
  }
  const point=e=>{
    const b=ink.getBoundingClientRect()
    return [clamp((e.clientX-b.x)/b.width)*100,clamp((e.clientY-b.top)/b.height)*100]
  }
  // 只保存差量，撤销擦除时把原笔迹放回原来的笔顺，航道布局不会变。
  function remember(at,before,after){
    past.push({at,before,after})
    if(past.length>100)past.shift()
    future.length=0
    persist()
  }
  function erase(x,y){
    let closest=Infinity,index=-1
    for(let j=paths.length-1;j>=0;j--){
      const line=paths[j]
      for(let i=0;i<line.length;i++){
        const [u,v,pressure]=line[i],[a,b]=line[i-1]||line[i]
        const dx=u-a,dy=v-b
        const f=clamp(((x-a)*dx+(y-b)*dy)/(dx*dx+dy*dy||1))
        const distance=Math.hypot(x-a-f*dx,y-b-f*dy)-(.6+pressure*1.25)
        if(distance<closest){closest=distance;index=j}
      }
    }
    if(index<0||closest>Math.min(3,700/ink.clientWidth))return
    remember(index,paths.splice(index,1),[])
    redraw()
  }
  function add(e){
    const q=point(e),last=current.at(-1)
    const d=last?Math.hypot(last[0]-q[0],last[1]-q[1]):0
    if(last&&(d<.97||current.length>=620))return
    let pressure=e.pointerType==='pen'&&e.pressure?clamp(e.pressure*1.55,.21,1.32):clamp(1.11-.046*d,.58,1.08)
    q.push(clamp(pressure*Number(width.value)/100,.16,1.4))
    current.push(q)
    stamp(last||q,q,current.length,true)
    if(!frame)frame=requestAnimationFrame(tick)
  }
  ink.onpointerdown=e=>{
    if(current||e.button!==0)return
    if(eraser.getAttribute('aria-pressed')==='true')return erase(...point(e))
    if(paths.length>=48||paths.flat().length>=2800){notify('limit');return}
    ink.setPointerCapture(e.pointerId)
    id=e.pointerId
    current=[]
    paths.push(current)
    startTime=performance.now()
    add(e);refresh()
    sound.note('ink')
  }
  ink.onpointermove=e=>{
    if(current&&e.pointerId===id)add(e)
  }
  ink.onpointerup=ink.onpointercancel=ink.onlostpointercapture=e=>{
    if(!current||e.pointerId!==id)return
    if(e.type==='pointerup')add(e)
    if(current.length>6&&performance.now()-startTime>90){
      for(let i=0;i<3;i++) current[current.length-i-1][2]*=.32+.22*i
    }
    remember(paths.length-1,[],[current])
    current=null
    refresh()
  }
  function replay(back){
    if(current)return
    const change=(back?past:future).pop()
    if(!change)return
    const {at,before,after}=change
    paths.splice(at,(back?after:before).length,...(back?before:after))
    ;(back?future:past).push(change)
    persist();redraw()
  }
  eraser.onclick=()=>eraseMode(eraser.getAttribute('aria-pressed')!=='true')
  undo.onclick=()=>replay(true)
  redo.onclick=()=>replay(false)
  clear.onclick=()=>{if(!current){remember(0,paths.splice(0),[]);redraw()}}
  const read=()=>paths.map(line=>line.map(p=>p.slice()))
  read.load=lines=>{
    current=null
    eraseMode(false)
    past.length=future.length=0
    paths=lines.map(line=>line.map(([x,z,p=1])=>[x,z,p]))
    paths.forEach((line,at)=>past.push({at,before:[],after:[line]}))
    persist()
    redraw()
  }
  try{const draft=decode(localStorage.getItem(draftKey));if(draft)read.load(draft)}catch{}
  refresh()
  return read
}
