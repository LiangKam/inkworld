import * as T from 'three'
import {seedRandom, sea, size, res} from './map.js'

const tau = 2 * Math.PI
const {sin, cos, hypot, max, min, floor} = Math
const V = (x,y,z) => new T.Vector3(x,y,z)
const timber = 0x683e2b, iron = 0x352924, reed = 0xb58950, gilt = 0xc38336
const slate = [0x637478,0x646b70,0x737876,0x8a8478,0x6b7475,0x7b8384]
const color = new T.Color()

// 将同种材质的所有小构件直接写到一张网格，不为每一朵花、每一块石头分配 Mesh。
class Batch {
  points = []
  colors = []
  indices = []
  get count() { return this.indices.length / 3 }
  point(p, c, k) {
    color.set(c)
    this.points.push(p.x,p.y,p.z)
    this.colors.push(color.r*k,color.g*k,color.b*k)
  }
  quad(a,b,c,d,tint,gain=1,last=gain) {
    const i = this.points.length/3
    this.point(a,tint,gain)
    this.point(b,tint,gain)
    this.point(c,tint,last)
    this.indices.push(i,i+1,i+2)
    if (d) {
      this.point(d,tint,last)
      this.indices.push(i,i+2,i+3)
    }
  }
  band(lower,upper,tint,gain=1,last=gain,closed=true) {
    const n = lower.length
    for (let i=0; i<(closed?n:n-1); i++) {
      const j=(i+1)%n
      this.quad(lower[i],lower[j],upper[j],upper[i],tint,gain,last)
    }
  }
  box(q,x,y,z,w,h,d,c) {
    const plane = y => [q(x-w/2,y,z-d/2),q(x+w/2,y,z-d/2),q(x+w/2,y,z+d/2),q(x-w/2,y,z+d/2)]
    const b = plane(y-h/2), t = plane(y+h/2)
    this.band(b,t,c,.66,1)
    this.quad(...t,c,1.09)
    this.quad(...b,c,.58)
  }
  lathe(q,x,y,z,profile,n=8,offset=0) {
    let previous
    for (const [h,r,c] of profile) {
      const ring=[]
      for (let i=0; i<n; i++) {
        const a = tau*i/n + offset
        ring.push(q(x+r*cos(a),y+h,z+r*sin(a)))
      }
      if (previous) this.band(previous,ring,c,.82,1)
      previous=ring
    }
  }
  rod(a,b,r,c,n=5) {
    const line=b.clone().sub(a).normalize()
    const v1=V(0,1,0)
    if (Math.abs(line.y)>.96) v1.set(1,0,0)
    v1.cross(line).normalize()
    const v2=v1.clone().cross(line)
    const ring=p=>Array.from({length:n},(_,i)=>p.clone()
      .addScaledVector(v1,r*cos(tau*i/n)).addScaledVector(v2,r*sin(tau*i/n)))
    this.band(ring(a),ring(b),c)
  }
  bake(root,name,glow=false) {
    if (!this.count) return
    const g = new T.BufferGeometry()
    g.setAttribute('position',new T.Float32BufferAttribute(this.points,3))
    g.setAttribute('color',new T.Float32BufferAttribute(this.colors,3))
    g.setIndex(this.indices)
    if (!glow) g.computeVertexNormals()
    const m = glow ? new T.MeshBasicMaterial() : new T.MeshLambertMaterial()
    m.vertexColors = true
    m.side = T.DoubleSide
    if (glow) m.color.setScalar(2.45)
    const mesh = new T.Mesh(g,m)
    mesh.name = name
    mesh.receiveShadow = !glow
    root.add(mesh)
    this.points = this.colors = this.indices = null
    return mesh
  }
}

