import * as THREE from 'three'

// 砖石和木纹共用图集。按真实方向画瓦垄和窗棂，让建筑转身后细节仍附着在表面。
export const INK = {
  white: 0, lime: 1, wood: 2, roof: 3,
  block: 4, rock: 5, door: 6, mural: 7,
  lattice: 8, trellis: 9, lamp: 10, tile: 11, masonry: 12
}

let atlas
export function inkAtlas() {
  if (atlas || typeof document === 'undefined') return atlas ?? null
  const canvas = document.createElement('canvas')
  const size = 384
  canvas.width = canvas.height = size * 4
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
  function fade(stops) {
    const grad = c.createLinearGradient(0,0,0,size)
    stops.forEach(([t, v]) => grad.addColorStop(t, v))
    box(0, 0, size, size, grad)
  }
  function cell(id, paint) {
    c.save()
    c.translate((id % 4) * size, Math.floor(id / 4) * size)
    c.beginPath()
    c.rect(0, 0, size, size)
    c.clip()
    paint()
    c.restore()
  }
  function paper() {
    fade([[0,'#6d6257'],[.17,'#dbccb6'],[.46,'#fff8ee'],[.85,'#f8f1e6'],[1,'#b2a99d']])
    for (let i = 0; i < 350; i++) {
      const x = rand()*size, y = rand()*size
      c.fillStyle = i%2 ? '#58463308' : '#ffffff0c'
      c.beginPath()
      c.ellipse(x, y, 3+rand()*10, 4+rand()*19, rand(), 0, 7)
      c.fill()
    }
    for (let i = 0; i < 500; i++) {
      const x = rand()*size, y = rand()*size
      line(x, y, x+rand()*8, y+rand()*5, .8, '#45393420')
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
      ;['#494a50','#a49f96','#ddd9d0','#a1abb1','#595d62','#737b83','#8d9093','#5e6669'].forEach((v, j) => g.addColorStop(j/7, v))
      box(x, 0, step, size, g)
      for (let j=0; j<m; j++) {
        const y = j*dy+rand()*1.2
        box(x, y, step, dy, 'rgba(19,27,32,'+rand()*.18+')')
        box(x, y, step, dy*.1, '#10161962')
        box(x, y+dy*.1, step*.7, 1.3, '#fffff824')
      }
    }
  }
  cell(INK.roof, () => tiles(26, 13))
  cell(INK.tile, () => tiles(10, 7))
  cell(INK.rock, () => {
    fade([[0,'#fff8e9'],[.04,'#e1e0d9'],[.9,'#cfcbc3'],[1,'#99938b']])
    for (let i=0; i<1400; i++) {
      const x = rand()*size, y = rand()*size
      line(x,y,x+rand()*18,y+rand()*15,rand()*7, i%2 ? '#3e463721' : '#fffaef22')
    }
  })
  function masonry(cols,rows) {
    const w=size/cols,h=size/rows
    box(0,0,size,size,'#615c51')
    for(let j=0;j<rows;j++) {
      for(let i=-1;i<cols;i++) {
        const x=i*w+(j%2)*w/2, y=j*h
        box(x+.45,y+1,w-.9,h-2,`hsl(${35+rand()*10},7%,${62+rand()*27}%)`)
        box(x+.45,y+1,w-1,1.2,'#fffef263')
        box(x+.45,y+h-3,w-1,2,'#332b1b48')
        for(let k=0;k<9;k++) {
          const a=x+rand()*w*.86, b=y+rand()*h*.87
          line(a,b,a+w*.13,b+h*.08,rand()*3,'#4b483622')
        }
      }
    }
  }
  cell(INK.block,()=>masonry(8,4))
  cell(INK.masonry,()=>masonry(19,12))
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
  for (const id of [INK.lattice,INK.trellis]) cell(id, () => {
    fade([[0,'#86371e'],[.2,'#ef883c'],[.5,'#ffca66'],[.64,'#ffe194'],[1,'#cc621c']])
    const dark='#301b15'
    // 外框、冰裂窗芯与回字格。直接画入纹理以控制一条街的顶点总数。
    for(let i=0;i<4;i++) {
      const x=i*96
      if (i===2) box(x,0,96,size,'#462e1928')
      box(x,0,11,size,dark)
      box(x+11,0,2,size,'#98572a')
      box(x+49,0,5,92,dark)
      box(x+49,size-92,5,92,dark)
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
  cell(INK.lamp, () => {
    fade([[0,'#9b3018'],[.13,'#ff961c'],[.56,'#fff9c8'],[.86,'#ffb23b'],[1,'#bc4213']])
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
