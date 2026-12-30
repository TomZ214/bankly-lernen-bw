// Rules of "Fino Run" without graphics. The scene only draws this state, so tests can play whole runs in Node.
import { FINISH_XP, PER_STOP, route, RUN } from './run-route.js'

export const LANE = 2.3
export const LEGS = RUN
export const stages = route.map((stop) => stop.name)
// Free road between two stages: length of the way through a tunnel, over a bridge and through a gate, see run-passage.js.
// It begins and ends where two pieces of the road meet, 12 m apart.
const distance = { tunnel: 60, bridge: 72, gate: 60 }
export const WAYS = route.map(({ via }) => distance[via] ?? 0)
export const VAULT = (LEGS * 5) / 6
export const COIN_STAR = LEGS * 125
const PIECE = 12
const GRAVITY = 34
const JUMP = 11.4
const SLIDE = 0.62
const HEARTS = 3
// Length and height of everything Fino can run into. "low" is jumped over, "high" is slid under.
export const shapes = {
  hurdle: { length: 0.5, low: true },
  beam: { length: 0.4, high: true },
  crates: { length: 1.8 },
  van: { length: 4.6 },
  tram: { length: 11 },
}
export const powers = {
  shield: ['Einlagensicherung', 'Schützt dich vor einem Rempler'],
  magnet: ['Dauerauftrag', 'Münzen kommen von allein'],
  double: ['Zinseszins', 'Doppelte Münzen'],
}
// Keep the familiar first six gates and the former top speed. Stretch the
// remaining ramp across the longer route instead of shortening reaction times.
const difficulty = (leg) => leg <= 5 ? leg : 5 + (leg - 5) * 6 / (LEGS - 6)
const pace = (leg, calm) => (calm ? 8.6 + difficulty(leg) * 0.2 : 10.4 + difficulty(leg) * 0.42)
const readingTime = (q, calm) => {
  const chars = [q.prompt, ...q.options].join('').replaceAll('\u00ad', '').length
  // Questions that need a calculation get more time.
  const sum = /\d.*\d/.test(q.prompt) && q.options.every((o) => /\d/.test(o))
  return (Math.min(8.5, Math.max(4.5, 1.8 + chars * 0.055)) + (sum ? 2.5 : 0)) * (calm ? 1.45 : 1)
}

// During the very first run arrows announce what to do next.
export function hint(c) {
  if (c.passed) return null
  const next = c.items.find((i) => i.z > c.z && !i.hit && i.lane === c.lane)
  if (!next) return null
  const move = next.type === 'hurdle' ? 'jump' : next.type === 'beam' ? 'duck' : next.safe < c.lane ? 'left' : 'right'
  const act = move === 'jump' || move === 'duck'
  // Whoever reacts at once must not land in front of the obstacle.
  if (next.z - c.z > c.speed * (act ? 0.72 : 1.25) || (act && (c.y > 0 || c.slide > 0))) return null
  return move
}

