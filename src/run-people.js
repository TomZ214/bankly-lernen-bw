import { Color } from 'three'
import { ARM_L, ARM_R, BIKE, CHEST, EAR_L, EAR_R, FORE_L, FORE_R, HEAD, HIP, joints, KNEE_L, KNEE_R, LEG_L, LEG_R, MOUTH, scene, TAIL, THING, THING_L, WHEEL_B, WHEEL_F, figures } from './run-cast'
import { Troupe } from './run-rig'
import { hash } from './run-row'

const SLOT = 5.4
const GROUND = 0.18
// Two strips on the pavement: next to the kerb, and between the lanterns and everything that stands there. NEAR = how close
// two people come to each other, their heads are wide.
const KERB = 4.1
const HOUSES = 5
const NEAR = 0.7
const TAU = Math.PI * 2
// Per quality level: how many people at once, how far ahead they exist, how many scenes are filled, where the simple shape starts
const LEVELS = [
  { most: 0, reach: 0, share: 0, near: 0, shade: 0 },
  { most: 0, reach: 0, share: 0, near: 0, shade: 0 },
  { most: 22, reach: 64, share: 0.8, near: 13, shade: 64 },
  { most: 44, reach: 104, share: 1, near: 30, shade: 64 },
]
export const MOST = LEVELS[3].most
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x))
const soft = (a, b, x) => {
  const t = clamp((x - a) / (b - a))
  return t * t * (3 - 2 * t)
}
const wrap = (a) => a - TAU * Math.round(a / TAU)
const pairs = (list) => list.map((p) => p.split(' ').map((c) => new Color(c)))
// Colours of the clothes: first and second cloth, one list for each stage
const clothes = [
  pairs(['#c8362e #2f6b3f', '#2f5d8c #f2c14e', '#e8a13a #7a3b2a', '#3f7d5a #f4e6c8', '#b5432f #f0d9a0', '#5a4a8c #f2b8a0']),
  pairs(['#f2c230 #2c5fb0', '#e2483d #f7ead0', '#1f8f8a #ffb84d', '#7a4fc0 #ffd9a0', '#2f6fd0 #ff8a5c', '#ef6f8f #38507a', '#35a06a #fff0c8']),
  pairs(['#f6e3b4 #d8483c', '#e8743a #2f6b6b', '#fff3da #6a3f8c', '#d8483c #ffd76a', '#3f8fb0 #fff0d0', '#c2386a #f5c35a', '#6f9a3e #f6e3b4']),
  pairs(['#c8483a #ffd08a', '#2f5a9a #ff9a5c', '#8c4fa8 #ffd9a0', '#1f8a7a #ffc46a', '#d8743a #f4e6c8', '#e0b23c #4a3f8c']),
]
// Joint angles and other numbers of one pose. Everything starts at 0 = the arms hang, the figure stands.
const names = ['hipX', 'hipY', 'hipZ', 'chestX', 'chestY', 'chestZ', 'headX', 'headY', 'headZ', 'swingL', 'outL', 'inL', 'bendL', 'swingR', 'outR', 'inR', 'bendR', 'legL', 'legR', 'wideL', 'wideR', 'kneeL', 'kneeR', 'tailX', 'tailY', 'earX', 'earZ', 'mouth', 'round', 'lid', 'lift', 'rise', 'thingX', 'thingZ', 'sideX']
const g = Object.fromEntries(names.map((n) => [n, 0]))
const sides = ['L', 'R']
// Slant of the elbows, and how far the arms stand away from the body in the file
const [EX, EY] = [Math.cos(0.72), Math.sin(0.72)]
const AWAY = 0.72

