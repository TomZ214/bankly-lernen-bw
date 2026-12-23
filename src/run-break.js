import { BackSide, BoxGeometry, BufferAttribute, Color, DoubleSide, Group, InstancedMesh, LatheGeometry, Matrix4, Quaternion, Vector2, Vector3 } from 'three'
import { shapes } from './run-course'
import { KIND } from './run-particles'
import { packed, Rig, rigShade, Troupe } from './run-rig'
import { plainly, shiny } from './run-surface'
import { dressed, townPaint } from './run-window'

const GRAVITY = 17
const LIFE = 2.3
const ROWS = 4
const spread = (n) => (Math.random() * 2 - 1) * n
const earth = [new Color('#cbb79a'), new Color('#a08a70')]
const sparks = [new Color('#ffd24a'), new Color('#ff8a2a'), new Color('#fff2c8')]
const honk = new Color('#ffe08a')
const up = new Vector3(0, 1, 0)
const way = new Vector3()
const q = new Quaternion()
const part = new Quaternion()
const m4 = new Matrix4()
const size3 = new Vector3()

// ---- Fragments are cut once from the models of the obstacles.
// Every corner of a triangle: place, direction, colour, material = 14 numbers
const corners = (g) => {
  const { position: p, normal: n, color: c, _mat: m } = g.attributes
  const { array: index } = g.index
  const out = []
  for (let i = 0; i < index.length; i += 3) {
    const t = []
    for (let k = 0; k < 3; k++) {
      const v = index[i + k]
      t.push([p.getX(v), p.getY(v), p.getZ(v), n.getX(v), n.getY(v), n.getZ(v), c.getX(v), c.getY(v), c.getZ(v), m.getX(v), m.getY(v), m.getZ(v), m.getW(v)])
    }
    out.push(t)
  }
  return out
}
// Cuts all triangles at the plane x * a + y * b = d. Only parts for which "where" is true are touched.
const cut = (list, a, b, d, where) =>
  list.flatMap((t) => {
    const s = t.map((v) => v[0] * a + v[1] * b - d)
    if (!t.every(where) || Math.min(...s) >= 0 || Math.max(...s) <= 0) return [t]
    const halves = [[], []]
    for (let i = 0; i < 3; i++) {
      const [v, w, f, g] = [t[i], t[(i + 1) % 3], s[i], s[(i + 1) % 3]]
      halves[f >= 0 ? 1 : 0].push(v)
      if (f >= 0 === g >= 0) continue
      const k = f / (f - g)
      const mid = v.map((x, j) => x + (w[j] - x) * k)
      halves[0].push(mid)
      halves[1].push(mid)
    }
    return halves.flatMap((h) => h.slice(2).map((_, i) => [h[0], h[i + 1], h[i + 2]]))
  })
