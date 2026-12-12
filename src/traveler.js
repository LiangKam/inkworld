import * as THREE from 'three'

const { sin, cos, PI, abs, pow, min, max } = Math
const tau = PI * 2
const V = (x, y, z) => new THREE.Vector3(x, y, z)
const clamp = n => max(0, min(1, n))
const rgb = new THREE.Color()
const gold = 0xd29a4d, jade = 0x68b19e, thread = 0xde3220, dark = 0x131a2d

function group(parent, name, x = 0, y = 0, z = 0) {
  const node = new THREE.Group()
  node.name = name
  node.position.set(x, y, z)
  parent?.add(node)
  return node
}

// 以运动部件为单位构造一张带顶点色的网格。数十根伞骨、舟板或发簪各自不增加绘制调用。
class Surface {
  p = []
  c = []
  t = []
  ix = []
  vertex(x, y, z, color, gain = 1, u = 0, v = 0) {
    rgb.set(color)
    this.p.push(x, y, z)
    this.c.push(rgb.r * gain, rgb.g * gain, rgb.b * gain)
    this.t.push(u, v)
  }
  grid(w, h, point) {
    const stride = w + 1
    for (let j = 0; j <= h; j++) for (let i = 0; i <= w; i++) {
      const k = this.p.length / 3
      point(i / w, j / h, i, j)
      if (i && j) this.ix.push(k - stride - 1, k - stride, k, k - stride - 1, k, k - 1)
    }
  }
  // 从低到高的水平截面 [y, 半宽, 半厚, x偏移, z偏移]，正面朝 -Z。
  loft(color, rings, sides = 14, pleats = 0) {
    this.grid(sides, rings.length - 1, (u, v, i, j) => {
      const [y, a, b, x = 0, z = 0] = rings[j]
      const angle = u * tau
      const fold = pleats * sin(7 * angle - 1.4 * v)
      this.vertex(x + a * (1 + fold) * sin(angle), y, z + b * (1 + fold) * cos(angle),
        color, .83 + 1.6 * fold + .17 * v)
    })
  }
  oval(color, x, y, z, a, b, c, sides = 10) {
    this.grid(sides, Math.ceil(sides * .6), (u, v) => {
      this.vertex(x + a * sin(tau * u) * sin(PI * v), y - b * cos(PI * v), z + c * cos(tau * u) * sin(PI * v), color)
    })
  }
  // 沿折线路径平行传递截面，避免发束和伞柄扭结，可给每个顶点不同半径。
  line(color, radius, path, sides = 6) {
    const ps = path.map(p => V(...p))
    let normal, tangent
    this.grid(sides, ps.length - 1, (u, v, i, j) => {
      if (i === 0) {
        const dir = ps[min(ps.length - 1, j + 1)].clone().sub(ps[max(j - 1, 0)]).normalize()
        if (!normal) normal = abs(dir.x) > .85 ? V(0, 1, 0) : V(1, 0, 0)
        tangent = dir.clone().cross(normal).normalize()
        normal.crossVectors(tangent, dir)
      }
      const r = Array.isArray(radius) ? radius[j] : radius
      const p = ps[j].clone().addScaledVector(normal, r * cos(u * tau)).addScaledVector(tangent, r * sin(u * tau))
      this.vertex(p.x, p.y, p.z, color)
    })
  }
  triangle(a, b, c, color) {
    const id = this.p.length / 3
    this.vertex(...a, color)
    this.vertex(...b, color)
    this.vertex(...c, color)
    this.ix.push(id, id + 1, id + 2)
  }
  mesh(node, mat, name, casts = true) {
    const geometry = new THREE.BufferGeometry()
    geometry.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3))
    geometry.setAttribute('color', new THREE.Float32BufferAttribute(this.c, 3))
    if (mat.map) geometry.setAttribute('uv', new THREE.Float32BufferAttribute(this.t, 2))
    geometry.setIndex(this.ix)
    geometry.computeVertexNormals()
    const mesh = new THREE.Mesh(geometry, mat)
    mesh.name = name
    mesh.castShadow = casts
    mesh.receiveShadow = true
    node.add(mesh)
    return mesh
  }
}

const silk = () => new THREE.MeshStandardMaterial({
  roughness: .8, vertexColors: true, side: THREE.DoubleSide
})

