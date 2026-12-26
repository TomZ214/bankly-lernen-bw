import { PerspectiveCamera } from 'three'
import { QUICK } from './run-post'

const LAYER = 2
// Bytes of new shapes for one picture
const PORTION = 3e5

// Gets the graphics chip ready: shaders are translated in the background before the first picture. Things that appear
// later (gates, bank, fireworks, houses and weather of the next town) are drawn once into one hidden pixel, a few per
// picture, because some chips finish their work only when a shader is used for the first time.
export class Warm {
  constructor(stage) {
    this.stage = stage
    this.camera = new PerspectiveCamera()
    this.camera.layers.set(LAYER)
    this.queue = []
    this.working = false
    this.done = new WeakSet()
    this.last = 0
    // Shaders that nobody needs for the menu, and those of them that are being translated right now
    this.rest = []
    this.under = []
    // Without this extension the browser translates while drawing, so waiting would not help.
    this.silent = stage.renderer.extensions.has('KHR_parallel_shader_compile')
  }
  get busy() {
    // The tuner measures the previous draw. On slow devices a queued upload can be
    // deferred indefinitely, so only exclude frames that actually did extra work.
    return !this.queue || this.fresh || this.early || this.working
  }
  // The run must not start yet: some of its shaders are still missing.
  get early() {
    return this.rest.length > 0 || this.under.length > 0
  }
  // "seen": only what can be seen now, the rest follows bit by bit while the menu is open.
  compile(seen = false) {
    const { renderer, scene, camera, post, town, sun, fill } = this.stage
    // The cameras for the hidden pixel and for things that fly past must see the lights too. Without them the same
    // material would need a second shader, right when the first smoke rises.
    for (const light of [sun, fill]) light.layers.enable(LAYER), light.layers.enable(QUICK)
    town.hidden.visible = false
    const before = renderer.getRenderTarget()
    // The shaders depend on where the picture goes.
    renderer.setRenderTarget(post.main || null)
    this.rest = []
    this.under = []
    const jobs = [renderer.compileAsync(seen ? this.group(this.split()) : scene, camera, scene)]
    for (const [pass, target] of post.passes()) {
      renderer.setRenderTarget(target)
      jobs.push(renderer.compileAsync(pass, post.screen.camera))
    }
    renderer.setRenderTarget(before)
    this.queue = null
    this.guests()
    return Promise.all(jobs)
  }
  // compile() only wants to know the things in it.
  group(things) {
    return { traverse: (f) => things.forEach(f), traverseVisible() {} }
  }
  split() {
    const { scene, town } = this.stage
    const seen = []
    scene.traverse((o) => {
      if (!o.material) return
      let on = o.count !== 0 && o.material !== town.hidden
      for (let p = o; p && on; p = p.parent) on = p.visible
      ;(on ? seen : this.rest).push(o)
    })
    return seen
  }
  // One new shader of the rest for each picture, more of them if the pictures are slow anyway
  prepare(slow) {
    const { renderer, scene, camera, post } = this.stage
    const programs = renderer.info.programs
    const many = programs.length
    const before = renderer.getRenderTarget()
    renderer.setRenderTarget(post.main || null)
    const from = performance.now()
    while (this.rest.length && (slow || programs.length === many) && performance.now() - from < (slow ? 30 : 5)) {
      const o = this.rest.shift()
      renderer.compile(this.group([o]), camera, scene)
      this.under.push(o.material)
    }
    renderer.setRenderTarget(before)
    this.under = this.under.filter((m) => renderer.properties.get(m).currentProgram?.isReady() === false)
    // Now each of them can be drawn once into the hidden pixel.
    if (!this.early) this.fresh = true
  }
  // The furniture of the street comes with a file of its own and nobody waits for it. It appears when its shaders are
  // ready.
  guests() {
    const { stage } = this
    const { renderer, scene, camera, post, life } = stage
    const turn = (this.turn = (this.turn || 0) + 1)
    const old = () => turn !== this.turn || stage.stopped || life.gone || life.shown || !life.level || !life.parts.length
    life.ready.then(() => {
      if (old()) return
      const before = renderer.getRenderTarget()
      renderer.setRenderTarget(post.main || null)
      const job = renderer.compileAsync(life.group, camera, scene)
      renderer.setRenderTarget(before)
      return job
    }).then(() => {
      if (old()) return
      life.show()
      if (this.queue) this.fresh = true
    })
  }
  // Everything that has not been drawn yet: first one thing for each shader, then all other shapes and materials, so
  // that no house or tunnel has to be sent to the graphics chip in the middle of the run.
  collect() {
    const { renderer, scene, town } = this.stage
    const { done } = this
    const parts = (o) => [renderer.properties.get(o.material).currentProgram, o.geometry, o.material]
    const later = []
    scene.traverse((o) => {
      if (!o.isMesh || o.material === town.hidden) return
      let on = o.count !== 0
      for (let p = o; p && on; p = p.parent) on = p.visible
      if (!on) later.push(o)
      else for (const p of parts(o)) if (p) done.add(p)
    })
    const first = []
    const rest = []
    for (const o of later) {
      const [program, ...more] = parts(o)
      if (!program) continue
      if (!done.has(program)) first.push(o)
      else if (more.some((p) => !done.has(p))) rest.push(o)
      for (const p of [program, ...more]) done.add(p)
    }
    this.shaders = first.length
    return [...first, ...rest]
  }
  step() {
    this.working = true
    if (!this.queue) {
      // The first picture draws everything that is in sight.
      this.queue = []
      this.fresh = this.glass = true
      return
    }
    const now = performance.now()
    const slow = now - this.last > 70
    this.last = now
    if (this.early) return this.prepare(slow)
    const { town } = this.stage
    if (!town.soft) (town.soft = true), (town.slot = null)
    const collected = this.fresh
    if (collected) this.queue = this.collect()
    this.fresh = false
    if (this.glass && !slow) {
      const { post, camera } = this.stage
      this.glass = false
      return post.glass.warm(post.screen, post.main, camera)
    }
    // A device that is busy anyway must not get even more to do.
    if (slow || !this.queue.length) {
      this.working = !!collected
      return
    }
    const { renderer, scene, post } = this.stage
    const { shadowMap, autoClear } = renderer
    // One new shader, or a few shapes, for each picture
    const things = []
    for (let size = 0; this.queue.length && things.length < 6 && size < PORTION; ) {
      const o = this.queue.shift()
      things.push(o)
      if (this.shaders-- > 0) break
      for (const a of Object.values(o.geometry.attributes)) size += a.array?.byteLength || 0
    }
    const undo = []
    for (const o of things) {
      const { mask } = o.layers
      const { count } = o
      for (let p = o; p; p = p.parent) if (!p.visible) (p.visible = true), undo.push(() => (p.visible = false))
      o.layers.enable(LAYER)
      if (count === 0) o.count = 1
      undo.push(() => {
        if (count === 0) o.count = 0
        o.layers.mask = mask
      })
    }
    const target = post.main || null
    if (target) target.scissor.set(0, 0, 1, 1), (target.scissorTest = true)
    else renderer.setScissor(0, 0, 1, 1), renderer.setScissorTest(true)
    shadowMap.autoUpdate = false
    renderer.autoClear = false
    renderer.setRenderTarget(target)
    renderer.render(scene, this.camera)
    renderer.autoClear = autoClear
    shadowMap.autoUpdate = true
    if (target) target.scissorTest = false
    else renderer.setScissorTest(false)
    undo.forEach((f) => f())
  }
}
