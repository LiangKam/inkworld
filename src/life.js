import * as T from 'three'
import {seedRandom,smooth} from './map.js'
import {bridgeHeight} from './architecture.js'

const {sin,cos,PI,hypot}=Math, tau=PI*2
const unit=new T.Object3D()
const hue=new T.Color()

// 挑灯人、青衫客与卖花娘。袖、下摆、脚、提灯同属一张网格，用顶点记录活动部位。
function figure(kind){
  const points=[],colors=[],index=[],motion=[]
  const coat=[0x284451,0x8b392c,0x8f8264][kind]
  const skirt=[0x1a303e,0x3b5255,0x353940][kind]
  const hair=0x181719,skin=0xdfad87,silk=0xe3d3aa
  function lathe(col,part,rows,n=9,fold=0){
    const start=points.length/3
    hue.set(col)
    rows.forEach(([y,w,d,x=0,z=0],j)=>{
      for(let k=0;k<n;k++){
        const a=tau*k/n,s=1+fold*cos(a*5+.44*j)
        points.push(x+w*sin(a)*s,y,z+d*cos(a)*s)
        const v=.81+.19*j/rows.length+fold*sin(a*5)
        colors.push(hue.r*v,hue.g*v,hue.b*v)
        motion.push(part)
        if(!j)continue
        const id=start+(j-1)*n+k,b=start+(j-1)*n+(k+1)%n
        index.push(id,b,id+n,id+n,b,b+n)
      }
    })
  }
  for(const s of [-1,1]){
    lathe(0x211c1d,s,[[0,.06,.124,.085*s,.035],[.073,.065,.129,.085*s,.03],[.109,.052,.071,.085*s],[.58,.075,.078,.081*s]],8)
    lathe(coat,s*2,[[.774,.041,.108,.266*s,.15],[.83,.111,.189,.259*s,.153],[1.104,.104,.135,.264*s,.118],[1.33,.094,.114,.178*s],[1.409,.023,.054,.13*s]],9,.052)
    lathe(silk,s*2,[[.834,.112,.19,.259*s,.153],[.857,.115,.186,.259*s,.151]],9)
    lathe(skin,s*2,[[.965,0,0,.269*s,.289],[1.015,.041,.051,.267*s,.283],[1.069,0,0,.26*s,.266]],7)
  }
  lathe(skirt,0,[[.151,.244,.214],[.305,.21,.163],[.885,.16,.122],[1.041,.134,.117]],16,.064)
  lathe(coat,0,[[.28,.243,.211,0,-.053],[.73,.181,.144],[1.025,.152,.138],[1.34,.225,.146],[1.419,.157,.106],[1.456,.077,.07]],16,.064)
  lathe(0x543726,0,[[.96,.186,.152],[1.031,.175,.146]])
  lathe(0xe09749,0,[[1.019,.179,.149],[1.032,.178,.149]])
  lathe(silk,0,[[1.377,.158,.128,0,.012],[1.451,.096,.081]])
  lathe(skin,0,[[1.412,.055,.057],[1.476,.064,.082,0,.038],[1.605,.107,.111],[1.699,.064,.063]],12)
  lathe(hair,0,[[1.451,.08,.073,0,-.06],[1.543,.111,.103,0,-.035],[1.629,.122,.128],[1.714,.083,.1],[1.748,0,0]],12)
  if(kind===1){
    lathe(hair,0,[[1.626,.065,.08,0,-.078],[1.732,.083,.091,0,-.078],[1.816,.016,.023,0,-.081]])
    lathe(0xdb842e,0,[[1.675,.094,.105,0,-.068],[1.689,.093,.105,0,-.068]])
  }else{
    lathe(kind?0x8b6942:0x514034,0,[[1.609,.34,.34],[1.626,.35,.35],[1.792,.068,.068],[1.805,0,0]],16)
  }
  lathe(0x282120,2,[[.795,.008,.008,.27,.306],[1.023,.008,.008,.27,.306]],5)
  lathe(0xff8d25,2,[[.562,.08,.08,.27,.306],[.63,.104,.104,.27,.306],[.762,.102,.102,.27,.306],[.826,.078,.078,.27,.306]])
  for(const y of [.553,.807])lathe(hair,2,[[y,.083,.083,.27,.306],[y+.025,.086,.086,.27,.306]])
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(points,3))
  g.setAttribute('color',new T.Float32BufferAttribute(colors,3))
  g.setAttribute('motion',new T.Float32BufferAttribute(motion,1))
  g.setIndex(index);g.computeVertexNormals()
  const mat=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide})
  mat.onBeforeCompile=shader=>{
    shader.vertexShader='attribute float motion;attribute vec3 pose;\n'+shader.vertexShader.replace('#include <begin_vertex>',`
      #include <begin_vertex>
      float stepAngle=pose.x, walk=pose.y;
      float dy=sin(stepAngle);
      float wind=sin(pose.z+position.y*4.);
      if(abs(motion)==1.){
        transformed.z+=motion*.228*dy*walk;
        transformed.y+=.105*max(0.,motion*cos(stepAngle))*walk;
      }else{
        transformed.y+=(.019*walk*dy*dy+.009*wind)*min(1.,position.y);
        if(abs(motion)>1.1)transformed.z-=motion*.077*(dy*walk+.26*wind);
        else transformed.z+=.09*abs(dy)*walk*(1.-smoothstep(.11,.72,position.y));
        transformed.x+=.021*wind*max(0.,1.-position.y);
      }
    `)
    shader.fragmentShader=shader.fragmentShader.replace('#include <emissivemap_fragment>',`
      #include <emissivemap_fragment>
      if(vColor.r>.75&&vColor.g<.36)totalEmissiveRadiance+=vec3(1.26,.39,.038);
    `)
  }
  return {g,mat}
}