// 同一粒随机种子使每次重建场景后伞面花枝和衣裾针脚保持相同。
function paint(draw) {
  if (typeof document === 'undefined') return null
  const paper = document.createElement('canvas')
  paper.width = paper.height = 512
  const ctx = paper.getContext('2d')
  let s = 1733
  const random = () => ((s = (Math.imul(s, 1664525) + 1013904223) >>> 0) / 4294967296)
  draw(ctx, random)
  for (let n = 0; n < 12000; n++) {
    ctx.fillStyle = random() < .5 ? '#38150816' : '#fff8cc12'
    ctx.fillRect(random() * 512, random() * 512, .4 + random(), random() * 3)
  }
  const map = new THREE.CanvasTexture(paper)
  map.colorSpace = THREE.SRGBColorSpace
  map.anisotropy = 4
  return map
}

// 梅枝从伞缘向内生长，特意留下大片朱色，俯瞰仍能找到小小的红伞。
function plum(c, rnd) {
  const g = c.createRadialGradient(256, 256, 0, 256, 256, 256)
  g.addColorStop(0, '#a11d16')
  g.addColorStop(.5, '#ed3221')
  g.addColorStop(.88, '#f04423')
  g.addColorStop(1, '#b31d15')
  c.fillStyle = g
  c.fillRect(0, 0, 512, 512)
  c.translate(256, 256)
  function branch(x, y, d, len, w, depth) {
    for (let i = 0; i < 6; i++) {
      d += rnd() * .98 - .49
      const nx = x + cos(d) * len, ny = y + sin(d) * len
      c.lineWidth = .3 + w * (1 - i * .14)
      c.strokeStyle = '#571829aa'
      c.beginPath()
      c.moveTo(x, y)
      c.lineTo(nx, ny)
      c.stroke()
      if (depth && i % 2 === 0) branch(nx, ny, d + (rnd() < .5 ? 1 : -1), len * .47, w * .42, depth - 1)
      if (!depth && rnd() > .63) {
        c.fillStyle = rnd() < .6 ? '#ffcb8bb0' : '#82182eb0'
        const k = rnd() * 2 + 1
        for (let j = 0; j < 5; j++) {
          c.beginPath()
          c.arc(nx + k * cos(j * tau / 5), ny + k * sin(j * tau / 5), k * .86, 0, tau)
          c.fill()
        }
        c.fillStyle = '#ffcb8b'
        c.fillRect(nx - 1, ny - 1, 2, 2)
      }
      x = nx
      y = ny
    }
  }
  for (const [rotation, size] of [[.55, 20], [3.15, 16], [4.63, 9]]) {
    c.rotate(rotation)
    branch(256, 0, PI + .34, size, 6, 2)
  }
  for (const r of [25, 230, 234, 247]) {
    c.beginPath()
    c.arc(0, 0, r, 0, tau)
    c.strokeStyle = '#f6c46f9c'
    c.lineWidth = r === 234 ? 1.8 : .8
    c.stroke()
  }
}

function mountainSilk(c, rnd) {
  const g = c.createLinearGradient(0, 0, 0, 512)
  g.addColorStop(0, '#111e34')
  g.addColorStop(.62, '#273f5c')
  g.addColorStop(1, '#18233c')
  c.fillStyle = g
  c.fillRect(0, 0, 512, 512)
  // 水墨刺绣：高低三层的山影、淡金色山脊和远行飞雁。
  for (let j = 0; j < 3; j++) {
    c.beginPath()
    c.moveTo(0, 512)
    for (let x = 0; x <= 512; x++) {
      const a = x * tau / 512
      const y = 454 + 15 * j - abs(34 * sin(a * 4 + j) + 27 * cos(8 * a + j) + 18 * sin(16 * a))
      c.lineTo(x, y + rnd() * 5)
    }
    c.lineTo(512, 512)
    c.fillStyle = ['#bbcfd96f', '#7998b0b0', '#213048cc'][j]
    c.strokeStyle = '#f9dfb498'
    c.lineWidth = .7
    c.fill()
    c.stroke()
  }
  for (let j = 0; j < 18; j++) {
    const x = rnd() * 512, y = 316 + rnd() * 83
    c.strokeStyle = '#ffe9baaf'
    c.lineWidth = 1.4
    c.beginPath()
    c.moveTo(x - 4, y - 3)
    c.lineTo(x, y)
    c.lineTo(x + 6, y - 6)
    c.stroke()
  }
  c.fillStyle = '#bf945b'
  c.fillRect(0, 503, 512, 1.9)
  c.fillRect(0, 509, 512, 1.1)
}

