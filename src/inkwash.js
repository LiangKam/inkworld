import * as T from 'three'
import {seedRandom} from './map.js'

// 纸纤维与渗墨强度分通道存储。只生成一次，不用帧随机数，静止时纸纹不会闪动。
function fibres(){
  const n=512,rng=seedRandom(3012)
  const bytes=new Uint8Array(n*n*4),random=Float32Array.from({length:n*n},rng)
  const noise=(x,y)=>random[(x&511)+((y&511)<<9)]
  for(let y=0;y<n;y++)for(let x=0;x<n;x++){
    const j=(y*n+x)*4
    let grain=0
    for(let k=-5;k<6;k++)grain+=noise(x+k,y+Math.floor(k*.35))/11
    bytes[j]=noise(x,y)*255
    bytes[j+1]=255*Math.max(0,Math.min(1,(grain-.5)*2.7+.5))
    bytes[j+2]=noise(x+147,y+86)*255
    bytes[j+3]=255
  }
  const tex=new T.DataTexture(bytes,n,n)
  tex.wrapS=tex.wrapT=T.RepeatWrapping
  tex.generateMipmaps=true
  tex.minFilter=T.LinearMipmapLinearFilter
  tex.magFilter=T.LinearFilter
  tex.needsUpdate=true
  return tex
}
const vertexShader=`
varying vec2 uv0;
void main(){
  uv0=position.xy*.5+.5;
  gl_Position=vec4(position.xy,0.,1.);
}`
const fragmentShader=`
varying vec2 uv0;
uniform sampler2D art,depth,grain;
uniform vec2 pixel;
uniform float paper,night,season;
float grey(vec3 col){return dot(col,vec3(.263,.619,.118));}
vec3 sampleInk(vec2 uv){return sqrt(max(texture2D(art,uv).rgb,vec3(0.)));}
void main(){
  vec2 pp=gl_FragCoord.xy;
  vec3 dry=texture2D(grain,pp/512.).rgb;
  vec3 pool=texture2D(grain,pp/2390.).rgb;
  float soft=texture2D(grain,pp/11723.).g;
  float noise=.43*dry.g+.22*pool.r+.35*soft;
  float screenScale=clamp(1./pixel.y/872.,.83,1.65);
  float dist=.12/max(.00001,1.-texture2D(depth,uv0).r);
  float haze=smoothstep(7.,75.,dist)*(1.-paper);
  // 抖动轮廓而保留整块色面的稳定。取四个方向的明暗与深度，给物体分界落墨。
  vec2 stepSize=pixel*screenScale;
  vec2 uv=uv0+stepSize*((pool.rb-.5)*.92+(dry.rb-.5)*.27)*(.94-paper*.7);
  vec2 ex=vec2(stepSize.x,0.)*(.74+noise*.87);
  vec2 ey=vec2(0.,stepSize.y)*(.64+noise*.68);
  vec3 a=sampleInk(uv+ex),b=sampleInk(uv-ex),c=sampleInk(uv+ey),d=sampleInk(uv-ey);
  vec3 cur=sampleInk(uv),local=(a+b+c+d)*.25;
  vec2 grad=vec2(grey(a-b),grey(c-d));
  float slope=length(grad);
  float edge=smoothstep(.086,.51,slope);
  float zmin=min(min(texture2D(depth,uv+ex).r,texture2D(depth,uv-ex).r),
                 min(texture2D(depth,uv+ey).r,texture2D(depth,uv-ey).r));
  float border=smoothstep(.054,.38,(1.-zmin)*dist/.12-1.);
  // 顺着明暗边缘晕开相邻色，木窗、瓦脊等细线保留干笔的飞白。
  vec2 tip=vec2(-grad.y,grad.x)/max(.05,slope);
  vec2 brush=stepSize*(tip*1.8+(pool.gb-.5)*2.);
  vec3 wash=(sampleInk(uv+brush)+sampleInk(uv-brush))*.5;
  vec3 color=mix(cur,mix(local,wash,.44),.22+.23*edge+.07*haze);
  float y=grey(color);
  float tint=clamp(.026*(dry.r-.5)+.08*(noise-.5),-.05,.05);
  float v=clamp(y*1.16-.022+tint,0.,1.);
  v=mix(v,y+tint*.55,smoothstep(60.,125.,dist));
  v+=.015*sin(v*35.+(noise-.5)*1.2);
  vec3 rice=mix(vec3(1.,.98,.921),vec3(.723,.813,.85),smoothstep(.28,1.,night));
  vec3 dark=vec3(.021,.035,.043);
  vec3 pale=mix(vec3(.465,.559,.554),vec3(.247,.376,.424),night);
  // 季节只改变底墨、树色与纸面冷暖，不给灯笼和伞面整体叠滤色。
  if(season==1.){
    pale*=vec3(.57,.948,.97);
    rice*=vec3(.799,.954,1.);
  }else if(season==2.){
    pale*=vec3(1.146,.911,.757);
    rice*=vec3(1.05,.952,.801);
  }else if(season==3.){
    pale*=vec3(.927,1.,1.211);
    rice*=vec3(.933,1.,1.155);
  }
  vec3 ink=mix(dark,pale,pow(smoothstep(.0,.56,v),.78));
  ink=mix(ink,rice,smoothstep(.405,.978,v));
  float accent=smoothstep(.095,.36,color.r-max(color.g,color.b)*.92)*smoothstep(.17,.61,color.r);
  float amber=smoothstep(.13,.43,color.r-color.b)*smoothstep(.45,.82,color.r);
  float gold=max(accent,amber);
  vec3 pigment=mix(ink,color,.215+.14*night);
  if(season==1.)pigment=mix(pigment,color,.46*smoothstep(.018,.272,color.g-color.r));
  if(season==2.)pigment=mix(pigment,color,.33*smoothstep(.07,.32,color.r-color.b));
  pigment=mix(pigment,color*vec3(1.,.99,.963),.61*smoothstep(76.,161.,dist));
  pigment=mix(pigment,color*vec3(1.15,1.04,.95),gold*.94);
  float stroke=max(edge*.55,border*.68)*smoothstep(.17,.72,noise+.085);
  stroke*=1.-.93*smoothstep(18.,106.,dist);
  pigment=mix(pigment,dark,stroke*(1.-.59*gold));
  // 在灯笼附近留一圈琥珀光，窗外和纸上空白不泛黄。
  vec3 avg=textureLod(art,uv,4.).rgb;
  float lamp=smoothstep(.04,.29,avg.r-avg.b)*smoothstep(.11,.86,avg.r);
  pigment+=vec3(.205,.113,.032)*lamp*(1.18-color.r*.41);
  pigment+=vec3(.045,.04,.032)*(dry.r-.5)*(.36+.58*v);
  float vignette=smoothstep(.23,.775,length(uv0-.5));
  pigment*=1.-.14*vignette;
  vec3 map=mix(cur,local,.125)*1.013+.012+(dry.r-.5)*.026;
  map=mix(map,ink,.64*(1.-smoothstep(.46,.83,y))*(1.-gold));
  gl_FragColor=vec4(mix(pigment,map,paper),1.);
}`

