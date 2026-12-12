import * as THREE from 'three'
import {seasonIndex} from './seasons.js'

const V = THREE.Vector3
const tau = Math.PI * 2
const { sin, cos } = Math
const move = (p, a, r, dy) => new V(p.x + r*cos(a), p.y + dy, p.z + r*sin(a))
const random = seed => () => (seed = Math.imul(seed, 1664525) + 1013904223 >>> 0) / 4294967296
export const treeTime = {value:0}

// 风场与落花、衣摆共用世界坐标。根据每棵树的朝向把东南风转回模型坐标，
// 不依赖相机或投影矩阵，因此水面反射里的树也跟着实景同向摆动。
const windInputs = `
uniform float treeTime;
varying vec3 foliage;
attribute vec4 wood;
attribute vec3 spray;
float breeze(float t,vec2 xz){
  return .5+.5*sin(t*1.42-xz.x*.19+xz.y*.095+sin(t*.53)*.67);
}
`
const windMotion = `
  #include <begin_vertex>
  mat4 treeModel=modelMatrix;
  #ifdef USE_INSTANCING
    treeModel=modelMatrix*instanceMatrix;
  #endif
  vec2 root=treeModel[3].xz;
  foliage=vec3(abs(spray.y),spray.x,.5+.5*sin(dot(root,vec2(2.3,.93))+spray.z*.57));
  vec2 windDir=vec2(1.,.28);
  vec2 along=normalize(vec2(dot(treeModel[0].xz,windDir),dot(treeModel[2].xz,windDir)));
  vec2 across=vec2(-along.y,along.x);
  vec3 hinge=wood.xyz;
  float h=max(0.,hinge.y-.24);
  float reach=wood.w;
  vec2 tip=(treeModel*vec4(hinge,1.)).xz;
  float gust=breeze(treeTime,root);
  float lag=treeTime-.11*reach-.026*h;
  float sway=breeze(lag,tip);
  float eddy=sin(2.68*lag+.43*tip.x+.37*tip.y);

  // 树根和主干下段锁定，弯矩向树冠递增。每个截面共用位移，保持木质感。
  float spring=smoothstep(.02,3.8,h);
  float tilt=spring*(.052*gust-.006);
  float lift=reach*spring;
  float bend=tilt*h+lift*(.075*sway+.018*eddy-.009);
  transformed.xz+=bend*along+across*(.15*bend+.018*lift*eddy);
  transformed.y-=dot(hinge.xz,along)*(tilt+.016*sway*spring)+.5*h*tilt*tilt;
  transformed.y+=lift*(.031*eddy-.018*sway);

  // 柳丝从垂悬的支点顺风扬起，花簇从朝上的花枝俯下。以转角计算弧线，
  // 使叶梢跟随滞后而不伸缩。每簇有自己的轻微扭摆，避免整树齐刷刷拍动。
  if(spray.y!=0.){
    float u=spray.x;
    float trail=lag-u*(spray.y > 0. ? .43 : .16);
    float flutter=sin(trail*4.13+spray.z+.29*tip.x-.11*tip.y);
    float push=breeze(trail,tip);
    float angle=spray.y*(.42+.58*u)*(.06+.89*push+.16*eddy+.15*flutter);
    vec3 local=position-hinge;
    vec2 arm=vec2(dot(local.xz,along),local.y);
    float c=cos(angle), s=sin(angle);
    vec2 delta=mat2(c,s,-s,c)*arm-arm;
    transformed.xz+=along*delta.x+across*(.21*delta.x+.064*u*flutter*(.38+push));
    transformed.y+=delta.y;
  }
`

