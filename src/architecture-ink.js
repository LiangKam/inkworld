import * as THREE from 'three'

// 砖石和木纹共用图集。按真实方向画瓦垄和窗棂，让建筑转身后细节仍附着在表面。
export const INK = {
  white: 0, lime: 1, wood: 2, roof: 3,
  block: 4, rock: 5, door: 6, mural: 7,
  lattice: 8, trellis: 9, lamp: 10, tile: 11, masonry: 12,
  rail: 13, blossom: 14, tea: 15, wine: 16, ink: 17, opera: 18, silk: 19, moon: 20,
  shop: 21, vault: 22, silkLamp: 23, ivy: 24
}
export const cells = 5

let atlas
export function inkAtlas() {
  if (atlas || typeof document === 'undefined') return atlas ?? null
  const canvas = document.createElement('canvas')
  const size = 384
  canvas.width = canvas.height = size * cells
  const c = canvas.getContext('2d')
  c.fillStyle = 'white'
  c.fillRect(0, 0, canvas.width, canvas.height)
  let seed = 739
  const rand = () => ((seed = Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296
  function box(x, y, w, h, fill) {
    c.fillStyle = fill
    c.fillRect(x, y, w, h)
  }
  function line(x, y, x1, y1, width, stroke) {
    c.beginPath()
    c.moveTo(x, y)
    c.lineTo(x1, y1)
    c.lineWidth = width
    c.strokeStyle = stroke
    c.stroke()
  }
  function dot(x,y,r,fill) {
    c.beginPath()
    c.arc(x,y,r,0,Math.PI*2)
    c.fillStyle=fill
    c.fill()
  }
  function frame(x,y,w,h,width,stroke) {
    c.lineWidth=width
    c.strokeStyle=stroke
    c.strokeRect(x,y,w,h)
  }
  function glow(x,y,r,color) {
    const grad=c.createRadialGradient(x,y,0,x,y,r)
    grad.addColorStop(0,color)
    grad.addColorStop(1,'rgba(255,175,60,0)')
    box(0,0,size,size,grad)
  }
  function fade(stops) {
    const grad = c.createLinearGradient(0,0,0,size)
    stops.forEach(([t, v]) => grad.addColorStop(t, v))
    box(0, 0, size, size, grad)
  }
  function cell(id, paint) {
    c.save()
    c.translate((id % cells) * size, Math.floor(id / cells) * size)
    c.beginPath()
    c.rect(0, 0, size, size)
    c.clip()
    paint()
    c.restore()
  }
  function paper() {
    fade([[0,'#645f5e'],[.17,'#dcd5c9'],[.46,'#fffdfa'],[.85,'#f8f6f3'],[1,'#a49f94']])
    for (let i = 0; i < 350; i++) {
      const x = rand()*size, y = rand()*size
      c.fillStyle = i%2 ? '#58463311' : '#ffffff22'
      c.beginPath()
      c.ellipse(x, y, 3+rand()*10, 4+rand()*19, rand(), 0, 7)
      c.fill()
    }
    for (let i = 0; i < 500; i++) {
      const x = rand()*size, y = rand()*size
      line(x, y, x+rand()*8, y+rand()*5, .8, '#45393420')
    }
    for(let i=0;i<25;i++) {
      let x=rand()*size,y=rand()<.55?rand()*94:size-rand()*64
      for(let j=0;j<15;j++) {
        const nx=x+(rand()-.5)*16,ny=y+rand()*8-3
        line(x,y,nx,ny,.7,'#5d544d74')
        line(x,y-1,nx,ny-1,1,'#ffffff81')
        x=nx;y=ny
      }
    }
  }
  cell(INK.lime, paper)
  cell(INK.wood, () => {
    box(0, 0, size, size, '#d7c7bd')
    for (let i = 0; i < 650; i++) {
      const x = rand()*size, y = rand()*size - 170
      line(x, y, x+rand()*4, y+45+rand()*170, rand()*3, i%3 ? '#2f150d19' : '#ffffff29')
    }
  })
  function tiles(n, m) {
    const step = size/n, dy = size/m
    box(0,0,size,size,'#646369')
    for (let i=0; i<n; i++) {
      const x = i*step, g = c.createLinearGradient(x, 0, x+step, 0)
      ;['#333a46','#939599','#e0edf9','#8eacc2','#444950','#667797','#7e8a97','#474950'].forEach((v, j) => g.addColorStop(j/7, v))
      box(x, 0, step, size, g)
      for (let j=0; j<m; j++) {
        const y = j*dy+rand()*1.2
        box(x, y, step, dy, 'rgba(8,17,32,'+rand()*.34+')')
        box(x, y, step, dy*.1, '#070c1aa4')
        line(x,y+dy*.09,x+step*.7,y+dy*.123,1.3,'#ffeec251')
      }
    }
  }
  cell(INK.roof, () => tiles(26, 13))
  cell(INK.tile, () => tiles(10, 7))
  cell(INK.rock, () => {
    fade([[0,'#f4f7ff'],[.04,'#e1e0df'],[.8,'#c7c8ce'],[1,'#837f77']])
    for (let i=0; i<1400; i++) {
      const x = rand()*size, y = rand()*size
      line(x,y,x+rand()*18,y+rand()*15,rand()*7, i%2 ? '#3e463721' : '#fffaef22')
    }
  })
  function masonry(cols,rows) {
    const w=size/cols,h=size/rows
    box(0,0,size,size,'#3e4341')
    for(let j=0;j<rows;j++) {
      for(let x=-rand()*w;x<size;){
        const width=w*(.59+rand()*.84),y=j*h
        box(x+.23,y+.85,width-.46,h-1.58,`hsl(${190+rand()*50},${rand()*9}%,${59+rand()*34}%)`)
        line(x+.5,y+1,x+width-1,y+1.5,1.6,'#fffef279')
        line(x+.5,y+h-2,x+width-1,y+h-1.5,2,'#1e25328b')
        for(let k=0;k<24;k++) {
          const a=x+rand()*w*.86, b=y+rand()*h*.87
          line(a,b,a+w*.13,b+h*.08,rand()*5,k%4?'#29334033':'#faf3e642')
        }
        x+=width
      }
    }
    fade([[0,'#121a207a'],[.2,'#16202c12'],[.4,'#17253600'],[.68,'#35473e1a'],[.95,'#12251dd1'],[1,'#051a17d1']])
  }
  cell(INK.block,()=>masonry(8,4))
  cell(INK.masonry,()=>masonry(24,15))
  cell(INK.door, () => {
    for (let i=0;i<10;i++) {
      const x=i*38.4
      box(x,0,38.4,size,`hsl(29,24%,${56+rand()*22}%)`)
      box(x,0,3,size,'#3e312c')
      box(x+3,0,2,size,'#d3c7b7')
    }
    for(let j=0;j<280;j++) {
      const x=rand()*size, y=rand()*size
      line(x,y,x+rand()*2,y+rand()*124,rand()*5,'#332b1b26')
    }
  })
  cell(INK.mural, () => {
    paper()
    // 山墙上的淡墨画，两层山影叠印，留出檐下的白墙。
    for (let j=0; j<3; j++) {
      let drift=0
      c.beginPath()
      c.moveTo(0,size)
      for(let x=0;x<=size;x+=2) {
        drift = drift*.83+(rand()-.5)*13
        const y=292+j*52+Math.sin(x*.02+j*2)*52+Math.sin(x*.042+j*1.2)*23+drift
        c.lineTo(x,y)
      }
      c.lineTo(size,size)
      c.closePath()
      c.fillStyle=['#404d5526','#142c3835','#06152561'][j]
      c.fill()
    }
  })
  for (const id of [INK.lattice,INK.trellis,INK.blossom]) cell(id, () => {
    fade([[0,'#64281a'],[.2,'#df8137'],[.5,'#ffc75e'],[.64,'#ffe39b'],[1,'#b55313']])
    glow(128+rand()*124,220,175,'#fffbd3f6')
    const dark='#241719'
    if(id===INK.blossom) {
      // 月洞窗内的梅花棂，横竖窗骨到花心收笔。
      for(let i=0;i<8;i++) {
        c.save()
        c.translate(192,192); c.rotate(i*Math.PI/4)
        for(const x of [-24,24]) line(x,100,x,280,7,dark)
        c.beginPath()
        c.arc(0,72,33,-.28,Math.PI+.28)
        c.lineWidth=9;c.strokeStyle=dark;c.stroke()
        c.restore()
      }
      for(let i=0;i<8;i++){
        const a=2*Math.PI*i/8,b=a+Math.PI/4
        line(152*Math.cos(a)+192,152*Math.sin(a)+192,152*Math.cos(b)+192,152*Math.sin(b)+192,7,dark)
      }
      return
    }
    // 外框、冰裂窗芯与回字格。直接画入纹理以控制一条街的顶点总数。
    for(let i=0;i<4;i++) {
      const x=i*96
      if (i===2) box(x,0,96,size,'#462e1928')
      box(x,0,11,size,dark)
      box(x+11,0,2,size,'#98572a')
      box(x+49,0,5,92,dark)
      box(x+49,size-92,5,92,dark)
      for(const y of [16,312]) {
        frame(x+25,y,52,55,6,dark)
        frame(x+37,y+12,28,31,5,dark)
      }
      if (id===INK.lattice) {
        for(let j=0;j<2;j++) {
          const y=100+j*108
          line(x+8,y+43,x+56,y,6,dark)
          line(x+56,y,x+96,y+43,6,dark)
          line(x+8,y+43,x+56,y+106,6,dark)
          line(x+56,y+106,x+96,y+43,6,dark)
        }
      } else {
        box(x+24,88,4,208,dark)
        box(x+77,88,4,208,dark)
        for(const y of [132,246]) box(x+10,y,86,6,dark)
      }
    }
    for (const y of [0,28,78,88,288,298,350,374]) box(0,y,size,7,dark)
  })
  for(const id of [INK.lamp,INK.silkLamp]) cell(id, () => {
    if(id===INK.silkLamp)fade([[0,'#660a0a'],[.26,'#e3280e'],[.53,'#ff8e2b'],[.85,'#d32105'],[1,'#680809']])
    else fade([[0,'#9b3018'],[.13,'#ff961c'],[.56,'#fff9c8'],[.86,'#ffb23b'],[1,'#bc4213']])
    for (let i = 0; i < size; i+=12) box(0,i,size,2,'#9e381d42')
    for (let i = 0; i < size; i+=48) box(i,0,4,size,'#79290e6b')
    function twig(x,y,len,a) {
      const x1=x+len*Math.cos(a),y1=y+len*Math.sin(a)
      line(x,y,x1,y1,len*.08,'#70290ede')
      if (len>24) {
        twig(x1,y1,len*.72,a-.55)
        twig(x1,y1,len*.66,a+.61)
      } else {
        for(let j=0;j<5;j++) {
          c.beginPath()
          c.arc(x1+6*Math.cos(j*1.257),y1+6*Math.sin(j*1.257),5,0,7)
          c.fillStyle='#c43112de'
          c.fill()
        }
      }
    }
    twig(0,278,97,-.58)
    twig(371,166,89,3.4)
  })
  cell(INK.rail,()=>{
    c.clearRect(0,0,size,size)
    // 镂空栏杆用裁切纹理，主梁柱与扶手仍然有独立的空间厚度。
    const bar=(x,y,w,h)=>{
      box(x,y,w,h,'#644c41')
      box(x,y,w,4,'#e0c196')
      box(x+2,y,3,h,'#ccb09a')
    }
    for(const y of [12,338])bar(0,y,384,34)
    for(let i=0;i<4;i++){
      const x=i*96
      bar(x+5,36,17,310)
      bar(x+47,45,10,76);bar(x+47,266,10,73)
      frame(x+19,116,83,152,14,'#866354')
      frame(x+37,153,46,78,8,'#dab988')
    }
  })
  ;['茶','酒','墨','戲','錦','月'].forEach((text,i)=>cell(INK.tea+i,()=>{
    fade([[0,'#764223'],[.18,'#3a2119'],[.8,'#231312'],[1,'#61391f']])
    frame(15,15,354,354,7,'#bd7436')
    frame(29,29,326,326,3,'#eeb863')
    for(const x of [29,308])for(const y of [29,308])frame(x,y,47,47,4,'#f2c168')
    c.fillStyle='#ffd77e'
    c.font='bold 242px KaiTi, "STKaiti", "Noto Serif SC", serif'
    c.textAlign='center'
    c.textBaseline='middle'
    c.fillText(text,192,201)
    frame(290,276,25,32,6,'#c6431c')
  }))
  cell(INK.shop,()=>{
    // 半掩的门扇后是灯火照亮的里间，架上茶罐有疏有密。
    fade([[0,'#381613'],[.56,'#c45723'],[.86,'#6e301b'],[1,'#2c1a18']])
    glow(182,173,209,'#ffefac')
    glow(216,204,165,'#ffffd5')
    for(let i=0;i<6;i++)box(15+i*69,18,5,356,'#42211e6a')
    for(let j=0;j<3;j++) {
      const y=158+j*78
      for(let i=0;i<9;i++) {
        if(rand()<.3||(j===0&&i>1&&i<8))continue
        const x=27+40*i, h=18+rand()*26
        const shade=rand()<.5?'#6b341b':'#422218'
        box(x-6,y-h*1.2,12,h,shade)
        c.beginPath()
        c.ellipse(x,y-h*.5,11+rand()*5,h*.58,0,0,7)
        c.fillStyle=shade;c.fill()
        box(x-9,y-h*1.2,18,4,'#311617')
        line(x+10,y-h*.82,x+13,y-h*.55,3,'#ffb857aa')
      }
      if(j!==0)box(0,y,size,11,'#382018')
    }
    for(const y of [28,63,342])box(0,y,size,12,'#2f1a14')
  })
  cell(INK.vault,()=>{
    masonry(28,5)
    // 整座桥腹展开到同一张纹理上，只有灯笼附近的石块接到暖光。
    fade([[0,'#1126308a'],[.25,'#12232ac9'],[.55,'#101c22dc'],[.78,'#10222bc5'],[1,'#12282e8d']])
    for(const x of [26,85,299,358]){
      c.save()
      c.translate(x,0)
      c.scale(.43,1)
      const w=x<40||x>340?99:76
      for(const y of [24,361]){
        const halo=c.createRadialGradient(0,y,0,0,y,w)
        halo.addColorStop(0,'#ffe29bef')
        halo.addColorStop(.22,'#ffd079ca')
        halo.addColorStop(.54,'#f18d348a')
        halo.addColorStop(1,'#d5682200')
        box(-w,y-w,w*2,w*2,halo)
      }
      c.restore()
    }
    for(let i=0;i<=28;i++){
      const x=4+i*376/28
      let prev=0
      while(prev<size){
        const y=prev+rand()*70+49
        line(x,prev,x+.2,y,.43+rand()*.95,'#141718ab')
        line(x+.81,prev,x+.7,y,rand()*.53,'#fff1cd8f')
        line(x,y,x+13.5,y+rand()*6-3,rand()*1.62,'#1820228f')
        box(x,prev,13,y-prev,'rgba(19,21,24,'+rand()*.23+')')
        prev=y
      }
    }
  })
  cell(INK.ivy,()=>{
    c.clearRect(0,0,size,size)
    // 藤条末梢疏落，底色透明，避免沿桥拱出现矩形边。
    for(let j=0;j<7;j++){
      let x=185+(rand()-.5)*95,y=11
      const tilt=(j-3)*5.6
      for(let k=0;k<16-Math.abs(j-3)*2;k++) {
        const nx=x+tilt+rand()*18-9,ny=y+22
        line(x,y,nx,ny,5-.2*k,'#4c4427')
        c.save()
        c.translate(nx,ny)
        c.rotate((k%2?1:-1)*(.45+rand()*.7))
        const scale=.9+rand()*.55-.024*k
        c.scale(scale,scale)
        c.beginPath()
        c.moveTo(0,0); c.quadraticCurveTo(-27,-7,-13,22)
        c.lineTo(-17,33); c.lineTo(-8,30); c.lineTo(0,45)
        c.lineTo(8,30); c.lineTo(17,33); c.lineTo(13,22)
        c.quadraticCurveTo(27,-7,0,0)
        c.fillStyle=['#63853c','#476732','#528141','#324321','#81974e'][Math.floor(rand()*5)]
        c.fill()
        line(0,3,0,35,2,'#c3c47680')
        c.restore()
        if(rand()<.114) {
          for(let l=0;l<5;l++) dot(x+Math.cos(l*1.257)*10,y+Math.sin(l*1.257)*10,7,'#fff5d4')
          dot(x,y,6,'#ffaa14')
        }
        x=nx;y=ny
      }
    }
  })
  const pixel = c.getImageData(0,0,canvas.width,canvas.height)
  for (let i=0; i<pixel.data.length; i+=4) {
    const r=(rand()-.5)*18
    for (let j=0;j<3;j++) pixel.data[i+j]+=r
  }
  c.putImageData(pixel,0,0)
  atlas=new THREE.CanvasTexture(canvas)
  atlas.colorSpace=THREE.SRGBColorSpace
  atlas.anisotropy=4
  return atlas
}
