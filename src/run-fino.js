import { Euler, Group, Matrix4, Quaternion, Vector3, Vector4 } from 'three'
import { LANE, shapes } from './run-course'
import { Blot, Body, Hat } from './run-fur'
import { hats } from './run-hats'
import { bones } from './run-models'
import { antics, dance, shake, trick, tricks, tumble } from './run-moves'
import { Shield } from './run-shield'
import { Steps } from './run-steps'

const ease = (rate, dt) => 1 - Math.exp(-rate * dt)
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x))
const soft = (a, b, x) => {
  const t = clamp((x - a) / (b - a))
  return t * t * (3 - 2 * t)
}
const bump = (x) => Math.max(0, Math.cos(clamp(x, -1, 1) * Math.PI * 0.5)) ** 2
const TAU = Math.PI * 2
// Hair below each hat: height from which it is pressed flat, reach to the side, strength, size of the tuft, how much higher the rim sits at the back
const press = {
  muetze: [1.43, 0.62, 0.95, 0.05, 0.1],
  brille: [9, 1, 0, 1],
  hoerer: [9, 1, 0, 0.8],
  helm: [1.4, 0.62, 0.95, 0.05, 0.14],
  bollenhut: [1.45, 0.62, 0.95, 0.05, 0.14],
  krone: [1.46, 0.34, 0.9, 0.12, 0.14],
}
// All values of a pose. The body moves softly from one pose to the next.
const channels = [
  'lift', 'pitch', 'yaw', 'roll', 'shiftX', 'shiftZ', 'size',
  'hipX', 'hipY', 'hipZ', 'chestX', 'chestY', 'chestZ', 'headX', 'headY', 'headZ',
  'thighL', 'thighR', 'splayL', 'splayR', 'kneeL', 'kneeR', 'footL', 'footR', 'toeL', 'toeR',
  'swingL', 'swingR', 'outL', 'outR', 'twistL', 'twistR', 'elbowL', 'elbowR', 'wayL', 'wayR', 'handL', 'handR', 'fistL', 'fistR',
  'tailX', 'tailY', 'curl', 'puffed', 'earX', 'earY', 'earZ', 'earL', 'earR',
  'smile', 'open', 'round', 'wide', 'browL', 'browR', 'browTilt', 'lid', 'lidTilt', 'cheek', 'pupil',
]
// Outermost points of his body, relative to a joint
const round = [['kopf', 0, 0.86, -0.05], ['kopf', 0, 0.5, -0.46], ['kopf', 0, 0.45, 0.42], ['tasche', 0, 0.05, -0.24], ['tasche', 0, -0.26, -0.24], ['huefte', 0, 0, -0.24], ['knieL', 0, 0, 0.1], ['knieR', 0, 0, 0.1]]
// The face changes at its own pace.
const isFace = new Set(channels.slice(channels.indexOf('smile')))

// A weight on a spring, for everything that follows the body
class Spring {
  constructor(stiff, damp) {
    Object.assign(this, { stiff, damp, x: 0, v: 0 })
  }
  step(goal, push, dt) {
    this.v += ((goal - this.x) * this.stiff - this.v * this.damp + push) * dt
    this.x += this.v * dt
    return this.x
  }
}

// The tie: five weights on a cord. Lives in the axes of the chest, so only the difference to its rest is drawn.
class Cord {
  constructor() {
    this.rest = [0.7, 0.64, 0.575, 0.51, 0.45].map((y, i) => new Vector3(0, y, [0.215, 0.242, 0.258, 0.262, 0.256][i]))
    this.at = this.rest.map((v) => v.clone())
    this.old = this.rest.map((v) => v.clone())
    this.out = this.rest.map(() => new Vector4())
    this.d = new Vector3()
  }
  // pull: gravity, wind and jolts in the axes of the chest
  step(pull, h) {
    const { rest, at, old, d } = this
    for (let i = 1; i < 5; i++) {
      d.copy(at[i]).sub(old[i]).multiplyScalar(0.965)
      old[i].copy(at[i])
      at[i].add(d).addScaledVector(pull, h * h)
      // Cloth has some stiffness of its own.
      at[i].x += (rest[i].x - at[i].x) * 0.02
    }
    for (let n = 0; n < 3; n++)
      for (let i = 1; i < 5; i++) {
        d.copy(at[i]).sub(at[i - 1])
        const long = d.length() || 0.001
        const want = 0.0635
        const k = (long - want) / long
        at[i].addScaledVector(d, i > 1 ? -k * 0.5 : -k)
        if (i > 1) at[i - 1].addScaledVector(d, k * 0.5)
        // Belly and chin are in the way.
        const y = at[i].y
        const belly = 0.262 - Math.max(0, y - 0.6) * 0.42 - at[i].x * at[i].x * 1.4
        if (at[i].z < belly) at[i].z = belly
        if (y > 0.8) at[i].y = 0.8
      }
  }
  write() {
    for (let i = 0; i < 5; i++) {
      const a = this.at[i]
      const b = this.rest[i]
      this.out[i].set(a.x - b.x, a.y - b.y, a.z - b.z, 0)
    }
    return this.out
  }
}

