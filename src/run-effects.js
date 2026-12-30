import { BufferGeometry, Color, DoubleSide, DynamicDrawUsage, Float32BufferAttribute, InstancedMesh, Mesh, Object3D } from 'three'
import { laneColors } from './run-gates'
import { LANE } from './run-course'
import { route } from './run-route'
import { Fish } from './run-fish'
import { Jewels, powerColors } from './run-jewel'
import { KIND, mixed, Particles } from './run-particles'
import { free, plainly, shiny } from './run-surface'
import { Weather } from './run-weather'

const dummy = new Object3D()
const tint = (list) => list.map((c) => new Color(c))
const lanes = tint(laneColors)
const gold = tint(['#ffc62e', '#ffe58a', '#ffab1f'])
const party = tint(['#20c997', '#ffd43b', '#8b63ff', '#ff7f50', '#ffffff', '#ff5d8f'])
const blue = tint(['#7cc8ff', '#ffffff', '#4aa3ff'])
const red = tint(['#ff6a4d', '#ffcf4d', '#ffffff'])
// What lies on the road in each stage
const leaves = [['#7fae3a', '#d9a441', '#b8c04a', '#8a5a2c'], ['#d9822b', '#c4552d', '#e0b040'], ['#d8482a', '#e88a2c', '#f0be3c', '#a83a2a'], ['#f3c6e0', '#fff0f6', '#c9a6e8']].map(tint)
const earth = new Color('#cbb48d')
const ash = new Color('#d9d4d0')
const white = new Color('#ffffff')
const water = new Color('#cfe6ff')
const POINTS = 26
const dim = new Color()
const LOOT = 46
const any = (list) => list[Math.floor(Math.random() * list.length)]
const spread = (n) => (Math.random() - 0.5) * 2 * n

