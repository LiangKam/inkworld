import * as T from 'three'
import {size,res,sea,clamp,smooth,seedRandom} from './map.js'

// R 水岸距离、G 生长时间、B 建筑与树底的接触阴影、A 局部灯光。
function terrainMap(map){
  const data=new Uint8Array(res*res*4)
  const cell=size/res
  for(let i=0;i<map.field.length;i++){
    data[i*4]=clamp((map.field[i]+7)/24)*255
    data[i*4+1]=clamp(map.birth[i])*255
    data[i*4+2]=255
  }
  function stamp(x,z,width,depth,angle,light=false){
    const cx=(x/size+.5)*res-.5,cz=(z/size+.5)*res-.5
    const r=Math.ceil(Math.hypot(width,depth)/cell)+2
    for(let y=Math.max(0,Math.floor(cz-r));y<Math.min(res,cz+r);y++)for(let i=Math.max(0,Math.floor(cx-r));i<Math.min(res,cx+r);i++){
      const u=((i-cx)*Math.cos(angle)-(y-cz)*Math.sin(angle))*cell/width
      const v=((y-cz)*Math.cos(angle)+(i-cx)*Math.sin(angle))*cell/depth
      const q=(y*res+i)*4
      if(light)data[q+3]=Math.max(data[q+3],255*smooth(1,0,Math.hypot(u,v)))
      else data[q+2]=Math.min(data[q+2],255*(.32+.68*smooth(.6,1,Math.sqrt(u*u+v*v))))
    }
  }
  for(const b of map.lots) {
    stamp(b.x,b.z,5.05,4.25,b.angle)
    stamp(b.x+Math.sin(b.angle)*3,b.z+Math.cos(b.angle)*3,4.5,3,b.angle,true)
  }
  for(const b of map.bridges){
    stamp(b.x,b.z,11,3.5,b.angle)
    for(const side of [-1,1]){const a=map.straight(b,side,6.4);stamp(a.x,a.z,3,3,0,true)}
  }
  for(const t of map.trees)stamp(t.x,t.z,2.8*t.scale,2.8*t.scale,0)
  const tex=new T.DataTexture(data,res,res)
  tex.magFilter=tex.minFilter=T.LinearFilter
  tex.needsUpdate=true
  return tex
}
function paperNoise(){
  const r=seedRandom(37),n=256,d=new Uint8Array(n*n*4)
  for(let i=0;i<d.length;i++)d[i]=r()*256
  const tex=new T.DataTexture(d,n,n)
  tex.wrapS=tex.wrapT=T.RepeatWrapping
  tex.generateMipmaps=true
  tex.minFilter=T.LinearMipmapLinearFilter
  tex.magFilter=T.LinearFilter
  tex.needsUpdate=true
  return tex
}
const common=String.raw`
uniform sampler2D field;
uniform sampler2D grain;
uniform float paper, progress, time, night, season;
varying vec3 wPos;
float noise(vec2 x) {return texture2D(grain,x/256.).r;}
float fb(vec2 p) {
  return .54*noise(p)+.26*noise(p*2.18)+.14*noise(p*4.26)+.06*noise(p*8.9);
}
vec4 readField(vec2 p) {
  vec4 f=texture2D(field,p/180.+.5);
  if(max(abs(p.x),abs(p.y))>88.)return vec4(18.,1.,1.,0.);
  f.r=f.r*24.-7.;
  return f;
}
`
const groundPigment=String.raw`
vec2 p=wPos.xz;
vec4 bank=readField(p);
float t=bank.g;
float flow=smoothstep(t-.07,t+.08,progress);
float wet=smoothstep(t-.27,t-.10,progress);
float d=bank.r;
float fine=noise(p*8.);
float ink=fb(p*1.2);
float stain=fb(p*.38);
float h=d+(ink-.5)*2.3;
float stone=smoothstep(0.,.4,h+.3)*(1.-smoothstep(3.15,4.32,h));
vec3 moss=mix(vec3(.036,.104,.058),vec3(.26,.325,.109),smoothstep(.18,.85,stain));
moss*=.64+.7*ink+.18*fine;
moss=mix(moss,vec3(.115,.135,.116)*(.6+ink),1.-smoothstep(-.6,1.16,h));
vec2 tile=vec2(p.x*1.03,p.y*1.94)+.029*(vec2(fine,ink)-.5);
tile.x+=step(1.,mod(floor(tile.y),2.))*.51;
vec2 gap=abs(fract(tile)-.5);
float seam=smoothstep(.435,.5,max(gap.x,gap.y));
vec3 slate=mix(vec3(.154,.175,.166),vec3(.47,.423,.329),noise(floor(tile)*5.));
slate*=.79+.22*fine+ink*.23;
slate*=1.-seam*.44*(1.-smoothstep(15.,48.,distance(cameraPosition,wPos)));
vec3 pavement=mix(moss,slate,stone);
if(season==1.)pavement*=vec3(.52,.76,.78);
if(season==2.)pavement=mix(pavement,vec3(.55,.13,.013),.56*smoothstep(.55,.79,stain*.42+ink*.58));
if(season==3.){
  float settle=smoothstep(.19,.52,stain*.5+.34*ink+.16*fine-.065*stone);
  pavement=mix(pavement*vec3(.72,.81,1.),vec3(.823,.91,1.)*(.894+.23*ink),.94*settle);
}
float dirt=smoothstep(5.,7.,d)*(1.-smoothstep(6.,9.,d));
diffuseColor.rgb=mix(pavement,vec3(.16,.147,.103)*(.76+ink*.52),dirt*.33);
`
// 远看让石板、树根和墨渍在宣纸上交叠；近看保留真实阴影。
const groundFinish=String.raw`
outgoingLight*=mix(1.,bank.b,flow);
outgoingLight+=vec3(1.,.39,.08)*bank.a*flow*(.074+night*.74);
if(season==1.){
  // 雨中的石板留下一些低洼水迹；低机位时映出天光和檐下的灯色。
  float puddle=stone*(1.-smoothstep(.29,.54,ink+.087*fine))*bank.b;
  float grazing=1.-abs(normalize(cameraPosition-wPos).y);
  outgoingLight+=puddle*grazing*(vec3(.086,.173,.187)*(1.-.71*night)+vec3(.29,.13,.039)*bank.a);
}
float cloud=fb(p*.096);
float fibers=noise(vec2(p.x*.56+p.y*.3,p.y*4.7));
vec3 rice=vec3(.92,.821,.65)*(.94+.05*(cloud-.5)+.06*ink+.033*fibers+.043*(fine-.5));
if(season==1.)rice=mix(rice,vec3(.738,.859,.794),.6);
if(season==2.)rice*=vec3(1.023,.953,.864);
if(season==3.)rice=mix(rice,vec3(.787,.876,.98),.68);
rice+=vec3(.06,.048,.027)*sin(p.x*.033-p.y*.025);
float edge=d+3.8*(ink-.5)+4.5*(stain-.49)+.54*(fine-.5);
float unit=smoothstep(-4.,4.,edge);
float powder=(1.-smoothstep(7.,13.,edge))*.35+(1.-smoothstep(3.,8.,edge))*.45+(1.-smoothstep(1.,6.,edge))*.20;
vec3 tint=mix(vec3(.015,.04,.046),vec3(.17,.215,.14),unit);
vec3 wash=mix(rice,tint,powder*wet*.95);
float coast=mix(smoothstep(.58,1.,bank.b),1.,smoothstep(9.,13.,d));
float margin=smoothstep(4.5,12.,edge)*coast;
vec3 diorama=mix(outgoingLight,wash,margin);
diorama=mix(mix(rice,vec3(.021,.045,.042),wet*(1.-smoothstep(-.3,2.3,edge))),diorama,flow);
outgoingLight=mix(outgoingLight,diorama,paper);
`
export function makeGround(map, lightState){
  const root=new T.Group()
  const cloth=paperNoise(),f=terrainMap(map)
  const state={...lightState,grain:{value:cloth},field:{value:f}}
  const material=new T.MeshLambertMaterial({color:0xffffff})
  material.onBeforeCompile=shader=>{
    Object.assign(shader.uniforms,state)
    shader.vertexShader='varying vec3 wPos;\n'+shader.vertexShader.replace('#include <worldpos_vertex>','#include <worldpos_vertex>\nwPos = (modelMatrix*vec4(transformed,1.)).xyz;')
    shader.fragmentShader=common+shader.fragmentShader
      .replace('#include <color_fragment>',groundPigment)
      .replace('#include <opaque_fragment>',groundFinish+'\n#include <opaque_fragment>')
  }
  const terrain=new T.PlaneGeometry(size,size,288,288).rotateX(-Math.PI/2)
  const v=terrain.getAttribute('position')
  for(let i=0;i<v.count;i++){
    const x=v.getX(i),z=v.getZ(i)
    v.setY(i,map.height(x,z)*smooth(90,82,Math.max(Math.abs(x),Math.abs(z))))
  }
  terrain.computeVertexNormals()
  const mesh=new T.Mesh(terrain,material)
  mesh.receiveShadow=true
  root.add(mesh)
  // 四周延展纸面，避免挡住高度较低的水面。
  for(const [x,z,w,h] of [[0,-295,1000,410],[0,295,1000,410],[-295,0,410,180],[295,0,410,180]]){
    const m=new T.Mesh(new T.PlaneGeometry(w,h).rotateX(-Math.PI/2),material)
    m.position.set(x,0,z)
    root.add(m)
  }
  const mirror=new T.PerspectiveCamera(),projection=new T.Matrix4()
  const reflection=new T.WebGLRenderTarget(768,432,{depthBuffer:true})
  const wake=new T.Vector3(),heading=new T.Vector2()
  const waterMat=new T.ShaderMaterial({
    uniforms:{...state,mirror:{value:reflection.texture},reflectionVP:{value:projection},wake:{value:wake},heading:{value:heading}},
    vertexShader:String.raw`
    varying vec3 wPos;
    void main(){
      wPos=(modelMatrix*vec4(position,1.)).xyz;
      gl_Position=projectionMatrix*viewMatrix*vec4(wPos,1.);
    }`,
    fragmentShader:common+String.raw`
    uniform sampler2D mirror;
    uniform mat4 reflectionVP;
    uniform vec3 wake;
    uniform vec2 heading;
    // 两层错位雨点，各自扩散成一大一小的同心波；像素跨过波峰时用导数软化。
    vec3 raindrop(vec2 p,float speed){
      vec3 rnd=texture2D(grain,(floor(p)+.5)/256.).rgb;
      float age=fract(time*speed+rnd.z);
      vec2 q=fract(p)-.5-(rnd.xy-.5)*.34;
      float d=length(q);
      float spread=d-(.183+.142*rnd.x)*sqrt(age);
      float width=clamp(.011+fwidth(d)*.6,.011,.059);
      float rim=1.-smoothstep(.0,width,abs(spread));
      float inner=1.-smoothstep(.0,width,abs(spread+.072));
      float gleam=.48+.46*abs(dot(q/max(.001,d),vec2(.714,.7)));
      return vec3(q/max(.001,d)*(rim-inner),(rim+.38*inner)*gleam)
             *smoothstep(.04,.13,age)*(1.-age)*(.42+.58*rnd.y);
    }
    void main() {
       vec2 p=wPos.xz;
       vec4 f=readField(p);
       float t=f.g;
       float spread=smoothstep(t-.27,t-.10,progress);
       float rise=smoothstep(t-.07,t+.08,progress);
       if(f.r>1.5) discard;
       vec2 a=vec2(time*.23,time*.43);
       vec2 q=vec2(p.x*.984-p.y*.178,p.y*.984+p.x*.178);
       vec2 vel=texture2D(grain,(q*vec2(.85,2.3)+a*1.7)/256.).rg-.5;
       vel+=.44*(texture2D(grain,(q*vec2(2.45,10.8)-a*2.6)/256.).gb-.5);
       vec2 offset=p-wake.xz;
       float ring=length(offset);
       float along=dot(offset,heading),across=dot(offset,vec2(heading.y,-heading.x));
       // 艇首分水，两侧拖出逐渐消散的雁尾波。转舟或停桨时自动收束。
       float trailing=clamp(along+1.82,0.,18.);
       float wing=abs(across)-.28-.29*trailing;
       float amplitude=wake.y*smoothstep(-2.2,-.4,along)*(1.-smoothstep(1.,9.,along));
       float fold=(wing-.13*sin(trailing*1.7)+.12*vel.r)*13.-time*3.4;
       float ripple=amplitude*exp(-abs(wing)*1.75)*sin(fold);
       vel+=vec2(sign(across),.74)*ripple*.42;
       vel+=sin(ring*10.-time*3.1)*exp(-ring*.62)*.125;
       vec3 rain=vec3(0.);
       if(season==1.&&paper<.99){
         rain=(raindrop(p*1.36,1.05)+raindrop(q*1.94+14.,1.62))*(1.-smoothstep(9.,24.,distance(wPos,cameraPosition)));
         rain*=smoothstep(.34,.83,f.b);
         vel+=.73*rain.xy;
       }
       float deep=smoothstep(.0,4.,-f.r);
       float n=fb(p*1.15+vel*.44+a*.23);
       vec3 color=mix(vec3(.041,.179,.153),vec3(.016,.15,.17),deep)*(.74+.74*n);
       color=mix(color,mix(vec3(.1,.257,.192),vec3(.002,.04,.052),deep),paper);
       color*=mix(1.,.43,night);
       vec3 eye=normalize(cameraPosition-wPos);
       float fres=pow(1.-max(eye.y,0.),3.);
       if(paper<.999){
         vec4 proj=reflectionVP*vec4(wPos,1.);
         vec2 uv=.5+.5*proj.xy/max(.0001,proj.w);
         uv+=vel*vec2(.009,.035)*(.95-.58*eye.y);
         vec3 refl=texture2D(mirror,clamp(uv,.002,.998)).rgb;
         float warm=smoothstep(.043,.37,refl.r-refl.b);
         float broken=noise(q*vec2(1.15,22.)+a*1.85);
         color=mix(color,refl*mix(vec3(.54,.65,.69),vec3(1.3,1.12,.88),warm)*(.77+.37*n),
                   min(.93,.38+.43*fres+.31*warm)*(1.-paper));
         color+=vec3(.36,.167,.032)*warm*smoothstep(.55,.76,broken);
       }
       float strips=fb(q*vec2(1.6,9.2)+vel*.7+a);
       color+=vec3(.33,.66,.56)*smoothstep(.73,.9,strips)*(.3+.8*deep);
       float glint=dot(normalize(vec3(vel.x*.36,1.,vel.y*.44)),normalize(eye+vec3(-.58,.42,-.7)));
       color+=vec3(1.,.74,.43)*pow(max(0.,glint),190.)*(1.-night)*2.8;
       color+=vec3(.88,.89,.694)*(1.-smoothstep(.06,.42,abs(f.r+.2+.28*vel.y)))*(.11+.38*n)*(1.-.7*night);
       float crest=smoothstep(.23,.92,ripple+.15*vel.r)*smoothstep(.21,.74,n);
       color+=vec3(.53,.72,.65)*crest;
       color*=1.-.62*(1.-smoothstep(.52,1.08,abs(across)))*(1.-smoothstep(1.47,2.56,abs(along)));
       color*=.65+.35*smoothstep(.0,1.08,-f.r);
       color*=.82+.18*f.b;
       if(season==1.)color=color*vec3(.63,.95,.987)+vec3(.29,.51,.52)*rain.z*(1.-night*.68);
       if(season==2.)color*=vec3(1.286,1.,.804);
       if(season==3.){
         color*=vec3(.813,.993,1.263);
         float ice=1.-smoothstep(.02,.4,-f.r+(n-.5)*.83);
         color=mix(color,vec3(.584,.75,.88)*(1.-night*.64),ice*.69);
       }
       vec3 fresh=mix(vec3(.91,.81,.637)*(.925+.13*n),vec3(.012,.023,.026)*(.4+n),spread);
       gl_FragColor=vec4(mix(fresh,color,rise),1.);
       #include <colorspace_fragment>
    }`
  })
  const water=new T.Mesh(new T.PlaneGeometry(size,size).rotateX(-Math.PI/2),waterMat)
  water.position.y=sea
  root.add(water)
  const look=new T.Vector3()
  function reflect(renderer,scene,camera){
    if(state.paper.value>.998||camera.position.y<sea+.03)return
    const h=Math.round(Math.min(660,renderer.domElement.height*.58,1040/camera.aspect)),w=Math.max(1,Math.round(h*camera.aspect))
    if(reflection.width!==w||reflection.height!==h)reflection.setSize(w,h)
    mirror.position.copy(camera.position)
    mirror.position.y=2*sea-camera.position.y
    camera.getWorldDirection(look)
    look.y*=-1
    mirror.lookAt(look.add(mirror.position))
    mirror.projectionMatrix.copy(camera.projectionMatrix)
    mirror.updateMatrixWorld()
    projection.multiplyMatrices(mirror.projectionMatrix,mirror.matrixWorldInverse)
    const renderTarget=renderer.getRenderTarget()
    root.visible=false
    renderer.setRenderTarget(reflection)
    renderer.render(scene,mirror)
    renderer.setRenderTarget(renderTarget)
    root.visible=true
  }
  return {root,reflect,wake,heading,dispose(){reflection.dispose();f.dispose();cloth.dispose();root.traverse(m=>m.geometry?.dispose());material.dispose();waterMat.dispose()}}
}