// 从实际距离场提取闭合岸线，交叉笔画和回环的内部不会横生一道驳岸。
function contours(field) {
  const chains=[], edges=new Map(), pitch=size/res
  const point=(x,y)=>V((x+.5)*pitch-size/2,0,(y+.5)*pitch-size/2)
  const cut=(i,vertical)=>{
    const id=i*2+Number(vertical)
    let e=edges.get(id)
    if (!e) {
      const f=field[i]/(field[i]-field[i+(vertical?res:1)])
      e={id,p:point(i%res+(vertical?0:f),floor(i/res)+(vertical?f:0)),links:[]}
      edges.set(id,e)
    }
    return e
  }
  function link(a,b) { a.links.push(b); b.links.push(a) }
  for (let y=0; y<res-1; y++) for (let i=y*res; i<(y+1)*res-1; i++) {
    const a=field[i]<0, b=field[i+1]<0, c=field[i+1+res]<0, d=field[i+res]<0
    if (a===b && b===c && c===d) continue
    const e=[]
    if (a!==b) e.push(cut(i,false))
    if (b!==c) e.push(cut(i+1,true))
    if (c!==d) e.push(cut(i+res,false))
    if (d!==a) e.push(cut(i,true))
    link(e[0],e[1])
    if (e.length===4) link(e[2],e[3])
  }
  for (const start of edges.values()) {
    const pts=[start.p]
    let cur=start
    while (cur) {
      edges.delete(cur.id)
      cur=cur.links.find(e=>edges.has(e.id))
      if (cur) pts.push(cur.p)
    }
    if (pts.length<9) continue
    const closed=pts[0].distanceTo(pts.at(-1))<.55
    if (closed) pts.push(pts[0])
    let len=0
    const ds=[0]
    for (let k=1;k<pts.length;k++) {
      len+=pts[k-1].distanceTo(pts[k])
      ds.push(len)
    }
    if (len<2) continue
    const at=s=>{
      s=closed?(s%len+len)%len:max(0,min(s,len))
      let a=0,b=pts.length-1
      while (b-a>1) {
        const mid=(a+b)>>1
        if (s<ds[mid]) b=mid
        else a=mid
      }
      return pts[a].clone().lerp(pts[b],(s-ds[a])/max(.00001,ds[b]-ds[a]))
    }
    chains.push({at,len})
  }
  return chains
}

// 局部 x 沿河岸，z 始终朝水面，y 使用与地图一致的海拔。
function bank(map,line,s) {
  const p=line.at(s), a=line.at(s-.38), b=line.at(s+.38)
  const t=b.sub(a).normalize()
  const n=V(-t.z,0,t.x)
  if (map.dist(p.x+.3*n.x,p.z+.3*n.z)>0) n.negate()
  return (x,y,z)=>V(p.x+t.x*x+n.x*z,y,p.z+t.z*x+n.z*z)
}

function blocks(stone,map,line,rnd,step) {
  // 下层积水发黑，上层带磨亮的倒角；两排压缝，上缘高低略有不同。
  for (let layer=0; layer<=1; layer++) {
    const count=max(3,Math.round(line.len/(step*(layer?1:1.22))))
    const span=line.len/count
    const offset=layer?0:span*.46
    let a=bank(map,line,offset)
    for (let i=1;i<=count;i++) {
      const b=bank(map,line,offset+i*span+(i===count?0:(rnd()-.5)*.21*span))
      const hue=slate[floor(rnd()*slate.length)]
      const depth=(layer?.438:.485)+rnd()*.053, top=layer?.036+rnd()*.058:-.286
      const ring=(y,pad)=>[a(.007+pad,y,depth-pad),b(-.007-pad,y,depth-pad),
        b(-.007-pad,y,-.405+pad),a(.007+pad,y,-.405+pad)]
      const lo=ring(layer?-.301:sea-.14,.002)
      const hi=ring(top-.039,.001)
      const cap=ring(top,.036)
      stone.band(lo,hi,hue,layer?.55:.22,layer?.95:.55,false)
      stone.band(hi,cap,hue,layer?.98:.68,layer?1.38:.84,false)
      stone.quad(...cap,hue,layer?1.12:.67)
      a=b
    }
  }
}

function sprig(m,q,x,y,z,r,tint) {
  for (let i=0;i<8;i++) {
    const a=tau*i/8
    const dir=(l,h,w=0)=>q(x+r*(l*cos(a)-w*sin(a)),y+r*h,z+r*(l*sin(a)+w*cos(a)))
    const tip=dir(.77+.14*sin(i*4),.54+.31*sin(i*3))
    m.quad(dir(0,0),dir(.32, .77,.16),tip,dir(.31,.67,-.13),tint,.45,1.37)
  }
}

function ivy(m,q,rnd) {
  for (let i=0;i<4;i++) {
    const x=rnd()*.83-.42, len=3+floor(rnd()*6)
    for (let j=0;j<len;j++) {
      const h=.094-j*.083, u=x+.065*sin(j*2+i)
      const z=.475+.062*rnd(),d=j%2?1:-1
      const a=q(u,h,z), b=q(u+.09*d,h-.173,z+.055)
      m.quad(a,q(u+.123*d,h-.052,z+.02),b,q(u-.019*d,h-.095,z+.069),
        rnd()>.55?0x548143:0x708740,1.48,.53)
      if (rnd()<.13) m.quad(q(u,h,z+.085),q(u+.042,h-.013,z+.089),q(u,h-.06,z+.108),null,0xffdb85)
    }
  }
}