// Particles, weather, the trail of light behind Fino, fireworks
export class Effects {
  constructor(ctx) {
    Object.assign(this, { ctx, look: ctx.look, calm: ctx.calm, fino: ctx.fino })
    const { scene, look, shape } = ctx
    this.level = 2
    this.bits = new Particles(ctx)
    this.weather = new Weather(ctx)
    this.fish = new Fish(ctx, this.bits)
    this.trash = []
    const keep = (x) => (this.trash.push(x), x)
    // Trail: a strip of light along the way Fino came
    const g = (this.strip = keep(new BufferGeometry()))
    g.setAttribute('position', new Float32BufferAttribute(new Float32Array(POINTS * 6), 3).setUsage(DynamicDrawUsage))
    const side = []
    const index = []
    for (let i = 0; i < POINTS; i++) {
      side.push(-1, i / (POINTS - 1), 1, i / (POINTS - 1))
      if (i) index.push(i * 2 - 2, i * 2 - 1, i * 2, i * 2 - 1, i * 2 + 1, i * 2)
    }
    g.setAttribute('side', new Float32BufferAttribute(side, 2))
    g.setIndex(index)
    this.glow = { value: 0 }
    this.colour = { value: new Color('#ffd43b') }
    this.trail = new Mesh(
      g,
      keep(
        free(look, {
          ...mixed,
          side: DoubleSide,
          uniforms: { glow: this.glow, tint: this.colour },
          vertexShader: `attribute vec2 side; varying vec2 at;
            void main() { at = side; vec4 mvPosition = viewMatrix * vec4(position, 1.0);
            #include <bend>
            gl_Position = projectionMatrix * mvPosition; }`,
          fragmentShader: `varying vec2 at; uniform float glow; uniform vec3 tint;
            // Threads of light that wind around each other, each with a white core and a soft glow
            void main() {
              float x = at.x, left = (1.0 - at.y) * (1.0 - at.y) * smoothstep(0.0, 0.16, at.y);
              float lane = exp(-x * x * 3.2) * smoothstep(1.0, 0.72, abs(x)), core = 0.0, soft = 0.0;
              for (int i = 0; i < 4; i++) {
                float k = float(i), s = 0.62 - k * 0.13;
                float way = s * sin(at.y * (5.0 + k * 1.7) - uTime * (2.2 + k * 0.7) + k * 2.1) + 0.12 * sin(at.y * 17.0 - uTime * 6.0 + k * 4.0);
                float d = abs(x - way * (0.35 + 0.65 * smoothstep(0.0, 0.4, at.y)));
                float beat = 0.35 + 0.95 * noise2(vec2(at.y * 6.0 - uTime * 5.0, k * 7.0));
                core += exp(-d * d * 900.0) * beat;
                soft += exp(-d * 9.0) * beat * 0.32;
              }
              float dust = noise2(vec2(x * 9.0, at.y * 26.0 - uTime * 9.0));
              vec3 c = tint * (lane * (0.1 + 0.5 * dust * dust) + soft) + mix(tint, vec3(1.0, 0.97, 0.9), 0.7) * core * 1.5;
              gl_FragColor = vec4(c * left * glow * smoothstep(1.0, 0.8, abs(x)), 0.0);
              #include <tonemapping_fragment>
              #include <colorspace_fragment>
            }`,
        }),
      ),
    )
    this.trail.frustumCulled = false
    this.trail.renderOrder = 2
    this.way = Array.from({ length: POINTS }, () => ({ x: 0, y: 0, z: 0 }))
    this.jewels = keep(new Jewels(ctx))
    // Coins that pour out of the open vault
    this.coins = plainly(keep(new InstancedMesh(shape.muenze, keep(shiny(look, { roughness: 0.24, metalness: 0.9 }, [0.45])), LOOT)))
    this.coins.count = 0
    this.coins.frustumCulled = false
    this.coins.castShadow = true
    scene.add(this.trail, this.coins)
    this.loot = []
    this.rockets = []
  }
  attach(course) {
    this.course = course
    this.loot.length = this.rockets.length = 0
    this.bits.clear()
    this.weather.attach(course)
    this.jewels.attach(course)
    this.fish.rest()
    this.lit = this.rush = this.step = this.beat = this.pause = this.poured = 0
    this.glow.value = 0
    this.way.forEach((p) => Object.assign(p, { x: course.x, y: 0, z: -course.z }))
  }
  // Sparks in all directions
  burst(x, y, z, colours, n, power, more = {}) {
    const { bits } = this
    const { kind = KIND.spark, size = 0.05, life = 0.8, fall = 9, drag = 1.6, push = 0, delay = 0, up = 0.35, wide = 0, shell = 0 } = more
    for (let i = bits.many(n); i > 0; i--) {
      const a = Math.random() * Math.PI * 2
      const h = Math.random() * 2 - 1
      // A shell keeps its round shape while it grows.
      const far = shell ? 0.92 + Math.random() * 0.12 : 0.45 + Math.random() * 0.75
      const r = Math.sqrt(1 - h * h) * power * far
      bits.add(kind, x, y, z, Math.cos(a) * r + Math.sign(Math.cos(a)) * wide, h * power * (shell ? far : 0.8) + up * power, Math.sin(a) * r + push, any(colours), size * (0.7 + Math.random() * 0.6), life * (0.6 + Math.random() * 0.8), { fall, drag, delay })
    }
  }
  paper(x, y, z, n, power, push = 0, more = {}) {
    this.burst(x, y, z, party, n, power, { kind: KIND.paper, size: 0.1, life: 2.6, fall: 5, drag: 1.9, push, up: 0.7, ...more })
  }
  // The bridge with a roof: its planks stay dry, and his steps raise no dust there.
  get planks() {
    return this.ctx.passage.tile(this.course.z) === 'gate'
  }
  get wet() {
    return this.look.now.wet > 0.35 && !this.planks
  }
  puff(n, x, z, size = 0.3) {
    const { bits, wet } = this
    for (let i = bits.many(n); i > 0; i--)
      if (wet) bits.add(KIND.drop, x + spread(0.25), 0.06, z + spread(0.2), spread(1.5), 1.6 + Math.random() * 2.2, spread(1) - 3, water, 0.012 + Math.random() * 0.022, 0.6, { fall: 11, drag: 0.6 })
      else bits.add(KIND.smoke, x + spread(0.25), 0.14, z + spread(0.2), spread(0.9), 0.5 + Math.random() * 0.6, spread(0.5), earth, size * (0.7 + Math.random() * 0.6), 0.5 + Math.random() * 0.4, { fall: -0.4, drag: 2.4 })
  }
  // One step: a crown of water around the shoe with drops from its edge, the faster the higher, or a small cloud of dust
  splash(x, z, power = 1) {
    const { bits, look } = this
    if (this.planks) return
    if (!this.wet) return this.puff(2, x, z + 0.1, 0.2)
    const { speed } = this.course
    bits.add(KIND.crown, x, 0.02, z, 0, 0, -speed * 0.16, water, 0.3 + power * 0.08, 0.36, { drag: 0.001 })
    for (let i = bits.many(11 + power * 7); i > 0; i--) {
      const a = Math.random() * 6.28
      const v = 0.5 + Math.random() * 1.1
      // Many fine ones and a few heavy ones
      const size = 0.009 + Math.random() ** 3 * 0.03
      bits.add(KIND.drop, x + Math.cos(a) * 0.11, 0.08, z + Math.sin(a) * 0.09, Math.cos(a) * v * power, (1.3 + Math.random() * 2) * power, Math.sin(a) * v * 0.6 - speed * (0.25 + Math.random() * 0.45), water, size, 0.6, { fall: 10, drag: 0.7 })
    }
    if (power > 0.9 && look.now.night < 0.5) bits.add(KIND.smoke, x, 0.12, z + 0.1, 0, 0.7, -speed * 0.3, water, 0.24, 0.35, { fall: 1.5, drag: 2 })
  }
  // Glitter along the bow a coin flies to the magnet, see run-track.js
  pulled(x, y, z, tx, ty, tz) {
    const side = Math.sign(x - tx) || (Math.round(z) % 2 ? 1 : -1)
    const n = this.bits.many(9)
    for (let i = 0; i < n; i++) {
      const u = (i + 0.5) / n
      const t = u * u
      const arc = Math.sin(u * Math.PI)
      this.bits.add(KIND.glow, x + (tx - x) * t + side * arc * 0.75, y + (ty - y) * t + arc * 0.8, z + (tz - this.course.speed * 0.36 - z) * t, 0, 0, -this.course.speed * 0.25, i % 3 ? gold[0] : powerColors.magnet, 0.2 * (1 - u * 0.5), 0.34, { delay: u * 0.34, drag: 1 })
    }
  }
  // The wind behind him lifts leaves from the road; they whirl and sink again.
  whirl(n, x, z, stage, push) {
    const list = leaves[Math.min(stage, 3)]
    for (let i = this.bits.many(n); i > 0; i--) {
      const side = Math.random() < 0.5 ? -1 : 1
      this.bits.add(KIND.leaf, x + side * (0.25 + Math.random() * 0.75), 0.08, z + 0.4 + spread(0.5), -side * (0.4 + Math.random() * 1.8), 1.6 + Math.random() * 2.2, push * (0.35 + Math.random() * 0.4), any(list), 0.07 + Math.random() * 0.045, 1.5 + Math.random() * 0.8, { fall: 3.6, drag: 1.5 })
    }
  }
  // His hand meets the tail.
  slapped() {
    const { slap, hand } = this.fino.pose
    if (slap === this.slap) return
    if (this.slap !== undefined && slap) {
      const push = -this.course.speed
      this.bits.add(KIND.star, hand.x, hand.y, hand.z + 0.1, 0, 0, push, gold[1], 0.62, 0.32, { drag: 0.001 })
      this.burst(hand.x, hand.y, hand.z, party, 8, 2.2, { push, life: 0.45, size: 0.035, drag: 1 })
    }
    this.slap = slap
  }
  // Drops that fly out of his fur when he shakes himself
  sprayed() {
    const { spray } = this.fino.pose
    const old = this.sprayAt ?? spray
    this.sprayAt = spray
    const n = (spray - old) * 150
    if (n <= 0) return
    const c = this.course
    for (let i = this.bits.many(n); i > 0; i--) {
      const a = Math.random() * 6.28
      const high = Math.random()
      this.bits.add(KIND.drop, c.x + Math.cos(a) * 0.34, 0.5 + high * 1.1, -c.z + Math.sin(a) * 0.3, Math.cos(a) * (2 + Math.random() * 2.6), 0.6 + Math.random() * 2.2, Math.sin(a) * (2 + Math.random() * 2) - (c.phase === 'run' ? c.speed : 0), water, 0.022, 0.65, { fall: 9, drag: 0.8 })
    }
  }
  // A ring that keeps up with Fino
  ring(kind, color, size, life, y = 0.06, delay = 0) {
    const c = this.course
    this.bits.add(kind, c.x, y, -c.z - (kind === KIND.floorRing ? 0 : 0.4), 0, 0, -c.speed, color, size, life, { drag: 0.001, delay })
  }
  // Effects for what happened in the course
  react(e) {
    const c = this.course
    const { x } = c
    const y = c.y
    const z = -c.z
    const push = -c.speed
    if (e.type === 'coin') {
      this.burst(x, y + 1.1, z - 0.7, gold, 5, 2.4, { push, life: 0.45, size: 0.04 })
      this.bits.add(KIND.star, x + spread(0.4), y + 1.3 + spread(0.3), z - 0.8, 0, 0.6, push, gold[1], 0.34, 0.35, { drag: 0.001 })
      this.ring(KIND.ring, gold[0], 0.62, 0.32, y + 1.1)
      const { coin } = e
      if (coin && coin.z - c.z > 1.6 && c.active.magnet > c.time) this.pulled(coin.lane * LANE, coin.y, -coin.z, x, y + 1.1, z)
    }
    if (e.type === 'sprint') {
      this.puff(9, x, z, 0.42)
      this.ring(KIND.floorRing, gold[1], 2.6, 0.5)
      this.burst(x, 0.3, z + 0.3, gold, 16, 4, { push: push * 0.4, life: 0.5 })
    }
    if (e.type === 'jump') this.puff(5, x, z)
    if (e.type === 'land') {
      this.whirl(6, x, z, route[c.stage].terrain, push)
      this.puff(9, x, z, 0.36)
      this.ring(KIND.floorRing, this.wet ? water : earth, 1.3, 0.35)
    }
    if (e.type === 'right') {
      const lane = lanes[Math.round(x / LANE) + 1]
      this.paper(x, 1.7, z - 2, this.calm ? 14 : 50, 7, push * 0.8, { life: 1.6, wide: 3 })
      this.ring(KIND.ring, party[0], 2.6, 0.7, 1.4)
      if (this.calm) return
      this.ring(KIND.ring, lane, 3.8, 0.9, 1.4, 0.08)
      this.ring(KIND.floorRing, party[0], 4.4, 0.8)
      this.burst(x, 1.4, z - 1.2, [party[0], lane, white], 70, 9, { push, life: 0.8, drag: 2.4, fall: 5 })
      for (const s of [-1, 1]) for (let i = 0; i < 3; i++) this.rocket(s * (5 + Math.random() * 4), 10 + Math.random() * 6, z - 34 - i * 12, i * 0.2)
    }
    if (e.type === 'wrong') this.burst(x, 1.4, z - 0.8, red, 34, 6, { push: push * 0.3, life: 0.7 })
    if (e.type === 'power') {
      const list = [powerColors[e.power], white]
      this.burst(x, y + 1.1, z, list, 44, 5, { push, life: 0.8, fall: 0, drag: 2.6 })
      this.ring(KIND.ring, list[0], 2.1, 0.55, y + 1.1)
      this.ring(KIND.floorRing, list[0], 3, 0.7)
    }
    if (e.type === 'revive') {
      this.ring(KIND.floorRing, party[0], 4.5, 1)
      for (let i = this.bits.many(46); i > 0; i--) {
        const a = Math.random() * 6.28
        this.bits.add(KIND.glow, x + Math.cos(a) * 0.9, 0.1, z + Math.sin(a) * 0.9, 0, 1.4 + Math.random() * 2.6, push * 0.2, any(tint(['#5dffc4', '#ffe58a'])), 0.13, 1.1, { delay: Math.random() * 0.4, drag: 0.6 })
      }
    }
    if (e.type === 'hurt') {
      this.burst(x, 1, z - 0.7, red, 30, 6, { push: push * 0.5, life: 0.6 })
      this.puff(8, x, z - 0.4, 0.5)
      for (let i = 0; i < 5; i++) this.bits.add(KIND.star, x + spread(0.5), 1.9 + spread(0.2), z - 0.2, spread(1.4), 1.2, push, gold[1], 0.3, 0.7, { delay: i * 0.05, drag: 0.4 })
    }
    if (e.type === 'block') {
      // The ball itself rings and bursts, see run-shield.js.
      this.burst(x, 1.1, z - 1.2, blue, 16, 5, { push, life: 0.5, drag: 2.4, size: 0.03 })
      this.ring(KIND.ring, blue[0], 2.6, 0.5, 1.1)
    }
  }
  rocket(x, y, z, delay = 0, grand = 0) {
    this.rockets.push({ x, y, z, grand, t: -delay, fly: 0.55 + Math.random() * 0.25, colours: [any(party), any(party), white].map((c) => (grand ? c.clone().multiplyScalar(0.8 + grand * 0.6) : c)) })
  }
  fireworks(dt) {
    const { bits } = this
    for (const r of this.rockets) {
      const before = r.t
      r.t += dt
      if (r.t < 0) continue
      const k = Math.min(1, r.t / r.fly)
      const y = r.y * (1 - (1 - k) ** 2)
      if (k < 1) bits.add(KIND.glow, r.x + spread(0.06), y, r.z, 0, -1.5, 0, gold[1], 0.32 * (r.grand || 1), 0.5, { drag: 1 })
      else if (before < r.fly) {
        const power = 11 + Math.random() * 6
        const n = this.calm ? 40 : 110
        if (!r.grand) this.burst(r.x, r.y, r.z, r.colours, n, power, { life: 2.1, size: 0.3, fall: 4, drag: 1.7, up: 0.1 })
        this.burst(r.x, r.y, r.z, [r.colours[0]], 30, power * 0.7, { kind: KIND.star, life: 1.6, size: 0.7, fall: 2, drag: 1.7, up: 0.1, delay: 0.25 })
        if (!r.grand) bits.add(KIND.glow, r.x, r.y, r.z, 0, 0, 0, r.colours[0], 9, 0.4)
        r.over = true
        // At the finish they are larger: a round shell with a second colour inside
        if (r.grand) {
          const g = r.grand
          this.burst(r.x, r.y, r.z, [r.colours[0]], 170, 17 * g, { shell: 1, life: 2.3, size: 0.4 * g, fall: 3.4 * g, drag: 1.45, up: 0.08 })
          this.burst(r.x, r.y, r.z, [r.colours[1], white], 70, 9 * g, { shell: 1, life: 2.1, size: 0.36 * g, fall: 3.4 * g, drag: 1.45, up: 0.08 })
          bits.add(KIND.glow, r.x, r.y, r.z, 0, -0.6, 0, dim.copy(r.colours[0]).multiplyScalar(0.55), 17 * g, 1.5, { drag: 0.5 })
        }
      }
    }
    if (this.rockets.some((r) => r.over)) this.rockets = this.rockets.filter((r) => !r.over)
  }
  finale(dt) {
    const c = this.course
    const z = -c.z
    this.pause -= dt
    if (this.pause < 0) {
      this.pause = this.calm ? 2.2 : 0.32 + Math.random() * 0.5
      // Two of three rise over the lake, so that the water shows them again.
      const n = (this.salvo = (this.salvo || 0) + 1)
      // Far out, because only there the water lies flat enough to show what is high above it.
      if (n % 3) this.rocket(n % 3 === 1 ? 20 + Math.random() * 12 : 32 + Math.random() * 18, 19 + Math.random() * 11, z - 50 - Math.random() * 22, 0, 1.6)
      else this.rocket(c.x + spread(12), 15 + Math.random() * 7, z - 34 - Math.random() * 12, 0, 1)
      if (!this.calm) this.paper(c.x + spread(5), 5.5 + Math.random() * 2, z - 1 - Math.random() * 6, 12, 3)
    }
    // Fino throws coins while he dances.
    const { toss } = this.fino.pose
    if (toss !== this.tossed) {
      if (this.tossed !== undefined) this.burst(this.fino.root.position.x, 2.4, z, gold, 26, 4, { kind: KIND.star, size: 0.22, life: 0.9, fall: 6, up: 0.9 })
      this.tossed = toss
    }
    this.poured += dt
    const front = -c.finish - 22 + 3.4
    if (this.poured > 0.9 && this.loot.length < (this.calm ? 16 : LOOT) && Math.random() < dt * 22) this.loot.push({ x: spread(0.9), y: 2.8 + Math.random(), z: front, vx: spread(3), vy: 3 + Math.random() * 4, vz: 6 + Math.random() * 9, a: Math.random() * 6, s: 3 + Math.random() * 9, flat: 0 })
    this.loot.forEach((l, i) => {
      if (l.flat < 1) {
        l.vy -= 13 * dt
        l.x += l.vx * dt
        l.y += l.vy * dt
        l.z += l.vz * dt
        l.a += l.s * dt
        if (l.y < 0.3 && l.vy < 0) {
          l.y = 0.3
          l.vy *= -0.42
          l.vx *= 0.7
          l.vz *= 0.7
          if (Math.abs(l.vy) < 0.9) l.flat += dt * 6 + 0.12
        }
      } else l.y = 0.06
      const lie = Math.min(1, l.flat)
      dummy.position.set(l.x, l.y - lie * 0.2, l.z)
      dummy.rotation.set((-Math.PI / 2) * lie, l.a * (1 - lie * 0.98), 0)
      dummy.scale.setScalar(0.72)
      dummy.updateMatrix()
      this.coins.setMatrixAt(i, dummy.matrix)
    })
    if (this.poured > 0.7 && Math.random() < dt * 14) this.bits.add(KIND.star, spread(1.4), 3.3 + spread(1.4), front + 0.4, 0, 0.3, 1.2, gold[1], 0.4, 0.6)
    this.coins.instanceMatrix.needsUpdate = true
  }
  // Smoke from the chimneys of near houses
  smoke(dt) {
    const { chimneys } = this.ctx.town
    this.puffs = (this.puffs || 0) + dt * 5 * this.bits.share
    if (this.puffs < 1 || !chimneys?.length) return
    this.puffs = 0
    const [x, y, z] = any(chimneys)
    if (Math.abs(z + this.course.z) < 60) this.bits.add(KIND.smoke, x, y, z, 0.5, 0.9, 0.2, ash, 0.9 + Math.random() * 0.7, 3.4, { fall: -0.12, drag: 0.3 })
  }
  running(dt, clock) {
    const c = this.course
    const { bits } = this
    const x = c.x
    const z = -c.z
    // Small clouds or splashes at every step, a stream of sparks while sliding
    if (c.slide > 0) {
      this.step += dt * 34
      while (this.step > 1) {
        this.step--
        this.puff(1, x, z + 0.3, 0.32)
        const { spark } = this.fino.pose
        bits.add(KIND.spark, spark.x + spread(0.1), 0.08, spark.z, spread(2.2), 1 + Math.random() * 2, -c.speed * 0.45 + Math.random() * 3, any(gold), 0.035, 0.4, { fall: 7 })
      }
    } else {
      const { step, foot } = this.fino.pose
      if (step !== this.trod) {
        this.trod = step
        this.splash(foot.x, foot.z, c.speed / 11)
      }
    }
    this.blown = (this.blown || 0) + c.speed * dt * (c.y > 0.3 ? 0 : c.fast ? 1.8 : 1)
    if (this.blown > 2.4) {
      this.blown = 0
      this.whirl(1, x, z, route[c.stage].terrain, -c.speed)
    }
    const { magnet, double } = c.active
    if (magnet > c.time) {
      this.beat += dt
      if (this.beat > 0.42) {
        this.beat = 0
        this.ring(KIND.floorRing, powerColors.magnet, 3.4, 0.7)
      }
    }
    // Golden sparks spiral up around him while coins count twice.
    if (double > c.time) {
      this.halo = (this.halo || 0) + dt * 26 * bits.share
      while (this.halo > 1) {
        this.halo--
        const a = clock * 7 + (Math.random() < 0.5 ? 0 : Math.PI)
        bits.add(Math.random() < 0.25 ? KIND.star : KIND.glow, x + Math.cos(a) * 0.62, c.y + 0.15, z + Math.sin(a) * 0.5, -Math.sin(a) * 1.1, 1.7 + Math.random() * 0.5, Math.cos(a) * 0.9 - c.speed, any(gold), 0.13 + Math.random() * 0.1, 0.8, { drag: 0.05 })
      }
    }
    // Now and then a coin flashes.
    if (Math.random() < dt * 5 * bits.share) {
      const m = c.money[Math.floor(Math.random() * c.money.length)]
      if (m && !m.power && m.taken === undefined && m.z > c.z + 3 && m.z < c.z + 45) bits.add(KIND.star, m.lane * LANE + 0.2, m.y + 0.3, -m.z + 0.1, 0, 0, 0, gold[1], 0.5, 0.45)
    }
    const goal = c.fast ? 1 : double > c.time || magnet > c.time ? 0.75 : 0
    this.lit += (goal - this.lit) * (1 - Math.exp(-7 * dt))
    if (goal) this.colour.value.lerp(double > c.time ? powerColors.double : magnet > c.time ? powerColors.magnet : gold[0], 0.2)
  }
  stripe() {
    const c = this.course
    const { way, trail } = this
    this.glow.value = this.lit
    trail.visible = this.lit > 0.02
    // One new point every 45 centimetres
    while (way[1].z + c.z > 0.45) way.splice(1, 0, Object.assign(way.pop(), { x: c.x, y: c.y, z: way[1].z - 0.45 }))
    Object.assign(way[0], { x: c.x, y: c.y, z: -c.z })
    if (!trail.visible) return
    const p = this.strip.attributes.position
    way.forEach((w, i) => {
      const half = 0.52 * (1 - (i / POINTS) * 0.75)
      p.setXYZ(i * 2, w.x - half, w.y * 0.9 + 0.09, w.z + 0.25)
      p.setXYZ(i * 2 + 1, w.x + half, w.y * 0.9 + 0.09, w.z + 0.25)
    })
    p.needsUpdate = true
  }
  frame(dt, clock, view, stage, inside) {
    const c = this.course
    const moving = view === 'run' && c.phase === 'run' && c.time > 0
    if (moving) this.running(dt, clock)
    else this.lit = Math.max(0, this.lit - dt * 3)
    this.sprayed()
    this.slapped()
    this.stripe()
    this.jewels.frame(clock)
    // Only the fireworks at the lake are worth a second look in the water.
    this.bits.mesh.userData.mirror = view === 'done'
    if (view === 'done') this.finale(dt)
    this.coins.count = this.loot.length
    this.fireworks(dt)
    if (this.level) this.smoke(dt), this.fish.frame(dt, c.z, view === 'run' ? route[stage].terrain : 0)
    this.rush += ((moving && c.fast ? 1 : 0) - this.rush) * (1 - Math.exp(-5 * dt))
    this.weather.frame(dt, route[stage].sky, inside, this.rush)
    this.bits.frame(dt)
  }
  quality(level) {
    this.level = level
    this.bits.share = [0.35, 0.7, 1, 1.35][level] * (this.calm ? 0.5 : 1)
    this.weather.quality(level)
    this.jewels.quality(level)
    if (!level) this.fish.rest()
  }
  dispose() {
    this.trash.forEach((t) => t.dispose())
    this.bits.dispose()
    this.weather.dispose()
    this.fish.dispose()
  }
}