function parasol(parent, mat) {
  const stem = group(parent, '红梅油纸伞', .279, 1.275, -.238)
  const frame = new Surface()
  const bamboo = 0x743623
  const cap = .841, radius = .576, ribs = 28
  const y = f => cap - .071 * f - .148 * f * f
  const ray = (a, f, delta = 0) => [sin(a) * radius * f, y(f) + delta, cos(a) * radius * f]
  frame.line(bamboo, .011, [[0, -.147, 0], [0, cap + .026, 0]], 9)
  frame.line(0x3e2020, .017, [[0, -.162, 0], [0, -.046, 0]], 9)
  for (const h of [-.158, -.049, .586, .606, cap]) {
    frame.line(gold, h > .3 ? .026 : .019, [[0, h, 0], [0, h + .011, 0]], 9)
  }
  frame.oval(0x4e1f1a, 0, cap + .014, 0, .032, .022, .032)
  frame.oval(gold, 0, cap + .036, 0, .01, .012, .01)
  const edge = [], fan = new Surface()
  for (let i = 0; i < ribs; i++) {
    const a = i * tau / ribs
    frame.line(bamboo, .004, [0, .18, .4, .6, .8, 1.014].map(f => ray(a, f, -.004)), 4)
    frame.line(0x92542a, .0036, [[0, .59, 0], ray(a, .45, -.005)], 4)
    frame.line(gold, .0025, [ray(a, .18, -.008), ray(a + tau * 3 / ribs, .45, -.009)], 3)
    edge.push(ray(a, 1))
    fan.grid(4, 8, (u, v) => {
      const next = a + tau / ribs
      const sx = (1 - u) * sin(a) + u * sin(next)
      const sz = (1 - u) * cos(a) + u * cos(next)
      const shading = .71 + .37 * sin(u * PI)
      fan.vertex(radius * sx * v, y(v) - v * sin(u * PI) * .007, radius * sz * v,
        0xffffff, shading, .5 + .495 * sx * v, .5 + .495 * sz * v)
    })
  }
  frame.line(0x641e16, .0035, [...edge, edge[0]], 4)
  frame.mesh(stem, mat, '伞骨与铜扣')
  const map = paint(plum)
  const paper = new THREE.MeshStandardMaterial({
    color: map ? 0xffffff : 0xe72c18, map, vertexColors: true, side: THREE.DoubleSide,
    roughness: .87, emissiveMap: map, emissive: map ? 0xffffff : 0xe72c18, emissiveIntensity: .42
  })
  fan.mesh(stem, paper, '朱红伞面', false)
  return stem
}

function portrait(face) {
  const skin = 0xf5bf91, hair = 0x161627
  face.loft(skin, [
    [1.473, .025, .029, 0, -.042], [1.491, .058, .073, 0, -.026],
    [1.54, .084, .096, 0, -.013], [1.613, .089, .101, 0, -.009],
    [1.683, .073, .085], [1.706, .031, .039]
  ], 20)
  face.loft(0xeab18d, [[1.539, .014, .012, 0, -.102], [1.548, .012, .013, 0, -.108], [1.585, .004, .006, 0, -.105]], 9)
  face.line(0xa24545, [.001, .0032, .001], [[-.021, 1.518, -.102], [0, 1.516, -.105], [.021, 1.518, -.102]])
  for (const d of [-1, 1]) {
    face.oval(skin, d * .087, 1.558, .001, .014, .026, .01)
    face.oval(0xfce6cf, d * .036, 1.568, -.101, .017, .007, .004)
    face.oval(hair, d * .035, 1.569, -.105, .0074, .0074, .003)
    face.oval(0xffffff, d * .035 + .002, 1.571, -.108, .0018, .0018, .0014, 6)
    face.line(hair, [.0008, .0028, .002], [[d * .015, 1.567, -.109], [d * .035, 1.575, -.106], [d * .059, 1.575, -.09]])
    face.line(0x452a24, [.003, .004, .001], [[d * .018, 1.594, -.109], [d * .042, 1.597, -.1], [d * .065, 1.59, -.08]])
    face.line(hair, [.02, .013, .007, .001], [[d * .069, 1.642, -.058], [d * .079, 1.591, -.046],
      [d * .079, 1.532, -.054], [d * .076, 1.506, -.05]])
  }
  face.grid(32, 9, (u,v) => {
    const a = u * tau
    const end = 1.985 + .75 * cos(a) + .04 * sin(4 * a)
    const f = v * end
    face.vertex(.109 * sin(a) * sin(f), 1.594 + .137 * cos(f), .011 + .131 * cos(a) * sin(f),
      0x192036, .72 + .17 * sin(15 * a + f))
  })
  face.oval(hair, 0, 1.688, .083, .066, .069, .066, 14)
  face.oval(0x232235, 0, 1.717, .075, .058, .058, .053, 14)
  face.line(0x913827, .046, [[0, 1.657, .1], [0, 1.643, .107]], 14)
  face.line(gold, .004, [[-.122, 1.682, .1], [.126, 1.711, .083]])
  face.oval(jade, -.106, 1.684, .101, .017, .014, .016)
  for (let j = 0; j < 5; j++) {
    const a = j * tau / 5
    face.oval(0xeead69, -.086 + .017 * cos(a), 1.69 + .017 * sin(a), .117, .0105, .0105, .009, 6)
  }
}

