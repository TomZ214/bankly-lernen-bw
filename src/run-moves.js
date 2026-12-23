// Fino's repertoire: jump tricks, small antics while he runs, the roll after a hit, the dance at the finish.
// "g" holds the goals of a pose, see channels in run-fino.js.
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x))
const soft = (a, b, x) => {
  const t = clamp((x - a) / (b - a))
  return t * t * (3 - 2 * t)
}
const bump = (x) => Math.max(0, Math.cos(clamp(x, -1, 1) * Math.PI * 0.5)) ** 2
const TAU = Math.PI * 2
const both = (g, name, l, r = l) => {
  g[name + 'L'] = l
  g[name + 'R'] = r
}

// ---- Tricks: u runs from 0 (take-off) to 1 (landing). They return how far he has turned: pitch, yaw, roll. ----
const none = [0, 0, 0]
const turned = [0, 0, 0]
const spin = (x, y, z) => {
  turned[0] = x
  turned[1] = y
  turned[2] = z
  return turned
}
export const tricks = {
  // Hurdler: front knee high, back leg folded, arms open like wings
  hurdle(g, u, t) {
    const tuck = bump((u - 0.45) / 0.5)
    const down = soft(0.55, 1, u)
    g.thighL = -1.75 * tuck - 0.35 * down
    g.kneeL = 1.35 * tuck + 0.1
    g.footL = -0.35 * tuck + 0.3 * down
    g.thighR = 0.55 * tuck - 0.75 * down
    g.kneeR = 1.7 * tuck + 0.2
    g.footR = 0.65 * tuck
    both(g, 'splay', 0.16 * tuck)
    g.hipX = 0.1 + 0.18 * tuck
    g.hipY = -0.2 * tuck
    g.chestY = 0.3 * tuck
    g.chestX = 0.02
    g.headX = -0.22 + 0.34 * down
    both(g, 'swing', -0.55 + 0.5 * down, -0.8 + 0.6 * down)
    both(g, 'out', 1.75 + Math.sin(t * 22) * 0.1 * tuck, 2.05 - Math.sin(t * 22) * 0.1 * tuck)
    both(g, 'elbow', 0.35)
    both(g, 'way', 1)
    g.tailX = u < 0.5 ? -0.5 : 0.5
    g.curl = 0.1
    return none
  },
  // Somersault
  flip(g, u) {
    const ball = bump((u - 0.48) / 0.5)
    both(g, 'thigh', -0.5 - 1.75 * ball)
    both(g, 'knee', 0.5 + 1.75 * ball)
    g.hipX = 0.35 * ball
    g.chestX = 0.45 * ball
    g.headX = 0.45 * ball
    both(g, 'swing', -2.6 + 1.5 * ball)
    both(g, 'out', 0.5)
    both(g, 'elbow', 0.4 + 1.3 * ball)
    g.curl = 0.5 * ball
    g.tailX = -0.5
    return spin(soft(0.06, 0.9, u) * TAU, 0, 0)
  },
  // Star: everything stretched out, one turn about himself
  star(g, u, t) {
    const wide = bump((u - 0.5) / 0.5)
    both(g, 'thigh', -0.15 - 0.2 * (1 - wide))
    both(g, 'splay', 0.75 * wide)
    both(g, 'knee', 0.1 + 0.5 * (1 - wide))
    both(g, 'foot', 0.5 * wide)
    both(g, 'out', 0.6 + 1.5 * wide)
    both(g, 'elbow', 0.8 * (1 - wide))
    both(g, 'way', 1)
    g.headX = -0.25 * wide
    g.chestX = -0.15 * wide
    g.tailX = 0.3
    g.tailY = Math.sin(t * 9) * 0.3
    return spin(0, soft(0.05, 0.92, u) * TAU, 0)
  },
  // Cartwheel through the air
  wheel(g, u) {
    const wide = bump((u - 0.5) / 0.52)
    both(g, 'thigh', -0.25 * (1 - wide))
    both(g, 'splay', 0.6 * wide)
    both(g, 'knee', 0.6 * (1 - wide) + 0.08)
    both(g, 'foot', 0.55 * wide)
    both(g, 'out', 0.7 + 1.85 * wide)
    both(g, 'elbow', 0.5 * (1 - wide) + 0.06)
    both(g, 'way', 1)
    g.headX = -0.2 * wide
    g.tailX = 0.1
    return spin(0, 0, soft(0.04, 0.92, u) * TAU)
  },
  // Flying: stretched out flat, one fist ahead
  hero(g, u, t) {
    const flat = bump((u - 0.48) / 0.52)
    both(g, 'thigh', 0.35 * flat - 0.5 * (1 - flat), 0.5 * flat - 0.7 * (1 - flat))
    both(g, 'knee', 0.12 + 0.4 * (1 - flat), 0.5 * flat + 0.4)
    both(g, 'foot', 0.8 * flat)
    g.swingR = -0.45 * flat
    g.outR = 0.4 + 2.35 * flat
    g.elbowR = 0.08
    g.fistR = 1
    g.outL = 0.95
    g.wayL = -1
    g.elbowL = 1.75 * flat + 0.2
    g.fistL = 1
    g.headX = -0.75 * flat
    g.tailX = 0.55 + Math.sin(t * 20) * 0.08
    g.lift = 0.05 * flat
    return spin(flat * 0.8, 0, Math.sin(u * 7 - 1) * 0.22 * flat)
  },
  // Heels together at one side
  click(g, u) {
    const up = bump((u - 0.5) / 0.4)
    both(g, 'splay', 0.75 * up, -0.62 * up)
    both(g, 'thigh', -0.35 - 0.2 * up, -0.35 - 0.2 * up)
    both(g, 'knee', 0.45 + 0.75 * up)
    both(g, 'foot', 0.2)
    both(g, 'out', 1.2 + 0.9 * up, 1.2 + 0.9 * up)
    both(g, 'way', 1)
    both(g, 'elbow', 0.3 + 0.5 * up)
    g.hipZ = 0.25 * up
    g.chestZ = -0.3 * up
    g.headZ = -0.2 * up
    g.tailY = -0.8 * up
    g.tailX = 0.2
    return none
  },
}
const order = ['hurdle', 'star', 'hurdle', 'flip', 'click', 'hero', 'hurdle', 'wheel', 'flip', 'click', 'star', 'hero']
export const trick = (n, calm) => (calm ? 'hurdle' : order[n % order.length])