const middle = (t, j) => (t[0][j] + t[1][j] + t[2][j]) / 3
const plans = {
  // Two striped boards in three pieces each, two posts and two lamps
  hurdle(list) {
    const board = (v) => Math.abs(v[2]) < 0.075 && v[1] > 0.19 && v[1] < 0.85
    for (const [a, b, d] of [[1, 0.5, 0.0], [1, -0.45, 0.12]]) list = cut(list, a, b, d, board)
    return [list, (t) => {
      const [x, y, z] = [middle(t, 0), middle(t, 1), middle(t, 2)]
      if (y > 0.845) return x < 0 ? 8 : 9
      if (Math.abs(z) > 0.09 || y < 0.19 || !t.every(board)) return Math.abs(x) > 0.9 ? (x < 0 ? 0 : 2) + (y < 0.45 ? 3 : 0) : x < 0 ? 6 : 7
      return (x + y * 0.5 < 0 ? 0 : x - y * 0.45 < 0.12 ? 1 : 2) + (y < 0.42 ? 3 : 0)
    }]
  },
  // The board in four pieces, posts in two each, lamps
  beam(list) {
    const board = (v) => Math.abs(v[0]) < 0.905 && v[1] > 1
    const planes = [[1, 0.5, 0.3], [1, -0.4, -0.62], [1, 0.3, 0.98]]
    for (const [a, b, d] of planes) list = cut(list, a, b, d, board)
    return [list, (t) => {
      const [x, y] = [middle(t, 0), middle(t, 1)]
      if (y > 2.14) return x < 0 ? 0 : 1
      if (!t.every(board)) return (x < 0 ? 2 : 3) + (y > 1.1 ? 2 : 0)
      return 6 + planes.reduce((n, [a, b, d]) => n + (x * a + y * b > d ? 1 : 0), 0)
    }]
  },
  // Three boxes fall into their six walls, the bars on top come in two pieces.
  crates(list) {
    const boxes = [[-0.47, 0.46, 0.45, 0.42], [0.475, 0.46, 0.43, 0.42], [0, 1.31, 0.49, 0.4]]
    return [list, (t) => {
      const [x, y, z] = [middle(t, 0), middle(t, 1), middle(t, 2)]
      if (y > 1.725) return y > 1.8 ? 18 : 19
      const i = y > 0.885 ? 2 : x < 0.01 ? 0 : 1
      const [cx, cy, w, h] = boxes[i]
      const d = [(x - cx) / w, (y - cy) / h, z / 0.45]
      const k = d.reduce((best, v, j) => (Math.abs(v) > Math.abs(d[best]) ? j : best), 0)
      return i * 6 + k * 2 + (d[k] > 0 ? 1 : 0)
    }, true]
  },
}
// -> geometry with the number of its piece at every point, and for each piece its middle and its thinnest side
function shatter(geometry, plan) {
  const [list, which, walls] = plan(corners(geometry))
  const pieces = []
  const tris = []
  for (const t of list) {
    const i = which(t)
    const p = (pieces[i] ??= { low: [9, 9, 9], high: [-9, -9, -9] })
    for (const v of t) for (let j = 0; j < 3; j++) {
      p.low[j] = Math.min(p.low[j], v[j])
      p.high[j] = Math.max(p.high[j], v[j])
    }
    tris.push([t, i])
  }
  // Walls get a rough wooden inside, so that they are boards and not paper.
  if (walls)
    for (let i = 0; i < 18; i++) {
      const { low, high } = pieces[i] ?? { low: [0, 0, 0], high: [0, 0, 0] }
      const k = Math.floor(i / 2) % 3
      const s = i % 2 ? 1 : -1
      const [a, b] = [(k + 1) % 3, (k + 2) % 3]
      const at = (s > 0 ? high[k] : low[k]) - s * 0.1
      const p = (u, w) => {
        const v = [0, 0, 0, 0, 0, 0, 0.55, 0.34, 0.17, 0.9, 0, 0, 2 / 32]
        v[k] = at
        v[a] = u ? high[a] - 0.04 : low[a] + 0.04
        v[b] = w ? high[b] - 0.04 : low[b] + 0.04
        v[3 + k] = -s
        return v
      }
      tris.push([[p(0, 0), p(1, 0), p(1, 1)], i], [[p(0, 0), p(1, 1), p(0, 1)], i])
    }
  const n = tris.length * 3
  const lists = { position: [new Float32Array(n * 3), 3], normal: [new Int8Array(n * 4), 4, true], color: [new Uint8Array(n * 4), 4, true], _mat: [new Uint8Array(n * 4), 4, true], _bone: [new Uint8Array(n * 4), 4, true] }
  let o = 0
  for (const [t, i] of tris)
    for (const v of t) {
      lists.position[0].set(v.slice(0, 3), o * 3)
      for (let j = 0; j < 3; j++) lists.normal[0][o * 4 + j] = v[3 + j] * 127
      for (let j = 0; j < 3; j++) lists.color[0][o * 4 + j] = Math.min(255, v[6 + j] * 255)
      lists.color[0][o * 4 + 3] = 255
      for (let j = 0; j < 4; j++) lists._mat[0][o * 4 + j] = Math.round(v[9 + j] * 255)
      lists._bone[0][o * 4] = lists._bone[0][o * 4 + 1] = i
      o++
    }
  const g = packed(lists, Uint16Array.from({ length: n }, (_, i) => i))
  const parts = []
  pieces.forEach(({ low, high }, bone) => {
    const half = low.map((v, j) => (high[j] - v) / 2)
    const thin = half.indexOf(Math.min(...half))
    parts.push({ bone, at: low.map((v, j) => (high[j] + v) / 2), thin, rest: half[thin], reach: Math.max(...half) })
  })
  return { geometry: g, parts }
}