function townsfolk(town,root){
  const people=[],r=seedRandom(4071)
  for(const [i,b] of town.map.bridges.entries()){
    people.push({b,kind:i%3,phase:i*.87-.76,x:b.x,z:b.z,y:3.4,size:.89+.12*r()})
  }
  for(const b of town.map.lots){
    if(b.tower||r()>.48||people.length>27)continue
    const x=b.x+Math.sin(b.angle)*3.84,z=b.z+Math.cos(b.angle)*3.84
    const h=town.groundAt(x,z)
    if(h===null||h>.01||town.map.dist(x,z)<1.16)continue
    if(people.some(p=>hypot(p.x-x,p.z-z)<4))continue
    people.push({x,z,y:h,kind:Math.floor(r()*3),phase:r()*7,size:.86+.135*r(),angle:b.angle})
  }
  const groups=[0,1,2].map(kind=>{
    const {g,mat}=figure(kind)
    const mesh=new T.InstancedMesh(g,mat,people.length)
    mesh.frustumCulled=false
    const pose=new T.InstancedBufferAttribute(new Float32Array(people.length*3),3)
    g.setAttribute('pose',pose);root.add(mesh)
    return {mesh,pose}
  })
  const blocks=(x,y,z,margin)=>people.some(b=>Math.abs(b.y-y)<1.8&&(b.x-x)**2+(b.z-z)**2<margin*margin)
  function update(dt,time,camera){
    for(const {mesh} of groups)mesh.count=0
    for(const p of people){
      let angle=p.angle,pace=0
      if(p.b){
        const b=p.b,step=dt*(.142+p.kind*.017),actor=town.player.root.position
        const next=p.phase+step
        const cross=6.61*sin(next),along=.59
        const x=b.x+b.dz*cross+b.dx*along,z=b.z-b.dx*cross+b.dz*along
        // 迎面相遇时在一旁停步，桥的另一半给玩家让行。
        if(town.onBoat||hypot(x-actor.x,z-actor.z)>1.22||hypot(x-actor.x,z-actor.z)>hypot(p.x-actor.x,p.z-actor.z)){
          p.phase=next;p.x=x;p.z=z;p.y=bridgeHeight(cross)
          pace=smooth(.03,.56,Math.abs(cos(next)))
        }
        angle=b.angle+PI*.5*Math.tanh(cos(p.phase)*7)
      }else angle+=.35*sin(time*.5+p.phase)
      if(hypot(p.x-camera.position.x,p.z-camera.position.z)<.85&&Math.abs(p.y-camera.position.y)<2)continue
      const {mesh,pose}=groups[p.kind]
      unit.position.set(p.x,p.y+.028,p.z)
      unit.rotation.set(0,angle,0)
      unit.scale.setScalar(p.size)
      unit.updateMatrix()
      pose.setXYZ(mesh.count,p.phase*36,pace,time*1.57+p.phase)
      mesh.setMatrixAt(mesh.count++,unit.matrix)
    }
    for(const {mesh,pose} of groups){mesh.instanceMatrix.needsUpdate=true;pose.needsUpdate=true}
  }
  return {blocks,update}
}

