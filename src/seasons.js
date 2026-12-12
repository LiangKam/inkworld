import * as T from 'three'
import {seedRandom,sea} from './map.js'

// 树木和建筑在各幅画之间复用，因此给它们共用同一份季节参数，不用重建城镇。
export const seasonIndex={value:0}

const vertex=/* glsl */`
attribute vec4 drop;
uniform float season,clock,ground,night;
uniform vec3 focus;
uniform vec4 arches[10];
uniform int bridgeCount;
varying vec2 local;
varying float opacity;
varying vec3 tint;
void main(){
  local=position.xy;
  float phase=drop.w*6.283185;
  float t=clock;
  vec3 p=drop.xyz*vec3(32.,14.,32.);
  bool rain=season==1.;
  bool leaves=season==2.;
  float wind=.5+.5*sin(t*1.42-p.x*.19+p.z*.095+sin(t*.53)*.67);
  float speed=rain?10.+drop.w*6.:(leaves?.48:.78)+drop.w*.6;
  float drift=t*(rain?1.76:.42)+phase;
  p.y-=speed*t;
  p.xz+=vec2(1.,.28)*drift;
  if(!rain){
    p.xz+=vec2(.65*sin(t*1.32+phase),.55*cos(t*.913+phase*2.))+wind*vec2(.43,.12);
    p.y+=.29*sin(t*2.+phase);
  }
  // 粒子在固定世界坐标下运行。随相机平移回收粒子时只对体积外缘取模，近处不跟镜头转。
  vec3 span=vec3(32.,14.,32.);
  p=mod(p-focus+span*.5,span)-span*.5;
  float fade=1.-smoothstep(.74,1.,max(max(abs(p.x),abs(p.z))/16.,abs(p.y)/7.));
  p+=focus;
  vec4 view=viewMatrix*vec4(p,1.);
  float d=-view.z;
  fade*=smoothstep(.51,2.27,d)*smoothstep(ground,ground+.38,p.y);
  // 雨雪只落在桥面以上。沿用小镇的桥位和跨度，低机位经过桥洞时保持干净。
  if(p.y<3.7)for(int i=0;i<10;i++){
    if(i>=bridgeCount)break;
    vec4 b=arches[i];
    vec2 q=p.xz-b.xy;
    float x=dot(q,vec2(b.w,-b.z));
    float z=abs(dot(q,b.zw));
    float deck=3.4*(1.-x*x/72.25);
    if(abs(x)<8.5&&z<1.55)fade*=smoothstep(deck,deck+.24,p.y);
  }
  if(rain){
    vec2 axis=normalize((viewMatrix*vec4(1.68+wind,-speed,.47,0.)).xy+vec2(.0001));
    view.xy+=axis*local.y*(.086+drop.w*.12)+vec2(axis.y,-axis.x)*local.x*max(.0052,d*.00091);
    tint=vec3(.68,.816,.885);
    opacity=fade*(.148+.255*drop.w);
  }else{
    float angle=phase+t*(.42+drop.w*.83)+wind*.49;
    float c=cos(angle),s=sin(angle);
    vec2 xy=local;
    if(leaves)xy.x*=.62+.34*sin(phase+t*2.49);
    float size=leaves?.073+.056*drop.w:.015+.042*drop.w;
    view.xy+=mat2(c,s,-s,c)*xy*min(size,d*.019);
    tint=leaves?mix(vec3(.52,.026,.004),vec3(1.,.364,.031),drop.w):vec3(.934,.977,1.);
    opacity=fade*(leaves?.95:.65+.34*drop.w);
  }
  tint*=1.-.47*night;
  if(cameraPosition.y<ground)opacity=0.;
  gl_Position=projectionMatrix*view;
}`

const fragment=/* glsl */`
uniform float season;
varying vec2 local;
varying float opacity;
varying vec3 tint;
void main(){
  float a;
  vec3 color=tint;
  if(season==1.){
    a=(1.-smoothstep(.12,1.,abs(local.x)))*(1.-abs(local.y))*(.86+.43*local.y);
  }else if(season==2.){
    float r=length(local);
    float angle=atan(local.x,local.y+.0001);
    float edge=.38+.31*pow(.5+.5*cos(7.*angle),2.)+.23*local.y;
    a=1.-smoothstep(edge-.086,edge+.046,r);
    color*=.79+.23*sign(local.x);
  }else{
    float r=length(local);
    a=.75*(1.-smoothstep(.12,.77,r))+.25*(1.-smoothstep(.1,1.,r));
  }
  gl_FragColor=vec4(color,a*opacity);
  #include <colorspace_fragment>
}`

