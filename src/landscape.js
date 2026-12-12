import * as THREE from 'three'
export { makeTree } from './landscape-trees.js'

const tau = Math.PI * 2
const { cos, sin, exp } = Math
const clamp = n => Math.max(0,Math.min(1,n))

// 共用可平铺的纹理。四个通道分别存放大尺度晕染、分形云、细纸纹和随机点。
function washTexture(rand) {
  const size = 256
  const pixels = new Uint8Array(size*size*4)
  const grid = Float32Array.from({length:size*size},rand)
  function noise(x,y,n) {
    const p = x*n/size, q = y*n/size
    let i = Math.floor(p), j = Math.floor(q)
    const s = p-i, t = q-j
    const u = s*s*(3-2*s), v = t*t*(3-2*t)
    const left = i, right = (i+1)%n
    const bottom = j*n, top = (j+1)%n*n
    return (1-v)*((1-u)*grid[bottom+left]+u*grid[bottom+right])
      + v*((1-u)*grid[top+left]+u*grid[top+right])
  }
  for (let y=0; y<size; y++) for(let x=0; x<size; x++) {
    const i = (x+y*size)*4
    const low = noise(x,y,8)
    const fine = .54*noise(x,y,64)+.3*noise(x,y,128)+.16*grid[i/4]
    pixels[i] = low*255
    pixels[i+1] = (.38*low+.27*noise(x,y,16)+.19*noise(x,y,32)+.16*fine)*255
    pixels[i+2] = fine*255
    pixels[i+3] = grid[i/4]*255
  }
  const texture = new THREE.DataTexture(pixels,size,size,THREE.RGBAFormat)
  texture.generateMipmaps = true
  texture.minFilter = THREE.LinearMipmapLinearFilter
  texture.magFilter = THREE.LinearFilter
  texture.wrapS = texture.wrapT = THREE.RepeatWrapping
  texture.needsUpdate = true
  return texture
}

// 从视线向平面投影云纹，不用经纬度展开，昂首和回望时没有接缝。
const common = `
uniform sampler2D wash;
uniform float hour, clock;
varying vec3 world;
const vec3 sun = vec3(-.57977, .41983, -.69972);
vec3 mistTint(float facing){
  return mix(mix(vec3(.80,.835,.81),vec3(1.,.846,.653),facing),
             mix(vec3(.41,.592,.68),vec3(.82,.824,.70),facing),hour);
}
vec4 inkColor(vec3 display, float alpha) {
  return vec4(pow(max(display,vec3(.001)),vec3(2.2)),alpha);
}
`
const vertex = `
varying vec3 world;
void main(){
  world=(modelMatrix*vec4(position,1.)).xyz;
  gl_Position=projectionMatrix*viewMatrix*vec4(world,1.);
}`
const sky = common + `
void main(){
  vec3 d=normalize(world-cameraPosition);
  float up=max(d.y,0.);
  float glow=max(0.,dot(d,sun));
  float r=length(d-sun);
  float day=1.-hour;
  vec2 p=d.xz/(.31+up)*vec2(.38,.31)+vec2(.0033*clock,.37);
  vec4 swirl=texture2D(wash,p*.52);
  vec4 clouds=texture2D(wash,p+swirl.gb*.105);
  vec4 fine=texture2D(wash,p*3.27+vec2(-.006*clock,swirl.g*.18));
  float n=.53*clouds.g+.31*swirl.g+.16*fine.g;
  vec3 horizon=mix(vec3(1.,.864,.696),vec3(.623,.743,.794),hour);
  vec3 zenith=mix(vec3(.21,.56,.635),vec3(.043,.15,.29),hour);
  vec3 col=mix(horizon,zenith,1.-exp(-up*3.62));
  float broken=smoothstep(.43,.59,n)*smoothstep(.03,.28,up);
  vec3 amber=mix(vec3(.985,.865,.69),vec3(.985,.741,.514),pow(glow,5.));
  vec3 cloud=mix(mix(amber,vec3(.463,.584,.595),smoothstep(.49,.72,n)),mix(vec3(.435,.644,.755),vec3(.176,.33,.45),smoothstep(.51,.68,n)),hour);
  float rim=smoothstep(.44,.515,n)*(1.-smoothstep(.51,.568,n));
  col=mix(col,cloud+vec3(.148,.117,.083)*rim,broken*.94);
  col+=vec3(.032,.03,.028)*smoothstep(.1,.35,up)*(clouds.b+fine.b-1.);
  // 夜色里保留一小片余晖，月盘在高空薄云后。
  col+=mix(vec3(.52,.28,.093),vec3(.26,.116,.04),hour)*pow(glow,7.);
  col+=mix(vec3(1.,.67,.22),vec3(.32,.144,.065),hour)*exp(-r*8.);
  col+=vec3(1.,.9,.68)*day*(1.-smoothstep(.033,.035,r));
  vec3 moon=normalize(vec3(.25,.55,-.832));
  float m=length(d-moon);
  col+=vec3(.8,.92,1.)*hour*(.32*exp(-m*14.)+(1.-smoothstep(.038,.04,m))*.895);
  if(hour>.025 && up>.11) {
    vec2 c=(d.xz/(.44+up))*67.;
    vec4 seed=texture2D(wash,(floor(c)+.5)/256.);
    float star=1.-smoothstep(.012,.087,length(fract(c)-(.15+.7*seed.rb)));
    col+=hour*vec3(.9,.98,1.)*star*step(.951,seed.a)*(1.-broken*.9)
         *smoothstep(.11,.34,up)*(.74+.26*sin(clock*1.56+seed.g*90.));
  }
  gl_FragColor=inkColor(col,1.);
  #include <colorspace_fragment>
}`

