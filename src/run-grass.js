import { BufferAttribute, BufferGeometry, Box3, Color, Frustum, Matrix4, Vector3 } from 'three'
import { foliage, Plant, random } from './run-plants'
import { lookAt } from './run-look'
import { route } from './run-route'
import { Row } from './run-row'
import { traced } from './run-trace'

const VERGE = 6.12
const LONG = 6
const WIDE = 7.5
const m4 = new Matrix4()
const tint = new Color()
const box = new Box3(new Vector3(), new Vector3())
const view = new Frustum()
// The meadow climbs up to the edge of the pavement.
export const verge = (x) => {
  const t = Math.min(1, Math.max(0, (7.5 - x) / 1.2))
  return 0.17 * t * t * (3 - 2 * t)
}
// Colours of the meadow, shared by the blades and the ground below them
export const meadow = /* glsl */ `
vec3 meadow(vec3 base, vec2 at) {
  float a = noise2(at * 0.16), b = noise2(at * 0.55 + 9.0);
  vec3 c = mix(base * vec3(0.72, 0.86, 0.7), base * vec3(1.18, 1.12, 0.72), a);
  return mix(c, base * vec3(0.62, 0.95, 0.62), b * 0.5);
}
`
const move = /* glsl */ `
  vec3 root = (place * vec4(foot.x, 0.0, foot.y, 1.0)).xyz;
  float far = distance(root.xz, uEye.xz);
  // Every blade has its own distance at which it slowly sinks into the ground.
  float grown = clamp((1.0 - far / uReach) * 3.2 - leaf.z * 2.0, 0.0, 1.0);
  grown *= 0.62 + 0.75 * noise2(root.xz * 0.7 + 3.0);
  float h = leaf.y;
  transformed.xz = foot + (transformed.xz - foot) * (0.6 + 0.4 * grown);
  transformed.y = foot0 + (transformed.y - foot0) * grown;
  float blow = gust(root.xz);
  float bow = h * h * grown;
  vec3 push = vec3(blow * 0.3 + sin(uTime * 2.6 + leaf.z * 40.0) * 0.03 * uWind, -blow * blow * 0.12, blow * 0.12 + cos(uTime * 2.1 + leaf.z * 30.0) * 0.03 * uWind) * bow;
  // The meadow opens while Fino runs past.
  float aside = pushedAt(root.xz);
  push += vec3(aside * 0.42 + aside * sin(uTime * 17.0 + leaf.z * 20.0) * 0.05, -abs(aside) * 0.14, -abs(aside) * 0.10) * h * grown;
  up = normalize(mix(vec3(0.0, 1.0, 0.0), up, 0.35) + vec3(aside * 0.5 * h, 0.0, 0.0));
  vTint = meadow(vTint, root.xz) * mix(vec3(0.55, 0.62, 0.5), vec3(1.25, 1.22, 0.95), h) * (1.0 + blow * 0.35 * h);
  vLeaf = vec4(0.25 + 0.75 * h, leaf.z, h, 1.0);
`

