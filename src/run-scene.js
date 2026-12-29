import { DirectionalLight, PCFShadowMap, PerspectiveCamera, Scene, Vector3, WebGLRenderer } from 'three'
import { Effects } from './run-effects'
import { Fino } from './run-fino'
import { Glass } from './run-glass'
import { Ground } from './run-ground'
import { Life } from './run-life'
import { Sun } from './run-light-sun'
import { Look } from './run-look'
import { Mirror } from './run-mirror'
import { Nature } from './run-nature'
import { Passage } from './run-passage'
import { pictures } from './run-pictures'
import { Post } from './run-post'
import { Sky } from './run-sky'
import { Stuff } from './run-stuff'
import { guess, painted, renderRatio } from './run-tune'
import { Town } from './run-town'
import { Track } from './run-track'
import { Warm } from './run-warm'

export { loadModels } from './run-models'
const ease = (rate, dt) => 1 - Math.exp(-rate * dt)

// Seconds the arrival at the bank is shown before the result covers it
const SHOW = 3.1

// Puts the parts of the picture together and moves the camera.
export class Stage {
  constructor(canvas, shape, { calm, level }) {
    this.canvas = canvas
    this.calm = calm
    this.clock = 0
    this.view = 'menu'
    this.course = null
    // Higher levels smooth their own render targets. The simple level goes
    // straight to the screen, including after an automatic quality change.
    const renderer = (this.renderer = new WebGLRenderer({ canvas, powerPreference: 'high-performance' }))
    this.software = painted(renderer.getContext())
    this.auto = level === undefined
    // Each question about errors makes the page wait for the graphics chip, three times for every shader.
    renderer.debug.checkShaderErrors = import.meta.env.DEV
    renderer.shadowMap.type = PCFShadowMap
    this.scene = new Scene()
    this.camera = new PerspectiveCamera(60, 1, 0.3, 420)
    this.eye = new Vector3(0, 1.7, 4.6)
    this.aim = new Vector3(0, 1.1, 0)
    this.look = new Look()
    this.at = new Vector3()
    this.to = new Vector3()
    this.shade = new Sun(this.look)
    this.sun = this.shade.light
    // A soft light from behind the camera, so that nothing important lies in the dark
    this.fill = new DirectionalLight('#fff', 1)
    this.scene.add(this.sun, this.sun.target, this.fill, this.fill.target)
    const ctx = (this.ctx = { scene: this.scene, look: this.look, shape, calm, renderer, camera: this.camera, loose: true })
    this.pictures = ctx.pictures = pictures()
    ctx.texture = this.pictures.load
    ctx.agree = (things) => this.shade.agree(things)
    // Things that arrive later are sent to the graphics chip bit by bit, see run-warm.js.
    ctx.renew = () => {
      this.shade.agree(this.scene)
      if (this.warm?.queue) this.warm.fresh = true
    }
    this.stuff = new Stuff(ctx)
    ctx.glass = new Glass()
    this.passage = ctx.passage = new Passage(ctx)
    this.sky = new Sky(ctx)
    this.ground = new Ground(ctx)
    this.nature = new Nature(ctx)
    this.town = new Town(ctx)
    this.track = new Track(ctx)
    this.life = new Life(ctx)
    this.fino = new Fino(ctx)
    ctx.town = this.town
    ctx.nature = this.nature
    ctx.lake = this.ground.lake.material
    ctx.fino = this.fino
    this.effects = ctx.effects = new Effects(ctx)
    ctx.bits = this.effects.bits
    this.passage.build(this.sky.clouds.u.uNoise)
    this.mirror = new Mirror(ctx, this.sky.clouds)
    this.post = new Post(renderer, this.look, this.sun, ctx.glass)
    this.parts = [this.stuff, this.sky, this.ground, this.nature, this.town, this.track, this.life, this.fino, this.effects, this.passage, this.mirror, this.post]
    // Simple houses that only throw shadows are hidden from the camera.
    this.shade.before = () => (this.town.hidden.visible = true)
    this.shade.agree(this.scene)
    this.post.mark(this.camera, [...Object.values(this.effects.weather.meshes).map((m) => m.mesh), this.effects.bits.mesh])
    this.warm = new Warm(this)
    this.setLevel(level ?? guess(renderer.getContext()))
    // The browser may take the graphics away, for example while another app is open. run.jsx builds a new stage then.
    this.lost = (e) => {
      e.preventDefault()
      this.stopped = true
    }
    canvas.addEventListener('webglcontextlost', this.lost)
    canvas.stage = this
  }
  // Puts Fino at the start and prepares what can be seen there. Pictures and shaders arrive side by side.
  open(course) {
    this.attach(course)
    this.snap = true
    this.arrange(0)
    this.effects.frame(0, 0, this.view, 0, 0)
    this.sky.flyers.frame(0, this.camera, 0, true)
    this.build(true)
    return Promise.all([this.pictures.ready(), this.building])
  }
  // What the run needs is there: the fine obstacles and all shaders.
  get complete() {
    return !this.building && !this.warm.early && (this.level < 2 || !!this.track.fetched)
  }
  // A manual choice in the pause menu must use the same resolution as a fresh start.
  get painted() {
    return this.auto && this.software
  }
  // "soft" is the last resort for very slow devices: fewer pixels, see SHARP in run-tune.js. It needs new pictures to draw
  // into but no new shaders.
  setLevel(level, soft = 0, auto = this.auto) {
    const same = level === this.level
    if (same && soft === this.soft && auto === this.auto) return
    this.auto = auto
    this.level = level
    this.soft = soft
    if (same) return this.resize()
    // On Simple, keep the contact shadow under Fino without drawing the scene twice.
    this.renderer.shadowMap.enabled = level > 0
    this.shade.quality(level)
    // The mirror looks at the shadows before they are drawn for the first time.
    if (level) this.renderer.initRenderTarget(this.sun.shadow.map)
    this.parts.forEach((p) => p.quality(level))
    this.look.fit(level)
    this.resize(true)
    if (this.course) this.build()
  }
  // The browser translates the shaders in the background. Until then the last picture stays and the run waits.
  build(seen) {
    const job = this.warm.compile(seen)
    if (!seen && !this.warm.silent) return
    const mine = (this.building = job.then(() => {
      if (this.building !== mine) return
      this.building = null
      if (this.waited) this.frame(0)
      this.waited = false
    }))
  }
  wear(name) {
    this.fino.wear(name)
  }
  resize(qualityChanged = false) {
    const w = this.canvas.clientWidth || innerWidth
    const h = this.canvas.clientHeight || innerHeight
    const dpr = renderRatio(this.level, this.soft, this.painted ? 1 : devicePixelRatio || 1, w * h, this.auto)
    if (this.width !== w || this.height !== h || this.dpr !== dpr) {
      this.renderer.setDrawingBufferSize(w, h, dpr)
      // Three floors the buffer size but rounds the viewport. Keep the final
      // pass on texel centres even when the pixel ratio is fractional.
      this.renderer.setViewport(0, 0, this.canvas.width / dpr, this.canvas.height / dpr)
      this.dpr = dpr
      this.width = w
      this.height = h
      this.wide = w / h > 1
      this.camera.aspect = w / h
      this.camera.updateProjectionMatrix()
    } else if (!qualityChanged) return
    this.post.resize(this.canvas.width, this.canvas.height)
  }
  attach(course) {
    this.course = this.ctx.course = course
    this.swing = null
    this.show = 0
    this.pace = 1
    this.hold = 0
    this.saved = 0
    this.drawn = 0
    this.look.snap()
    for (const p of [this.passage, this.ground, this.nature, this.town, this.track, this.life, this.fino, this.effects]) p.attach(course)
    // The first layout of the street needs the sun of this town, not of the one where the last run ended.
    const { from, to, part } = this.passage.tune(course.z)
    this.look.step(from, 0, to, part)
  }
  react(e) {
    this.fino.react(e)
    this.effects.react(e)
    this.track.react(e)
    if (e.type === 'right' && !this.calm) {
      this.kick = 1
      this.hold = 0.42
    }
    if (e.type === 'land' && !this.calm) this.dip = 0.16
    if (e.type === 'hurt' || e.type === 'wrong') this.shake = this.calm ? 0 : 1
    if (e.type === 'done') {
      this.view = 'done'
      this.show = this.calm ? 0 : SHOW
    }
  }
  // The run stands still while an explanation or the result is shown.
  get resting() {
    return this.view === 'run' && this.course.phase !== 'run'
  }
  // A good moment for work that takes longer than one picture: no question is on a sign or about to appear.
  // Shaders and pictures for later are still being prepared.
  get busy() {
    return !!(this.building || this.warm.busy || this.ground.strip)
  }
  get calmly() {
    if (this.view !== 'run' || this.resting) return true
    const { asked, gates, passed, z, speed } = this.course
    return !asked && !(gates[passed]?.show < z + speed * 1.5)
  }
  shoot(dt) {
    const c = this.course
    const { camera, wide } = this
    const x = c.x
    const z = -c.z
    const { at, to } = this
    let fov = wide ? 52 : 68
    // On wide screens the card covers the right side, so Fino stands in the middle of the rest.
    const aside = (distance, angle) =>
      wide ? Math.min(0.6, 480 / this.width) * Math.tan((angle * Math.PI) / 360) * distance * camera.aspect : 0
    if (this.view === 'shop') {
      fov = wide ? 40 : 58
      const s = aside(3.9, fov)
      if (wide) at.set(s, 1.75, z + 3.9), to.set(s, 1.25, z)
      else at.set(0, 1.75, z + 4.1), to.set(0, 0.08, z)
    } else if (this.view === 'menu') {
      const sway = this.calm ? 0 : Math.sin(this.clock * 0.35) * 0.25
      fov = wide ? 40 : 58
      const s = aside(5.2, fov)
      if (wide) at.set(s + sway, 1.5, z + 5.2), to.set(s, 1.12, z)
      else at.set(sway, 1.75, z + 5.6), to.set(0, -0.62, z)
    } else if (this.view === 'done') {
      const a = this.calm ? 0.2 : Math.sin(this.clock * 0.4) * 0.32
      fov = wide ? 46 : 66
      const s = aside(6.4, fov)
      at.set(x + Math.sin(a) * 6.8 + s, 1.6, z + Math.cos(a) * 6.8)
      to.set(x + s, wide ? 2.3 : -1.6, wide ? z - 2 : z)
      if (this.show > 0) {
        // First the arrival: low in front of the bank, then up and to the houses, until the lake lies behind Fino with
        // the fireworks above it and once more in the water
        const k = 1 - this.show / SHOW
        const out = k * k * (3 - 2 * k)
        fov = wide ? 52 : 68
        at.set(x * (0.8 - out * 0.8) - out * 3.5, 0.8 + out * 3.1, z + 6.4 + out * 3.6)
        // An upright screen is narrow: if he arrives on the left, the camera turns less far to the lake and keeps him in the picture.
        to.set(x * (0.6 - out * 0.6) + out * (wide ? 6 : 6 + Math.min(0, x) * 1.4), 3.8 + out * 1.2, z - 7 - out * 5)
      }
    } else if (this.resting) {
      const s = aside(5, 44)
      fov = wide ? 44 : 60
      if (wide) at.set(x + s, 2.1, z + 5), to.set(x + s, 1.1, z)
      else at.set(x, 1.9, z + 5.2), to.set(x, -0.75, z)
    } else if (this.flying) {
      fov = this.fly(at, to, fov)
    } else if (this.swing !== null && this.swing < 1) {
      // While the countdown runs the camera swings around Fino and rises to its place behind him.
      const k = this.swing * this.swing * this.swing * (this.swing * (this.swing * 6 - 15) + 10)
      const a = Math.sin(k * Math.PI) * (wide ? 0.95 : 0.8)
      const far = 5.4 - Math.sin(k * Math.PI) * 1.3 + k * 1.1
      fov = (wide ? 40 : 58) + k * (wide ? 12 : 10)
      at.set(x + Math.sin(a) * far, 1.6 + k * 2.65 - a * 0.9, z + Math.cos(a) * far)
      to.set(x, (wide ? 1.12 : -0.4) * (1 - k) + (wide ? 1.6 : 1.9) * k, z - 8 * k ** 6)
    } else {
      const portrait = !wide
      at.set(x * (portrait ? 0.7 : 0.62), 4.25 + c.y * 0.22, z + (portrait ? 6.5 : 6.2))
      to.set(x * (portrait ? 0.82 : 0.7), portrait ? 1.9 : c.asked && this.canvas.clientHeight < 520 ? 3 : 1.6, z - 8)
      fov += this.join(at, to)
      this.kick = Math.max(0, (this.kick || 0) - dt * 1.3)
      this.rush = (this.rush || 0) + ((c.fast ? 1 : 0) - (this.rush || 0)) * ease(5, dt)
      if (!this.calm) fov += this.rush * 13 + Math.min(8, Math.max(0, Math.min(c.speed, 16) - 9) * 0.9) + this.kick * 7
    }
    if (this.view !== 'run') this.rush = this.kick = 0
    if (this.view === 'run' && this.swing === null) {
      this.swing = c.time > 0 || this.calm ? 1 : 0
      // Only the first run begins with the flight.
      this.flying = !this.swing && !this.flown && !this.painted
      this.flown = true
    }
    else if (this.swing !== null && this.swing < 1) this.swing = c.time > 0 ? 1 : Math.min(1, this.swing + dt / 1.8)
    if (this.swing >= 1 || this.view !== 'run') this.flying = false
    const jump = this.snap ? 1 : 0
    this.snap = false
    const follow = this.view !== 'run' ? 3.2 : this.resting ? 5 : 13
    const k = jump || ease(follow, dt)
    // The camera keeps up with the run itself and only smooths the rest.
    if (this.view === 'run' && this.before !== undefined) {
      this.eye.z += z - this.before
      this.aim.z += z - this.before
    }
    this.before = z
    this.eye.lerp(at, k)
    this.aim.lerp(to, k)
    this.shake = Math.max(0, (this.shake || 0) - dt * 2.4)
    this.dip = Math.max(0, (this.dip || 0) - dt * 0.9)
    camera.position.copy(this.eye)
    camera.position.y -= Math.sin((this.dip / 0.16) * Math.PI) * 0.09
    if (this.shake) camera.position.x += Math.sin(this.clock * 61) * 0.16 * this.shake
    camera.fov += (fov - camera.fov) * (jump || ease(4, dt))
    camera.updateProjectionMatrix()
    camera.lookAt(this.aim)
    if (!this.calm) camera.rotateZ(-this.fino.pose.lean * 0.05)
    const curve = this.view === 'run' && !this.calm ? Math.sin(c.z * 0.0065) * 0.00055 : 0
    this.look.u.uBend.value.x += (curve - this.look.u.uBend.value.x) * ease(1.5, dt)
  }
  // The first countdown: white mist closes over Fino, then the camera dives from high above the valley through a bank of
  // clouds down to its place behind him. The end of the countdown ends it wherever it is.
  fly(at, to, fov) {
    const { mist } = this.passage
    const s = this.swing
    const cut = 0.1
    const z = -this.course.z
    if (s < cut) {
      mist.white(s / cut)
      at.copy(this.eye)
      to.copy(this.aim)
      return this.camera.fov
    }
    if (!this.above) this.above = this.snap = true
    const u = (s - cut) / (1 - cut)
    // It glides above the clouds, dives and lands softly.
    const k = 1 - (1 - u ** 1.6) ** 2.5
    const m = 1 - k
    at.set(-15 * m * Math.cos(k * 2), 4.25 + 46 * m, z + (this.wide ? 6.2 : 6.5) + 26 * m * m)
    to.set(9 * m, (this.wide ? 1.6 : 1.9) + 25 * m * m, z - 8 - 66 * m)
    mist.white(Math.max(1 - u / 0.12, 0.45 * Math.max(0, 1 - Math.abs(at.y - 23) / 6)))
    return fov + 6 * m
  }
  // Between the stages nothing has to be read, so the camera shows more of the place: low in the tunnel, high above the
  // valley with a slow turn from one railing to the other, low again under the lanterns. Returns how much wider it gets.
  join(at, to) {
    const { join, kind, now } = this.passage
    if (!join) return 0
    if (kind !== 'bridge') {
      at.y -= 0.75 * join
      to.y += 0.35 * join
      return this.calm ? 0 : 5 * join
    }
    const part = Math.min(1, Math.max(0, (-at.z - now.from + 6) / (now.to - now.from)))
    const turn = this.calm ? 0 : Math.sin(part * Math.PI * 2)
    at.y += (this.calm ? 0.8 : 2.1) * join
    at.x += turn * 2.7 * join
    to.x -= turn * 1.1 * join
    to.y -= 0.35 * join
    return this.calm ? 0 : 7 * join
  }
  light(dt) {
    const c = this.course
    const { look, sun, fill } = this
    const { from, to, part } = this.passage.tune(c.z)
    look.step(from, dt, to, part)
    look.u.uTime.value = this.clock
    look.u.uEye.value.copy(this.camera.position)
    const { now } = look
    const x = c.x
    const z = -c.z
    sun.color.copy(now.sun)
    sun.intensity = now.power
    this.shade.aim(x * 0.5, z - 9)
    if (this.level > 1) fill.color.copy(now.cool)
    else fill.color.copy(now.low).lerp(now.mid, 0.35)
    fill.intensity = now.fill * (this.view === 'run' && !this.resting ? 0.9 : 1.7)
    fill.position.set(x - 5, 6, z + 11)
    fill.target.position.set(x, 1, z)
  }
  // Everything that moves on its own and decides what can be seen
  arrange(dt) {
    const { view, clock, resting } = this
    const still = view === 'menu' || view === 'shop'
    // Keep the full layout while the menu camera moves. Sight checks the
    // actual camera after shoot(), even when the running view's shortcut is off.
    this.ctx.trimRows = this.level < 2 && (still || !this.ctx.loose)
    this.nature.frame(dt, clock)
    this.town.frame(dt, clock, still)
    this.track.frame(dt, clock, resting, still)
    this.life.frame(dt, clock)
    this.fino.frame(dt, clock, view, resting)
  }
  frame(dt) {
    if (this.stopped || !this.course) return
    if (this.building) {
      this.waited = true
      this.pace = 0
      return
    }
    // While Fino only stands around, the processor keeps time for buttons and texts.
    const now = performance.now()
    if (this.painted && dt && !this.snap && (this.view !== 'run' || this.resting) && now - this.drawn < 250) {
      this.saved += dt
      return
    }
    dt = Math.min(0.25, dt + this.saved)
    this.saved = 0
    this.drawn = now
    // A blink of slow motion when Fino hits the right gate. run.jsx slows the run by the same factor.
    this.hold = Math.max(0, (this.hold || 0) - dt)
    this.pace = this.hold > 0 ? 0.38 + 0.62 * (1 - Math.sin((this.hold / 0.42) * Math.PI)) : 1
    dt *= this.pace
    this.clock += dt
    const c = this.course
    const { view, clock, resting } = this
    this.ctx.loose = view !== 'run' || resting || this.snap || !(this.swing >= 1)
    this.ground.frame(dt, clock)
    this.arrange(dt)
    this.shoot(dt)
    if (this.ctx.trimRows) {
      this.camera.updateMatrixWorld()
      this.town.trim()
      this.nature.trim()
    }
    this.light(dt)
    this.passage.frame(dt, clock, this.camera, this.flying)
    if (view === 'done') this.show = Math.max(0, (this.show || 0) - dt)
    if (view === 'done') this.track.open(Math.min(1, this.track.opened + dt * 0.7))
    const stage = this.ground.stageAt(c.z)
    const from = c.starts[stage]
    const part = (c.z - from) / ((c.starts[stage + 1] || c.finish || from + 600) - from)
    this.effects.frame(dt, clock, view, stage, part)
    const fresh = this.look.jumped
    this.sky.frame(dt, this.camera, c.z, Math.min(1, part))
    this.mirror.frame(fresh)
    const distance = (this.fino.body.far = this.camera.position.distanceTo(this.fino.root.position))
    const { fx } = this.post
    fx.fox.copy(this.fino.root.position)
    fx.gold.set(0, 3.3, -(c.finish || 0) - 20.6, this.track.bank.visible ? Math.max(0, this.track.opened - 0.25) * 0.09 : 0)
    fx.rain = this.effects.weather.now.rain
    Object.assign(fx, {
      rush: this.calm ? 0 : Math.min(1, (this.rush || 0) + (this.kick || 0) * 0.5),
      shock: this.calm ? 0 : this.shake || 0,
      focus: view === 'run' && !resting ? (this.flying ? 0 : 1 - (this.swing ?? 1)) : view === 'done' ? (this.show > 0 ? 0 : 0.3) : 1,
      flare: view === 'run' && !resting,
      distance,
    })
    this.town.hidden.visible = false
    this.warm.step()
    this.post.render(this.scene, this.camera)
  }
  dispose() {
    this.stopped = true
    if (this.canvas.stage === this) this.canvas.stage = null
    this.canvas.removeEventListener('webglcontextlost', this.lost)
    this.parts.forEach((p) => p.dispose())
    this.pictures.dispose()
    this.shade.dispose()
    this.look.dispose()
    this.renderer.dispose()
  }
}
