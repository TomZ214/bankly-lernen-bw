import { Color, Object3D, Vector3 } from 'three'
import { BEAM, Glow, HALO, NIGHT, POOL } from './run-glow'
import { landmarks } from './run-landmarks'
import { route } from './run-route'
import { AHEAD, hash, MELT, melt, Row, SLOT } from './run-row'
import { bounds } from './run-sight'
import { dressed, townPaint } from './run-window'

// Beyond this distance houses are drawn in their simple version, one number per quality level. Over the last metres
// before it one version melts into the other.
const NEAR = [20, 32, 42, 60]
const index = Object.fromEntries(route.map(({ name }, i) => [name, i]))
const walls = {
  stuttgart: ['#f6d2a8', '#f2b8a2', '#cfe0dc', '#f7e7c4', '#e9a88f', '#b9d2dd', '#f3d98e', '#d9c3d6', '#fbf1df'],
  ulm: ['#fff1d8', '#fbdc9c', '#f3c9a4', '#e6efe0', '#f6b99b', '#d5e3e8', '#f9e9c0'],
  heidelberg: ['#f4af83', '#fbe8c2', '#f9ce87', '#e5886c', '#efd0ba'],
  karlsruhe: ['#ffe198', '#fff1cb', '#eeb87e', '#e4ebcf', '#f6d2a4'],
}
const accents = ['#0f9d7c', '#d8453b', '#3a63c4', '#e8952a', '#7a4fc0', '#1f7f8f', '#c2386a', '#4f7d2f']
const parsed = (list) => list.map((c) => new Color(c))
export const colours = Object.fromEntries(Object.entries({ ...walls, accents }).map(([name, list]) => [name, parsed(list)]))
const homes = ['haus1', 'haus2', 'haus3']
const white = new Color('#fff')
const dummy = new Object3D()
// On the economical level thin things are left out where they are only a few pixels wide.
const sight = { laterne: 75, lichterkette: 80, lichterkette2: 65 }
const wheel = new Object3D()
wheel.rotation.order = 'YXZ'
// Top of the chimneys: along the street, up, away from the street
const chimneys = { altbau1: [1.9, 13.1, 0.7], altbau2: [-1.7, 14, 0.6], altbau3: [-1.5, 12.8, 0.7], haus1: [0.98, 8.9, 0.55], haus2: [0.94, 10.6, 0.55], haus3: [0.98, 9.2, 0.55], haus4: [0.98, 8.6, 0.55], schwarzwaldhaus: [1.3, 9, 0.3], muehle: [-0.9, 8.1, 0.6] }