function tunic(b) {
  b.loft(0x243f57, [[.905, .156, .117], [1.006, .119, .091], [1.126, .159, .112], [1.29, .173, .119],
    [1.382, .197, .103], [1.424, .146, .08], [1.458, .074, .071]], 29, .042)
  b.line(0xe4a682, .057, [[0, 1.422, 0], [0, 1.526, 0]], 15)
  b.loft(0x122235, [[1.401, .098, .096], [1.47, .072, .078]], 16)
  for (const d of [-1, 1]) {
    // 交领、滚边和腰封。
    const p = [[.055 * d, 1.46, -.053], [.076 * d, 1.417, -.084], [0, 1.30, -.12]]
    if (d === -1) p.push([.134, 1.12, -.069])
    b.line(0xccc5b6, .013, p)
    b.line(gold, .003, p.map(([x, y, z]) => [x + d * .009, y, z - .01]))
  }
  b.loft(0x342129, [[.969, .143, .113], [1.01, .137, .108], [1.043, .139, .109]], 20)
  b.loft(0x996241, [[.996, .144, .115], [1.016, .142, .115]], 22)
  b.oval(gold, 0, 1.006, -.117, .03, .022, .009)
  b.oval(jade, 0, 1.006, -.126, .018, .013, .006)
  b.line(0x573427, .018, [[.143, 1.404, -.02], [.108, 1.35, .094], [.036, 1.26, .12],
    [-.126, 1.064, .092], [-.174, .902, .073]])
  b.line(gold, .003, [[.105, 1.346, .115], [.028, 1.254, .141], [-.128, 1.065, .11]])
  b.loft(0x6b432b, [[.73, .081, .047, -.19, .059], [.756, .109, .061, -.191, .06],
    [.908, .093, .054, -.165, .057], [.925, .071, .046, -.158, .054]], 10)
  b.loft(0x85552d, [[.819, .115, .068, -.186, .062], [.91, .101, .057, -.16, .062], [.928, .021, .018, -.149, .061]], 12)
  b.oval(gold, -.193, .819, .132, .012, .013, .007)
  // 右手始终握住伞柄，宽袖向下垂落。
  b.loft(0x223c5a, [
    [.834, .016, .026, .249, -.082], [.863, .058, .101, .244, -.077],
    [1.051, .085, .14, .233, -.086], [1.178, .083, .134, .238, -.09],
    [1.267, .081, .091, .215, -.05], [1.371, .077, .085, .179, -.002], [1.411, .028, .029, .153, 0]
  ], 22, .072)
  b.line(0x314c65, [.085, .063, .063], [[.231, 1.087, -.011], [.258, 1.183, -.149], [.278, 1.236, -.215]], 12)
  b.line(0xb0a687, .065, [[.275, 1.221, -.2], [.278, 1.234, -.212]], 12)
  b.oval(0xf0b88c, .279, 1.268, -.237, .037, .05, .041)
  for (let i = 0; i < 4; i++) b.oval(0xf1b888, .267, 1.257 + .013 * i, -.266, .024, .008, .01, 6)
}