// 直接在纹理中画出细枝、柳叶和花瓣，不依赖静态图片或 Canvas。每个树种只生成一次。
// 柳条用两块狭长纸片，其余用四个方格。空白处垫入叶色，避免缩小时边缘发黑。
function paintSprays(kind) {
  const r = random(781 + 521*kind)
  const size=512, tiles=kind===0 ? 2 : 4
  const pixels = new Uint8Array(size*size*4)
  const bg = [0x617775,0xab4334,0x334c4a,0xffcabf,0xbd2731][kind]
  for(let i=0; i<pixels.length; i+=4){
    pixels[i]=bg>>16
    pixels[i+1]=bg>>8&255
    pixels[i+2]=bg&255
  }
  const pick = arr => arr[Math.floor(r()*arr.length)]
  const wood = [0x354442,0x2b2324,0x212627,0x362325,0x211a1c][kind]
  let ox, oy
  const h = tiles===2 ? 512 : 256

  // 一笔由起点、终点、半宽和形态定义。0 木枝，1 柳叶/细针，2 圆瓣。
  function pen(x,y,u,v,w,c,form=0) {
    const dx=u-x,dy=v-y, inv=1/(dx*dx+dy*dy+.00001)
    const xa=Math.max(3,Math.floor(Math.min(x,u)-w-1))
    const xb=Math.min(252,Math.ceil(Math.max(x,u)+w+1))
    const ya=Math.max(3,Math.floor(Math.min(y,v)-w-1))
    const yb=Math.min(h-4,Math.ceil(Math.max(y,v)+w+1))
    const red=c>>16,green=c>>8&255,blue=c&255
    for(let b=ya;b<=yb;b++) for(let a=xa;a<=xb;a++){
      const t=Math.max(0,Math.min(1,((a-x)*dx+(b-y)*dy)*inv))
      const q=4*t*(1-t)
      const rad=form===0 ? w : w*(form===2 ? .74+.25*q : q)
      const d=(a-x-t*dx)**2+(b-y-t*dy)**2
      if(d>(rad+.52)**2) continue
      const k=4*(ox+a+(b+oy)*size)
      const light=form===2 ? .87+.17*t : form===1 ? .75+.42*t : 1
      pixels[k]=Math.min(255,red*light)
      pixels[k+1]=Math.min(255,green*light)
      pixels[k+2]=Math.min(255,blue*light)
      pixels[k+3]=Math.max(pixels[k+3],255*Math.min(1,Math.max(0,rad+.52-Math.sqrt(d))))
    }
  }
  function willow() {
    const green = [0x233f41,0x345352,0x516b5e,0x618573,0x8d9e80,0xacb58e]
    for(let i=0;i<5;i++){
      const dx=(i-2)*43, length=381+r()*79-36*Math.abs(i-2)
      let x=128, y=8
      const phase=r()*tau, space=11+r()*6
      for(let j=1;j<=34;j++){
        const t=j/34, side=j%2?1:-1
        const u=128+dx*(1-(1-t)**4)+11*sin(5*t+phase)*t, v=8+length*t
        pen(x,y,u,v,1.55-t,0x646d27)
        const l=(.78+.42*r())*(1-.38*t)
        pen(x,y,x+(space+13*r())*l*side,y+(38+r()*20)*l,3.9*l,pick(green),1)
        x=u;y=v
      }
    }
  }
  function bloom(x,y,scale){
    const pale=kind===3, a=r()*tau
    const tint=pick(pale?[0xffcfbd,0xffc2b5,0xffdfd2,0xffeee3,0xffb0ad]:[0x991321,0xc4122c,0xe82736,0xd12834,0xf35451])
    for(let i=0;i<5;i++){
      const t=i*tau/5+a
      pen(x+2*cos(t)*scale,y+2*sin(t)*scale,x+9*cos(t)*scale,y+9*sin(t)*scale,5.7*scale,tint,2)
    }
    pen(x,y,x+1,y,3.6*scale,pale?0xd34d5b:0x951225,2)
    if(scale>.62)for(let i=0;i<5;i++){
      const t=i*tau/5+a
      pen(x,y,x+4.3*scale*cos(t),y+4.3*scale*sin(t),.74,0xffca39)
    }
    pen(x,y,x+1,y,1.58*scale,0xffed9b,2)
  }
  function spray(){
    const plum=kind===4,pine=kind===2,maple=kind===1
    const green=[0x122c32,0x1b363b,0x244441,0x345757,0x44675f,0x6d866e]
    const vermilion=[0x4a2126,0x741421,0x972521,0xb83525,0xc84e25,0xd17137]
    for(let i=0;i<7;i++){
      const a=(i-3)*.302+r()*.21-.105
      const length=(211+r()*27)*(1-.162*Math.abs(i-3))
      let x=128,y=249
      for(let j=1;j<=7;j++){
        const t=j/7,u=128+length*t*sin(a)+(r()-.5)*16,v=249-length*t*cos(a)+(r()-.5)*12
        pen(x,y,u,v,3.4-2.7*t,wood)
        x=u;y=v
        if(j<2)continue
        const side=j%2?1:-1
        const p=x+side*(12+r()*13),q=y-13
        pen(x,y,p,q,1.12,wood)
        if(pine){
          for(let k=0;k<25;k++){
            const b=a+(r()-.5)*3.46,l=13+r()*26
            const s=x+(p-x)*r(),f=y+(q-y)*r()
            pen(s,f,s+sin(b)*l,f-cos(b)*l,1.58,pick(green),1)
          }
        }else if(maple){
          for(let k=0;k<4;k++){
            const b=a+(r()-.5)*3.9
            const sx=p+sin(b)*21,sy=q-cos(b)*15
            const tint=pick(vermilion)
            pen(p,q,sx,sy,1,wood)
            for(let l=-2;l<=2;l++){
              const angle=b+l*.59,d=20+r()*5-4*Math.abs(l)
              pen(sx,sy,sx+d*sin(angle),sy-d*cos(angle),3.74,tint,1)
            }
          }
        }else{
          if(!plum&&r()<.52)pen(x,y,x+21*side,y-21,5.2,pick(green),1)
          if(!plum || r()<.31) bloom(x,y,.43+.38*r())
          if(!plum || r()<.68) bloom(p,q,.58+.64*r())
          else pen(p,q,p+1,q-3,3.6,0xba1731,2)
        }
      }
    }
  }
  for(let i=0;i<tiles;i++){
    ox=i%2*256
    oy=Math.floor(i/2)*256
    if(kind===0) willow()
    else spray()
  }
  // 预留白块让树干与叶片共用材质，一种树只需一次实例绘制。
  for(let y=0;y<3;y++)pixels.fill(255,y*size*4,(y*size+3)*4)
  const texture=new THREE.DataTexture(pixels,size,size)
  texture.generateMipmaps=true
  texture.magFilter=THREE.LinearFilter
  texture.minFilter=THREE.LinearMipmapLinearFilter
  texture.colorSpace=THREE.SRGBColorSpace
  texture.needsUpdate=true
  return texture
}

