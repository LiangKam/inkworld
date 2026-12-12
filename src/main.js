import * as T from 'three'
import {presets,decode,encode,floodplain,smooth,mix,clamp} from './map.js'
import {Town} from './town.js'
import {brush} from './brush.js'
import {makeLandscape} from './landscape.js'
import {Sound} from './audio.js'
import {$,t,changeLang,notify,updateUI} from './interface.js'

const canvas=$('world'),loading=$('loading')
const sound=new Sound()
const drawing=brush(sound,notify)
const scene=new T.Scene(),camera=new T.PerspectiveCamera(42,1,.06,1350)
const state={paper:{value:1},time:{value:0},progress:{value:1.23},night:{value:0}}
const sky=new T.HemisphereLight(0xfff5de,0xa39688,1.62)
const sun=new T.DirectionalLight(0xffe5bc,2.15)
const portrait=matchMedia('(max-aspect-ratio:5/6)')
const coarse=matchMedia('(pointer:coarse)').matches
const keys=new Set(),stick={x:0,z:0}
const overview={yaw:0,angle:1.13,zoom:1},target=new T.Vector3()
const direction=new T.Vector3(),sample=new T.Vector3()
const moon=new T.Color(0xa9caff),blue=new T.Color(0x719acf),mist=new T.Color(0x426380)
let renderer,town,landscape,key,custom,night=false,top=false,mode='map',flight,fade=0
let pitch=.19,zoom=1,distance=6.4,drag,hold=0,time=0,last=0,ready=false
let mutedByUser=false
function refresh(){ updateUI(town,key,custom,sound.enabled,night,top) }
function modeTo(next){
  mode=next
  document.body.dataset.mode=mode
  document.body.classList.remove('hiddenUI')
  keys.clear();drag=null;stopStick()
  refresh()
}
function beginSound(){
  if(!mutedByUser&&!sound.enabled){sound.enable(true);refresh()}
}
function resize(){
  renderer.setPixelRatio(Math.min(devicePixelRatio,coarse?1.4:1.65,Math.sqrt(2880000/(innerWidth*innerHeight))))
  renderer.setSize(innerWidth,innerHeight,false)
}
function hashFor(k){return k==='custom'?'ink='+encode(custom):k}
function generate(k,paths,showGrowth){
  const map=floodplain(paths)
  const next=new Town(map,state)
  town?.dispose()
  town=next
  if(k==='custom')custom=paths
  key=k
  scene.add(town.root)
  sound.seed(Math.round(map.main.len*999+map.lines.length*409))
  state.progress.value=showGrowth?-.24:1.23
  renderer.shadowMap.needsUpdate=true
  if(showGrowth){
    history.replaceState(null,'','#'+hashFor(k))
    sound.note('city')
  }
  Object.assign(overview,{yaw:0,angle:1.13,zoom:1})
  top=false;pitch=.19;zoom=1
  refresh()
}
function openHash(){
  const name=location.hash.slice(1)
  const paths=name.startsWith('ink=')&&decode(name.slice(4))
  if(paths)try{generate('custom',paths,false);return}catch{notify('limit')}
  const k=Object.hasOwn(presets,name)?name:'water'
  generate(k,presets[k],false)
}
function travel(go){
  beginSound()
  modeTo('travel')
  flight={go,elapsed:0,duration:go?3.8:2.7}
  if(go&&state.progress.value>1)sound.note('city')
}
function finish(){
  state.progress.value=1.23
  renderer.shadowMap.needsUpdate=true
  fade=flight.go?1:0
  modeTo(flight.go?'play':'map')
  flight=null
}
function transfer(){
  beginSound()
  if(!town.transfer())notify('short')
  else {sound.note(town.onBoat?'paddle':'step');pitch=.2;refresh()}
}
function trip(){
  if(!town.onBoat)return
  beginSound()
  town.driving=!town.driving
  refresh()
}
$('lang').onclick=()=>{changeLang();refresh()}
$('sound').onclick=()=>{
  mutedByUser=sound.enabled
  sound.enable(!mutedByUser);refresh()
}
$('write').onclick=()=>{beginSound();modeTo('draw')}
$('cancel').onclick=()=>modeTo('map')
$('build').onclick=()=>{
  const paths=decode(encode(drawing()))
  if(!paths)return notify('limit')
  try{generate('custom',paths,true)}catch(e){console.warn(e);notify('limit');return}
  travel(true)
}
for(const b of $('examples').children)b.onclick=()=>{
  beginSound()
  generate(b.id,b.id==='custom'?custom:presets[b.id],true)
}
$('enter').onclick=()=>travel(true)
$('return').onclick=()=>travel(false)
$('skip').onclick=finish
$('step').onclick=transfer
$('trip').onclick=trip
$('switch').onclick=()=>{town.changeLine();sound.note('paddle');refresh()}
$('lamp').onclick=()=>{
  beginSound()
  if(town.lanterns.length>=36)return
  town.release();sound.note('lamp');notify('lit')
}
$('night').onclick=()=>{night=!night;sound.note('city');refresh()}
$('overhead').onclick=()=>{
  top=!top;overview.yaw=0;overview.zoom=1;overview.angle=top?1.5707:1.13;refresh()
}
$('copy').onclick=async()=>{
  const url=location.origin+location.pathname+'#'+hashFor(key)
  try{await navigator.clipboard.writeText(url);notify('copied')}
  catch{window.prompt(t('copy'),url)}
}
$('camera').onclick=()=>{
  renderer.render(scene,camera)
  canvas.toBlob(blob=>{
    if(!blob)return
    const a=document.createElement('a')
    a.href=URL.createObjectURL(blob);a.download='inkworld-'+Date.now()+'.png'
    a.click()
    setTimeout(()=>URL.revokeObjectURL(a.href),4000)
  })
}

