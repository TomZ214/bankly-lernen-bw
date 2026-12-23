import { Color, Matrix4, Quaternion, Vector3 } from 'three'
import { flowers, Grass, litter, verge } from './run-grass'
import { crown, fern, fir, foliage, lavender, leafShade, log, reed, rocks, sunflowers, sway, toadstools } from './run-plants'
import { Row } from './run-row'
import { traced } from './run-trace'

const spot = new Vector3()
const turned = new Quaternion()
const size3 = new Vector3()
const m4 = new Matrix4()
const upright = new Vector3(0, 1, 0)
const tint = new Color()
// Firs on a slope (see run-passage.js) start to grow at this distance, when the rock below them is there.
export const HAZE = 150
// Height of the meadow: flat near the road, then hills
export const hill = (x) => {
  const t = Math.min(1, Math.max(0, (Math.abs(x) - 13) / 34))
  return t * t * (3 - 2 * t) * 5.5 + verge(Math.abs(x))
}

// Trees, bushes and what grows in the forest. Every plant has a light version for the distance.
export class Nature extends Row {
  build() {
    this.patch = new Set(['blumen', 'streu'])
    const picture = this.ctx.texture('boden-laub.webp', { repeat: false })
    // Flowers, ferns and reeds bend away from Fino.
    const bow = `
    #ifdef TRACED
      float aside = pushedAt(root.xz + transformed.xz) * min(tall, 1.0);
      push += vec3(aside * 0.45 + aside * sin(uTime * 15.0 + leaf.z * 9.0) * 0.06, -abs(aside) * 0.16, -abs(aside) * 0.12);
    #endif`
    this.near = this.keep(foliage(this.ctx, { picture, head: traced, move: sway + bow, uniforms: this.ctx.trace.u }))
    this.far = this.keep(foliage(this.ctx, { picture }))
    this.slope = this.keep(foliage(this.ctx, { picture, move: `
      float big = clamp((${HAZE}.0 - distance(place[3].xyz, uEye)) / 16.0, 0.001, 1.0);
      place = mat4(place[0] * big, place[1] * big, place[2] * big, place[3]);` + sway }))
    this.shade = this.keep(leafShade(picture))
    const grow = (name, count, near, far) => {
      const mesh = (this.props[name] = this.pool(this.keep(near), count, this.near, 2))
      mesh.customDepthMaterial = this.shade
      if (far) this.props[name + '_'] = this.pool(this.keep(far), 160, this.far)
      for (const n of [name, name + '_']) if (this.props[n]) {
        this.props[n].name = 'natur-' + n
        this.props[n].setColorAt(0, tint.set('#fff'))
        this.props[n].userData.mirror = true
      }
    }
    const tree = (seed, o, less) => [crown(seed, o), crown(seed, { ...o, far: true, ...less })]
    grow('tanne', 104, fir(3), fir(3, { far: true }))
    grow('tanne2', 60, fir(8, { tall: 6.6, wide: 1.45, layers: 15, dark: '#1c5a48', mid: '#3a8a55', tip: '#8fbd5c' }), fir(8, { tall: 6.6, wide: 1.45, layers: 15, dark: '#1c5a48', mid: '#3a8a55', tip: '#8fbd5c', far: true }))
    grow('laub', 40, ...tree(5, {
      trunk: [[[0, -0.1, 0, 0.3], [0.02, 0.3, 0, 0.2], [0.05, 1.7, 0, 0.14]], [[0.05, 1.2, 0, 0.1], [0.75, 2.3, 0.1, 0.05]], [[0.05, 1.3, 0, 0.1], [-0.7, 2.3, -0.1, 0.05]]],
      puffs: [[0, 2.95, 0, 1.15], [0.95, 2.45, 0.2, 0.78], [-0.95, 2.5, -0.15, 0.8], [0.1, 3.85, -0.05, 0.78], [0.1, 2.4, 0.85, 0.7], [-0.15, 2.45, -0.85, 0.7]],
      cards: 64, size: 1.25,
    }, { cards: 24, size: 1.9 }))
    grow('birke', 24, ...tree(9, {
      trunk: [[[0, -0.1, 0, 0.16], [0.03, 0.5, 0, 0.12], [-0.05, 2.4, 0, 0.08], [0.06, 4.4, 0, 0.03]]],
      puffs: [[0.05, 2.7, 0, 0.72], [0.45, 2.2, 0.15, 0.5], [-0.42, 2.45, -0.1, 0.5], [0, 3.6, 0, 0.66], [0.05, 4.4, 0, 0.48], [0.1, 3.1, 0.45, 0.45]],
      cards: 52, size: 0.98, cell: 'birke', dark: '#4d8a2e', light: '#8fbb48', bark: (s, k) => ((k * 3 + Math.round(s * 9)) % 5 === 0 ? '#3b3a3a' : '#efeae0'), heart: false,
    }, { cards: 22, size: 1.4 }))
    grow('busch', 40, crown(12, { puffs: [[0, 0.42, 0, 0.55], [0.55, 0.32, 0.05, 0.42], [-0.52, 0.34, 0, 0.45]], cards: 26, size: 0.72, bloom: '#ff6f9c', blooms: 7, dark: '#2a6b31', light: '#7fbd45', swing: 0.4 }))
    grow('busch2', 40, crown(15, { puffs: [[0, 0.42, 0, 0.55], [0.5, 0.36, 0.1, 0.46], [-0.5, 0.3, 0, 0.4]], cards: 26, size: 0.72, bloom: '#fff3d8', blooms: 8, dark: '#25603a', light: '#6fb04c', swing: 0.4 }))
    grow('blumen', 24, flowers(3, ['#ffffff', '#ffd23e', '#b27bff', '#ff8fb8']))
    grow('streu', 26, litter(4, ['#e8902c', '#c9502a', '#d9b43a', '#8a9a3a']))
    this.grass = this.keep(new Grass(this.ctx))
    grow('farn', 70, fern(4))
    grow('schilf', 60, reed(3))
    grow('pilz', 22, toadstools(5))
    grow('fels', 30, rocks(6))
    grow('stamm', 10, log(7))
    grow('sonne', 30, sunflowers(8))
    grow('lavendel', 60, lavender(9))
  }
  attach(course) {
    super.attach(course)
    this.grass.attach(course)
  }
  quality(level) {
    this.grass.quality(level)
    this.reach = [-99, 24, 40, 62][level]
    this.level = level
    for (const mesh of Object.values(this.props)) {
      const near = !mesh.name.endsWith('_')
      const small = /blumen|streu|farn|pilz|fels|schilf|stamm|lavendel|sonne/.test(mesh.name)
      mesh.receiveShadow = near && level > 1
      mesh.castShadow = !small && (near || !level)
    }
    // Without the picture in between, half covered edges would let the page shine through.
    if (level > 1) this.near.defines.TRACED = ''
    else delete this.near.defines.TRACED
    for (const m of [this.near, this.far, this.slope]) {
      m.alphaToCoverage = level > 0
      if (level) delete m.defines.HARD
      else m.defines.HARD = ''
      m.needsUpdate = true
    }
    this.slot = null
  }
  // "tone" makes a plant a little different from its neighbours.
  put(name, x, at, turn = 0, size = 1, y = hill(x), tone = 0) {
    const wide = this.patch.has(name) ? 4 : 0.4 + size * 2.3
    if (!this.sees(x, at, wide)) return
    if (at - this.course.z > this.reach && this.props[name + '_']) name += '_'
    const mesh = this.props[name]
    let i = (this.used[name] = (this.used[name] || 0) + 1) - 1
    if (i >= mesh.instanceMatrix.count) return
    if (mesh.castShadow && this.casts(x, at, wide, size * 7)) {
      // Whatever throws a shadow comes first in the list.
      const k = mesh.casts++
      if (k < i) {
        mesh.getMatrixAt(k, m4)
        mesh.setMatrixAt(i, m4)
        mesh.getColorAt(k, tint)
        mesh.setColorAt(i, tint)
        i = k
      }
    }
    spot.set(x, y, -at)
    turned.setFromAxisAngle(upright, turn)
    mesh.setMatrixAt(i, m4.compose(spot, turned, size3.setScalar(size)))
    mesh.setColorAt(i, tint.setRGB(1 + tone * 0.5, 1 + tone * 0.16, 1 - tone * 0.5))
  }
  place(k, at, side, stage, r, q, over) {
    const x = (d) => side * d
    const full = this.level > 0
    if (full && !over && at - this.course.z < 40 && (stage === 0 || (stage === 3 && side < 0))) this.put('blumen', 0, at, side < 0 ? Math.PI : 0, 1, 0)
    if (full && !over && at - this.course.z < 44 && (stage === 0 || stage === 2)) this.put('streu', 0, at, side < 0 ? Math.PI : 0, 1, 0)
    // Behind the bank the lake stays open.
    if (over && stage === 3 && side > 0) return
    if (over) this.put('laub', x(9 + r * 6), at, r * 6, 0.9 + q * 0.4)
    else if (stage === 0) {
      const free = (((k * 2 + side) % 5) + 5) % 5
      if (![1, 3, 4].includes(free)) {
        this.put(r < 0.5 ? 'tanne' : 'tanne2', x(8.5 + q * 1.5), at + r * 2, r * 6, 1.15 + q * 0.6, undefined, r - 0.5)
        this.put('tanne', x(12 + r * 3), at - 1.5, q * 6, 1.35 + r * 0.6, undefined, q - 0.5)
      } else if (free === 3) this.put('birke', x(8.4 + q), at + r, r * 6, 1.35 + q * 0.4)
      this.put('tanne', x(17 + q * 7), at + 1, r * 6, 1.6 + q * 0.6, undefined, r - 0.5)
      if (full) this.put('tanne2', x(27 + r * 9), at - 1, q * 6, 1.8 + r * 0.6, undefined, q - 0.5)
      if (full) this.put('tanne', x(37 + q * 9), at + 2, q * 6, 1.8 + q * 0.6, undefined, r - 0.5)
      if (at - this.course.z < 60) {
        if (q > 0.55) this.put('busch' + (r > 0.5 ? '2' : ''), x(7.5), at + 2.4, r * 6, 0.85)
        if (full) {
          this.put('farn', x(7.1 + r * 1.2), at - 1.2 + q, q * 6, 0.8 + r * 0.5)
          if (r > 0.35) this.put('farn', x(8.4 + q * 2), at + 1.7, r * 6, 0.9 + q * 0.5)
          if (q < 0.4) this.put('fels', x(7.6 + r * 1.4), at + 0.4, r * 6, 0.6 + q)
          if (q > 0.72) this.put('stamm', x(7.5 + r * 0.8), at + 1.9, (r - 0.5) * 0.9, 0.9 + r * 0.3)
          if (r > 0.62) this.put('pilz', x(6.95 + q * 0.4), at + 1.1, q * 6, 0.9 + q * 0.6)
        }
      }
    } else if (stage === 1) {
      if (r > 0.9) {
        this.put('laub', x(8.7), at, r * 40, 1.2)
        this.put('busch2', x(7.4), at + 1.8, q * 6)
      }
      if (r < 0.4) this.put('laub', x(20 + q * 12), at, r * 9, 1.6)
    } else if (stage === 2) {
      if (r > 0.5) this.put('laub', x(18 + q * 14), at, r * 9, 1.5, undefined, 0.3)
      if (full && at - this.course.z < (this.level > 1 ? 75 : 32)) {
        const turn = side < 0 ? Math.PI : 0
        if (q > 0.62) this.put('sonne', x(6.62), at + r * 1.5, turn, 0.85 + r * 0.25, 0.02)
        else if (r > 0.25) for (let i = 0; i < (this.level > 1 ? 3 : 2); i++) this.put('lavendel', x(6.42 + ((r * 7 + i * 0.3) % 1) * 0.12), at + i * 0.95 + q, turn, 0.9 + ((q * 5 + i * 0.4) % 1) * 0.3, 0.02)
      }
    } else if (side < 0) {
      if (r >= 0.55) {
        this.put(q > 0.6 ? 'birke' : 'laub', x(8.9 + q * 1.6), at, r * 9, 1.05 + q * 0.3)
        this.put('busch' + (q > 0.5 ? '2' : ''), x(7.5), at + 2.2, q * 9, 0.9)
      }
      this.put('laub', x(18 + q * 16), at, q * 9, 1.4)
    } else if (full && at - this.course.z < 90) {
      // Reeds and stones in front of the quay
      if (q > 0.35) this.put('fels', x(6.95 + r * 0.3), at + r * 3, r * 6, 0.75 + q * 0.5, -0.75)
      if (r > 0.4) for (let i = 0; i < 3; i++) this.put('schilf', x(7.2 + ((r * 7 + i * 0.41) % 1) * 1.5), at + i * 0.8 + q, q * 6 + i, 0.85 + ((q * 5 + i * 0.37) % 1) * 0.5, -0.7)
    }
  }
  frame() {
    this.grass.frame()
    super.frame()
  }
}
