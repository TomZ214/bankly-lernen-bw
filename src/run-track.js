import { BoxGeometry, BufferAttribute, CanvasTexture, Color, Group, InstancedMesh, Matrix4, Mesh, Object3D, PlaneGeometry, SRGBColorSpace } from 'three'
import { Break } from './run-break'
import { LANE, shapes, stages } from './run-course'
import { flat, plainly, shiny } from './run-surface'
import { distantCoin, minted } from './run-coin'
import { Gates } from './run-gates'
import { ALWAYS, BEAM, Glow, HALO, NIGHT, POOL, ROAD } from './run-glow'
import { jewelled, pieces } from './run-jewel'
import { loadModels } from './run-models'
import { AHEAD, hash, shorten } from './run-row'
import { dressed, townPaint } from './run-window'

const m4 = new Matrix4()
const dummy = new Object3D()
const jolt = [0, 0, 0, 0]
// Models of the obstacles and how many of them there are. The good levels show finely built ones close to the camera, they
// come with a file of their own.
const models = { hurdle: ['huerde', 50], beam: ['balken_hoch', 50], crates: ['kisten', 50], van: ['transporter', 24], tram: ['bahn', 14] }
const REACH = [0, 0, 34, 52]
// Paint of trams and boxes, stripe colours
const coats = ['#ffc21f', '#ffc21f', '#f2553d', '#ffc21f', '#3f8fe0'].map((c) => new Color(c))
const stripes = ['#12a585', '#f7fafc', '#ffd76a', '#2c5fc0', '#f7fafc'].map((c) => new Color(c))

function drawTown(name) {
  const c = document.createElement('canvas')
  c.width = 768
  c.height = 176
  const x = c.getContext('2d')
  x.fillStyle = '#16304a'
  x.beginPath()
  x.roundRect(0, 0, 768, 176, 30)
  x.fill()
  x.fillStyle = '#ffd02e'
  x.beginPath()
  x.roundRect(9, 9, 750, 158, 23)
  x.fill()
  x.fillStyle = '#16304a'
  x.textAlign = 'center'
  x.textBaseline = 'middle'
  x.font = '900 104px "Nunito", sans-serif'
  x.fillText(name, 384, 95)
  const t = new CanvasTexture(c)
  t.colorSpace = SRGBColorSpace
  return t
}

