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
  // On phones start without reflections and volumetric light unless the GPU
  // identifies itself as a fast model. The player can still choose any level.
  if (touch && !/adreno.*?(7[4-9]\d|8\d\d)|apple (a1[7-9]|m[1-9])\b|immortalis/i.test(name)) return 1
  return navigator.deviceMemory < 4 ? 1 : 2
}

const SLOW = 21
// Below this rate the next level will not be smooth either.
const CRAWL = 47
const COUNT = 50
// In Auto give up sharpness last, on the economical level.
export const SHARP = [1, 0.8, 0.6, 0.4]
// HUD and questions always use the device's own resolution. The 3D scene gets
// more pixels on dense phones without allocating a 4K framebuffer on a laptop.
const ratios = [2, 2.25, 2.25, 3]
const pixels = [1400000, 1900000, 4200000, 6000000]
const balanced = [1.6, 1.875]
const original = [950000, 1550000]
const economical = [1.25, 1.5]
export function renderRatio(level, soft, dpr, area, auto = true) {
  const full = Math.min(dpr, ratios[level], Math.sqrt(pixels[level] / area))
  if (!soft) return full
  if (level > 1) return full * Math.sqrt(SHARP[soft])
  // Reuse the old budgets when necessary, including on larger screens.
  // Reserve the emergency step for very slow devices in Auto.
  const base = Math.min(dpr, Math.sqrt(original[level] / area))
  const limit = soft === 1 ? balanced[level] : economical[level]
  if (!auto) return Math.min(base, limit)
  if (soft === 3) return Math.min(base, limit) * Math.sqrt(0.6)
  return Math.min(full * Math.sqrt(SHARP[soft]), limit, base)
}
// Milliseconds between two changes, and how long one waits for a calm moment at most
const PAUSE = 3000
const PATIENCE = 9000
let kept = 0

export class Tuner {
  // A fixed preset always keeps the level and all its effects.
  constructor(set, level, fixed = false) {
    this.set = set
    this.level = level
    // A previous thermal or battery slowdown must not lock the next run to its lowest resolution.
    this.soft = level || fixed ? 0 : Math.min(1, kept)
    this.fast = 0
    this.recoverAt = 0
    this.fixed = fixed
    this.settled = fixed && level >= balanced.length
    this.capped = false
    this.probe = null
    this.retried = false
    this.next = null
    this.rest = PAUSE
    this.rate = 0
    this.reset(24)
  }
  reset(skip) {
    this.skip = skip
    this.sum = 0
    this.times = []
  }
  // calm: nobody has to read a sign or to decide right now. busy: the game still prepares shaders or pictures. That takes
  // time once and says nothing about how fast the device draws.
  frame(ms, calm = true, busy = false) {
    if (ms <= 0) return
    this.rate += (ms - this.rate) * (this.rate ? 0.04 : 1)
    if (this.settled) return
    this.rest += ms
    this.recoverAt = Math.max(0, this.recoverAt - ms)
    if (this.next) {
      this.late += ms
      if (this.next.recover && (busy || ms > 40)) this.next = null
      else if (this.rest > PAUSE && (calm || (!this.fixed && !this.next.recover && this.late > PATIENCE))) this.change()
      return
    }
    if (busy) return
    // The first pictures after a change contain the work of building it.
    if (this.skip > 0) {
      this.skip -= Math.max(1, ms / 25)
      return
    }
    this.sum += ms
    this.times.push(ms)
    const { times } = this
    // Very slow devices do not have to wait for all pictures.
    if (times.length < COUNT && (this.sum < 1150 || times.length < 8)) return
    // Single long pictures say nothing about the level.
    const usual = times.sort((a, b) => a - b).slice(0, Math.ceil(times.length * 0.85))
    const avg = usual.reduce((a, b) => a + b) / usual.length
    this.reset(24)
    const { level, soft } = this
    const plan = (level, soft = 0) => (this.next = { level, soft })
    this.late = 0
    // A brief 30 fps cap can end during a comparison. Only retry a higher
    // level that held 60 fps for three windows before that drop.
    const previous = this.probe
    const retry = previous?.retry && previous.level > level
    const wasFast = this.fast >= 3
    this.fast = avg <= 18 && !this.recoverAt ? this.fast + 1 : 0
    if (this.fast >= 3 && (soft || retry)) {
      this.fast = 0
      this.next = retry ? { level: previous.level, soft: 0, recover: true } : { level, soft: soft - 1, recover: true }
      return
    }
    if (this.fixed) {
      // A stable 30 fps cap is no reason to reduce sharpness.
      if (avg > 40 && soft < 2) plan(level, avg > 60 ? 2 : soft + 1)
      return
    }
    // A browser cap can hide a later slowdown. Keep sampling, ignore the
    // stable 30 fps plateau and resume normal tuning once the cap lifts.
    const nearCap = avg > 28 && avg <= 40
    if (avg <= 28) this.capped = false
    if (avg <= SLOW || (this.capped && nearCap)) {
      // Do not remember a provisional downgrade as the next starting level.
      if (retry && this.fast) return
      this.probe = null
      keep(level)
      kept = soft
      return
    }
    // Compare adjacent settings. A phone may only reach its cap after the
    // first drop. Restore the sharpest setting that actually held that rate.
    if (nearCap && previous && avg > previous.avg * 0.9) {
      this.capped = true
      this.probe = null
      return plan(previous.level, previous.soft)
    }
    this.probe = nearCap ? { level, soft, avg, retry: wasFast && !this.retried } : null
    if (level > 0) {
      const skipLevel = (level > 2 && avg > CRAWL) || (level === 2 && avg > 80)
      plan(level - (skipLevel ? 2 : 1))
    } else if (soft < 2) plan(0, avg > CRAWL ? 2 : soft + 1)
    else if (soft === 2 && avg > 55) plan(0, 3)
    else {
      keep(level)
      kept = soft
    }
  }
  change() {
    const { level, soft, recover } = this.next
    if (recover && level > this.level) {
      this.retried = true
      this.probe = null
    }
    // Allow time for the new budget to settle. If the device still struggles,
    // wait before attempting another increase instead of oscillating.
    if (!recover && this.recoverAt > 0) this.recoverAt = 45000
    else if (recover) this.recoverAt = 6000
    this.fast = 0
    this.next = null
    this.rest = 0
    this.reset(24)
    this.level = level
    this.soft = soft
    this.set(level, soft)
    if (!this.fixed) kept = level ? 0 : soft
  }
}
