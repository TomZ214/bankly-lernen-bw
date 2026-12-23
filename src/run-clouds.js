import {
  BufferAttribute,
  BufferGeometry,
  Camera,
  HalfFloatType,
  LinearFilter,
  LinearMipmapLinearFilter,
  Mesh,
  NoToneMapping,
  RepeatWrapping,
  Scene,
  Vector3,
  Vector4,
  WebGL3DRenderTarget,
  WebGLRenderTarget,
} from 'three'
import { free } from './run-surface'

// Volumetric clouds. Rays are marched into a panorama, a few tiles per frame. Two finished panoramas are blended while
// the third one is being drawn, so the clouds drift and grow without a visible step and cost next to nothing per frame.
//
// A panorama does not hold colours but what the light does:
//   r = sunlight that reaches the eye, g = skylight, b = distance in km, a = coverage (r, g, b are multiplied with a).
// The colours are mixed while drawing the sky, so they follow the time of day at once.


// One kind of weather per stage. Lengths in km, angles in degrees.
//   form   base, top, cover, size of the noise per km        kind   towers, density, erosion, how much the detail boils
//   clear  no clouds nearer than this in km
//   tone   strength of sunlight, skylight, light from the horizon; haze per km
//   light  direction of the light on the clouds. Without it the sun of the stage is used.
//   shine  forward scattering, share of light from behind, skylight, darkness of the base
const weather = [
  { form: [1.4, 3.9, 0.5, 0.24], kind: [0.8, 22, 0.42, 1], shine: [0.6, 0.25, 1, 0.72], light: [-82, 34], wind: [0.012, 0.006], tone: [0.36, 0.62, 0.04, 0.012], clear: 4.5, seed: 0.13 },
  { form: [1.15, 5.8, 0.62, 0.17], kind: [1, 18, 0.42, 1], shine: [0.6, 0.25, 1, 0.55], light: [62, 38], wind: [0.018, 0.01], tone: [0.44, 0.72, 0.06, 0.018], clear: 9.5, seed: 0.37 },
  { form: [2.4, 3.5, 0.56, 0.24], kind: [0.25, 14, 0.42, 1], shine: [0.7, 0.2, 1, 0.3], light: [-7, -3], wind: [0.015, 0.012], tone: [0.36, 0.62, 0.3, 0.02], clear: 3.4, seed: 0.61 },
  { form: [1.5, 3.1, 0.45, 0.25], kind: [0.5, 14, 0.42, 1], shine: [0.62, 0.25, 1, 0.5], wind: [0.01, 0.008], tone: [0.17, 0.42, 0.0, 0.03], clear: 3.6, seed: 0.29 },
].map((w) => {
  if (!w.light) return w
  const [az, el] = w.light.map((v) => (v * Math.PI) / 180)
  return { ...w, light: new Vector3(Math.sin(az) * Math.cos(el), Math.sin(el), -Math.cos(az) * Math.cos(el)) }
})

