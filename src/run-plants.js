import { BufferAttribute, BufferGeometry, Color, DoubleSide, MeshDepthMaterial, ShaderMaterial, UniformsLib, UniformsUtils, Vector3 } from 'three'
import { air, centred, rim, swapAt, swapCut, swapGone, swapHead } from './run-surface'

// Gusts of wind that run over trees, grass and meadow alike: -0.3 to 1
export const wind = /* glsl */ `
uniform float uWind;
float gust(vec2 at) {
  vec2 p = at * vec2(0.085, 0.06) + vec2(uTime * 0.42, uTime * 0.2);
  return (noise2(p) * 1.25 - 0.3 + 0.12 * sin(p.x * 9.0 + p.y * 5.0)) * uWind;
}
`
// Moves "transformed" of a plant. leaf: x = light that reaches it, y = how much it swings, z = its own rhythm, w = kind
// (0 wood and stone, 1 leaf, 2 blossom among leaves)
export const sway = /* glsl */ `
  vec3 root = place[3].xyz;
  float blow = gust(root.xz + transformed.xz * 0.6);
  float tall = max(transformed.y, 0.0);
  float beat = uTime * 1.9 + leaf.z * 6.28 + root.x + root.z * 0.7;
  vec3 push = vec3(blow * 0.012 * tall * tall, 0.0, blow * 0.005 * tall * tall);
  push += leaf.y * vec3(sin(beat) * 0.05 + blow * 0.09, sin(beat * 1.3 + 1.0) * 0.045 - blow * 0.05, cos(beat * 0.8) * 0.045) * uWind;
  push.y += leaf.y * sin(beat * 3.7) * 0.012 * blow;
`
const vertexShader = /* glsl */ `
#include <common>
#include <shadowmap_pars_vertex>
uniform vec2 uBend;
attribute vec4 leaf;
#ifdef PICTURE
attribute vec2 card;
#endif
varying vec2 vAt;
varying vec3 vTint, vNormal, vRay, vAround;
varying vec4 vLeaf, vHaze;
${swapHead}
HEAD
void main() {
  mat4 place = modelMatrix * instanceMatrix;
  ${swapAt}
  if (uWay > 1.5) place[1] *= max(1.0 - vSwap, 0.001);
  vec3 transformed = position;
  vec3 up = normal;
  #ifdef PICTURE
  vAt = uv;
  #endif
  vLeaf = leaf;
  vTint = color;
  #ifdef USE_INSTANCING_COLOR
    vTint *= mix(vec3(1.0), instanceColor, step(0.5, leaf.w) * step(leaf.w, 1.5));
  #endif
  MOVE
  vec4 worldPosition = place * vec4(transformed, 1.0);
  worldPosition.xyz += push;
  up = normalize(mat3(place) * up);
  vec4 mvPosition = viewMatrix * worldPosition;
  #ifdef PICTURE
  // Leaf clusters always turn towards the eye.
  mvPosition.xy += card * length(place[1].xyz);
  worldPosition.xyz += (vec4(card * length(place[1].xyz), 0.0, 0.0) * viewMatrix).xyz;
  #endif
  vec3 transformedNormal = normalize((viewMatrix * vec4(up, 0.0)).xyz);
  #include <shadowmap_vertex>
  float away = max(0.0, -mvPosition.z - 7.0);
  mvPosition.xy += uBend * away * away;
  gl_Position = projectionMatrix * mvPosition;
  if (${swapGone}) gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
  vNormal = up;
  vRay = worldPosition.xyz - uEye;
  vec3 sky = skyLight(up, 1.0);
  vAround = mix(vec3(dot(sky, vec3(0.3, 0.5, 0.2))), sky, 0.6) * uSky.w * 0.8 + lampLight(worldPosition.xyz, up) / PI;
  vAround += max(dot(up, vec3(-0.35, 0.42, 0.84)), 0.0) * mix(uSkyLow, uSkyMid, 0.35) * 0.3;
  vHaze = airTo(worldPosition.xyz);
}
`
const fragmentShader = /* glsl */ `
#include <common>
#include <packing>
#include <lights_pars_begin>
#include <shadowmap_pars_fragment>
${rim}
uniform sampler2D uLeaves;
varying vec2 vAt;
varying vec3 vTint, vNormal, vRay, vAround;
varying vec4 vLeaf, vHaze;
${swapHead}
void main() {
  vec3 tint = vTint;
  float alpha = 1.0, shine = 1.0, soft = clamp(vLeaf.w, 0.0, 1.0);
  #ifdef PICTURE
    // Not for the grass: a shader that can leave out points is slower on phones, even if it never does.
    ${swapCut}
    vec3 pic = texture2D(uLeaves, vAt).rgb;
    // Dark is air. One value for shape and light keeps far leaves dense.
    float edge = max(fwidth(pic.g), 0.02);
    alpha = mix(1.0, clamp((pic.g - 0.2) / edge + 0.5, 0.0, 1.0), step(0.5, vLeaf.w));
    #ifdef HARD
      if (alpha < 0.5) discard;
      alpha = 1.0;
    #else
      if (alpha < 0.1) discard;
    #endif
    float blur = smoothstep(0.05, 0.3, edge);
    float tone = mix(smoothstep(0.3, 0.95, pic.g), 0.55, blur);
    float bloom = step(1.5, vLeaf.w) * smoothstep(0.4, 0.62, pic.b);
    tint = mix(mix(tint, vec3(0.1, 0.2, 0.05), step(1.5, vLeaf.w)), mix(tint, vec3(1.0, 0.6, 0.06), smoothstep(0.75, 0.95, pic.r)), bloom);
    vec3 leafy = tint * (0.42 + 0.95 * tone) * mix(vec3(0.94, 1.0, 1.05), vec3(1.22, 1.02, 0.7), pic.r);
    tint = mix(tint, leafy, soft * (1.0 - bloom * 0.7));
  #endif
  float own = 1.0;
  #if defined(USE_SHADOWMAP) && NUM_DIR_LIGHT_SHADOWS > 0
    vec3 at = vDirectionalShadowCoord[0].xyz;
    if (at.x > 0.0 && at.x < 1.0 && at.y > 0.0 && at.y < 1.0 && at.z < 1.0) {
      float turn = interleavedGradientNoise(gl_FragCoord.xy) * 6.283;
      vec2 off = vec2(cos(turn), sin(turn)) * 2.6 / directionalLightShadows[0].shadowMapSize;
      own = 0.5 * (texture(directionalShadowMap[0], vec3(at.xy + off, at.z - 0.0014)) + texture(directionalShadowMap[0], vec3(at.xy - off, at.z - 0.0014)));
      own = mix(1.0, own, rimOf(at));
    }
  #endif
  vec3 n = normalize(vNormal);
  vec3 ray = normalize(vRay);
  float wax = 0.0;
  #if defined(RICH) && defined(PICTURE)
    // Each leaf in the picture gets its own slope, so that light catches single leaves and not the whole tree.
    vec2 rise = vec2(dFdx(pic.g), dFdy(pic.g)) / max(length(fwidth(vAt)), 1e-5) * 0.05;
    rise = clamp(rise, -0.75, 0.75) * soft * (1.0 - bloom) * (1.0 - blur);
    n = normalize(n - (vec4(rise, 0.0, 0.0) * viewMatrix).xyz + vec3(0.0, 1e-4, 0.0));
    float gleam0 = max(dot(n, normalize(uSunDir - ray + vec3(0.0, 1e-4, 0.0))), 0.0);
    wax = (0.055 * pow(gleam0, 22.0) + 0.02 * pow(gleam0, 5.0)) * soft * own * (1.0 - 0.7 * blur);
  #endif
  float light = dot(n, uSunDir);
  float sunny = mix(max(light, 0.0), smoothstep(-0.45, 1.0, light), soft) * mix(1.0, vLeaf.x, 0.75);
  // Low sun shines through the leaves.
  float glow = pow(max(dot(ray, uSunDir), 0.0), 4.0) * soft * (0.35 + 0.65 * vLeaf.x);
  vec3 c = tint * (vAround * (0.25 + 0.75 * vLeaf.x) + uSunColor * own * sunny * RECIPROCAL_PI);
  c += tint * vec3(1.12, 1.1, 0.5) * uSunColor * glow * (0.4 + 0.6 * own) * GLOW;
  #ifdef RICH
    c += uSunColor * wax + skyLight(reflect(ray, n), 1.0) * uSky.w * 0.035 * soft * vLeaf.x * (1.0 - 0.6 * step(0.5, uAir.z));
  #endif
  // A bright seam against the light
  float rim = pow(1.0 - abs(dot(n, ray)), 3.0) * soft * vLeaf.x;
  c += (uGlow * 0.12 * max(dot(ray, uSunDir), 0.0) + vAround * 0.1) * rim;
  EXTRA
  gl_FragColor = vec4(c * vHaze.a + vHaze.rgb, alpha);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}
`
const never = { value: new Vector3(0, 1, 0) }
// Material for everything that grows. "move" may change "transformed", "up" and "vTint" and has to declare "vec3 push".
export function foliage(ctx, { picture = null, head = '', move = sway, uniforms = {}, glow = 0.45, headFragment = '', extra = '', ...rest }) {
  const shared = { ...ctx.look.u, uSwap: never, uWay: { value: 0 }, ...uniforms, uLeaves: { value: picture }, uWind: { value: ctx.calm ? 0.25 : 1 } }
  const m = new ShaderMaterial({
    lights: true,
    vertexColors: true,
    side: DoubleSide,
    alphaToCoverage: !!picture,
    ...rest,
    uniforms: UniformsUtils.clone(UniformsLib.lights),
    vertexShader: centred('out') + air + wind + vertexShader.replace('HEAD', head).replace('MOVE', move),
    fragmentShader: centred('in') + air + headFragment + fragmentShader.replace('GLOW', glow.toFixed(2)).replace('EXTRA', extra),
  })
  Object.assign(m.uniforms, shared)
  m.defines = picture ? { PICTURE: '' } : {}
  return ctx.look.know(m)
}
// Shadow of the leaf clusters, with their holes
export function leafShade(picture) {
  const m = new MeshDepthMaterial({ side: DoubleSide })
  m.onBeforeCompile = (s) => {
    s.uniforms.uLeaves = { value: picture }
    s.vertexShader = 'attribute vec4 leaf; attribute vec2 card; varying vec3 vCut;\n' + s.vertexShader.replace('#include <project_vertex>', `vCut = vec3(uv, leaf.w);
      #include <project_vertex>
      mvPosition.xy += card * length(instanceMatrix[1].xyz);
      gl_Position = projectionMatrix * mvPosition;`)
    s.fragmentShader = 'uniform sampler2D uLeaves; varying vec3 vCut;\n' + s.fragmentShader.replace('#include <alphatest_fragment>', 'if (vCut.z > 0.5 && texture2D(uLeaves, vCut.xy).g < 0.2) discard;')
  }
  m.customProgramCacheKey = () => 'leafshade'
  return m
}