// Houses, lanterns, landmarks, boats and the airship
export class Town extends Row {
  build() {
    const { shape } = this
    const { calm } = this.ctx
    this.paint = this.keep(townPaint(this.look, { calm }))
    this.near = NEAR[2]
    // Only the few houses that are just changing use the material that can melt. Until its shader is ready, see
    // run-warm.js, they change at once.
    this.swap = { value: new Vector3(NEAR[2], MELT, 0) }
    this.fades = [1, -1].map((way) => ({ uSwap: this.swap, uWay: { value: way } }))
    this.melting = this.fades.map((swap) => this.keep(townPaint(this.look, { calm, name: 'wechsel', swap })))
    this.soft = false
    this.hidden = this.ctx.hidden
    this.homes = homes
    for (const name of ['haus1', 'haus2', 'haus3', 'altbau1', 'altbau2', 'altbau3', 'schwarzwaldhaus', 'muehle']) this.raise(name)
    for (const name of ['lichterkette', 'lichterkette2']) this.props[name] = this.stock(shape[name], 24, false, 0)
    this.glow = this.keep(new Glow(this.ctx, 110))
    // The light of the lighthouse turns, so it has its own list.
    this.beam = this.keep(new Glow(this.ctx, 6))
    this.turning = { '>': this.stock(shape.muehlrad, 6, false, 1), '<': this.stock(shape.muehlrad, 6, true, 1) }
    this.wheels = []
    // For smoke: tops of the chimneys of all near houses as [x, y, z]
    this.chimneys = []
    for (const name of ['laterne', 'segelboot']) this.props[name] = this.stock(shape[name], 48, false, 1)
    for (const name of ['fernsehturm', 'muenster', 'leuchtturm', 'loewe']) this.props[name] = this.stock(shape[name], 2, false, 1)
    for (const [name, geometry] of Object.entries(landmarks())) {
      const shade = name === 'brueckentor' || name === 'pyramide'
      this.props[name] = this.stock(geometry, name === 'neckarufer' ? 6 : 1, false, shade ? 1 : 0)
    }
    this.measure()
    this.zeppelin = this.stock(shape.zeppelin, 1, false, 0)
    this.zeppelin.geometry.attributes._accent.setXYZ(0, colours.accents[0].r, colours.accents[0].g, colours.accents[0].b)
  }
  // One more kind of house
  raise(name) {
    const { shape } = this
    // The left side of the street shows the same houses in a mirror.
    for (const side of ['>', '<']) {
      this.props[name + side] = this.stock(shape[name], 24, side === '<', 3)
      this.props[name + '_fern' + side] = this.stock(shape[name + '_fern'], 32, side === '<', 3)
      for (const [i, kind] of ['', '_fern'].entries()) {
        const mesh = this.stock(shape[name + kind], 12, side === '<', 3, this.melting[i])
        mesh.fade = this.fades[i]
        this.props[name + kind + '_mix' + side] = mesh
      }
      // The shadow always comes from the simple version, so it stays the same when Fino comes closer.
      const shade = (this.props[name + '_shade' + side] = this.pool(shape[name + '_fern'], 32, this.hidden, 1))
      if (side === '<') shade.scale.x = -1
    }
  }
  // Houses from strasse.glb, which arrives later and not on every level (see run-life.js)
  more(name) {
    this.raise(name)
    this.measure()
    this.homes = [...homes, name]
    this.slot = null
  }
  // Distance of the farthest point from the origin, seen from above, and height
  measure() {
    this.wide = {}
    this.tall = {}
    for (const [name, mesh] of Object.entries(this.props)) {
      const { wide, tall } = bounds(mesh.geometry)
      this.wide[name] = wide
      this.tall[name] = tall
    }
  }
  stock(geometry, count, mirror, shadow, material = this.paint) {
    const mesh = this.pool(this.keep(dressed(geometry, count)), count, material, shadow)
    if (mirror) mesh.scale.x = -1
    return mesh
  }
  // Like Row.put, with colours and a random seed for each copy
  put(name, x, at, turn = 0, size = 1, y = 0, wall = white, accent = white, seed = 0, tall = 1, float = 0) {
    const mesh = this.props[name]
    if (!this.sees(x, at, this.wide[name] * size) || (!this.level && at - this.course.z > sight[name])) return
    const i = (this.used[name] = (this.used[name] || 0) + 1) - 1
    if (i >= mesh.instanceMatrix.count) return
    if (mesh.castShadow && this.casts(x, at, this.wide[name] * size, this.tall[name] * size)) mesh.casts = i + 1
    if (this.reflect && at - this.course.z < this.reflect) mesh.near = i + 1
    dummy.position.set(x, y, -at)
    dummy.rotation.set(0, turn, 0)
    dummy.scale.set(size, size * tall, size)
    dummy.updateMatrix()
    mesh.setMatrixAt(i, dummy.matrix)
    const { _wall, _accent, _seed } = mesh.geometry.attributes
    if (!_wall) return
    _wall.setXYZ(i, wall.r, wall.g, wall.b)
    _accent.setXYZ(i, accent.r, accent.g, accent.b)
    _seed.setXYZW(i, seed, hash(seed * 31, 3), hash(seed * 17, 5), float)
    mesh.dressed = true
  }
  // The simple house that throws the shadow of this one, also when the house itself is already out of the picture
  shadow(name, x, at, size, tall) {
    if (!this.level) return
    const mesh = this.props[name]
    const i = this.used[name] || 0
    if (i >= mesh.instanceMatrix.count || !this.casts(x, at, this.wide[name] * size, this.tall[name] * size * tall)) return
    dummy.position.set(Math.abs(x), 0, -at)
    dummy.rotation.set(0, -Math.PI / 2, 0)
    dummy.scale.set(size, size * tall, size)
    dummy.updateMatrix()
    mesh.setMatrixAt(i, dummy.matrix)
    this.used[name] = mesh.casts = i + 1
  }
  house(name, side, x, at, k, { size = 1, set = 'ulm', tall = 1 } = {}) {
    const seed = hash(k * 3.1, side + 9)
    // The street is laid out again after 5.4 m at the latest, so the change has to be prepared a little earlier.
    const away = at - this.course.z
    const far = away > this.near
    const wall = colours[set][Math.floor(hash(k * 0.73, side + 2) * colours[set].length)]
    const accent = colours.accents[Math.floor(hash(k * 1.31, side + 6) * accents.length)]
    const mix = this.soft && away > this.near - MELT && away < this.near + SLOT ? '_mix' : ''
    for (const kind of mix ? ['', '_fern'] : [far ? '_fern' : '']) this.put(name + kind + mix + (side < 0 ? '<' : '>'), x, at, -Math.PI / 2, size, 0, wall, accent, seed, tall)
    this.shadow(name + '_shade' + (side < 0 ? '<' : '>'), side * x, at, size, tall)
    const top = chimneys[name]
    if (!far && top) this.chimneys.push([side * (x + top[2] * size), top[1] * size * tall, -at + top[0] * size])
    if (name === 'muehle') this.wheels.push({ side: side < 0 ? '<' : '>', x: x + 0.2 * size, y: 1.75 * size, z: -at + 3.05 * size, size })
  }
  place(k, at, side, stage, r, q, over, stop) {
    if (!this.fresh) {
      this.fresh = true
      this.glow.begin()
      this.wheels.length = this.chimneys.length = 0
    }
    if (over) return
    const x = (d) => side * d
    // The lantern light in run-look.js (uLamps) expects one lantern every 16.2 m.
    const lamp = (d) => {
      if (k % 3) return
      this.put('laterne', x(d), at + 2.7, side < 0 ? 0 : Math.PI)
      this.glow.add(HALO, x(d - 0.55), 3.42, -at - 2.7, 1.5, 1, 0.6, 0.24, 0.85)
      this.glow.add(POOL, x(d - 0.75), 0.16, -at - 2.7, 1.9, 1, 0.52, 0.2, 0.16)
    }
    const accent = colours.accents[Math.floor(hash(k * 1.9, 2) * accents.length)]
    if (stage === 0) {
      if ((((k * 2 + side) % 5) + 5) % 5 === 1) {
        const mill = (((Math.floor((k * 2 + side) / 5) % 4) + 4) % 4) === 1
        this.house(mill ? 'muehle' : 'schwarzwaldhaus', side, mill ? 10.2 : 11.2, at, k, { size: mill ? 1.12 : 1 })
      }
      // Lanterns stand here too, but by day they do not burn.
      if (k % 3 === 0) this.put('laterne', x(4.55), at + 2.7, side < 0 ? 0 : Math.PI)
      if (side > 0 && k % 6 === 1) this.put('lichterkette', 0, at, 0, 1, 0, white, accent, r)
    } else if (stage === 1) {
      if (r <= 0.9) this.house(['altbau2', 'altbau1', 'altbau3'][(((k + side) % 3) + 3) % 3], side, 9.1, at, k, { size: 1.06, set: 'stuttgart', tall: 0.94 + q * 0.12 })
      lamp(4.55)
    } else if (stop.name === 'Karlsruhe') {
      this.house(['altbau1', 'altbau3', 'altbau2'][(k + side) % 3], side, 10.1, at, k, { set: 'karlsruhe', size: 1.06, tall: 0.82 + q * 0.07 })
      lamp(4.55)
    } else if (stop.name === 'Heidelberg') {
      if (side < 0 && r < 0.55) this.house(['haus2', 'altbau1', 'haus1', 'haus3'][k % 4], side, 9.4, at, k, { set: 'heidelberg', size: 1.06 })
      lamp(side < 0 ? 4.55 : 5.6)
    } else if (stage === 2) {
      const n = this.homes.length
      this.house(this.homes[(((k + Math.floor(k / 4) + side + 1) % n) + n) % n], side, 9.1, at, k, { size: 1.08, tall: 0.95 + q * 0.1 })
      lamp(4.55)
      if (side > 0 && k % 3 === 1) this.put('lichterkette', 0, at, 0, 1, 0, white, accent, r)
    } else {
      if (side < 0 && r < 0.55) this.house(q * 1.25 > 1 ? this.homes[this.homes.length - 1] : ['haus1', 'altbau2', 'haus3', 'haus2'][Math.floor(q * 5)], side, 9.4, at, k, { size: 1.06 })
      if (side > 0 && r > 0.45) {
        const far = x(15 + q * 46)
        const size = 1.2 + r * 0.8
        this.put('segelboot', far, at, q * 6, size, -0.7, white, accent, r, 1, 1)
        this.glow.add(HALO + NIGHT, far, 5.05 * size - 0.7, -at, 1.1, 1, 0.66, 0.3, 0.8)
      }
      lamp(side < 0 ? 4.55 : 5.6)
      if (k % 3 === 0) this.put('lichterkette2', x(side < 0 ? 4.55 : 5.6), at + 10.8, 0, 1, 0, white, white, r)
    }
  }
  extra(z) {
    this.glow.end()
    const { starts } = this.course
    const landmark = (name, stage, x, off, turn = 0, size = 1, y = 0) => {
      const from = starts[stage]
      if (from !== undefined && from + off > z - 30 && from + off < z + AHEAD + 40) this.put(name, x, from + off, turn, size, y)
    }
    landmark('fernsehturm', index.Stuttgart, -22, 190, 0, 1.25)
    landmark('brueckentor', index.Heidelberg, 0, 14)
    landmark('heidelbergerSchloss', index.Heidelberg, 25.5, 150, -0.15)
    const river = starts[index.Heidelberg]
    if (river !== undefined && z + AHEAD + 40 > river) {
      const end = Math.min(this.course.passages[index.Heidelberg]?.from ?? Infinity, z + AHEAD + 40)
      for (let at = river + 24; at < end; at += 48) {
        if (at >= z - 40) this.put('neckarufer', Math.abs(at - river - 150) < 48 ? 41 : 32, at, -Math.PI / 2)
      }
    }
    landmark('pyramide', index.Karlsruhe, -11.2, 67, 0.25)
    landmark('karlsruherSchloss', index.Karlsruhe, 30, 138, -0.48)
    landmark('muenster', index.Ulm, 21.5, 165, -0.3, 1.05)
    landmark('leuchtturm', index.Bodensee, 19, 120, -0.5, 1.15, -0.3)
    landmark('loewe', index.Bodensee, 17, 88, -0.5, 1, -0.3)
    landmark('leuchtturm', index.Bodensee, 30, 420, -0.5, 1.2, -0.3)
    landmark('loewe', index.Bodensee, 24, 380, -0.5, 1.1, -0.3)
  }
  // Two light beams turn over the harbour.
  shine(clock) {
    const { beam } = this
    const from = this.course.starts[index.Bodensee]
    beam.begin()
    if (from !== undefined)
      for (const [x, off, size] of [[19, 120, 1.15], [30, 420, 1.2]]) {
        const z = from + off
        if (z < this.course.z - 20 || z > this.course.z + AHEAD) continue
        const y = 13.9 * size - 0.3
        const turn = clock * (this.ctx.calm ? 0.05 : 0.55)
        for (const s of [1, -1]) beam.add(BEAM + NIGHT, x, y, -z, 5, 1, 0.86, 0.6, 0.5, s * Math.cos(turn) * 60, 3, s * Math.sin(turn) * 60)
        beam.add(HALO + NIGHT, x, y, -z, 4.5, 1, 0.8, 0.5, 1)
      }
    beam.end()
  }
  // Sends new colours of the copies
  dress() {
    for (const mesh of Object.values(this.props)) {
      if (!mesh.dressed) continue
      mesh.dressed = false
      for (const key of ['_wall', '_accent', '_seed']) {
        const attr = mesh.geometry.attributes[key]
        attr.clearUpdateRanges()
        attr.addUpdateRange(0, mesh.count * attr.itemSize)
        attr.needsUpdate = true
      }
    }
  }
  frame(dt, clock, menu) {
    this.fresh = false
    melt(this.swap, this.near, this.course.z, dt)
    super.frame()
    this.dress()
    this.turning['>'].count = this.turning['<'].count = 0
    this.wheels.forEach(({ side, x, y, z, size }) => {
      const mesh = this.turning[side]
      if (mesh.count >= mesh.instanceMatrix.count) return
      wheel.position.set(x, y, z)
      wheel.rotation.set(clock * (this.ctx.calm ? 0.2 : 0.8), -Math.PI / 2, 0)
      wheel.scale.setScalar(size)
      wheel.updateMatrix()
      mesh.setMatrixAt(mesh.count++, wheel.matrix)
      mesh.instanceMatrix.needsUpdate = true
    })
    this.shine(clock)
    // The airship crosses the sky during the last stage and the menu.
    const zep = this.zeppelin
    zep.position.set(-110 + ((clock * 4 + 70) % 220), 33, -this.course.z - 96)
    zep.rotation.y = Math.PI / 2
    zep.scale.setScalar(1.5)
    zep.count = menu || this.stageAt(this.course.z) === index.Bodensee ? 1 : 0
  }
  quality(level) {
    this.level = level
    this.near = NEAR[level]
    for (const m of [this.paint, ...this.melting]) m.detail(level)
    this.props.laterne.castShadow = level > 0
    this.slot = null
  }
}