// 主画面只绘一次，后续在同一张颜色与深度图上完成纸纹、墨线和灯晕。
export function makeInkwash(renderer,state){
  const target=new T.WebGLRenderTarget(1,1,{
    colorSpace:T.SRGBColorSpace,
    depthTexture:new T.DepthTexture(1,1,T.UnsignedIntType),
    generateMipmaps:true,minFilter:T.LinearMipmapLinearFilter
  })
  const pixel=new T.Vector2(),size=new T.Vector2()
  const pass=new T.Mesh(new T.PlaneGeometry(2,2),new T.ShaderMaterial({
    vertexShader,fragmentShader,
    uniforms:{art:{value:target.texture},depth:{value:target.depthTexture},grain:{value:fibres()},pixel:{value:pixel},night:state.night,paper:state.paper,season:state.season},
    depthTest:false,depthWrite:false
  }))
  pass.frustumCulled=false
  const camera2=new T.Camera()
  return function render(scene,camera){
    renderer.getDrawingBufferSize(size)
    if(target.width!==size.x||target.height!==size.y){
      target.setSize(size.x,size.y)
      pixel.set(1/size.x,1/size.y)
    }
    renderer.setRenderTarget(target)
    renderer.render(scene,camera)
    renderer.setRenderTarget(null)
    renderer.render(pass,camera2)
  }
}