const rockVertex = `
attribute vec3 relief;
varying vec3 world, vNormalWorld, crag;
varying vec2 brush;
void main() {
  world=(modelMatrix*vec4(position,1.)).xyz;
  vNormalWorld=mat3(modelMatrix)*normal;
  crag=relief;
  brush=uv;
  gl_Position=projectionMatrix*viewMatrix*vec4(world,1.);
}`

const rock = common + `
varying vec3 vNormalWorld, crag;
varying vec2 brush;
void main(){
  vec3 ray=world-cameraPosition;
  float distanceToEye=length(ray);
  vec3 viewDir=ray/distanceToEye;
  vec3 n=normalize(vNormalWorld);
  if(!gl_FrontFacing)n=-n;
  float towardSun=max(0.,dot(viewDir,sun));
  float sunStrength=pow(towardSun,6.);
  float y=crag.x;
  vec4 stroke=texture2D(wash,brush);
  vec4 split=texture2D(wash,brush*vec2(4.4,1.4)+stroke.gg*.24);
  vec4 grain=texture2D(wash,brush*vec2(6.9,4.7)+stroke.gr*.13);
  float brushTilt=stroke.g*.76+split.b*.24;
  float ridge=crag.y*.72+.28*brushTilt;
  float light=clamp(.39+.58*dot(n,sun)+.21*n.y+.22*(stroke.g-.5),.0,1.);
  float edge=pow(1.-min(abs(dot(n,viewDir)),1.),2.6);
  // 山脊石青，陡崖露赭，两种底色在断续的斧劈皴上叠加。
  vec3 jade=mix(vec3(.036,.165,.19),vec3(.16,.599,.531),light);
  vec3 stone=mix(vec3(.254,.323,.307),vec3(.914,.743,.504),light);
  float bare=smoothstep(.46,.74,stroke.g+.15*split.g+.13*(1.-n.y)-.28*y);
  vec3 col=mix(jade,stone,bare);
  col+=vec3(.083,.21,.19)*(ridge-.53);
  float washLine=(1.-smoothstep(.027,.081,abs(split.g-.47)))*smoothstep(.32,.71,stroke.g);
  float crack=1.-smoothstep(.0,.035,abs(split.g-.535));
  float vein=1.-smoothstep(.0,.046,abs(stroke.g-.385));
  col*=1.-.34*washLine-.33*edge-.26*(1.-ridge)-.18*crack-.29*vein;
  col+=vec3(.145,.107,.089)*(grain.b+grain.g-1.);
  col+=vec3(.884,.663,.302)*smoothstep(.71,.82,grain.g)*smoothstep(.52,.82,ridge)*(.3+light);
  float moss=smoothstep(.47,.84,n.y+.32*grain.g)*smoothstep(.41,.74,stroke.g+split.g*.24);
  col=mix(col,vec3(.1,.235,.188)*(.7+.55*light),moss*.82);
  if(crag.z>.5) col=vec3(.024,.1,.08)*(.77+.62*stroke.g);
  float low=1.-smoothstep(0.,.39,y);
  col=mix(col,col*vec3(.39,.823,.99)+vec3(.003,.037,.098),hour);
  float air=1.-exp(-max(0.,distanceToEye-58.)*.00235);
  float haze=clamp(.018+.89*air+.38*low+.06*(grain.g-.5)+.18*sunStrength,0.,.94);
  col=mix(col,mistTint(sunStrength),haze);
  col+=vec3(1.,.622,.226)*pow(towardSun,16.)*(.066+.098*edge)*(1.-hour*.64);
  gl_FragColor=inkColor(col,1.);
  #include <colorspace_fragment>
}`