function robe(parent) {
  const cloth = new Surface()
  const layers = [
    [0, tau, 0xadbaca, .105, .202, .184],
    [-2.91, 2.91, 0xffffff, .138, .238, .215],
    [-1.09, .39, 0xc4d2dc, .245, .256, .237],
    [.11, 1.85, 0xc8d9e3, .204, .27, .25]
  ]
  const rig = []
  layers.forEach(([from, to, color, bottom, width, depth], layer) => {
    cloth.grid(layer < 2 ? 54 : 19, 12, (u, v) => {
      const d = 1 - v, angle = from + (to - from) * u + .12 * d
      const pleat = sin(12 * angle + 2 * v + layer) * .064 + sin(7 * angle + v) * .044
      const flare = d ** 1.35
      const x = sin(angle) * (.128 + .004 * layer + (width - .128) * flare) * (1 + pleat)
      const y = .992 - d * (.992 - bottom) + (.021 * cos(angle * 5 + layer) + .02 * pleat) * flare
      const z = cos(angle) * (.091 + .003 * layer + (depth - .091) * flare) * (1 + pleat) + .041 * flare
      cloth.vertex(x, y, z, color, 1 + pleat * 2.2, u, v)
      rig.push([x, y, z, d * d, cos(angle), sin(angle), layer, d ** 1.28])
    })
  })
  const mat = silk()
  mat.map = paint(mountainSilk)
  if (!mat.map) mat.color.setHex(0x243b59)
  const skirt = cloth.mesh(parent, mat, '江山云纹襦裙')
  const pos = skirt.geometry.attributes.position
  pos.setUsage(THREE.DynamicDrawUsage)
  // 每一圈共用同一套步幅相位，内裙在迈步侧向前撑开，背后两片外袍单独随风。
  return (t, left, right, stride) => {
    for (let i = 0; i < rig.length; i++) {
      const [x, y, z, hem, fore, side, layer, leg] = rig[i]
      const flutter = sin(3 * t + 7 * y + 3 * side + .42 * layer)
      const lift = layer > 1 ? 1.55 : 1
      const wave = flutter * (.033 + .049 * stride) * lift
      const push = max(0, (1 - side * .38) * left * fore, (1 + side * .38) * right * fore)
      pos.setXYZ(i, x + hem * (wave - .056 * lift) + leg * side * .033 * stride,
        y + hem * (.25 * wave + stride * .032 + push * .083),
        z + hem * (.027 * flutter + .057 * lift * stride) + leg * push * (fore > 0 ? .94 : -1.38))
    }
    pos.needsUpdate = true
    skirt.geometry.computeVertexNormals()
  }
}

function hairAndRibbon(node, mat) {
  const locks = new Surface()
  for (let i = -3; i <= 3; i++) {
    const off = i * .013
    locks.line(i % 2 ? 0x111523 : 0x202031, [.013, .024, .024, .019, .014, .002], [
      [off * .64, 0, 0], [off, -.087, .044], [off * 1.5, -.18, .068],
      [off * 1.4 - .022, -.33, .093], [off * 1.55 - .016, -.474, .08],
      [off - .053, -.62 + abs(i) * .042, .103]
    ], 7)
  }
  for (const d of [1, -1]) {
    locks.grid(2, 22, (u, v) => {
      const width = .033 * (1 - .62 * v)
      locks.vertex(-v * (d > 0 ? .32 : .234) + .019 * sin(9 * v) + (u - .5) * width,
        -v * (d > 0 ? .468 : .58) + .016 * cos(7 * v + d),
        .13 * v + .023 * sin(13 * v + d) + .037 * d * v + .014 * u,
        d > 0 ? 0x33506a : 0x142843, 1 + u * .26)
    })
  }
  locks.mesh(node, mat, '长发与飘带')
}