// Everything on the street: obstacles, coins, question gates, town signs and the bank at the finish
export class Track {
  constructor(ctx) {
    Object.assign(this, { ctx, shape: ctx.shape, look: ctx.look })
    this.trash = []
    this.fine = {}
    this.build()
  }
  keep(thing) {
    this.trash.push(thing)
    return thing
  }
  pool(geometry, count, material, shadow = 1) {
    const mesh = new InstancedMesh(geometry, material, count)
    mesh.count = 0
    mesh.frustumCulled = false
    mesh.castShadow = shadow > 0
    mesh.receiveShadow = shadow > 1
    if (shadow) shorten(mesh)
    this.ctx.scene.add(mesh)
    return this.keep(mesh)
  }
  obstacle(geometry, count) {
    return this.pool(this.keep(dressed(geometry, count)), count, this.metal, 2)
  }
  build() {
    const { shape, look } = this
    this.metal = this.keep(townPaint(look, { calm: this.ctx.calm, name: 'town', clear: 0.45 }))
    const { scene } = this.ctx
    this.things = Object.fromEntries(Object.entries(models).map(([type, [name, count]]) => [type, this.obstacle(shape[name], count)]))
    this.rich = { value: 0 }
    const gold = this.keep(minted(look, this.rich))
    const gem = this.keep(jewelled(look))
    this.steel = this.keep(shiny(look, { color: '#56708a', roughness: 0.4, metalness: 0.6 }))
    this.coins = plainly(this.pool(shape.muenze, 170, gold))
    this.farCoins = plainly(this.pool(this.keep(distantCoin()), 170, gold))
    this.bonus = {}
    for (const [power, piece] of Object.entries(pieces())) this.bonus[power] = plainly(this.pool(this.keep(piece), 6, gem))
    this.break = this.keep(new Break(this.ctx, gold))
    this.board = this.keep(new PlaneGeometry(5.6, 1.28))
    this.bar = this.keep(new BoxGeometry(1, 1, 1))
    this.bar.setAttribute('color', new BufferAttribute(new Float32Array(this.bar.attributes.position.count * 3).fill(1), 3))
    this.dressed = Object.values(this.things)
    this.moving = [this.coins, this.farCoins, ...this.dressed, ...Object.values(this.bonus)]
    this.gates = new Gates(this.ctx)
    this.glow = this.keep(new Glow(this.ctx, 80))
    this.towns = new Map()
    this.bank = new Group()
    const single = (geometry, shadow = true, count = 1) => {
      const g = this.keep(dressed(geometry, count))
      stripes[0].toArray(g.attributes._accent.array)
      g.attributes._seed.setXYZW(0, 0.4, 0.2, 0, 0)
      const mesh = this.keep(new InstancedMesh(g, this.metal, count))
      mesh.setMatrixAt(0, m4.identity())
      mesh.frustumCulled = false
      mesh.castShadow = mesh.receiveShadow = shadow
      return mesh
    }
    // The hinge of the vault is on its left, the wheel in its middle.
    this.vault = single(shape.tresortuer)
    this.vault.position.set(-2.3, 3.35, 2.66)
    this.wheel = single(shape.tresorrad)
    this.wheel.position.set(2.3, 0, 0.5)
    this.vault.add(this.wheel)
    const columns = single(shape.banksaeule, true, 6)
    ;[-6, -4.35, -2.95, 2.95, 4.35, 6].forEach((x, i) => columns.setMatrixAt(i, m4.makeTranslation(x, 1.05, 4.15)))
    this.bank.add(single(shape.bankhaus), columns, this.vault)
    for (const side of [-1, 1]) {
      const lion = single(shape.goldloewe)
      lion.position.set(side * 5.6, 1.4, 3.9)
      lion.rotation.y = side * -0.25
      this.bank.add(lion)
    }
    this.bank.visible = false
    scene.add(this.bank)
  }
  // Fine obstacles. Without this file the simple ones stay.
  fetch() {
    const { shape } = this
    if (shape.fine) return this.refine(), (this.fetched = true)
    loadModels(['fuhrpark']).then((fine) => {
      shape.fine = fine
      this.refine()
    }, () => null).then(() => (this.fetched = true))
  }
  refine() {
    const { shape } = this
    if (this.gone || this.fine.van) return
    for (const [type, [name, count]] of Object.entries(models)) if (shape.fine[name]) this.dressed.push((this.fine[type] = this.obstacle(shape.fine[name], count >> 1)))
    this.moving.push(...Object.values(this.fine))
    // What breaks looks like what was hit.
    this.break.quality(this.level)
    this.ctx.renew()
  }
  attach(course) {
    this.course = course
    this.gates.attach(course)
    this.break.clear()
    for (const s of this.towns.values()) this.drop(s)
    this.towns.clear()
    this.bank.visible = false
    this.open(0)
  }
  // 0 = the vault is shut, 1 = wide open
  open(k) {
    this.opened = k
    // First the wheel turns, then the door swings open.
    const turn = Math.min(1, k / 0.35)
    const swing = Math.max(0, (k - 0.25) / 0.75)
    this.wheel.rotation.z = -turn * turn * (3 - 2 * turn) * 4.4
    this.vault.rotation.y = -(1 - (1 - swing) ** 3) * 1.95
  }
  drop(s) {
    this.ctx.scene.remove(s.group)
    for (const t of [s.bars, s.map, s.material]) t.dispose()
  }
  frame(dt, clock, resting, aside) {
    const c = this.course
    const { z } = c
    for (const mesh of this.moving) mesh.casts = mesh.near = mesh.used = 0
    this.glow.begin()
    const place = (mesh, x, y, at, rx = 0, ry = 0, rz = 0, size = 1) => {
      const i = mesh.used++
      if (i >= mesh.instanceMatrix.count) return
      dummy.position.set(x, y, -at)
      dummy.rotation.set(rx, ry, rz)
      dummy.scale.setScalar(size)
      dummy.updateMatrix()
      mesh.setMatrixAt(i, dummy.matrix)
      if (at < z + this.shade) mesh.casts = i + 1
      if (at < z + 60) mesh.near = i + 1
    }
    for (const item of c.items) {
      if (item.z > z + AHEAD) break
      if (item.z < z - 18) continue
      const x = item.lane * LANE
      const mesh = (item.z < z + this.reach && this.fine[item.type]) || this.things[item.type]
      if (item.hit && shapes[item.type].length < 3) {
        // Better pictures show how it breaks, see run-break.js.
        if (this.level) continue
        item.age = (item.age || 0) + dt
        const t = item.age
        if (t > 1.4) continue
        place(mesh, x + (item.lane || 0.6) * t * 5, Math.max(0, t * 9 - t * t * 13), item.z + t * 9, -t * 7, t * 3, 0)
      } else {
        // Vehicles rock a little on their springs.
        const heavy = this.ctx.calm ? 0 : item.type === 'tram' ? 0.5 : item.type === 'van' ? 1 : 0
        // A beam that Fino has passed flies up, so that it does not hide him.
        const past = item.type === 'beam' ? Math.max(0, z - item.z - 0.4) : 0
        if (item.hit && this.level) this.break.shake(item, dt, jolt)
        else jolt.fill(0)
        place(mesh, x, past * past * 0.9 + heavy * 0.012 * Math.sin(clock * 9 + item.z) + jolt[0], item.z, heavy * 0.0025 * Math.sin(clock * 7.3 + item.z) + jolt[1] * 0.3, jolt[2] * 0.3, heavy * 0.007 * Math.sin(clock * 4.1 + item.z) + jolt[1])
        if (jolt[3]) this.flash(x, item)
      }
      this.wear(mesh, mesh.used - 1, item)
      if (shapes[item.type].length > 3 && item.z > z - 4 && item.z < z + 110) this.shine(x, item)
    }
    if (this.bank.visible) {
      const at = this.bank.position.z
      const gold = Math.max(0, this.opened - 0.25) / 0.75
      this.glow.add(HALO + ALWAYS, 0, 3.35, at + 2.2, 5.5, 1, 0.62, 0.18, gold * 0.75)
      this.glow.add(POOL + ALWAYS, 0, 1.12, at + 5, 3.2, 1, 0.62, 0.18, gold * 0.4, 0, 0, 3.4)
      for (const side of [-4.7, 4.7]) this.glow.add(HALO + NIGHT, side, 4.6, at + 3, 3.4, 1, 0.6, 0.22, 0.5)
      this.glow.add(HALO + NIGHT, 0, 18.4, at - 2, 3, 1, 0.75, 0.4, 0.8)
    }
    this.glow.end()
    for (const mesh of this.dressed) {
      this.close(mesh)
      if (!mesh.changed) continue
      mesh.changed = false
      const { _wall, _accent, _seed } = mesh.geometry.attributes
      _wall.needsUpdate = _accent.needsUpdate = _seed.needsUpdate = true
    }
    this.rich.value += ((c.active.double > c.time ? 1 : 0) - this.rich.value) * Math.min(1, dt * 6)
    const splitCoins = this.level < 2 && !this.ctx.loose && !aside
    for (const m of c.money) {
      if (m.z > z + 95) break
      if (m.z < z - 9) continue
      let x = m.lane * LANE
      let { y } = m
      let at = m.z
      let size = 1
      if (m.taken !== undefined) {
        m.age = (m.age || 0) + dt
        // Drawn by the magnet they come from further away, in a bow.
        m.bow ??= m.z - z > 1.6 ? (m.lane * LANE - c.x || (Math.round(m.z) % 2 ? 1 : -1)) : 0
        const long = m.bow ? 0.36 : 0.2
        if (m.age > long) continue
        const u = m.age / long
        const t = m.bow ? u * u : u
        const arc = Math.sin(u * Math.PI) * Math.min(1, Math.abs(m.bow))
        x += (c.x - x) * t + Math.sign(m.bow) * arc * 0.75
        y += (c.y + 1.1 - y) * t + arc * 0.8
        at += (z + 0.2 - at) * t
        size = 1 - t * 0.7
      }
      // They swing instead of turning around, so that nobody sees only the thin edge.
      const spin = Math.sin(clock * 3.4 + m.z * 0.35)
      if (m.power) place(this.bonus[m.power], x, y + 0.15 + Math.sin(clock * 3) * 0.12, at, Math.sin(clock * 1.3) * 0.08, Math.sin(clock * 1.1 + m.z) * 0.75, 0, size * 0.98)
      else place(splitCoins && at > z + 32 ? this.farCoins : this.coins, x, y, at, 0, spin, 0, size)
    }
    this.close(this.coins)
    this.close(this.farCoins)
    for (const key in this.bonus) this.close(this.bonus[key])
    this.break.frame(dt)
    this.gates.frame(dt, resting)
    c.starts.forEach((start, i) => {
      // The first sign comes later, the others stand a little behind the tunnel or bridge.
      const at = i ? start + 11 : 46
      if (at < z - 14 || at > z + AHEAD || this.towns.has(i)) return
      this.addTown(i, at)
    })
    // In the wardrobe the first sign would stand right behind the hats.
    const first = this.towns.get(0)
    if (first) (first.group || first).visible = !aside
    if (c.finish && c.finish < z + AHEAD) {
      this.bank.visible = true
      this.bank.position.set(0, 0, -c.finish - 22)
    }
  }
  // What Fino ran into, or what his shield threw away
  react(e) {
    if (!this.level || !e.item || (e.type !== 'hurt' && e.type !== 'block')) return
    const k = Math.floor(hash(e.item.z * 0.11, e.item.lane + 5) * coats.length)
    this.break.hit(e.item, e.item.lane * LANE, e.type === 'block', coats[k], stripes[k])
  }
  // A driver who is angry about the bump
  flash(x, item) {
    const y = item.type === 'tram' ? 0.84 : 0.8
    const front = -item.z + shapes[item.type].length / 2 + 0.1
    for (const s of [-0.6, 0.6]) this.glow.add(HALO + ALWAYS, x + s, y, front, 1.7, 1, 0.84, 0.5, 1)
  }
  // Headlights point at Fino, tail lights away from him.
  shine(x, item) {
    const { glow } = this
    const tram = item.type === 'tram'
    const front = -item.z + shapes[item.type].length / 2 + 0.05
    const y = tram ? 0.84 : 0.8
    for (const s of [-0.6, 0.6]) {
      glow.add(HALO + NIGHT, x + s, y, front, 0.95, 1, 0.86, 0.6, 0.7)
      glow.add(BEAM + NIGHT, x + s, y, front, 1.15, 1, 0.85, 0.6, 0.3, s * 0.3, -0.62, 7)
    }
    glow.add(ROAD + NIGHT, x, 0.035, front + 3.3, 1.5, 1, 0.66, 0.24, 0.3, 0, 0, 3.6)
  }
  // Colours and seed belong to the obstacle. They are only sent again when another one takes the place.
  wear(mesh, i, item) {
    if (i >= mesh.instanceMatrix.count) return
    const { _wall, _accent, _seed } = mesh.geometry.attributes
    const seed = Math.fround(hash(item.z * 0.37, item.lane))
    if (_seed.array[i * 4] === seed) return
    const k = Math.floor(hash(item.z * 0.11, item.lane + 5) * coats.length)
    coats[k].toArray(_wall.array, i * 3)
    stripes[k].toArray(_accent.array, i * 3)
    _seed.setXYZW(i, seed, hash(item.z, 7), 0, 0)
    mesh.changed = true
  }
  addTown(i, at) {
    const group = new Group()
    const map = drawTown(stages[i])
    const material = flat(this.look, { map, transparent: true }, { name: 'sign' })
    const board = new Mesh(this.board, material)
    board.position.set(0, 5.6, 0.1)
    const bars = plainly(new InstancedMesh(this.bar, this.steel, 4))
    ;[[0.2, 6.4, 0.2, -4.35, 3.2], [0.2, 6.4, 0.2, 4.35, 3.2], [8.9, 0.16, 0.16, 0, 6.35], [8.9, 0.16, 0.16, 0, 4.86]].forEach(([w, h, d, x, y], i) => bars.setMatrixAt(i, m4.makeScale(w, h, d).setPosition(x, y, 0)))
    bars.frustumCulled = false
    group.add(bars, board)
    group.position.z = -at
    this.ctx.scene.add(group)
    this.towns.set(i, { group, bars, map, material })
  }
  close(mesh) {
    mesh.count = Math.min(mesh.used, mesh.instanceMatrix.count)
    mesh.visible = mesh.count > 0
    if (!mesh.count) return
    mesh.instanceMatrix.clearUpdateRanges()
    mesh.instanceMatrix.addUpdateRange(0, mesh.count * 16)
    mesh.instanceMatrix.needsUpdate = true
  }
  quality(level) {
    this.level = level
    this.reach = REACH[level]
    this.break.quality(level)
    this.gates.quality(level)
    this.metal.detail(level)
    // As far as the shadow picture reaches, see run-light-sun.js. The economical level saves the shadows of small things.
    this.shade = 76
    for (const mesh of [this.coins, this.farCoins, ...Object.values(this.bonus)]) mesh.castShadow = level > 0
    if (level > 1) this.fetch()
  }
  dispose() {
    this.gone = true
    for (const s of this.towns.values()) this.drop(s)
    this.gates.dispose()
    this.trash.forEach((t) => t.dispose())
  }
}