// 树干由渐细的弯枝组成，叶片沿弯曲的条带分层展开。柳梢摆幅最大。
export function makeTree(variant=0) {
  const kind=variant%5, rand=random(344+variant*187)
  const willow=kind===0, pine=kind===2, blossom=kind>=3, plum=kind===4
  const vertices=[], rgb=[], index=[], uvs=[], anchors=[], flutter=[]
  const distanceAlongBranch=new WeakMap()
  const bark=new THREE.Color([0x363331,0x302426,0x2a2724,0x332729,0x241c1e][kind])
  const white=new THREE.Color(0xffffff)
  function vertex(p,anchor,color,shade,u=.003,v=.003,t=0,bend=0,phase=0) {
    vertices.push(p.x,p.y,p.z)
    rgb.push(color.r*shade,color.g*shade,color.b*shade)
    uvs.push(u,v)
    anchors.push(anchor.x,anchor.y,anchor.z,distanceAlongBranch.get(anchor)||0)
    flutter.push(t,bend,phase)
    return vertices.length/3-1
  }
  function branch(path,thick,sides=4){
    let side=new V(.3,-.26,.97).normalize()
    const streak=Array.from({length:sides},()=>.54+.74*rand())
    for(let i=0;i<path.length;i++){
      // 从着生点逐段累计枝长。分叉处、花簇及柳梢都继承同一个关节的位置与相位。
      if(i && path!==trunk) distanceAlongBranch.set(path[i],
        (distanceAlongBranch.get(path[i-1])||0)+path[i].distanceTo(path[i-1]))
      const direction=path[Math.min(i+1,path.length-1)].clone().sub(path[Math.max(i-1,0)]).normalize()
      const up=new V().crossVectors(direction,side).normalize()
      side.crossVectors(up,direction)
      const start=vertices.length/3
      for(let k=0;k<sides;k++){
        const a=tau*k/sides
        const r=thick[i]*(.88+rand()*.23)
        const p=path[i].clone().addScaledVector(side,r*cos(a)).addScaledVector(up,r*sin(a))
        const q=vertex(p,path[i],bark,streak[k]*(p.y<0?.49:1))
        const next=start+(k+1)%sides
        if(i)index.push(q-sides,next-sides,next, next,q,q-sides)
      }
    }
  }
  const shape=[
    [[0,-.2,0],[-.17,.5,.1],[.03,1.2,.03],[.23,1.8,-.1],[.28,2.42,.02],[.06,3.17,.22],[-.24,3.96,-.03],[.28,4.64,-.12],[.39,5.19,.12]],
    [[0,-.2,0],[.14,.67,.16],[-.05,1.31,.13],[-.25,1.97,-.13],[.06,2.7,-.23],[.04,3.33,.11],[.29,4.14,.34],[.05,4.8,.25],[.11,5.27,.21]],
    [[0,-.2,0],[.13,.66,.12],[.67,1.49,.01],[.51,2.25,-.14],[.95,2.93,-.16],[.93,3.59,.16],[1.4,4,.15],[1.59,4.41,.41],[1.97,4.78,.42]],
    [[0,-.2,0],[-.12,.5,-.12],[.14,1.01,.02],[.64,1.55,.15],[.81,2.12,0],[1.31,2.51,-.22],[1.86,2.72,-.28],[2.13,3.12,-.14],[2.6,3.49,.1]],
    [[0,-.2,0],[.21,.5,-.14],[.13,1.13,-.2],[.6,1.48,.07],[1.02,1.62,.22],[1.17,2.06,.13],[1.68,2.59,-.22],[1.57,3.17,.03],[2.04,3.58,.32]]
  ][kind].map(p=>new V(...p))
  const trunk=new THREE.CatmullRomCurve3(shape).getPoints(14)
  const thick=trunk.map((p,i)=>.032+.223*(1-i/14)+(i===0?.154:0))
  branch(trunk,thick,8)
  for(let j=0;j<5;j++) {
    const a=tau*j/5
    branch([trunk[1],move(trunk[0],a,.33,.31),move(trunk[0],a,.63+.24*rand(),.08)],[.145,.097,.023])
  }

  function foliage(base,a,width,rise,travel){
    const tile=Math.floor(rand()*(willow?2:4))
    const U=tile%2*.5,V0=tile>=2?.5:0
    const height=willow?1:.5
    const tint=blossom ? 1.49+.84*rand() : 1.1+.67*rand()
    const n=willow ? 5 : 2
    const curl=(rand()-.5)*(willow ? .94 : .63)
    const slope=(willow?.13:.52)*(rand()-.5)
    const bend=willow ? .294 : pine ? -.103 : blossom ? -.245 : -.186
    for(let i=0;i<=n;i++){
      const t=i/n
      const reach=willow ? travel*(1-(1-t)**4) : t*travel
      const y=willow ? rise*t*t+.12*sin(3*t) : rise*t+.22*sin(3*t)
      const p=move(base,a+t*curl*.2,reach,y)
      for(let j=0;j<2;j++){
        const side=j-.5
        const q=move(p,a+Math.PI*.5+curl*t,side*width,side*slope*(1-1.8*t))
        const s=vertex(q,base,white,tint*(.72+.37*(willow ? 1-t : t)),
          U+.008+.484*j,V0+.008+(height-.016)*(willow?t:1-t),t,bend,a+curl*2.3)
        if(i && j)index.push(s-3,s-2,s, s,s-1,s-3)
      }
    }
  }
  if(willow) {
    for(let j=0;j<13;j++) {
      const u=j/12, a=j*2.4+.24*rand()
      const joint=trunk[4+Math.floor(9*u)]
      const length=1.68+.36*rand()-.91*u
      const top=move(joint,a,length,.88+.35*rand())
      branch([joint,move(joint,a+.27,.48,.47),move(top,a,-.38,.01),top],[.104-.058*u,.071-.043*u,.03,.014])
      for(let k=0;k<5;k++){
        const axis=a+(k-2)*.61+.21*rand()
        const crown=move(top,axis,.26+rand()*.29,.11+rand()*.36)
        branch([top,crown],[.022,.007],3)
        const height=Math.min(crown.y-.61,1.96+1.55*rand())
        foliage(crown,axis,.67+.36*rand(),-height,.36+.32*rand())
      }
    }
  }else{
    const count=blossom?10:12
    for(let j=0;j<count;j++){
      const u=j/(count-1), a=blossom ? Math.PI+j*2.4 : j*2.4+.28*rand()
      const joint=trunk[3+Math.floor(11*u)]
      const radius=blossom ? 1.63-u*.89 : pine ? 2.02*(1-u)+.19 : 1.74+.36*rand()-u*u*1.29
      const spread=(pine && j===0) ? 2.57 : radius
      const axis=(pine && j===0) ? Math.PI : a
      const elbow=move(joint,axis+.27,spread*.5,pine?-.14:.27+rand()*.43)
      const end=move(elbow,axis-.24,spread*.49,pine?.22:blossom?.13+.43*rand():.73)
      const knee=move(end,axis,-.23,-.24)
      const limb=new THREE.CatmullRomCurve3([joint,elbow,knee,end]).getPoints(5)
      branch(limb,[.113-u*.071,.086-u*.051,.061-u*.024,.04,.029,.019])
      for(let k=0;k<3;k++) {
        const theta=axis+(k-1)*1.67+.34*rand()
        const origin=k===2?limb[2]:limb[5]
        const tip=move(origin,theta,.24+.38*rand(),pine?.05+rand()*.21:.12+.47*rand())
        branch([origin,move(tip,theta+.71,-.22,-.12),tip],[.038,.021,.009],3)
        if(blossom && k===1) {
          // 花疏处露出向水面斜挑的劲枝，近看仍有墨线的粗细转折。
          const side=theta+sin(j*7)*.43
          const joint=move(tip,side,.38,.24)
          const fork=move(joint,side-.37,.31,.11)
          branch([tip,joint,fork,move(fork,side+.21,.36,.24+.17*cos(j*5))],[.026,.019,.011,.003],3)
          branch([joint,move(joint,side+1.12,.31,.37)],[.012,.003],3)
        }
        // 侧枝上同时有横展、向上和斜出的花簇，绕树转动时保持体积。
        const fans=plum?2:3
        for(let s=0;s<fans;s++){
          const b=theta+s*2.21+.21*rand()
          const width=pine ? 1.03+rand()*.54 : blossom ? .85+.45*rand() : 1.05+.37*rand()
          const rise=pine ? .18+.4*rand() : s===0 ? -.34+.34*rand() : .49+.53*rand()
          foliage(tip,b,width,rise,s===0 ? .74 : .43+.24*rand())
        }
      }
    }
  }
  const geometry=new THREE.BufferGeometry()
  for(const [name,values,d] of [['position',vertices,3],['color',rgb,3],['uv',uvs,2],['wood',anchors,4],['spray',flutter,3]])
    geometry.setAttribute(name,new THREE.Float32BufferAttribute(values,d))
  geometry.setIndex(index)
  geometry.computeVertexNormals()
  geometry.computeBoundingSphere()
  geometry.boundingSphere.radius+=willow ? 1.55 : .83
  const mat=new THREE.MeshLambertMaterial({vertexColors:true,map:paintSprays(kind),side:THREE.DoubleSide,alphaTest:.26})
  mat.onBeforeCompile=shader=>{
    shader.uniforms.treeTime=treeTime
    shader.uniforms.season=seasonIndex
    shader.uniforms.species={value:kind}
    shader.vertexShader=windInputs+shader.vertexShader.replace('#include <begin_vertex>',windMotion)
    // 用花簇明暗保留原来的笔锋。夏日转青绿，秋日枫叶与金柳错色，隆冬露枝留红梅。
    shader.fragmentShader='uniform float season,species;\nvarying vec3 foliage;\n'+shader.fragmentShader
      .replace('#include <map_fragment>',`
        #include <map_fragment>
        if(season>0.&&foliage.x>.001){
          float n=max(max(diffuseColor.r,diffuseColor.g),diffuseColor.b);
          float gain=clamp(.076+sqrt(n)*.79,0.,1.);
          float tone=clamp(gain*.62+.25*foliage.z+.18*foliage.y,0.,1.);
          vec3 leaves=diffuseColor.rgb;
          if(season==1.){
            leaves=mix(vec3(.006,.042,.041),vec3(.215,.535,.149),tone*tone)*gain;
            if(species==1.||species==4.)leaves*=vec3(.42,.88,1.29);
            if(species==2.)leaves=diffuseColor.rgb*vec3(.68,1.14,1.05);
          }else if(season==2.){
            if(species!=2.){
              leaves=mix(vec3(.23,.012,.006),vec3(.992,.225,.037),tone)*gain;
              if(species==0.||species==3.)leaves=mix(vec3(.242,.056,.004),vec3(1.,.667,.081),tone)*gain;
              if(species==4.)leaves*=vec3(1.,.35,.41);
            }
          }else if(species!=4.||foliage.z>.42){
            float cover=clamp(tone+.25*foliage.y,0.,1.);
            if(species==0.)cover*=.58;
            if(species==1.&&foliage.z<.61&&n>.084)discard;
            leaves=mix(vec3(.031,.058,.073),vec3(.947,.98,1.),smoothstep(.22,.89,cover))*gain;
            if(species==2.)leaves+=.58*smoothstep(.56,.74,cover);
          }
          diffuseColor.rgb=mix(diffuseColor.rgb,leaves,smoothstep(.019,.082,n));
        }
      `)
    // 枝叶薄而透光，逆光处保留少许固有色。
    shader.fragmentShader=shader.fragmentShader.replace('#include <emissivemap_fragment>',`
      #include <emissivemap_fragment>
      totalEmissiveRadiance+=diffuseColor.rgb*.148;
    `)
  }
  const mesh=new THREE.Mesh(geometry,mat)
  mesh.name=['Willow','Maple','Pine','Peach','Plum'][kind]
  const group=new THREE.Group()
  group.add(mesh)
  return group
}