// Parts of the picture boden-laub.webp in pixels: left, top, right, bottom
const cells = { laub: [6, 6, 506, 506], tanne: [560, 8, 974, 512], farn: [2, 520, 254, 1023], halme: [256, 520, 510, 1023], birke: [516, 516, 764, 764], blume: [770, 516, 1022, 764], bluete: [772, 772, 1020, 1020], blatt: [522, 780, 638, 896], blatt2: [650, 780, 766, 896], blatt3: [522, 905, 638, 1020] }

const tmp = new Color()
const other = new Color()
const lerp = (a, b, k) => a + (b - a) * k
export const random = (seed) => () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646

// Collects cards, trunks and balls into one geometry.
export class Plant {
  constructor(seed = 7) {
    this.r = random(seed * 7919 + 11)
    this.position = []
    this.normal = []
    this.color = []
    this.uv = []
    this.leaf = []
    this.card = []
    this.index = []
  }
  get count() {
    return this.position.length / 3
  }
  point(p, n, c, uv = [0.5, 0.5], leaf = [1, 0, 0, 0], card = [0, 0]) {
    const l = Math.hypot(...n) || 1
    this.position.push(...p)
    this.normal.push(n[0] / l, n[1] / l, n[2] / l)
    if (Array.isArray(c)) tmp.set(c[0]).lerp(other.set(c[1]), Math.min(1, c[2]))
    else tmp.set(c)
    this.color.push(tmp.r, tmp.g, tmp.b)
    this.uv.push(...uv)
    this.leaf.push(...leaf)
    this.card.push(...card)
    return this.count - 1
  }
  // A leaf cluster that turns towards the eye
  puff(p, n, size, cell, c, ao, swing, kind = 1) {
    const [x0, y0, x1, y1] = cells[cell]
    const turn = this.r() * 6.28
    const beat = this.r()
    const i = this.count
    for (const [u, v] of [[0, 0], [1, 0], [1, 1], [0, 1]]) {
      const a = (u - 0.5) * size
      const b = (v - 0.5) * size
      this.point(p, n, c, [lerp(x0, x1, u) / 1024, 1 - lerp(y1, y0, v) / 1024], [ao, swing, beat, kind], [a * Math.cos(turn) - b * Math.sin(turn), a * Math.sin(turn) + b * Math.cos(turn)])
    }
    this.index.push(i, i + 1, i + 2, i, i + 2, i + 3)
  }
  // A long card along a curve. at(s) gives [centre, normal, half width, colour, ao, swing] for s from 0 to 1.
  strip(at, across, segments, cell, fold = 0, kind = 1) {
    const [x0, y0, x1, y1] = cells[cell]
    const beat = this.r()
    const i = this.count
    const rows = fold ? [-1, 0, 1] : [-1, 1]
    for (let s = 0; s <= segments; s++) {
      const [p, n, w, c, ao, swing] = at(s / segments)
      for (const q of rows)
        this.point([p[0] + across[0] * q * w, p[1] + across[1] * q * w - Math.abs(q) * fold * w, p[2] + across[2] * q * w], [n[0] + across[0] * q * fold, n[1], n[2] + across[2] * q * fold], c, [lerp(x0, x1, q / 2 + 0.5) / 1024, 1 - lerp(y1, y0, s / segments) / 1024], [ao, swing, beat, kind])
    }
    const k = rows.length
    for (let s = 0; s < segments; s++) for (let q = 0; q < k - 1; q++) {
      const a = i + s * k + q
      this.index.push(a, a + 1, a + k + 1, a, a + k + 1, a + k)
    }
  }
  // Trunk or branch through the points [x, y, z, radius]
  tube(points, sides, c, ao = () => 1) {
    const i = this.count
    points.forEach(([x, y, z, r], s) => {
      for (let k = 0; k < sides; k++) {
        const a = (k / sides) * Math.PI * 2
        this.point([x + Math.cos(a) * r, y, z + Math.sin(a) * r], [Math.cos(a), 0.1, Math.sin(a)], typeof c === 'function' ? c(s / (points.length - 1), k) : c, undefined, [ao(s / (points.length - 1)), 0, 0, 0])
      }
    })
    for (let s = 0; s < points.length - 1; s++) for (let k = 0; k < sides; k++) {
      const a = i + s * sides + k
      const b = i + s * sides + ((k + 1) % sides)
      this.index.push(a, a + sides, b, b, a + sides, b + sides)
    }
  }
  ball([x, y, z], [rx, ry, rz], c, { n = 7, rings = 5, rough = 0, ao = 1, swing = 0, kind = 0, from = 0 } = {}) {
    const i = this.count
    for (let s = 0; s <= rings; s++) for (let k = 0; k < n; k++) {
      const t = lerp(from, Math.PI, s / rings)
      const a = ((k + (s % 2) / 2) / n) * Math.PI * 2
      const d = 1 + (s && s < rings ? (this.r() - 0.5) * rough : 0)
      const v = [Math.sin(t) * Math.cos(a) * d, -Math.cos(t) * d, Math.sin(t) * Math.sin(a) * d]
      this.point([x + v[0] * rx, y + v[1] * ry, z + v[2] * rz], [v[0] / rx, v[1] / ry, v[2] / rz], typeof c === 'function' ? c(v) : c, undefined, [typeof ao === 'function' ? ao(v) : ao, swing, 0, kind])
    }
    for (let s = 0; s < rings; s++) for (let k = 0; k < n; k++) {
      const a = i + s * n + k
      const b = i + s * n + ((k + 1) % n)
      this.index.push(a, a + n, b, b, a + n, b + n)
    }
  }
  done() {
    const g = new BufferGeometry()
    for (const [name, size] of [['position', 3], ['normal', 3], ['color', 3], ['uv', 2], ['leaf', 4], ['card', 2]]) g.setAttribute(name, new BufferAttribute(new Float32Array(this[name]), size))
    g.setIndex(this.index)
    return g
  }
}