function blossom(town,root){
  const r=seedRandom(176)
  const buds=[]
  for(const b of town.map.trees){
    if(b.variant!==3&&b.variant!==4)continue
    for(let i=0;i<20;i++){
      const x=b.x+cos(b.angle)*1.19+(r()-.5)*3,z=b.z-sin(b.angle)*1.19+(r()-.5)*2.9
      const y=b.y+b.scale*(2.51+r()*1.73)
      buds.push(x,y,z,r(),r(),b.variant)
    }
  }
  if(!buds.length)return
  const base=new T.InstancedBufferGeometry()
  base.setAttribute('position',new T.Float32BufferAttribute([0,-1,0,-.72,.1,.25,-.58,.88,0,0,.74,.2,.53,.88,0,.72,.1,0],3))
  base.setIndex([0,1,3,3,1,2,0,3,5,5,3,4])
  const data=new T.InstancedInterleavedBuffer(new Float32Array(buds),6)
  base.setAttribute('origin',new T.InterleavedBufferAttribute(data,3,0))
  base.setAttribute('seed',new T.InterleavedBufferAttribute(data,3,3))
  base.instanceCount=buds.length/6
  const mat=new T.ShaderMaterial({
    uniforms:{time:town.uniforms.time,night:town.uniforms.night,originBoat:{value:town.focus}},
    side:T.DoubleSide,vertexShader:`
    uniform float time;
    uniform vec3 originBoat;
    attribute vec3 origin,seed;
    varying vec3 shade;
    void main(){
      float age=fract(seed.x+time*(.098+seed.y*.108));
      float t=time+seed.x*38.;
      float wind=.5+.5*sin(time*1.42-origin.x*.19+origin.z*.095+sin(time*.53)*.67);
      vec3 p=origin;
      p.x+=age*(1.5+seed.y*3.)+.42*wind+.57*sin(t*1.99);
      p.z+=age*.73+.216*wind+.44*cos(t*2.33);
      p.y=mix(p.y,-.67,age)+.239*sin(t*1.59);
      vec2 v=p.xz-originBoat.xz;
      p.xz+=v*.8*exp(-dot(v,v)*.42);
      float a=t*3.4+wind*1.5;
      float b=sin(t*3.1)*1.64;
      vec3 local=vec3(position.x,position.y*cos(b),position.y*sin(b)+position.z);
      local.xy=mat2(cos(a),sin(a),-sin(a),cos(a))*local.xy;
      float radius=(.028+.048*seed.y)*smoothstep(.0,.12,age)*(1.-smoothstep(.91,1.,age));
      radius*=smoothstep(.71,1.78,distance(cameraPosition,p));
      p+=local*radius;
      shade=(seed.z<3.5?vec3(1.,.557,.436):vec3(.82,.049,.023))*(.83+.24*cos(b));
      gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
    }`,fragmentShader:`
    varying vec3 shade;
    uniform float night;
    void main(){
      gl_FragColor=vec4(shade*(1.-night*.46),1.);
      #include <colorspace_fragment>
    }`
  })
  const flowers=new T.Mesh(base,mat)
  flowers.frustumCulled=false
  root.add(flowers)
  return flowers
}

// 远处掠过的燕群。翅尖折弯幅度大于翼根，拍翼间留出滑翔时间。
function swallows(town,root){
  const g=new T.InstancedBufferGeometry(),seed=[]
  for(let i=0;i<18;i++)seed.push(i,i%2?1:-1,sin(i*85))
  g.setAttribute('position',new T.Float32BufferAttribute([
    0,0,-.2,-.045,0,.07,.045,0,.07,-.115,0,.245,0,0,.132,.115,0,.245,
    -.215,.015,-.113,-.474,.08,.086,-.193,.0,.027,.215,.015,-.113,.474,.08,.086,.193,.0,.027
  ],3))
  g.setIndex([0,1,2,1,3,4,1,4,2,4,5,2,0,6,8,6,7,8,8,1,0,0,9,11,9,10,11,11,2,0])
  g.setAttribute('seed',new T.InstancedBufferAttribute(new Float32Array(seed),3))
  g.instanceCount=18
  const m=new T.ShaderMaterial({side:T.DoubleSide,uniforms:{time:town.uniforms.time,focus:{value:town.focus}},
    vertexShader:`
    uniform float time;
    uniform vec3 focus;
    attribute vec3 seed;
    void main(){
      float i=mod(seed.x,6.),flock=floor(seed.x/6.);
      float a=1.76+flock*2.094+time*(.156+.017*flock)-i*.058+seed.z*.031;
      float r=40.+i*seed.y*1.37+2.9*seed.z;
      vec3 center=vec3(r*cos(a),11.7+seed.z+i*.51+sin(a*2.+seed.z)*1.47,r*sin(a));
      float flap=sin(time*19.3+seed.x*2.)*smoothstep(-.75,.1,sin(time*1.92+seed.z));
      vec3 q=position*1.47;
      q.y+=abs(q.x)*(.15+.62*flap+.55*seed.z*sign(q.x));
      q.xz=mat2(-cos(a),-sin(a),sin(a),-cos(a))*q.xz;
      gl_Position=projectionMatrix*viewMatrix*vec4(focus+center+q,1.);
    }`,fragmentShader:`void main(){gl_FragColor=vec4(.028,.035,.039,1.);}`
  })
  const mesh=new T.Mesh(g,m);mesh.frustumCulled=false;root.add(mesh)
}

export function makeLife(town){
  const root=new T.Group()
  town.root.add(root)
  const flowers=blossom(town,root)
  swallows(town,root)
  const crowd=townsfolk(town,root)
  return {blocks:crowd.blocks,update(dt,time,camera){
    root.visible=town.uniforms.paper.value<.8
    if(flowers)flowers.visible=town.uniforms.season.value===0
    if(root.visible)crowd.update(dt,time,camera)
  },dispose(){
    root.traverse(m=>{
      if(m.isInstancedMesh)m.dispose()
      m.geometry?.dispose();m.material?.dispose()
    })
  }}
}