export class Fino {
  constructor(ctx) {
    Object.assign(this, { ctx, shape: ctx.shape, look: ctx.look, calm: ctx.calm })
    this.root = new Group()
    ctx.scene.add(this.root)
    this.body = new Body(ctx, this.root)
    this.shield = new Shield(ctx)
    this.blot = new Blot(ctx)
    this.steps = new Steps(ctx)
    this.cord = new Cord()
    this.body.u.uTie.value = this.cord.out
    this.hat = new Hat(ctx, this.root, this.body)

    // Skeleton: "at" is the joint, "way" the distance from the parent, "m" the matrix relative to the model
    this.index = {}
    this.bones = bones.map(([name, parent, at], i) => {
      this.index[name] = i
      const from = parent === null ? [0, 0, 0] : bones[this.index[parent]][2]
      return { name, parent: parent === null ? -1 : this.index[parent], at: new Vector3(...at), way: new Vector3(at[0] - from[0], at[1] - from[1], at[2] - from[2]), q: new Quaternion(), scale: new Vector3(1, 1, 1), m: new Matrix4() }
    })
    this.base = new Matrix4()
    this.cap = new Matrix4()
    this.goal = {}
    this.now = {}
    for (const k of channels) this.goal[k] = this.now[k] = 0
    this.now.size = 1
    this.tail = Array.from({ length: 6 }, (_, i) => [new Spring(150 - i * 13, 13 - i), new Spring(120 - i * 11, 11 - i * 0.8)])
    this.springs = {
      earLX: new Spring(260, 15), earRX: new Spring(240, 14), earLZ: new Spring(260, 16), earRZ: new Spring(250, 15),
      tipLX: new Spring(190, 11), tipRX: new Spring(180, 11), tieZ: new Spring(110, 7),
      bagY: new Spring(330, 17), bagX: new Spring(210, 13), tuftX: new Spring(230, 11), tuftZ: new Spring(210, 11),
      squash: new Spring(330, 17), sway: new Spring(120, 13), headY: new Spring(260, 18),
    }
    // Read by the camera (lean) and by the effects (slide, spark = place of the shoes while sliding).
    this.pose = { turn: 0, lean: 0, phase: 0, squash: 1, cheer: 0, vy: 0, shock: 0, slide: 0, spark: new Vector3(), toss: 0, step: 0, foot: new Vector3(), spray: 0, slap: 0, hand: new Vector3() }
    // How wet his fur is, the antic he is up to, one eye shut
    this.soak = 0
    this.antic = null
    this.anticAt = 4
    this.wink = this.spin = this.turning = this.twirl = this.wheel = 0
    this.down = [true, true]
    this.jumps = 0
    this.blink = 1.5
    this.dart = [0, 0]
    this.gaze = [0, 0]
    this.dartAt = 0
    this.show = 0
    this.speed = new Vector3()
    this.before = new Vector3()
    this.push = new Vector3()
    this.pull = new Vector3()
    this.mode = ''
    this.pace = 0
    this.last = { turn: 0, lean: 0 }
    this.e = new Euler()
    this.v = new Vector3()
    this.w = new Vector3()
    this.m = new Matrix4()
    this.one = new Vector3(1, 1, 1)
  }
  wear(name) {
    const on = !!hats[name]
    if (on && name !== this.worn) this.show = 1
    this.worn = on ? name : null
    this.hat.wear(this.worn)
    const [y, x, k, tuft, back = 0] = press[name] || [9, 1, 0, 1]
    this.body.u.uPress.value.set(y, x, k, back)
    this.tuft = tuft
  }
  attach(course) {
    this.course = course
    this.pose.shock = this.pose.cheer = 0
    this.jumps = this.soak = this.spin = 0
    this.antic = null
    this.anticAt = 5
    this.steps.clear()
    this.before.set(course.x, course.y, 0)
    this.speed.set(0, 0, 0)
  }
  react(e) {
    const { pose: p, springs: s } = this
    if (e.type === 'jump') {
      this.trick = trick(this.jumps++, this.calm)
      this.start = this.course.vy || 12.5
      this.antic = null
      s.squash.x = -0.16
      s.squash.v = 5.5
    }
    if (e.type === 'land') {
      this.turning = this.twirl = this.wheel = 0
      s.squash.v = -5.2
      p.land = 1
    }
    if (e.type === 'hurt' || e.type === 'wrong') {
      p.shock = 1
      p.cheer = 0
      this.antic = null
      // Fear makes the tail twice as thick.
      this.scared = 1
      // Hit from the side or by a box: he rolls over. The way is shown from the back, so it must not be too fast.
      this.roll = e.type === 'hurt' && !this.calm && this.course.phase === 'run' ? 0.0001 : 0
    }
    if (e.type === 'right') {
      p.cheer = 1
      if (this.course.streak >= 3) this.anticAt = Math.min(this.anticAt, 1.25), (this.next = 'clap')
    }
    if (e.type === 'coin') p.glad = 1
    if (e.type === 'ask') p.curious = 1
    if (e.type === 'block') this.shield.hit()
    if (e.type === 'steer') s.squash.v += 0.8
    if (e.type === 'power' || e.type === 'revive') p.cheer = Math.max(p.cheer, 0.6)
  }
  // view: menu, shop, run or done. resting: the run stands still while an explanation is shown.
  frame(dt, t, view, rest) {
    if (dt > 0.1) dt = 0.1
    const c = this.course
    const { pose: p, root, springs: s, calm } = this
    const running = view === 'run' && c.phase === 'run'
    const air = running && (c.y > 0 || c.vy > 0)
    const slide = running && c.slide > 0 && c.y <= 0.01
    const mode = !running ? (view === 'done' ? 'done' : rest ? 'rest' : view) : slide ? 'slide' : air ? 'air' : 'run'
    if (mode !== this.mode) {
      this.since = 0
      this.mode = mode
      // A new pose starts softly, a run cycle has to be followed closely afterwards.
      this.grip = mode === 'run' ? 12 : 9
    }
    this.since += dt
    this.grip += ((mode === 'run' ? 46 : mode === 'air' || mode === 'slide' ? 17 : mode === 'done' ? 22 : 9) - this.grip) * ease(9, dt)
    const g = this.goal
    for (const k of channels) g[k] = 0
    g.size = g.pupil = g.wide = 1

    // ---- Where he is and how he is moved ----
    const moving = running && c.speed > 0 ? 1 : 0
    this.pace += (moving - this.pace) * ease(10, dt)
    const vx = (c.x - this.before.x) / Math.max(dt, 0.001)
    const vy = (c.y - this.before.y) / Math.max(dt, 0.001)
    const jumpy = Math.abs(vx) > 60 || Math.abs(vy) > 60
    this.push.set(jumpy ? 0 : (vx - this.speed.x) / Math.max(dt, 0.004), jumpy ? 0 : (vy - this.speed.y) / Math.max(dt, 0.004), 0)
    this.speed.set(jumpy ? 0 : vx, jumpy ? 0 : vy, 0)
    this.before.set(c.x, c.y, 0)
    const target = running ? clamp((c.lane * LANE - c.x) * 0.24, -0.5, 0.5) : 0
    p.lean += (target - p.lean) * ease(16, dt)
    s.sway.step(target, 0, dt)
    p.shock = Math.max(0, p.shock - dt * 0.9)
    p.cheer = Math.max(0, p.cheer - dt * 0.85)
    p.land = Math.max(0, (p.land || 0) - dt * 3.6)
    p.glad = Math.max(0, (p.glad || 0) - dt * 2.2)
    p.curious = Math.max(0, (p.curious || 0) - dt * 0.55)
    this.scared = Math.max(0, (this.scared || 0) - dt * 0.7)
    if (this.roll) this.roll = this.roll >= 1 || air || slide ? 0 : this.roll + dt / 0.62
    this.weather(dt, running)
    this.show = Math.max(0, this.show - dt * 0.55)
    const facing = view !== 'run' || rest
    p.turn += ((facing ? 0 : Math.PI) - p.turn) * ease(7, dt)

    // ---- Poses ----
    if (mode === 'run') this.run(g, dt, t)
    else if (mode === 'air') this.fly(g, dt, t)
    else if (mode === 'slide') this.skid(g, dt, t)
    else if (mode === 'done') dance(this, g, t)
    else if (mode === 'rest') this.sorry(g, dt, t)
    else this.idle(g, dt, t, view)
    if (mode !== 'air') this.turning = this.twirl = this.wheel = 0
    this.mimic(g, dt, t, mode)
    this.dry(g, dt, mode)
    g.puffed = soft(0, 0.4, this.scared) * 0.34 + soft(0, 0.3, p.cheer) * 0.08

    const n = this.now
    const body = ease(this.grip, dt)
    const mien = ease(14, dt)
    for (const k of channels) n[k] += (g[k] - n[k]) * (isFace.has(k) ? mien : body)

    root.position.set(c.x, c.y, -c.z)
    root.rotation.y = p.turn - p.lean * 0.9
    p.slide += ((slide ? 1 : 0) - p.slide) * ease(20, dt)
    this.build(dt, t, mode)
    // After the stumble his outline shines until he can be hurt again. It pulses less than three times a second, or not at
    // all with reduced motion.
    const left = running ? c.safeUntil - c.time : 0
    this.body.u.uSafe.value = soft(0, 0.25, left) * soft(1.2, 1.02, left) * (calm ? 0.75 : 0.62 + 0.38 * Math.cos(t * 2.8 * TAU))
    this.hat.frame(this.cap)
    this.shield.frame(dt, !!c.active.shield && view === 'run' && !rest, root, p, c.speed)
    this.root.updateMatrix()
    const l = this.shoe('fussL', this.v)
    const r = this.shoe('fussR', this.w)
    this.blot.frame(c.x, -c.z, c.y, this.v.x, this.v.z, l, this.w.x, this.w.z, r)
    if (running) this.tread(dt, l, r, slide)
    if (this.antic?.name === 'clap') p.hand.setFromMatrixPosition(this.bones[this.index[this.antic.side > 0 ? 'fingerL' : 'fingerR']].m).applyMatrix4(root.matrix)
  }
  shoe(name, at) {
    const v = at.set(0, -0.1, 0.05).applyMatrix4(this.bones[this.index[name]].m)
    const high = v.y + this.course.y
    v.applyMatrix4(this.root.matrix)
    return high
  }
  // Every time a sole meets the ground: a print, a ring in the water, a splash (see run-effects.js).
  tread(dt, l, r, slide) {
    const c = this.course
    const { pose: p, down, ctx } = this
    const wet = this.look.now.wet
    const earth = clamp(1 - Math.abs(c.stage) * 3)
    const power = Math.max(earth * 0.62, soft(0.25, 0.6, wet) * 0.85)
    if (slide) {
      this.streak = (this.streak || 0) + c.speed * dt
      if (this.streak > 0.5) {
        this.streak = 0
        this.steps.add(c.x + 0.06, -c.z + 0.2, 0, 0, power, 1 - earth)
        ctx.trace.push(c.x, -c.z, 0.5, 0.16)
      }
    }
    ;[l, r].forEach((high, i) => {
      // The soles pass this height quickly, the difference keeps them from counting twice.
      if (down[i] ? high > 0.075 : high < 0.035) {
        down[i] = !down[i]
        if (!down[i] || !(c.time > 0)) return
        const at = i ? this.w : this.v
        const hard = p.land > 0.7 ? 1.8 : 1
        p.step++
        p.foot.copy(at)
        this.steps.add(at.x, at.z, p.turn - Math.PI - p.lean * 0.9, i ? -1 : 1, power, 1 - earth)
        ctx.trace.push(at.x, at.z, 0.27 * hard, 0.6 * hard * Math.min(1, c.speed / 10))
      }
    })
  }
  // Rain falls in the first half of the way through Stuttgart, see run-weather.js.
  weather(dt, running) {
    const { starts, z } = this.course
    const from = starts[1]
    const long = (starts[2] || from + 600) - from
    const rain = running && from !== undefined && z > from + 8 && z < from + long * 0.5
    this.raining = rain
    this.soak = clamp(this.soak + (rain ? dt / 7 : running ? -dt / 34 : 0))
  }
  // Is there nothing in his way for the next metres? Then he has time for nonsense.
  get free() {
    const c = this.course
    if (c.asked || c.slide > 0 || c.fast) return false
    for (const i of c.items) {
      const near = i.z - shapes[i.type].length / 2 - c.z
      if (near > c.speed * 1.55) break
      if (near > -1 && !i.hit && i.lane === c.lane) return false
    }
    return true
  }
  // He shakes himself dry, at the first chance after the rain or when he has to wait anyway.
  dry(g, dt, mode) {
    if (this.shaken === undefined && this.soak > 0.3 && ((mode === 'rest' && this.since > 1.5) || (mode === 'run' && !this.raining && this.pace > 0.9 && !this.antic && !this.roll && this.free))) this.shaken = 0
    if (this.shaken === undefined) return
    this.shaken += dt
    const k = shake(g, this.shaken, this.calm)
    if (k > 0.3) {
      this.soak = Math.max(0.12, this.soak - dt * 0.85 * k)
      this.pose.spray += k * dt
    }
    if (this.shaken > 1.55 || mode === 'air' || mode === 'slide') this.shaken = undefined
  }
  // Small antics between the obstacles
  play(g, dt) {
    const { pose: p } = this
    this.wink = 0
    if (!this.antic) {
      this.anticAt -= dt
      if (this.anticAt > 0 || this.calm || this.pace < 0.9 || p.shock > 0 || this.roll || this.shaken !== undefined || (this.next !== 'clap' && p.cheer > 0) || !this.free) return
      const names = ['back', 'skip', 'wings']
      this.turnOf = ((this.turnOf ?? 2) + 1) % names.length
      this.antic = { name: this.next || names[this.turnOf], t: 0, side: this.course.x > 0.5 ? 1 : this.course.x < -0.5 ? -1 : this.turnOf % 2 ? 1 : -1 }
      this.next = null
      this.anticAt = 5 + Math.random() * 5
    }
    const a = this.antic
    const { long, play } = antics[a.name]
    a.t += dt
    // Danger ahead ends the fun.
    a.out = a.out || (!this.free && a.t < long - 0.25)
    if (a.out) a.t = Math.max(a.t, long - 0.25)
    if (a.t >= long) {
      this.antic = null
      return
    }
    play(g, soft(0, 0.22, a.t) * (1 - soft(long - 0.25, long, a.t)), a.t, this)
  }
  // His head follows coins and signs.
  watch(g, dt) {
    const c = this.course
    let goal = 0
    let high = 0
    if (c.asked) {
      // He reads the three answers one after the other.
      const left = c.asked.z - c.z
      if (left > 12) goal = Math.sin(c.time * 2.1) * 0.42
      high = -0.12
    } else
      for (const m of c.money) {
        if (m.z < c.z + 2.5 || m.taken !== undefined) continue
        if (m.z > c.z + 13) break
        goal = clamp(Math.atan2(m.lane * LANE - c.x, m.z - c.z) * (m.power ? 1.2 : 0.8), -0.6, 0.6)
        high = m.y > 1.4 ? -0.1 : 0
        break
      }
    this.view = this.view || [0, 0]
    this.view[0] += (goal - this.view[0]) * ease(7, dt)
    this.view[1] += (high - this.view[1]) * ease(7, dt)
    // He runs towards -z, so his left is the right side of the picture.
    g.headY -= this.view[0]
    g.headX += this.view[1]
    g.chestY -= this.view[0] * 0.2
  }
  run(g, dt, t) {
    const c = this.course
    const { pose: p, calm } = this
    this.fast = (this.fast || 0) + ((c.fast ? 1 : 0) - (this.fast || 0)) * ease(6, dt)
    const f = this.fast
    const k = this.pace
    p.phase = (p.phase + dt * k * (8.6 + Math.min(c.speed, 19) * 0.8 + f * 1.5)) % (TAU * 1000)
    const a = p.phase
    const leg = (o) => {
      const q = (((o % TAU) + TAU) % TAU) / TAU
      // 0 = foot reaches forward, 0.08 to 0.42 = on the ground, then it swings through with a bent knee.
      const thigh = 0.38 + Math.cos(q * TAU) * (0.98 + 0.14 * clamp((c.speed - 9) / 4, 0, 1) + f * 0.1)
      const knee = 0.28 + 1.75 * bump((q - 0.7) / 0.27) + 0.42 * bump((q - 0.2) / 0.16)
      const foot = 0.75 * bump((q - 0.48) / 0.17) - 0.42 * bump((q - 0.98) / 0.16) - 0.42 * bump((q + 0.02) / 0.16) + 0.5 * bump((q - 0.72) / 0.2)
      return [thigh, knee, foot, -0.5 * bump((q - 0.44) / 0.1)]
    }
    const [tl, kl, fl, ol] = leg(a)
    const [tr, kr, fr, or] = leg(a + Math.PI)
    const s = Math.cos(a)
    const two = Math.cos(a * 2 - 0.5)
    const hurtNow = p.shock > 0
    const joyful = p.cheer > 0.25
    g.thighL = -tl * k
    g.thighR = -tr * k
    g.kneeL = kl * k
    g.kneeR = kr * k
    g.footL = fl * k - (kl - tl - 0.3) * 0.35 * k
    g.footR = fr * k - (kr - tr - 0.3) * 0.35 * k
    g.toeL = ol * k
    g.toeR = or * k
    g.splayL = 0.05
    g.splayR = 0.05
    // Hips and shoulders turn against each other.
    g.hipY = -s * 0.26 * k
    g.hipZ = Math.sin(a) * 0.09 * k
    g.hipX = (0.16 + f * 0.16 + two * 0.03) * k
    g.chestX = (0.1 + f * 0.14 - two * 0.045) * k
    g.chestY = s * 0.52 * k
    g.chestZ = -Math.sin(a) * 0.1 * k
    g.headX = (-0.2 - f * 0.22 + Math.cos(a * 2 + 0.6) * 0.035) * k
    g.headY = -s * 0.24 * k
    g.headZ = Math.sin(a - 0.5) * 0.045 * k
    g.lift = Math.max(0, Math.cos(2 * (a - 0.1))) * (0.115 + f * 0.03) * k
    g.shiftX = Math.sin(a) * 0.022 * k
    // He throws himself into a change of lane, the arm on the outside swings out for balance.
    const turn = clamp(this.springs.sway.x, -0.5, 0.5)
    g.hipY -= turn * 0.5
    g.headZ += turn * 0.45
    // The arms pump, in a sprint they stream backwards.
    const pump = 1.15 * (1 - f)
    g.swingL = (s * pump - 0.05 + f * (1.35 + Math.sin(a * 2) * 0.08)) * k
    g.swingR = (-s * pump - 0.05 + f * (1.35 + Math.sin(a * 2 + 1) * 0.08)) * k
    g.outL = g.outR = 0.34 + 0.3 * k + f * 0.25
    g.outL += Math.max(0, turn) * 2.6
    g.outR += Math.max(0, -turn) * 2.6
    g.elbowL = (1.5 - s * 0.35) * k * (1 - f) + 0.25 * f + 0.25 * (1 - k)
    g.elbowR = (1.5 + s * 0.35) * k * (1 - f) + 0.25 * f + 0.25 * (1 - k)
    g.fistL = g.fistR = 0.9 * k * (1 - f * 0.7)
    g.tailX = 0.12 - f * 0.2
    g.tailY = Math.sin(a) * 0.34 * k
    g.curl = 0.12
    g.earX = 0.12 - f * 0.4
    g.earX += p.curious ? -0.22 * soft(0, 0.4, p.curious) : 0
    g.earY = this.view ? -this.view[0] * 0.5 : 0
    if (!hurtNow) this.watch(g, dt)
    if (joyful) this.antic = null
    else this.play(g, dt)
    // Cheering while he runs: one fist goes up.
    const joy = soft(0, 0.25, p.cheer) * (calm ? 0.5 : 1)
    if (joy > 0) {
      // Both arms fly up beside the head, otherwise it would hide them from behind.
      const shake = Math.sin(t * 15) * 0.22
      for (const c of ['L', 'R']) {
        g['swing' + c] += (-0.1 - g['swing' + c]) * joy
        g['out' + c] += (2.0 + (c === 'L' ? shake : -shake) - g['out' + c]) * joy
        g['elbow' + c] += (0.2 - g['elbow' + c]) * joy
        g['way' + c] = joy
        g['fist' + c] = 0.9
      }
      g.headZ += Math.sin(t * 7.5) * 0.13 * joy
      g.lift += 0.05 * joy
      g.headX -= 0.16 * joy
    }
    // Stumbling after a hit
    if (this.roll) this.tumbled = tumble(g, this.roll)
    else this.tumbled = 0
    const hurt = this.roll ? 0 : soft(0, 0.5, p.shock) * (calm ? 0.4 : 1)
    if (hurt > 0) {
      const w = Math.sin(t * 21)
      g.hipX += 0.42 * hurt * Math.sin(p.shock * 9)
      g.hipZ += w * 0.2 * hurt
      g.headX += (0.25 + w * 0.1) * hurt
      g.headZ += Math.sin(t * 17) * 0.24 * hurt
      g.outL += (1.5 + w * 0.5 - g.outL) * hurt
      g.outR += (1.5 - w * 0.5 - g.outR) * hurt
      g.elbowL *= 1 - hurt * 0.6
      g.elbowR *= 1 - hurt * 0.6
      g.earZ = 0.35 * hurt
    }
    if (p.land > 0) {
      g.chestX += p.land * 0.28
      g.headX += p.land * 0.2
    }
  }
  fly(g, dt, t) {
    const c = this.course
    const { pose: p } = this
    const v0 = this.start || 12.5
    // 0 at the start of the jump, 1 at its end
    const u = clamp((v0 - c.vy) / (2 * v0))
    p.phase += dt * 3
    const now = tricks[this.trick || 'hurdle'](g, u, t)
    this.turning = now[0]
    this.twirl = now[1]
    this.wheel = now[2]
    if (this.trick !== 'hero') g.fistL = g.fistR = 0.1
    g.earX = -clamp(c.vy * 0.03, -0.5, 0.45)
  }
  skid(g, dt, t) {
    const { pose: p } = this
    // On his back, feet first, one hand on the ground
    g.pitch = -1.16
    g.size = 0.86
    g.lift = 0.02
    g.shiftZ = 0.1
    g.thighL = -0.95
    g.kneeL = 0.12
    g.footL = -0.2
    g.thighR = -1.35
    g.kneeR = 1.5
    g.footR = 0.2
    g.splayL = g.splayR = 0.12
    g.hipX = 0.15
    g.chestX = 0.3
    g.chestZ = -0.12
    g.headX = 0.62
    g.headY = Math.sin(t * 30) * 0.02
    g.swingL = -1.0
    g.outL = 0.9
    g.elbowL = 0.5
    g.swingR = 0.75
    g.outR = 0.7
    g.elbowR = 0.2
    g.tailX = 1.0
    g.curl = 0.1
    g.earX = -0.7
    p.phase = 0.4
  }
  stand(g, t, side = 0) {
    const breath = Math.sin(t * 2.2)
    g.shiftX = side * 0.035
    g.hipZ = side * 0.07
    g.chestZ = -side * 0.09
    g.headZ = side * 0.05
    g.thighL = -0.02 - Math.max(0, -side) * 0.16
    g.thighR = -0.02 - Math.max(0, side) * 0.16
    g.kneeL = 0.05 + Math.max(0, -side) * 0.3
    g.kneeR = 0.05 + Math.max(0, side) * 0.3
    g.footL = -Math.max(0, -side) * 0.14
    g.footR = -Math.max(0, side) * 0.14
    g.splayL = 0.05 + side * 0.05
    g.splayR = 0.05 - side * 0.05
    g.chestX = breath * 0.022
    g.headX = -breath * 0.018
    g.outL = 0.34 + breath * 0.03
    g.outR = 0.34 + breath * 0.03
    g.elbowL = g.elbowR = 0.34
    g.fistL = g.fistR = 0.35
    g.tailX = -0.32
    g.curl = -0.2
    g.tailY = Math.sin(t * 2.1) * 0.32
  }
  idle(g, dt, t, view) {
    const { calm } = this
    const still = calm ? 0.4 : 1
    this.stand(g, t, Math.sin(t * 0.62) * still)
    // A little programme that repeats: wave, look around, scratch, check the time
    const at = this.since % 21
    const part = (a, b) => soft(a, a + 0.35, at) * (1 - soft(b - 0.35, b, at))
    const mix = (k, x, w) => (g[k] += (x - g[k]) * w)
    if (view === 'shop') {
      const w = Math.sin(t * 0.7) * still
      g.yaw = w * 0.62
      g.headY = -w * 0.25
      g.headX = -0.03
      const pop = soft(0, 0.3, this.show)
      // New hat: both hands go up to it.
      const pat = Math.max(pop, part(9, 11.6))
      mix('outL', 1.95, pat)
      mix('outR', 1.95, pat)
      mix('wayL', 1, pat)
      mix('twistL', -0.7, pat)
      mix('twistR', -0.7, pat)
      mix('wayR', 1, pat)
      mix('elbowL', 0.5, pat)
      mix('elbowR', 0.5, pat)
      mix('headZ', Math.sin(t * 7) * 0.08, pat)
      g.lift += Math.abs(Math.sin(t * 8)) * 0.08 * pop * still
      // Hand on the hip in between
      const hip = (1 - pat) * soft(-0.2, 0.2, Math.sin(t * 0.35 + 0.5))
      mix('outR', 0.95, hip)
      mix('wayR', -1, hip)
      mix('elbowR', 1.75, hip)
      return
    }
    const wave = part(0.4, 3.4)
    // The hand waves in front of the cheek, the big head would hide it otherwise.
    mix('outR', 1.62, wave)
    mix('twistR', -0.62, wave)
    mix('wayR', 1, wave)
    mix('elbowR', 0.62 + Math.sin(t * 10) * 0.5 * still, wave)
    mix('fistR', -0.1, wave)
    mix('headZ', -0.13, wave)
    mix('chestZ', 0.07, wave)
    const look = part(5, 8.4)
    g.headY += Math.sin((at - 5) * 1.9) * 0.55 * look * still
    g.chestY += Math.sin((at - 5) * 1.9 - 0.4) * 0.16 * look * still
    const itch = part(10, 13)
    mix('outL', 2.1, itch)
    mix('twistL', -0.5, itch)
    mix('wayL', 1, itch)
    mix('elbowL', 0.7 + Math.sin(t * 24) * 0.12 * still, itch)
    mix('headZ', 0.2, itch)
    mix('headX', 0.06, itch)
    const clock = part(15, 18.4)
    mix('swingL', -0.75, clock)
    mix('outL', 0.35, clock)
    mix('elbowL', 1.45, clock)
    mix('twistL', -0.75, clock)
    mix('headX', 0.26, clock)
    mix('headY', 0.3, clock)
    this.busy = { wave, look, itch, clock }
  }
  sorry(g, dt, t) {
    const { pose: p } = this
    this.stand(g, t, Math.sin(t * 0.5) * 0.6)
    const no = p.shock
    g.headY = Math.sin(t * 9) * 0.36 * no
    g.headX = 0.12 + 0.12 * no
    g.headZ = 0.09
    g.earZ = 0.55
    g.earX = -0.25
    g.tailX = 0.35
    g.tailY *= 0.3
    // Hand at the chin while he thinks it over
    const think = soft(1.1, 1.7, this.since)
    g.swingR = -0.75 * think
    g.outR = 0.34
    g.elbowR = 0.34 + 1.75 * think
    g.twistR = 0.5 * think
    g.outL = 0.4
    g.elbowL = 0.5
  }
  // Mouth, brows, eyes
  mimic(g, dt, t, mode) {
    const { pose: p, dart, gaze } = this
    const b = this.busy || { wave: 0, look: 0, itch: 0, clock: 0 }
    const mood = (smile, open, brow, tilt, lid, cheek) => {
      g.smile = smile
      g.open = open
      g.browL = g.browR = brow
      g.browTilt = tilt
      g.lid = lid
      g.cheek = cheek
    }
    if (mode === 'done') mood(1, 0.85 + Math.sin(t * 9) * 0.1, 0.03, 0.1, 0.06, 0.52)
    else if (mode === 'rest') {
      if (p.shock > 0.45) mood(-0.6, 0.35, 0.035, 0.45, 0, 0), (g.round = 0.5), (g.wide = 0.55), (g.pupil = 0.75)
      else mood(-0.35, 0, 0.012, 0.42, 0.22, 0.05), (g.wide = 0.62)
    } else if (mode === 'slide') mood(0.7, 0.5, -0.012, -0.25, 0.2, 0.15)
    else if (mode === 'air') mood(1, 0.9, 0.035, 0.12, 0, 0.12)
    else if (mode === 'run') mood(0.8, 0.32, -0.006, -0.18, 0.12, 0.12)
    else mood(1, 0.42 + 0.35 * b.wave, 0.008 + 0.015 * b.wave, 0.1, 0.1, 0.16 + b.wave * 0.12)
    if (mode === 'menu') {
      g.open += (0 - g.open) * Math.max(b.itch, b.clock)
      g.smile += (0.45 - g.smile) * Math.max(b.itch, b.clock)
      g.browL += b.itch * 0.03 - b.clock * 0.01
      g.browR += b.clock * 0.035
    }
    if (mode === 'run') {
      if (p.curious) g.browL += 0.03 * p.curious, (g.browTilt += 0.1 * p.curious), (g.open *= 1 - p.curious * 0.6), (g.wide = 1 - 0.2 * p.curious)
      if (this.fast > 0.1) g.browTilt -= 0.22 * this.fast, (g.lid += 0.14 * this.fast), (g.cheek += 0.12 * this.fast)
      if (p.glad) g.smile = 1, (g.open += 0.2 * p.glad), (g.cheek += 0.15 * p.glad)
      if ((this.antic?.name === 'back' || this.antic?.name === 'clap')) mood(1, 0.8, 0.03, 0.12, 0.02, 0.3)
    }
    if (mode !== 'rest') {
      const hurt = soft(0, 0.35, p.shock)
      const joy = soft(0, 0.25, p.cheer) * (1 - hurt)
      const mix = (k, x, w) => (g[k] += (x - g[k]) * w)
      if (joy) mix('open', 0.95, joy), mix('smile', 1, joy), mix('cheek', 0.45, joy), mix('browL', 0.035, joy), mix('browR', 0.035, joy)
      if (hurt) mix('open', 0.7, hurt), mix('smile', -0.5, hurt), mix('round', 1, hurt), mix('wide', 0.55, hurt), mix('browL', 0.045, hurt), mix('browR', 0.045, hurt), mix('browTilt', 0.4, hurt), mix('pupil', 0.6, hurt), mix('lid', 0, hurt)
    }
    // Pupils: small in front of the sun, wide at night
    g.pupil *= 0.86 + this.look.now.night * 0.3 - (1 - this.look.now.night) * 0.06 * Math.sin(p.turn)
    // Eyes jump from one point to the next.
    this.dartAt -= dt
    if (this.dartAt <= 0) {
      this.dartAt = 0.7 + Math.random() * 2.2
      const wide = mode === 'run' || mode === 'done' ? 0.1 : 0.22
      dart[0] = Math.random() < 0.45 ? 0 : (Math.random() * 2 - 1) * wide
      dart[1] = Math.random() < 0.45 ? 0 : (Math.random() * 2 - 1) * wide * 0.5
    }
    let lookX = dart[0]
    let lookY = dart[1]
    if (mode === 'menu') {
      lookX += Math.sin(((this.since % 21) - 5) * 1.9) * 0.24 * b.look + b.clock * 0.12 + b.itch * 0.1
      lookY += b.itch * 0.26 - b.clock * 0.34
    }
    if (mode === 'shop') lookY += soft(0, 0.3, this.show) * 0.3
    if (mode === 'rest') lookY += p.shock > 0.45 ? 0 : -0.12
    gaze[0] += (lookX - gaze[0]) * ease(30, dt)
    gaze[1] += (lookY - gaze[1]) * ease(30, dt)
    this.blink -= dt
    if (this.blink < -0.2) this.blink = Math.random() < 0.18 ? 0.12 : 1.6 + Math.random() * 3.2
  }
  // Turns the pose into bones.
  build(dt, t, mode) {
    const { now: n, springs: s, pose: p, e, v, w, m, bones: list, index: at, push } = this
    const turn = (name, x, y, z) => list[at[name]].q.setFromEuler(e.set(x, y, z))
    const calm = this.calm ? 0.45 : 1
    // Loose parts are moved in small steps, so that slow devices do not shake them apart.
    const steps = Math.max(1, Math.ceil(dt * 110))
    const h = dt / steps
    const run = this.pace
    const spin = clamp((p.turn - this.last.turn) / Math.max(dt, 0.004), -9, 9)
    this.last.turn = p.turn
    // Everything below is in the axes of the model, which looks at the camera when "turn" is 0.
    const flip = Math.cos(p.turn)
    const side = clamp(this.speed.x * flip, -16, 16)
    const jolt = clamp(push.y, -160, 160) * 0.5 + Math.cos(p.phase * 2 - 0.3) * 26 * run * (mode === 'run' ? 1 : 0)
    const sideways = clamp(push.x * flip, -140, 140)
    const vy = clamp(this.speed.y, -14, 14)
    const wind = 0.35 * run + (this.fast || 0) * 0.4
    // Gravity and wind as the chest feels them: it leans and turns, the tie does not.
    const lean = n.hipX + n.chestX + (mode === 'air' ? this.turning : 0) + n.pitch + (this.tumbled || 0)
    const gust = Math.sin(t * 9.3) * 5 + Math.sin(t * 23) * 3
    this.pull.set(-side * 3.2 - sideways * 0.05 + gust * run * 0.5, -17 * Math.cos(lean) - vy * 2.4 - jolt * 0.2, 17 * Math.sin(lean) - 30 * run - 26 * (this.fast || 0) * run)
    this.pull.y += (24 * run + 14 * (this.fast || 0)) * (0.55 + gust * 0.05)
    for (let i = 0; i < steps; i++) {
      s.squash.step(mode === 'air' ? clamp(Math.abs(vy) * 0.011) : 0, 0, h)
      s.headY.step(0, -jolt * 0.35, h)
      s.earLX.step(n.earX + n.earL, -jolt * 0.75 - vy * 2.2, h)
      s.earRX.step(n.earX + n.earR, -jolt * 0.7 - vy * 2.2, h)
      s.earLZ.step(-n.earZ, sideways * 0.18 + side * 0.9, h)
      s.earRZ.step(n.earZ, sideways * 0.18 + side * 0.9, h)
      s.tipLX.step(-wind * 0.3, -jolt * 1.1 - vy * 2.8, h)
      s.tipRX.step(-wind * 0.3, -jolt * 1.1 - vy * 2.8, h)
      s.tieZ.step(-n.chestZ - n.hipZ, sideways * 0.2 + side * 1.4, h)
      this.cord.step(this.pull, h)
      s.bagY.step(0, -jolt * 0.24, h)
      s.bagX.step(0, jolt * 0.35 + vy * 1.2, h)
      s.tuftX.step(-wind * 0.7, -jolt * 0.8 - vy * 3, h)
      s.tuftZ.step(0, sideways * 0.25 + side * 1.5, h)
      for (let k = 0; k < 6; k++) {
        const [x, y] = this.tail[k]
        const wave = Math.sin(p.phase * 2 - k * 0.75) * 0.16 * run
        x.step((k ? n.curl : n.tailX) + (k ? this.tail[k - 1][0].x * 0.22 : 0) + wave, (jolt * 0.16 + vy * 2.6) * (0.6 + k * 0.16), h)
        y.step((k ? 0.1 : 1) * n.tailY + (k ? this.tail[k - 1][1].x * 0.5 : 0), (-side * 1.6 - spin * 3.2) * (0.5 + k * 0.14) + Math.sin(t * 1.7 + k) * 1.2, h)
      }
    }
    const q = clamp(s.squash.x, -0.3, 0.3)
    const wide = 1 / Math.sqrt(1 + q)
    // The whole body: turned about its middle, stretched from there
    const pivot = 0.62
    const roll = n.roll + this.wheel - clamp(s.sway.x, -0.6, 0.6) * 0.95 * flip
    const pitch = n.pitch + (mode === 'air' ? this.turning : mode === 'run' ? this.tumbled || 0 : 0)
    const yaw = n.yaw + (mode === 'done' ? this.spin : this.twirl)
    e.set(pitch, yaw, roll)
    this.base.makeRotationFromEuler(e)
    this.base.scale(v.set(n.size * wide, n.size * (1 + q), n.size * wide))
    v.set(0, -pivot, 0).applyMatrix4(this.base)
    this.base.setPosition(v.x + n.shiftX, v.y + pivot, v.z + n.shiftZ)

    turn('huefte', n.hipX, n.hipY, n.hipZ)
    turn('bauch', n.chestX * 0.5, n.chestY * 0.45, n.chestZ * 0.5)
    turn('brust', n.chestX * 0.5, n.chestY * 0.55, n.chestZ * 0.5)
    list[at.brust].scale.setScalar(1 + Math.sin(t * 2.2) * 0.012)
    turn('kopf', n.headX - s.headY.x * 0.25, n.headY, n.headZ)
    turn('kiefer', n.open * 0.2 + n.round * 0.12, 0, 0)
    turn('schopf', s.tuftX.x, 0, clamp(s.tuftZ.x, -0.7, 0.7))
    list[at.schopf].scale.setScalar(this.tuft ?? 1)
    const twitch = (o) => (((t + o) % 4.3) < 0.18 ? Math.sin((((t + o) % 4.3) / 0.18) * Math.PI) * 0.35 * calm : 0)
    turn('ohrL', clamp(s.earLX.x, -1, 0.8) + twitch(0), twitch(0) * 0.6 + n.earY, clamp(s.earLZ.x, -0.8, 0.8))
    turn('ohrR', clamp(s.earRX.x, -1, 0.8) + twitch(1.9), -twitch(1.9) * 0.6 + n.earY, clamp(s.earRZ.x, -0.8, 0.8))
    turn('spitzeL', clamp(s.tipLX.x, -0.9, 0.7), 0, clamp(s.earLZ.x, -0.6, 0.6) * 0.7)
    turn('spitzeR', clamp(s.tipRX.x, -0.9, 0.7), 0, clamp(s.earRZ.x, -0.6, 0.6) * 0.7)
    // A positive tilt lifts the inner ends: worried. A negative one looks determined.
    this.brow('braueL', n.browL, -n.browTilt)
    this.brow('braueR', n.browR, n.browTilt)
    for (const [c, k] of [['L', 1], ['R', -1]]) {
      // At rest the arms hang down, in the model they point sideways.
      turn('arm' + c, n['swing' + c], n['twist' + c] * k, (n['out' + c] - Math.PI / 4) * k)
      // "way" turns the elbow: 0 bends forwards, 1 upwards beside the body, -1 downwards
      const way = n['way' + c] * Math.PI * 0.5
      const bend = n['elbow' + c]
      v.set(-Math.SQRT1_2 * Math.cos(way), -Math.SQRT1_2 * k * Math.cos(way), Math.sin(way) * k)
      list[at['ellbogen' + c]].q.setFromAxisAngle(v, bend)
      list[at['hand' + c]].q.setFromAxisAngle(v, n['hand' + c])
      v.set(0, 0, -k)
      list[at['finger' + c]].q.setFromAxisAngle(v, n['fist' + c] * 1.1)
      turn('bein' + c, n['thigh' + c], 0, n['splay' + c] * k)
      turn('knie' + c, n['knee' + c], 0, 0)
      turn('fuss' + c, n['foot' + c], n['splay' + c] * k * 1.5, -n['splay' + c] * k)
      turn('zeh' + c, n['toe' + c], 0, 0)
    }
    turn('tasche', clamp(s.bagX.x, -0.3, 0.3), 0, clamp(-s.tieZ.x, -0.3, 0.3) * 0.25)
    turn('knoten', 0, 0, clamp(s.tieZ.x, -0.8, 0.8) * 0.15)
    list[at.schweif0].scale.setScalar(1 + n.puffed)
    for (let k = 0; k < 6; k++) turn('schweif' + k, clamp(this.tail[k][0].x, -0.9, 0.9), clamp(this.tail[k][1].x, -0.8, 0.8), 0)

    for (const b of list) {
      m.compose(b.way, b.q, b.scale)
      if (b.name === 'tasche') m.elements[13] += clamp(s.bagY.x, -0.05, 0.09)
      if (b.name[0] === 'b' && b.name[1] === 'r' && b.name[2] === 'a') m.elements[13] += b.up || 0
      b.m.multiplyMatrices(b.parent < 0 ? this.base : list[b.parent].m, m)
    }
    // Whatever foot is lowest carries him, so he never floats or sinks in.
    let low = 9
    for (const c of ['L', 'R']) {
      const foot = list[at['fuss' + c]].m
      const toe = list[at['zeh' + c]].m
      low = Math.min(low, v.set(0, -0.1, -0.075).applyMatrix4(foot).y, v.set(0, -0.045, -0.02).applyMatrix4(toe).y, v.set(0, -0.045, 0.085).applyMatrix4(toe).y)
    }
    // While he rolls, his back and his head touch the ground.
    if (this.tumbled) for (const [name, x, y, z] of round) low = Math.min(low, v.set(x, y, z).applyMatrix4(list[at[name]].m).y)
    if (mode === 'slide') low = Math.min(low, v.set(0, -0.1, -0.14).applyMatrix4(list[at.huefte].m).y)
    this.ground = (this.ground ?? 0) + ((mode === 'air' ? Math.min(low, 0) * 0.2 : low) - (this.ground ?? 0)) * ease(mode === 'run' ? 60 : 24, dt)
    const up = n.lift - this.ground
    const out = this.body.u.uBones.value
    let i = 0
    for (const b of list) {
      const a = b.m.elements
      a[13] += up
      const { x, y, z } = b.at
      for (let r = 0; r < 3; r++) {
        out[i++] = a[r]
        out[i++] = a[4 + r]
        out[i++] = a[8 + r]
        out[i++] = a[12 + r] - a[r] * x - a[4 + r] * y - a[8 + r] * z
      }
    }
    const head = list[at.kopf]
    this.body.u.uHead.value.copy(head.m).multiply(m.makeTranslation(-head.at.x, -head.at.y, -head.at.z))
    this.cap.copy(this.body.u.uHead.value)
    if (this.show > 0.6) this.cap.multiply(m.makeTranslation(0, Math.sin((this.show - 0.6) * 2.5 * Math.PI) * 0.22, 0))
    w.set(0, 0.02, 0.1).applyMatrix4(list[at.fussL].m)
    p.spark.copy(this.root.position)
    p.spark.x += w.x * flip
    p.spark.y += Math.max(0.03, w.y - 0.08)
    p.spark.z += w.z * flip

    // Face
    const u = this.body.u
    const shut = this.blink < 0 ? Math.sin(clamp(-this.blink / 0.2) * Math.PI) : 0
    u.uLids.value[0].set(Math.max(n.lid, shut), n.lidTilt - n.browTilt * 0.4, Math.max(n.cheek, shut * 0.68), 0)
    u.uLids.value[1].copy(u.uLids.value[0])
    if (this.wink && !shut) u.uLids.value[this.antic?.side > 0 ? 0 : 1].set(1, 0, 0.68, 0)
    this.cord.write()
    u.uSoak.value = this.soak
    u.uRush.value = run * 0.7 + (this.fast || 0) * 0.6
    u.uGaze.value.set(this.gaze[0], this.gaze[1], n.pupil, 0)
    u.uMouth.value.set(n.smile, Math.max(0, n.open), n.wide, n.round)
    u.uWind.value.set(clamp(-side * 0.05, -0.6, 0.6), clamp(-vy * 0.05, -0.5, 0.5) - 0.12, -0.45 * run - (this.fast || 0) * 0.4 + Math.sin(t * 2.3) * 0.05 + Math.sin(t * 17) * 0.05 * run)
  }
  brow(name, up, tilt) {
    const b = this.bones[this.index[name]]
    b.up = up
    b.q.setFromEuler(this.e.set(0, 0, tilt))
  }
  quality(level) {
    this.body.quality(level)
    this.shield.quality(level)
    this.hat.quality(level)
    this.steps.quality(level)
  }
  dispose() {
    this.body.dispose()
    this.shield.dispose()
    this.hat.dispose()
    this.blot.dispose()
    this.steps.dispose()
  }
}
