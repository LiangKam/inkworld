import * as THREE from 'three'
import { INK as t, inkAtlas } from './architecture-ink.js'

const tau = Math.PI * 2
const sides = [-1,1]
const timber = 0x774533, brown = 0x553028, clay = 0xe9d6b2
const dark = 0x252a30, slate = 0x495764, stone = 0x9e9c8e, ivory = 0xfff9e6
const ochre = 0xda9647, gold = 0xe8ad55, red = 0x9e3728
const unit = [[0,1],[1,1],[1,0],[0,0]]

// 曲面、梁柱和窗户都直接写入同一组合网格，整栋房子只有普通材质和自亮材质两个批次。
class Surface {
  constructor() {
    this.pos = []
    this.uv = []
    this.rgb = []
    this.index = []
    this.ink = new THREE.Color()
  }

  quad(a,b,c,d,hex,cell=0,uv=unit) {
    const base = this.pos.length/3
    const color = this.ink.set(hex)
    const points = [a,b,c,d]
    for (let i=0;i<(d ? 4 : 3);i++) {
      const x = (cell%4 + .011 + uv[i][0]*.978)/4
      const y = (Math.floor(cell/4) + .011 + uv[i][1]*.978)/4
      this.pos.push(...points[i])
      this.uv.push(x,1-y)
      this.rgb.push(color.r,color.g,color.b)
    }
    this.index.push(base,base+1,base+2)
    if (d) this.index.push(base,base+2,base+3)
  }

  box(x,y,z,w,h,l,hex,cell=0) {
    const a=x-w/2, b=x+w/2, u=y-h/2, v=y+h/2, f=z+l/2, r=z-l/2
    this.quad([a,u,f],[b,u,f],[b,v,f],[a,v,f],hex,cell)
    this.quad([b,u,r],[a,u,r],[a,v,r],[b,v,r],hex,cell)
    this.quad([b,u,f],[b,u,r],[b,v,r],[b,v,f],hex,cell)
    this.quad([a,u,r],[a,u,f],[a,v,f],[a,v,r],hex,cell)
    this.quad([a,v,f],[b,v,f],[b,v,r],[a,v,r],hex,cell)
    this.quad([a,u,r],[b,u,r],[b,u,f],[a,u,f],hex,cell)
  }

  // 沿任意两点铺设四棱梁或圆柱。默认四边形梁的宽高以边长为准。
  beam(a,b,r,hex,n=4,top=r,cap=true,cell=0) {
    const along = new THREE.Vector3().fromArray(b).sub(new THREE.Vector3().fromArray(a)).normalize()
    const ref = Math.abs(along.y)>.96 ? new THREE.Vector3(1,0,0) : new THREE.Vector3(0,1,0)
    const right = new THREE.Vector3().crossVectors(along,ref).normalize()
    const up = new THREE.Vector3().crossVectors(along,right).normalize()
    const points = [], ends = []
    for(let i=0;i<n;i++) {
      const angle=tau*(i+.5)/n
      const v = right.clone().multiplyScalar(Math.cos(angle)).addScaledVector(up,Math.sin(angle))
      if (n===4) v.multiplyScalar(Math.SQRT1_2)
      points.push(v.clone().multiplyScalar(r).add(new THREE.Vector3(...a)).toArray())
      ends.push(v.clone().multiplyScalar(top).add(new THREE.Vector3(...b)).toArray())
    }
    for(let i=0;i<n;i++) {
      const j=(i+1)%n
      this.quad(points[i],points[j],ends[j],ends[i],hex,cell)
      if(cap&&i>0&&i<n-1) {
        this.quad(points[0],points[j],points[i],null,hex)
        this.quad(ends[0],ends[i],ends[j],null,hex)
      }
    }
  }

