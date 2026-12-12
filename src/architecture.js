import * as THREE from 'three'
import { INK as t, inkAtlas, cells } from './architecture-ink.js'

const tau = Math.PI * 2
const sides = [-1,1]
const timber = 0x774533, brown = 0x553028, clay = 0xe9d6b2
const dark = 0x20242d, slate = 0x46546a, stone = 0x92949d, ivory = 0xfff9e6
const ochre = 0xda9647, gold = 0xe8ad55, red = 0x9e3728
const unit = [[0,1],[1,1],[1,0],[0,0]]

export const architectureTime = {value:0}
const fixed=[0,0,0,0]
const lamp=1,flag=2,tassel=3,chime=4,vine=5

// 同一批次内大部分顶点静止。悬挂件用 xyz 记录悬点，w 区分硬质摆锤、绸布、穗子和花叶。
// 先在世界空间采风，再投回每栋建筑自身的局部轴，河道两岸朝向不同，风向仍然一致。
function addBreeze(shader) {
  shader.uniforms.architectureTime=architectureTime
  shader.vertexShader='attribute vec4 hanging;\nuniform float architectureTime;\n'+shader.vertexShader
  shader.vertexShader=shader.vertexShader.replace('#include <begin_vertex>',`
    #include <begin_vertex>
    if(hanging.w > 0.5){
      mat4 buildingMatrix=modelMatrix;
      #ifdef USE_INSTANCING
        buildingMatrix=modelMatrix*instanceMatrix;
      #endif
      vec3 anchor=(buildingMatrix*vec4(hanging.xyz,1.)).xyz;
      vec3 windAxis=vec3(.963,0.,.270);
      vec2 localWind=vec2(dot(windAxis,buildingMatrix[0].xyz),dot(windAxis,buildingMatrix[2].xyz));
      float t=architectureTime;
      float wind=.5+.5*sin(t*1.42-anchor.x*.19+anchor.z*.095+sin(t*.53)*.67);
      float seed=.5+.5*sin(dot(anchor,vec3(5.635,3.053,8.164)));
      float phase=seed*6.283;
      vec3 arm=position-hanging.xyz;
      float drop=hanging.w==5. ? abs(arm.y) : max(-arm.y,0.);
      if(hanging.w==2. || hanging.w==5.){
        float strength=hanging.w==5. ? .21 : 1.;
        float wave=t*4.33-drop*4.+phase+arm.x*1.7+arm.z*1.5;
        float curve=(.038+wind*.158+.083*sin(wave)+.035*sin(1.61*wave+phase))*drop;
        transformed.xz+=strength*(localWind*curve + vec2(localWind.y,-localWind.x)*drop*.048*sin(wave));
        transformed.y+=strength*(drop*.016*sin(wave+arm.x)+abs(curve)*.18);
      }else{
        float angle=.028+wind*.173+sin((2.53+seed*.33)*t+phase)*(.079+wind*.069);
        if(hanging.w==4.) angle*=1.49;
        float c=cos(angle),s=sin(angle),d=dot(localWind,arm.xz);
        transformed.xz+=localWind*(d*(c-1.)-s*arm.y);
        transformed.y+=s*d+arm.y*(c-1.);
        if(hanging.w==3.){
          transformed.xz+=localWind*max(0.,drop-.796)*(.146+.189*sin(t*5.2+phase));
        }
        if(hanging.w==1.){
          float lightLevel=.73+.37*seed+.066*sin(t*3.71+phase)+.039*sin(t*8.73+1.3*phase);
          vColor.rgb*=vec3(lightLevel,lightLevel*(.92+.1*seed),lightLevel*.92);
        }
      }
    }
  `)
}

// 曲面、梁柱和窗户都直接写入同一组合网格，整栋房子只有普通材质和自亮材质两个批次。
class Surface {
  constructor() {
    this.pos = []
    this.uv = []
    this.rgb = []
    this.index = []
    this.hanging = []
    this.pivot = fixed
    this.ink = new THREE.Color()
  }

