import {decode,encode,presets} from './map.js'

export const seasonNames=['spring','summer','autumn','winter']
const prefix='inkworld.work.v1:'
export const baseInk=(key,paths)=>key==='custom'?'ink='+encode(paths):key
const clean=(value,max)=>typeof value==='string'?Array.from(value.replace(/[\u0000-\u001f\u007f\u202a-\u202e\u2066-\u2069]/g,' ').trim()).slice(0,max).join(''):''
// 画卷只携带笔迹和少量展示参数，不加载外部资源、可执行脚本或作者指定的链接。
export function parseWork(input){
  const {ink,season,night,title,artist}=input
  if(typeof ink!=='string'||ink.length>16004)throw Error('badFile')
  if(!Object.hasOwn(presets,ink)&&(!/^ink=[a-zA-Z0-9_-]+$/.test(ink)||!decode(ink.slice(4))))throw Error('badFile')
  return {ink,season:seasonNames[season]&&Number.isInteger(season)?season:0,
    night:night===true,title:clean(title,52),artist:clean(artist,32)}
}
export function brushes(work){
  return Object.hasOwn(presets,work.ink)?presets[work.ink]:decode(work.ink.slice(4))
}
export function fromHash(hash){
  const [ink,...attrs]=hash.replace(/^#/,'').split('&')
  const p=new URLSearchParams(attrs.join('&'))
  return parseWork({ink:ink||'water',season:Number(p.get('s')),night:p.get('n')==='1',title:p.get('title'),artist:p.get('by')})
}
export function hashOf(work,share=false){
  const p=new URLSearchParams()
  if(share)p.set('art','1')
  if(work.season)p.set('s',String(work.season))
  if(work.night)p.set('n','1')
  if(work.title)p.set('title',work.title)
  if(work.artist)p.set('by',work.artist)
  return work.ink+(p.toString()?'&'+p:'')
}
// 在本地试玩站复制的作品链接也能从外网打开。部署到其他站点时使用站点自身的地址。
export function shareURL(work){
  const local=location.port==='5211'&&/^(localhost|127\.|192\.168\.|10\.|172\.(1[6-9]|2\d|3[01])\.|\[::1\])/.test(location.hostname)
  const base=local?'https://liangkam.github.io/inkworld/':location.origin+location.pathname
  return base+'#'+hashOf(work,true)
}
export function sourceFile(work){
  const data=JSON.stringify({format:'inkworld',version:1,work:parseWork(work)},null,2)
  return new Blob([data],{type:'application/json'})
}
export async function readFile(file){
  if(!file||!file.size||file.size>65536)throw Error('badFile')
  const data=JSON.parse(await file.text())
  if(data.format!=='inkworld'||data.version!==1)throw Error('badFile')
  return parseWork(data.work)
}
export function collection(){
  const entries=[]
  for(let i=0;i<localStorage.length;i++){
    const key=localStorage.key(i)
    if(!key?.startsWith(prefix))continue
    try{
      const date=Number(key.slice(prefix.length))
      if(!Number.isFinite(new Date(date).getTime()))continue
      const item=parseWork(JSON.parse(localStorage.getItem(key)))
      entries.push({date,key,item})
    }catch{} // 单幅损坏不应让其他作品也无法打开。
  }
  return entries.sort((a,b)=>b.date-a.date)
}
export function keep(work){
  const data=JSON.stringify(parseWork(work))
  // 只去掉完全相同的重复点击，修改过的作品另存一份，原作仍可访问。
  if(collection().some(row=>JSON.stringify(row.item)===data))return
  let date=Date.now()
  while(localStorage.getItem(prefix+date)!==null)date++
  localStorage.setItem(prefix+date,data)
}
export function forget(key){
  if(key.startsWith(prefix))localStorage.removeItem(key)
}

export function inkMark(canvas,work){
  const ctx=canvas.getContext('2d')
  ctx.setTransform(canvas.width/112,0,0,canvas.height/112,6*canvas.width/112,6*canvas.height/112)
  ctx.clearRect(-6,-6,112,112)
  ctx.lineCap='round'
  ctx.strokeStyle='#1a3330d9'
  for(const line of brushes(work)){
    for(let i=0;i<line.length;i++){
      const [x,y,p=1]=line[i],[u,v]=line[i-1]||line[i]
      ctx.lineWidth=1.45+p*3.3
      ctx.beginPath();ctx.moveTo(u,v);ctx.lineTo(x+.01,y);ctx.stroke()
    }
  }
}