const clouds = common + `
uniform float height, span;
void main(){
  vec3 ray=normalize(world-cameraPosition);
  vec2 v=world.xz*.0017;
  float h=(world.y-height)/span;
  vec4 flow=texture2D(wash,v+vec2(clock*.001,0.));
  // 水平以圆周法向展开，纵向缩放噪声半径，避免侧面观察时云带塌缩成直线。
  vec2 p=v*2.85+normalize(v)*h*.083+vec2(clock*.0016,0.)+flow.gr*.13;
  vec4 eddy=texture2D(wash,p);
  vec4 tiny=texture2D(wash,p*3.24+eddy.gg*.18-vec2(.004*clock,0.));
  float cloud=.54*eddy.g+.25*tiny.g+.21*flow.g;
  float curve=h+1.74*(flow.r-.5)+.6*(eddy.g-.5);
  float opacity=smoothstep(.256,.67,cloud-.221*abs(curve))
    *(1.-smoothstep(1.05,1.91,abs(h)));
  vec3 col=mix(vec3(.976,.937,.866),vec3(.718,.84,.89),hour);
  float light=pow(max(0.,dot(ray,sun)),5.);
  col+=vec3(.11,.049,-.043)*light;
  col*=1.+.14*(tiny.g-.45)+.068*clamp(curve,-1.,1.);
  gl_FragColor=inkColor(col,opacity*.82);
  #include <colorspace_fragment>
}`

// 沿山体曲面取锚点，少量三角面勾出松枝和伞状树冠。
function mountains(rand) {
  const xyz=[], st=[], relief=[], faces=[]
  const vertex = (x,y,z,u,v,t,r,tree=0)=>{
    xyz.push(x,y,z)
    st.push(u,v)
    relief.push(t,r,tree)
    return xyz.length/3-1
  }
  function pine(x,y,z,theta,size) {
    const c=cos(theta)*size, s=sin(theta)*size, lean=rand()*.68-.34
    function dot(u,v) {
      return vertex(x+c*(u+v*lean),y+v*size,z+s*(u+v*lean),x*.04+u*.16,z*.04+v*.09,.92,0,1)
    }
    faces.push(dot(-.052,-.21),dot(.052,-.21),dot(0,.98))
    for(let j=0;j<3;j++){
      const u=sin(73*x+z*12+j*17)
      const a=(j===0 ? -.27 : j===1 ? .24 : 0)+.06*u
      const b=.39+j*.21+.05*u,width=.25+.19*rand()
      const left=dot(a-width,b-.087*u),right=dot(a+width,b+.045*u),top=dot(a+.09*u,b+.20)
      const arch=dot(a-width*.51,b+.14),mid=dot(a-.08*u,b-.073)
      const tip=dot(a+width*.53,b+.142+.082*u)
      const lowLeft=dot(a-.66*width,b-.13*u-.055),lowRight=dot(a+.53*width,b-.107+.038*u)
      const tuft=dot(a-.28*width,b+.12+.036*u)
      faces.push(left,lowLeft,arch, arch,lowLeft,mid, arch,mid,tuft, tuft,mid,top,
        top,mid,tip, tip,mid,lowRight, tip,lowRight,right, left,dot(a-width*.78,b+.156-.052*u),arch)
      if (j<2) faces.push(dot(0,b-.2),dot(0,b-.12),mid)
    }
  }
  // 不同山峰独立偏斜、扭转，各条沟壑在相邻高度间相接。
  function cliff(a,dist,w,d,height,parts,rows,hasPines) {
    const x0=sin(a)*dist, z0=-cos(a)*dist
    const lean=(rand()-.5)*.78, cut=rand()*tau, bell=1.5+rand()*3.5
    const shoulder=.5+rand()*.35, skew=rand()-.5
    const ledge=t=>.09*Math.tanh((shoulder-t)*27)+.038*Math.tanh((.36-t)*67)
    const start=xyz.length/3, anchors=[]
    for(let j=0;j<=rows;j++) {
      const t=1-Math.pow(1-j/rows,1.48)
      const radius=Math.pow(Math.max(.0001,1-Math.pow(t,bell)),.52+.38*skew)*(1-.47*Math.sqrt(t)+ledge(t)*.91)
      for(let i=0;i<parts;i++){
        const phi=tau*i/parts
        const theta=phi+skew*t
        const folds=.15*sin(4.*phi+cut+.78*t)+.101*sin(8*phi-2*cut+t)+.106*sin(11*phi-t*3.)
        const r=radius*(1+folds+.171*rand())
        const x=(r*cos(theta)+t*lean+sin(t*5)*.071)*w
        const z=r*sin(theta)*d
        const y=-8+(height+8)*(t+radius*(.233*sin(theta*2+cut)+.103*sin(5*theta-cut)+.129*rand())*t)
        const X=x0+x*cos(a)-z*sin(a), Z=z0+x*sin(a)+z*cos(a)
        const id=vertex(X,y,Z,(x-t*w*lean+z*.31+cut*25)*.016,(y+27*skew)*.0055,t,.54+folds*1.7)
        if(j){
          const u=start+j*parts+(i+1)%parts
          faces.push(id-parts,id,u,u,u-parts,id-parts)
        }
        if(hasPines && t>.66 && t<.998 && rand()<.062 && sin(theta)>-.3) {
          anchors.push([X,y,Z,a,2+rand()*3.1])
        }
      }
    }
    const cap=start+rows*parts
    for(let i=1;i<parts-1;i++) faces.push(cap,cap+i+1,cap+i)
    for(const p of anchors) pine(...p)
  }
  const arc=384, tiers=10
  // 连续近岸山麓挡住世界边缘，疏密起伏的树线分出前后景。
  for(let j=0;j<=tiers;j++){
    for(let i=0;i<arc;i++){
      const a=i*tau/arc,t=j/tiers
      const d=112+t*54
      const h=13+6*sin(a*6)+3*sin(17*a)+2*cos(42*a)+1.5*rand()
      const y=-5+(h+5)*Math.pow(sin(t*Math.PI),.81)+t*sin(i*.52+j*1.4)
      const x=sin(a)*d,z=-cos(a)*d
      const id=vertex(x,y,z,x*.019,z*.015,.238+t*.52,.66)
      if(j){
        const u=j*arc+(i+1)%arc
        faces.push(id-arc,u-arc,id,id,u-arc,u)
      }
    }
  }
  for(let i=0;i<arc;i++) {
    const idx=3*(arc*(3+Math.floor(rand()*3))+i)
    if(rand()>.32) pine(...xyz.slice(idx,idx+3),tau*i/arc,.93+rand()*3.6)
  }
  for(let band=0;band<3;band++) {
    const count=[15,21,27][band]
    const radius=[184,311,489][band]
    const span=tau*radius/count
    for(let i=0;i<count;i++){
      const a=tau*(i+rand()*.48)/count
      const dist=radius*(.967+rand()*.1)
      const open=1-.72*exp(-12*(1-cos(a+.69)))
      const amp=clamp(.55+.24*sin(a*3+1.4*band)+.13*cos(a*8)+.52*(rand()-.5))
      const shape=.91+.12*sin(a*4.42+band)+.065*cos(a*7.37+.41)
      const h=([22,65,110][band]+[73,125,192][band]*amp)*open*shape
      const w=span*(.42+rand()*.38),depth=span*(.26+rand()*.21)
      cliff(a,dist,w,depth,h,band===0?28:20,band===0?19:14,band<2)
      for(let k=0;k<2;k++) {
        const th=a+(k===0?-.37:.32)*span/dist
        cliff(th,dist-depth*.58,w*(.32+.38*rand()),depth*.56,h*(.38+.52*rand()),16,10,band===0)
      }
    }
  }
  const geometry=new THREE.BufferGeometry()
  geometry.setAttribute('position',new THREE.Float32BufferAttribute(xyz,3))
  geometry.setAttribute('uv',new THREE.Float32BufferAttribute(st,2))
  geometry.setAttribute('relief',new THREE.Float32BufferAttribute(relief,3))
  geometry.setIndex(faces)
  geometry.computeVertexNormals()
  return geometry
}

