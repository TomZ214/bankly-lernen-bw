import { Color, DataTexture, RGBAFormat, Vector2, Vector3, Vector4 } from 'three'
import { route } from './run-route'

// One look per stage: the run is a journey through a day. "deep" and "lofty" tint shadows and lights like a film. "az" and "el" give the sun in degrees, 0 is straight ahead.
// "cool" is the light from behind the camera: the shadows have to be colder than the sun, otherwise everything drowns in one tone.
// For run-mirror.js: colours of the fronts and roofs, "place" = houses on the left and on the right, trees, water on the right
const looks = [
  {
    // Schwarzwald: misty golden morning
    az: -15.5, el: 24, sun: '#ffdcb0', power: 6.6, fill: 1.35,
    top: '#1565e0', mid: '#62b8ff', low: '#ffe2d4', glow: '#a8693c',
    haze: 0.0022, mist: 0.16, cover: 0.46, dark: 0.1,
    night: 0, wet: 0.03, stars: 0, exposure: 1.08, tint: '#fffaf4', contrast: 1.04, colour: 1.17,
    ground: '#62bf4e', road: '#9b929a', walk: '#d6cfbf', hill: '#3f8f74', lamps: 0,
    deep: '#dfeeff', lofty: '#fff8e4',
    cool: '#e6e2f2', lift: 0.42, front: '#8a5f42', front2: '#6e4a34', roof: '#54392e', place: [0.15, 0.15, 1, 0],
  },
  {
    // Stuttgart: sun breaks through after the rain
    az: 24, el: 35, sun: '#ffe6bd', power: 6.2, fill: 1.35,
    top: '#0d50bd', mid: '#4b9ae6', low: '#c4e2fb', glow: '#8f8470',
    haze: 0.0052, mist: 0.15, cover: 0.62, dark: 0.3,
    night: 0, wet: 0.72, stars: 0, exposure: 1.16, tint: '#fffcf6', contrast: 1.08, colour: 1.2,
    ground: '#7fb765', road: '#77838f', walk: '#c3cacf', hill: '#5f9a6a', lamps: 0,
    deep: '#e2f0ff', lofty: '#fffaf0',
    cool: '#eceaf2', lift: 0.6, front: '#d9cbb8', front2: '#a88fb0', roof: '#33507c', place: [1, 1, 0, 0],
  },
  {
    // Heidelberg: clear light on the sandstone above the Neckar
    az: 16, el: 39, sun: '#fff1cf', power: 5.9, fill: 1.45,
    top: '#1e70cc', mid: '#65c9f8', low: '#fff3d4', glow: '#e9b282',
    haze: 0.0026, mist: 0.08, cover: 0.32, dark: 0.11,
    night: 0, wet: 0.08, stars: 0, exposure: 1.07, tint: '#fffdf8', contrast: 1.04, colour: 1.15,
    ground: '#77b55d', road: '#b7a89d', walk: '#cda78e', hill: '#498668', lamps: 0,
    deep: '#dfedff', lofty: '#fff7ea',
    cool: '#cce4ff', lift: 0.52, front: '#dda888', front2: '#ffe9ca', roof: '#9e533d', place: [0.85, 0, 0.28, 1],
  },
  {
    // Karlsruhe: warm afternoon in the palace gardens
    az: -28, el: 26, sun: '#ffce8b', power: 5.7, fill: 1.4,
    top: '#2667c2', mid: '#8ec3ed', low: '#fff1cd', glow: '#eaa66f',
    haze: 0.0032, mist: 0.13, cover: 0.38, dark: 0.12,
    night: 0, wet: 0.04, stars: 0, exposure: 1.08, tint: '#fff9f3', contrast: 1.06, colour: 1.14,
    ground: '#89b24c', road: '#c3a380', walk: '#ebcfa7', hill: '#89a579', lamps: 0.1,
    deep: '#e0edff', lofty: '#fff5e0',
    cool: '#d3ddff', lift: 0.52, front: '#eac887', front2: '#f6e2b9', roof: '#505871', place: [0.7, 0.7, 0.55, 0],
  },
  {
    // Ulm: sunset
    az: -6.5, el: 11, sun: '#ffb55e', power: 6.4, fill: 1.25,
    top: '#22409e', mid: '#7f86cf', low: '#ffc592', glow: '#d9762a',
    haze: 0.0036, mist: 0.24, cover: 0.42, dark: 0.35,
    night: 0.35, wet: 0.1, stars: 0.05, exposure: 1.0, tint: '#ffffff', contrast: 1.08, colour: 1.16,
    ground: '#8fa653', road: '#918ea2', walk: '#d3c9cb', hill: '#74709c', lamps: 0.7,
    deep: '#dfe4ff', lofty: '#fff6e0',
    cool: '#a7acf5', lift: 0.5, front: '#dccbb4', front2: '#c39a78', roof: '#9a4a38', place: [1, 1, 0, 0],
  },
  {
    // Bodensee: blue hour with moon and lanterns
    az: 11, el: 19.5, sun: '#a9c4ff', power: 2.4, fill: 1.1,
    top: '#030a34', mid: '#14246f', low: '#40479a', glow: '#3757a6',
    haze: 0.0056, mist: 0.32, cover: 0.34, dark: 0.55,
    night: 1, wet: 0.45, stars: 1, exposure: 1.14, tint: '#fafaff', contrast: 1.06, colour: 1.16,
    ground: '#4f7a68', road: '#8f8ba6', walk: '#b8b2c8', hill: '#3a3f86', lamps: 1,
    deep: '#e4ebff', lofty: '#fff7e8',
    cool: '#98a2ee', lift: 0.15, front: '#b9b0b8', front2: '#8f86a8', roof: '#6a3a48', place: [0.6, 0, 0, 1],
  },
]
const way = new Vector3()
const spot = new Vector4()
const shade = new Color()
const colours = ['deep', 'lofty', 'sun', 'top', 'mid', 'low', 'glow', 'tint', 'ground', 'road', 'walk', 'hill', 'cool', 'front', 'front2', 'roof']
const parsed = looks.map((l) => {
  const p = { ...l }
  for (const k of colours) p[k] = new Color(l[k])
  p.place = new Vector4(...l.place)
  const a = (l.az * Math.PI) / 180
  const e = (l.el * Math.PI) / 180
  p.dir = new Vector3(Math.sin(a) * Math.cos(e), Math.sin(e), -Math.cos(a) * Math.cos(e))
  return p
})
export const lookAt = (stage) => parsed[Math.min(stage, parsed.length - 1)]