function post(m,q,x,z,y) {
  m.lathe(q,x,y,z,[[sea-y-.14,.104],[-.055,.083,timber],[-.04,.091,reed],[0,.076,timber],[.01,0,reed]],7)
  m.lathe(q,x,y,z,[[-.176,.094],[-.111,.093,0x9d7948]],7)
}

function jar(m,q,x,z,y,r,plant) {
  const c=plant?0x3b6669:0x994931
  const profile=[[0,.6],[.19,.78,c],[1,1,c],[1.38,.63,c],[1.51,.64,reed],[1.51,.51,c],[1.28,0,iron]]
  m.lathe(q,x,y,z,profile.map(([h,w,tint])=>[h*r,w*r,tint]),9)
  if (plant) sprig(m,q,x,y+1.35*r,z,r*1.91,0x537b3d)
}

function basket(m,q,x,z,y) {
  m.lathe(q,x,y,z,[[0,.126],[.048,.15,reed],[.207,.193,0x8a6332],[.233,.203,reed],[.251,.192,timber],[.132,0,0x624226]],10)
  for (let j=0;j<7;j++) {
    const p=i=>q(x+.198*cos(i*Math.PI/7),y+.226+.209*sin(i*Math.PI/7),z)
    m.rod(p(j),p(j+1),.012,reed,4)
  }
  for (let i=0;i<6;i++) {
    const a=tau*i/6
    m.quad(q(x+.04*cos(a),y+.22,z+.04*sin(a)),q(x+.235*cos(a+.23),y+.282,z+.18*sin(a+.23)),
      q(x+.172*cos(a-.32),y+.39,z+.131*sin(a-.32)),null,0x7f9839)
  }
}

function lantern(m,lux,lights,q,x,y,z,r) {
  // 竹丝灯笼的细箍，底部一缕朱红流苏。
  const scale = path=>path.map(([h,w,c])=>[h*r,w*r,c])
  lux.lathe(q,x,y,z,scale([[-1.36,.65],[-1,.95,0xff7924],[.68,1,0xffb733],[1.28,.67,0xff8a1f]]),10)
  for (const sign of [-1,1]) {
    const h=sign*1.31
    m.lathe(q,x,y,z,scale([[h-.12,.78],[h+.12,.79,iron],[h+.12,0,timber]]),10)
  }
  m.lathe(q,x,y,z,scale([[-2.63,.174],[-1.77,.07,0xb52513],[-1.35,.04,gilt]]),5)
  for (let i=0;i<6;i++) {
    const a=tau*i/6
    const point=h=>q(x+r*cos(a),y+h*r,z+r*sin(a))
    m.rod(point(-1),point(.78),.0065,0xb74a13,3)
  }
  lights.push(q(x,y,z))
}

function stoneLamp(m,lux,lights,q) {
  const c=0x565e61
  m.lathe(q,0,.04,0,[[0,.344],[.103,.335,c],[.17,.21,0x999387],[.51,.184,c],[.61,.38,c],[.66,.372,0x9b9c92]],4,Math.PI/4)
  lux.box(q,0,.89,0,.33,.392,.33,0xffae40)
  for (const x of [-.18,.18]) for (const z of [-.18,.18]) m.box(q,x,.89,z,.061,.416,.061,iron)
  m.lathe(q,0,1.056,0,[[0,.51],[.053,.538,c],[.108,.303,0x42474c],[.215,.107,c],[.29,.061,0x978873],[.31,0,c]],4,Math.PI/4)
  lights.push(q(0,.88,0))
}