canvas.onpointerdown=e=>{
  if(drag||!['map','play'].includes(mode))return
  canvas.setPointerCapture(e.pointerId)
  drag={id:e.pointerId,x:e.clientX,y:e.clientY}
}
canvas.onpointermove=e=>{
  if(drag?.id!==e.pointerId)return
  const x=(e.clientX-drag.x)*.006,y=(e.clientY-drag.y)*.005
  drag.x=e.clientX;drag.y=e.clientY
  if(mode==='play'){
    town.yaw-=x;pitch=clamp(pitch+y,-.28,1.23);hold=1.8
  }else{
    overview.yaw-=x;overview.angle=clamp(overview.angle+y,.63,1.5707)
    if(top){top=false;refresh()}
  }
}
canvas.onlostpointercapture=()=>{drag=null}
canvas.onwheel=e=>{
  e.preventDefault()
  const s=Math.exp(clamp(e.deltaY*.001,-.4,.4))
  if(mode==='map')overview.zoom=clamp(overview.zoom*s,.5,1.45)
  if(mode==='play')zoom=clamp(zoom*s,.65,2.15)
}
const pad=$('joystick')
function moveStick(e){
  if(!pad.hasPointerCapture(e.pointerId))return
  const rect=pad.getBoundingClientRect()
  const dx=e.clientX-rect.left-rect.width/2,dz=e.clientY-rect.top-rect.height/2
  const r=Math.max(34,Math.hypot(dx,dz))
  stick.x=dx/r;stick.z=-dz/r
  pad.firstElementChild.style.transform='translate('+stick.x*31+'px,'+(-stick.z*31)+'px)'
}
function stopStick(){stick.x=stick.z=0;pad.firstElementChild.style.transform=''}
pad.onpointerdown=e=>{pad.setPointerCapture(e.pointerId);moveStick(e)}
pad.onpointermove=moveStick
pad.onlostpointercapture=stopStick
window.addEventListener('blur',()=>{keys.clear();stopStick();drag=null})
window.addEventListener('keyup',e=>keys.delete(e.code))
window.addEventListener('keydown',e=>{
  if(e.altKey||e.ctrlKey||e.metaKey||!ready)return
  const k=e.code
  if(k==='Escape'&&!e.repeat){
    if(document.body.classList.contains('hiddenUI'))document.body.classList.remove('hiddenUI')
    else if(mode==='play')travel(false)
    else if(mode==='travel')finish()
    else if(mode==='draw')modeTo('map')
    return
  }
  if(mode!=='play')return
  if(k==='Space')e.preventDefault()
  if(e.repeat)return
  keys.add(k)
  if(k==='KeyE')transfer()
  if(k==='KeyL')$('lamp').click()
  if(k==='Space')trip()
  if(k==='KeyH')document.body.classList.toggle('hiddenUI')
})
function move(dt){
  const held=(k,a)=>Number(keys.has('Key'+k)||keys.has('Arrow'+a))
  const old=town.driving
  hold-=dt
  town.advance(dt,time,{x:held('D','Right')-held('A','Left')+stick.x,z:held('W','Up')-held('S','Down')+stick.z,
    fast:keys.has('ShiftLeft')||keys.has('ShiftRight'),drag:!!drag||hold>0},sound)
  if(old!==town.driving)refresh()
}
// 先在纸上平移至船，再下降到水面。用最短角度绕转，避免在正南方向跳一圈。
function view(dt){
  const w=innerWidth,h=innerHeight,vertical=portrait.matches
  const size=(vertical?Math.max(322,223*h/w):Math.max(218,353*h/w))*overview.zoom
  const dyaw=town.yaw-overview.yaw
  const yaw=overview.yaw+Math.atan2(Math.sin(dyaw),Math.cos(dyaw))*smooth(.03,.92,fade)
  const angle=mix(overview.angle,town.underBridge?Math.min(.08,pitch):pitch,smooth(.35,1,fade))
  direction.set(Math.sin(yaw)*Math.cos(angle),Math.sin(angle),Math.cos(yaw)*Math.cos(angle))
  target.copy(town.focus).multiplyScalar(smooth(0,.76,fade))
  let length=(town.onBoat?8.15:5.7)*zoom*(vertical?1.08:1)
  if(fade>.5){
    for(let d=.6;d<length;d+=.18){
      sample.copy(direction).multiplyScalar(d).add(target)
      if(town.blocked(sample.x,sample.z,sample.y)){length=Math.max(.42,d-.28);break}
    }
  }
  distance=Math.min(length,mix(distance,length,1-Math.exp(-dt*5)))
  const radius=distance*Math.pow(size/distance,1-fade)
  camera.position.copy(target).addScaledVector(direction,radius)
  town.player.root.visible=radius>1.32
  camera.lookAt(target)
  const offset=1-smooth(0,.68,fade)
  camera.setViewOffset(w,h,vertical?0:-.16*w*offset,(vertical?.155:.034)*h*offset,w,h)
  camera.updateMatrixWorld()
}
function frame(now){
  const dt=last?clamp((now-last)/1000,0,.08):0
  last=now;time+=dt
  state.time.value=time
  if(mode==='draw'&&ready){sound.update(time,state.night.value,0,false);requestAnimationFrame(frame);return}
  if(state.progress.value<1.23){
    state.progress.value=Math.min(1.23,state.progress.value+dt*.52)
    if(state.progress.value===1.23)renderer.shadowMap.needsUpdate=true
  }else if(flight){
    flight.elapsed+=dt
    const f=smooth(0,1,flight.elapsed/flight.duration)
    fade=flight.go?f:1-f
    if(flight.elapsed>=flight.duration)finish()
  }
  if(mode==='play')move(dt)
  view(dt)
  const paper=state.paper.value=1-smooth(.085,.65,fade)
  const n=state.night.value=mix(state.night.value,night?1-paper:0,1-Math.exp(-dt*2.1))
  sky.color.set(0xfff5de).lerp(blue,n)
  sky.intensity=1.62-n*.81
  sun.color.set(0xffe5bc).lerp(moon,n)
  sun.intensity=2.15-n*1.59
  scene.fog.color.set(0xeadabe).lerp(mist,n)
  scene.fog.density=.0078*(1-paper)
  landscape.root.visible=paper<.995
  landscape.update(time,camera,n)
  town.animate(dt,time,camera)
  town.ground.reflect(renderer,scene,camera)
  renderer.render(scene,camera)
  sound.update(time,n,Math.abs(town.speed),town.onBoat)
  if(!ready){
    ready=true;loading.style.opacity='0';loading.style.pointerEvents='none'
    setTimeout(()=>loading.hidden=true,430)
  }
  requestAnimationFrame(frame)
}
try{
  renderer=new T.WebGLRenderer({canvas,antialias:true,powerPreference:'high-performance'})
  renderer.shadowMap.enabled=true
  renderer.shadowMap.type=T.PCFShadowMap
  renderer.shadowMap.autoUpdate=false
  resize()
  window.addEventListener('resize',resize)
  scene.background=new T.Color(0xf4e6cc)
  scene.fog=new T.FogExp2(0xe4ddc8,0)
  sun.position.set(-93,102,-112)
  sun.castShadow=true
  Object.assign(sun.shadow.camera,{left:-92,right:92,top:92,bottom:-92,near:.1,far:400})
  sun.shadow.camera.updateProjectionMatrix()
  const resolution=coarse?1024:2048
  sun.shadow.mapSize.set(resolution,resolution)
  sun.shadow.normalBias=.07;sun.shadow.bias=-.00017
  landscape=makeLandscape()
  scene.add(sky,sun,landscape.root)
  openHash()
  window.addEventListener('hashchange',()=>{flight=null;fade=0;openHash();modeTo('map')})
  frame(performance.now())
}catch(e){
  console.error(e)
  $('waiting').textContent=t(renderer?'failed':'noGPU')
  loading.querySelector('a').hidden=false
}
