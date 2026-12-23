import { Color } from 'three'
import { join, scene } from './run-cast'
import { Troupe } from './run-rig'
import { hash } from './run-row'

const SLOT = 5.4
const GROUND = 0.18
const WATER = -0.72
// Per quality level: how many animals, how far ahead they exist, where the simple shape starts
const LEVELS = [
  { most: 0, reach: 0, near: 0 },
  { most: 0, reach: 0, near: 0 },
  { most: 18, reach: 56, near: 12 },
  { most: 42, reach: 84, near: 22 },
]
export const HERD = LEVELS[3].most
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x))
const soft = (a, b, x) => {
  const t = clamp((x - a) / (b - a))
  return t * t * (3 - 2 * t)
}
const { sin, cos, abs, PI } = Math
const wrap = (a) => a - PI * 2 * Math.round(a / (PI * 2))
const pairs = (list) => list.map((p) => p.split(' ').map((c) => new Color(c)))
const coats = {
  taube: pairs(['#aeb6c4 #6b7488', '#c9cdd6 #7a8296', '#8f97a8 #5a6276', '#e8e4dc #a89c90']),
  spatz: pairs(['#b98a58 #6a4a30', '#a87c50 #5a3e2a']),
  ente: pairs(['#cfd3d0 #1f7a4d', '#b98f62 #9a7248']),
  kueken: pairs(['#ffd95a #ffe27a']),
  mieze: pairs(['#e89a48 #b8662a', '#8f8a96 #5a5662', '#3a3640 #2a2730', '#f2e4d0 #c99a68']),
  dackel: pairs(['#8a4a26 #d8964e', '#3a2a28 #c07a40', '#c0803e #e8b878']),
  falter: pairs(['#ffb52e #ff7a2e', '#7fc4ff #3f7fe0', '#ffe46a #ffb83a', '#ff9ac2 #d8508c']),
  motte: pairs(['#f0e2c4 #cdb890']),
  hoernchen: pairs(['#b4602c #c8703a', '#8a4a2a #a05a34']),
  schwan: pairs(['#ffffff #ffffff']),
  fledermaus: pairs(['#5a4468 #7a5c8c']),
}
// Joints as in media/3d/tiere.py, in the axes of three.js
const bones = {
  taube: [[0, 0.1, 0], [0, 0.21, 0.09], [0.05, 0.195, 0], [0.17, 0.205, 0], [-0.05, 0.195, 0], [-0.17, 0.205, 0], [0, 0.15, -0.1], [0, 0.1, 0]],
  schwan: [[0, 0, 0], [0, 0.14, 0.27], [0, 0.32, 0.39], [0, 0.6, 0.33], [0, 0.77, 0.42], [0.17, 0.2, 0.15], [-0.17, 0.2, 0.15]],
  ente: [[0, 0, 0], [0, 0.13, 0.12]],
  mieze: [[0, 0, 0], [0, 0.3, 0.04], [0, 0.05, -0.16], [0.1, 0.04, -0.24], [0.21, 0.05, -0.19], [0.07, 0.445, 0.05], [-0.07, 0.445, 0.05]],
  dackel: [[0, 0.2, 0], [0, 0.35, 0.27], [0, 0.23, -0.27], [0, 0.31, -0.37], [0.064, 0.17, 0.2], [-0.064, 0.17, 0.2], [0.064, 0.17, -0.2], [-0.064, 0.17, -0.2], [0.075, 0.435, 0.3], [-0.075, 0.435, 0.3]],
  falter: [[0, 0, 0], [0.004, 0.003, 0], [-0.004, 0.003, 0]],
  fledermaus: [[0, 0, 0], [0.03, 0.03, 0], [0.15, 0.03, 0], [-0.03, 0.03, 0], [-0.15, 0.03, 0]],
  hoernchen: [[0, 0, 0], [0, 0.22, 0.02], [0, 0.05, -0.09], [0, 0.3, -0.17]],
}