// The panorama covers what the camera can see, with more detail in the middle and near the horizon.
export const window3 = /* glsl */ `
const vec2 REACH = vec2(1.9, 1.15), HEART = vec2(1.1, 0.8);
vec2 windowUv(vec3 d) {
  vec2 q = d.xy / max(-d.z, 0.05);
  q.y = max(q.y, 0.0);
  vec2 s = (HEART + REACH) / REACH * q / (HEART + abs(q));
  return clamp(vec2(0.5 + 0.5 * s.x, s.y), 0.001, 0.999);
}
vec3 windowRay(vec2 uv) {
  vec2 s = vec2(uv.x * 2.0 - 1.0, uv.y);
  return normalize(vec3(HEART * s / ((HEART + REACH) / REACH - abs(s)), -1.0));
}
`
const noiseShader = /* glsl */ `
uniform float uSlice, uEdge;
uvec3 mixed(uvec3 v) {
  v = v * 1664525u + 1013904223u;
  v.x += v.y * v.z; v.y += v.z * v.x; v.z += v.x * v.y;
  v ^= v >> 16u;
  v.x += v.y * v.z; v.y += v.z * v.x; v.z += v.x * v.y;
  return v;
}
vec3 rnd(ivec3 c, int f, int salt) {
  c = ((c % f) + f) % f;
  return vec3(mixed(uvec3(c) + uvec3(salt, salt * 7 + 3, salt * 13 + 5))) / 4294967295.0;
}
float cells(vec3 p, int f, int salt) {
  p *= float(f);
  ivec3 i = ivec3(floor(p));
  vec3 r = fract(p);
  float near = 1.0;
  for (int x = -1; x <= 1; x++) for (int y = -1; y <= 1; y++) for (int z = -1; z <= 1; z++) {
    ivec3 o = ivec3(x, y, z);
    vec3 to = vec3(o) + rnd(i + o, f, salt) - r;
    near = min(near, dot(to, to));
  }
  return 1.0 - sqrt(near);
}
float waves(vec3 p, int f, int salt) {
  p *= float(f);
  ivec3 i = ivec3(floor(p));
  vec3 r = fract(p), s = r * r * r * (r * (r * 6.0 - 15.0) + 10.0);
  float v = 0.0;
  for (int x = 0; x <= 1; x++) for (int y = 0; y <= 1; y++) for (int z = 0; z <= 1; z++) {
    ivec3 o = ivec3(x, y, z);
    vec3 g = rnd(i + o, f, salt) * 2.0 - 1.0;
    vec3 w = mix(1.0 - s, s, vec3(o));
    v += dot(g, r - vec3(o)) * w.x * w.y * w.z;
  }
  return v;
}
void main() {
  vec3 p = vec3(gl_FragCoord.xy, uSlice + 0.5) / uEdge;
  float smooth_ = 0.0, a = 1.0, all = 0.0;
  for (int i = 0; i < 5; i++) { smooth_ += waves(p, 3 << i, 40 + i) * a; all += a; a *= 0.55; }
  smooth_ = clamp(smooth_ / all * 1.5 + 0.5, 0.0, 1.0);
  float c1 = cells(p, 4, 1), c2 = cells(p, 9, 2), c3 = cells(p, 18, 3), c4 = cells(p, 32, 4);
  float puffs = c1 * 0.6 + c2 * 0.27 + c3 * 0.13;
  // Smooth waves cut by round cells: the shape of heaped clouds
  float heap = clamp((smooth_ - puffs + 1.0) / (2.0 - puffs), 0.0, 1.0);
  gl_FragColor = vec4(clamp(mix(puffs, heap, 0.62) * 1.5 - 0.32, 0.0, 1.0), smooth_, c2 * 0.62 + c3 * 0.26 + c4 * 0.12, c3 * 0.6 + c4 * 0.4);
}`