  mesh(glow) {
    const geometry = new THREE.BufferGeometry()
    geometry.setAttribute('position',new THREE.Float32BufferAttribute(this.pos,3))
    geometry.setAttribute('uv',new THREE.Float32BufferAttribute(this.uv,2))
    geometry.setAttribute('color',new THREE.Float32BufferAttribute(this.rgb,3))
    geometry.setIndex(this.index)
    geometry.computeVertexNormals()
    geometry.computeBoundingSphere()
    const props={map:inkAtlas(),vertexColors:true,side:THREE.DoubleSide}
    const material = glow ? new THREE.MeshBasicMaterial({...props,toneMapped:false}) : new THREE.MeshLambertMaterial(props)
    const mesh = new THREE.Mesh(geometry,material)
    mesh.name = glow ? 'Lanterns and lit windows' : 'Ink architecture'
    mesh.castShadow = mesh.receiveShadow = !glow
    return mesh
  }
}

function building(name) {
  const group=new THREE.Group()
  const body=new Surface(), light=new Surface()
  group.name=name
  group.userData.lights=[]
  function lantern(x,y,z,r=.21,shade=false) {
    const cord= r*1.46, k=r*1.28
    body.beam([x,y+k,z],[x,y+k+cord,z],.021,brown,4,.021,false)
    body.beam([x,y-k,z],[x,y-k-r*.87,z],r*.23,red,4,r*.12,false)
    for (const s of sides) body.box(x,y+s*k,z,r*1.14,r*.23,r*1.14,ochre)
    // 压扁的丝绢灯腹，纹理沿整个圆周展开。
    const point = (i,j) => {
      const a=tau*i/8
      const radius = r*(j===0||j===3 ? .58 : 1)
      return [x+radius*Math.cos(a),y+k*[-1,-.64,.64,1][j],z+radius*Math.sin(a)]
    }
    for(let j=0;j<3;j++) for(let i=0;i<8;i++) {
      const u=i/8, v=(i+1)/8, a=[1,.82,.18,0]
      light.quad(point(i,j),point(i+1,j),point(i+1,j+1),point(i,j+1),shade?0xff8f51:0xfff3dc,t.lamp,
        [[u,a[j]],[v,a[j]],[v,a[j+1]],[u,a[j+1]]])
    }
    group.userData.lights.push([x,y,z])
  }
  return {body, light, lantern, lights:group.userData.lights, finish(){
    group.add(body.mesh(false),light.mesh(true))
    return group
  }}
}

// 一坡屋面，由檐边向脊顶抬升。屋角的翘度叠加在两侧，瓦片纹理跨整个坡面连续取样。
function roof(g,s,y,w,front,back,h,curl) {
  const tip = (u,v) => {
    const d=2*u-1, x=d*w
    const lift=curl*(Math.abs(d)**5)*(1-.46*v)
    return [x,y+h*(.56*v+.44*v*v)+lift,s*(front+(back-front)*v)]
  }
  const N=10, M=h<.8 ? 2 : 5
  for(let i=0;i<N;i++) {
    const l=i/N, r=(i+1)/N
    for (let j=0;j<M;j++) {
      const a=j/M, b=(j+1)/M
      g.quad(tip(l,a),tip(r,a),tip(r,b),tip(l,b),0x748493,t.roof,
        [[l,1-a],[r,1-a],[r,1-b],[l,1-b]])
    }
    const a=tip(l,0), b=tip(r,0)
    g.beam(a,b,.138,dark,4,.138,false)
    // 檐下深褐色木板，遮住檐角翻起的空隙。
    g.quad(a,b,[b[0],y-.11,b[2]-s*.57],[a[0],y-.11,a[2]-s*.57],brown,t.wood)
    if (h>.8) for(let j=0;j<2;j++) {
      const k=tip((i+.24+.5*j)/N,0)
      g.beam([k[0],k[1]-.055,k[2]-s*.035],[k[0],k[1]-.055,k[2]+s*.087],.055,slate,6,.055,false)
    }
  }
  for(const u of [0,1]) {
    for(let j=0;j<M;j++) {
      const a=tip(u,j/M), b=tip(u,(j+1)/M)
      g.beam(a,b,.132,slate,4,.14,false)
    }
    const p=tip(u,0), d=2*u-1
    g.beam(p,[p[0]+d*.12,p[1]+.21,p[2]+s*.1],.14,slate,4,.032)
  }
  return tip
}