// ---- One flying thing. Everything is made at the start, a hit only fills in numbers.
const body = () => ({ on: false, age: 0, x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, turn: new Quaternion(), axis: new Vector3(1, 0, 0), spin: 0, rest: 0.1, reach: 0.2, thin: 1, wait: 0, size: 1, life: LIFE, joint: null, bone: 0, down: false })
const fling = (b, x, y, z, vx, vy, vz, spin) => {
  b.on = true
  b.down = false
  b.age = 0
  b.x = x
  b.y = y
  b.z = z
  b.vx = vx
  b.vy = vy
  b.vz = vz
  b.turn.identity()
  b.axis.set(spread(1), spread(0.5), spread(1)).normalize()
  b.spin = spin
}
function move(b, dt) {
  b.age += dt
  if (b.age > b.life) return void (b.on = false)
  b.vy -= GRAVITY * dt
  b.x += b.vx * dt
  b.y += b.vy * dt
  b.z += b.vz * dt
  b.turn.premultiply(q.setFromAxisAngle(b.axis, b.spin * dt))
  // How far the piece reaches down in its present position
  way.set(b.thin === 0 ? 1 : 0, b.thin === 1 ? 1 : 0, b.thin === 2 ? 1 : 0).applyQuaternion(b.turn)
  const lies = Math.abs(way.y)
  const low = b.rest + (b.reach - b.rest) * (1 - lies) * 0.8
  if (b.y > low) return
  b.y = low
  if (b.vy < -1.6) {
    b.vy *= -0.38
    b.spin *= 0.6
    // Every touch of the ground gives a new direction of turning.
    b.axis.set(b.vz, spread(1.5), -b.vx).normalize()
    b.hit = true
  } else {
    b.vy = 0
    // It tips over onto its broad side and slides on.
    const slow = Math.exp(-3.2 * dt)
    b.vx *= slow
    b.vz *= slow
    b.spin *= Math.exp(-9 * dt)
    if (way.y < 0) way.negate()
    q.setFromUnitVectors(way, up)
    b.turn.premultiply(part.identity().slerp(q, 1 - Math.exp(-9 * dt)))
  }
}
const shrink = (b) => b.size * Math.min(1, (b.life - b.age) / 0.45)