  quad(a,b,c,d,hex,cell=0,uv=unit) {
    const base = this.pos.length/3
    const color = this.ink.set(hex)
    if(cell===t.lattice||cell===t.trellis||cell===t.blossom||cell===t.shop) {
      color.multiplyScalar(.913+.147*Math.sin(a[0]*8.193+a[1]*1.473+a[2]*5.271))
    }
    const points = [a,b,c,d]
    for (let i=0;i<(d ? 4 : 3);i++) {
      const x = (cell%cells + .011 + uv[i][0]*.978)/cells
      const y = (Math.floor(cell/cells) + .011 + uv[i][1]*.978)/cells
      this.pos.push(...points[i])
      this.uv.push(x,1-y)
      this.rgb.push(color.r,color.g,color.b)
      this.hanging.push(...this.pivot)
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
    geometry.setAttribute('hanging',new THREE.Float32BufferAttribute(this.hanging,4))
    geometry.setIndex(this.index)
    geometry.computeVertexNormals()
    geometry.computeBoundingSphere()
    const props={map:inkAtlas(),vertexColors:true,side:THREE.DoubleSide,alphaTest:.42}
    const material = glow ? new THREE.MeshBasicMaterial({...props,toneMapped:false}) : new THREE.MeshLambertMaterial(props)
    material.onBeforeCompile=addBreeze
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
  function lantern(x,y,z,r=.21,shade=false,cord=r*1.46) {
    const k=r*(shade?1.07:1.28)
    body.pivot=light.pivot=[x,y+k+cord,z,lamp]
    body.beam([x,y+k,z],[x,y+k+cord,z],.021,brown,4,.021,false)
    for (const s of sides) body.box(x,y+s*k,z,r*1.14,r*.23,r*1.14,brown)
    body.pivot=[x,y+k+cord,z,tassel]
    body.beam([x,y-k,z],[x,y-k-r*1.45,z],r*.108,red,6,r*.195,false)
    // 压扁的丝绢灯腹，纹理沿整个圆周展开。
    const point = (i,j) => {
      const a=tau*i/8
      const radius = r*(j===0||j===3 ? .58 : 1)
      return [x+radius*Math.cos(a),y+k*[-1,-.64,.64,1][j],z+radius*Math.sin(a)]
    }
    for(let j=0;j<3;j++) for(let i=0;i<8;i++) {
      const u=i/8, v=(i+1)/8, a=[1,.82,.18,0]
      light.quad(point(i,j),point(i+1,j),point(i+1,j+1),point(i,j+1),0xfff9ef,shade?t.silkLamp:t.lamp,
        [[u,a[j]],[v,a[j]],[v,a[j+1]],[u,a[j+1]]])
    }
    group.userData.lights.push([x,y,z])
    body.pivot=light.pivot=fixed
  }
  return {body, light, lantern, lights:group.userData.lights, finish(){
    group.add(body.mesh(false),light.mesh(true))
    return group
  }}
}

// 瓦垄顺坡连续铺开。歇山顶的正脊缩短，四根垂脊在转角挑出檐口。
function roof(g,x,y,w,d,h,curl,hip=0,canopy=false) {
  const n = w>2.5?10:6, m=canopy?2:4
  const at = (s,u,v) => [
    x+(u*2-1)*(w-hip*v),
    y+h*(.42*v+.58*v*v)+curl*Math.abs(2*u-1)**4*(1-v*.64),
    canopy?d-v*1.52:s*d*(1-v)]
  for(const s of canopy?[1]:sides) {
    for(let i=0;i<n;i++){
      const u=i/n,r=(i+1)/n
      for(let j=0;j<m;j++){
        const v=j/m,b=(j+1)/m
        g.quad(at(s,u,v),at(s,r,v),at(s,r,b),at(s,u,b),
          canopy?0x545f65:0x4e575e,w>2.5?t.roof:t.tile,[[u,1-v],[r,1-v],[r,1-b],[u,1-b]])
      }
      const A=at(s,u,0),B=at(s,r,0)
      g.beam(A,B,.128,dark,4,.128,false)
      const fascia=p=>[p[0],p[1]-.182,p[2]-s*.206]
      g.quad(A,B,fascia(B),fascia(A),brown,t.wood)
      // 每片滴水瓦都留出半圆的端头，远处呈参差的墨线。
      for(let j=0;j<2;j++) {
        const [xx,yy,zz]=at(s,(i+.25+.5*j)/n,0),z=zz+s*.087
        g.quad([xx-.086,yy,z],[xx-.047,yy-.102,z],[xx+.047,yy-.102,z],[xx+.086,yy,z],0x25272b)
        g.quad([xx-.086,yy,z],[xx+.086,yy,z],[xx+.061,yy+.058,z],[xx-.061,yy+.058,z],0x57646b)
        g.quad([xx-.086,yy,z],[xx+.086,yy,z],[xx+.086,yy+.03,z-s*.116],[xx-.086,yy+.03,z-s*.116],0x27313d)
      }
      if(s===1&&!canopy) {
        const a=at(s,u,1),b=at(s,r,1)
        g.beam(a,b,.237,dark,4,.237,false)
        g.beam([a[0],a[1]+.124,0],[b[0],b[1]+.124,0],.075,slate,4,.075,false)
      }
    }
    for(const side of sides) {
      const u=side>0?1:0
      for(let j=0;j<m;j++) {
        const a=at(s,u,j/m),b=at(s,u,(j+1)/m)
        g.beam(a,b,.154,0x292c30,4,.135,false)
        if(hip) {
          // 从角脊向山面中轴补一组三角瓦面。
          const c=[x+side*w,y,0]
          g.quad(c,a,b,null,0x515c65,t.tile,[[.5,.98],[.5+s*(1-j/m)*.5,j/m],[.5+s*(1-(j+1)/m)*.5,(j+1)/m]])
          if(j===0)g.beam(c,a,.126,dark,4,.126,false)
        }
      }
      const p=at(s,u,0)
      g.beam(p,[p[0]+side*.106,p[1]+.24,p[2]+s*.12],.164,dark,4,.044)
      if(s===1&&!canopy){
        const end=at(s,u,1)
        g.beam(end,[end[0]+side*.142,end[1]+.336,0],.203,dark,4,.067)
      }
    }
  }
}

function gable(g,x,y,w,h,curl,plaster,stepped) {
  for(const side of sides)for(const s of sides) {
    const xx=x+side*w
    if(stepped) {
      // 徽派马头墙分三叠，山墙上的小瓦檐逐级下落，端头微翘。
      for(let j=0;j<3;j++) {
        const z=s*(.428+j*.872),top=y+h*(1.04-j*.356)+.358
        g.box(xx,(top+y)/2-.11,z,.23,top-y+.22,.88,plaster,t.lime)
        g.box(xx,top-.056,z,.322,.137,1.022,0xcacac3)
        g.box(xx,top+.048,z,.423,.129,1.108,dark,t.tile)
        g.beam([xx,top+.085,z+s*.324],[xx,top+.268,z+s*.596],.153,slate,4,.094)
      }
    }else{
      const peak=z=>{
        const v=1-Math.abs(z)/2.87
        return y+h*(.42*v+.58*v*v)+curl*.63*(1-v*.64)+.028
      }
      for(let i=0;i<4;i++){
        const a=i*s*.566,b=(i+1)*s*.566,A=peak(a),B=peak(b)
        g.quad([xx,y-.093,a],[xx,y-.093,b],[xx,B,b],[xx,A,a],plaster,t.lime,
            [[.5+a/4.56,.69],[.5+b/4.56,.69],[.5+b/4.56,.052],[.5+a/4.56,.052]])
        g.beam([xx,A-.091,a],[xx,B-.091,b],.112,0x414140,4,.112,false)
      }
    }
  }
}

function rail(g,x,y,z,w,wood) {
  g.box(x,y+.667,z,w,.104,.123,wood,t.wood)
  g.box(x,y+.087,z,w,.109,.13,wood)
  const count=Math.round(w/1.03)
  for(let i=0;i<count;i++) {
    const a=x-w/2+w*i/count,b=a+w/count
    g.quad([a,y+.1,z],[b,y+.1,z],[b,y+.674,z],[a,y+.674,z],0x9b887f,t.rail)
  }
  for(let i=0;i<=count;i+=count>4?2:1){
    const xx=x-w/2+w*i/count
    g.box(xx,y+.369,z,.093,.761,.092,wood)
    g.box(xx,y+.777,z,.132,.081,.135,0x87654c)
  }
}

function panel(g,x,y,z,w,h,color,cell) {
  g.quad([x-w/2,y,z],[x+w/2,y,z],[x+w/2,y+h,z],[x-w/2,y+h,z],color,cell)
}

// 月窗内芯、窗框与粉墙分层，避免从斜角看成贴在墙上的一圈颜料。
function moonWindow(g,light,x,y,z,r,cell) {
  const point=(a,d,dz)=>[x+d*Math.sin(a),y+d*Math.cos(a),z+dz]
  const uv=a=>[.5+.5*Math.sin(a),.5-.5*Math.cos(a)]
  for(let i=0;i<24;i++) {
    const a=tau*i/24,b=tau*(i+1)/24
    light.quad([x,y,z+.041],point(a,r,.041),point(b,r,.041),null,0xffeac8,cell,[[.5,.5],uv(a),uv(b)])
    g.quad(point(a,r,.087),point(b,r,.087),point(b,r+.115,.087),point(a,r+.115,.087),0x40302a)
    g.quad(point(a,r+.115,.087),point(b,r+.115,.087),point(b,r+.115,0),point(a,r+.115,0),slate)
    g.quad(point(a,r,.087),point(b,r,.087),point(b,r,.039),point(a,r,.039),timber)
  }
}

function plaque(g,light,x,y,z,size,glyph) {
  g.box(x,y,z,size+.083,size+.083,.094,dark,t.wood)
  panel(light,x,y-size*.5,z+.052,size,size,0xffe4b6,glyph)
}

// 布幌分段沿同一幅画取样，文字、包边、流苏跟随布面弯曲，不让招牌悬浮在半空。
function banner(g,light,x,y,z,w,h,glyph,cloth,twist=0) {
  const dz=u=>z+twist*(u-.5)*w
  g.beam([x-w*.64,y,dz(-.14)],[x+w*.64,y,dz(1.14)],.047,brown)
  g.box(x,y,z-.254,.08,.093,.589,brown,t.wood)
  g.pivot=light.pivot=[x,y,z,flag]
  const point=(u,v,offset=0)=>[
    x+(u-.5)*w,v*-h+y,
    dz(u)+Math.sin(u*9.42)*.026+Math.sin(v*7+u*2)*v*.047+offset]
  const trim=cloth===0xe0d4ba?0x8b281f:0xd5ad66
  for(let j=0;j<10;j++)for(let i=0;i<4;i++){
    const u=i/4,r=(i+1)/4,v=j/10,b=(j+1)/10
    const marked=glyph&&j>=2&&j<6
    const surface=marked?light:g
    const a=marked?(j-2)/4:v,c=marked?a+.25:b
    surface.quad(point(u,b),point(r,b),point(r,v),point(u,v),
      marked?0xffe5b3:j===8?trim:cloth,marked?glyph:t.white,[[u,c],[r,c],[r,a],[u,a]])
  }
  for(let i=0;i<8;i++){
    const a=(i+.156)/8,b=(i+.872)/8,v=1.042+.042*Math.sin(i*3)
    g.quad(point(a,v),point(b,v),point(b,1),point(a,1),i%3===0?trim:cloth)
  }
  g.pivot=light.pivot=fixed
}

function bell(g,light,x,y,z) {
  g.pivot=light.pivot=[x,y,z,chime]
  g.beam([x,y,z],[x,y-.252,z],.016,brown,4,.016,false)
  g.beam([x,y-.247,z],[x,y-.432,z],.058,0x97743f,7,.117,false)
  light.beam([x,y-.425,z],[x,y-.447,z],.121,0xe0b267,7,.128,false)
  g.beam([x,y-.442,z],[x,y-.548,z],.024,ochre,4,.029,false)
  g.beam([x,y-.537,z],[x,y-.88,z],.046,red,4,.092,false)
  g.pivot=light.pivot=fixed
}

function flowerBox(g,x,y,z,w,style){
  g.box(x,y,z,w,.209,.325,0x654039,t.door)
  g.box(x,y+.116,z,w+.08,.061,.37,0x85543e,t.wood)
  for(const sign of sides)g.box(x+sign*w*.365,y-.101,z-.018,.079,.221,.405,brown)
  // 花箱里的叶与花各有朝向，枝叶随幌子轻摆，花箱和支架保持静止。
  for(let j=0;j<10;j++){
    const xx=x+(j-4.5)*w*.095,zz=z+Math.sin(j*4)*.092
    const a=y+.128,h=.207+.097*Math.sin(j*2.2)+.072*Math.cos(j*4.11)
    g.pivot=[xx,a,zz,vine]
    for(let k=0;k<3;k++){
      const angle=2.094*k+j*2.21
      const u=Math.sin(angle)*.144,v=Math.cos(angle)*.144
      const stem=[xx,a,zz],tip=[xx+u,a+h*(k===0?1.4:.83),zz+v]
      g.quad(stem,[xx+u*.55+v*.381,a+h*.63,zz+v*.55-u*.381],tip,
        [xx+u*.55-v*.381,a+h*.63,zz+v*.55+u*.381],k===1?0x536a40:0x7d8a4f)
    }
    if(j%3!==1){
      const cy=a+h*.893
      for(let k=0;k<5;k++){
        const u=Math.sin(k*1.257+j)*.067,v=Math.cos(k*1.257+j)*.067
        g.quad([xx,cy,zz],[xx+u*.54+v*.47,cy+v*.54-u*.47,zz+.022],
          [xx+u,cy+v,zz],[xx+u*.58-v*.47,cy+v*.58+u*.47,zz+.02],
          style%2&&j%2?0xfff0ce:k%2?0xc33228:0xf36753)
      }
    }
  }
  g.pivot=fixed
}

function shutter(g,x,y,z,w,h,side,wood) {
  const a=[x,y,z],b=[x+side*w*.66,y,z+w*.71]
  const up=([x,y,z],dy)=>[x,y+dy,z]
  g.quad(a,b,up(b,h),up(a,h),wood,t.door)
  for(const p of [a,b])g.beam(p,up(p,h),.062,brown,4,.062,false)
  for(const v of [.134,h-.134])g.beam(up(a,v),up(b,v),.063,timber,4,.063,false)
}

// 面向河的正面朝 +Z。店面后退形成挑廊，柱、栏及垂灯保持在可走的岸线之外。
export function makeHouse(variant=0) {
  const id=((Math.floor(variant)%9)+9)%9
  const {body:g,light,lantern,finish}=building([
    'Moon window','Tea gallery','Wine shop','Ink studio','Lantern pavilion',
    'Plum court','Opera stage','Silk shop','Moon gate'][id])
  const start=.36,step=[2.73,2.82,3.36,2.77,2.61,2.92,3.12,3.28,3.33][id]
  const floors=[1,2,1,2,2,1,2,1,1][id]
  const y=start+floors*step
  const rise=[1.31,1.63,1.43,1.76,1.63,1.34,1.31,1.51,1.22][id]
  const curl=[.355,.54,.38,.303,.78,.39,.746,.38,.47][id]
  const paint=[ivory,0xfffbef,0xf6f2e7,0xfffdf7,0xe9e7da,0xfffbf0,0xeee8db,0xf4eee1,0xfffdf6][id]
  const wood=[0x644942,0x553e37,0x725043,0x403431,0x632c22,0x5f5147,0x61352a,0x604942,0x3b3130][id]
  const shop=[1,2,4,6,7].includes(id), gallery=[1,4,6].includes(id)
  const hip=id===4?1.59:id===6?1.92:0
  const mural=[0,3,5,8].includes(id)?t.mural:t.lime
  g.box(0,-.37,0,6.06,1.36,4.65,stone,t.block)
  g.box(0,.29,0,6.17,.16,4.74,0xb6b6ae,t.rock)
  g.box(0,.115,2.51,shop?5.86:2,.23,.5,stone,t.rock)
  g.box(0,.235,2.395,shop?5.72:1.86,.16,.35,0xbdbcb7,t.rock)

  if(id===7) {
    // 布庄以一高一低两坡穿插，脊线不共高，柜面连通。
    for(const [cx,w,h] of [[-1.226,1.772,.544],[1.772,1.226,0]]) {
      g.box(cx,y+h*.5-.044,-.425,w*2,.13+h,3.64,paint,t.lime)
      gable(g,cx,y+h,w,rise,.38,paint,false)
      roof(g,cx,y+h,w+.277,2.873,rise,curl)
    }
  }else{
    roof(g,0,y,3.323,2.866,rise,curl,hip)
    if(!hip)gable(g,0,y,3,rise,curl,paint,id===3||id===5||id===8)
  }
  for(let f=0;f<floors;f++){
    const base=start+step*f,top=base+step
    const z=shop?(f?1.829:1.47):2.25
    const front=z+.076
    g.box(0,base+step*.5,(z-2.25)/2,6,step,z+2.25,paint,mural)
    g.box(0,top-.124,0,6.113,.242,4.621,wood,t.wood)
    // 背水面以白为主，暗格间或透出灯光，保留墙面虚实对比。
    for(const s of sides){
      const x=s*1.7
      g.box(x,base+1.46,-2.283,1.21,1.47,.109,wood,t.wood)
      panel(s===1||f?light:g,x,base+.82,-2.348,1.039,1.275,s===1?0xe4c299:0x9b8d81,t.trellis)
      const xx=s*3.015,w=id%3===0?1.024:.861
      const zz=(f?.09:-.44)+s*.45
      g.box(xx,base+1.513,zz,.108,1.399,w+.189,brown,t.wood)
      const sideX=s*3.086
      light.quad([sideX,base+.901,zz-w*.5],[sideX,base+.901,zz+w*.5],
        [sideX,base+2.128,zz+w*.5],[sideX,base+2.128,zz-w*.5],0xeed5ab,id%2?t.lattice:t.blossom)
      g.box(s*3.092,base+.799,zz,.243,.12,w+.327,wood)
      if(shop) {
        // 木柱与斜撑托住外挑的二层檐下走廊。
        g.box(s*2.832,base+step*.5,2.613,.164,step,.172,wood,t.wood)
        g.box(s*2.832,base+.083,2.613,.234,.208,.246,stone,t.rock)
        g.beam([s*2.832,top-.721,2.612],[s*2.217,top-.2,2.612],.102,wood,4,.121)
        g.box(s*2.832,top-.289,2.603,.384,.162,.401,brown)
      }
    }
    g.box(0,top-.196,shop?2.593:2.319,5.93,.218,.205,wood,t.wood)
    if(shop&&f===0){
      g.box(0,base,1.892,5.962,.104,1.587,brown,t.door)
      g.box(0,base-.011,2.682,6.119,.125,.124,0x604b3e)
    }
    if(f===1&&gallery) {
      g.box(0,base+.042,2.247,6.127,.161,1.484,wood,t.door)
      rail(g,0,base+.107,2.872,5.73,wood)
      for(const s of sides) {
        g.box(s*2.833,base+.792,2.342,.117,.117,1.115,wood)
        g.box(s*2.833,base+.263,2.342,.117,.097,1.115,wood)
      }
    }
    if(!f&&id===8) {
      // 高墙开月洞，透过圆门看见深处店内的灯。
      moonWindow(g,light,0,base+1.395,z,1.226,t.shop)
      for(const s of sides) {
        moonWindow(g,light,s*2.118,base+1.481,z,.402,t.blossom)
        g.box(s*1.432,base+1.419,front,.122,2.808,.154,wood,t.wood)
      }
      roof(g,0,base+2.797,1.736,3.004,.656,.336,0,true)
      plaque(g,light,0,base+2.657,2.637,.389,t.moon)
      g.box(0,base+2.729,2.465,.115,.139,.506,wood)
    }else{
      for(const i of [-1,0,1]){
        const x=i*1.912
        if(!f&&!i&&!shop) {
          // 两扇大门配铜扣与漏窗。
          g.box(0,base+1.114,front,1.775,2.297,.182,brown,t.wood)
          for(const s of sides) {
            g.box(s*.387,base+1.046,front+.108,.746,2.064,.114,wood,t.door)
            g.box(s*.387,base+.349,front+.181,.595,.352,.046,timber,t.wood)
            g.box(s*.132,base+.951,front+.177,.081,.168,.073,gold)
            panel(light,s*.387,base+1.195,front+.173,.592,.744,0xedc396,t.lattice)
          }
          if(id===3)plaque(g,light,0,base+2.197,front+.168,.4,t.ink)
          continue
        }
        if((id===5&&i===1)) continue
        if(id===0||(id===5&&i===-1)||(id===3&&f&&!i)) {
          moonWindow(g,light,x,base+step*.531,z,.646,t.blossom)
          continue
        }
        const open=shop&&!f
        const w=open?1.736:id===3?1.207:1.568
        const sill=open?(!i?.098:.682):.562
        const h=step-sill-(open?.442:.522)
        const cell=open?(!i||id===2||id===6?t.shop:t.lattice):(id===4||id===1?t.lattice:t.trellis)
        g.box(x,base+sill+h*.5,front,w+.172,h+.203,.167,wood,t.wood)
        panel(light,x,base+sill,front+.094,w,h,(i===0||id===4||id===6)?0xfff8eb:0xf9d6a7,cell)
        g.box(x,base+sill-.077,front+.094,w+.255,.131,.212,wood,t.wood)
        if(open&&i) {
          shutter(g,x+i*w*.499,base+sill,front+.119,.396,h,i,wood)
          g.box(x,base+.383,front+.081,w+.082,.56,.235,wood,t.door)
          g.box(x,base+.716,front+.217,w+.177,.072,.528,timber,t.wood)
          if(id!==7){
            // 一排高低不同的茶罐、酒瓮，釉色保留冷暖变化。
            for(let j=-1;j<=1;j++){
              const xx=x+j*.413,zz=front+.283
              const r=j===0?.156:.119,yy=base+.754
              const glaze=j===0?0x617c77:0x844929
              g.beam([xx,yy,zz],[xx,yy+r*1.416,zz],r*.793,glaze,7,r,false)
              g.beam([xx,yy+r*1.416,zz],[xx,yy+r*1.855,zz],r,glaze,7,r*.431,false)
              g.box(xx,yy+r*1.916,zz,r*1.129,.053,r*1.129,id===2?red:dark)
            }
          }
        }
      }
      for(const x of shop?[-2.85,-.947,.947,2.85]:[-2.884,2.884]){
        g.box(x,base+step/2,front+.133,.128,step,.139,wood,t.wood)
        g.box(x,top-.339,front+.158,.282,.136,.298,timber)
      }
    }
  }
  if(gallery){
    // 上层楼廊由厚梁直接承挑，避免小瓦檐穿过栏杆。
    for(let i=-2;i<=2;i++){
      const yy=start+step
      g.box(i*1.31,yy-.161,2.239,.148,.202,1.502,wood,t.wood)
      g.beam([i*1.31,yy-.756,1.591],[i*1.31,yy-.153,2.68],.101,brown,4,.136,false)
    }
    if(id===4||id===6)roof(g,0,start+step-.272,3.143,2.998,.323,.278,0,true)
  }else if(id===2||id===3||id===7)roof(g,0,start+step-.302,3.164,2.996,.477,.267,0,true)

  const top=start+step
  if(shop){
    const glyph=[0,t.tea,t.wine,0,t.moon,0,t.opera,t.silk][id]
    const px=id===7?-.605:0
    g.box(px,top-.388,2.673,1.646,.425,.106,brown,t.wood)
    for(const s of sides)g.box(px+s*.578,top-.373,2.739,.463,.033,.032,gold)
    plaque(g,light,px,top-.395,2.767,.539,glyph)
    if(id===2)banner(g,light,-1.594,top-.319,2.696,.68,1.711,t.wine,0xb33b29,.22)
    if(id===1)banner(g,light,1.502,top-.334,2.63,.626,1.482,t.tea,0x476258,-.38)
    if(id===4)banner(g,light,-1.53,y-.298,2.654,.453,1.326,t.moon,0xa53326)
    if(id===7) {
      for(let j=0;j<3;j++)banner(g,light,1.035+.464*j,top-.292,2.556,.389,
        [1.37,1.633,1.464][j],j===1?t.silk:null,[0xbd492c,0x283f57,0xe0d4ba][j])
    }
    if(id===2||id===6){
      for(const s of sides)rail(g,s*1.949,start+.066,2.582,1.725,wood)
    }
    if(id===6) {
      // 戏楼两片垂幔在台柱处收起，保留中央大片透亮的舞台。
      for(const s of sides) {
        g.quad([s*2.168,1.437,2.493],[s*2.673,1.369,2.493],[s*2.673,top-.225,2.493],[s*.744,top-.225,2.493],0x902724,t.wood)
        g.quad([s*1.866,.398,2.493],[s*2.673,.398,2.493],[s*2.673,1.369,2.493],[s*2.168,1.437,2.493],0x9d2924,t.wood)
        g.box(s*2.423,1.39,2.493,.546,.079,.082,ochre)
      }
    }
  }
  if(id===3)banner(g,light,-1.763,top-.361,2.66,.552,1.538,t.ink,0xe0d4ba,.31)
  if(id===6)banner(g,light,1.756,y-.258,2.705,.507,1.382,t.opera,0x8f3327,-.12)
  if(id===0||id===3||id===5||id===8) {
    const x=id===0?1.92:id===8?2.129:-1.91
    const h=start+(id===8?.79:id===3?.36:id===0?.593:.705)
    flowerBox(g,x,h,2.448,id===8?1.125:1.433,id)
  }
  if(id===1||id===6)flowerBox(g,-1.55,start+step+.477,2.984,1.334,id)
  if(id!==7) {
    for(const s of sides)if(s===1||id===4||id===6||id===1) {
      bell(g,light,s*3.162,y+curl*.83,2.846)
    }
  }
  for(const s of sides){
    const row=id===4?[-2.4,-1.483,-.586,.586,1.483,2.4]:
      id===5?[-1.115]:[s*(shop?2.422:id===8?1.447:1.162)]
    if(id===4&&s===1||id===5&&s===1)continue
    for(const xx of row){
      const z=shop?2.759:2.611,h=top-(id===8?1.126:.887)
      g.box(xx,h+.553,z-.223,.091,.086,.556,wood)
      lantern(xx,h,z,shop?.204:.224,id===4||id===2||id===6,.332)
    }
  }
  if(gallery)for(const s of sides)lantern(s*2.502,y-.591,2.581,.183,id===4||id===6,.338)
  if(!shop||id===6) {
    const x=id===5?2.284:-2.721
    for(let j=0;j<6;j++)ivy(g,x+.181*j,top-.185-.174*(j%3),2.437+j*.009,1,.693+Math.sin(j+id)**2*1.368,.558,.251*Math.sin(j+1))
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
        const hang=p(i,r-.24,eave+.03)
        g.pivot=light.pivot=[...peak,lamp]
        g.beam(peak,hang,.018,brown,4,.018,false)
        light.beam(hang,[hang[0],hang[1]-.18,hang[2]],.066,0xffc350,4,.11)
        if(i%2===0) lights.push([hang[0],hang[1]-.085,hang[2]])
        g.pivot=light.pivot=fixed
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

// 贴着石缝长的常春藤，每簇有独立的弧度，四片转折使侧看也有体积。
function ivy(g,x,y,z,sign,len,w,drift,shade=0xffffff) {
  g.pivot=[x,y,z,vine]
  const point=(u,v)=>[
    x+drift*v+(u-.5)*w*(1-.24*v),
    y-v*len+(u-.5)*drift*.7,
    z+sign*(Math.sin(v*2.8)*.076+Math.sin(u*3.14)*.067)]
  for(let j=0;j<2;j++)for(let k=0;k<2;k++) {
    const u=j*.5, v=k*.5
    g.quad(point(u,v+.5),point(u+.5,v+.5),point(u+.5,v),point(u,v),shade,t.ivy,
        [[u,v+.5],[u+.5,v+.5],[u+.5,v],[u,v]])
  }
  g.pivot=fixed
}

export const bridgeHeight=x=>Math.max(0,3.4*(1-(x/8.5)**2))

export function makeBridge() {
  const {body:g,light,lights,lantern,finish}=building('Moon bridge')
  const span=4.3
  const wall=1.43
  const crown=-.65
  const rock=[0x969aa0,0xaba69a,0xbab9b4,0x9b9b95,0x959799]
  const outer=(x,y,r=0)=>[x+r*x/span,y+r*(y-crown)/3.42]
  // 环形券石与桥腹按同一椭圆采样，保证镜头穿洞时看到完整内壁。
  function vault(i) {
    const a=Math.PI*i/28
    return [-span*Math.cos(a),crown+3.42*Math.sin(a)]
  }
  const pieces=[]
  for(let i=0;i<28;i++) pieces.push([vault(i),vault(i+1),i])
  for(let k=0;k<8;k++) {
    for(const s of sides) pieces.push([[s*(span+.525*k),crown],[s*(span+.525*(k+1)),crown],k+28])
  }
  for (const [[x,y],[x1,y1],i] of pieces) {
    const h=bridgeHeight(x)-.12,k=bridgeHeight(x1)-.12
    const bottom=i<28?y:-1.36, end=i<28?y1:-1.36
    if(i<28)light.quad([x,bottom,-wall],[x1,end,-wall],[x1,end,wall],[x,bottom,wall],
        0xffffff,t.vault,[[i/28,1],[(i+1)/28,1],[(i+1)/28,0],[i/28,0]])
    else g.quad([x,bottom,-wall],[x1,end,-wall],[x1,end,wall],[x,bottom,wall],stone,t.rock)
    g.quad([x,h,wall],[x1,k,wall],[x1,k,-wall],[x,h,-wall],stone,t.rock)
    for(const s of sides) {
      const z=s*wall
      const brick=(x,y)=>[(x+8.51)/17.02,1-(y+1.37)/4.81]
      const u0=brick(x,bottom),u1=brick(x1,end),u2=brick(x1,k),u3=brick(x,h)
      g.quad([x,bottom,z],[x1,end,z],[x1,k,z],[x,h,z],0xb5b7bb,t.masonry,[u0,u1,u2,u3])
      if (i>=28) continue
      const pt=[x,y,z+s*.045],pt2=[x1,y1,z+s*.045]
      const len=i===13||i===14?.44:.34
      const A=[...outer(x,y,len),pt[2]],B=[...outer(x1,y1,len),pt[2]]
      g.quad(pt,pt2,B,A,rock[i%5],t.rock)
      g.beam(A,B,.079,stone,4,.079,false)
      g.beam(pt,A,.017,0x54514c,4,.017,false)
      g.quad([x,y,z],[x1,y1,z],pt2,pt,stone,t.rock)
      if(i===6||i===22)lantern(x,y-.389,z-s*.18,.151,false,.235)
    }
  }
  for(const s of sides) {
    g.box(s*4.69,-.885,0,.84,.92,3.04,stone,t.block)
    g.box(s*4.69,-.385,0,.94,.16,3.1,0xb7b3a6,t.rock)
    g.box(s*8.45,-.66,0,.1,1.33,wall*2,stone,t.rock)
    for(const sign of sides){
      const x=s*4.22,z=sign*1.47
      g.box(x,-.287,z,.34,.174,.35,stone,t.rock)
      g.box(x,.25,z,.362,.08,.36,dark)
      g.beam([x,.28,z],[x,.46,z],.39,dark,4,.04)
      light.box(x,-.001,z,.25,.45,.25,0xffefa1)
      for(const dx of sides) for(const dz of sides)g.box(x+.124*dx,0,z+.124*dz,.025,.45,.025,brown)
      lights.push([x,.04,z])
    }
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
      g.box(x,h+.36,z,.233,1.23,.242,0xa7a6a3,t.rock)
      g.box(x,h+.924,z,.273,.14,.278,0xc9c6be,t.rock)
      g.beam([x,h+.98,z],[x,h+1.145,z],.154,stone,8,.079)
      if (k%2===0 && k!==6) {
        g.box(x,h+1.2,z,.101,.42,.1,brown)
        g.box(x,h+1.39,z+s*.171,.1,.086,.55,brown)
        lantern(x,h+.895,z+s*.326,.193,false,.26)
      }
      if(k<12) {
        const a=x+1.39, b=bridgeHeight(a)+.06
        g.beam([x,h+.73,z],[a,b+.73,z],.142,0xa4a4a2,4,.142,false,t.rock)
        g.beam([x,h+.221,z],[a,b+.221,z],.107,0x797b7a,4,.107,false,t.rock)
        g.beam([x,h+.035,z],[a,b+.035,z],.244,stone,4,.244,false,t.rock)
        g.beam([x,h+.815,z],[a,b+.815,z],.064,0xd0c7ae,4,.064,false,t.rock)
        for(let j=1;j<=3;j+=2) {
          const u=j/4, y=h+(b-h)*u
          g.box(x+1.39*u,y+.47,z,.083,.48,.095,stone)
        }
      }
    }
  }
  // 桥两侧沿石缝垂下的藤蔓和小花，交叉的叶片从不同视角都可见。
  let seed=124
  const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
  for (const s of sides) for (const sign of sides) for (let j=0;j<38;j++) {
    const x=sign*(j<27?1.08+rand()*4.67:4.7+rand()*.81),z=s*(1.51+rand()*.076)
    const h=j<27?bridgeHeight(x)+.077+rand()*.206:1+rand()*1.15
    const drop=.33+rand()*rand()*Math.min(1.74,Math.abs(x)*.29)
    ivy(g,x,h,z,s,drop,.4+rand()*.64,sign*(rand()-.32)*.59,j%4?0xffffff:0xacc3a3)
  }
  return finish()
}
