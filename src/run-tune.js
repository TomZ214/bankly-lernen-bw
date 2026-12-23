// Finds the best picture quality the device can draw smoothly: 0 economical, 1 nice, 2 high, 3 ultra.
let found = null

const chip = (gl) => {
  const info = gl.getExtension('WEBGL_debug_renderer_info')
  // Some browsers add the version of the driver, whose numbers look like those of a chip: "Adreno (TM) 650, OpenGL ES
  // 3.2 V@0502".
  return String(gl.getParameter(info ? info.UNMASKED_RENDERER_WEBGL : gl.RENDERER)).replace(/,? opengl es.*/i, '')
}
// Computers without a graphics chip draw with the processor.
export const painted = (gl) => /swiftshader|llvmpipe|software|basic render/i.test(chip(gl))

// Asks a canvas that nobody sees, because some settings of the real one can never be changed again.
export function ask() {
  if (found !== null) return found
  const gl = document.createElement('canvas').getContext('webgl2', { powerPreference: 'high-performance' })
  if (!gl) return 0
  const level = guess(gl)
  gl.getExtension('WEBGL_lose_context')?.loseContext()
  return level
}

// A first guess from the graphics chip. Measuring corrects it.
export function guess(gl) {
  if (found !== null) return found
  const name = chip(gl)
  const touch = matchMedia('(pointer: coarse)').matches
  if (painted(gl)) return 0
  if (/adreno.*?([3-5]\d\d|6(0\d|1[0-2]))|mali-(t|g[3-5]\d\b)|powervr(?!.*dxt)/i.test(name)) return 0
  if (/adreno.*?(6[0-4]\d|7([01]\d|20))|mali-g([35]10|(6\d|7[0-6])\b)|intel.*hd|geforce (mx|gt )/i.test(name)) return 1
  // The best level is work for chips that need a fan: from about GTX 1070, RX 5600 and M1 Pro on.
  if (!touch && /rtx|gtx (10[78]|16[6-9])\d|radeon (rx |pro w)(5[67]|[679]\d)\d\d|rx vega (56|64)|apple m(\d+ (pro|max|ultra)|[3-9]\b)/i.test(name)) return 3
  return navigator.deviceMemory < 4 ? 1 : 2
}

const SLOW = 21
// Below this rate fewer pixels are not enough to help, and if the best level is this slow, the next one will not be
// smooth either.
const CRAWL = 47
const COUNT = 50
// Share of the pixels that is drawn. The two good levels first get a little softer before anything disappears.
export const SHARP = [1, 0.8, 0.65]
// Milliseconds between two changes, and how long one waits for a calm moment at most
const PAUSE = 3000
const PATIENCE = 9000
// How soft each level had to become on this device
const kept = [0, 0, 0, 0]

export class Tuner {
  // set(level, rough, soft) changes the picture. "fixed": the player chose the level, then only its sharpness may change.
  constructor(set, level, fixed = false) {
    this.set = set
    this.level = level
    this.fixed = fixed
    this.soft = kept[level]
    this.settled = fixed && level < 2
    this.first = null
    this.next = null
    this.rest = PAUSE
    this.reset(40)
  }
  reset(skip) {
    this.skip = skip
    this.sum = 0
    this.n = 0
  }
  // calm: nobody has to read a sign or to decide right now. New sizes and shaders take longer than one picture.
  frame(ms, calm = true) {
    if (this.settled) return
    this.rest += ms
    if (this.next) {
      this.late += ms
      if ((this.rest > PAUSE || this.next.now) && (calm || this.late > PATIENCE)) this.change()
      return
    }
    // The first pictures after a change contain the work of building it.
    if (this.skip > 0) {
      this.skip -= Math.max(1, ms / 25)
      return
    }
    // A single long picture says nothing about the level. Very slow devices do not have to wait for all pictures.
    this.sum += Math.min(ms, 50)
    if (++this.n < COUNT && this.sum < COUNT * 16) return
    const avg = this.sum / this.n
    this.reset(24)
    const { level, soft, fixed } = this
    if (avg <= SLOW) {
      if (!fixed) found = level
      kept[level] = soft
      return
    }
    this.first ??= { level, soft, avg }
    // As slow as at the beginning although there is much less to do: the browser limits the frame rate, for example to
    // save power.
    const { first } = this
    const limited = avg > 28 && avg < 40 && avg > first.avg * 0.9 && (first.level > level || first.soft < soft)
    const plan = (level, soft = 0, more) => (this.next = { level, soft, rough: false, now: avg > CRAWL, ...more })
    this.late = 0
    if (level > 1 && soft < 2 && (avg <= CRAWL || fixed)) plan(level, avg > 26 ? 2 : soft + 1)
    else if (fixed) limited ? plan(level, 0, { last: true }) : this.end()
    else if (level > 0) plan(level - (level > 2 && avg > CRAWL ? 2 : 1))
    else if (limited) plan(first.level, 0, { last: true })
    else plan(0, 0, { rough: true, last: true })
  }
  change() {
    const { level, soft, rough, last } = this.next
    this.next = null
    this.rest = 0
    this.reset(24)
    this.level = level
    this.soft = soft
    this.set(level, rough, soft)
    if (last) this.end()
  }
  end() {
    if (!this.fixed) found = this.level
    kept[this.level] = this.soft
    this.settled = true
  }
}
