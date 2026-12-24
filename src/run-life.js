import { Group } from 'three'
import { loadModels } from './run-models'
import { Props } from './run-props'

// This file arrives after everything else and only where it is used: the two simple levels have no furniture, it would
// cost them too many draw calls.
const FROM = 2
let files = null
const load = () => (files ??= loadModels(['strasse']))

// What stands along the way: cafés, stalls, benches, clocks and flags. There are no people and animals on purpose, they
// cost more than anybody notices of them during the run.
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
    this.parts = [new Props(Object.create(ctx, { scene: { value: this.group } }))]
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
  frame(dt, clock) {
    if (this.level) this.parts.forEach((p) => p.frame(dt, clock))
  }
  dispose() {
    this.gone = true
    this.parts.forEach((p) => p.dispose())
  }
}
