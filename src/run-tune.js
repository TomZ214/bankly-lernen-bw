// Finds the best picture quality the device can draw smoothly: 0 economical, 1 nice, 2 high, 3 ultra.
let found = null
// What was measured last time on this device, for one week: after that the battery or the browser may be better again.
const KEY = 'bankly.fino'
try {
  const old = JSON.parse(localStorage.getItem(KEY))
  if (old && Date.now() - old.at < 6048e5 && [0, 1, 2, 3].includes(old.level)) found = old.level
} catch {
  // Without storage every visit measures anew.
}
// The level that was right for this device last time, or null
export const measured = () => found
const keep = (level) => {
  if (found === level) return
  found = level
  try {
    localStorage.setItem(KEY, JSON.stringify({ level, at: Date.now() }))
  } catch {
    // See above
  }
}

const chip = (gl) => {
  const info = gl.getExtension('WEBGL_debug_renderer_info')
  // Some browsers add the version of the driver, whose numbers look like those of a chip: "Adreno (TM) 650, OpenGL ES
  // 3.2 V@0502".
  return String(gl.getParameter(info ? info.UNMASKED_RENDERER_WEBGL : gl.RENDERER)).replace(/,? opengl es.*/i, '')
}
// The name of the chip for people
export const called = (gl) => chip(gl).replace(/^ANGLE \([^,]*, */, '').replace(/^ANGLE Metal Renderer: /, '').replace(/ (Direct3D|\(0x).*|,.*|\)+$/g, '')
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
// Below this rate the next level will not be smooth either.
const CRAWL = 47
const COUNT = 50
// Share of the pixels that is drawn. Sharpness is given up last and only on the economical level: a simple picture that is
// sharp looks better than a rich one that is blurred.
export const SHARP = [1, 0.8, 0.6]
// Milliseconds between two changes, and how long one waits for a calm moment at most
const PAUSE = 3000
const PATIENCE = 9000
let kept = 0

export class Tuner {
  // set(level, soft) changes the picture. "fixed": the player chose the level, then nothing changes.
  constructor(set, level, fixed = false) {
    this.set = set
    this.level = level
    this.soft = level || fixed ? 0 : kept
    this.settled = fixed
    this.first = null
    this.next = null
    this.rest = PAUSE
    this.rate = 0
    this.reset(40)
  }
  reset(skip) {
    this.skip = skip
    this.sum = 0
    this.times = []
  }
  // calm: nobody has to read a sign or to decide right now. busy: the game still prepares shaders or pictures. That takes
  // time once and says nothing about how fast the device draws.
  frame(ms, calm = true, busy = false) {
    this.rate += (Math.min(ms, 200) - this.rate) * (this.rate ? 0.04 : 1)
    if (this.settled) return
    this.rest += ms
    if (this.next) {
      this.late += ms
      if (this.rest > PAUSE && (calm || this.late > PATIENCE)) this.change()
      return
    }
    if (busy) return this.reset(Math.max(this.skip, 12))
    // The first pictures after a change contain the work of building it.
    if (this.skip > 0) {
      this.skip -= Math.max(1, ms / 25)
      return
    }
    this.sum += ms
    this.times.push(ms)
    const { times } = this
    // Very slow devices do not have to wait for all pictures.
    if (times.length < COUNT && (this.sum < 1500 || times.length < 12)) return
    // Single long pictures say nothing about the level.
    const usual = times.sort((a, b) => a - b).slice(0, Math.ceil(times.length * 0.85))
    const avg = usual.reduce((a, b) => a + b) / usual.length
    this.reset(24)
    const { level, soft } = this
    if (avg <= SLOW) {
      keep(level)
      kept = soft
      return
    }
    this.first ??= { level, soft, avg }
    // As slow as at the beginning although there is much less to do: the browser limits the frame rate, for example to
    // save power.
    const { first } = this
    const limited = avg > 28 && avg < 40 && avg > first.avg * 0.9 && (first.level > level || first.soft < soft)
    const plan = (level, soft = 0, last = false) => (this.next = { level, soft, last })
    this.late = 0
    if (limited) plan(first.level, 0, true)
    else if (level > 0) plan(level - (level > 2 && avg > CRAWL ? 2 : 1))
    else if (soft < 2) plan(0, avg > CRAWL ? 2 : soft + 1)
    else this.end()
  }
  change() {
    const { level, soft, last } = this.next
    this.next = null
    this.rest = 0
    this.reset(24)
    this.level = level
    this.soft = soft
    this.set(level, soft)
    if (last) this.end()
  }
  end() {
    keep(this.level)
    kept = this.level ? 0 : this.soft
    this.settled = true
  }
}