const marchShader = /* glsl */ `
uniform sampler3D uNoise;
uniform vec4 uForm, uKind, uShine;
uniform vec3 uLight, uShift;
uniform float uSeed, uBoil, uGrain, uClear;
uniform int uSteps;
float remap(float v, float a, float b) { return clamp((v - a) / (b - a), 0.0, 1.0); }
// x = how much cloud there is, y = how high it towers
vec2 plan(vec2 at) {
  float free = 1.0 - smoothstep(uClear * 0.8, uClear * 1.7 + 0.01, length(at - uShift.xz));
  vec4 a = textureLod(uNoise, vec3(at * 0.031 + uSeed, uSeed), 0.0);
  float v = a.g * 0.62 + a.r * 0.38;
  float c = remap(v - free * 0.42, 0.68 - uForm.z * 0.62, 0.98 - uForm.z * 0.42);
  return vec2(c, mix(1.0, c * c * 0.9 + 0.1, uKind.x));
}
float body(vec3 p, vec2 w, float lod) {
  float h = (p.y - uForm.x) / ((uForm.y - uForm.x) * max(w.y, 0.05));
  if (h < 0.0 || h > 1.0 || w.x < 0.01) return 0.0;
  // Flat base, round top
  float side = smoothstep(0.0, 0.09, h) * (1.0 - smoothstep(0.35, 1.0, h) * 0.85);
  float n = textureLod(uNoise, p * uForm.w + vec3(0.0, uSeed, 0.0), lod).r;
  return remap(n * side, 1.0 - w.x * 0.86, 1.0) * mix(0.55, 1.0, w.x);
}
float carve(float d, vec3 p, float h, float lod) {
  vec4 n = textureLod(uNoise, p * uForm.w * 4.3 + vec3(uBoil, -uBoil * 0.7, uSeed), lod);
  float fine = mix(1.0 - n.b, n.b, clamp(h * 6.0, 0.0, 1.0));
  return remap(d, (1.0 - fine) * uKind.z, 1.0);
}
float lobe(float c, float g) { return (1.0 - g * g) / pow(1.0 + g * g - 2.0 * g * c, 1.5) * 0.25; }
float grain(vec2 p) { return fract(52.9829189 * fract(dot(p, vec2(0.06711056, 0.00583715)))); }

void main() {
  vec3 d = windowRay(gl_FragCoord.xy / uSize);
  float rise = max(d.y, 0.012);
  float from = uForm.x / rise, to = min(uForm.y / rise, from + 15.0);
  gl_FragColor = vec4(0.0);
  if (from > 34.0) return;
  float c = dot(d, uLight);
  float g = uShine.x;
  // Wide light in the depth of a cloud, narrow light at its thin edges
  vec3 glow = vec3(
    lobe(c, g) * (1.0 - uShine.y) + lobe(c, -0.28) * uShine.y,
    lobe(c, g * 0.55) * (1.0 - uShine.y) + lobe(c, -0.2) * uShine.y,
    lobe(c, g * 0.25));
  float stride = (to - from) / float(uSteps);
  float t = from + stride * fract(grain(gl_FragCoord.xy) + uGrain);
  float through = 1.0, sun = 0.0, sky = 0.0, way = 0.0;
  for (int i = 0; i < STEPS; i++) {
    if (i >= uSteps || t > to || through < 0.012) break;
    vec3 p = d * t;
    vec3 q = p + uShift;
    vec2 w = plan(q.xz);
    float lod = clamp(log2(t * 0.09), 0.0, 3.0);
    float thick = body(q, w, lod);
    if (thick > 0.0) {
      float h = clamp((p.y - uForm.x) / ((uForm.y - uForm.x) * w.y), 0.0, 1.0);
      thick = carve(thick, q, h, lod);
      if (thick > 0.004) {
        // Way through the cloud towards the light
        float shade = 0.0, reach = 0.05, last = 0.0;
        for (int k = 0; k < LIGHT; k++) {
          vec3 s = q + uLight * reach;
          float b = body(s, k < 2 ? w : plan(s.xz), lod + float(k) * 0.4);
          if (k < 2 && b > 0.0) b = carve(b, s, h, lod + 1.0);
          shade += b * (reach - last);
          last = reach;
          // Fewer steps reach just as deep, otherwise the clouds of the lower levels would be flat and white.
          reach *= LIGHT > 4 ? 2.1 : LIGHT > 3 ? 2.7 : 4.4;
        }
        shade *= uKind.y;
        float dense = thick * uKind.y;
        float powder = 1.0 - 0.72 * exp(-thick * 9.0 - h * 0.6);
        float lit = (exp(-shade) * glow.x + exp(-shade * 0.42) * glow.y * 0.55 + exp(-shade * 0.16) * glow.z * 0.22) * powder;
        float open = mix(1.0 - uShine.w, 1.0, smoothstep(0.0, 0.85, h)) * (0.4 + 0.6 * exp(-thick * 3.5));
        float left = exp(-dense * stride);
        float part = through * (1.0 - left);
        sun += part * lit;
        sky += part * open;
        way += part * t;
        through *= left;
      }
      t += stride;
    } else t += stride * 1.5;
  }
  float a = 1.0 - through;
  a = clamp((a - 0.02) / 0.965, 0.0, 1.0);
  float keep = a / max(1.0 - through, 0.001);
  gl_FragColor = vec4(sun * 4.0 * keep, sky * keep, way * keep, a);
}`

// Takes the grain out of a finished panorama.
const cleanShader = /* glsl */ `
uniform sampler2D uRaw;
void main() {
  ivec2 at = ivec2(gl_FragCoord.xy), end = textureSize(uRaw, 0) - 1;
  vec4 sum = vec4(0.0);
  for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++)
    sum += texelFetch(uRaw, clamp(at + ivec2(x, y), ivec2(0), end), 0) * float((2 - abs(x)) * (2 - abs(y)));
  gl_FragColor = sum / 16.0;
}`

