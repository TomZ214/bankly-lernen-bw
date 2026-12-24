import { Color, Object3D } from 'three'
import { hash, Row } from './run-row'
import { colours, Town } from './run-town'

const white = new Color('#fff')
const dummy = new Object3D()
dummy.rotation.order = 'YXZ'
// The big things, drawn by lot for each slot of 5.4 m and each side: weight and name, one list for each stage
const big = [
  [[1, '']],
  [[8, ''], [2, 'cafe'], [2, 'bench'], [6, '']],
  [[3, 'stall'], [2, 'cafe'], [4, ''], [2, 'fountain'], [8, '']],
  [[5, ''], [2, 'cafe'], [6, '']],
  // The quay
  [[9, ''], [2, 'bench'], [3, '']],
]
const sums = big.map((p) => p.reduce((n, [w]) => n + w, 0))
function draw(k, side, stage) {
  const i = stage === 3 && side > 0 ? 4 : stage
  let left = hash(k * 2.31 + 3, side * 5 + stage) * sums[i]
  for (const [weight, name] of big[i]) if ((left -= weight) < 0) return name
  return ''
}
// What stands between them. The lists are walked through one after the other, so the same thing comes back only after a
// while.
const fill = [
  ['wegweiser', '', 'trog', '', 'holzstapel', ''],
  ['litfass', 'kuebel', 'haltestelle', 'fahrrad', 'mast', 'uhr', 'kuebel', 'buecher'],
  ['uhr', 'kuebel', 'fahrrad', 'litfass', 'kuebel', 'mast', 'buecher'],
  ['litfass', 'fahrrad', 'uhr', 'kuebel', 'mast'],
  ['fischkisten', '', '', 'fischkisten', ''],
]
// Tall things stand where two houses meet, there is no awning above them.
const between = new Set(['litfass', 'haltestelle', 'mast', 'uhr'])
const place = { litfass: [6.28, 0.82], haltestelle: [4.6, 1], mast: [6.25, 1], uhr: [6.25, 1], kuebel: [6.3, 0.95], fahrrad: [6.42, 1], buecher: [6.25, 0.95], wegweiser: [5.95, 1.05], trog: [6.1, 1], holzstapel: [6.35, 0.9], fischkisten: [5.75, 1] }
const REACH = [0, 0, 78, 118]

