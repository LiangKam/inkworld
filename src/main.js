import * as T from 'three'
import {presets,decode,encode,floodplain,smooth,mix,clamp,sea} from './map.js'
import {Town} from './town.js'
import {brush} from './brush.js'
import {makeLandscape} from './landscape.js'
import {makeInkwash} from './inkwash.js'
import {Sound} from './audio.js'
import {editor,download} from './edition.js'
import {baseInk,fromHash,hashOf,brushes,seasonNames} from './work.js'
import {startFilm} from './film.js'
import {makeSeasons} from './seasons.js'
import {$,t,changeLang,notify,updateUI} from './interface.js'

const canvas=$('world'),loading=$('loading')
const sound=new Sound()
const drawing=brush(sound,notify)
const scene=new T.Scene(),camera=new T.PerspectiveCamera(42,1,.12,1350)
const state={paper:{value:1},time:{value:0},progress:{value:1.23},night:{value:0},season:{value:0}}
const sky=new T.HemisphereLight(0xfff5de,0xa39688,1.62)
const sun=new T.DirectionalLight(0xffe5bc,2.15)
const coarse=matchMedia('(pointer:coarse)').matches
const keys=new Set(),stick={x:0,z:0}
const overview={yaw:0,angle:1.13,zoom:1},target=new T.Vector3()
const direction=new T.Vector3(),sample=new T.Vector3()
const moon=new T.Color(0xa9caff),blue=new T.Color(0x719acf),mist=new T.Color(0x426380)
let renderer,render,town,landscape,key,custom,night=false,top=false,mode='map',flight,fade=0
let pitch=.112,zoom=1,distance=7.8,drag,hold=0,time=0,last=0,ready=false
let mutedByUser=false,seasons,record,restoreMusic=false,previousWork
const departureDelay=2.4
let waiting=0
let info={title:'',artist:''},received=false
const current=()=>({...info,ink:baseInk(key,custom),season:state.season.value,night})
function syncLink(){
  history.replaceState(null,'','#'+hashOf(current(),received))
}
function identify({title,artist}){
  info={title,artist}
  refresh()
}
function season(index){
  state.season.value=index
  refresh()
  syncLink()
}
function refresh(){
  updateUI(town,key,custom,sound.enabled,night,top)
  $('seasonQuick').querySelector('span').textContent=t(seasonNames[state.season.value])
  $('credit').textContent=[info.title,info.artist].filter(Boolean).join(' · ')
  $('credit').hidden=!$('credit').textContent
  $('continueInk').hidden=key!=='custom'&&!received&&!info.title&&!info.artist
  $('hero').querySelector('.eyebrow span').textContent=t(received?'shared':'preface')
  $('hero').querySelector('p').textContent=t(received?'shareHelp':'subtitle')
}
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
  if(record)return
  renderer.setPixelRatio(Math.min(devicePixelRatio,coarse?1.4:1.65,Math.sqrt(2880000/(innerWidth*innerHeight))))
  renderer.setSize(innerWidth,innerHeight,false)
}
function generate(k,paths,showGrowth,work={},shared=false){
  const map=floodplain(paths)
  const next=new Town(map,state)
  if(key==='custom')previousWork=current()
  town?.dispose()
  town=next
  if(k==='custom')custom=paths
  key=k
  received=shared
  info={title:work.title||'',artist:work.artist||''}
  state.season.value=work.season??state.season.value
  night=work.night??night
  scene.add(town.root)
  seasons.setBridges(map.bridges)
  sound.seed(Math.round(map.main.len*999+map.lines.length*409))
  state.progress.value=showGrowth?-.24:1.23
  renderer.shadowMap.needsUpdate=true
  if(showGrowth){
    syncLink()
    sound.note('city')
  }
  Object.assign(overview,{yaw:0,angle:1.13,zoom:1})
  top=false;pitch=.112;zoom=1
  refresh()
}
function openHash(){
  try{loadWork(fromHash(location.hash),location.hash.includes('&art=1'))}
  catch{
    if(!town)generate('water',presets.water,false)
    notify('badFile')
  }
}
function loadWork(item,shared=false){
  const id=item.ink.startsWith('ink=')?'custom':item.ink
  generate(id,brushes(item),false,item,shared)
  flight=null;fade=0;modeTo('map')
  if(!shared)syncLink()
}
function remix(item){
  const lines=brushes(item)
  if(drawing().length&&encode(drawing())!==encode(lines)&&!confirm(t('overwrite')))return
  edition.close()
  drawing.load(lines)
  draftStyle={night:item.night,season:item.season}
  fade=0
  beginSound()
  modeTo('draw')
}
function travel(go){
  beginSound()
  town.speed=0
  modeTo('travel')
  flight={go,elapsed:0,duration:go?3.8:2.7}
  if(go&&state.progress.value>1)sound.note('city')
}
// 只在可操作的游戏帧里倒数，分享、录片或切走页面时保留剩余停靠时间。
function waitAtPier(seconds=0){
  waiting=seconds
  $('trip').style.setProperty('--wait',seconds/departureDelay)
}
function finish(){
  state.progress.value=1.23
  renderer.shadowMap.needsUpdate=true
  fade=flight.go?1:0
  waitAtPier(flight.go&&town.onBoat&&town.driving?departureDelay:0)
  modeTo(flight.go?'play':'map')
  flight=null
}
function transfer(){
  beginSound()
  waitAtPier()
  if(!town.transfer())notify('short')
  else {sound.note(town.onBoat?'paddle':'step');pitch=town.onBoat?.112:.16}
  refresh()
}
function trip(){
  if(!town.onBoat)return
  beginSound()
  waitAtPier()
  town.driving=!town.driving
  if(!town.driving)town.speed=0
  refresh()
}
$('lang').onchange=()=>{changeLang();refresh();$('lang').blur()}
$('sound').onclick=()=>{
  mutedByUser=sound.enabled
  sound.enable(!mutedByUser);refresh()
}
let draftStyle
$('write').onclick=()=>{beginSound();modeTo('draw')}
$('continueInk').onclick=()=>remix(current())
$('cancel').onclick=()=>modeTo('map')
$('build').onclick=()=>{
  const paths=decode(encode(drawing()))
  if(!paths)return notify('limit')
  try{generate('custom',paths,true,draftStyle)}catch(e){console.warn(e);notify('limit');return}
  drawing.load([]);draftStyle=undefined
  travel(true)
}
for(const b of $('examples').children)b.onclick=()=>{
  beginSound()
  if(b.id===key)return
  generate(b.id,b.id==='custom'?custom:presets[b.id],true,b.id==='custom'?previousWork:undefined)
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
$('night').onclick=()=>{night=!night;sound.note('city');refresh();syncLink()}
$('seasonQuick').onclick=()=>season((state.season.value+1)%4)
$('overhead').onclick=()=>{
  top=!top;overview.yaw=0;overview.zoom=1;overview.angle=top?1.5707:1.13;refresh()
}
function photo(work={}){
  // 导出时移除为网页标题预留的偏移。可选题名和署名直接绘在图上，不带游戏按钮。
  if(!fade)camera.clearViewOffset()
  render(scene,camera)
  const still=document.createElement('canvas')
  const w=still.width=canvas.width,h=still.height=canvas.height
  const ctx=still.getContext('2d')
  ctx.drawImage(canvas,0,0)
  if(work.title||work.artist){
    const u=Math.min(w,h)/720
    ctx.scale(u,u)
    const x=34,y=h/u-36
    ctx.fillStyle=fade?'#fff3da':'#132f2c'
    ctx.shadowColor=fade?'#071614':'#fff9e9'
    ctx.shadowBlur=8*u
    ctx.font='32px Georgia, KaiTi, serif'
    ctx.fillText(work.title||'',x,y-(work.artist?32:0),w/u-68)
    ctx.font='18px Georgia, KaiTi, serif'
    ctx.fillText(work.artist||'',x,y,w/u-68)
  }
  return new Promise((resolve,reject)=>still.toBlob(b=>b?resolve(b):reject(Error('PNG'))))
}
$('camera').onclick=async()=>{
  try{download(await photo(),'inkworld-'+Date.now()+'.png')}catch{notify('failed')}
}
// 短片复用当前小镇，结束或取消时还原机位、船位与声音。
async function recordFilm({ratio,seconds,music,onProgress}){
  const restore={fade,mode,zoom,pitch,distance,overview:{...overview},audio:sound.enabled,
    s:town.s,dir:town.dir,yaw:town.yaw,speed:town.speed,heading:town.barge.rotation.y,
    driving:town.driving,lamps:town.lanterns.slice()}
  try{
    sound.enable(music)
    if(music)sound.seed(Math.round(town.map.main.len*999+town.map.lines.length*409))
    record=startFilm({canvas,sound:music?sound:null,ratio,seconds,onProgress})
    Object.assign(record,{seconds,startingYaw:town.yaw,lit:false})
    $('filmStop').onclick=record.stop
    $('discard').onclick=record.cancel
    $('recording').hidden=false
    modeTo('film')
    renderer.setPixelRatio(1)
    renderer.setSize(record.preview.width,record.preview.height,false)
    Object.assign(overview,{yaw:0,angle:1.30,zoom:ratio<1?1.09:1})
    zoom=1;pitch=.12
    if(town.onBoat)town.yaw=town.barge.rotation.y
    town.speed=0;town.driving=false
    return await record.result
  }finally{
    record?.cancel()
    record=null;$('recording').hidden=true
    Object.assign(overview,restore.overview)
    fade=restore.fade;zoom=restore.zoom;pitch=restore.pitch;distance=restore.distance
    Object.assign(town,{s:restore.s,dir:restore.dir,yaw:restore.yaw,speed:restore.speed,driving:restore.driving})
    town.positionBoat(time);town.barge.rotation.y=restore.heading;town.pathInfo()
    town.lanterns=town.lanterns.filter(l=>{
      if(restore.lamps.includes(l))return true
      l.removeFromParent();town.drop(l);return false
    })
    state.progress.value=1.23
    renderer.shadowMap.needsUpdate=true
    resize();sound.enable(restore.audio);modeTo(restore.mode)
  }
}
function directFilm(dt){
  record.start??=performance.now()
  const t=(performance.now()-record.start)/1000
  const growth=smooth(0,2.5,t)
  if(growth===1&&state.progress.value<1.23)renderer.shadowMap.needsUpdate=true
  state.progress.value=mix(-.18,1.23,growth)
  overview.yaw=.12*smooth(1.95,5,t)
  fade=smooth(2.6,6.35,t)
  if(t>6.2){
    if(town.onBoat){
      town.driving=t<record.seconds-2.25
      town.advance(dt,time,{x:0,z:0},sound)
    }else town.yaw=record.startingYaw+.68*Math.sin((t-6.2)*.26)
    if(!record.lit&&t>record.seconds-3.6){
      record.lit=true
      town.release()
      sound.note('lamp')
    }
  }
}
const edition=editor({
  current,identify,season,remix,load:loadWork,photo,film:recordFilm,
  pause(){keys.clear();stopStick();drag=null},
  musicDefault:()=>!mutedByUser,
  pauseMusic(){restoreMusic=sound.enabled;sound.enable(false)},
  resumeMusic(){if(restoreMusic)sound.enable(true);restoreMusic=false}
})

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
  if(record){if(k==='Escape')record.cancel();return}
  if($('edition').open||e.target.matches?.('select,input,textarea'))return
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
  const z=held('W','Up')-held('S','Down')+stick.z
  if(waiting>0)waitAtPier(z?0:Math.max(0,waiting-dt))
  hold-=dt
  town.advance(dt,time,{x:held('D','Right')-held('A','Left')+stick.x,z,waiting:waiting>0,
    fast:keys.has('ShiftLeft')||keys.has('ShiftRight'),drag:!!drag||hold>0},sound)
  if(old!==town.driving)refresh()
}
// 先在纸上平移至船，再下降到水面。用最短角度绕转，避免在正南方向跳一圈。
function view(dt){
  const w=record?canvas.width:innerWidth,h=record?canvas.height:innerHeight,vertical=w/h<5/6
  const size=(vertical?Math.max(337,223*h/w):Math.max(218,353*h/w))*(key==='custom'?1.075:1)*overview.zoom
  const dyaw=town.yaw-overview.yaw
  const pan=smooth(0,.58,fade)
  const yaw=overview.yaw+Math.atan2(Math.sin(dyaw),Math.cos(dyaw))*pan
  target.copy(town.focus).multiplyScalar(pan)
  let length=(town.onBoat?7.8:5.48)*zoom*(vertical?1.08:1)
  // 仰望时沿水面掠过，不让不断缩短的镜头撞进船篷。过桥前先同步降低机位。
  const low=Math.asin(clamp((sea+.47-town.focus.y)/length,-.92,.92))
  const boom=mix(pitch,Math.min(.57/length,pitch),town.bridgeMix)
  const angle=Math.max(low,boom)
  direction.set(Math.sin(town.yaw)*Math.cos(angle),Math.sin(angle),Math.cos(town.yaw)*Math.cos(angle))
  if(fade>0){
    for(let d=.1;d<length+.18;d+=.15){
      sample.copy(direction).multiplyScalar(d).add(town.focus)
      if(town.blocked(sample.x,sample.z,sample.y)){length=Math.max(.045,d-.23);break}
    }
  }
  distance=Math.min(length,mix(distance,length,1-Math.exp(-dt*4)))
  camera.position.copy(town.focus).addScaledVector(direction,distance)
  // 贴着屋角掠过时，平滑回弹后的终点可能落在两次采样之间，须用实际机位复查。
  while(fade>0&&distance>.045&&town.blocked(camera.position.x,camera.position.z,camera.position.y)){
    distance=Math.max(.045,distance-.16)
    camera.position.copy(town.focus).addScaledVector(direction,distance)
  }
  if(fade<1){
    // 先求出漫游时的安全机位，再在屋顶上方完成平移，最后沿净空竖直下降。
    // 若机位在拱下，垂直落点改在桥口，最后一段从洞口水平推进。
    const under=town.approach(camera.position,fade)
    const xz=size*Math.cos(overview.angle)*(1-pan)**1.65
    camera.position.x=target.x+(camera.position.x-town.focus.x)*pan+Math.sin(yaw)*xz
    camera.position.z=target.z+(camera.position.z-town.focus.z)*pan+Math.cos(yaw)*xz
    const left=under?1-smooth(.58,.89,fade):1
    const lift=32*((1+size*Math.sin(overview.angle)/32)**(1-fade)-1)
    camera.position.y=camera.position.y*pan+lift*left
  }
  // 河床高度低于水面。即使在推拉、俯仰或运镜的过渡帧，近裁剪面的四角也要留在水上。
  camera.position.y=Math.max(camera.position.y,sea+.42,town.map.height(camera.position.x,camera.position.z)+.31)
  const radius=camera.position.distanceTo(target)
  town.player.root.visible=radius>1.58
  town.boat.root.visible=!town.onBoat||radius>2.51
  camera.lookAt(target)
  const offset=record?0:1-smooth(0,.68,fade)
  const voyage=smooth(.42,1,fade)
  camera.fov=42+voyage*(vertical?9:11)
  camera.setViewOffset(w,h,vertical?0:w*(-.16*offset+.088*voyage),((vertical?.155:.034)*offset-.055*voyage)*h,w,h)
  camera.updateMatrixWorld()
}
function frame(now){
  const dt=last?clamp((now-last)/1000,0,.08):0
  last=now;time+=dt
  state.time.value=time
  if(mode==='draw'&&ready){sound.update(time,state.night.value,0,false);requestAnimationFrame(frame);return}
  if(record)directFilm(dt)
  else if(state.progress.value<1.23){
    state.progress.value=Math.min(1.23,state.progress.value+dt*.52)
    if(state.progress.value===1.23)renderer.shadowMap.needsUpdate=true
  }else if(flight){
    flight.elapsed+=dt
    const f=smooth(0,1,flight.elapsed/flight.duration)
    fade=flight.go?f:1-f
    if(flight.elapsed>=flight.duration)finish()
  }
  if(mode==='play'&&!$('edition').open&&!document.hidden&&document.hasFocus())move(dt)
  view(dt)
  const paper=state.paper.value=1-smooth(.085,.65,fade)
  const n=state.night.value=mix(state.night.value,(night?.96:.24)*(1-paper),1-Math.exp(-dt*2.1))
  sky.color.set(0xfff5de).lerp(blue,n)
  sky.intensity=1.62-n*.81
  sun.color.set(0xffe5bc).lerp(moon,n)
  sun.intensity=2.15-n*1.59
  scene.fog.color.set(0xe4e1d5).lerp(mist,n)
  scene.fog.density=.0108*(1-paper)
  landscape.root.visible=paper<.995
  landscape.update(time,camera,n)
  seasons.update(time,camera)
  town.animate(dt,time,camera,renderer.shadowMap.needsUpdate)
  town.ground.reflect(renderer,scene,camera)
  render(scene,camera)
  record?.frame()
  sound.update(time,n,Math.abs(town.speed),town.onBoat)
  if(!ready){
    ready=true;loading.style.opacity='0';loading.style.pointerEvents='none'
    setTimeout(()=>loading.hidden=true,430)
  }
  requestAnimationFrame(frame)
}
try{
  renderer=new T.WebGLRenderer({canvas,antialias:false,powerPreference:'high-performance'})
  render=makeInkwash(renderer,state)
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
  seasons=makeSeasons(scene,state)
  openHash()
  window.addEventListener('hashchange',async()=>{
    if(record){record.cancel();await record?.result.catch(()=>{})}
    edition.close();flight=null;fade=0;openHash();modeTo('map')
  })
  frame(performance.now())
}catch(e){
  console.error(e)
  $('waiting').textContent=t(renderer?'failed':'noGPU')
  loading.querySelector('a').hidden=false
}