// Colours of the clouds. "data" is what the panoramas hold, for a view in direction d.
export const cloudColour = /* glsl */ `
uniform sampler2D uFrom, uTo;
uniform sampler3D uNoise;
uniform vec3 uMovedA, uMovedB;
uniform float uBlend, uHeight;
uniform vec4 uTone;
// Follows a cloud from its place now to its place in the panorama. Fine noise sticks to it and frays its edges.
vec4 cloudFrom(sampler2D map, vec3 p) {
  #ifdef CRISP
    vec2 q = p.xy / max(-p.z, 0.05);
    vec4 n = texture(uNoise, vec3(q * 2.7, uTime * 0.006));
    p.xy += (n.br - vec2(0.42, 0.5)) * 0.016 * -p.z;
    vec4 c = textureLod(map, windowUv(p), 0.0);
    float bite = (1.0 - n.a) * 0.5 * (1.0 - c.a);
    float a = clamp((c.a - bite) / (1.0 - bite), 0.0, 1.0);
    c *= a / max(c.a, 0.001);
    float bumps = n.b * 0.6 + n.a * 0.4;
    #if LEVEL > 2
      // Close up the edges dissolve into small curls that turn slowly.
      vec4 m = texture(uNoise, vec3(q * 8.6 + n.rg * 0.12, uTime * 0.011 + 0.4));
      float curl = m.b * 0.55 + m.a * 0.45, soft = 1.0 - a;
      a = clamp((a - (1.0 - curl) * 0.75 * soft) / (1.0 - (1.0 - curl) * 0.75 * soft + 0.0001), 0.0, 1.0);
      bumps = mix(bumps, curl, 0.42);
    #endif
    c.r *= 0.42 + bumps * 1.15;
    c.g *= 0.8 + bumps * 0.4;
    return c;
  #else
    return textureLod(map, windowUv(p), 0.0);
  #endif
}
vec4 cloudData(vec3 d) {
  vec3 p = d * uHeight / max(d.y, 0.045);
  vec4 c = mix(cloudFrom(uFrom, p + uMovedA), cloudFrom(uTo, p + uMovedB), smoothstep(0.0, 1.0, uBlend));
  return c * smoothstep(1.9, 1.45, abs(d.x) / max(-d.z, 0.05)) * smoothstep(1.12, 0.78, d.y / max(-d.z, 0.05)) * smoothstep(0.035, 0.075, d.y);
}
vec4 cloudLight(vec4 data, vec3 d) {
  float a = max(data.a, 0.0001);
  float sun = data.r / a, sky = data.g / a, far = data.b / a;
  sun = sun * sun / (sun + 0.4) * 1.45;
  sun /= 1.0 + sun * 0.18;
  float bright = dot(uSunColor, vec3(0.3, 0.5, 0.2));
  // Thin parts keep the light of the sun, deep parts take its warm tint.
  vec3 hot = mix(uSunColor * uSunColor / max(bright, 0.01), uSunColor, clamp(sun * 1.4, 0.0, 1.0));
  // What is lit fully is almost white, only the flanks stay warm.
  hot = mix(hot, vec3(bright), 0.7 * smoothstep(0.12, 0.7, sun) * smoothstep(0.17, 0.36, uSunDir.y));
  vec3 above = mix(uSkyTop, uSkyMid, 0.45);
  vec3 c = hot * sun * uTone.x + mix(above, vec3(dot(above, vec3(0.3, 0.5, 0.2))), 0.25) * sky * uTone.y + uSkyLow * (1.0 - sky) * uTone.z;
  // Silver lining: thin edges in front of the sun or the moon light up.
  float s = max(dot(d, uSunDir), 0.0);
  s *= s; s *= s;
  c += uSunColor * (0.05 + 0.5 * s * s) * s * (1.0 - data.a) * (1.0 - data.a) * uTone.x * 2.2;
  // Haze in front of distant clouds
  float haze = 1.0 - exp(-max(far - 3.0, 0.0) * uTone.w);
  c = mix(c, skyBase(d), haze);
  return vec4(c * data.a, data.a);
}
`

const levels = [
  { wide: 512, high: 256, steps: 26, light: 3, tiles: [8, 8], rate: 0.25, noise: 48 },
  { wide: 768, high: 384, steps: 40, light: 4, tiles: [8, 16], rate: 1, noise: 96 },
  { wide: 1024, high: 512, steps: 56, light: 5, tiles: [8, 16], rate: 1, noise: 96 },
  { wide: 1536, high: 768, steps: 80, light: 6, tiles: [8, 16], rate: 1, noise: 96 },
]