function landing(m,lux,lights,q,small) {
  const deck=small?-.172:-.098
  const width=small?1.86:2.26, depth=small?.89:1.29
  const n=small?8:10
  for (let i=0;i<n;i++) {
    m.box(q,width*((i+.5)/n-.5),deck-.062,depth*.5+.29,width/n-.014,.121,depth,
      [0x876045,0x9c6b3a,0x785036][(i*5)%3])
  }
  for (const x of [-1,1]) {
    const s=x*(width/2-.12)
    m.box(q,s,deck-.2,.32+depth/2,.125,.17,depth+.09,iron)
    post(m,q,s,depth+.24,deck+.26)
  }
  basket(m,q,-.49,.703,deck)
  if (small) return
  jar(m,q,-.13,.91,deck,.158,false)
  m.rod(q(.88,deck,1),q(.88,1.95,1),.071,timber,8)
  m.rod(q(.88,1.5,1),q(.51,1.86,1),.037,timber)
  m.rod(q(.085,1.85,1),q(1.077,1.85,1),.045,iron)
  m.rod(q(.27,1.85,1),q(.27,1.592,1),.012,gilt)
  lantern(m,lux,lights,q,.27,1.321,1,.195)
}

function skiff(m,lux,lights,q) {
  // 船身顺着岸线停靠，拱篷由篾片和绑带搭起。局部水线为 sea。
  const z=1.68
  const rim=(i,d,scale,h)=>{
    const f=i/7-1
    const w=.445*(1-.923*Math.abs(f)**2.54)*scale
    return q(1.88*f,sea+h+.22*f**4,z+d*w)
  }
  for (let i=0;i<14;i++) {
    for (const side of [-1,1]) {
      const p=(i,w,h)=>rim(i,side,w,h)
      m.quad(p(i,.72,-.171),p(i+1,.72,-.171),p(i+1,1,.246),p(i,1,.246),0x512f22,.27,1)
      m.quad(p(i,1,.246),p(i+1,1,.246),p(i+1,1,.27),p(i,1,.27),reed)
      m.rod(p(i,1,.293),p(i+1,1,.293),.026,iron,4)
    }
    m.quad(rim(i,-1,.97,.17),rim(i+1,-1,.97,.17),rim(i+1,1,.97,.17),rim(i,1,.97,.17),i%2?timber:0x764730)
  }
  const roof=(i,x,h=0)=>q(x,sea+.286+(.79+h)*sin(Math.PI*i/12),z+(.449+h)*cos(Math.PI*i/12))
  for (let i=0;i<12;i++) {
    m.quad(roof(i,-1.18),roof(i+1,-1.18),roof(i+1,.415),roof(i,.415),i%2?0x645140:0x8e6849)
    for (const x of [-1.18,-.668,-.085,.415]) m.rod(roof(i,x,.007),roof(i+1,x,.007),.016,iron,4)
  }
  m.rod(q(1.34,sea+.168,z),q(1.34,sea+1.323,z),.029,timber)
  m.rod(q(.846,sea+1.27,z),q(1.417,sea+1.27,z),.025,timber)
  m.rod(q(.948,sea+1.27,z),q(.948,sea+1.111,z),.009,gilt,4)
  lantern(m,lux,lights,q,.948,sea+.914,z,.141)
  m.rod(q(-1.342,sea+.438,z-.315),q(1.52,sea+.281,z+.238),.021,reed)
  for (const d of [-1,1]) {
    const knot=q(d*1.427,sea+.239,.93)
    m.rod(q(d*.805,-.113,1.13),knot,.014,reed,4)
    m.rod(knot,q(d*1.815,sea+.456,z),.014,reed,4)
  }
}

function lily(m,lux,lights,q,x,z,r,bloom,lamp,angle) {
  const base=sea+.029
  const p=(a,l,h)=>q(x+r*l*cos(a+angle),base+h*r,z+r*l*sin(a+angle))
  const n=11
  const pt=i=>p(i*(tau-.42)/n,.92+.09*cos(i*4),.073*sin(i*2+angle)+.052)
  for (let i=0;i<n;i++) {
    m.quad(p(0,0,0),pt(i),pt(i+1),null,i%3?0x46774b:0x65934d,.46,1.23)
  }
  if (!bloom) return
  // 两重翘起的折瓣与水中烛芯。河灯用自发光内瓣，真荷花用嫩粉和白色。
  const h=lamp?.23:.48
  if (!lamp) m.rod(p(0,0,0),p(0,0,h),.012,0x486538,4)
  for (let i=0;i<13;i++) {
    const outer=i<8
    const a=i*tau/(outer?8:5)
    const l=outer?.51:.32
    const tint=lamp?(outer?0xff5931:0xffad3b):(outer?0xeb6491:0xffc8c7)
    const petals=lamp?lux:m
    const tip=p(a,outer?.79:.43,h+(outer?.27:.55))
    const mid=p(a,l,h+.126)
    for (const d of [-1,1]) {
      petals.quad(p(a,0,h),p(a+d*.456,l,h+.19),tip,mid,tint,1.46,.84)
    }
  }
  lux.lathe(q,x,base+r*h,z,[[0,r*.17],[r*.43,.135*r,0xffda72],[r*(lamp?.864:.52),0,0xfff2b6]],6)
  if (lamp) lights.push(q(x,base+r*(h+.472),z))
}