// Birds, cats, dogs and butterflies beside the street. Like the people they exist only near Fino.
export class Animals {
  constructor(ctx, rig, material, shade, group) {
    Object.assign(this, { ctx, rig })
    this.herds = {}
    for (const name of Object.keys(bones)) {
      const shapes = [join([ctx.shape.leute[name]]), join([ctx.shape.leute[name + '_']])]
      this.herds[name] = { shapes, close: new Troupe(group, shapes[0], 12, material, shade), away: new Troupe(group, shapes[1], 26, material, shade) }
    }
    this.troupes = Object.values(this.herds).flatMap((h) => [h.close, h.away])
    this.pool = Array.from({ length: HERD }, () => ({ on: false }))
    this.slots = new Set()
    this.set = LEVELS[0]
  }
  quality(level) {
    this.set = LEVELS[level]
    this.clear()
  }
  attach(course) {
    this.course = course
    this.clear()
  }
  clear() {
    for (const a of this.pool) if (a.on) this.leave(a)
    this.slots.clear()
  }
  leave(a) {
    a.on = false
    this.rig.give(a.row)
  }
  stageAt(z) {
    const { starts } = this.course
    let n = 0
    while (n + 1 < starts.length && starts[n + 1] <= z) n++
    return n
  }
  add(kind, coat, x, y, at, turn, size) {
    let used = 0
    let free = null
    for (const a of this.pool)
      if (a.on) used++
      else free ??= a
    if (!free || used >= this.set.most) return null
    const row = this.rig.take()
    if (row < 0) return null
    const r = hash(at * 3.1, x * 5.3)
    const list = coats[coat]
    const [c1, c2] = list[Math.floor(hash(at * 1.3, x + 2) * list.length)]
    Object.assign(free, { on: true, kind, coat, row, x, y, z: -at, x0: x, y0: y, z0: -at, turn, size: size * (0.93 + r * 0.14), r, q: hash(at, x), fly: -1, joy: 0, fade: 0, yaw: 0, away: 0, vx: 0, vy: 0, vz: 0 })
    this.rig.note(row, 4, c1.r, c1.g, c1.b, 0)
    this.rig.note(row, 8, c2.r, c2.g, c2.b, 1)
    this.rig.note(row, 12, c1.r * 0.7, c1.g * 0.7, c1.b * 0.7, 0)
    return free
  }
  fill(k, side) {
    const at = k * SLOT
    const c = this.course
    if (at < 8 || (c.finish && at > c.finish - 4) || this.ctx.passage.covers(at)) return
    const stage = this.stageAt(at)
    const what = scene(k, side, stage)
    const quay = stage === 3 && side > 0
    const r = hash(k * 5.1, side + 41)
    const q = hash(k * 2.3, side + 51)
    const add = (kind, out, y, off, turn = 0, size = 1, coat = kind) => this.add(kind, coat, side * out, y, at + off, turn, size)
    const flock = (n, out, off, coat = 'taube') => {
      for (let i = 0; i < n; i++) {
        const a = i * 2.4 + r * 6
        const d = 0.28 + 0.24 * Math.sqrt(i)
        add('taube', out + cos(a) * d * 0.75, GROUND, off + sin(a) * d * 1.5, a * 1.7, coat === 'taube' ? 1.15 : 0.72, coat)
      }
    }
    if (stage === 0) {
      if (r < 0.55) for (let i = 0; i < 2 + q * 2; i++) add('falter', 6.3 + i * 0.5 + q, 0.7 + i * 0.25, i * 1.1, q * 6 + i, 1.7)
      else if (r < 0.72) add('hoernchen', 6.2, GROUND, 0.4, side < 0 ? 0.9 : -0.9, 1.35)
      else if (r < 0.84) flock(4, 4.7, 0, 'spatz')
      else if (what && r > 0.93) add('dackel', 5.35, GROUND, 1.9, side < 0 ? 0.7 : -0.7, 1.15)
      return
    }
    if (quay) {
      if (r < 0.3) add('schwan', 9.5 + q * 4, WATER, 0, q * 6, 1.5)
      if (r < 0.14) add('schwan', 10.8 + q * 4, WATER, 1.4, q * 6 + 0.5, 1.45)
      else if (r > 0.62) {
        add('ente', 9.2 + q * 3, WATER, 0, 0.4, 1.7)
        for (let i = 1; i < 4; i++) add('ente', 9.2 + q * 3 - i * 0.12, WATER, i * 0.55, 0.4, 0.85, 'kueken')
      }
    } else if ((what === 'paper' || what === 'bench') && hash(k * 1.37, side + 11) <= 0.4) add('mieze', 6.08, GROUND + 0.33, 0.55, side < 0 ? 1.2 : -1.2, 1.05)
    else if (r < 0.3 && what !== 'cafe') flock(3 + Math.floor(q * 4), 4.75, -0.6)
    else if (r < 0.45) flock(4 + Math.floor(q * 3), what === 'cafe' ? 4.9 : 4.6, 1.2, 'spatz')
    else if (r < 0.6 && what) add('dackel', 5.35, GROUND, -1.7, side < 0 ? 0.8 : -0.8, 1.15)
    else if (r < 0.72) add('mieze', 6.3, GROUND, -1.9, side < 0 ? 1.0 : -1.0, 1.05)
    if (stage === 3) {
      // Moths and bats live around the lanterns, see lamp() in run-town.js.
      const out = (side < 0 ? 4.55 : 5.6) - 0.55
      if (k % 3 === 0) for (let i = 0; i < 2; i++) add('falter', out, 3.45, 2.7, i * 3 + q * 6, 1.1, 'motte')
      else if (q > 0.45) add('fledermaus', 6 + q, 5.2 + r, 0, 0, 1.25)
    }
  }
  react(e) {
    if (e.type !== 'right' && e.type !== 'done') return
    for (const a of this.pool) if (a.on) a.joy = 2 + a.r
  }
  // ---- How each kind moves. t: clock, d: metres ahead of Fino
  taube(a, t, dt, d, calm) {
    const { rig } = this
    const j = bones.taube
    const { row } = a
    // Everyone takes off a little later than the first one.
    if (a.fly < 0 && d < 11.5 + a.q * 2.5 && d > -4) {
      a.fly = 0
      const over = a.r > 0.72
      a.vx = Math.sign(a.x0) * (over ? -1.5 - a.q * 2 : 0.5 + a.q * 1.4)
      a.vy = 3.6 + a.r * 1.7
      a.vz = -7 - a.q * 5
      a.aim = Math.atan2(a.vx, a.vz)
    }
    if (a.fly >= 0) {
      a.fly += dt
      const go = soft(0, 0.45, a.fly)
      a.x += a.vx * go * dt
      a.y += a.vy * go * dt * (0.75 + 0.35 * sin(a.fly * 2.2))
      a.z += a.vz * go * dt
      a.turn += wrap(a.aim - a.turn) * Math.min(1, dt * 9)
      if (a.y > 13) a.away = 1
      const w = t * (calm ? 11 : 27) + a.r * 9
      const flap = sin(w) * 0.95 + 0.15
      rig.root(a.x, a.y, a.z, a.turn, a.size, -0.35 * go, sin(t * 3 + a.r * 9) * 0.2)
      rig.bone(row, j, 0, -1)
      rig.bone(row, j, 1, 0, 0.25)
      rig.bone(row, j, 2, 0, 0, 0, flap)
      rig.bone(row, j, 3, 2, 0, 0, sin(w - 0.9) * 0.75)
      rig.bone(row, j, 4, 0, 0, 0, -flap)
      rig.bone(row, j, 5, 4, 0, 0, -sin(w - 0.9) * 0.75)
      rig.bone(row, j, 6, 0, 0.1, 0, 0, 1.5, 1, 1)
      rig.bone(row, j, 7, 0, 1.2, 0, 0, 0.8, 0.8, 0.8)
      return
    }
    // Pecking, looking around, a few steps
    const beat = t * (0.8 + a.r * 0.5) + a.r * 30
    const peck = soft(0.1, 0.45, sin(beat))
    const pick = peck * (0.75 + 0.25 * sin(t * 13 + a.q * 9))
    const step = soft(0.5, 0.9, sin(beat * 0.61 + 2))
    a.x = a.x0 + sin(beat * 0.37) * 0.12
    a.z = a.z0 + cos(beat * 0.31) * 0.16
    rig.root(a.x, a.y + abs(sin(t * 11)) * 0.02 * step, a.z, a.turn + sin(beat * 0.37) * 0.9, a.size)
    rig.bone(row, j, 0, -1, pick * 0.55)
    rig.bone(row, j, 1, 0, pick * 1.0, (1 - peck) * sin(beat * 2.3) * 0.7, 0, 1, 1, 1, 0, 0, step * sin(t * 11) * 0.02)
    // Folded wings lie along the back.
    for (let i = 2, s = 1; i < 6; i += 2, s = -1) {
      rig.bone(row, j, i, 0, 0, s * 1.42, s * -1.0, 0.62, 1, 0.75, s * 0.012, -0.012, 0.045)
      rig.bone(row, j, i + 1, i, 0, s * 0.12, 0, 0.62, 1, 0.8)
    }
    rig.bone(row, j, 6, 0, -0.15)
    rig.bone(row, j, 7, -1)
  }
  falter(a, t, dt, d, calm) {
    const { rig } = this
    const slow = calm ? 0.4 : 1
    const u = t * (0.5 + a.r * 0.25) * slow + a.r * 40
    const moth = a.coat === 'motte'
    const wide = moth ? 0.42 : 1.1
    const v = moth ? u * 3.4 + a.q * 3 : u
    a.x = a.x0 + sin(v * 1.3) * wide + sin(v * 2.9) * wide * 0.3
    a.y = a.y0 + sin(v * 2.1 + 1) * (moth ? 0.3 : 0.35) + (moth ? 0 : 0.1 * sin(t * 7 * slow))
    a.z = a.z0 + cos(v * 1.1) * wide * 1.2
    const flap = 0.35 + 0.95 * abs(sin(t * (moth ? 15 : 8.5) * slow + a.r * 9))
    rig.root(a.x, a.y, a.z, v * 1.2 + a.q * 6, a.size, -0.45, 0)
    rig.bone(a.row, bones.falter, 0, -1)
    rig.bone(a.row, bones.falter, 1, 0, 0, 0, flap)
    rig.bone(a.row, bones.falter, 2, 0, 0, 0, -flap)
  }
  fledermaus(a, t, dt, d, calm) {
    const { rig } = this
    const j = bones.fledermaus
    const slow = calm ? 0.4 : 1
    const u = t * 0.8 * slow + a.r * 40
    a.x = a.x0 + sin(u * 1.3) * 1.7
    a.y = a.y0 + sin(u * 2.7) * 0.5
    a.z = a.z0 + cos(u * 0.9) * 3
    const w = t * 13 * slow + a.r * 9
    const flap = sin(w) * 0.75
    rig.root(a.x, a.y + cos(w) * -0.03, a.z, Math.atan2(cos(u * 1.3) * 2.2, -sin(u * 0.9) * 2.7) * 0.6, a.size, 0.5, cos(u * 1.3) * -0.35)
    rig.bone(a.row, j, 0, -1)
    rig.bone(a.row, j, 1, 0, 0, flap * 0.5, flap)
    rig.bone(a.row, j, 2, 1, 0, sin(w - 1) * 0.4, sin(w - 1) * 0.8)
    rig.bone(a.row, j, 3, 0, 0, -flap * 0.5, -flap)
    rig.bone(a.row, j, 4, 3, 0, -sin(w - 1) * 0.4, -sin(w - 1) * 0.8)
  }
  // The head follows Fino
  follow(a, dt, d, reach, most) {
    const c = this.course
    const to = wrap(Math.atan2(c.x - a.x, -c.z - a.z) - a.turn)
    const want = d < reach && abs(to) < 2.4 ? clamp(to, -most, most) : 0
    a.yaw += (want - a.yaw) * Math.min(1, dt * 6)
    this.rig.note(a.row, 0, clamp((to - a.yaw) * 0.5, -0.3, 0.3), 0.05, (a.fade * 1.1 + a.r * 40) % 4 < 0.12 ? 1 : a.sleepy || 0, 0)
    return a.yaw
  }
  mieze(a, t, dt, d, calm) {
    const { rig } = this
    const j = bones.mieze
    a.sleepy = d > 30 ? 0.5 : 0.12
    const yaw = this.follow(a, dt, d, 34, 1.5)
    const b = t * (1.1 + a.r * 0.3) * (calm ? 0.5 : 1) + a.r * 20
    rig.root(a.x, a.y, a.z, a.turn, a.size)
    rig.bone(a.row, j, 0, -1, 0, yaw * 0.12, 0, 1, 1 + sin(b * 1.4) * 0.012, 1)
    rig.bone(a.row, j, 1, 0, sin(b * 0.7) * 0.04, yaw * 0.88, sin(b * 0.4) * 0.08)
    rig.bone(a.row, j, 2, 0, 0, sin(b) * 0.2)
    rig.bone(a.row, j, 3, 2, 0, sin(b - 0.7) * 0.3)
    rig.bone(a.row, j, 4, 3, soft(0.2, 0.9, sin(b * 1.3)) * -0.9, sin(b - 1.4) * 0.5)
    const twitch = soft(0.94, 1, sin(b * 2.1)) * 0.5
    rig.bone(a.row, j, 5, 1, 0, 0, -twitch)
    rig.bone(a.row, j, 6, 1, 0, 0, twitch * 0.3)
  }
  dackel(a, t, dt, d, calm) {
    const { rig } = this
    const j = bones.dackel
    const yaw = this.follow(a, dt, d, 40, 1.2)
    const glad = Math.max(soft(32, 18, d) * soft(-6, 0, d), soft(0, 0.5, a.joy))
    const slow = calm ? 0.35 : 1
    const wag = sin(t * (9 + 9 * glad) * slow + a.r * 9)
    const hop = calm ? 0 : Math.max(0, sin(t * 8.5 + a.r * 9)) * glad
    rig.root(a.x, a.y, a.z, a.turn, a.size)
    rig.bone(a.row, j, 0, -1, -0.16 * hop, wag * -0.07 * (0.4 + glad), wag * 0.05 * glad, 1, 1, 1, 0, 0.05 * hop, 0)
    rig.bone(a.row, j, 1, 0, -0.12 * glad + 0.1 * hop, yaw * 0.9, sin(t * 0.9 + a.r * 9) * 0.16)
    rig.bone(a.row, j, 2, 0, 0, wag * 0.6)
    rig.bone(a.row, j, 3, 2, 0, sin(t * (9 + 9 * glad) * slow + a.r * 9 - 0.8) * 0.5)
    for (let i = 4; i < 8; i++) rig.bone(a.row, j, i, 0, i < 6 ? -0.5 * hop : 0.16 * hop)
    rig.bone(a.row, j, 8, 1, 0, 0, 0.12 + hop * 0.5)
    rig.bone(a.row, j, 9, 1, 0, 0, -0.12 - hop * 0.5)
  }
  hoernchen(a, t, dt, d, calm) {
    const { rig } = this
    const j = bones.hoernchen
    const yaw = this.follow(a, dt, d, 24, 1.0)
    // It hops into the grass when Fino is close.
    if (a.fly < 0 && d < 9) a.fly = 0
    let up = 0
    if (a.fly >= 0) {
      a.fly += dt
      a.turn += wrap(Math.sign(a.x0) * 1.9 - a.turn) * Math.min(1, dt * 10)
      a.x += Math.sign(a.x0) * dt * 2.6
      up = abs(sin(a.fly * 9)) * 0.2
      if (abs(a.x) > 9.5) a.away = 1
    }
    const nibble = a.fly < 0 ? sin(t * 12) * soft(-0.2, 0.2, sin(t * 0.9 + a.r * 9)) * (calm ? 0.3 : 1) : 0
    const b = sin(t * 1.6 + a.r * 9)
    rig.root(a.x, a.y + up, a.z, a.turn, a.size, up * 1.2)
    rig.bone(a.row, j, 0, -1, 0.05)
    rig.bone(a.row, j, 1, 0, 0.1 + nibble * 0.05, yaw * 0.9)
    rig.bone(a.row, j, 2, 0, b * 0.08 + up * 2)
    rig.bone(a.row, j, 3, 2, b * 0.14 + up)
  }
  swim(a, t, dt, slow) {
    const b = t * 0.12 * slow + a.r * 30
    a.x = a.x0 + sin(b * 1.7) * 0.8
    a.z = a.z0 + sin(b) * 1.8
    a.turn = Math.atan2(cos(b * 1.7) * 1.36, cos(b) * 1.8)
    return sin(t * 1.3 * slow + a.r * 20)
  }
  schwan(a, t, dt, d, calm) {
    const { rig } = this
    const j = bones.schwan
    const wave = this.swim(a, t, dt, calm ? 0.5 : 1)
    const open = soft(0, 0.6, a.joy) + 0.12 * soft(0.6, 1, sin(t * 0.4 + a.r * 20))
    const flap = open * (0.9 + 0.35 * sin(t * (calm ? 3 : 9)))
    const bow = sin(t * 0.5 + a.r * 9) * 0.12 - open * 0.15
    rig.root(a.x, a.y + wave * 0.02, a.z, a.turn, a.size, wave * 0.02, wave * 0.025)
    rig.bone(a.row, j, 0, -1)
    rig.bone(a.row, j, 1, 0, bow)
    rig.bone(a.row, j, 2, 1, -bow * 0.6, sin(t * 0.37 + a.r) * 0.25)
    rig.bone(a.row, j, 3, 2, bow, sin(t * 0.37 + a.r) * 0.3)
    rig.bone(a.row, j, 4, 3, -bow * 0.8, sin(t * 0.61 + a.r * 5) * 0.4)
    rig.bone(a.row, j, 5, 0, -0.25 * flap, 0, 0.85 * flap)
    rig.bone(a.row, j, 6, 0, -0.25 * flap, 0, -0.85 * flap)
  }
  ente(a, t, dt, d, calm) {
    const { rig } = this
    const wave = this.swim(a, t, dt, calm ? 0.5 : 1)
    // Now and then the head goes under water.
    const dive = a.coat === 'ente' ? soft(0.9, 1, sin(t * 0.45 + a.r * 20)) : 0
    rig.root(a.x, a.y + wave * 0.02, a.z, a.turn, a.size, wave * 0.05 + dive * 0.7, wave * 0.05)
    rig.bone(a.row, bones.ente, 0, -1)
    rig.bone(a.row, bones.ente, 1, 0, sin(t * 2 + a.r * 9) * 0.08 + dive * 0.6, sin(t * 0.7 + a.r * 9) * 0.5 * (1 - dive))
  }
  frame(dt, clock) {
    const { set, course: c } = this
    if (!set.most) return
    const first = Math.floor((c.z - 9) / SLOT)
    const last = Math.floor((c.z + set.reach) / SLOT)
    for (const a of this.pool) if (a.on && (a.away || -a.z < c.z - 9 || -a.z > c.z + set.reach + 40)) this.leave(a)
    for (const key of this.slots) if (key < first * 2 || key > last * 2 + 1) this.slots.delete(key)
    for (let k = first; k <= last; k++)
      for (let side = -1; side < 2; side += 2) {
        const key = k * 2 + (side > 0 ? 1 : 0)
        if (this.slots.has(key)) continue
        this.slots.add(key)
        this.fill(k, side)
      }
    for (const t of this.troupes) t.begin()
    const { camera, loose, calm } = this.ctx
    for (const a of this.pool) {
      if (!a.on) continue
      a.fade += dt
      a.joy = Math.max(0, a.joy - dt)
      const d = -a.z - c.z
      const ahead = d + 7.8
      if (!loose && a.fly < 0 && (ahead < 0.5 || abs(a.x) - 3 > ahead * camera.aspect * 1.15)) continue
      this[a.kind](a, clock, dt, d, calm)
      const herd = this.herds[a.kind]
      ;(ahead < set.near ? herd.close : herd.away).add(a.row, ahead < 24 && set.near > 0)
    }
    for (const t of this.troupes) t.end()
  }
  dispose() {
    this.troupes.forEach((t) => t.dispose())
    for (const { shapes } of Object.values(this.herds)) shapes.forEach((g) => g.dispose())
  }
}