export class Course {
  constructor({ next, random = Math.random, calm = false }) {
    this.next = next
    this.random = random
    this.calm = calm
    Object.assign(this, {
      z: 0,
      lane: 0,
      from: 0,
      x: 0,
      y: 0,
      vy: 0,
      slide: 0,
      speed: 0,
      time: 0,
      hearts: HEARTS,
      coins: 0,
      streak: 0,
      best: 0,
      right: 0,
      safeUntil: 0,
      phase: 'run',
      items: [],
      money: [],
      gates: [],
      starts: [],
      passages: [],
      finish: null,
      active: {},
      seen: [],
      answers: [],
      events: [],
      legs: 0,
      passed: 0,
      revived: false,
      asked: null,
      fast: false,
      path: 0,
      end: 26,
      want: null,
      tidied: 0,
    })
    this.fill()
  }
  emit(type, more) {
    this.events.push({ type, ...more })
  }
  pick(list) {
    return list[Math.floor(this.random() * list.length)]
  }
  get multiplier() {
    return Math.min(5, 1 + this.streak) * (this.active.double > this.time ? 2 : 1)
  }
  get stage() {
    let n = 0
    while (n + 1 < this.starts.length && this.starts[n + 1] <= this.z) n++
    return n
  }
  // The track always exists for two more questions, so nothing appears within sight.
  fill() {
    while (this.legs < LEGS && this.legs < this.passed + 3) this.leg()
    if (this.legs === LEGS && !this.finish) {
      this.finish = this.end + 62
      for (let i = 0; i < 27; i++)
        this.money.push({ lane: [-1, 0, 1][Math.floor(i / 3) % 3], z: this.end + 10 + i * 1.7, y: 0.75 })
    }
  }
  leg() {
    const n = this.legs++
    const speed = pace(n, this.calm)
    if (n % PER_STOP === 0) {
      if (n) this.passage(n / PER_STOP)
      this.starts.push(n ? this.end - 2 : 0)
    }
    const rank = difficulty(n)
    const beat = speed * (this.calm ? 0.98 : Math.max(0.7, 0.92 - rank * 0.02)) * (n ? 1 : 1.2)
    const rows = n === 0 ? 7 : Math.round(8 + rank * 0.25)
    let z = this.end + beat * (n ? 1.7 : 1)
    let blocked = null
    const bonus = n && this.random() < 0.75 ? 2 + Math.floor(this.random() * (rows - 3)) : -1
    for (let row = 0; row < rows; row++) {
      const before = this.path
      const options = [before - 1, before, before + 1].filter((l) => Math.abs(l) <= 1 && l !== blocked)
      const moving = options.filter((l) => l !== before)
      this.path = moving.length && this.random() < 0.68 ? this.pick(moving) : options.includes(before) ? before : this.pick(options)
      // The first rows introduce one move after the other: change lanes, jump, slide.
      const lesson = n === 0 ? [null, null, 'hurdle', null, 'beam', null, 'hurdle'][row] : undefined
      const dice = this.random()
      const action = lesson !== undefined ? lesson : dice < 0.4 ? null : dice < 0.72 ? 'hurdle' : 'beam'
      const add = (type, lane) => this.items.push({ type, lane, z: z + (shapes[type].length > 2 ? shapes[type].length / 2 - 0.6 : 0), safe: this.path })
      if (action) add(action, this.path)
      const wall = action && this.random() < 0.35
      const wasBlocked = blocked
      blocked = null
      for (const lane of [-1, 0, 1]) {
        if (lane === this.path || lane === wasBlocked) continue
        if (wall || lesson) add(action, lane)
        else if (this.random() < 0.5 + rank * 0.035) {
          const long = row < rows - 1 && row > 0 && n > 0 && blocked === null && this.random() < 0.3
          if (long) {
            add('tram', lane)
            blocked = lane
          } else add(this.pick(n < 1 ? ['crates'] : ['crates', 'crates', 'van', 'hurdle', 'beam']), lane)
        }
      }
      if (row === bonus)
        this.money.push({ lane: this.path, z: z - beat * 0.5, y: 1, power: this.hearts < HEARTS && this.random() < 0.5 ? 'heart' : this.pick(Object.keys(powers)) })
      else if (this.random() < 0.86) {
        const count = 5
        for (let i = 0; i < count; i++) {
          const at = z + (i - 2) * 1.35 - (action ? 0 : 1.6)
          if (at < z - beat + 4.2) continue
          const rise = action === 'hurdle' ? 1.35 * (1 - ((i - 2) / 2.6) ** 2) : 0
          this.money.push({ lane: this.path, z: at, y: action === 'beam' ? 0.5 : 0.75 + rise })
        }
      }
      z += beat
    }
    const q = this.next(n)
    const order = [0, 1, 2]
    for (let i = 2; i > 0; i--) {
      const j = Math.floor(this.random() * (i + 1))
      ;[order[i], order[j]] = [order[j], order[i]]
    }
    // Break long streaks of correct answers on the same lane without
    // assigning the lanes a predictable rotation.
    const right = order.indexOf(0)
    if (this.gates.at(-1)?.right === right && this.gates.at(-2)?.right === right) {
      const other = (right + this.pick([1, 2])) % 3
      ;[order[right], order[other]] = [order[other], order[right]]
    }
    const show = z + speed * 0.3
    const gate = show + speed * readingTime(q, this.calm)
    this.gates.push({ q, options: order.map((i) => q.options[i]), right: order.indexOf(0), show, z: gate, leg: n })
    this.end = gate + 3
    this.money.sort((a, b) => a.z - b.z)
    this.items.sort((a, b) => a.z - b.z)
  }
  // Nothing to run into, only coins that lead from lane to lane.
  passage(stage) {
    const from = (Math.ceil((this.end + 2) / PIECE) + 0.5) * PIECE
    const to = from + WAYS[stage]
    this.passages.push({ stage, from, to, kind: route[stage].via })
    let way = this.path || 1
    for (let z = from + 9; z < to - 6; z += 12) {
      for (let i = 0; i < 5; i++) this.money.push({ lane: this.path, z: z + i * 1.35, y: 0.75 })
      if (Math.abs(this.path + way) > 1) way = -way
      this.path += way
    }
    this.end = to + 3
  }
  // Controls
  steer(dir) {
    this.go(this.lane + dir)
  }
  go(lane) {
    if (this.phase !== 'run' || Math.abs(lane) > 1 || lane === this.lane) return
    this.from = this.lane
    this.lane = lane
    this.emit('steer', { lane })
  }
  jump() {
    if (this.phase !== 'run') return
    // There is nothing to jump over before a gate, so whoever knows the answer can sprint there.
    if (this.asked && this.y === 0) return this.sprint(true)
    if (this.y > 0.05) {
      this.want = this.time + 0.18
      return
    }
    this.vy = JUMP
    this.y = 0.06
    this.slide = 0
    this.emit('jump')
  }
  // A late jump over the last hurdle must not cost the reading time.
  get mayRush() {
    return !!this.asked && !this.fast && this.z >= this.asked.show + this.speed * 0.7
  }
  sprint(on) {
    if (on ? !this.mayRush : !this.fast) return
    this.fast = on
    if (on) this.emit('sprint')
  }
  duck() {
    if (this.phase !== 'run') return
    if (this.fast) return this.sprint(false)
    if (this.y > 0.05) this.vy = -22
    this.slide = SLIDE + (this.y > 0.05 ? 0.12 : 0)
    this.want = null
    this.emit('slide')
  }
  resume() {
    if (this.phase === 'explain') {
      this.phase = 'run'
      this.speed = Math.min(this.speed, 5)
      this.safeUntil = this.time + 1.6
    }
  }
  // One question can bring Fino back once per run.
  revive(ok) {
    if (this.phase !== 'chance') return
    this.revived = true
    if (!ok) return this.stop('over')
    this.hearts = 1
    this.phase = 'run'
    this.speed = 4
    this.safeUntil = this.time + 2.6
    this.emit('revive')
  }
  stop(phase) {
    this.phase = phase
    if (phase === 'chance') {
      const q = this.next(LEGS)
      this.seen.push(q.id)
      return this.emit(phase, { q })
    }
    this.emit(phase)
  }
  hurt(item) {
    if (this.time < this.safeUntil) return
    this.safeUntil = this.time + 1.7
    if (item) item.hit = true
    if (this.active.shield) {
      delete this.active.shield
      return this.emit('block', { item })
    }
    this.hearts--
    this.speed *= 0.45
    this.emit('hurt', { item })
    if (!this.hearts) this.stop(this.revived ? 'over' : 'chance')
  }
  // Also used while the run stands still: whoever is stopped in the middle of a jump must not hang in the air. Returns
  // whether he has just landed.
  fall(dt) {
    this.vy -= GRAVITY * dt
    this.y += this.vy * dt
    if (this.y > 0) return false
    this.y = this.vy = 0
    return true
  }
  step(dt) {
    if (this.phase !== 'run') return
    this.time += dt
    const leg = this.gates.findIndex((g) => !g.done)
    const goal = pace(leg < 0 ? LEGS - 1 : this.gates[leg].leg, this.calm) * (this.fast ? 2.1 : 1)
    this.speed += Math.sign(goal - this.speed) * Math.min(Math.abs(goal - this.speed), dt * (this.fast ? 26 : 9))
    const before = this.z
    this.z += this.speed * dt
    const target = this.lane * LANE
    const move = dt * (LANE / 0.17)
    this.x = Math.abs(target - this.x) <= move ? target : this.x + Math.sign(target - this.x) * move
    if (this.y > 0 || this.vy > 0) {
      if (this.fall(dt)) {
        this.emit('land')
        if (this.want > this.time && !this.asked) this.jump()
        this.want = null
      }
    } else if (this.slide > 0) this.slide = Math.max(0, this.slide - dt)
    for (const item of this.items) {
      const half = shapes[item.type].length / 2 + 0.3
      if (item.z - half > this.z) break
      if (item.hit || item.z + half < before) continue
      if (Math.abs(this.x - item.lane * LANE) > 1.05) continue
      const { low, high } = shapes[item.type]
      if (low && this.y > 0.62) continue
      if (high && this.slide > 0 && this.y < 0.35) continue
      // Next to a long vehicle Fino bounces back into his lane.
      if (this.time >= this.safeUntil && !low && !high) {
        const side = Math.abs(this.x - this.from * LANE) < Math.abs(this.x - item.lane * LANE) + 0.4 && this.from !== item.lane
        this.lane = side ? this.from : item.safe === item.lane ? this.lane : item.safe
        this.from = this.lane
      }
      this.hurt(item)
      if (this.phase !== 'run') return
    }
    const pull = this.active.magnet > this.time
    for (const c of this.money) {
      if (c.z > this.z + (pull ? 9 : 0.8)) break
      if (c.taken || c.z < this.z - 1.2) continue
      const dx = Math.abs(c.lane * LANE - this.x)
      if (pull && !c.power ? true : dx < 1.1 && Math.abs(c.y - 0.75 - this.y) < 1.15) this.take(c)
    }
    const gate = this.gates[leg]
    if (gate) {
      if (this.asked !== gate && this.z >= gate.show) {
        this.asked = gate
        this.seen.push(gate.q.id)
        this.emit('ask', { gate })
      }
      if (this.z >= gate.z) this.answer(gate)
    } else if (this.finish && this.z >= this.finish) {
      this.stop('done')
    }
    this.tidy()
  }
  // Forget what lies far behind.
  tidy() {
    if (this.z < this.tidied + 25) return
    this.tidied = this.z
    this.money = this.money.filter((c) => c.z > this.z - 14)
    this.items = this.items.filter((i) => i.z > this.z - 22)
  }
  take(c) {
    c.taken = this.time
    if (!c.power) {
      this.coins += this.multiplier
      return this.emit('coin', { coin: c })
    }
    if (c.power === 'heart') this.hearts = Math.min(HEARTS, this.hearts + 1)
    else this.active[c.power] = c.power === 'shield' ? true : this.time + 9
    this.emit('power', { power: c.power, coin: c })
  }
  answer(gate) {
    const lane = Math.round(this.x / LANE)
    const ok = lane + 1 === gate.right
    gate.done = true
    gate.chosen = lane + 1
    this.asked = null
    const { fast } = this
    this.fast = false
    this.speed = Math.min(this.speed, pace(gate.leg, this.calm))
    this.passed++
    this.answers.push({ q: gate.q, ok })
    if (ok) {
      this.streak++
      this.best = Math.max(this.best, this.streak)
      this.right++
      const reward = (fast ? 15 : 10) * this.multiplier
      this.coins += reward
      const heart = this.streak % 3 === 0 && this.hearts < HEARTS
      if (heart) this.hearts++
      this.emit('right', { gate, reward, heart })
    } else {
      this.streak = 0
      this.hearts--
      this.phase = 'explain'
      this.emit('wrong', { gate, over: this.hearts === 0 })
    }
    this.fill()
  }
  // After reading the explanation of the last heart the second chance follows.
  after() {
    if (this.phase !== 'explain') return
    if (this.hearts > 0) return this.resume()
    this.stop(this.revived ? 'over' : 'chance')
  }
  get stars() {
    if (this.phase !== 'done') return 0
    return 1 + (this.right >= VAULT ? 1 : 0) + (this.coins >= COIN_STAR ? 1 : 0)
  }
  get xp() {
    return this.right + (this.phase === 'done' ? FINISH_XP : 0)
  }
}