// The people on the pavement. They exist only near Fino: run-cast.js says who belongs to which part of the street.
export class People {
  constructor(ctx, rig, material, shade, group) {
    Object.assign(this, { ctx, rig, look: ctx.look })
    this.cast = figures(ctx.shape.leute)
    this.troupes = []
    for (const f of Object.values(this.cast)) {
      f.close = new Troupe(group, f.near, 8, material, shade)
      f.away = new Troupe(group, f.far, 14, material, shade)
      this.troupes.push(f.close, f.away)
    }
    this.pool = Array.from({ length: MOST }, () => ({ on: false }))
    this.slots = new Map()
    this.set = LEVELS[0]
    this.clock = 0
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
  // One more person. at: metres along the street, side: -1 left, 1 right, turn: 0 looks at the camera, act: see act()
  add(name, side, out, at, turn, act, more) {
    const cast = this.cast[name]
    let used = 0
    let free = null
    for (const a of this.pool)
      if (a.on) used++
      else free ??= a
    if (!cast || !free || used >= this.set.most) return null
    const row = this.rig.take()
    if (row < 0) return null
    const n = ++this.count
    const r = hash(at * 1.7 + n, side + 3)
    const q = hash(at * 0.9, side * 7 + n)
    const a = free
    Object.assign(a, { on: true, row, cast, side, x: side * out, z: -at, home: at, turn: side < 0 ? -turn : turn, act, r, q, speed: 0, size: 0.94 + r * 0.14, seat: 0, step: r * 9, yaw: 0, joy: 0, fear: 0, joyIn: -1, fearIn: -1, fade: 0, leg: 0, big: 1, met: 0, high: 0, mate: 0 })
    a.y = GROUND
    if (cast.head === 'baer') a.size *= 1.2
    if (cast.head === 'maus' || cast.head === 'igel') a.size *= 0.92
    if (cast.head === 'storch') a.leg = 0.38
    if (more) Object.assign(a, more)
    const set = clothes[Math.min(3, this.stageAt(at))]
    const [c1, c2] = a.colours || set[Math.floor(r * set.length)]
    const pattern = a.pattern ?? (q < 0.3 ? 0 : cast.body === 'mantel' ? 0 : 1 + Math.floor(q * 9) % 3)
    this.rig.note(row, 4, c1.r, c1.g, c1.b, pattern)
    this.rig.note(row, 8, c2.r, c2.g, c2.b, 0.86 + hash(q, 5) * 0.26)
    this.rig.note(row, 12, cast.lid.r, cast.lid.g, cast.lid.b, 0)
    a.colours = a.pattern = undefined
    return a
  }
  // Fills one part of the pavement.
  fill(k, side) {
    const at = k * SLOT
    const c = this.course
    const stage = this.stageAt(at)
    if (at < 6 || (c.finish && at > c.finish - 4) || this.ctx.passage.covers(at)) return
    const what = scene(k, side, stage)
    const r = hash(k * 1.37, side + 11)
    const q = hash(k * 2.9, side + 21)
    if (hash(k * 4.7, side + 31) > this.set.share) return
    this.count = 0
    const quay = stage === 3 && side > 0
    const one = (name, out, off, turn, act, more) => this.ctx.passage.covers(at + off) || this.add(name, side, out, at + off, turn, act, more)
    const pick = (...list) => list[Math.floor(q * list.length)]
    const kid = { size: 0.68 + r * 0.08, big: 1.14 }
    // Most people come towards the camera, so that one sees their faces. Each strip has one direction, also for cyclists:
    // away from the camera next to the kerb, towards it next to the houses. So nobody walks through anybody.
    const bike = what === 'bike'
    const walk = (name, off, speed = 0.85 + r * 0.4, more) => {
      const away = side > 0 && (bike || q > 0.55)
      return one(name, away ? KERB : HOUSES, off, away ? Math.PI : 0, 'walk', { speed: away ? -speed : speed, ...more })
    }
    if (what === 'hikers') {
      walk('wanderer', 0)
      if (r > 0.3) walk('wanderin', 1.5)
    } else if (what === 'bollen') {
      one('bollenhut', 5.7, 0, -0.75, 'wave', { colours: clothes[0][0], pattern: 0 })
      if (r > 0.35) one('bollenhut2', 5.5, 1.25, -1.0, 'chat', { mate: 1, pattern: 3 })
    } else if (what === 'mushrooms') {
      one('sammler', 5.9, 0, 0.7, 'pick')
      if (r > 0.6) one('ballonkind', 5.5, 1.6, -0.5, 'wave', kid)
    } else if (what === 'band') {
      one(stage === 0 ? 'musikant' : 'musikant2', 5.9, 0, -0.6, 'play')
      if (stage) one(pick('nachbarin', 'einkauf2', 'marktfrau'), 5.5, 1.7, 1.9, 'clap')
    } else if (what === 'stork') one('storch', 5.7, 0, -0.5, 'stand', { size: 1.08 })
    else if (what === 'kids') {
      one(pick('ballonkind', 'ballonkind2'), 5.45, 0, -0.5, 'hop', kid)
      one(pick('ballonkind2', 'ballonkind'), 5.8, 1.1, -0.7, 'wave', { size: 0.64, big: 1.14 })
      if (r > 0.6) one(pick('nachbarin', 'gast3', 'storch'), 6.0, -1.0, -0.6, 'stand')
    } else if (what === 'umbrellas') {
      walk(pick('schirm', 'schirm2', 'schirm3'), 0)
      if (r > 0.45) walk(pick('schirm2', 'schirm3', 'schirm'), 2.4)
    } else if (what === 'shopping') {
      walk(pick('einkauf', 'einkauf2'), 0)
      if (r > 0.6) walk('nachbar', -1.8)
    } else if (what === 'cafe') {
      // Same places as the chairs in run-props.js
      one(pick('gast', 'gast3', 'gast2'), 5.75, -0.72, Math.PI * 0 - 2.75, 'sit', { seat: 0.34, away: 1 })
      one(pick('gast2', 'gast', 'gast3'), 5.75, 0.72, -0.35, 'sit', { seat: 0.34 })
      if (r > 0.5) one('nachbarin', 6.05, 2.3, -0.9, 'stand')
    } else if (what === 'paper' || what === 'bench') {
      one(what === 'bench' ? pick('laterne2', 'gast3') : 'leser', quay ? 5.5 : 6.0, -0.35, -Math.PI / 2 + 0.25, 'sit', { seat: 0.36 })
      if (r > 0.4) one(pick('gast2', 'gast'), quay ? 5.5 : 6.0, 0.5, -Math.PI / 2 + 0.1, 'sit', { seat: 0.36 })
    } else if (what === 'post') {
      one('briefträger', 5.6, 0, -0.55, 'wave', { colours: clothes[1][0], pattern: 0 })
      if (r > 0.5) one('nachbarin', 6.1, -1.0, -0.9, 'chat', { mate: 1 })
    } else if (what === 'baker') {
      one('baecker', 5.9, 0, -0.7, 'stand', { colours: baker, pattern: 0 })
      if (r > 0.4) one(pick('einkauf', 'nachbar'), 5.5, 1.0, 2.2, 'chat')
    } else if (bike) walk('radler', 0, 3.2, { act: 'bike', size: 0.92 })
    else if (what === 'stall') {
      // Same place as the stall in run-props.js
      one('marktfrau', 6.42, 0, -1.2, 'wave', { colours: clothes[2][3] })
      one(pick('nachbar', 'einkauf2', 'einkauf', 'nachbarin'), 5.5, 1.5, 2.6, 'chat', { mate: 1 })
    } else if (what === 'fountain') {
      one(pick('nachbar', 'gast3', 'nachbarin'), 5.75, 1.5, -0.6, 'chat', { mate: 1 })
      one(pick('ballonkind', 'ballonkind2'), 5.6, -1.4, -0.5, 'hop', kid)
    } else if (what === 'chat') {
      one(pick('nachbar', 'nachbarin', 'gast3'), 5.5, -0.5, -2.7, 'chat', { mate: 1 })
      one(pick('nachbarin', 'storch', 'nachbar'), 5.6, 0.6, -0.4, 'chat')
    } else if (what === 'lanterns') {
      walk(pick('laterne', 'laterne2'), 0)
      if (r > 0.5) walk(pick('laterne2', 'laterne'), 1.3)
    } else if (what === 'lanternkids') {
      one('laternenkind', 5.5, 0, -0.5, 'hop', kid)
      one('laternenkind2', quay ? 5.5 : 5.7, 1.2, -0.5, 'wave', { size: 0.66, big: 1.14 })
    } else if (what === 'angler') one(pick('angler', 'angler2'), 5.95, 0, Math.PI / 2, 'fish', { seat: 0 })
  }
  // What happened to Fino moves the people around him, everyone a little later or earlier.
  react(e) {
    const good = e.type === 'right' || e.type === 'done'
    const bad = e.type === 'hurt' || e.type === 'wrong'
    if (!good && !bad && e.type !== 'sprint' && e.type !== 'power') return
    for (const a of this.pool) {
      if (!a.on || -a.z < this.course.z - 6 || -a.z > this.course.z + 70) continue
      if (bad) a.fearIn = 0.05 + a.q * 0.3
      else if (good || a.r > 0.4) a.joyIn = a.q * 0.45
      if (!bad && !good) a.brief = true
    }
  }
  // Goes on even while nobody looks: walking, moods
  live(a, dt) {
    if (a.joyIn >= 0 && (a.joyIn -= dt) < 0) a.joy = a.brief ? 1.1 : 2.4 + a.r * 0.9
    if (a.fearIn >= 0 && (a.fearIn -= dt) < 0) a.fear = 1.5 + a.r * 0.5
    if (a.joyIn < 0 && a.joy <= 0) a.brief = false
    a.joy = Math.max(0, a.joy - dt)
    a.fear = Math.max(0, a.fear - dt)
    if (!a.speed) return
    const bike = a.act === 'bike'
    const way = Math.sign(a.speed)
    // Whoever cheers or is frightened stops for a moment.
    let stop = bike ? 1 : 1 - Math.max(soft(0, 0.3, a.joy), soft(0, 0.3, a.fear))
    let out = way < 0 ? KERB : HOUSES
    for (const b of this.pool) {
      if (!b.on || b === a || b.side !== a.side) continue
      const off = (b.z - a.z) * way
      if (!b.speed) {
        // Walkers make room for everyone who stands there.
        if (Math.abs(off) < 1.4) out = Math.min(out, Math.abs(b.x) - NEAR)
      } else if (b.speed * way > 0 && off > 0 && Math.abs(b.x - a.x) < NEAR) {
        // Whoever comes close to the one in front walks a little slower than him.
        const slow = Math.min(1, Math.abs(b.speed / a.speed) * (b.going ?? 1)) * 0.9
        stop = Math.min(stop, slow + (1 - slow) * (bike ? soft(1.9, 3.4, off) : soft(0.85, 1.5, off)))
      }
    }
    a.x += (a.side * out - a.x) * Math.min(1, dt * 2.5)
    a.going = (a.going ?? 1) + (stop - (a.going ?? 1)) * Math.min(1, dt * 6)
    // Nobody walks into a tunnel or over a bridge without a pavement.
    const { passage } = this.ctx
    if (passage.covers(-a.z - a.speed * 0.5) && !passage.covers(-a.z)) {
      a.speed = -a.speed
      a.turn += Math.PI
    }
    a.z += a.speed * a.going * dt
    a.step += (Math.abs(a.speed) * a.going * dt * TAU) / (bike ? 2.4 : 0.95 * a.size)
  }
  act(a, t, dt, dist, calm) {
    for (const n of names) g[n] = 0
    const { r, q, act } = a
    const beat = t * (1.5 + r * 0.6) + r * 20
    const slow = calm ? 0.35 : 1
    // Breathing and shifting the weight
    g.chestX = Math.sin(beat) * 0.02
    g.outL = g.outR = 0.2 + Math.sin(beat) * 0.02
    g.bendL = g.bendR = 0.25
    g.hipZ = Math.sin(beat * 0.31) * 0.03
    g.headZ = Math.sin(beat * 0.31 + 1) * 0.05
    g.tailY = Math.sin(beat * 1.3) * 0.3
    g.tailX = Math.sin(beat * 0.7) * 0.1
    g.mouth = 0.42
    if (act === 'walk') {
      const s = Math.sin(a.step)
      const c = Math.cos(a.step)
      const k = a.going ?? 1
      g.legL = -s * 0.62 * k
      g.legR = s * 0.62 * k
      g.kneeL = (0.08 + 0.85 * Math.max(0, c)) * k
      g.kneeR = (0.08 + 0.85 * Math.max(0, -c)) * k
      g.lift = Math.abs(c) * 0.035 * k
      g.hipZ = s * 0.085 * k
      g.hipY = -s * 0.16 * k
      g.chestY = s * 0.26 * k
      g.chestX = 0.04
      g.headZ = -s * 0.06 * k
      g.swingL = s * 0.6 * k
      g.swingR = -s * 0.6 * k
      g.bendL = 0.35 + Math.max(0, -s) * 0.4
      g.bendR = 0.35 + Math.max(0, s) * 0.4
      g.tailY = s * 0.35
      g.earX = -Math.abs(c) * 0.12
    } else if (act === 'bike') {
      const p = a.step * 1
      g.rise = 0.235
      g.hipX = 0.2
      g.chestX = 0.24
      g.headX = -0.4
      g.swingL = g.swingR = -1.18
      g.outL = g.outR = 0.22
      g.bendL = g.bendR = 0.12
      g.legL = -1.0 + Math.sin(p) * 0.42
      g.legR = -1.0 - Math.sin(p) * 0.42
      g.kneeL = 0.95 + Math.cos(p) * 0.45
      g.kneeR = 0.95 - Math.cos(p) * 0.45
      g.hipZ = Math.sin(p) * 0.04
    } else if (act === 'sit') {
      g.rise = a.seat - 0.36
      g.legL = g.legR = -1.45
      g.wideL = 0.12
      g.wideR = -0.12
      g.kneeL = 1.35 + Math.sin(beat * 0.6) * 0.1
      g.kneeR = 1.35
      g.swingL = -0.45
      g.bendL = 0.9
    } else if (act === 'fish') {
      g.rise = -0.36
      g.legL = -1.35
      g.legR = -1.3
      g.kneeL = 1.2 + Math.sin(t * 1.3 + r * 9) * 0.25
      g.kneeR = 1.2 - Math.sin(t * 1.3 + r * 9 + 0.8) * 0.25
      g.wideL = 0.1
      g.wideR = -0.1
      g.chestX = 0.1
    } else if (act === 'chat') {
      // Two take turns with talking.
      const mine = Math.sin(t * 0.9 + a.home) * (a.mate ? 1 : -1)
      const say = soft(-0.1, 0.4, mine) * slow
      g.mouth = 0.3 + say * (0.35 + 0.45 * Math.abs(Math.sin(t * 9.3 + r * 7)))
      g.swingL = -0.7 * say - 0.1
      g.bendL = 0.5 + say * (0.9 + 0.35 * Math.sin(t * 3.4 + r))
      g.outL = 0.25 + say * (0.3 + 0.2 * Math.sin(t * 2.3))
      g.swingR = -0.45 * say
      g.bendR = 0.4 + say * (0.8 + 0.4 * Math.sin(t * 2.9 + 2))
      g.headX = -0.04 + Math.sin(t * 4.1 + r * 5) * 0.07 * (0.5 + say * 0.5)
      g.chestZ = Math.sin(t * 1.7) * 0.04 * say
    } else if (act === 'pick') {
      const down = soft(-0.2, 0.7, Math.sin(t * 0.55 + r * 9))
      g.hipX = 0.55 * down
      g.chestX = 0.45 * down
      g.headX = 0.1 * down
      g.swingL = -1.0 * down
      g.bendL = 0.3
      g.kneeL = g.kneeR = 0.7 * down
      g.legL = g.legR = -0.95 * down
      g.lift = -0.06 * down
    } else if (act === 'clap') {
      const c = Math.sin(t * 7 * slow)
      g.swingL = g.swingR = -1.1
      g.bendL = g.bendR = 0.9
      g.inL = -0.5 - c * 0.2
      g.inR = 0.5 + c * 0.2
      g.hipZ = Math.sin(t * 3.5) * 0.06 * slow
      g.mouth = 0.8
    } else if (act === 'hop') {
      const c = calm ? 0 : Math.abs(Math.sin(t * 5.2 + r * 5))
      g.lift = c * c * 0.17
      g.legL = g.legR = -0.35 * c
      g.kneeL = g.kneeR = 0.6 * c
      g.outL = 1.2 + 0.5 * c
      g.mouth = 0.9
      g.earX = -0.4 * c
    } else if (act === 'play') {
      g.hipZ = Math.sin(t * 2.9) * 0.08 * slow
      g.headZ = -Math.sin(t * 2.9) * 0.14 * slow
      g.headX = 0.08 + Math.sin(t * 5.8) * 0.04 * slow
      g.kneeL = g.kneeR = 0.12 + 0.1 * Math.sin(t * 5.8) * slow
      g.legL = g.legR = -g.kneeL * 0.5
      g.mouth = 0.6 + 0.3 * Math.sin(t * 4.3)
      g.lid = 0.25
    }
    this.hold(a, t, slow)
    // Waving, when Fino comes near
    const { hold } = a.cast
    const wave = act === 'wave' ? 1 : act === 'stand' || act === 'chat' || act === 'sit' ? (r > 0.45 ? 1 : 0) : act === 'walk' && !hold ? (q > 0.5 ? 1 : 0) : 0
    const see = soft(46, 32, dist) * soft(-2, 3, dist)
    const hello = wave * see * (hold === 'paper' || hold === 'accordion' || hold === 'tray' ? 0 : 1)
    if (hello > 0) {
      const w = Math.sin(t * 9.5 * (calm ? 0.35 : 1) + r * 6) * 0.42
      // The free hand waves.
      const left = !!hold && hold !== 'bags'
      const s = left ? 'L' : 'R'
      if (hold !== 'bags') {
        g['swing' + s] += (-0.25 - g['swing' + s]) * hello
        g['out' + s] += (2.35 + w * 0.35 - g['out' + s]) * hello
        g['bend' + s] += (0.1 - g['bend' + s]) * hello
        g['side' + 'X'] = left ? w * hello : -w * hello
        g.chestZ += (left ? -0.1 : 0.1) * hello
      }
      g.mouth += (0.85 - g.mouth) * hello
      g.headZ += (left ? -0.1 : 0.1) * hello
    }
    // Joy: arms up, jumping
    const joy = soft(0, 0.35, a.joy)
    if (joy > 0) {
      const b = t * (8.2 + r * 1.6) + r * 9
      const hop = calm || act === 'bike' ? 0 : Math.max(0, Math.sin(b))
      const up = act === 'sit' || act === 'fish' ? 0.25 : 1
      g.lift += hop * 0.3 * joy * up
      const busy = hold === 'accordion' || act === 'bike' ? 0 : 1
      for (const s of sides) {
        const free = busy * (s === 'R' && hold && hold !== 'bags' && hold !== 'paper' ? 0.35 : hold === 'tray' && s === 'L' ? 0 : 1)
        g['swing' + s] += (-0.2 - g['swing' + s]) * joy * free
        g['out' + s] += (2.5 + 0.2 * Math.sin(b + (s === 'L' ? 1 : 0)) - g['out' + s]) * joy * free
        g['bend' + s] += (0.25 - g['bend' + s]) * joy * free
        g['in' + s] *= 1 - joy * free
      }
      if (up > 0.5 && act !== 'bike') {
        g.legL += (-0.5 * hop - g.legL) * joy
        g.legR += (-0.2 * hop - g.legR) * joy
        g.kneeL += (1.0 * hop + 0.05 - g.kneeL) * joy
        g.kneeR += (0.6 * hop + 0.05 - g.kneeR) * joy
      }
      g.mouth += (1.15 - g.mouth) * joy
      g.headX -= 0.14 * joy
      g.earX -= 0.5 * hop * joy
      g.sideX *= 1 - joy
      g.lid -= 0.05 * joy
    }
    // Fright: hands to the cheeks, round mouth, wide eyes
    const fear = soft(0, 0.3, a.fear) * (act === 'bike' ? 0.5 : 1)
    if (fear > 0) {
      const w = Math.sin(t * 24) * 0.03 * slow
      const busy = hold === 'accordion' || act === 'bike' ? 0 : 1
      for (const s of sides) {
        const free = busy * (s === 'R' && hold && hold !== 'bags' && hold !== 'paper' ? 0 : hold === 'tray' && s === 'L' ? 0 : 1)
        g['swing' + s] += (-1.25 + w - g['swing' + s]) * fear * free
        g['out' + s] += (0.35 - g['out' + s]) * fear * free
        g['bend' + s] += (1.75 - g['bend' + s]) * fear * free
        g['in' + s] += ((s === 'L' ? -0.15 : 0.15) - g['in' + s]) * fear * free
      }
      g.chestX -= 0.16 * fear
      g.headX += (-0.08 + w - g.headX) * fear
      g.mouth += (1.0 - g.mouth) * fear
      g.round = fear
      g.lid -= 0.12 * fear
      g.earX += 0.5 * fear
      g.sideX *= 1 - fear
    }
    // Blinking
    const blink = (t * 0.9 + r * 40) % (2.6 + q * 2)
    if (blink < 0.16 && fear < 0.3) g.lid = Math.max(g.lid, Math.sin((blink / 0.16) * Math.PI) * 1.05)
  }
  // Arms that carry something
  hold(a, t, slow) {
    const { hold } = a.cast
    const w = Math.sin(t * 1.8 + a.r * 9)
    if (hold === 'umbrella') {
      g.swingR = -0.75
      g.outR = 0.12
      g.bendR = 1.55
      g.thingZ = -0.10 + w * 0.03
      g.thingX = 0.05 + w * 0.03 * slow
    } else if (hold === 'balloon') {
      g.swingR = -0.5
      g.outR = 0.35
      g.bendR = 1.2
      g.thingZ = w * 0.14 * slow
      g.thingX = Math.sin(t * 1.3 + a.q * 9) * 0.12 * slow - (a.speed || 0) * 0.1
    } else if (hold === 'stick') {
      g.swingR = -0.55 + (a.act === 'walk' ? -Math.sin(a.step) * 0.35 : 0)
      g.outR = 0.2
      g.bendR = 0.75
      g.thingX = 0.1
    } else if (hold === 'bags') {
      g.outL = g.outR = 0.3
      g.swingL *= 0.4
      g.swingR *= 0.4
      g.bendL = g.bendR = 0.12
      g.thingX = Math.sin(a.step + 0.6) * 0.18
    } else if (hold === 'basket') {
      g.outR = 0.38
      g.swingR *= 0.4
      g.bendR = 0.35
      g.thingX = Math.sin(a.step + 0.6) * 0.12
    } else if (hold === 'tray') {
      g.swingL = -0.85
      g.outL = 0.2
      g.bendL = 1.2
    } else if (hold === 'cup') {
      const sip = a.act === 'sit' ? soft(0.55, 0.85, Math.sin(t * 0.5 + a.r * 12)) : 0
      g.swingR = -0.7 - sip * 0.55
      g.outR = 0.15
      g.bendR = 1.0 + sip * 0.95
      g.inR = 0.25 + sip * 0.25
      g.thingX = -sip * 0.5
      g.headX -= sip * 0.12
      g.mouth *= 1 - sip * 0.8
    } else if (hold === 'paper') {
      g.swingL = g.swingR = -0.95
      g.outL = g.outR = 0.3
      g.bendL = g.bendR = 0.55
      g.headX = 0.16
      g.mouth = 0.2
    } else if (hold === 'accordion') {
      const pull = Math.sin(t * 2.9 * (slow < 1 ? 0.4 : 1))
      g.swingL = g.swingR = -0.75
      g.outL = g.outR = 0.42 + pull * 0.22
      g.bendL = g.bendR = 1.15
      g.inL = 0.05
      g.inR = -0.05
      g.thingZ = pull * 0.12
    } else if (hold === 'lantern') {
      g.swingR = -0.8
      g.outR = 0.2
      g.bendR = 0.9
      g.thingX = Math.sin(t * 2.2 + a.r * 9) * 0.06 + (a.act === 'walk' ? Math.sin(a.step * 2) * 0.04 : 0)
      g.thingZ = Math.sin(t * 1.7 + a.q * 9) * 0.07
    } else if (hold === 'rod') {
      g.swingR = -0.8
      g.outR = 0.15
      g.bendR = 0.6
      g.swingL = -0.95
      g.bendL = 0.8
      g.inL = -0.45
      g.thingX = 0.02 + Math.sin(t * 0.8 + a.r * 9) * 0.04
    }
  }
  pose(a, t, dt, dist) {
    const { rig } = this
    const c = this.course
    const { calm } = this.ctx
    const { row } = a
    this.act(a, t, dt, dist, calm)
    // Head and eyes follow Fino, as long as he is not behind them.
    const dx = c.x - a.x
    const dz = -c.z - a.z
    const flat = Math.hypot(dx, dz)
    let to = wrap(Math.atan2(dx, dz) - a.turn)
    let want = soft(60, 34, dist) * (a.act === 'chat' || a.act === 'pick' || a.act === 'clap' ? soft(26, 17, dist) : a.cast.hold === 'paper' ? soft(16, 11, dist) : 1)
    if (Math.abs(to) > 2.2) want = 0
    to = clamp(to, -1.35, 1.35)
    const yaw = to * want
    a.yaw += (yaw - a.yaw) * Math.min(1, dt * 5.5)
    const tip = clamp(Math.atan2(1.35 + c.y - (a.y + 1.1 * a.size), flat), -0.6, 0.6) * want
    const size = a.size * soft(0, 0.25, a.fade)
    rig.root(a.x, a.y + g.lift * a.size, a.z, a.turn, size)
    const stretch = 1 + a.leg
    const lid = a.cast.lid
    rig.note(row, 0, clamp(yaw - a.yaw * 0.8, -0.5, 0.5) * 0.7 + (want < 0.5 ? Math.sin(t * 0.6 + a.r * 20) * 0.12 : 0), clamp(tip * 0.7, -0.3, 0.3), g.lid, g.round ? 0 : soft(0.6, 1.1, g.mouth) * 0.7)
    rig.note(row, 12, lid.r, lid.g, lid.b, 0)
    rig.bone(row, joints, HIP, -1, g.hipX, g.hipY + a.yaw * 0.1, g.hipZ, 1, 1, 1, 0, g.rise + a.leg * 0.42, 0)
    rig.bone(row, joints, CHEST, HIP, g.chestX, g.chestY + a.yaw * 0.24, g.chestZ)
    rig.bone(row, joints, HEAD, CHEST, g.headX - tip * 0.7, g.headY + a.yaw * 0.62, g.headZ, a.big, a.big, a.big)
    const flop = a.cast.hold === 'umbrella' ? -0.9 : 0
    rig.bone(row, joints, EAR_L, HEAD, g.earX + flop, 0, g.earZ - g.lift * 0.8)
    rig.bone(row, joints, EAR_R, HEAD, g.earX * 0.9 + flop, 0, -g.earZ + g.lift * 0.8)
    rig.bone(row, joints, MOUTH, HEAD, 0, 0, 0, 1 - g.round * 0.38, Math.max(0.16, g.mouth * (1 + g.round * 0.3)), 1)
    rig.bone(row, joints, ARM_L, CHEST, g.swingL, g.inL, g.outL - AWAY)
    rig.bone(row, joints, ARM_R, CHEST, g.swingR, g.inR, AWAY - g.outR)
    if (g.sideX) {
      // Waving bends the elbow sideways.
      const left = !!a.cast.hold
      rig.bone(row, joints, FORE_L, ARM_L, 0, 0, left ? 0.35 + g.sideX : 0)
      if (!left) rig.bone(row, joints, FORE_R, ARM_R, 0, 0, -0.35 + g.sideX)
      else rig.bend(row, joints, FORE_R, ARM_R, EX, -EY, -g.bendR)
      if (!left) rig.bend(row, joints, FORE_L, ARM_L, EX, EY, -g.bendL)
    } else {
      rig.bend(row, joints, FORE_L, ARM_L, EX, EY, -g.bendL)
      rig.bend(row, joints, FORE_R, ARM_R, EX, -EY, -g.bendR)
    }
    rig.bone(row, joints, LEG_L, HIP, g.legL, 0, g.wideL, 1, stretch, 1)
    rig.bone(row, joints, KNEE_L, LEG_L, g.kneeL)
    rig.bone(row, joints, LEG_R, HIP, g.legR, 0, g.wideR, 1, stretch, 1)
    rig.bone(row, joints, KNEE_R, LEG_R, g.kneeR)
    rig.bone(row, joints, TAIL, HIP, g.tailX, g.tailY, 0)
    if (a.cast.hold) {
      rig.bone(row, joints, THING, FORE_R, g.thingX, 0, g.thingZ, 1, 1, 1, 0, 0, 0, true)
      rig.bone(row, joints, THING_L, FORE_L, g.thingX, 0, -g.thingZ, 1, 1, 1, 0, 0, 0, true)
    }
    if (a.act === 'bike') {
      rig.bone(row, joints, BIKE, -1, 0, 0, Math.sin(a.step) * 0.02)
      const roll = (a.home + Math.abs(a.z + a.home)) / 0.27 / a.size
      rig.bone(row, joints, WHEEL_F, BIKE, roll)
      rig.bone(row, joints, WHEEL_B, BIKE, roll)
    }
  }
  frame(dt, clock) {
    const { set, course: c } = this
    if (!set.most) return
    this.clock = clock
    const first = Math.floor((c.z - 9) / SLOT)
    const last = Math.floor((c.z + set.reach) / SLOT)
    const jumped = this.first === undefined || Math.abs(first - this.first) > 3 || !this.slots.size
    // Everyone behind the camera makes room for the next.
    for (const a of this.pool) if (a.on && (-a.z < c.z - 9 || -a.z > c.z + set.reach + 24)) this.leave(a)
    for (const k of this.slots.keys()) if (k < first || k > last) this.slots.delete(k)
    this.first = first
    for (let k = first; k <= last; k++) {
      if (this.slots.has(k)) continue
      this.slots.set(k, true)
      this.fill(k, -1)
      this.fill(k, 1)
    }
    for (const t of this.troupes) t.begin()
    const { camera, loose } = this.ctx
    const { dir } = this.look.now
    for (const a of this.pool) {
      if (!a.on) continue
      // They fade in far away and not while someone looks.
      a.fade = jumped ? 1 : a.fade + dt
      this.live(a, dt)
      const dist = -a.z - c.z
      const ahead = dist + 7.8
      if (!loose && (ahead < 0.5 || Math.abs(a.x) - 3.4 > ahead * camera.aspect * 1.15)) continue
      this.pose(a, clock, dt, dist)
      const casts = set.shade > 0 && dist < set.shade && dist > -6 - Math.abs(dir.z)
      ;(ahead < set.near ? a.cast.close : a.cast.away).add(a.row, casts)
    }
    for (const t of this.troupes) t.end()
  }
  dispose() {
    this.troupes.forEach((t) => t.dispose())
    for (const f of Object.values(this.cast)) {
      f.near.dispose()
      f.far.dispose()
    }
  }
}
const baker = [new Color('#fffaf0'), new Color('#f4ead8')]
