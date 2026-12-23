import { InstancedBufferAttribute, InstancedBufferGeometry, BufferAttribute, LinearFilter, LinearMipmapLinearFilter, WebGLRenderTarget } from 'three'
import { bake, baker } from './run-bake'
import { face } from './run-models'

// Tufts of hair that lie on the short undercoat like the shingles of a roof: small curved strips that follow the comb of the
// fur. This file scatters them over the body and paints their picture, run-fur.js draws them.

const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x))
const soft = (a, b, x) => {
  const t = clamp((x - a) / (b - a))
  return t * t * (3 - 2 * t)
}
const hash = (x, y, z) => {
  const s = Math.sin(x * 127.1 + y * 311.7 + z * 74.7) * 43758.5453
  return s - Math.floor(s)
}
const noise = (x, y, z) => {
  const i = Math.floor(x), j = Math.floor(y), k = Math.floor(z)
  const e = (t) => t * t * (3 - 2 * t)
  const u = e(x - i), v = e(y - j), w = e(z - k)
  let sum = 0
  for (let c = 0; c < 8; c++) sum += hash(i + (c & 1), j + ((c >> 1) & 1), k + (c >> 2)) * (c & 1 ? u : 1 - u) * (c & 2 ? v : 1 - v) * (c & 4 ? w : 1 - w)
  return sum
}

// Markings of a fox, worked out from the place in the rest pose: 0 = golden, 0.5 = orange, 1 = rust
const TAIL = [0.93, 0.367]
export function rust(x, y, z) {
  const ragged = noise(x * 9, y * 9, z * 9) * 0.5 + noise(x * 23, y * 23, z * 23) * 0.5
  let r = 0.42
  const way = (-(z + 0.14) * TAIL[0] + (y - 0.47) * TAIL[1])
  if (y < 1.15 && way > 0.02 && z < -0.14) {
    // Tail: dark on top, a ring in front of the white tip
    const above = (y - 0.47 - way * TAIL[1]) / 0.13
    r += 0.34 * soft(-0.1, 0.9, above) + 0.5 * soft(0.42, 0.56, way + (ragged - 0.5) * 0.12) * soft(0.80, 0.66, way) - 0.12 * soft(0.0, -0.9, above)
  } else if (y > 0.85) {
    // Head: a stripe from the forehead over the crown to the nape, golden sides
    const side = Math.abs(x)
    const down = soft(1.62, 1.0, y) * soft(0.1, -0.2, z)
    const wide = 0.055 + 0.09 * down
    r += 0.46 * soft(wide * 2.1, wide * 0.6, side + (ragged - 0.5) * 0.07) * soft(0.34, 0.02, z) * soft(0.86, 1.05, y)
    r -= 0.34 * soft(0.24, 0.42, side + (ragged - 0.5) * 0.08) * soft(1.55, 1.3, y)
  } else {
    // Dark stockings and gloves
    r += 0.5 * soft(0.33, 0.14, y + (ragged - 0.5) * 0.06) + 0.45 * soft(0.30, 0.42, Math.abs(x) + (ragged - 0.5) * 0.05)
  }
  return clamp(r + (ragged - 0.5) * 0.22)
}