// 用带色差的纸纹既表现青石的斑驳，也使侧面接近水线时略有青苔。
function mineral(mesh) {
  const n=128, pixels=new Uint8Array(n*n*4), rnd=seedRandom(1066)
  for (let i=0;i<n*n;i++) {
    const x=i%n,y=floor(i/n), a=x*tau/n, b=y*tau/n
    const patch=.51*sin(5*a+.93*sin(9*b))+.38*sin(8*b+.84*cos(7*a))+.11*sin(16*b-25*a)
    const s=min(255,208+27*patch+58*(rnd()-.5))
    pixels.set([s,s+min(255-s,max(0,patch*12)),s,255],i*4)
  }
  const tex=new T.DataTexture(pixels,n,n)
  tex.wrapS=tex.wrapT=T.RepeatWrapping
  tex.magFilter=T.LinearFilter
  tex.minFilter=T.LinearMipmapLinearFilter
  tex.generateMipmaps=tex.needsUpdate=true
  const p=mesh.geometry.attributes.position
  const uv=new Float32Array(2*p.count)
  for (let i=0;i<p.count;i++) {
    uv[2*i]=p.getX(i)*.49+p.getY(i)*.91
    uv[2*i+1]=p.getZ(i)*.49+p.getY(i)*1.23
  }
  mesh.geometry.setAttribute('uv',new T.BufferAttribute(uv,2))
  mesh.material.map=tex
}