// 积雪直接落在朝上的瓦片和石栏。使用物体坐标采样，绕行与镜面倒影里的雪痕完全一致。
const snowMaterials=new WeakSet()
function coatRoofs(object){
  object.traverse(m=>{
    if(!m.geometry?.attributes?.hanging||!m.material?.isMeshLambertMaterial||snowMaterials.has(m.material))return
    const mat=m.material,previous=mat.onBeforeCompile
    snowMaterials.add(mat)
    mat.onBeforeCompile=function(shader,renderer){
      previous.call(this,shader,renderer)
      shader.uniforms.season=seasonIndex
      shader.vertexShader='varying vec4 roof;\n'+shader.vertexShader.replace('#include <worldpos_vertex>',`
        #include <worldpos_vertex>
        roof=vec4(position,normal.y);
      `)
      shader.fragmentShader='uniform float season;\nvarying vec4 roof;\n'+shader.fragmentShader
        .replace('#include <color_fragment>',`
          #include <color_fragment>
          if(season>2.5){
            float ny=gl_FrontFacing?roof.w:-roof.w;
            vec2 p=roof.xz;
            float drift=.11*sin(p.x*4.1+p.y*2.3)+.08*sin(p.y*11.6-p.x*4.2);
            float ledge=smoothstep(.48,.92,ny+drift+diffuseColor.b*.18);
            float depth=clamp(.8+drift+.26*diffuseColor.b,.62,1.);
            diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.854,.931,1.)*depth,ledge*.93);
          }
        `)
    }
    mat.needsUpdate=true
  })
}

export function makeSeasons(scene,state){
  const rand=seedRandom(6357)
  const data=Float32Array.from({length:4600*4},rand)
  const geom=new T.InstancedBufferGeometry()
  geom.setIndex([0,1,2,0,2,3])
  geom.setAttribute('position',new T.Float32BufferAttribute([-1,-1,0,1,-1,0,1,1,0,-1,1,0],3))
  geom.setAttribute('drop',new T.InstancedBufferAttribute(data,4))
  const focus=new T.Vector3()
  const arches=Array.from({length:10},()=>new T.Vector4())
  const mat=new T.ShaderMaterial({
    uniforms:{clock:{value:0},season:seasonIndex,focus:{value:focus},ground:{value:sea},night:state.night,arches:{value:arches},bridgeCount:{value:0}},
    vertexShader:vertex,fragmentShader:fragment,transparent:true,depthWrite:false
  })
  const field=new T.Mesh(geom,mat)
  field.name='雨丝、落枫、雪片'
  field.visible=false
  field.frustumCulled=false
  field.renderOrder=40
  scene.add(field)
  coatRoofs(scene)
  scene.addEventListener('childadded',event=>coatRoofs(event.child))
  return {setBridges(list){
    mat.uniforms.bridgeCount.value=Math.min(list.length,arches.length)
    for(let i=0;i<mat.uniforms.bridgeCount.value;i++){
      const b=list[i]
      arches[i].set(b.x,b.z,b.dx,b.dz)
    }
  },update(time,camera){
    const season=seasonIndex.value=state.season.value
    field.visible=season!==0&&state.paper.value<.25&&camera.position.y<22
    if(field.visible){
      geom.instanceCount=[0,4600,397,4320][season]
      mat.uniforms.clock.value=time
      camera.getWorldDirection(focus)
      focus.multiplyScalar(8.1).add(camera.position)
      focus.y=Math.max(3.58,camera.position.y)
    }
    const fog=scene.fog
    if(fog&&season){
      const day=1.-state.night.value
      fog.density*=[1,1.43,1.02,1.28][season]
      fog.color.lerp(fogColors[season],.33+.32*day)
    }
  }}
}

const fogColors=[null,new T.Color(0x98b7bd),new T.Color(0xffdfad),new T.Color(0xc3d5e9)]