// Shorter than this there is no tuft at all, below the second length it gets longer and lies down.
const BALD = 0.0036
const SMOOTH = 0.026
const EYE = face.eye
// One strip for each tuft. Sorted so that every beginning of the list covers the whole body evenly.
export function scatter(fell, most, rows) {
  const get = (k) => fell.getAttribute(k).array
  const at = get('position'), up = get('normal'), bone = get('_bone'), weight = get('_weight'), tone = get('_tone'), comb = get('_comb')
  const index = fell.index.array
  let seed = 5
  const random = () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646
  const count = index.length / 3
  // Short hair needs small tufts and more of them.
  const share = new Float32Array(count)
  let sum = 0
  for (let t = 0; t < count; t++) {
    const [a, b, c] = [index[t * 3] * 3, index[t * 3 + 1] * 3, index[t * 3 + 2] * 3]
    const ux = at[b] - at[a], uy = at[b + 1] - at[a + 1], uz = at[b + 2] - at[a + 2]
    const vx = at[c] - at[a], vy = at[c + 1] - at[a + 1], vz = at[c + 2] - at[a + 2]
    const area = Math.hypot(uy * vz - uz * vy, uz * vx - ux * vz, ux * vy - uy * vx) / 2
    const long = ((tone[(a / 3) * 4 + 3] + tone[(b / 3) * 4 + 3] + tone[(c / 3) * 4 + 3]) / 3) * 0.16
    // Ears show their edges everywhere and need more.
    const ear = at[a + 1] > 1.52 && Math.abs(at[a]) > 0.2 ? 1.6 : 1
    sum += share[t] = long < BALD ? 0 : (area / clamp(long * 0.3, 0.0105, 0.016) ** 2) * ear
  }
  const list = []
  let rest = 0
  for (let t = 0; t < count; t++) {
    rest += (share[t] / sum) * most
    for (; rest >= 1 && list.length < most; rest--) list.push(t)
  }
  const n = list.length
  // Halving again and again puts neighbours far apart in the list.
  const order = Array.from({ length: n }, (_, i) => i)
  const bits = Math.ceil(Math.log2(n))
  const flip = (i) => {
    let r = 0
    for (let b = 0; b < bits; b++) r |= ((i >> b) & 1) << (bits - 1 - b)
    return r
  }
  order.sort((a, b) => flip(a) - flip(b))

  const root = new Float32Array(n * 4), high = new Int8Array(n * 4), lay = new Int8Array(n * 4)
  const bones = new Uint8Array(n * 4), weights = new Uint8Array(n * 4), coat = new Uint8Array(n * 4), form = new Uint8Array(n * 4)
  const byte = (x) => Math.round(clamp(x) * 255), sign = (x) => Math.round(clamp(x, -1, 1) * 127)
  order.forEach((from, i) => {
    const t = list[from]
    const p = [index[t * 3], index[t * 3 + 1], index[t * 3 + 2]]
    let u = random(), v = random()
    if (u + v > 1) (u = 1 - u), (v = 1 - v)
    const k = [1 - u - v, u, v]
    const mix = (a, size, o) => a[p[0] * size + o] * k[0] + a[p[1] * size + o] * k[1] + a[p[2] * size + o] * k[2]
    const [x, y, z] = [mix(at, 3, 0), mix(at, 3, 1), mix(at, 3, 2)]
    let [nx, ny, nz] = [mix(up, 3, 0), mix(up, 3, 1), mix(up, 3, 2)]
    const l = 1 / (Math.hypot(nx, ny, nz) || 1)
    nx *= l, ny *= l, nz *= l
    const [cx, cy, cz] = [mix(comb, 4, 0), mix(comb, 4, 1), mix(comb, 4, 2)]
    // Neighbours turn the same way, so that the coat falls in waves.
    const bend = (noise(x * 7 + 3, y * 7, z * 7) - 0.5) * 1.1 + (random() - 0.5) * 0.4
    const [sx, sy, sz] = [ny * cz - nz * cy, nz * cx - nx * cz, nx * cy - ny * cx]
    const c = Math.cos(bend), s = Math.sin(bend)
    // Every tuft gets the weights of all bones around it.
    const near = new Map()
    p.forEach((q, j) => {
      for (let o = 0; o < 4; o++) if (weight[q * 4 + o]) near.set(bone[q * 4 + o], (near.get(bone[q * 4 + o]) || 0) + weight[q * 4 + o] * k[j])
    })
    const best = [...near].sort((a, b) => b[1] - a[1]).slice(0, 4)
    const all = best.reduce((m, b) => m + b[1], 0) || 1
    let ear = 0
    best.forEach(([b, w], o) => {
      bones[i * 4 + o] = byte(b)
      weights[i * 4 + o] = byte(w / all)
      const id = Math.round(b * 63)
      if (id > 5 && id < 10) ear += w / all
    })
    const r = random(), shift = (r - 0.5) * 0.05
    const [tx, ty, tz] = [0, 1, 2].map((o) => (mix(tone, 4, o) - 0.5) * 0.24)
    const light = soft(-0.004, 0.006, tx + shift), dark = soft(-0.03, 0.05, ty + shift * 1.6)
    const deep = mix(tone, 4, 3) * 0.16
    // Short hair lies flat instead of standing up like a brush.
    let long = Math.max(deep, Math.min(SMOOTH, deep * 3.5))
    let stand = (0.7 + 0.22 * (random() * 2 - 1)) * Math.min(1, (deep * 1.25) / long)
    long *= 0.8 + 0.45 * random()
    // Cheeks, nape and the edge of the ears are fluffy.
    if (y > 0.85 && !ear) long *= 1 + 0.55 * soft(0.36, 0.5, Math.abs(x)) * soft(1.3, 1.15, y) + 0.45 * soft(1.12, 0.95, y) * soft(0.1, -0.1, z)
    if (y > 1.66 && !ear) long *= 1.7
    if (ear > 0.5 && z < 0.12 && dark < 0.6) long *= 1.5
    if (z < -0.75) long *= 1 - 0.35 * soft(-0.75, -1.0, z)
    // No hair in the eyes
    if (z > 0.1 && Math.hypot((Math.abs(x + cx * long * 1.4) - EYE[0]) / 0.122, (y + cy * long * 1.4 - EYE[1]) / 0.156) < 1) long *= 0.35
    root.set([x, y, z, long * 1.5], i * 4)
    high.set([sign(nx), sign(ny), sign(nz), sign(stand)], i * 4)
    lay.set([sign(cx * c + sx * s), sign(cy * c + sy * s), sign(cz * c + sz * s), sign(mix(comb, 4, 3))], i * 4)
    coat.set([byte(light), byte(dark), byte(rust(x, y, z)), byte(soft(-0.02, 0.05, tz))], i * 4)
    form.set([byte(r), byte(random()), byte(ear), byte(noise(x * 14, y * 14, z * 14))], i * 4)
  })
  const g = new InstancedBufferGeometry()
  const set = (name, data, whole) => g.setAttribute(name, new InstancedBufferAttribute(data, 4, whole))
  set('_root', root, false)
  set('_high', high, true)
  set('_lay', lay, true)
  set('_bone', bones, true)
  set('_weight', weights, true)
  set('_coat', coat, true)
  set('_form', form, true)
  const strip = [], faces = []
  for (let j = 0; j <= rows; j++) strip.push(-1, j / rows, 0, 1, j / rows, 0)
  for (let j = 0; j < rows; j++) faces.push(j * 2, j * 2 + 1, j * 2 + 2, j * 2 + 2, j * 2 + 1, j * 2 + 3)
  g.setAttribute('position', new BufferAttribute(new Float32Array(strip), 3))
  g.setIndex(faces)
  g.instanceCount = 0
  return g
}