export function makeTraveler() {
  const root = group(null, '渡墨人')
  const torso = group(root, '身形')
  const mat = silk()
  const body = new Surface()
  tunic(body)
  body.mesh(torso, mat, '交领外袍')
  const head = group(torso, '面容')
  const face = new Surface()
  portrait(face)
  face.mesh(head, mat, '眉眼与发簪')
  const locks = group(head, '风', 0, 1.654, .093)
  hairAndRibbon(locks, mat)
  const umbrella = parasol(torso, mat)
  const dress = robe(root)
  const left = group(torso, '垂袖', -.179, 1.373, 0)
  const sleeve = new Surface()
  sleeve.loft(0x233b58, [[-.635, .041, .039, -.057, .025], [-.621, .108, .133, -.07, .009],
    [-.417, .091, .134, -.055, .014], [-.291, .079, .1, -.046, .038],
    [-.128, .066, .086, -.025, .014], [0, .076, .078], [.038, .023, .031, .016, 0]], 23, .075)
  sleeve.loft(0xa5865b, [[-.62, .11, .135, -.072, .008], [-.607, .111, .137, -.069, .009]], 23, .075)
  sleeve.oval(0xf2bd91, -.08, -.605, -.075, .036, .077, .033)
  sleeve.mesh(left, mat, '左袖')
  const pendant = group(torso, '玉佩', .1, .984, .09)
  const tassel = new Surface()
  tassel.line(gold, .003, [[0, 0, 0], [.049, -.07, .053], [.03, -.149, .087]])
  tassel.oval(gold, .03, -.15, .085, .025, .025, .015)
  tassel.oval(jade, .03, -.15, .098, .02, .02, .012)
  tassel.line(0x941e13, [.005, .01, .022], [[.03, -.166, .096], [.027, -.193, .124], [.009, -.414, .193]])
  for (let i = 0; i < 6; i++) {
    tassel.line(thread, [.004, .006, .004], [[.03, -.187, .114], [.02 + .005 * i, -.32, .159], [-.03 + i * .013, -.434 + .009 * sin(i), .201]], 4)
  }
  tassel.mesh(pendant, mat, '金线朱穗')
  const legs = [-1, 1].map(d => {
    const limb = group(root, '足', d * .074, .835, 0)
    const boot = new Surface()
    boot.loft(dark, [[-.782, .046, .057], [-.625, .055, .056], [-.56, .069, .067],
      [-.41, .074, .078], [-.21, .08, .092], [0, .07, .083]], 12)
    boot.loft(0x352424, [[-.833, .04, .098, 0, -.044], [-.81, .053, .122, 0, -.053],
      [-.77, .05, .117, 0, -.048], [-.725, .046, .063, 0, -.007]], 12)
    const pos = boot.mesh(limb, mat, '靴').geometry.attributes.position
    pos.setUsage(THREE.DynamicDrawUsage)
    const rest = pos.array.slice()
    // 着地阶段由真实行进距离推进鞋底；摆动时脚尖向下，着地前恢复水平。
    return (phase, pace, stride, length) => {
      const cycle = (phase / tau + (d === 1 ? .5 : 0)) % 1
      const support = .5 - .14 * clamp((pace - 2) / 3)
      const swing = max(0, (cycle - support) / (1 - support))
      const angle = swing * PI
      const foot = stride * length * (swing ? support * cos(angle) : cycle * 2 - support)
      const lift = stride * sin(angle) ** 2 * (.07 + .025 * pace)
      const tilt = -.59 * stride * sin(angle) * (.6 + .5 * cos(angle))
      const slope = sin(tilt), bend = cos(tilt)
      for (let i = 0; i < rest.length; i += 3) {
        const y = rest[i + 1], z = rest[i + 2]
        const nearFoot = clamp((-y - .63) / .13)
        const ankle = ((y + .78) * (bend - 1) - z * slope) * nearFoot
        pos.setY(i / 3, max(-.835, y + lift * clamp(-y / .74) + ankle))
        pos.setZ(i / 3, z + foot * clamp(-y / .735)
          + nearFoot * ((y + .78) * slope + z * (bend - 1))
          - .091 * stride * sin(angle) ** 2 * (1 - abs(y + .41) / .43))
      }
      pos.needsUpdate = true
      return foot
    }
  })
  let last, phase = 0, stride = 0
  function update(time, speed = 0) {
    const dt = max(0, min(.1, time - (last ?? time)))
    last = time
    const pace = min(6, abs(speed))
    stride += (clamp(pace / 3.2) - stride) * (1 - Math.exp(-dt * 10))
    const length = .67 + .083 * pace
    phase += dt * PI * pace / length
    const leftFoot = legs[0](phase, pace, stride, length)
    const rightFoot = legs[1](phase, pace, stride, length)
    const step = cos(phase + .2), bob = .027 * stride * sin(phase * 2 - 1.6)
    const breath = .006 * sin(2.65 * time)
    // 以腰封为俯身支点，避免加速时上衣与裙腰前后错开。
    torso.position.set(.023 * stride * cos(phase), breath + bob, sin(pace * .012))
    torso.rotation.set(-pace * .012, step * stride * .078, stride * .018 * cos(phase))
    head.rotation.y = -.72 * torso.rotation.y + .054 * sin(time * .95)
    left.rotation.x = step * stride * -.48 + .046 * sin(time * 1.71)
    locks.rotation.x = -.07 - .108 * stride + .028 * sin(3.1 * time)
    locks.rotation.z = -.058 + .072 * sin(time * 2.18)
    pendant.rotation.z = .073 * sin(time * 3.5) + stride * .146 * sin(phase - 1.5)
    umbrella.rotation.z = .196 + .021 * sin(time * 1.43) + .034 * stride * cos(phase)
    umbrella.rotation.x = .058 + .027 * sin(time * 1.94)
    umbrella.rotation.y = .13 * sin(time * .73)
    dress(time, leftFoot, rightFoot, stride)
  }
  update(0)
  return {root, update}
}