// 六款屋型有不同层数、檐高、山墙、阳台和灯笼布置，均以 +Z 为正面。
export function makeHouse(variant=0) {
  const id=((Math.floor(variant)%6)+6)%6
  const {body:g,light,lantern,finish}=building('Waterfront house '+id)
  const floors=[1,2,1,2,2,1][id]
  const start=.36, step=[2.86,2.64,3.14,2.93,2.75,2.76][id]
  const y=start+floors*step
  const rise=[1.42,1.7,1.82,1.53,1.75,1.56][id]
  const curl=[.39,.56,.46,.35,.61,.34][id]
  const paint=[ivory,0xfffbeb,0xfff5db,0xf5f2e6,0xfff5e3,0xece7db][id]
  const wood=[timber,brown,0x865238,0x4f3026,0x73402d,0x785541][id]
  g.box(0,-.37,0,6.06,1.36,4.65,stone,t.block)
  g.box(0,.29,0,6.17,.16,4.74,0xbcb9a9,t.rock)
  g.box(0,.11,2.51,2,.23,.5,stone,t.rock)
  g.box(0,.235,2.395,1.86,.16,.35,0xc1b8a8,t.rock)
  g.box(0,(y+start)/2,0,6,y-start,4.5,paint,id===5?t.mural:t.lime)
  g.box(0,y-.12,0,6.18,.21,4.67,wood,t.wood)
  for(let f=0;f<floors;f++) {
    const base=start+f*step
    if (f) g.box(0,base,0,6.12,.2,4.63,wood,t.wood)
    for (const s of sides) {
      for (const x of [-2.89,-.91,.91,2.89]) {
        g.box(x,base+step/2,s*2.274,.15,step,.16,wood,t.wood)
        if(s===1) {
          g.box(x,base+step-.34,2.34,.32,.17,.36,timber)
          g.box(x,base+step-.21,2.39,.46,.12,.49,brown)
        }
      }
      for (const i of [-1,0,1]) {
        if (!i&&!f&&s===1) continue
        if (s<0 && i===0 && !f) continue
        const x=i*1.89, h=step-1.21, cy=base+.65+h*.5
        const w=i?(id===2?1.25:1.51):1.37
        g.box(x,cy,s*2.289,w+.18,h+.19,.112,brown,t.wood)
        const pane=(s===-1&&i===-1&&id%2) ? g : light
        pane.quad([x-w/2,cy-h/2,s*2.361],[x+w/2,cy-h/2,s*2.361],
          [x+w/2,cy+h/2,s*2.361],[x-w/2,cy+h/2,s*2.361],
          (id+i+f)%3 ? 0xfff3df : 0xe5b786, id%2?t.lattice:t.trellis)
        g.box(x,cy-h*.5-.07,s*2.343,w+.3,.11,.195,wood,t.wood)
      }
      // 两侧山墙上开窄窗，留出大块的白。
      const sideY=base+step*.55, z=s*.49
      g.box(s*3.012,sideY,z,.09,1.35,.98,brown,t.wood)
      light.quad([s*3.074,sideY-.59,z-.4],[s*3.074,sideY-.59,z+.4],
        [s*3.074,sideY+.59,z+.4],[s*3.074,sideY+.59,z-.4],0xe4cbab,t.trellis)
      g.box(s*3.094,sideY-.69,z,.24,.12,1.13,wood)
    }
  }
  // 木板双扇门、横楣、铜扣和透光上窗。
  g.box(0,1.49,2.293,1.76,2.32,.17,brown,t.wood)
  for (const s of sides) {
    const x=s*.38
    g.box(x,1.3,2.375,.736,1.89,.08,wood,t.door)
    g.box(x,.595,2.428,.56,.31,.04,timber,t.wood)
    g.box(s*.135,1.27,2.445,.085,.18,.067,gold)
    g.box(x,1.801,2.431,.57,.67,.025,brown)
    light.quad([x-.25,1.515,2.45],[x+.25,1.515,2.45],[x+.25,2.09,2.45],[x-.25,2.09,2.45],0xffcca6,t.lattice)
  }
  g.box(0,2.465,2.379,1.79,.275,.18,wood,t.wood)
  g.box(0,2.465,2.47,1.2,.22,.033,dark)
  for (const x of [-.24,0,.24]) {
    g.quad([x-.071,2.465,2.49],[x,2.386,2.49],[x+.071,2.465,2.49],[x,2.544,2.49],gold)
  }

  // 沿街上层或小茶铺的挑廊。
  if (floors===2||id===2) {
    roof(g,1,start+step-.12,3.24,3.02,2.18,.49,.28)
    if (id===1||id===4) {
      const h=start+step+.33
      g.box(0,h,2.62,5.88,.114,.81,brown)
      g.box(0,h+.61,2.945,5.93,.09,.09,timber)
      for (let i=-10;i<=10;i++) {
        const d=i%5===0?.123:.055
        g.box(i*.286,h+.315,2.94,d,.64,d,wood)
      }
    }
  }
  for (const s of sides) {
    for (const x of [-2.65,2.65]) {
      if (s===-1 && x>0) continue
      const z=s*(floors===2?2.78:2.65)
      const lamY=start+step-.69
      g.box(x,lamY+.52,z-s*.26,.096,.116,.64,wood)
      if (x>0 || id%3!==2) lantern(x,lamY,z,.19,id===3||id===5)
    }
    if (floors>1&&id===4) lantern(s*2.69,y-.56,2.57,.168,true)
  }
  for(const side of sides) {
    const top=roof(g,side,y,3.34,2.86,0,rise,curl)
    // 黛瓦封山，上收的檐角有一层瓦脊压边。
    const x=side*3.003
    const eaveHeight=z=>{
      const v=1-Math.abs(z)/2.86
      return y+rise*(.56*v+.44*v*v)+curl*.66*(1-.46*v)
    }
    for (const s of sides) {
      for(let i=0;i<4;i++) {
        const z=i*2.25*s/4, b=(i+1)*2.25*s/4
        const aTop=eaveHeight(z),bTop=eaveHeight(b)
        g.quad([x,y-.081,z],[x,y-.081,b],[x,bTop+.012,b],[x,aTop+.012,z],
          paint,t.lime,[[.5+z/4.5,.66],[.5+b/4.5,.66],[.5+b/4.5,0],[.5+z/4.5,0]])
        g.beam([x,aTop-.04,z],[x,bTop-.04,b],.112,slate,4,.112,false)
      }
      if (id===2||id===3) {
        g.box(x,y+.21,s*1.89,.133,.58,.86,paint)
        g.box(x,y+.53,s*1.89,.246,.093,1.02,slate)
      }
    }
    if (side===1) {
      for (let i=0;i<10;i++) {
        const a=top(i/10,1), b=top((i+1)/10,1)
        g.beam(a,b,.23,dark,4,.23,false)
        g.beam([a[0],a[1]+.121,0],[b[0],b[1]+.121,0],.09,slate,4,.09,false)
      }
      for(const u of [0,1]) {
        const p=top(u,1)
        g.beam(p,[p[0]+(u?1:-1)*.165,p[1]+.345,0],.23,dark,4,.077)
      }
    }
  }
  return finish()
}