// ---- Antics while he runs and nothing dangerous is near: seconds they take, k = strength 0 to 1, s = seconds since ----
export const antics = {
  // A look back at the player, with a wink
  back: {
    long: 1.5,
    play(g, k, s, f) {
      const side = f.antic.side
      g.headY += side * 1.22 * k
      g.chestY += side * 0.6 * k
      g.hipY += side * 0.3 * k
      g.headX += 0.06 * k
      g.headZ += side * 0.1 * k
      g.smile = 1
      f.wink = s > 0.65 && s < 0.9 ? 1 : 0
      const out = 'out' + (side > 0 ? 'L' : 'R')
      g[out] += (1.5 + Math.sin(s * 16) * 0.25 - g[out]) * k * 0.85
    },
  },
  // Aeroplane
  wings: {
    long: 2,
    play(g, k, s) {
      const tilt = Math.sin(s * 4.4) * 0.3 * k
      for (const c of ['L', 'R']) {
        g['swing' + c] *= 1 - k
        g['out' + c] += (1.5 + (c === 'L' ? tilt : -tilt) - g['out' + c]) * k
        g['elbow' + c] += (0.05 - g['elbow' + c]) * k
        g['fist' + c] = 0
      }
      g.roll += tilt * 0.55
      g.headZ -= tilt * 0.4
    },
  },
  // Skipping: he stays up longer at every second step
  skip: {
    long: 2.1,
    play(g, k, s, f) {
      const hop = Math.max(0, Math.sin(f.pose.phase)) ** 1.4
      g.lift += hop * 0.2 * k
      g.outL += 0.3 * k
      g.outR += 0.3 * k
      g.headZ += Math.sin(f.pose.phase) * 0.14 * k
      g.tailX -= hop * 0.35 * k
    },
  },
  // High five with his own tail, after three right answers in a row: his arms are too short to meet above that head
  clap: {
    long: 1.7,
    play(g, k, s, f) {
      const { side } = f.antic
      const hit = Math.max(0, Math.sin(s * 11 - 1.2)) ** 0.6
      const c = side > 0 ? 'L' : 'R'
      g['swing' + c] += (0.85 - g['swing' + c]) * k
      g['out' + c] += (1.15 + (1 - hit) * 0.75 - g['out' + c]) * k
      g['elbow' + c] += (0.08 - g['elbow' + c]) * k
      g['fist' + c] = -0.1
      g.headY += side * 0.95 * k
      g.chestY += side * 0.4 * k
      g.tailX += (-0.35 - g.tailX) * k
      g.tailY += (side * (0.35 + 0.75 * hit) - g.tailY) * k
      g.curl *= 1 - k
      g.smile = 1
      if (hit > 0.85 && !f.met && k > 0.8) f.pose.slap++
      f.met = hit > 0.85
    },
  },
}