// 船艏朝 -Z。水线在 0，前甲板站位 (0, .19, -.91)，艉灯在 (.21, .98, 1.72)。
export function makeBoat() {
  const root = group(null, '乌篷船')
  const hull = new Surface()
  const tea = 0x482720, plank = 0x976139, reed = 0xcf9e62, tar = 0x232128
  const halfWidth = a => .711 * (1 - .963 * pow(abs(a), 2.83))
  const sheer = a => .21 * pow(abs(a), 4.32)
  // 纵向拼板，水线之上船舷逐层外张，首尾上翘。
  for (let j = 0; j < 5; j++) {
    hull.grid(40, 1, (u, v) => {
      const a = 2 * u - 1
      const w = halfWidth(a) * .94
      hull.vertex((.4 * (j + v) - 1) * w, .19 + .14 * pow(max(0, abs(a) * 2 - 1), 2),
        a * 4.5 / 2, j % 2 ? plank : 0x815334)
    })
  }
  for (const side of [-1, 1]) {
    const point = (a, f) => [
      side * halfWidth(a) * (.62 + .38 * pow(f, .59)), -.227 + .547 * f + sheer(a), a * 2.25
    ]
    for (let j = 0; j < 7; j++) {
      hull.grid(32, 1, (u, v) => {
        const a = 2 * u - 1
        hull.vertex(...point(a, (j + v) / 7), [tar, tar, tea, 0x714330, 0x35272a, 0x735039, tea][j])
      })
    }
    const along = Array.from({length: 29}, (_, i) => i / 14 - 1)
    for (const [height, radius, color] of [[1, .036, 0x382528], [1.053, .013, reed], [.795, .016, 0xb27f43]]) {
      hull.line(color, radius, along.map(a => point(a, height)))
    }
    for (let i = -8; i <= 8; i++) {
      const a = i * .109
      const [x, y, z] = point(a, .91)
      hull.oval(gold, x + .014 * side, y, z, .012, .012, .012, 5)
      if (i % 3 === 0) hull.line(0x926249, .026, [point(a, .69), point(a, 1.14)])
    }
    hull.line(tea, [.043, .073, .051], [[0, .032, side * 2.214], [0, .308, side * 2.22], [0, .55, side * 2.205]])
    hull.oval(gold, 0, .545, side * 2.206, .053, .024, .057)
  }
  hull.grid(32, 1, (u, v) => {
    const a = 2 * u - 1
    hull.vertex(halfWidth(a) * .62 * (2 * v - 1), -.226 + sheer(a), a * 2.25, tar)
  })
  // 黑篷用竹片和贯穿纵缝的篾条。向船尾收窄，船头留整块可站立的甲板。
  const awning = (u, v, push = 0) => {
    const angle = -PI * .478 + PI * .956 * u
    return [
      (.658 - .1 * v + push) * sin(angle),
      .289 + (.945 - .061 * v + push) * cos(angle),
      -.056 + v * 1.442
    ]
  }
  for (let i = 0; i < 35; i++) {
    hull.grid(28, 1, (u, v) => {
      const tone = .94 + .25 * sin(i * 32) + .07 * sin(50 * u) - v * .11
      hull.vertex(...awning(u, (i + v) / 35), 0x58473c, tone)
    })
  }
  for (let i = 0; i < 6; i++) {
    const p = Array.from({length: 27}, (_, k) => awning(k / 26, i / 5, .011))
    hull.line(tar, .022, p)
    if (i === 0 || i === 5) {
      hull.line(0xc68a4e, .008, p.map(([x, y, z]) => [x, y, z + (i ? .024 : -.024)]))
    }
  }
  for (let i = 0; i < 10; i++) {
    const u = i / 9
    hull.line(0x8b693e, .008, [awning(u, 0, .004), awning(u, 1, .004)])
  }
  hull.line(tea, .028, [[-.185, .2, 1.72], [-.185, 1.255, 1.72]])
  hull.line(tea, .018, [[-.24, 1.216, 1.72], [.285, 1.216, 1.72]])
  hull.line(gold, .006, [[.21, 1.222, 1.72], [.21, 1.085, 1.72]])
  for (const y of [.87, 1.09]) {
    hull.line(0x512722, .084, [[.21, y + .016, 1.72], [.21, y - .016, 1.72]], 12)
    hull.line(gold, .086, [[.21, y + .005, 1.72], [.21, y - .005, 1.72]], 12)
  }
  for (let i = 0; i < 8; i++) {
    const a = tau * i / 8
    hull.line(0xae4b22, .003, [-1, -.5, 0, .5, 1].map(t =>
      [.21 + (.106 - .028 * t ** 2) * sin(a), .98 + .101 * t, 1.72 + (.106 - .028 * t ** 2) * cos(a)]), 4)
  }
  hull.line(thread, [.008, .005, .016], [[.21, .863, 1.72], [.21, .832, 1.72], [.21, .72, 1.72]])
  hull.mesh(root, silk(), '木船、竹篷和灯架')
  const lantern = new Surface()
  lantern.loft(0xffb84f, [[.875, .07, .07, .21, 1.72], [.93, .096, .096, .21, 1.72],
    [.98, .101, .101, .21, 1.72], [1.025, .096, .096, .21, 1.72], [1.086, .07, .07, .21, 1.72]], 16)
  const fire = new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide })
  lantern.mesh(root, fire, '艉灯', false)
  const oar = group(root, '木桨', -.602, .424, 1.175)
  const blade = new Surface()
  blade.line(plank, [.022, .025, .021], [[.185, .214, -.25], [0, 0, 0], [-.425, -.42, .661]], 8)
  blade.line(reed, .027, [[.03, .029, -.051], [-.03, -.029, .051]])
  blade.loft(0x683b25, [[-.58, .025, .011, -.571, .94], [-.542, .078, .022, -.54, .878],
    [-.391, .074, .022, -.405, .626], [-.295, .023, .017, -.303, .467]], 8)
  blade.mesh(oar, silk(), '桨叶')
  root.userData.stand = [0, .19, -.91]
  root.userData.lamp = [.21, .98, 1.72]
  function update(time, speed = 0) {
    const gain = clamp(abs(speed) / 3.4)
    oar.rotation.y = .05 + gain * .35 * sin(3.5 * time)
    oar.rotation.x = -.18 * gain * cos(3.5 * time)
    fire.color.setScalar(2.13 + .16 * sin(time * 9) + .094 * sin(time * 5.3))
  }
  update(0)
  return {root, update}
}