export function makeQuay(map) {
  const root=new T.Group(), floating=new T.Group(), lights=[]
  root.name='临水人家'
  floating.name='船与水灯'
  root.add(floating)
  const masonry=new Batch(), m=new Batch(), lamps=new Batch(), drift=new Batch(), petals=new Batch()
  const rnd=seedRandom(18839+floor(map.main.len*71))
  const banks=contours(map.field)
  const length=banks.reduce((n,line)=>n+line.len,0)
  const stations=[], occupied=[],obstacles=[]
  const block=(p,r,y)=>obstacles.push({x:p.x,z:p.z,r,y})
  const view=map.at(map.main,map.start+6.1)
  const budget=()=>masonry.count+m.count+lamps.count+drift.count+petals.count
  const clear=(p,r)=>occupied.every(o=>(p.x-o.x)**2+(p.z-o.z)**2>(o.r+r)**2)
  const bridgeFree=(p,r)=>map.bridges.every(b=>{
    const dx=p.x-b.x, dz=p.z-b.z
    return Math.abs(dx*b.dx+dz*b.dz)>1.65+r || Math.abs(dx*b.dz-dz*b.dx)>8.83+r
  })
  for (const line of banks) {
    // 笔迹很密的地图加长石板并控制数量，避免随着笔画数无界增加。
    if (line.len<4 || masonry.count>28700) continue
    blocks(masonry,map,line,rnd,max(1.04,length/930))
    for (let s=rnd()*2;s<line.len;s+=2.61+rnd()*.81) {
      const q=bank(map,line,s)
      const p=q(0,0,0)
      if (!bridgeFree(p,.95) || map.dist(p.x,p.z)<-.13) continue
      const flat=d=>[-d,d].every(x=>{
        const a=q(x,0,0)
        return Math.abs(map.dist(a.x,a.z))<.265
      })
      if (!flat(.6) || !map.trees.every(t=>(p.x-t.x)**2+(p.z-t.z)**2>.61*t.scale*t.scale)) continue
      const rank=hypot(p.x-view.x,p.z-view.z)
      stations.push({q,p,flat,rank,order:rank<17?rank:18+rnd()*22})
    }
  }
  // 雨巷的第一眼尽量能看到一叶泊舟与一簇莲灯。其余河段错开端景，疏密有别。
  stations.sort((a,b)=>a.order-b.order)
  const room=(p,r)=>{
    const d=map.dist(p.x,p.z)
    if (d>-.48-r*.41 || !bridgeFree(p,r+.26)) return false
    const nearest=map.nearest(p.x,p.z)
    return hypot(nearest.x-p.x,nearest.z-p.z)>1.56+r
  }
  let boats=0, pads=0, shrines=0, wharves=0
  for (const {q,p,flat,rank} of stations) {
    if (budget()>96400) break
    if (!clear(p,1.53)) continue
    const dice=rnd()
    let gap=1.69
    if ((!boats||dice<.083) && flat(2.04) && clear(p,3.39) &&
        [-1.81,-.92,0,.92,1.81].every(x=>room(q(x,0,1.68),.48)) &&
        occupied.every(o=>!o.boat||hypot(o.x-p.x,o.z-p.z)>24)) {
      landing(m,lamps,lights,q,true)
      skiff(drift,petals,lights,q)
      block(q(-.5,0,.71),.37,.52)
      for(const u of [-1,0,1])block(q(u,0,1.68),.61,.65)
      boats++
      occupied.push({x:p.x,z:p.z,r:3.35,boat:true})
      continue
    }
    if ((!pads||dice<.34) && flat(1.32) && room(q(0,0,1.1),.29)) {
      const shine=(!pads||rnd()<.44)
      const leaves=[]
      const amount=shine?7:11
      for (let j=0;j<40 && leaves.length<amount;j++) {
        const x=(rnd()-.5)*3.4,z=.746+rnd()*1.33,r=.161+rnd()*.149
        if (leaves.some(o=>hypot(o.x-x,o.z-z)<(r+o.r)*.96) || !room(q(x,0,z),r)) continue
        const bloom=leaves.length%(shine?2:4)===0
        lily(drift,petals,lights,q,x,z,r,bloom,bloom&&shine,rnd()*tau)
        leaves.push({x,z,r})
      }
      ivy(m,q,rnd)
      if (rnd()<.41) {
        jar(m,q,.023,0,.051,.181,true)
        block(p,.34,.65)
        jar(m,q,-.309,0,.052,.103,false)
      }
      gap=2
      pads++
    } else if ((!shrines||dice<.484) && clear(p,2.1)) {
      stoneLamp(m,lamps,lights,q)
      block(p,.39,1.43)
      ivy(m,q,rnd)
      gap=2.88
      shrines++
    } else if ((!wharves||dice<.613) && flat(1.34) && clear(p,2.44) &&
        [-1,1].every(x=>room(q(x,0,1.48),.25))) {
      landing(m,lamps,lights,q,false)
      block(q(.88,0,1),.25,1.99)
      gap=2.74
      wharves++
    } else if (dice<.746 && flat(.93)) {
      for (const d of [-1,1]) post(m,q,d*.73,.52,.252+(.4+rnd()*.04)*d*.22)
      block(p,.32,.42)
      let end=q(-.73,.021,.535)
      for (let j=1;j<=7;j++) {
        const a=2*j/7-1
        const next=q(.73*a,.021-.19*(1-a*a),.57)
        m.rod(end,next,.014,reed,4)
        end=next
      }
      if (rnd()<.45) basket(m,q,-.06,0,.072)
    } else if (dice<.911) {
      block(p,.4,.61)
      ivy(m,q,rnd)
      if (rnd()<.54) {
        jar(m,q,-.294,0,.049,.237,true)
        if (rnd()<.52) basket(m,q,.102,0,.048)
        else jar(m,q,.115,0,.05,.137,false)
      } else {
        // 沿岸压缆石，避免高频重复栏杆。
        const h=.28+.19*rnd()
        m.lathe(q,0,.025,.006,[[0,.305],[.105,.287,slate[1]],[h,.264,slate[0]],[h+.034,.21,slate[4]],[h+.034,0,slate[2]]],4,Math.PI/4)
      }
    } else if (rank>16) continue
    else ivy(m,q,rnd)
    occupied.push({x:p.x,z:p.z,r:gap})
  }
  const stone=masonry.bake(root,'错缝青石驳岸')
  if (stone) mineral(stone)
  m.bake(root,'沿街器物与木埠')
  lamps.bake(root,'石灯与灯笼',true)
  drift.bake(floating,'泊舟与荷叶')
  petals.bake(floating,'河灯',true)
  return {
    root, lights, obstacles,
    update(time) {
      floating.position.set(.031*sin(time*.92),.019*sin(time*1.84)+.006*cos(time*3.27),.024*cos(time*.62))
    },
    dispose() {
      root.removeFromParent()
      root.traverse(m=>{
        if (!m.isMesh) return
        m.geometry.dispose()
        m.material.map?.dispose()
        m.material.dispose()
      })
    }
  }
}
