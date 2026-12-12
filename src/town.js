import * as T from 'three'
import {makeHouse,makeTower,makeBridge,bridgeHeight} from './architecture.js'
import {makeTree} from './landscape.js'
import {makeBoat,makeTraveler,makeCrane} from './traveler.js'
import {smooth,clamp,mix,sea} from './map.js'
import {makeGround} from './river.js'

const pi=Math.PI
const object=new T.Object3D()
const matrix=new T.Matrix4()
let assets
export function assetsForTown(){
  if(assets)return assets
  assets={tower:makeTower(),bridge:makeBridge(),boat:makeBoat(),player:makeTraveler(),birds:Array.from({length:6},makeCrane)}
  for(let i=0;i<6;i++)assets['house'+i]=makeHouse(i)
  for(let i=0;i<3;i++)assets['tree'+i]=makeTree(i)
  return assets
}
const glowTexture=()=>{
  const c=document.createElement('canvas')
  c.width=c.height=96
  const ctx=c.getContext('2d'),g=ctx.createRadialGradient(48,48,0,48,48,48)
  for(const [n,a] of [[0,1],[.08,.95],[.18,.46],[.4,.12],[.7,.035],[1,0]])g.addColorStop(n,'rgba(255,255,255,'+a+')')
  ctx.fillStyle=g;ctx.fillRect(0,0,96,96)
  return new T.CanvasTexture(c)
}
const glow=glowTexture()
function lightPoints(root,points,size,color){
  const geometry=new T.BufferGeometry().setFromPoints(points)
  const material=new T.PointsMaterial({map:glow,size,color,transparent:true,depthWrite:false,blending:T.AdditiveBlending,fog:false})
  const mesh=new T.Points(geometry,material)
  mesh.frustumCulled=false
  root.add(mesh)
  return mesh
}
function frame(b,x,z){
  const dx=x-b.x,dz=z-b.z
  return {x:dx*Math.cos(b.angle)-dz*Math.sin(b.angle),z:dx*Math.sin(b.angle)+dz*Math.cos(b.angle)}
}
function ride(map,p,side){
  return map.straight(p,side,p.r+2.12)
}