export class Clouds {
  constructor({ look, renderer, calm }) {
    Object.assign(this, { look, renderer, calm })
    this.camera = new Camera()
    this.scene = new Scene()
    // One triangle that covers the whole picture
    this.sheet = new BufferGeometry()
    this.sheet.setAttribute('position', new BufferAttribute(new Float32Array([-1, -1, 0, 3, -1, 0, -1, 3, 0]), 3))
    this.quad = new Mesh(this.sheet, null)
    this.quad.frustumCulled = false
    this.scene.add(this.quad)
    this.shift = new Vector3(3.1, 0, -5.7)
    this.boil = 0
    this.pictures = []
    this.fade = 1
    this.done = 0
    this.due = 0
    // Read by the sky: two panoramas, how far the clouds have moved since each of them, and the blend
    this.u = {
      uFrom: { value: null },
      uTo: { value: null },
      uMovedA: { value: new Vector3() },
      uMovedB: { value: new Vector3() },
      uBlend: { value: 1 },
      uHeight: { value: 2 },
      uNoise: { value: null },
      uTone: { value: new Vector4(1, 1, 0.2, 0.03) },
    }
  }
  pass(fragmentShader, uniforms, defines) {
    return free(this.look, { uniforms, defines: defines || {}, depthTest: false, depthWrite: false, toneMapped: false, vertexShader: 'void main() { gl_Position = vec4(position.xy, 0.0, 1.0); }', fragmentShader })
  }
  draw(material, target, slice = 0) {
    const { renderer } = this
    const { autoClear, toneMapping } = renderer
    const before = renderer.getRenderTarget()
    renderer.autoClear = false
    renderer.toneMapping = NoToneMapping
    this.quad.material = material
    renderer.setRenderTarget(target, slice)
    renderer.render(this.scene, this.camera)
    renderer.setRenderTarget(before)
    renderer.autoClear = autoClear
    renderer.toneMapping = toneMapping
  }
  // Noise in a cube that repeats in all directions. The graphics chip draws it slice by slice, nothing is read back.
  noise(size) {
    if (this.cube?.width >= size) return
    this.cube?.dispose()
    const cube = (this.cube = new WebGL3DRenderTarget(size, size, size, { depthBuffer: false, generateMipmaps: true, minFilter: LinearMipmapLinearFilter, magFilter: LinearFilter, wrapS: RepeatWrapping, wrapT: RepeatWrapping }))
    const { texture } = cube
    texture.wrapR = RepeatWrapping
    texture.mipmapsAutoUpdate = false
    const material = this.pass(noiseShader, { uSlice: { value: 0 }, uEdge: { value: size } })
    for (let z = 0; z < size; z++) {
      material.uniforms.uSlice.value = z
      texture.mipmapsAutoUpdate = z === size - 1
      this.draw(material, cube, z)
    }
    material.dispose()
    this.u.uNoise.value = texture
  }
  quality(level) {
    if (this.level === level) return
    this.level = level
    const { wide, high, steps, light, noise } = (this.set = levels[level])
    this.noise(noise)
    // What is in the sky stays there until the first picture of the new size is ready.
    const shown = this.pictures[1]?.stage >= 0 && !this.empty ? this.pictures[1] : null
    this.clear(shown)
    const target = () => new WebGLRenderTarget(wide, high, { type: HalfFloatType, depthBuffer: false })
    this.raw = target()
    this.clean = this.pass(cleanShader, { uRaw: { value: this.raw.texture } })
    this.pictures = Array.from({ length: 3 }, () => ({ target: target(), shift: new Vector3(), stage: -1, draft: null }))
    this.march = this.pass(
      'uniform vec2 uSize;\n' + window3 + marchShader,
      {
        uNoise: this.u.uNoise,
        uSize: { value: { x: wide, y: high } },
        uForm: { value: new Vector4() },
        uKind: { value: new Vector4() },
        uShine: { value: new Vector4() },
        uLight: { value: new Vector3() },
        uShift: { value: new Vector3() },
        uSeed: { value: 0 },
        uClear: { value: 0 },
        uBoil: { value: 0 },
        uGrain: { value: 0 },
        uSteps: { value: steps },
      },
      { STEPS: steps, LIGHT: light },
    )
    this.fade = 1
    this.done = -1
    this.due = 0
    this.empty = !shown
    if (!shown) return
    const [, b] = this.pictures
    b.draft = shown.draft || shown.target
    b.shift.copy(shown.shift)
    b.stage = shown.stage
  }
  // Prepares a new panorama for the current weather.
  begin(picture) {
    const w = weather[this.look.stage]
    const u = this.march.uniforms
    u.uForm.value.fromArray(w.form)
    u.uKind.value.fromArray(w.kind)
    u.uShine.value.fromArray(w.shine)
    u.uLight.value.copy(w.light || this.look.goal.dir)
    u.uSeed.value = w.seed
    u.uClear.value = w.clear
    u.uBoil.value = this.boil
    u.uGrain.value = (u.uGrain.value + 0.618034) % 1
    u.uShift.value.copy(this.shift)
    picture.shift.copy(this.shift)
    picture.stage = this.look.stage
    this.done = 0
  }
  // Draws one part of a panorama.
  tile(picture, i) {
    const { raw } = this
    const [nx, ny] = this.set.tiles
    const w = raw.width / nx
    const h = raw.height / ny
    raw.scissorTest = true
    raw.scissor.set((i % nx) * w, Math.floor(i / nx) * h, w, h)
    this.draw(this.march, raw)
    if (i === nx * ny - 1) this.draw(this.clean, picture.target)
  }
  // The very first picture has to be complete at once. It is small and coarse, the next one takes its place soon.
  sketch(picture) {
    const { wide, high, steps } = this.set
    const target = () => new WebGLRenderTarget(wide / 2, high / 2, { type: HalfFloatType, depthBuffer: false })
    const raw = target()
    const { uSize, uSteps } = this.march.uniforms
    this.begin(picture)
    picture.draft?.dispose()
    picture.draft = target()
    uSize.value = { x: wide / 2, y: high / 2 }
    uSteps.value = Math.round(steps * 0.6)
    this.draw(this.march, raw)
    uSize.value = { x: wide, y: high }
    uSteps.value = steps
    const { uRaw } = this.clean.uniforms
    uRaw.value = raw.texture
    this.draw(this.clean, picture.draft)
    uRaw.value = this.raw.texture
    raw.dispose()
  }
  frame(dt, travel) {
    const { look, u, set } = this
    const w = weather[look.stage]
    const slow = this.calm ? 0.2 : 1
    // The clouds come closer with every step of the run, faster than real ones would.
    const way = this.last === undefined || Math.abs(travel - this.last) > 40 ? 0 : travel - this.last
    this.last = travel
    this.shift.x += w.wind[0] * 2.5 * dt * slow
    this.shift.z -= (w.wind[1] * 2.5 * dt + way * 0.007) * slow
    this.boil += dt * 0.016 * slow
    const all = set.tiles[0] * set.tiles[1]
    let [a, b, c] = this.pictures
    // A new run in the same place keeps its clouds.
    const first = this.empty || (look.jumped && b.stage !== look.stage)
    if (first) {
      this.shift.z = -5.7 - travel * 0.007
      this.sketch(b)
      this.empty = false
      this.fade = 1
      this.done = -1
    }
    look.jumped = false
    this.fade = Math.min(1, this.fade + dt / (this.calm ? 5 : 2.2))
    const changing = b.stage !== look.stage || !!b.draft
    if (this.done < 0 || c.stage !== look.stage) this.begin(c)
    for (this.due += changing ? 4 : set.rate; this.due >= 1 && this.done < all; this.due--) this.tile(c, this.done++)
    this.due = Math.min(this.due, 1)
    if (this.done >= all && this.fade >= 1) {
      this.pictures.push(this.pictures.shift())
      ;[a, b, c] = this.pictures
      this.fade = 0
      this.done = -1
      // Sketches are needed until they have faded out completely.
      c.draft?.dispose()
      c.draft = null
    }
    u.uFrom.value = (a.draft || a.target).texture
    u.uTo.value = (b.draft || b.target).texture
    u.uMovedA.value.subVectors(this.shift, a.shift)
    u.uMovedB.value.subVectors(this.shift, b.shift)
    u.uBlend.value = this.fade
    const k = first ? 1 : Math.min(1, dt * 0.6)
    w.tone.forEach((v, i) => u.uTone.value.setComponent(i, u.uTone.value.getComponent(i) + (v - u.uTone.value.getComponent(i)) * k))
    u.uHeight.value += (w.form[0] * 0.65 + w.form[1] * 0.35 - u.uHeight.value) * k
  }
  clear(keep) {
    for (const p of this.pictures) for (const t of [p.target, p.draft]) if (!keep || t !== (keep.draft || keep.target)) t?.dispose()
    this.raw?.dispose()
    this.clean?.dispose()
    this.march?.dispose()
  }
  dispose() {
    this.clear()
    this.sheet.dispose()
    this.cube?.dispose()
  }
}
