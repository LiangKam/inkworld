import * as T from 'three'

// 画布的左上角是西北角；归一化坐标与屏幕分辨率无关。
export const presets = {
  water: [
    [[52,9,1.22],[51,25],[50,49],[50,73],[49,86],[47,90],[40,87,.7],[34,82,.15]],
    [[13,37,.5],[26,36],[37,34,1.18],[39,36],[34,48],[26,59],[15,68],[6,73,.1]],
    [[81,22,1.18],[73,31],[62,39],[53,44,.25]],
    [[52,37,.6],[57,46],[65,56],[77,66],[88,71,1.1],[96,73,.22]]
  ],
  mountain: [
    [[50,9,1.2],[49,32],[49,60],[49,78,.7]],
    [[14,35,1.2],[15,60],[14,80],[27,80],[59,78],[84,79,.9]],
    [[86,29,1.2],[85,52],[84,72],[84,86,.35]]
  ],
  heart: [
    [[50,87,.48],[24,67],[10,48],[9,30],[20,17],[37,17],[50,30],[64,17],[80,17],[92,32],[88,52],[75,67],[50,87,.48]]
  ],
  stream: [
    [[8,25,.32],[22,13],[42,14],[69,34],[82,29],[87,17],[78,15],[61,28],[43,51],[23,61],[13,57],[14,46],[29,43],[47,56],[66,75],[81,79],[93,67,.16]]
  ]
}
export const clamp = (x,a=0,b=1)=>Math.max(a,Math.min(b,x))
export function smooth(a,b,x){const n=clamp((x-a)/(b-a));return n*n*(3-2*n)}
export const mix=(a,b,t)=>a+(b-a)*t
export function seedRandom(s){
  return ()=>{s=Math.imul(1664525,s)+1013904223|0;return (s>>>0)/4294967296}
}
export function encode(paths) {
  return btoa(paths.map(line=>String.fromCharCode(line.length>>8,line.length&255)+line.map(([x,z,p=1])=>
    String.fromCharCode(Math.round(x*2.55),Math.round(z*2.55),Math.round(p*150))).join('')).join(''))
    .replaceAll('+','-').replaceAll('/','_').replaceAll('=','')
}
export function decode(code) {
  if(!code||code.length>16000)return
  try {
    const raw=atob(code.replaceAll('-','+').replaceAll('_','/'))
    const lines=[]
    for(let i=0;i<raw.length;) {
      const count=raw.charCodeAt(i++)*256+raw.charCodeAt(i++)
      if(!count||count>1024||i+count*3>raw.length||lines.length>=48) return
      const line=[]
      for(let j=0;j<count;j++)line.push([raw.charCodeAt(i++)/2.55,raw.charCodeAt(i++)/2.55,clamp(raw.charCodeAt(i++)/150,.1,1.4)])
      lines.push(line)
    }
    if(lines.length)return lines
  }catch{}
}
export const size=180
export const res=640
export const sea=-.62
const step=size/res
export function floodplain(paths) {
  const lines=[]
  let length=0,seed=37
  const points=paths.flat(), xs=points.map(p=>p[0]), zs=points.map(p=>p[1])
  const cx=(Math.min(...xs)+Math.max(...xs))*.5, cz=(Math.min(...zs)+Math.max(...zs))*.5
  const dim=Math.max(Math.max(...xs)-Math.min(...xs),Math.max(...zs)-Math.min(...zs),8)
  const scale=122/dim
  for(const raw of paths){
    let path=raw.map(([x,z,p=1])=>new T.Vector3((x-cx)*scale,(z-cz)*scale,p))
    if(path.length===1||path.every(p=>p.distanceTo(path[0])<.7)){
      // 一个点也有自己的小池塘和短航道。
      const c=path[0]
      path=[[-3,1],[0,0],[3,-1]].map(([x,z])=>new T.Vector3(c.x+x,c.y+z,1.32))
    }
    if(path.length>20) path=path.map((p,i)=>i>0&&i<path.length-1?p.clone().multiplyScalar(.6).addScaledVector(path[i-1],.2).addScaledVector(path[i+1],.2):p)
    const curve=new T.CatmullRomCurve3(path)
    const len=curve.getLength()
    if(len+length>3600)throw Error('too-long')
    const samples=curve.getSpacedPoints(Math.max(4,Math.ceil(len/.88)))
    const line=[]
    for(const p of samples){
      const last=line.at(-1)
      const d=last?Math.hypot(p.x-last.x,p.y-last.z):0
      if(last&&d<.01)continue
      length+=d
      seed=(Math.imul(31,seed)+Math.round(p.x*30+p.y*500))|0
      // 细笔锋也要给船头在端点原地调转留出空间。
      line.push({x:p.x,z:p.y,r:clamp(1.75+p.z*2.55,2.73,5.3),s:(last?.s||0)+d,t:length})
    }
    if(line.length>1) {
      line.len=line.at(-1).s
      line.index=lines.length
      line.closed=Math.hypot(line[0].x-line.at(-1).x,line[0].z-line.at(-1).z)<2.3
      lines.push(line)
    }
  }
  if(!lines.length)throw Error('empty')
  const rand=seedRandom(seed)
  // 沿线段扫出可变宽度的有符号距离场。相交处取并集，水面和碰撞都读取同一份数据。
  const field=new Float32Array(res*res).fill(24), birth=new Float32Array(res*res).fill(1)
  const grid=v=>(v+size/2)/step-.5
  for(const line of lines)for(let k=1;k<line.length;k++){
    const a=line[k-1],b=line[k]
    const vx=b.x-a.x,vz=b.z-a.z,inv=1/(vx*vx+vz*vz)
    const x0=Math.floor(grid(a.x)),z0=Math.floor(grid(a.z)),span=68
    const minX=Math.max(0,x0-span),maxX=Math.min(res-1,x0+span)
    for(let j=Math.max(0,z0-span);j<=Math.min(res-1,z0+span);j++){
      const z=(j+.5)*step-size/2-a.z
      for(let i=minX;i<=maxX;i++){
        const x=(i+.5)*step-size/2-a.x
        const u=clamp((vx*x+vz*z)*inv)
        const d=Math.sqrt((x-u*vx)**2+(z-u*vz)**2)-mix(a.r,b.r,u)
        const m=j*res+i
        if(d<field[m]) {field[m]=d; birth[m]=(a.t+u*(b.t-a.t))/length}
      }
    }
  }
  function sample(f,x,z){
    const gx=clamp(grid(x),0,res-1.001),gz=clamp(grid(z),0,res-1.001)
    const i=Math.floor(gx),j=Math.floor(gz),p=j*res+i
    return mix(mix(f[p],f[p+1],gx-i),mix(f[p+res],f[p+res+1],gx-i),gz-j)
  }
  const dist=(x,z)=>sample(field,x,z)
  const height=(x,z,d=dist(x,z))=>-1.38*(1-smooth(-.67,.34,d))+smooth(9,25,d)*(
      1.85+1.21*Math.sin(x*.128+z*.065)+.7*Math.sin(z*.216)+.38*Math.cos(z*.323+x*.47))
  function at(line,s){
    const L=line.len
    s=line.closed?(s%L+L)%L:clamp(s,0,L)
    let a=0,b=line.length-1
    while(a+1<b){let k=(a+b)>>1;if(line[k].s<=s)a=k;else b=k}
    const u=(s-line[a].s)/(line[b].s-line[a].s)
    // 插值两侧弦的方向，避免跨过采样点时整个船身在一帧内跳转。
    const A=line[Math.max(0,a-2)],B=line[Math.min(line.length-1,a+2)]
    const C=line[Math.max(0,b-2)],D=line[Math.min(line.length-1,b+2)]
    let dx=mix(B.x-A.x,D.x-C.x,u),dz=mix(B.z-A.z,D.z-C.z,u),l=Math.hypot(dx,dz)
    if(l<.01){dx=0;dz=1;l=1}
    return {x:mix(line[a].x,line[b].x,u),z:mix(line[a].z,line[b].z,u),r:mix(line[a].r,line[b].r,u),t:mix(line[a].t,line[b].t,u)/length,dx:dx/l,dz:dz/l,s,line}
  }
  // 行船单独圆角，河岸仍然忠实于笔触。闭合处按弧长循环取样。
  function course(line,s){
    const p=at(line,s),a=at(line,s-1.46),b=at(line,s+1.46)
    const left=at(line,s-2.9),right=at(line,s+2.9)
    const vx=b.x-a.x+(right.x-left.x)*.32,vz=b.z-a.z+(right.z-left.z)*.32
    const len=Math.hypot(vx,vz)
    const k=line.closed?.24:.24*smooth(0,1.65,Math.min(p.s,line.len-p.s))
    return {x:p.x+(a.x+b.x-2*p.x)*k,z:p.z+(a.z+b.z-2*p.z)*k,
      yaw:Math.atan2(-vx,-vz),bend:1-smooth(1.3,4.65,len)}
  }
  const straight=(p,side,offset)=>({x:p.x+p.dz*side*offset,z:p.z-p.dx*side*offset})
  const bridges=[],lots=[],trees=[],taken=[]
  function free(x,z,r) {return taken.every(q=>(x-q.x)**2+(z-q.z)**2>(r+q.r)**2)}
  function reserve(x,z,r){taken.push({x,z,r})}
  const ordered=lines.slice().sort((a,b)=>b.len-a.len)
  for(const line of ordered){
    for(const ratio of [.33,.68,.5,.16,.83]){
      if(line.len<23||bridges.length>=10)break
      const p=at(line,line.len*ratio)
      if(p.r<3||!free(p.x,p.z,14))continue
      let valid=true
      for(const sign of [-1,1]){
        const q=straight(p,sign,8.5),b=at(line,p.s+sign*3)
        if(dist(q.x,q.z)<2.5||Math.abs(p.dz*(b.x-p.x)-p.dx*(b.z-p.z))>.68)valid=false
      }
      if(!valid)continue
      // 桥洞只容纳中间的航道，避免交叉笔画或回头弯从桥墩里穿出。
      if(lines.some(other=>other.some(q=>{
        if(other===line&&Math.abs(q.s-p.s)<6)return false
        const dx=q.x-p.x,dz=q.z-p.z
        return Math.abs(dx*p.dx+dz*p.dz)<4.2&&Math.abs(dx*p.dz-dz*p.dx)<11
      })))continue
      bridges.push({...p,angle:Math.atan2(p.dx,p.dz)})
      for(const v of [-7,-3,0,3,7]){const q=straight(p,1,v);reserve(q.x,q.z,2.45)}
      if(line.len<72||bridges.filter(b=>b.line===line).length>=2)break
    }
  }
  // 每栋房屋面向本地最近的岸。保留环河步道与桥头空地。
  for(const line of ordered){
    for(let s=1;s<line.len&&lots.length<100;s+=1.85){
      const p=at(line,s)
      for(const side of [-1,1]){
        const q=straight(p,side,p.r+6.34+rand()*.83)
        if(!free(q.x,q.z,3.71)||dist(q.x,q.z)<5.8)continue
        const angle=Math.atan2(-p.dz*side,p.dx*side)
        if([-1,1].some(k=>dist(q.x+3.5*k*p.dx,q.z+3.5*k*p.dz)<5))continue
        const tower=(lots.length===1||rand()<.054)&&lots.every(b=>!b.tower||Math.hypot(b.x-q.x,b.z-q.z)>41)
        if(rand()<.15&&!tower)continue
        lots.push({...q,angle,tower,variant:Math.floor(rand()*6),t:p.t})
        reserve(q.x,q.z,tower?4:3.71)
      }
    }
  }
  for(let i=0;i<1800&&trees.length<158;i++){
    let q
    if(i<950){
      const line=ordered[i%ordered.length],p=at(line,rand()*line.len)
      q=straight(p,rand()>.5?1:-1,p.r+(rand()<.3?1.18:4+rand()*9))
    }else q={x:rand()*172-86,z:rand()*172-86}
    const d=dist(q.x,q.z)
    if(d<1||!free(q.x,q.z,d<2?1.8:2.84))continue
    trees.push({...q,variant:d<2?0:rand()<.23?1:rand()<.5?0:2,scale:(.72+rand()*.61)*(d<2?.78:1),angle:rand()*6.28,t:sample(birth,q.x,q.z),d})
    reserve(q.x,q.z,1.75)
  }
  const main=bridges[0]?.line||ordered[0]
  const start=bridges[0]?Math.max(1,bridges[0].s-14):main.len*.22
  function nearest(x,z,filter=lines){
    let best=Infinity,point
    for(const line of filter)for(const p of line){
      const d=(p.x-x)**2+(p.z-z)**2
      if(d<best){best=d;point={line,s:p.s}}
    }
    return at(point.line,point.s)
  }
  // 让首桥两边有一高一低的店面，其他街巷避免相邻出现相同立面。
  const anchor=at(main,start+9)
  const seen=[]
  for(const b of lots){
    if(b.tower)continue
    const pool=Math.hypot(b.x-anchor.x,b.z-anchor.z)<19?[1,2,4,6,8,5]:[0,1,2,3,4,5,6,7,8]
    const at=Math.floor(rand()*pool.length)
    for(let j=0;j<pool.length;j++){
      b.variant=pool[(at+j)%pool.length]
      if(seen.every(q=>q.variant!==b.variant||Math.hypot(q.x-b.x,q.z-b.z)>17))break
    }
    seen.push(b)
  }
  for(const tree of trees){
    if(tree.d>2.5&&rand()>.19)continue
    const d=Math.hypot(tree.x-anchor.x,tree.z-anchor.z)
    if(rand()>(d>17?.46:.74))continue
    const water=nearest(tree.x,tree.z)
    tree.variant=rand()>.39?3:4
    tree.angle=Math.atan2(tree.z-water.z,water.x-tree.x)+(rand()-.5)*.81
  }
  return {lines,main,dist,height,at,course,straight,field,birth,rand,sample,nearest,bridges,lots,trees,start}
}