export function makeLandscape() {
  let seed=26157
  const rand=()=> (seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296
  const root = new THREE.Group()
  root.name='青绿远山'
  const uniforms={wash:{value:washTexture(rand)}, hour:{value:0}, clock:{value:0}}
  const skyMesh = new THREE.Mesh(new THREE.SphereGeometry(870,42,24),new THREE.ShaderMaterial({
    vertexShader:vertex,fragmentShader:sky,uniforms,side:THREE.BackSide,depthWrite:false
  }))
  skyMesh.frustumCulled=false
  skyMesh.renderOrder=1000
  const hills = new THREE.Mesh(mountains(rand),new THREE.ShaderMaterial({
    vertexShader:rockVertex,fragmentShader:rock,uniforms,side:THREE.DoubleSide
  }))
  root.add(skyMesh,hills)
  // 云雾切过山腰，镜头移动时可以观察到各层之间的视差。
  for(const [radius,height,span] of [[134,11,12],[176,26,16],[274,56,24],[409,116,37]]) {
    const ribbon = new THREE.Mesh(new THREE.CylinderGeometry(radius,radius,4*span,96,1,true),
      new THREE.ShaderMaterial({vertexShader:vertex,fragmentShader:clouds,
        uniforms:{...uniforms,height:{value:height},span:{value:span}},
        transparent:true,depthWrite:false,side:THREE.BackSide}))
    ribbon.position.y=height
    ribbon.renderOrder=-radius
    root.add(ribbon)
  }
  return {root,update(time,camera,night=0){
    uniforms.clock.value=time
    uniforms.hour.value=night
    skyMesh.position.copy(camera.position)
  }}
}
