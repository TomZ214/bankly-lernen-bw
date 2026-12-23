// Short synthetic sounds, so the game needs no audio files.
let context = null
// In a tunnel everything comes back from the walls.
let echo = null
let hall = 0
function out(node) {
  node.connect(context.destination)
  if (!hall) return
  if (!echo) {
    echo = context.createDelay(0.5)
    const back = context.createGain()
    const soft = context.createBiquadFilter()
    echo.delayTime.value = 0.17
    back.gain.value = 0.42
    soft.frequency.value = 1500
    echo.connect(soft).connect(back)
    back.connect(echo)
    back.connect(context.destination)
  }
  node.connect(echo)
}
export const inside = (on) => (hall = on)
// Wood, dust and splinters: noise that dies away. low and high: which part of it is left at the beginning and at the end
let hiss = null
function noise(start, length, high, low, gain) {
  if (!hiss) {
    hiss = context.createBuffer(1, context.sampleRate / 2, context.sampleRate)
    const data = hiss.getChannelData(0)
    for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1
  }
  const at = context.currentTime + start
  const from = context.createBufferSource()
  const part = context.createBiquadFilter()
  const vol = context.createGain()
  from.buffer = hiss
  part.type = 'bandpass'
  part.frequency.setValueAtTime(high, at)
  part.frequency.exponentialRampToValueAtTime(low, at + length)
  vol.gain.setValueAtTime(gain, at)
  vol.gain.exponentialRampToValueAtTime(0.0001, at + length)
  out(from.connect(part).connect(vol))
  from.start(at, Math.random() * 0.1, length)
}
function tone(freq, start, length, { type = 'triangle', to, gain = 0.16 } = {}) {
  const at = context.currentTime + start
  const osc = context.createOscillator()
  const vol = context.createGain()
  osc.type = type
  osc.frequency.setValueAtTime(freq, at)
  if (to) osc.frequency.exponentialRampToValueAtTime(to, at + length)
  vol.gain.setValueAtTime(0.0001, at)
  vol.gain.exponentialRampToValueAtTime(gain, at + 0.012)
  vol.gain.exponentialRampToValueAtTime(0.0001, at + length)
  out(osc.connect(vol))
  osc.start(at)
  osc.stop(at + length + 0.03)
}
let run = 0
let last = 0
const sounds = {
  coin() {
    // Coins in a row climb the scale.
    const now = context.currentTime
    run = now - last < 0.45 ? Math.min(run + 1, 9) : 0
    last = now
    const note = 880 * 2 ** ([0, 2, 4, 7, 9, 12, 14, 16, 19, 21][run] / 12)
    tone(note, 0, 0.09, { type: 'square', gain: 0.035 })
    tone(note * 1.5, 0.05, 0.13, { type: 'square', gain: 0.03 })
  },
  jump: () => tone(280, 0, 0.18, { to: 620, gain: 0.1 }),
  slide: () => tone(420, 0, 0.2, { to: 170, gain: 0.09 }),
  sprint: () => tone(240, 0, 0.42, { type: 'sine', to: 980, gain: 0.13 }),
  steer: () => tone(520, 0, 0.06, { to: 640, type: 'sine', gain: 0.05 }),
  ask: () => [659, 880].forEach((f, i) => tone(f, i * 0.09, 0.16, { type: 'sine', gain: 0.12 })),
  right: () => [523, 659, 784, 1047].forEach((f, i) => tone(f, i * 0.075, 0.22, { gain: 0.14 })),
  wrong: () => [330, 247].forEach((f, i) => tone(f, i * 0.16, 0.28, { gain: 0.13 })),
  hurt: () => tone(190, 0, 0.26, { type: 'sawtooth', to: 70, gain: 0.1 }),
  block: () => tone(700, 0, 0.25, { type: 'sine', to: 1200, gain: 0.12 }),
  // What Fino ran into
  horn: () => [0, 0.2].forEach((t, i) => [392, 494].forEach((f) => tone(f, 0.08 + t, i ? 0.34 : 0.13, { type: 'sawtooth', gain: 0.045 }))),
  bell: () => [0, 0.19, 0.38].forEach((t) => [1568, 2350].forEach((f) => tone(f, 0.06 + t, 0.3, { type: 'sine', gain: 0.06 }))),
  crash: () => [0, 0.05, 0.11, 0.2].forEach((t, i) => noise(t, 0.1 + i * 0.04, 1500 - i * 260, 260, 0.34 - i * 0.06)),
  power: () => [587, 740, 880, 1175].forEach((f, i) => tone(f, i * 0.055, 0.18, { type: 'sine', gain: 0.13 })),
  revive: () => [440, 554, 659, 880].forEach((f, i) => tone(f, i * 0.09, 0.25, { gain: 0.13 })),
  count: () => tone(440, 0, 0.14, { type: 'sine', gain: 0.15 }),
  go: () => tone(880, 0, 0.32, { type: 'sine', gain: 0.17 }),
  done: () => [523, 659, 784, 1047, 784, 1047, 1319].forEach((f, i) => tone(f, i * 0.12, 0.3, { gain: 0.15 })),
  over: () => [392, 330, 262].forEach((f, i) => tone(f, i * 0.17, 0.32, { gain: 0.12 })),
}
export function play(name, on) {
  if (!on || !sounds[name]) return
  try {
    context ??= new AudioContext()
    // iOS also knows "interrupted", for example after a call.
    if (context.state !== 'running') context.resume()?.catch(() => {})
    sounds[name]()
  } catch {
    // Without audio the game simply stays silent.
  }
}
export function quiet() {
  hall = 0
  if (context?.state === 'running') context.suspend()
}