export class Break {
  constructor(ctx, gold) {
    Object.assign(this, { ctx, gold, trash: [], sorts: {}, cuts: new Map(), wrecks: [], piles: [], group: new Group(), busy: false })
  }
  build() {
    const { ctx, gold, group } = this
    const keep = (t) => (this.trash.push(t), t)
    const rig = (this.rig = keep(new Rig(ROWS)))
    this.paint = keep(townPaint(ctx.look, { calm: ctx.calm, name: 'bruch', clear: 0.45, rig }))
    this.paint.side = DoubleSide
    // Same shadow shader as the inhabitants, so it is ready when the first box breaks.
    this.paint.shadowSide = BackSide
    const shade = keep(rigShade(rig))
    this.shade = shade
    this.wrecks = Array.from({ length: ROWS }, () => ({ on: false, row: 0, wall: new Color(), accent: new Color(), bodies: Array.from({ length: 20 }, body) }))
    // Gold that falls out of the boxes, and hub caps
    const plain = (g) => {
      g.setAttribute('color', new BufferAttribute(new Float32Array(g.attributes.position.count * 3).fill(1), 3))
      return keep(g)
    }
    const bar = plain(new BoxGeometry(0.15, 0.09, 0.34))
    const p = bar.attributes.position
    for (let i = 0; i < p.count; i++) if (p.getY(i) > 0) p.setXYZ(i, p.getX(i) * 0.7, p.getY(i), p.getZ(i) * 0.86)
    bar.computeVertexNormals()
    const tone = new Color('#ffc21f')
    for (let i = 0; i < p.count; i++) bar.attributes.color.setXYZ(i, tone.r, tone.g, tone.b)
    const cap = plain(new LatheGeometry([[0, 0.05], [0.07, 0.045], [0.1, 0.02], [0.2, 0.03], [0.25, 0], [0.2, -0.01], [0, -0.01]].map(([x, y]) => new Vector2(x, y)), 18))
    const steel = keep(shiny(ctx.look, { color: '#dfe7ee', roughness: 0.22, metalness: 0.85 }, [0.04, 0.1], undefined, 0.45))
    for (const [name, geometry, material, count, rest, reach, thin] of [['bars', bar, gold, 12, 0.045, 0.17, 1], ['coins', ctx.shape.muenze, gold, 18, 0.04, 0.24, 2], ['caps', cap, steel, 4, 0.03, 0.25, 1]]) {
      const mesh = keep(plainly(new InstancedMesh(geometry, material, count)))
      mesh.frustumCulled = false
      mesh.castShadow = true
      mesh.count = 0
      group.add(mesh)
      const list = Array.from({ length: count }, () => Object.assign(body(), { rest, reach, thin }))
      this[name] = { mesh, list, next: 0 }
      this.piles.push(this[name])
    }
  }
  // Fragments of the simple or the fine models, whatever is shown close by
  cut(shape) {
    this.sorts = this.cuts.get(shape)
    if (this.sorts) return
    this.cuts.set(shape, (this.sorts = {}))
    for (const [type, name] of [['hurdle', 'huerde'], ['beam', 'balken_hoch'], ['crates', 'kisten']]) {
      const { geometry, parts } = shatter(shape[name], plans[type])
      const troupe = new Troupe(this.group, dressed(geometry, 2), 2, this.paint, this.shade)
      this.trash.push(troupe, geometry)
      this.sorts[type] = { troupe, parts, geometry }
    }
  }
  // The economical level only throws the obstacles aside, see run-track.js.
  quality(level) {
    const { shape } = this.ctx
    this.clear()
    this.frame(0)
    if (level && !this.piles.length) this.build()
    if (level) this.cut((level > 1 && shape.fine) || shape)
    if (level) this.ctx.scene.add(this.group)
    else this.ctx.scene.remove(this.group)
    for (const { troupe } of Object.values(this.sorts)) troupe.mesh.castShadow = level > 1
  }
  clear() {
    for (const w of this.wrecks) w.on = false
    for (const { list } of this.piles) for (const b of list) b.on = false
    this.busy = true
  }
  drop(pile, ...at) {
    const b = pile.list[pile.next++ % pile.list.length]
    fling(b, ...at)
    return b
  }
  // An obstacle was hit. "strong": the shield blasts it away.
  hit(item, x, strong, wall, accent) {
    const { calm, effects } = this.ctx
    const c = this.ctx.course
    const sort = this.sorts[item.type]
    const force = strong ? 1.7 : 1
    // Pieces fly ahead of Fino and to the sides, so that his lane is soon free again.
    const run = Math.max(c.speed, 6) * (strong ? 1.6 : 1.15)
    const bits = effects?.bits
    this.busy = true
    if (!sort) {
      item.strong = force
      const side = c.x > x + 0.2 ? 1 : c.x < x - 0.2 ? -1 : Math.random() < 0.5 ? 1 : -1
      const b = this.drop(this.caps, x + side * 1.1, 0.4, -c.z - 1.2, side * 1.6, 3.4, -run * 0.9, 13)
      b.axis.set(1, 0, 0)
      b.turn.setFromAxisAngle(way.set(0, 0, 1), Math.PI / 2)
      if (bits) for (let i = bits.many(26); i > 0; i--) bits.add(KIND.spark, c.x + (x - c.x) * 0.5, 0.7 + spread(0.4), -c.z - 0.9, spread(4), 1 + Math.random() * 4, -run + spread(4), sparks[i % 3], 0.05, 0.4 + Math.random() * 0.4, { fall: 11, drag: 0.8 })
      return
    }
    const wreck = this.wrecks.find((w) => !w.on) ?? this.wrecks.reduce((a, b) => (a.age > b.age ? a : b))
    Object.assign(wreck, { on: true, age: 0, type: item.type, row: this.wrecks.indexOf(wreck) })
    wreck.wall.copy(wall)
    wreck.accent.copy(accent)
    wreck.n = sort.parts.length
    const z = -item.z
    sort.parts.forEach((p, i) => {
      const b = wreck.bodies[i]
      const [px, py, pz] = p.at
      const away = px * 3.2 + (x - c.x) * 1.5 + spread(1.6)
      const lift = item.type === 'beam' ? 1.5 + Math.random() * 3 : 2.2 + py * 2.1 + Math.random() * 2.4
      fling(b, x + px, py, z + pz, away * force, lift * (strong ? 1.35 : 1), -run * (0.75 + Math.random() * 0.55), (3 + Math.random() * 8) * (calm ? 0.5 : 1))
      Object.assign(b, { joint: p.at, bone: p.bone, rest: p.rest, reach: p.reach, thin: p.thin, size: 1, life: LIFE - Math.random() * 0.7 })
    })
    if (item.type === 'crates') {
      for (let i = 0; i < 9; i++) this.drop(this.bars, x + spread(0.6), 0.6 + Math.random(), z + spread(0.3), spread(3.4) * force, 3 + Math.random() * 4, -run * (0.6 + Math.random() * 0.6), 4 + Math.random() * 7).size = 1
      for (let i = 0; i < 14; i++) this.drop(this.coins, x + spread(0.6), 0.7 + Math.random(), z + spread(0.3), spread(4) * force, 3 + Math.random() * 5, -run * (0.55 + Math.random() * 0.7), 5 + Math.random() * 9).size = 0.45
    }
    if (!bits) return
    // Dust, splinters and sparks
    for (let i = bits.many(12); i > 0; i--) bits.add(KIND.smoke, x + spread(0.9), 0.3 + Math.random() * 0.9, z + spread(0.3), spread(2.2), 0.8 + Math.random() * 1.6, -run * 0.7 + spread(1.5), earth[i % 2], 0.5 + Math.random() * 0.5, 0.6 + Math.random() * 0.5, { fall: -0.3, drag: 2.2, delay: Math.random() * 0.06 })
    for (let i = bits.many(28); i > 0; i--) bits.add(KIND.spark, x + spread(0.8), 0.5 + Math.random() * 0.9, z, spread(5) * force, 1.5 + Math.random() * 5, -run + spread(4), sparks[i % 3], 0.045 + Math.random() * 0.03, 0.4 + Math.random() * 0.5, { fall: 11, drag: 1 })
  }
  // A van or tram that was hit: how far it hops and tilts. Written into "out" as [up, tilt, sway, light].
  shake(item, dt, out) {
    const t = (item.age = (item.age || 0) + dt)
    const k = Math.exp(-t * 2.6)
    const heavy = item.type === 'tram' ? 0.4 : 1
    const calm = (this.ctx.calm ? 0.25 : 1) * (item.strong ?? 1)
    out[0] = Math.abs(Math.sin(t * 11)) * 0.2 * k * heavy * calm
    out[1] = Math.sin(t * 13) * 0.07 * k * heavy * calm
    out[2] = Math.sin(t * 9.5 + 1) * 0.09 * k * heavy * calm
    // Two long blinks with the headlights and rings of sound from the horn
    const beat = t < 0.35 || (t > 0.6 && t < 1.15)
    out[3] = t < 1.3 && (this.ctx.calm ? t < 1.1 : beat) ? 1 : 0
    const bits = this.ctx.effects?.bits
    const n = Math.floor(t / 0.16)
    if (out[3] && bits && n !== item.rings && !this.ctx.calm) {
      item.rings = n
      const front = -item.z + shapes[item.type].length / 2 + 0.3
      bits.add(KIND.ring, item.lane * 2.3, 1.15, front, 0, 0.5, -1.5, honk, 0.75, 0.42, { drag: 0.01 })
    }
  }
  frame(dt) {
    if (!this.busy || !this.rig) return
    dt = Math.min(dt, 0.05)
    this.busy = false
    for (const key in this.sorts) this.sorts[key].troupe.begin()
    for (const w of this.wrecks) {
      if (!w.on) continue
      w.age += dt
      w.on = false
      for (let i = 0; i < w.n; i++) {
        const b = w.bodies[i]
        if (b.on) move(b, dt)
        if (b.on) w.on = true
        this.rig.loose(w.row, b.bone, b.joint, b.x, b.y, b.z, b.turn, b.on ? shrink(b) : 0)
      }
      if (!w.on) continue
      this.busy = true
      const { troupe } = this.sorts[w.type]
      const { _wall, _accent, _seed } = troupe.mesh.geometry.attributes
      w.wall.toArray(_wall.array, troupe.n * 3)
      w.accent.toArray(_accent.array, troupe.n * 3)
      _seed.array.fill(0, troupe.n * 4, troupe.n * 4 + 4)
      for (const a of [_wall, _accent, _seed]) a.needsUpdate = true
      troupe.add(w.row, true)
    }
    for (const key in this.sorts) this.sorts[key].troupe.end()
    this.rig.upload()
    for (const { mesh, list } of this.piles) {
      let n = 0
      for (const b of list) {
        if (!b.on) continue
        move(b, dt)
        if (!b.on) continue
        mesh.setMatrixAt(n++, m4.compose(way.set(b.x, b.y, b.z), b.turn, size3.setScalar(shrink(b))))
        this.busy = true
      }
      mesh.count = n
      mesh.visible = n > 0
      if (n) mesh.instanceMatrix.needsUpdate = true
    }
  }
  dispose() {
    this.trash.forEach((t) => t.dispose())
  }
}