export function makeTower() {
  const {body:g,light,lights,finish}=building('Five-storey pagoda')
  // 八角楼阁的转角从梁柱指向脊兽。每重檐口按正弦上翘，顶层攒尖收至塔刹。
  const p=(i,r,y)=>[Math.sin(tau*(i+.5)/8)*r,y,Math.cos(tau*(i+.5)/8)*r]
  const ring=(r,y,h,hex)=>g.beam([0,y,0],[0,y+h,0],r,hex,8,r,true,t.rock)
  ring(2.88,-.6,1.05,stone)
  ring(2.74,.45,.2,ivory)
  for (let f=0;f<5;f++) {
    const y=.65+f*2.34, eave=y+1.61, r=3.12-f*.247, body=r*.64
    ring(body+.27,y,.12,red)
    ring(body+.16,y+.12,.18,clay)
    ring(body+.17,y+1.38,.21,brown)
    ring(body+.36,y+1.53,.13,red)
    const roofPoint=(i,j)=>{
      const u=Math.abs(1-(i%1)*2)
      const h=f===4 ? 1.64 : .87
      const cap=f===4 ? .15 : body*.86
      const radius=r+(cap-r)*j
      const a=p(Math.floor(i),radius,0), b=p(Math.floor(i)+1,radius,0)
      return [a[0]+(b[0]-a[0])*(i%1),eave+(.43*j+.57*j*j)*h+.37*u*u*u*(1-j),a[2]+(b[2]-a[2])*(i%1)]
    }
    for (let i=0;i<8;i++) {
      const j=i+1
      const A=p(i,body,y+.29), B=p(j,body,y+.29)
      const C=p(j,body,y+1.42), D=p(i,body,y+1.42)
      light.quad(A,B,C,D,f%2?0xffd09f:0xfff3df,t.trellis)
      g.beam(A,D,.165,red,4,.138,false,t.wood)
      g.beam(p(i,body+.2,y+.1),p(i,body+.2,y+.72),.09,timber)
      g.beam(p(i,body+.2,y+.68),p(j,body+.2,y+.68),.082,timber,4,.082,false)
      g.beam(p(i,body,y+1.19),p(i,r-.03,eave+.21),.095,brown,4,.153,false)
      for(let k=0;k<4;k++) {
        const a=i+k/4, b=a+.25
        for(let l=0;l<3;l++) {
          const lo=l/3,hi=(l+1)/3
          g.quad(roofPoint(a,lo),roofPoint(b,lo),roofPoint(b,hi),roofPoint(a,hi),0x748492,t.tile,
            [[k/4,1-lo],[(k+1)/4,1-lo],[(k+1)/4,1-hi],[k/4,1-hi]])
        }
        const edge=roofPoint(a,0),edgeB=roofPoint(b,0)
        g.beam(edge,edgeB,.116,dark,4,.116,false)
        light.quad(edge,edgeB,[edgeB[0],edgeB[1]-.041,edgeB[2]],[edge[0],edge[1]-.041,edge[2]],ochre)
      }
      const peak=roofPoint(i,0),tip=p(i,r+.115,peak[1]+.22)
      g.beam(peak,tip,.155,ochre,4,.023)
      for(let k=0;k<3;k++) g.beam(roofPoint(i,k/3),roofPoint(i,(k+1)/3),.108,slate,4,.084,false)
      if (f===0 || f===2 || f===4) {
        const lamp=p(i,r-.24,eave+.03)
        g.beam(peak,lamp,.018,brown,4,.018,false)
        light.beam(lamp,[lamp[0],lamp[1]-.18,lamp[2]],.066,0xffc350,4,.11)
        if(i%2===0) lights.push([lamp[0],lamp[1]-.085,lamp[2]])
      }
    }
  }
  g.beam([0,13.1,0],[0,15.35,0],.163,ochre,8,.018)
  for (let k=0;k<6;k++) {
    const h=13.25+k*.225
    light.beam([0,h,0],[0,h+.088,0],.35-k*.044,gold,8,.31-k*.044)
  }
  return finish()
}