// Furniture of the street: cafés, stalls, benches, clocks, flags and laundry
export class Props extends Town {
  build() {
    const { shape } = this
    this.paint = this.ctx.town.paint
    // So far ahead the wet street mirrors them, see run-row.js.
    this.reflect = 42
    const count = { cafe: 12, sonnenschirm: 8, marktstand: 8, sitzbank: 12, litfass: 8, uhr: 8, drehschild: 8, mast: 8, haltestelle: 6, waesche: 12, fahne: 22, brunnen: 6, trog: 10, wegweiser: 10, holzstapel: 10, kuebel: 18, fischkisten: 10, fahrrad: 12, buecher: 8, zeiger: 32 }
    for (const [name, n] of Object.entries(count)) this.props[name] = this.stock(shape[name], n, false, 2)
    this.measure()
    // These turn in every picture, so they are not laid out with the rest.
    this.turning = { drehschild: this.props.drehschild, zeiger: this.props.zeiger }
    delete this.props.drehschild
    delete this.props.zeiger
    this.signs = []
    this.clocks = []
  }
  // The front of all models looks at the street, only the clocks look along it.
  layout(name, side, at, off, k, x = place[name][0], size = place[name]?.[1] ?? 1, y = 0.17) {
    const seed = hash(k * 2.7, side + 1)
    const { accents } = colours
    this.put(name, side * x, at + off, name === 'uhr' ? 0 : (side * -Math.PI) / 2, size, y, white, accents[Math.floor(hash(k * 1.9, side + 4) * accents.length)], seed)
  }
  place(k, at, side, stage, r, q, over) {
    if (!this.fresh) {
      this.fresh = this.moved = true
      this.signs.length = this.clocks.length = 0
    }
    if (over || at < 6 || at - this.course.z > REACH[this.level]) return
    const what = draw(k, side, stage)
    const quay = stage === 3 && side > 0
    if (what === 'cafe') {
      this.layout('cafe', side, at, 0, k, 5.75, 1)
      if (stage === 2) this.layout('sonnenschirm', side, at, 0, k, 6.3, 0.94)
    } else if (what === 'stall') this.layout('marktstand', side, at, 0, k, 6.05, 0.96)
    else if (what === 'bench') this.layout('sitzbank', side, at, 0.08, k, quay ? 5.6 : 6.1, 1)
    else if (what === 'fountain') this.layout('brunnen', side, at, 0, k, 6.0, 0.84)
    else {
      const list = fill[quay ? 4 : stage]
      const name = list[(((k * 2 + (side > 0 ? 1 : 0) + Math.floor(k / list.length)) % list.length) + list.length) % list.length]
      if (name) {
        // The tram stop stands in the row of the lanterns, but not where one of them is.
        // The half-timbered houses have their doors in the middle, so there everything stands beside them.
        const off = name === 'haltestelle' ? 1 : between.has(name) ? 2.7 : stage > 1 && !quay ? 1.8 + q * 0.4 : (q - 0.5) * 1.2
        this.layout(name, side, at, off, k)
        if (name === 'mast') this.signs.push([side * 6.25, 2.76, -at - off, k])
        if (name === 'uhr') this.clocks.push([side * 6.25, 2.95 + 0.17, -at - off])
      }
    }
    if (stage && !quay) {
      // Flags on every second house, laundry between the others. Without a house (see run-town.js) there is nothing to hang them on.
      if (r > (stage === 3 ? 0.3 : 0.42) && r <= (stage === 3 ? 0.54 : 0.9)) this.layout('fahne', side, at, q > 0.5 ? 1.5 : -1.5, k, stage === 1 ? 5.75 : 6.0, 0.95, 4.35 + q * 0.4)
      else if (stage > 1 && r <= 0.3) this.layout('waesche', side, at, 0, k, 5.95, 1, 4.1 + q * 0.5)
    }
  }
  extra() {}
  frame(dt, clock) {
    this.fresh = false
    Row.prototype.frame.call(this)
    this.dress()
    const { calm } = this.ctx
    const { drehschild, zeiger } = this.turning
    let n = 0
    for (const [x, y, z, k] of this.signs) {
      if (n >= drehschild.instanceMatrix.count) break
      dummy.position.set(x, y, z)
      dummy.rotation.set(0, clock * (calm ? 0.15 : 0.7) + k, 0)
      dummy.scale.setScalar(0.92)
      dummy.updateMatrix()
      drehschild.setMatrixAt(n++, dummy.matrix)
    }
    this.show(drehschild, n)
    // The clocks show the real time. Their hands are only set again when the street or the minute changed.
    this.wait = (this.wait || 0) - dt
    if (this.wait > 0 && !this.moved) return
    this.wait = 1
    this.moved = false
    this.show(zeiger, this.clocks.length ? this.hands(zeiger) : 0)
  }
  hands(mesh) {
    const now = new Date()
    const minute = now.getMinutes() / 60 + now.getSeconds() / 3600
    const hour = (now.getHours() % 12) / 12 + minute / 12
    let n = 0
    for (const [x, y, z] of this.clocks)
      for (let i = 0; i < 4 && n < mesh.instanceMatrix.count; i++) {
        // Front and back, each with a short and a long hand
        const long = i % 2
        const back = i > 1
        dummy.position.set(x, y, z + (back ? -0.132 : 0.132))
        dummy.rotation.set(0, back ? Math.PI : 0, -(long ? minute : hour) * Math.PI * 2)
        if (long) dummy.scale.set(0.29, 0.29, 0.4)
        else dummy.scale.set(0.33, 0.19, 0.4)
        dummy.updateMatrix()
        mesh.setMatrixAt(n++, dummy.matrix)
      }
    return n
  }
  show(mesh, n) {
    mesh.count = n
    mesh.visible = n > 0
    mesh.casts = mesh.near = 0
    if (n) mesh.instanceMatrix.needsUpdate = true
  }
  quality(level) {
    this.level = level
    this.slot = null
  }
}