export class Town {
  constructor(map,uniforms){
    this.map=map
    this.root=new T.Group()
    const art=assetsForTown()
    this.uniforms=uniforms
    this.ground=makeGround(map,uniforms)
    this.root.add(this.ground.root)
    this.random=map.rand
    this.batches=[]
    const configs={},lights=[]
    function add(type,b){
      if(!configs[type])configs[type]=[]
      configs[type].push(b)
      const def=art[type]
      for(const xyz of def.userData.lights||[]){
        const w=new T.Vector3(...xyz).applyAxisAngle(new T.Vector3(0,1,0),b.angle)
        lights.push(w.add(new T.Vector3(b.x,b.y||0,b.z)))
      }
    }
    for(const b of map.lots)add(b.tower?'tower':'house'+b.variant,b)
    for(const b of map.bridges)add('bridge',b)
    for(const tree of map.trees){
      tree.y=map.height(tree.x,tree.z)-.11
      add('tree'+tree.variant,tree)
    }
    // 同一模型的构件按材质复用几何，每个实例沿原笔顺依次展开。
    for(const [type,items] of Object.entries(configs)){
      const def=art[type],meshes=[]
      def.updateMatrixWorld(true)
      def.traverse(m=>{
        if(!m.isMesh)return
        const mesh=new T.InstancedMesh(m.geometry,m.material,items.length)
        mesh.frustumCulled=false
        mesh.castShadow=!m.material.isMeshBasicMaterial
        mesh.receiveShadow=true
        this.root.add(mesh)
        meshes.push({mesh,base:m.matrixWorld.clone()})
      })
      this.batches.push({items,meshes,tree:type.startsWith('tree')})
    }
    this.halos=lightPoints(this.root,lights,2.05,0xff8a2a)
    this.motes=lightPoints(this.root,Array.from({length:260},()=>new T.Vector3()),.27,0xffcf72)
    this.player=art.player
    this.boat=art.boat
    this.birds=art.birds
    this.focus=new T.Vector3()
    this.playerShadow=new T.Mesh(new T.PlaneGeometry(2.5,2),new T.MeshBasicMaterial({map:glow,transparent:true,color:0x071519,opacity:.86,depthWrite:false}))
    this.playerShadow.rotation.x=-pi/2
    this.barge=new T.Group()
    this.boat.root.position.set(0,0,0)
    this.barge.add(this.boat.root)
    this.root.add(this.playerShadow,this.barge,...this.birds.map(b=>b.root))
    this.torch=new T.PointLight(0xff9a38,1,7,1.55)
    this.barge.add(this.torch)
    this.torch.position.set(.21,.98,1.72)
    this.lanterns=[]
    this.line=map.main
    this.s=map.start
    this.dir=1
    this.driving=false
    this.speed=0
    this.onBoat=true
    this.positionBoat(0)
    this.barge.add(this.player.root)
    this.player.root.position.set(0,.19,-.91)
    this.player.root.rotation.y=0
    this.motion=0
    this.look=0
    this.yaw=this.barge.rotation.y
    this.pathInfo()
  }
  arrange(time,camera){
    const p=this.uniforms.progress.value,overview=this.uniforms.paper.value
    const cam=camera.position
    for(const batch of this.batches){
      let i=0
      for(const b of batch.items){
        const d=Math.hypot(b.x-cam.x,b.z-cam.z)
        if(batch.tree&&((b.d>12&&overview>.86)||(overview<.05&&d>80)))continue
        // 漫游时给镜头与旅人留出通道，避免柳条或树干遮挡整屏。
        if(batch.tree&&overview<.05&&d<16&&cam.y<10){
          const vx=this.focus.x-cam.x,vz=this.focus.z-cam.z
          const u=clamp(((b.x-cam.x)*vx+(b.z-cam.z)*vz)/(vx*vx+vz*vz+.001))
          const near=Math.hypot(cam.x+vx*u-b.x,cam.z+vz*u-b.z)
          if(near<(b.variant===0?1.85:1.27)*b.scale*(1-.36*u))continue
        }
        const f=smooth(b.t-.07,b.t+.16,p)
        if(f<.001)continue
        const sz=(b.scale||1)*(batch.tree&&b.d>9?1-smooth(.4,1,overview)*smooth(9,14,b.d):1)
        if(sz<.02)continue
        object.position.set(b.x,b.y||0,b.z)
        object.rotation.set(0,b.angle,0)
        if(batch.tree)object.rotation.z=Math.sin(time*1.52+b.x*.27+b.z*.21)*.022
        object.scale.set(sz*(.74+.26*f),sz*f,sz*(.74+.26*f))
        object.updateMatrix()
        for(const {mesh,base} of batch.meshes)mesh.setMatrixAt(i,matrix.multiplyMatrices(object.matrix,base))
        i++
      }
      for(const {mesh} of batch.meshes){
        mesh.instanceMatrix.needsUpdate=true
        mesh.count=i
      }
    }
    this.halos.material.opacity=smooth(.62,1.05,p)*(.45+this.uniforms.night.value*.52)
  }
  pathInfo(){
    const p=this.map.at(this.line,this.s)
    this.focus.copy(this.onBoat?this.barge.position:this.player.root.position)
    this.focus.y+=this.onBoat?1.33:1.3
    this.underBridge=this.onBoat&&this.map.bridges.some(b=>{
      const v=frame(b,p.x,p.z)
      return Math.abs(v.x)<5&&Math.abs(v.z)<6
    })
  }
  positionBoat(time){
    const p=this.map.at(this.line,this.s)
    const yaw=Math.atan2(-p.dx*this.dir,-p.dz*this.dir)
    this.barge.position.set(p.x,sea+.027*Math.sin(time*2.17),p.z)
    this.barge.rotation.set(Math.sin(time*1.63)*.009,yaw,Math.sin(time*1.88)*.017,'YXZ')
  }
  changeLine(){
    if(!this.onBoat)return
    this.line=this.map.lines[(this.line.index+1)%this.map.lines.length]
    this.s=this.line.len*.15
    this.dir=1
    this.positionBoat(0)
    this.pathInfo()
    this.yaw=this.barge.rotation.y
  }
  groundAt(x,z){
    let floor=this.map.height(x,z),walk=this.map.dist(x,z)>.52,bridge=false
    for(const b of this.map.bridges){
      const local=frame(b,x,z)
      if(Math.abs(local.x)>8.58||Math.abs(local.z)>1.61)continue
      if(Math.abs(local.z)>1.17&&Math.abs(local.x)<8.06)return null
      floor=bridgeHeight(local.x)
      walk=true;bridge=true
    }
    if(!walk)return null
    if(!bridge)for(const b of this.map.lots){
      if(Math.abs(x-b.x)>6||Math.abs(z-b.z)>6)continue
      const local=frame(b,x,z)
      if(Math.abs(local.x)<3.33&&Math.abs(local.z)<(b.tower?3.29:2.98))return null
    }
    for(const b of this.map.trees)if((b.x-x)**2+(b.z-z)**2<.31*b.scale*b.scale)return null
    return floor
  }
  transfer(){
    this.driving=false
    this.speed=0
    const obj=this.player.root
    if(this.onBoat){
      let best,rank=Infinity
      const pos=this.barge.position
      // 先在两岸试落脚点，密集交叉笔画形成大湖时再按半径向外找。
      const tryLanding=q=>{
        const y=this.groundAt(q.x,q.z)
        if(y==null||y>.65)return
        const score=Math.hypot(q.x-pos.x,q.z-pos.z)+Math.max(0,1.35-this.map.dist(q.x,q.z))*3
        if(score<rank){rank=score;best={...q,y}}
      }
      for(const offset of [0,2,-2,4,-4,6,-6,8,-8]){
        const p=this.map.at(this.line,this.s+offset)
        for(const side of [1,-1])tryLanding(ride(this.map,p,side))
      }
      if(!best)for(let r=4;r<96&&!best;r+=2)for(let i=0;i<32;i++)tryLanding({x:pos.x+r*Math.cos(i*.19635),z:pos.z+r*Math.sin(i*.19635)})
      if(!best)return false
      this.root.add(obj)
      obj.position.set(best.x,best.y,best.z)
      // 桥头上岸时优先沿河岸取景，避免相机直接贴在桥栏或墙上。
      let bestAngle=this.yaw,clearance=0
      for(const delta of [0,.36,-.36,.72,-.72,1.14,-1.14,1.57,-1.57,2.3,-2.3,Math.PI]){
        const angle=this.yaw+delta
        let d=.6
        for(;d<5.9;d+=.3){
          if(this.blocked(best.x+d*Math.sin(angle),best.z+d*Math.cos(angle),best.y+1.3+.22*d))break
        }
        const score=d-.28*Math.abs(delta)
        if(score>clearance){clearance=score;bestAngle=angle}
        if(d>=5.9)break
      }
      this.yaw=bestAngle
      obj.rotation.y=this.yaw
    }else{
      const p=this.map.nearest(obj.position.x,obj.position.z)
      this.line=p.line
      this.s=p.s
      this.dir=(-Math.sin(this.yaw)*p.dx-Math.cos(this.yaw)*p.dz)>=0?1:-1
      this.positionBoat(0)
      this.barge.add(obj)
      obj.position.set(0,.19,-.91)
      obj.rotation.y=0
      this.yaw=this.barge.rotation.y
    }
    this.onBoat=!this.onBoat
    this.pathInfo()
    return true
  }
  blocked(x,z,y){
    for(const b of this.map.lots){
      if(Math.abs(b.x-x)>6||Math.abs(b.z-z)>6||y>(b.tower?16:8.7))continue
      const q=frame(b,x,z)
      if(Math.abs(q.x)<3.63&&Math.abs(q.z)<3.34)return true
    }
    for(const b of this.map.bridges){
      const q=frame(b,x,z)
      if(Math.abs(q.z)<1.92&&Math.abs(q.x)<8.7&&y>bridgeHeight(q.x)-.97&&y<bridgeHeight(q.x)+1.12)return true
    }
    return y<this.map.height(x,z)+.26
  }
  advance(dt,time,input,sound){
    const {x,z,fast}=input
    if(this.onBoat){
      if(z)this.driving=false
      this.yaw-=x*dt*1.7
      const speed=(this.driving?1:z)*(fast?8.1:4.6)
      this.speed=mix(this.speed,speed,1-Math.exp(-dt*5))
      this.s+=this.speed*dt*this.dir
      if(this.line.closed)this.s=(this.s+this.line.len)%this.line.len
      else if(this.s>this.line.len||this.s<0){
        this.s=clamp(this.s,0,this.line.len)
        if(this.driving)this.dir*=-1
        else this.speed=0
      }
      this.positionBoat(time)
      if((this.driving||Math.abs(z)>.1)&&!x&&!input.drag){
        const angle=this.barge.rotation.y-this.yaw
        this.yaw+=Math.atan2(Math.sin(angle),Math.cos(angle))*dt*2.2
      }
    }else{
      const actor=this.player.root
      const c=Math.cos(this.yaw),s=Math.sin(this.yaw)
      const pace=(fast?5.75:3.1)/Math.max(1,Math.hypot(x,z))
      const dx=(c*x-s*z)*pace*dt,dz=(-s*x-c*z)*pace*dt
      const here=actor.position
      const oldX=here.x,oldZ=here.z
      for(const [u,v] of [[dx,0],[0,dz]]){
        if(!u&&!v)continue
        const X=clamp(here.x+u,-82,82),Z=clamp(here.z+v,-82,82)
        const H=this.groundAt(X,Z)
        if(H!=null&&Math.abs(H-here.y)<.39)here.set(X,H,Z)
      }
      this.speed=Math.hypot(oldX-here.x,oldZ-here.z)/Math.max(dt,.0001)
      if(this.speed>.02){
        const a=Math.atan2(-dx,-dz)-actor.rotation.y
        actor.rotation.y+=Math.atan2(Math.sin(a),Math.cos(a))*Math.min(1,dt*14)
      }
    }
    this.motion+=Math.abs(this.speed)*dt
    if(this.motion>(this.onBoat?4.4:.94)){
      sound.note(this.onBoat?'paddle':'step')
      this.motion=0
    }
    this.pathInfo()
  }
  release(){
    const l=new T.Group()
    const paper=new T.Mesh(new T.CylinderGeometry(.29,.23,.68,8,1,true),new T.MeshBasicMaterial({color:0xffb340,side:T.DoubleSide}))
    l.add(paper)
    const foot=new T.Mesh(new T.CylinderGeometry(.24,.23,.064,8),new T.MeshBasicMaterial({color:0xb23212}))
    foot.position.y=-.34
    l.add(foot,lightPoints(l,[new T.Vector3()],3.1,0xff8f29))
    l.position.copy(this.focus)
    const offset=innerWidth<innerHeight?.83:1.4
    l.position.x+=Math.cos(this.yaw)*offset-Math.sin(this.yaw)*1.4
    l.position.z-=Math.sin(this.yaw)*offset+Math.cos(this.yaw)*1.4
    l.userData.age=0
    this.root.add(l)
    this.lanterns.push(l)
  }
  animate(dt,time,camera){
    this.arrange(time,camera)
    const paper=this.uniforms.paper.value
    this.positionBoat(time)
    this.barge.visible=this.uniforms.progress.value>.84
    this.boat.update(time,Math.abs(this.speed))
    this.player.update(time,this.onBoat?0:this.speed)
    this.torch.intensity=1.8+this.uniforms.night.value*4
    this.ground.wake.set(this.barge.position.x,.55+Math.abs(this.speed)*.21,this.barge.position.z)
    this.playerShadow.visible=!this.onBoat
    this.playerShadow.position.copy(this.player.root.position)
    this.playerShadow.position.y+=.045
    const p=this.motes.geometry.attributes.position
    for(let i=0;i<p.count;i++){
      const phi=i*1.414+time*.16
      const a=this.focus.x,b=this.focus.z
      p.setXYZ(i,a+((i*31.35-a+1010)%40-20)+.45*Math.sin(phi),1.22+(i%17)*.43+Math.sin(phi*3),b+((i*18.75-b+1010)%40-20)+.3*Math.cos(phi))
    }
    p.needsUpdate=true
    this.motes.material.opacity=(1-paper)*.9
    this.birds.forEach((b,i)=>{
      const a=time*.13+i*.24
      const d=17+i*.93
      b.root.position.set(this.focus.x+d*Math.cos(a),6.4+i*.73+Math.sin(a*3),this.focus.z+d*Math.sin(a))
      b.root.rotation.y=-a+pi
      b.root.scale.setScalar(1.17+paper*2.6)
      b.root.visible=this.uniforms.progress.value>1
      b.update(time+i*.41,3)
    })
    for(const l of this.lanterns){
      l.userData.age+=dt
      l.position.y+=dt*1.26;l.position.x+=dt*(.37+.28*Math.sin(time));l.position.z-=dt*.4;l.rotation.y+=dt*.5
      if(l.userData.age>32)l.removeFromParent()
    }
    this.lanterns=this.lanterns.filter(l=>{if(l.parent)return true;this.drop(l);return false})
  }
  drop(l){l.traverse(m=>{m.geometry?.dispose();m.material?.dispose()})}
  dispose(){
    this.root.removeFromParent()
    this.ground.dispose()
    for(const b of this.batches)for(const {mesh} of b.meshes)mesh.dispose()
    for(const m of [this.halos,this.motes,this.playerShadow,...this.lanterns])this.drop(m)
  }
}