// Fir with drooping branches in layers. The far one has fewer and larger branches.
export function fir(seed, { tall = 5.4, wide = 1.5, layers = 13, far = false, dark = '#17503a', mid = '#2f7d45', tip = '#7db350' } = {}) {
  const p = new Plant(seed)
  const { r } = p
  const bark = far ? '#5b3f2c' : (s, k) => ['#6b4a33', k % 2 ? '#4a3526' : '#7d5b3e', 0.7]
  p.tube([[0, -0.1, 0, 0.2], [0, 0.35, 0, 0.13], [0.02, tall * 0.8, 0, 0.03]], far ? 4 : 7, bark, (s) => 0.8 - s * 0.6)
  // Dark heart, so that the sky does not shine through everywhere
  p.tube([[0, 0.8, 0, wide * 0.42], [0, tall * 0.4, 0, wide * 0.2], [0, tall * 0.9, 0, 0.02]], far ? 5 : 7, ['#123a28', mid, 0.25], () => 0.42)
  const rows = far ? Math.round(layers * 0.78) : layers
  for (let i = 0; i < rows; i++) {
    const t = i / (rows - 1)
    const y0 = lerp(0.78, tall * 0.95, 1 - (1 - t) ** 1.22)
    const reach = (wide * (1 - t) ** 0.88 + 0.26) * (0.92 + r() * 0.16)
    const n = Math.max(3, Math.round((far ? 5.4 : 7.8) - t * (far ? 1.6 : 3.2)))
    const start = r() * 6.28
    for (let k = 0; k < n; k++) {
      const a = start + ((k + (r() - 0.5) * 0.35) / n) * Math.PI * 2
      const l = reach * (0.86 + r() * 0.28)
      const [dx, dz] = [Math.cos(a), Math.sin(a)]
      const lift = 0.16 + t * 0.34
      const drop = 0.62 - t * 0.16 + r() * 0.14
      p.strip((s) => {
        const at = s * l
        return [[dx * at, y0 + at * lift - s * s * l * drop, dz * at], [dx * (0.35 + s * 0.5), 0.75, dz * (0.35 + s * 0.5)], l * (far ? 0.7 : 0.43) + 0.13, s < 0.6 ? [dark, mid, s / 0.6] : [mid, tip, (s - 0.6) * 1.6], 0.22 + 0.78 * s ** 0.8 * (0.62 + 0.38 * t), s * 0.75]
      }, [-dz, 0, dx], 2, 'tanne', far ? 0 : 0.3)
    }
  }
  for (const a of far ? [0.6] : [0.3, 1.87])
    p.strip((s) => [[0, tall * 0.84 + s * tall * 0.17, 0], [Math.sin(a) * 0.4, 0.6, 0.6], 0.2, [mid, tip, s * 0.5], 0.85, 0.2], [Math.cos(a), 0, Math.sin(a)], 1, 'tanne')
  return p.done()
}
// Tree or bush made of leaf clusters around some balls: puffs = [x, y, z, radius]
export function crown(seed, { trunk = [], puffs, cards, size, cell = 'laub', dark = '#2c6b2a', light = '#86c23e', bark = '#7a5a40', heart = true, bloom = null, blooms = 0, far = false, flat = 0.85, swing = 0.8 }) {
  const p = new Plant(seed)
  const { r } = p
  for (const t of trunk) p.tube(t, far ? 4 : 7, bark, (s) => 0.85 - s * 0.35)
  const low = Math.min(...puffs.map((b) => b[1] - b[3]))
  const high = Math.max(...puffs.map((b) => b[1] + b[3]))
  const mid = [0, 0, 0]
  puffs.forEach((b) => mid.forEach((_, i) => (mid[i] += b[i] / puffs.length)))
  const all = puffs.reduce((s, b) => s + b[3] ** 2, 0)
  const list = []
  for (const [x, y, z, rad] of puffs) {
    if (heart) p.ball([x, y, z], [rad * 0.72, rad * 0.66, rad * 0.72], dark, { n: far ? 5 : 6, rings: far ? 3 : 4, ao: 0.28, swing: swing * 0.4 })
    const n = Math.round((cards * rad ** 2) / all)
    for (let i = 0; i < n; i++) {
      const v = 1 - ((i + 0.5) / n) * 1.72
      const a = i * 2.39996 + r()
      const h = Math.sqrt(Math.max(0, 1 - v * v))
      const d = rad * (0.72 + r() * 0.22)
      const q = [x + Math.cos(a) * h * d, y + v * d * flat, z + Math.sin(a) * h * d]
      // Clusters inside another ball would never be seen.
      if (puffs.some((b) => b[3] !== rad && Math.hypot(q[0] - b[0], q[1] - b[1], q[2] - b[2]) < b[3] * 0.62)) continue
      const up = (q[1] - low) / (high - low)
      list.push([q, [(q[0] - mid[0]) * 0.6 + Math.cos(a) * h * 0.7, (q[1] - mid[1]) * 0.6 + v * 0.6 + 0.35, (q[2] - mid[2]) * 0.6 + Math.sin(a) * h * 0.7], up, r()])
    }
  }
  for (const [q, n, up, k] of list) p.puff(q, n, size * (0.85 + k * 0.35), cell, [dark, light, Math.min(1, 0.15 + up * 0.75 + k * 0.2)], 0.35 + 0.65 * up ** 0.8, swing * (0.6 + up * 0.5))
  if (bloom) for (let i = 0; i < blooms; i++) {
    const [q, n, up, k] = list[Math.floor(((i + r() * 0.5) / blooms) * list.length)]
    p.puff([q[0] * 1.06, q[1] + 0.03, q[2] * 1.06], n, size * (0.6 + k * 0.3), 'bluete', bloom, 0.6 + 0.4 * up, swing * 0.8, 2)
  }
  return p.done()
}
export function fern(seed, fronds = 8, long = 0.85) {
  const p = new Plant(seed)
  const { r } = p
  for (let i = 0; i < fronds; i++) {
    const a = (i / fronds) * 6.28 + r() * 0.5
    const l = long * (0.8 + r() * 0.4)
    const [dx, dz] = [Math.cos(a), Math.sin(a)]
    const rise = 0.75 + r() * 0.35
    p.strip((s) => [[dx * s * l, s * l * rise - s * s * l * 0.75, dz * s * l], [dx * 0.4, 0.8, dz * 0.4], l * 0.2, ['#2f7a34', '#9ccc4c', s], 0.35 + s * 0.65, s * 0.7], [-dz, 0, dx], 3, 'farn')
  }
  return p.done()
}
export function toadstools(seed) {
  const p = new Plant(seed)
  const { r } = p
  for (let i = 0; i < 4; i++) {
    const [x, z, s] = [(r() - 0.5) * 0.7, (r() - 0.5) * 0.6, 0.55 + r() * 0.75]
    p.tube([[x, -0.02, z, 0.05 * s], [x + 0.01, 0.2 * s, z, 0.035 * s]], 6, '#f3e6cf', (k) => 0.9 - k * 0.4)
    p.ball([x, 0.19 * s, z], [0.16 * s, 0.12 * s, 0.16 * s], (v) => (v[1] < 0.02 ? '#efd9bd' : '#e23b24'), { n: 8, rings: 4, from: 1.35, ao: (v) => (v[1] < 0.02 ? 0.45 : 1) })
    for (let k = 0; k < 6; k++) {
      const a = k * 2.4 + i
      const t = 0.25 + (k / 6) * 0.95
      p.ball([x + Math.sin(t) * Math.cos(a) * 0.16 * s, (0.19 + Math.cos(t) * 0.12) * s, z + Math.sin(t) * Math.sin(a) * 0.16 * s], [0.022 * s, 0.014 * s, 0.022 * s], '#fff6e6', { n: 4, rings: 2 })
    }
  }
  return p.done()
}
// Boulders with moss on top
export function rocks(seed, sizes = [[0, 0, 0.5], [0.55, 0.2, 0.28], [-0.45, 0.3, 0.2]], moss = '#58792f') {
  const p = new Plant(seed)
  for (const [x, z, s] of sizes) p.ball([x, s * 0.3, z], [s, s * 0.72, s * 0.85], (v) => (v[1] + (p.r() - 0.5) * 0.3 > 0.42 ? moss : ['#8b8880', '#5f5e63', p.r()]), { n: 8, rings: 5, rough: 0.34, ao: (v) => 0.55 + 0.45 * Math.min(1, Math.max(0, v[1] + 0.6)) })
  return p.done()
}
// The middle of a leaf in the picture, for petals and moss that need no outline
const whole = [586 / 1024, 1 - 846 / 1024]
// Sunflowers: a tall stalk with broad leaves, the heads look towards the street
export function sunflowers(seed) {
  const p = new Plant(seed)
  const { r } = p
  for (let i = 0; i < 4; i++) {
    const [x, z, h] = [(r() - 0.5) * 0.5, (i - 1.5) * 0.42 + (r() - 0.5) * 0.2, 1.05 + r() * 0.75]
    p.tube([[x, -0.05, z, 0.024], [x + 0.03, h * 0.6, z, 0.018], [x - 0.05, h, z, 0.016]], 5, ['#5d8a34', '#7fa843', r()])
    for (let k = 0; k < 6; k++) {
      const a = k * 2.4 + i
      const y = h * (0.2 + k * 0.125)
      const l = 0.32 - k * 0.022
      const [dx, dz] = [Math.cos(a), Math.sin(a)]
      p.strip((s) => [[x + dx * s * l, y + s * l * 1.15 - s * s * l * 1.75, z + dz * s * l], [dx * 0.6, 0.8, dz * 0.6], 0.15 * Math.sin(0.35 + s * 2.6), ['#3f7a2c', '#8dbb45', s * 0.8 + r() * 0.2], 0.45 + s * 0.55, s * 0.5], [-dz, 0, dx], 3, 'blatt')
    }
    // Two rings of petals behind a dark, domed heart, tilted to the road and up
    const [hx, hy] = [x - 0.09, h + 0.02]
    for (const [n, long, back] of [[13, 0.2, 0.0], [11, 0.165, 0.022]]) for (let k = 0; k < n; k++) {
      const a = ((k + back * 20) / n) * 6.283
      const [c, s0] = [Math.cos(a), Math.sin(a)]
      const at = (d, out) => [hx - out - s0 * d * 0.42, hy + s0 * d * 0.9 - out * 0.42, z + c * d]
      const i0 = p.count
      const tone = ['#ffb01e', '#ffdf4d', r()]
      const side = 0.034
      p.point(at(0.07, back), [-1, 0.45, 0], '#f08a12', whole, [0.75, 0.3, 0.2, 1])
      p.point([at(long * 0.62, back + 0.018)[0], at(long * 0.62, back)[1] + c * side, z + c * long * 0.62 - s0 * side], [-1, 0.45, 0.2], tone, whole, [1, 0.4, 0.2, 1])
      p.point([at(long * 0.62, back + 0.018)[0], at(long * 0.62, back)[1] - c * side, z + c * long * 0.62 + s0 * side], [-1, 0.45, -0.2], tone, whole, [1, 0.4, 0.2, 1])
      p.point(at(long, back - 0.012), [-1, 0.45, 0], tone, whole, [1, 0.5, 0.2, 1])
      p.index.push(i0, i0 + 1, i0 + 2, i0 + 1, i0 + 3, i0 + 2)
    }
    p.ball([hx - 0.012, hy, z], [0.042, 0.088, 0.09], (v) => ['#3a2110', '#8a5320', Math.max(0, 0.9 - Math.hypot(v[1], v[2]))], { n: 9, rings: 5, swing: 0.3 })
  }
  return p.done()
}
// Lavender: round bushes of thin stalks with violet ears
export function lavender(seed) {
  const p = new Plant(seed)
  const { r } = p
  for (let i = 0; i < 70; i++) {
    const a = r() * 6.28
    const out = Math.sqrt(r())
    const [x, z] = [Math.cos(a) * out * 0.14, Math.sin(a) * out * 0.42]
    const h = (0.5 + r() * 0.2) * (1 - out * 0.25)
    const [tx, tz] = [x * 2.1 + (r() - 0.5) * 0.06, z * 1.35 + (r() - 0.5) * 0.06]
    const mid = [x + (tx - x) * 0.55, h * 0.66, z + (tz - z) * 0.55]
    const beat = r()
    const tone = ['#6a48c8', '#b48cf0', r()]
    const i0 = p.count
    const w = 0.009
    const [cx, cz] = [Math.cos(a * 3), Math.sin(a * 3)]
    p.point([x - cx * w, 0, z - cz * w], [x, 0.6, z], '#56713c', undefined, [0.3, 0, beat, 0])
    p.point([x + cx * w, 0, z + cz * w], [x, 0.6, z], '#56713c', undefined, [0.3, 0, beat, 0])
    p.point(mid, [x * 3, 0.7, z * 2], '#8fa35a', undefined, [0.75, 0.6, beat, 0])
    p.index.push(i0, i0 + 1, i0 + 2)
    // Three small whorls, thick in the middle
    for (const turn of [0, 1.57]) {
      const j = p.count
      const [ex, ez] = [Math.cos(a * 3 + turn), Math.sin(a * 3 + turn)]
      for (const [u, q] of [[0, 0.012], [0.3, 0.032], [0.62, 0.028], [1, 0.006]]) for (const s of [-1, 1])
        p.point([lerp(mid[0], tx, u) + ex * q * s, lerp(mid[1], h, u), lerp(mid[2], tz, u) + ez * q * s], [x * 3 + ex * s * 0.4, 0.7, z * 2 + ez * s * 0.4], tone, whole, [0.7 + u * 0.3, 0.6 + u * 0.4, beat, 1])
      for (let k = 0; k < 3; k++) p.index.push(j + k * 2, j + k * 2 + 1, j + k * 2 + 3, j + k * 2, j + k * 2 + 3, j + k * 2 + 2)
    }
  }
  p.ball([0, 0.08, 0], [0.16, 0.12, 0.44], ['#3d5a34', '#6c8a4a', 0.4], { n: 8, rings: 4, ao: 0.4 })
  return p.done()
}
// A fallen trunk with rings, moss, small mushrooms and roots
export function log(seed) {
  const p = new Plant(seed)
  const { r } = p
  const bark = (s, k) => ['#4a3425', k % 2 ? '#7a5b40' : '#5d4431', r()]
  const i0 = p.count
  const n = 9
  const rows = [[-1.05, 0.2], [-0.98, 0.25], [-0.3, 0.235], [0.4, 0.24], [0.98, 0.225], [1.02, 0.19]]
  rows.forEach(([z, q], s) => {
    for (let k = 0; k < n; k++) {
      const a = (k / n) * 6.283
      const d = q * (1 + (r() - 0.5) * 0.12)
      const up = Math.sin(a)
      p.point([Math.cos(a) * d, 0.2 + up * d, z], [Math.cos(a), up, 0], up > 0.45 && s < 5 ? ['#4f7a2c', '#8fb748', r()] : bark(s, k), whole, [0.45 + 0.55 * Math.max(0, up * 0.6 + 0.4), 0, 0, up > 0.45 ? 1 : 0])
    }
  })
  for (let s = 0; s < rows.length - 1; s++) for (let k = 0; k < n; k++) {
    const a = i0 + s * n + k
    const b = i0 + s * n + ((k + 1) % n)
    p.index.push(a, a + n, b, b, a + n, b + n)
  }
  // Sawn ends with the rings of the years
  for (const [z, dir] of [[-1.05, -1], [1.02, 1]]) for (let ring = 0; ring < 4; ring++) {
    const j = p.count
    const q = [0.19, 0.145, 0.1, 0.05][ring]
    p.point([0, 0.2, z + dir * ring * 0.002], [0, 0.1, dir], ring % 2 ? '#d9b27c' : '#b98a55')
    for (let k = 0; k <= n; k++) p.point([Math.cos((k / n) * 6.283) * q, 0.2 + Math.sin((k / n) * 6.283) * q, z + dir * ring * 0.002], [0, 0.1, dir], ring % 2 ? '#d9b27c' : '#b98a55')
    for (let k = 0; k < n; k++) p.index.push(j, j + 1 + k, j + 2 + k)
  }
  p.tube([[0.12, 0.3, 0.3, 0.06], [0.34, 0.5, 0.36, 0.035], [0.42, 0.66, 0.34, 0.012]], 5, '#6a4e38')
  for (let i = 0; i < 9; i++) {
    const [z, s] = [-0.8 + r() * 1.5, 0.5 + r() * 0.6]
    const x = -0.16 - r() * 0.05
    p.ball([x, 0.2 + r() * 0.16, z], [0.075 * s, 0.025 * s, 0.085 * s], (v) => (v[1] > 0.1 ? ['#e8a24a', '#c96b2a', r()] : '#f6e2bd'), { n: 7, rings: 3 })
  }
  return p.done()
}
// Reeds: crossed cards with long blades and a few brown cattails
export function reed(seed) {
  const p = new Plant(seed)
  const { r } = p
  for (let i = 0; i < 4; i++) {
    const a = i * 0.8 + r() * 0.3
    p.strip((s) => [[(r() - 0.5) * 0.05, s * 1.5, 0], [Math.sin(a) * 0.5, 0.7, 0.5], 0.42, ['#2f5a34', '#a9b45a', s], 0.35 + s * 0.65, s * s * 1.6], [Math.cos(a), 0, Math.sin(a)], 2, 'halme')
  }
  for (let i = 0; i < 3; i++) {
    const [x, z, h] = [(r() - 0.5) * 0.5, (r() - 0.5) * 0.5, 1.35 + r() * 0.4]
    p.tube([[x, 0, z, 0.012], [x, h, z, 0.008]], 3, '#8a9a50')
    p.tube([[x, h - 0.26, z, 0.01], [x, h - 0.24, z, 0.035], [x, h - 0.04, z, 0.035], [x, h - 0.02, z, 0.008]], 5, '#6b3f22')
  }
  return p.done()
}
