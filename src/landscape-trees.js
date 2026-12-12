import * as THREE from 'three'

const V = THREE.Vector3
const TAU = Math.PI * 2
const hue = hex => new THREE.Color(hex)
const move = (p, angle, r, dy) => new V(p.x + r * Math.cos(angle), p.y + dy, p.z + r * Math.sin(angle))

// 一棵树合成一个顶点着色的网格，树皮、枝条和枝叶可以随整批实例渲染。
export function makeTree(variant = 0) {
  let seed = 93825 + 3171 * variant
  const kind = variant % 3
  const rand = () => (seed = Math.imul(seed, 1664525) + 1013904223 >>> 0) / 4294967296
  const group = new THREE.Group()
  const points = [], rgb = [], indices = []
  const vertex = (p, color, shade = 1) => {
    points.push(p.x, p.y, p.z)
    rgb.push(color.r * shade, color.g * shade, color.b * shade)
    return points.length / 3 - 1
  }
  function quad(a, b, c, d) { indices.push(a, b, c, c, d, a) }

  // 保持环与环的基向量一致，弯枝转折处不会扭成蝴蝶结。
  const bark = hue([0x644b2d, 0x482931, 0x533829][kind])
  function branch(path, radii, sides = 3) {
    if (radii[0] >= .09) {
      // 主干和粗枝的转折保留顿挫，但不露出锯齿状的直角。
      path = new THREE.CatmullRomCurve3(path).getPoints(2*(path.length-1))
      radii = path.map((_,i) => i % 2 ? .5*(radii[i>>1]+radii[1+(i>>1)]) : radii[i>>1])
    }
    let side = new V(.87, -.27, -.21).normalize()
    const stripes = Array.from({length:sides}, () => .66 + .66 * rand())
    for (let j = 0; j < path.length; j++) {
      const tangent = new V().subVectors(path[Math.min(path.length - 1, j + 1)], path[Math.max(0, j - 1)]).normalize()
      const up = new V().crossVectors(tangent, side).normalize()
      side = new V().crossVectors(up, tangent)
      const ring = points.length / 3
      for (let i = 0; i < sides; i++) {
        const a = TAU * i / sides
        const r = radii[j] * (.87 + rand() * .24)
        const p = path[j].clone().addScaledVector(side, r*Math.cos(a)).addScaledVector(up, r*Math.sin(a))
        vertex(p, bark, stripes[i] * (p.y < 0 ? .4 : .93))
        if (j) {
          const u = ring + i, v = ring + (i + 1) % sides
          quad(u - sides, v - sides, v, u)
        }
      }
    }
  }

  const pine = kind === 2
  const trunk = pine
    ? [[0,-.12,0],[.13,.66,.12],[.67,1.49,.01],[.51,2.25,-.14],[.95,2.93,-.16],[.93,3.59,.16],[1.4,4,.15],[1.59,4.41,.41],[1.97,4.78,.42]]
    : [[0,-.12,0],[-.17,.52,.11],[.13,1.35,.08],[.27,2.01,-.08],[.15,2.82,.2],[-.07,3.33,.25],[-.14,4.03,-.12],[.2,4.68,-.09],[.28,5.2,.02]]
  const stem = trunk.map(a => new V(...a))
  branch(stem, [.38,.24,.195,.17,.137,.108,.08,.052,.016], 7)
  for (let i = 0; i < 6; i++) {
    const a = i * TAU / 6
    branch([move(stem[1],a,.07,-.13), move(stem[0],a,.33,.2), move(stem[0],a,.58 + .28 * rand(),.07)], [.136,.097,.019])
  }

  // 叶面有中脊和微卷的末梢，受光时保持舒展的柳丝形状。
  function willowSpray(base, angle, height) {
    const greens = [0x6e8d2b,0x9dad39,0xc0bf44,0xd6cd57]
    const leaf = hue(greens[Math.floor(rand()*greens.length)])
    const length = Math.max(.95, Math.min(base.y - .52, height))
    const mid = move(base, angle, .18, length * -.38)
    const end = move(base, angle+.22, .44, -length)
    branch([base, mid, end], [.018,.012,.003])
    const leaves = 11
    for (let i = 0; i < leaves; i++) {
      const t = i / leaves
      const dir = angle + (i % 2 ? 1.08 : -1.08) + rand() * .84 - .42
      const factor = .92 - .55*t + rand()*.41
      const root = t < .38 ? base.clone().lerp(mid,t/.38) : mid.clone().lerp(end,(t-.38)/.62)
      const bend = move(root,dir,.136*factor,-.134*factor)
      const a = vertex(root,leaf,.47)
      const b = vertex(move(bend,dir+1.57,.061*factor,.02),leaf,.88+.37*rand())
      const c = vertex(move(bend,dir,.039*factor,-.395*factor),leaf,1.36)
      const d = vertex(move(bend,dir-1.57,.06*factor,-.01),leaf,.69+.25*rand())
      quad(a,b,c,d)
    }
  }
  if (kind === 0) {
    for (let i = 0; i < 12; i++) {
      const a = i*2.4 + .37*rand()
      const origin = stem[3 + Math.floor(i*.42)]
      const radius = 1.71 + .48*rand() - .08*i
      const tip = move(origin, a, radius, 1.04 + rand()*.31)
      const crown = move(origin, a, radius*.65, 1.33 + rand()*.48)
      branch([origin,move(origin,a+.25,.43,.68),crown,tip], [.096,.066,.037,.013])
      const strand = 1.7 + rand()*1.01
      for (let k = 0; k < 5; k++) {
        const u = a + .49*(k-2)
        const arch = move(crown,u,.51+rand()*.34,rand()*.42)
        const start = move(arch,u,.27,-.46)
        const shoulder = crown.clone().lerp(arch,.58)
        shoulder.y += .092
        const bend = arch.clone().lerp(start,.34)
        bend.y += .056
        branch([crown,shoulder,arch,bend,start],[.025,.018,.014,.011,.008])
        const tone = hue(0x9da736)
        for (let j = -1; j <= 1; j++) {
          const a = u+j*.53
          const mid = move(shoulder,a,.186,.09)
          quad(vertex(shoulder,tone,.47), vertex(move(mid,a+1.57,.087,0),tone,1.24),
            vertex(move(arch,a,.2,-.22),tone,.89),vertex(move(mid,a-1.57,.08,.04),tone,1.46))
        }
        willowSpray(start,u,strand*(.74+.54*rand()))
        if (k%2===0) willowSpray(arch,u+.18,.78+.5*rand())
      }
    }
  } else {
    // 松冠水平伸展，枫冠分成错开的火红小簇，内深外浅。
    const palette = pine ? [0x153d35,0x265644,0x376548,0x779541] : [0x991320,0xc92216,0xf54118,0xef691f]
    function crown(center, angle, radius) {
      const scale = pine ? .29 : .59
      const tone = hue(palette[Math.floor(rand()*3)])
      const top = vertex(move(center,0,0,radius*scale),tone,1.08)
      const bottom = vertex(move(center,0,0,-radius*scale*.31),tone,.38)
      const sides = 6
      const ring = points.length/3
      for (let j=0; j<sides; j++) {
        const a=j*TAU/sides
        vertex(move(center,a,radius*(.52+.28*rand()),(rand()-.42)*radius*scale*.52),tone,.55+rand()*.41)
        const curr = ring+j, next = ring + (j+1)%sides
        indices.push(top,next,curr,bottom,curr,next)
      }
      for (let i = 0; i < 21; i++) {
        const a = angle + i*2.4
        const f = Math.sqrt(rand())
        const p = move(center,a,radius*f,radius*scale*(.79-1.13*f+.48*rand()))
        const shade = hue(palette[Math.min(3, Math.floor(rand()*2.85+(1-f)*1.55))])
        const b = a + rand() - .5
        const size = (.154 + .19*rand()) * radius / .54
        const tipUp = pine ? .19 : rand() * 1.2 - .9
        const v = vertex(p,shade,.62)
        for(let j = 0; j<5; j++) {
          const edge = j % 2 === 0
          const q = move(p,b+(j-2)*.49,size*(edge ? 1 : .62),size*(tipUp+(edge ? rand()*.37 : -.02)))
          const index = vertex(q,shade,edge ? 1.09+rand()*.42 : .67)
          if (j) indices.push(v,index,index-1)
        }
      }
    }
    for (let i = 0; i < 12; i++) {
      const u = i/11
      const a = pine && i===0 ? Math.PI : i*2.4 + .41*rand()
      const origin = stem[3 + Math.floor(5*u)]
      const spread = pine ? 2.05*(1-u)+.17 : 1.77+.4*rand()-Math.pow(u,2)*1.21
      const length = pine && i===0 ? 2.5 : spread
      const elbow = move(origin,a+.22,length*.55,pine ? -.08 : .76)
      const end = move(elbow,a-.14,length*.45,pine ? .29 : .54)
      branch([origin,elbow,move(end,a,-.14,-.26),end],[.11-u*.066,.073-u*.044,.039,.022])
      for (let j = 0; j < 4; j++) {
        const split = a + (j-1.52)*1.15
        const pos = move(end,split,.18+rand()*.41,rand()*(pine?.28:.83))
        const r = pine ? .48 + .39*rand() : .44 + .34*rand()
        branch([j === 3 ? elbow : end,move(pos,split,-.16,-.12),pos],[.042,.026,.016])
        crown(pos,split,r)
      }
    }
  }
  const geometry = new THREE.BufferGeometry()
  geometry.setAttribute('position',new THREE.Float32BufferAttribute(points,3))
  geometry.setAttribute('color',new THREE.Float32BufferAttribute(rgb,3))
  geometry.setIndex(indices)
  if(kind !== 0) geometry.scale(.9, 1, .9)
  geometry.computeVertexNormals()
  geometry.computeBoundingSphere()
  const mesh = new THREE.Mesh(geometry,new THREE.MeshLambertMaterial({vertexColors:true,side:THREE.DoubleSide}))
  mesh.name = ['Willow','Maple','Pine'][kind]
  group.add(mesh)
  return group
}