// Parts of the shared shader code that depend on the level
const all = ['LEAN', 'DRIFT', 'RICH', 'FINE']

// Blends between the stages and holds the values that every shader reads.
export class Look {
  constructor() {
    const first = parsed[0]
    this.now = { ...first, dir: first.dir.clone(), place: first.place.clone() }
    for (const k of colours) this.now[k] = first[k].clone()
    this.clear = new DataTexture(new Uint8Array(4), 1, 1, RGBAFormat)
    this.clear.needsUpdate = true
    this.u = {
      uTime: { value: 0 },
      uBend: { value: new Vector2(0, -0.0009) },
      uEye: { value: new Vector3() },
      uSunDir: { value: this.now.dir },
      uSunColor: { value: new Color() },
      uSkyTop: { value: this.now.top },
      uSkyMid: { value: this.now.mid },
      uSkyLow: { value: this.now.low },
      uGlow: { value: this.now.glow },
      // haze density, mist near the ground, night, wetness
      uAir: { value: new Vector4() },
      // Lanterns repeat along the street: distance, offset, x position, brightness
      // How much of the haze reaches a material: less for things Fino has to see in time
      uHazy: { value: 1 },
      uLamps: { value: new Vector4(16.2, 2.7, 4.55, 0) },
      // How much the clouds cover the sky, how dark their base is, stars, fill light
      uSky: { value: new Vector4() },
      // Written by run-sky.js: rgb = light of the clouds, a = coverage. See skyUv() in run-surface.js.
      uClouds: { value: this.clear },
      // Written by run-mirror.js: light from all around, see gleam() in run-surface.js
      uAround: { value: this.clear },
      uCool: { value: new Color() },
      // Written by run-stuff.js: pictures of materials in layers
      uStuff: { value: null },
      // Tunnel or covered bridge, see roofAt() in run-surface.js. Far away while there is none.
      uRoof: { value: new Vector4(1e6, 1e6, 10, 0) },
      uRoofLamp: { value: new Vector4(5, 4, 0, 0) },
      uRoofTint: { value: new Vector4(0, 0, 0, 1) },
    }
    // How much of a roof is over the camera right now: 0 = open sky, 1 = deep inside. Written by run-passage.js.
    this.inside = 0
    this.materials = new Set()
    this.fresh = true
    this.stage = 0
    this.goal = first
    this.write()
  }
  // Every material that uses the shared shader code. On the economical level it gets by with less of it, the good levels
  // add shadows of the clouds and light from all around, and the best one its own soft shadows.
  know(material) {
    this.materials.add(material)
    this.dress(material)
    material.addEventListener('dispose', () => this.materials.delete(material))
    return material
  }
  dress(material) {
    const { words = {} } = this
    const now = material.defines || {}
    if (all.every((w) => now[w] === words[w])) return
    material.defines = { ...now }
    for (const w of all) {
      if (words[w]) material.defines[w] = 1
      else delete material.defines[w]
    }
    material.needsUpdate = true
  }
  fit(level) {
    this.words = [{ LEAN: 1 }, {}, { DRIFT: 1, RICH: 1 }, { DRIFT: 1, RICH: 1, FINE: 1 }][level]
    for (const m of this.materials) this.dress(m)
  }
  snap() {
    this.fresh = true
  }
  // On the way from one stage to the next "part" says how far the light has changed already.
  step(stage, dt, next = stage, part = 0) {
    const from = lookAt(stage)
    const to = lookAt(next)
    // The clouds need to know where the journey goes and whether it jumped there.
    this.stage = route[part > 0.08 ? next : stage].sky
    this.goal = part > 0.08 ? to : from
    if (this.fresh) this.jumped = true
    const k = this.fresh ? 1 : 1 - Math.exp(-(next === stage ? 0.75 : 4) * dt)
    this.fresh = false
    const { now } = this
    for (const key in from) {
      if (key === 'dir') now.dir.lerp(way.copy(from.dir).lerp(to.dir, part).normalize(), k).normalize()
      else if (key === 'place') now.place.lerp(spot.copy(from.place).lerp(to.place, part), k)
      else if (from[key].isColor) now[key].lerp(shade.copy(from[key]).lerp(to[key], part), k)
      else now[key] += (from[key] + (to[key] - from[key]) * part - now[key]) * k
    }
    this.write()
  }
  write() {
    const { u, now } = this
    u.uSunColor.value.copy(now.sun).multiplyScalar(now.power)
    u.uAir.value.set(now.haze, now.mist, now.night, now.wet)
    u.uLamps.value.w = now.lamps
    u.uCool.value.copy(now.cool).multiplyScalar(now.lift)
    u.uSky.value.set(now.cover, now.dark, now.stars, now.fill)
  }
  dispose() {
    this.clear.dispose()
  }
}
