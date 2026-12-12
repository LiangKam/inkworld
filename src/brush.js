import {seedRandom,clamp} from './map.js'

// 笔锋由中心湿墨、洇边、分岔的干刷和延迟渗入纸纤维的墨点组成。
export function brush(sound,notify){
  const ink=document.querySelector('#ink'),ctx=ink.getContext('2d')
  const undo=document.querySelector('#undo'),clear=document.querySelector('#clear')
  const build=document.querySelector('#build'),width=document.querySelector('#width')
  let paths=[],current,id,wet=[],startTime=0,frame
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
    build.disabled=undo.disabled=clear.disabled=!paths.length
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
    current=null
    refresh()
  }
  undo.onclick=()=>{paths.pop();redraw()}
  clear.onclick=()=>{paths=[];redraw()}
  refresh()
  return ()=>paths.map(line=>line.map(p=>p.slice()))
}
