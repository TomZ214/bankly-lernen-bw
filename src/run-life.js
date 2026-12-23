import { Group } from 'three'
import { Animals, HERD } from './run-animals'
import { loadModels } from './run-models'
import { MOST, People } from './run-people'
import { Props } from './run-props'
import { Rig, folkPaint, rigShade } from './run-rig'

// These files arrive after everything else and only where they are used: the two simple levels have no inhabitants, they
// would cost a quarter more draw calls there.
const FROM = 2
let files = null
const load = () => (files ??= loadModels(['leute', 'strasse']))

// Everybody who lives along the way, and what stands there for them. All figures share one material and one picture with
// their bones.
export class Life {
  constructor(ctx) {
    this.ctx = ctx
    this.group = new Group()
    this.parts = []
    this.level = 0
    this.ready = Promise.resolve()
  }
  // Without this file the street is only empty, the run goes on.
  quality(level) {
    this.level = level < FROM ? 0 : level
    if (this.level && !this.parts.length) this.ready = load().then((shape) => this.build(shape), () => (files = null))
    this.settle()
  }
  build(shape) {
    if (this.gone || this.parts.length) return
    const { ctx } = this
    Object.assign(ctx.shape, shape)
    ctx.town.more('haus4')
    this.rig = new Rig(MOST + HERD)
    this.paint = folkPaint(ctx.look, this.rig)
    this.shade = rigShade(this.rig)
    this.parts = [new People(ctx, this.rig, this.paint, this.shade, this.group), new Animals(ctx, this.rig, this.paint, this.shade, this.group), new Props(Object.create(ctx, { scene: { value: this.group } }))]
    this.settle()
    ctx.agree(ctx.scene)
    ctx.agree(this.group)
    if (this.course) this.attach(this.course)
  }
  settle() {
    if (!this.parts.length) return
    this.parts.forEach((p) => p.quality(this.level))
    if (!this.level) this.ctx.scene.remove(this.group), (this.shown = false)
  }
  // Called by run-warm.js when the shaders are ready
  show() {
    this.shown = true
    this.ctx.scene.add(this.group)
  }
  attach(course) {
    this.course = course
    this.parts.forEach((p) => p.attach(course))
  }
  react(e) {
    if (this.level) this.parts.forEach((p) => p.react?.(e))
  }
  frame(dt, clock) {
    if (!this.level || !this.parts.length) return
    this.parts.forEach((p) => p.frame(dt, clock))
    this.rig.upload()
  }
  dispose() {
    this.gone = true
    if (!this.parts.length) return
    this.parts.forEach((p) => p.dispose())
    for (const t of [this.rig, this.paint, this.shade]) t.dispose()
  }
}