export const bridgeHeight=x=>Math.max(0,3.4*(1-(x/8.5)**2))

export function makeBridge() {
  const {body:g,light,lantern,finish}=building('Moon bridge')
  const span=4.3
  const wall=1.43
  const crown=-.65
  const rock=[0xb5b3a4,0xb4ae9e,0xbfbbae,0xb8b5a3,0xaaa99c]
  const outer=(x,y,r=0)=>[x+r*x/span,y+r*(y-crown)/3.31]
  // 环形券石与桥腹按同一椭圆采样，保证镜头穿洞时看到完整内壁。
  function vault(i) {
    const a=Math.PI*i/28
    return [-span*Math.cos(a),crown+3.31*Math.sin(a)]
  }
  const pieces=[]
  for(let i=0;i<28;i++) pieces.push([vault(i),vault(i+1),i])
  for(let k=0;k<8;k++) {
    for(const s of sides) pieces.push([[s*(span+.525*k),crown],[s*(span+.525*(k+1)),crown],k+28])
  }
  for (const [[x,y],[x1,y1],i] of pieces) {
    const h=bridgeHeight(x)-.12,k=bridgeHeight(x1)-.12
    const bottom=i<28?y:-1.36, end=i<28?y1:-1.36
    g.quad([x,bottom,-wall],[x1,end,-wall],[x1,end,wall],[x,bottom,wall],i<28?0x9c856d:stone,t.rock)
    g.quad([x,h,wall],[x1,k,wall],[x1,k,-wall],[x,h,-wall],stone,t.rock)
    for(const s of sides) {
      const z=s*wall
      const brick=(x,y)=>[(x+8.51)/17.02,1-(y+1.37)/4.81]
      const u0=brick(x,bottom),u1=brick(x1,end),u2=brick(x1,k),u3=brick(x,h)
      g.quad([x,bottom,z],[x1,end,z],[x1,k,z],[x,h,z],0xb0ac9b,t.masonry,[u0,u1,u2,u3])
      if (i>=28) continue
      const pt=[x,y,z+s*.045],pt2=[x1,y1,z+s*.045]
      const len=i===13||i===14?.51:.39
      const A=[...outer(x,y,len),pt[2]],B=[...outer(x1,y1,len),pt[2]]
      g.quad(pt,pt2,B,A,rock[i%5],t.rock)
      g.beam(A,B,.085,stone,4,.085,false)
      g.beam(pt,A,.018,0x666457,4,.018,false)
      light.beam([x,y-.018,z-s*.06],[x1,y1-.018,z-s*.06],.034,0xffbc61,4,.034,false)
    }
  }
  for(const s of sides) {
    g.box(s*4.69,-.885,0,.84,.92,3.04,stone,t.block)
    g.box(s*4.69,-.385,0,.94,.16,3.1,0xb7b3a6,t.rock)
    g.box(s*8.45,-.66,0,.1,1.33,wall*2,stone,t.rock)
  }
  // 踏步高度取每级中点，脚面距平滑碰撞曲线不超过 9cm。
  for(let i=0;i<80;i++) {
    const w=17/80, x=-8.5+(i+.5)*w, h=bridgeHeight(x)
    g.box(x,h-.114,0,w,.235,2.85,rock[(i*3)%5],t.rock)
  }
  for (const s of sides) {
    const z=s*1.365
    for(let k=0;k<=12;k++) {
      const x=(k-6)*1.39, h=bridgeHeight(x)+.06
      g.box(x,h+.36,z,.233,1.23,.242,0xbdb9a9,t.rock)
      g.box(x,h+.924,z,.273,.14,.278,0xd0c8b0,t.rock)
      g.beam([x,h+.98,z],[x,h+1.145,z],.157,stone,8,.091)
      if (k===0||k===12||k===3||k===9) {
        g.box(x,h+1.228,z,.12,.31,.12,brown)
        g.box(x,h+1.38,z+s*.134,.122,.094,.437,brown)
        lantern(x,h+1.027,z+s*.304,.13)
      }
      if(k<12) {
        const a=x+1.39, b=bridgeHeight(a)+.06
        g.beam([x,h+.73,z],[a,b+.73,z],.128,0xbdbbad,4,.128,false,t.rock)
        g.beam([x,h+.22,z],[a,b+.22,z],.142,0xaaa594,4,.142,false,t.rock)
        g.beam([x,h+.035,z],[a,b+.035,z],.212,stone,4,.212,false,t.rock)
        for(let j=1;j<=3;j++) {
          const t=j/4, y=h+(b-h)*t
          g.box(x+1.39*t,y+.47,z,.081,.48,.093,stone)
        }
      }
    }
  }
  // 桥两侧沿石缝垂下的藤蔓和小花，交叉的叶片从不同视角都可见。
  let seed=124
  const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
  for (const s of sides) for (const sign of sides) for (let j=0;j<18;j++) {
    const x=sign*(2.46+rand()*2.78), z=s*(1.52+.075*rand())
    const h=bridgeHeight(x)+rand()*.48, drop=rand()*.91+.42
    for(let k=0;k<8;k++) {
      const y=h-drop*k*.121, a=x+Math.sin(k+j)*.089, len=.16-k*.009
      const tip=[a+len*(k%2===0?1:-1),y-.16,z+s*.057]
      const flower=k<=3&&rand()<.28
      const color=flower?0xffe8b6:[0x42603b,0x698039,0x354928][k%3]
      g.quad([a,y,z],[tip[0],y-.021,tip[2]],tip,[a,y-.125,z],color)
    }
  }
  return finish()
}