// Four tufts side by side, roots at the bottom. r = edge of the hairs (0.5 is the outline), g = random value of the hair,
// b = place across the hair, a = how much light gets to it
export function tufts(renderer) {
  const target = new WebGLRenderTarget(512, 256, { depthBuffer: false, generateMipmaps: true, minFilter: LinearMipmapLinearFilter, magFilter: LinearFilter, anisotropy: 8 })
  const material = baker(`
    float hash(float n) { return fract(sin(n * 78.233) * 43758.5453); }
    void main() {
      float tuft = floor(at.x * 4.0), x = fract(at.x * 4.0) * 2.0 - 1.0, s = at.y;
      float edge = 0.0, id = 0.5, over = 0.0, high = -1.0, lit = 0.3;
      for (int i = 0; i < 11; i++) {
        float n = float(i) + tuft * 17.0, a = hash(n + 1.0), b = hash(n + 2.0), c = hash(n + 3.0), d = hash(n + 4.0);
        float from = (float(i) + 0.5) / 11.0 * 2.0 - 1.0;
        // The hairs of a tuft meet in two or three points.
        float to = (floor(b * 3.0) - 1.0) * 0.34 + (a - 0.5) * 0.30;
        float reach = 0.66 + 0.34 * c - 0.16 * from * from;
        float way = s / reach;
        float mid = mix(from * 0.74, to, smoothstep(0.1, 1.0, way) * 0.85) + sin(s * (3.0 + 4.0 * d) + a * 6.28) * 0.035;
        float wide = (0.105 + 0.05 * d) * sqrt(max(1.0 - way * way, 0.0)) * smoothstep(-0.05, 0.16 + 0.1 * c, s);
        float far = abs(x - mid), in_ = wide - far;
        edge = max(edge, way < 1.0 ? clamp(0.5 + in_ * 7.0, 0.0, 1.0) : 0.0);
        float top = b * 0.6 + in_ * 2.0;
        if (in_ > 0.0 && top > high) {
          high = top; id = a; over = (x - mid) / max(wide, 0.001);
          lit = (0.45 + 0.55 * b) * (1.0 - 0.45 * pow(abs(over), 3.0));
        }
      }
      gl_FragColor = vec4(edge, id, over * 0.5 + 0.5, lit);
    }`)
  bake(renderer, material, target)
  material.dispose()
  return target
}