// Dew in the morning: drops at the tips of some blades that flash as the eye moves past
const dew = /* glsl */ `
  if (uDew > 0.0) {
    float flash = pow(0.501 + 0.499 * sin(vLeaf.y * 917.0 + dot(vRay, vec3(5.0, 3.0, 2.3)) + uTime * 0.7), 18.0);
    c += (uSunColor * 0.5 + vec3(0.3, 0.45, 0.6)) * flash * step(0.7, fract(vLeaf.y * 53.0)) * smoothstep(0.55, 0.8, vLeaf.z) * (0.35 + own) * uDew;
  }
`
// Blades, flowers and wind near the road
export class Grass extends Row {
  build() {
    const { u } = this.ctx.trace
    this.dew = { value: 0 }
    this.u = { ...u, uReach: { value: 20 } }
    this.v = { ...u, uReach: { value: 52 } }
    const make = (u) => this.keep(foliage(this.ctx, { head: 'attribute vec2 foot; attribute float foot0; uniform float uReach;\n' + traced + meadow, move, uniforms: { ...u, uDew: this.dew }, glow: 0.8, headFragment: 'uniform float uDew;', extra: dew }))
    this.props.dicht = this.pool(this.blades(3, 2600, 3, 0.017, 0.3), 20, make(this.u))
    this.props.weit = this.pool(this.blades(4, 1100, 1, 0.034, 0.3), 26, make(this.v))
    // A narrow strip at the foot of the houses
    this.props.rand = this.pool(this.blades(6, 420, 1, 0.026, 0.2, 0.55), 26, this.props.weit.material)
    for (const [k, mesh] of Object.entries(this.props)) {
      mesh.name = 'gras-' + k
      mesh.setColorAt(0, tint)
      mesh.userData.flat = true
    }
  }
  // Blades stand close together near the road and further apart behind.
  blades(seed, count, tris, w, h, far = WIDE) {
    const r = random(seed * 991)
    const at = [], n = [], c = [], leaf = [], foot = [], foot0 = [], index = []
    for (let i = 0; i < count; i++) {
      const x = VERGE + far * r() ** 1.7
      const z = (r() - 0.5) * LONG
      const a = r() * 6.28
      const [dx, dz] = [Math.cos(a), Math.sin(a)]
      const lean = (r() - 0.3) * 0.5
      const tall = h * (0.65 + r() * 0.7)
      const wide = w * (0.8 + r() * 0.5)
      const y = verge(x) - 0.02
      const rank = ((i * 0.618) % 1) * 0.98
      const start = at.length / 3
      const rows = tris === 1 ? [[0, 1], [1, 0]] : [[0, 1], [0.5, 0.8], [1, 0]]
      for (const [t, q] of rows) for (const s of q ? [-1, 1] : [0]) {
        at.push(x + dx * wide * q * s - dz * lean * tall * t * t, y + tall * t * (1 - 0.18 * lean * t), z + dz * wide * q * s + dx * lean * tall * t * t)
        n.push(-dz + dx * s * 0.6, 0.5, dx + dz * s * 0.6)
        c.push(1, 1, 1)
        leaf.push(1, t, rank, 1)
        foot.push(x, z)
        foot0.push(y)
      }
      if (tris === 1) index.push(start, start + 1, start + 2)
      else index.push(start, start + 1, start + 3, start, start + 3, start + 2, start + 2, start + 3, start + 4)
    }
    const g = new BufferGeometry()
    for (const [name, list, size] of [['position', at, 3], ['normal', n, 3], ['color', c, 3], ['leaf', leaf, 4], ['foot', foot, 2], ['foot0', foot0, 1]]) g.setAttribute(name, new BufferAttribute(new Float32Array(list), size))
    g.setIndex(index)
    return this.keep(g)
  }
  quality(level) {
    this.level = level
    this.u.uReach.value = [0, 0, 36, 46][level]
    this.v.uReach.value = [0, 42, 62, 76][level]
    for (const mesh of Object.values(this.props)) {
      mesh.receiveShadow = level > 1
      mesh.visible = level > 0
    }
    const { index } = this.props.dicht.geometry
    this.props.dicht.geometry.setDrawRange(0, level > 2 ? Infinity : Math.floor((index.count * 0.5) / 9) * 9)
    this.slot = null
  }
  frame() {
    if (!this.level) return
    const { now } = this.look
    this.dew.value = this.level > 1 ? Math.max(0, Math.min(1, (now.mist - 0.32) * 8)) * (1 - now.night) : 0
    const { camera } = this.ctx
    const from = Math.floor((this.course.z - 4) / LONG)
    // Only pieces in the picture are drawn. On a phone held upright that is less than half of them.
    view.setFromProjectionMatrix(m4.multiplyMatrices(camera.projectionMatrix, m4.copy(camera.matrixWorld).invert()))
    let seen = 0
    for (let i = 0; i < 13; i++) for (const side of [0, 1]) {
      const at = (from + i + 0.5) * LONG
      const x = side ? -10 : 10
      box.min.set(x - 5, -4, -at - LONG)
      box.max.set(x + 5, 3, -at + LONG)
      if (view.intersectsBox(box)) seen += 2 ** (i * 2 + side)
    }
    if (from === this.slot && seen === this.seen) return
    this.slot = from
    this.seen = seen
    const end = this.course.finish ? this.course.finish + 4 : Infinity
    for (const [name, u] of [['dicht', this.u], ['weit', this.v], ['rand', this.v]]) {
      const mesh = this.props[name]
      let n = 0
      if (u.uReach.value) for (let i = 0; i < Math.min(13, Math.ceil((u.uReach.value + 4) / LONG)); i++) {
        const at = (from + i + 0.5) * LONG
        const stop = this.stageAt(at)
        const s = route[stop].terrain
        for (const side of [0, 1]) {
          if (n >= mesh.instanceMatrix.count || at > end || this.ctx.passage.covers(at) || (s === 0 || (s === 3 && side) ? name === 'rand' : name !== 'rand' || s === 3) || !(Math.floor(seen / 2 ** (i * 2 + side)) % 2)) continue
          mesh.setMatrixAt(n, m4.makeRotationY(side ? Math.PI : 0).setPosition(0, 0, -at))
          mesh.setColorAt(n++, lookAt(stop).ground)
        }
      }
      mesh.count = n
      mesh.instanceMatrix.needsUpdate = mesh.instanceColor.needsUpdate = true
    }
  }
}
// Flowers for one piece of meadow. They share the material of the bushes.
export function flowers(seed, colours, count = 46) {
  const p = new Plant(seed)
  const { r } = p
  for (let i = 0; i < count; i++) {
    const x = VERGE + 0.12 + 4.5 * r() ** 1.8
    const z = (r() - 0.5) * LONG
    const h = verge(x) + 0.2 + r() * 0.2
    const lean = (r() - 0.5) * 0.1
    p.tube([[x, verge(x), z, 0.008], [x + lean, h, z, 0.006]], 3, '#5d8f3a')
    p.puff([x + lean, h, z], [0, 1, 0.3], 0.13 + r() * 0.07, 'blume', colours[Math.floor(patch(x, z, colours.length, r))], 1, 0.9, 2)
  }
  return p.done()
}
const patch = (x, z, n, r) => (Math.floor(x * 0.9 + 3) * 7 + Math.floor(z * 0.6 + 9) * 3 + (r() > 0.75 ? 1 : 0)) % n
// Leaves that lie on the pavement and at its edge
export function litter(seed, colours, count = 34) {
  const p = new Plant(seed)
  const { r } = p
  for (let i = 0; i < count; i++) {
    const x = VERGE - 2.1 * r() ** 2.2 + (i % 3 ? 0 : 0.5)
    const z = (r() - 0.5) * LONG
    const a = r() * 6.28
    const w = 0.1 + r() * 0.06
    const y = (x > VERGE ? verge(x) + 0.05 : 0.185) + r() * 0.01
    const [dx, dz] = [Math.cos(a), Math.sin(a)]
    p.strip((s) => [[x + dx * (s - 0.5) * w * 2, y + Math.abs(s - 0.5) * 0.05 * r(), z + dz * (s - 0.5) * w * 2], [dx * 0.3, 1, dz * 0.3], w, colours[i % colours.length], 0.9, 0], [-dz, 0, dx], 1, ['blatt', 'blatt2', 'blatt3'][i % 3])
  }
  return p.done()
}