// ---- After a hit: a roll over the shoulder and back into the run. k = 0 to 1. Returns the turn. ----
export function tumble(g, k) {
  const ball = soft(0, 0.18, k) * (1 - soft(0.72, 1, k))
  const mix = (name, x) => (g[name] += (x - g[name]) * ball)
  for (const c of ['L', 'R']) {
    mix('thigh' + c, -1.95)
    mix('knee' + c, 2.05)
    mix('foot' + c, 0.2)
    mix('swing' + c, -1.25)
    mix('out' + c, 0.5)
    mix('elbow' + c, 1.7)
    mix('way' + c, 0)
  }
  mix('hipX', 0.4)
  mix('chestX', 0.55)
  mix('headX', 0.6)
  mix('headY', 0)
  mix('headZ', 0.25)
  mix('curl', 0.55)
  mix('tailX', -0.7)
  mix('lift', 0)
  return soft(0.04, 0.86, k) * TAU
}

// ---- Shaking the water out of the fur, s = seconds since the start, 0 to 1.6 ----
export function shake(g, s, calm) {
  const k = soft(0, 0.22, s) * (1 - soft(1.15, 1.5, s)) * (calm ? 0.35 : 1)
  // The shake starts at the head and runs down to the tail.
  const w = (o) => Math.sin(s * 34 - o) * k
  g.headZ += w(0) * 0.42
  g.headY += w(0.6) * 0.35
  g.headX += 0.22 * k
  g.chestY += w(1.2) * 0.34
  g.chestZ += w(1.4) * 0.12
  g.hipY -= w(2.2) * 0.3
  g.tailY += w(3.2) * 1.1
  g.earZ += w(0.4) * 0.8
  g.outL += 0.55 * k
  g.outR += 0.55 * k
  g.kneeL += 0.3 * k
  g.kneeR += 0.3 * k
  g.thighL -= 0.16 * k
  g.thighR -= 0.16 * k
  g.lid = Math.max(g.lid, k)
  g.cheek = Math.max(g.cheek, 0.7 * k)
  return k
}