// 折纸纸鹤以翅根为轴。用暖金色、白色两侧折面和亮线代替额外的灯光。
export function makeCrane() {
  const root = group(null, '纸鹤')
  const mat = new THREE.MeshBasicMaterial({vertexColors: true, side: THREE.DoubleSide})
  const paper = new Surface()
  const hinge = [0, .066, .015], head = [0, .143, -.146]
  const ivory = 0xfff3d6, tan = 0xe6a651, glint = 0xffca6d
  const wings = [-1, 1].map(d => {
    const base = [.037 * d, -.014, .055], front = [.026 * d, -.02, -.062]
    paper.triangle(hinge, base, front, d === 1 ? ivory : 0xffd899)
    paper.triangle([0, -.056, .01], base, front, tan)
    paper.triangle([0, .12, .246], [0, -.056, .01], base, ivory)
    paper.triangle([0, .12, .246], base, hinge, glint)
    paper.triangle([0, -.056, .01], front, head, ivory)
    paper.triangle(head, front, hinge, d === 1 ? glint : ivory)
    paper.triangle([0, .097, -.237], head, [.007 * d, .114, -.124], glint)
    const wing = new Surface()
    const tip = [.35 * d, .045, .092]
    const peak = [.094 * d, .039, -.045]
    const tail = [.063 * d, .006, .099]
    wing.triangle([0, .015, -.053], peak, tail, ivory)
    wing.triangle([0, .015, -.053], peak, tip, glint)
    wing.triangle(peak, tip, tail, 0xfff9df)
    wing.line(0xffb745, .0025, [[0, .015, -.053], tip, tail], 4)
    return wing.mesh(root, mat, '纸翼', false)
  })
  paper.mesh(root, mat, '纸身', false)
  mat.color.setScalar(1.45)
  function update(time, speed = 0) {
    const flap = min(1, .5 + abs(speed) * .081) * sin(6.5 * time)
    wings[0].rotation.z = -.23 - .59 * flap
    wings[1].rotation.z = .23 + .59 * flap
  }
  return {root, update}
}
