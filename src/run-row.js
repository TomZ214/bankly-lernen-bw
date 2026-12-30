import { InstancedMesh, Object3D } from 'three'
import { Sight } from './run-sight'
import { route } from './run-route'

export const SLOT = 5.4
export const TILE = 12
export const AHEAD = 168
// Only the distant roadside scenery is shortened. Gates, coins, the ground
// and the course itself keep the full range on every quality level.
const SCENERY = [108, 135, AHEAD, AHEAD]
export const hash = (a, b = 0) => {
  const n = Math.sin(a * 127.1 + b * 311.7) * 43758.5453
  return n - Math.floor(n)
}
const dummy = new Object3D()
// Moves the place where simple things melt into their detailed version, see swapCut in run-surface.js. While Fino stands
// still the change comes to an end by itself, so that nothing stays full of dots.
export const MELT = 8
export const melt = (swap, edge, z, dt) => {
  const { value } = swap
  const goal = Math.abs(z - value.z) > 1e-6 ? 1 : 0
  swap.part = Math.min(1, Math.max(0, (swap.part ?? 1) + (goal ? dt : -dt) * 2.5))
  const long = Math.max(0.01, MELT * swap.part)
  value.set(edge - (MELT - long) / 2, long, z)
}

// Only the first "casts" copies of a pool are drawn into the shadow map and only the first "near" ones into the mirror
// of the wet street (run-water.js): small things far away are not more than a smear in there.
export const shorten = (mesh) => {
  let all = 0
  mesh.casts = mesh.near = Infinity
  mesh.onBeforeShadow = () => {
    all = mesh.count
    mesh.count = Math.min(all, mesh.casts)
  }
  mesh.onBeforeRender = (renderer, scene, camera) => {
    all = mesh.count
    if (camera.userData.mirror) mesh.count = Math.min(all, mesh.near)
  }
  mesh.onAfterShadow = mesh.onAfterRender = () => (mesh.count = all)
  return mesh
}

// Base for everything that lines the street. The content depends only on the position, so any part can be redrawn at
// any time. Subclasses fill this.props with pools and place them in layout().
export class Row {
  constructor(ctx) {
    Object.assign(this, { ctx, shape: ctx.shape, look: ctx.look })
    this.trash = []
    this.props = {}
    this.sights = []
    this.build()
  }
  keep(thing) {
    this.trash.push(thing)
    return thing
  }
  // shadow: 0 none, 1 casts, 2 casts and receives, 3 only receives
  pool(geometry, count, material, shadow = 0) {
    const mesh = new InstancedMesh(geometry, material, count)
    mesh.count = 0
    mesh.frustumCulled = false
    mesh.castShadow = shadow === 1 || shadow === 2
    mesh.receiveShadow = shadow > 1
    shorten(mesh)
    this.ctx.scene.add(mesh)
    return this.keep(mesh)
  }
  attach(course) {
    this.course = course
    this.slot = null
  }
  stageAt(z) {
    const { starts } = this.course
    let n = 0
    while (n + 1 < starts.length && starts[n + 1] <= z) n++
    return n
  }
  put(name, x, at, turn = 0, size = 1, y = 0) {
    const mesh = this.props[name]
    const i = (this.used[name] = (this.used[name] || 0) + 1) - 1
    if (i >= mesh.instanceMatrix.count) return
    dummy.position.set(x, y, -at)
    dummy.rotation.set(0, turn, 0)
    dummy.scale.setScalar(size)
    dummy.updateMatrix()
    mesh.setMatrixAt(i, dummy.matrix)
  }
  // Can a thing with radius r at this place get into the picture before the street is laid out again? "loose" is set by the
  // scene while the camera does not simply follow Fino.
  sees(x, at, r) {
    const { camera, loose } = this.ctx
    if (loose) return true
    // The camera stands 6.5 m behind him. In a sprint it opens up to about 98 degrees.
    const ahead = at - this.course.z + 6.5 + r
    return ahead > 0 && Math.abs(x) - r - 2.4 < ahead * camera.aspect * 1.15
  }
  // Can a thing with this radius and height throw a shadow into the part of the street that the shadow map covers? The
  // numbers belong to the light in run-scene.js.
  casts(x, at, r, tall) {
    const { dir } = this.look.now
    const { course } = this
    const flat = Math.hypot(dir.x, dir.z)
    const steep = Math.atan(Math.max(dir.y / flat, 0.42))
    const [dx, dz] = [x - course.x * 0.5, 9 + course.z - at]
    const along = (dx * dir.x + dz * dir.z) / flat - 6
    // 6 m more, because the street is only laid out again after 5.4 m
    return Math.abs(dz * dir.x - dx * dir.z) / flat < 19 + r && tall * Math.cos(steep) - (along - 6) * Math.sin(steep) > -21
  }
  // Calls place(k, at, side, stage, r, q) for every slot of the visible street. r and q are fixed random numbers.
  frame() {
    const { z } = this.course
    const first = Math.floor((z - 16) / SLOT)
    const { loose, camera, trimRows } = this.ctx
    // The countdown needs the full row again even at the same starting position.
    if (first === this.slot && loose === this.loose && camera.aspect === this.aspect && trimRows === this.trimRows) return
    this.slot = first
    this.loose = loose
    this.trimRows = trimRows
    this.aspect = camera.aspect
    this.used = {}
    for (const mesh of Object.values(this.props)) {
      if (mesh.casts !== undefined) mesh.casts = 0
      if (this.reflect) mesh.near = 0
    }
    const end = this.course.finish ? this.course.finish + 4 : Infinity
    const ahead = SCENERY[this.level] ?? AHEAD
    for (let k = first; k < first + (ahead + 16) / SLOT; k++) {
      const at = k * SLOT
      if (this.ctx.passage.covers(at)) continue
      const i = this.stageAt(at)
      const stop = route[i]
      const offset = at - this.course.starts[i]
      // Keep street furniture, trees and houses clear of the bridge towers
      // and the two open squares in front of the pyramid and palace.
      if (stop.name === 'Heidelberg' && Math.abs(offset - 14) < 5) continue
      for (const side of [-1, 1]) {
        if (stop.name === 'Karlsruhe' && offset < (side < 0 ? 80 : 164)) {
          this.garden?.(k, at, side, offset)
          continue
        }
        this.place(k, at, side, stop.terrain, hash(k, side), hash(k * 1.7, side + 4), at > end, stop)
      }
    }
    this.extra?.(z)
    this.sights.length = 0
    for (const [name, mesh] of Object.entries(this.props)) {
      mesh.count = Math.min(this.used[name] || 0, mesh.instanceMatrix.count)
      mesh.visible = mesh.count > 0
      if (!mesh.visible) continue
      this.send(mesh)
      if (trimRows && !mesh.castShadow) {
        const sight = (mesh.sight ??= new Sight(mesh))
        sight.layout()
        this.sights.push(sight)
      }
    }
  }
  trim() {
    for (const sight of this.sights) sight.frame(this.ctx.camera, this.look.u.uBend.value.x)
  }
  send(mesh) {
    const { instanceMatrix } = mesh
    instanceMatrix.clearUpdateRanges()
    instanceMatrix.addUpdateRange(0, mesh.count * 16)
    instanceMatrix.needsUpdate = true
    if (mesh.instanceColor) {
      mesh.instanceColor.clearUpdateRanges()
      mesh.instanceColor.addUpdateRange(0, mesh.count * 3)
      mesh.instanceColor.needsUpdate = true
    }
  }
  quality() {}
  dispose() {
    this.trash.forEach((t) => t.dispose())
  }
}