// ---- The dance: six figures of two bars each ----
const figures = [
  // Raise the roof
  (g, b, s, hop, m) => {
    both(g, 'out', 2.55 + Math.cos(b * 2) * 0.24 * m)
    both(g, 'way', 1)
    both(g, 'elbow', 0.35 + hop * 0.4 * m)
    g.headX = -0.16
  },
  // Floss: both arms to one side, the hips to the other
  (g, b, s, hop, m) => {
    const w = clamp(Math.sin(b * 2) * 1.5, -1, 1)
    const front = Math.sin(b) > 0 ? -0.5 : 0.42
    both(g, 'out', 0.12 + w * 0.8 * m, 0.12 - w * 0.8 * m)
    both(g, 'swing', w < 0 ? front : 0, w > 0 ? front : 0)
    both(g, 'elbow', 0.06)
    both(g, 'fist', 1)
    g.hipZ = -w * 0.24 * m
    g.chestZ = w * 0.16 * m
    g.shiftX = -w * 0.09 * m
    g.headZ = w * 0.05
    both(g, 'thigh', -0.22)
    both(g, 'knee', 0.42)
    g.lift = 0
    g.tailY = w * 0.75 * m
  },
  // Disco: one arm up, one down
  (g, b, s, hop, m) => {
    both(g, 'out', 1.45 - s * 1.15 * m, 1.45 + s * 1.15 * m)
    both(g, 'way', 1)
    both(g, 'elbow', 0.12)
    g.chestY = s * 0.38 * m
    g.headY = -s * 0.2 * m
  },
  // Kicks from a squat, arms folded
  (g, b, s, hop, m) => {
    const l = Math.max(0, s) ** 0.6 * m
    const r = Math.max(0, -s) ** 0.6 * m
    both(g, 'thigh', -1.15 - 0.35 * l, -1.15 - 0.35 * r)
    both(g, 'knee', 1.75 - 1.6 * l, 1.75 - 1.6 * r)
    both(g, 'foot', -0.55 - 0.25 * l, -0.55 - 0.25 * r)
    both(g, 'swing', -0.95)
    both(g, 'out', 0.42)
    both(g, 'elbow', 1.55)
    both(g, 'twist', 0.75, 0.75)
    g.hipX = 0.18
    g.chestX = -0.05
    g.hipZ = g.chestZ = g.shiftX = 0
    g.lift = hop * 0.12 * m
    g.headZ = s * 0.12 * m
  },
  // Turns his back and wags the tail, looking over the shoulder
  (g, b, s, hop, m, k, f) => {
    f.spin = soft(0, 0.25, k) * (1 - soft(1.72, 1.98, k)) * 2.75 * (m < 1 ? 0.4 : 1)
    const w = Math.sin(b * 2)
    g.hipY = w * 0.4 * m
    g.hipZ = w * 0.14 * m
    g.hipX = 0.32
    g.chestX = -0.2
    g.tailY = w * 1.15 * m
    g.tailX = -0.55
    g.headY = 0.95 * soft(0.2, 0.45, k) * (1 - soft(1.6, 1.85, k)) * m
    g.chestY = g.headY * 0.35
    both(g, 'out', 0.95)
    both(g, 'way', -1)
    both(g, 'elbow', 1.75)
    both(g, 'thigh', -0.3)
    both(g, 'knee', 0.5)
    g.lift = 0
  },
  // Spins and throws coins
  (g, b, s, hop, m, k, f) => {
    f.spin = m < 1 ? 0 : soft(0.1, 1.2, k) * TAU
    both(g, 'out', 1.7 + bump((k - 1.35) / 0.4))
    both(g, 'way', 1)
    both(g, 'elbow', 0.3)
    if (k > 1.2 && !f.thrown) {
      f.pose.toss++
      f.thrown = true
    }
  },
]
export function dance(f, g, t) {
  const m = f.calm ? 0.35 : 1
  const beat = t * 4.6
  const s = Math.sin(beat)
  const hop = Math.abs(s)
  const bars = (f.since * 4.6) / TAU
  const at = Math.floor(bars / 2) % figures.length
  g.shiftX = s * 0.1 * m
  g.lift = hop * 0.1 * m
  g.hipZ = s * 0.2 * m
  g.hipY = Math.sin(beat * 0.5) * 0.35 * m
  g.chestZ = -s * 0.24 * m
  g.headZ = s * 0.14 * m
  g.headX = -0.1 + Math.cos(beat * 2) * 0.05 * m
  both(g, 'thigh', -0.15 - Math.max(0, s) * 0.85 * m, -0.15 - Math.max(0, -s) * 0.85 * m)
  both(g, 'knee', 0.2 + Math.max(0, s) * 1.15 * m, 0.2 + Math.max(0, -s) * 1.15 * m)
  both(g, 'splay', 0.16)
  both(g, 'fist', -0.1)
  g.tailY = -s * 0.7 * m
  f.spin = 0
  if (at !== figures.length - 1) f.thrown = false
  figures[at](g, beat, s, hop, m, bars % 2, f)
}
