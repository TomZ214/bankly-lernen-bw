import { BufferAttribute, BufferGeometry, Color, HalfFloatType, LinearFilter, LinearMipmapLinearFilter, Matrix4, NearestFilter, PlaneGeometry, RepeatWrapping, RGFormat, Vector2, Vector3, Vector4, WebGLRenderTarget } from 'three'
import { bake, baker } from './run-bake'
import { LANE } from './run-course'
import { lookAt } from './run-look'
import { route } from './run-route'
import { meadow } from './run-grass'
import { hill } from './run-nature'
import { wind } from './run-plants'
import { AHEAD, Row, TILE } from './run-row'
import { solid } from './run-surface'
import { Trace, traced } from './run-trace'
import { lake, Mirror, mirrored } from './run-water'

const m4 = new Matrix4()
const first = new Color('#fff')
const other = new Color('#000')

// One kind of stone per stage. The picture holds height and tone, the colours come from here.
// depth: how deep the joints are in metres, grain: roughness of the surface, moss: how much grows in the joints,
// more: tram rails, manhole covers, tracks of earth, flowers in the joints
const stones = [
  { map: 'reihen', dark: '#8a7f82', mid: '#a89c98', light: '#c9bcb0', joint: '#77696a', moss: '#5f8a2e', mossy: 0.1, depth: 0.028, grain: 0.1, shine: 0.56, size: 0.85, more: [0, 0, 0, 0.4] },
  { map: 'reihen', dark: '#717a88', mid: '#8d96a1', light: '#adb5bd', joint: '#5f6671', moss: '#46603a', mossy: 0.08, depth: 0.03, grain: 0.15, shine: 0.5, size: 0.8, more: [1, 1, 0, 0.1] },
  { map: 'reihen', dark: '#a87c58', mid: '#cfa679', light: '#efd3a4', joint: '#8a6650', moss: '#a08a4e', mossy: 0.15, depth: 0.035, grain: 0.2, shine: 0.66, more: [0, 0.7, 0, 0.35] },
  { map: 'platten', dark: '#5b6680', mid: '#7f8ba6', light: '#aab6cc', joint: '#4a5270', moss: '#4f7a62', mossy: 0.15, depth: 0.035, grain: 0.2, shine: 0.45, more: [0, 0.8, 0, 0.5] },
]

// Pavements are paler than the road, so that the way stays easy to see.
const walks = [
  { map: 'platten', dark: '#b39c86', mid: '#d3bca2', light: '#eedcc2', joint: '#86705f', moss: '#5f8a2e', mossy: 0.12, depth: 0.02, grain: 0.25, shine: 0.7, size: 0.9, green: 1 },
  { map: 'platten', dark: '#93a0ab', mid: '#b4bfc8', light: '#d5dde2', joint: '#58636d', moss: '#5b7a4a', mossy: 0.05, depth: 0.02, grain: 0.3, shine: 0.55, size: 0.8, green: 0.25 },
  { map: 'bogen', dark: '#b9957a', mid: '#d8b896', light: '#f1d9b4', joint: '#7a5c48', moss: '#a08a4e', mossy: 0.1, depth: 0.025, grain: 0.35, shine: 0.7, size: 1.1, green: 0.3 },
  { map: 'reihen', dark: '#7f88a8', mid: '#a0a9c6', light: '#c5cce0', joint: '#4a5270', moss: '#4f7a62', mossy: 0.25, depth: 0.025, grain: 0.4, shine: 0.55, size: 0.75, green: 0.6 },
]

// Turns height and tone into the picture for the shader: normal (rg), height (b), tone (a), with fine grain added.
class Oven {
  constructor(renderer) {
    this.renderer = renderer
    this.copy = baker('uniform sampler2D map; uniform float lod; void main() { gl_FragColor = textureLod(map, at, lod); }', { map: { value: null }, lod: { value: 0 } })
    // First the grain, then the slopes. So the grain is only worked out once for each point.
    this.rough = baker(
      `uniform sampler2D map; uniform float grit;
        float hash(vec2 p) { p = fract(p * vec2(0.1031, 0.1130)); p += dot(p, p.yx + 33.33); return fract((p.x + p.y) * p.x * 17.3); }
        float grain(vec2 p, float n) {
          vec2 i = floor(p * n), f = fract(p * n); f = f * f * (3.0 - 2.0 * f);
          vec2 j = mod(i + 1.0, n); i = mod(i, n);
          return mix(mix(hash(i), hash(vec2(j.x, i.y)), f.x), mix(hash(vec2(i.x, j.y)), hash(j), f.x), f.y);
        }
        // Smooth curve through the points of the drawn picture, so that it can be enlarged without steps (cubic B-spline)
        vec4 round0(vec2 uv) {
          vec2 size = vec2(textureSize(map, 0)), p = uv * size - 0.5, f = fract(p), i = p - f;
          vec2 f2 = f * f, f3 = f2 * f, w0 = (1.0 - f) * (1.0 - f) * (1.0 - f) / 6.0, w1 = (4.0 - 6.0 * f2 + 3.0 * f3) / 6.0, w3 = f3 / 6.0, w2 = 1.0 - w0 - w1 - w3;
          vec2 a = w0 + w1, b = w2 + w3, lo = (i - 0.5 + w1 / a) / size, hi = (i + 1.5 + w3 / b) / size;
          return mix(mix(textureLod(map, hi, 0.0), textureLod(map, vec2(lo.x, hi.y), 0.0), a.x), mix(textureLod(map, vec2(hi.x, lo.y), 0.0), textureLod(map, lo, 0.0), a.x), a.y);
        }
        void main() {
          vec2 t = round0(at).gr;
          float g = grain(at, 128.0) * 0.4 + grain(at, 256.0) * 0.3 + grain(at, 512.0) * 0.18 + grain(at, 1024.0) * 0.12;
          float pit = smoothstep(0.66, 0.8, grain(at + 0.37, 160.0) * 0.7 + grain(at, 420.0) * 0.3);
          // Now and then a crack or a layer runs through a stone.
          float vein = 1.0 - smoothstep(0.0, 0.035, abs(grain(at + 0.13, 24.0) * 0.6 + grain(at + 0.29, 64.0) * 0.3 + grain(at, 160.0) * 0.1 - 0.5));
          vein *= smoothstep(0.5, 0.7, grain(at + 0.7, 9.0));
          t.x += ((g - 0.5) * 0.2 - pit * 0.12 - vein * 0.08) * grit * smoothstep(0.3, 0.6, t.x);
          // Crystals and dust in the stone, sand in the joints
          float spark = grain(at + 0.61, 1024.0), stone = smoothstep(0.3, 0.6, t.x);
          t.x += (spark - 0.5) * mix(0.07, 0.05 * grit, stone);
          float stain = grain(at + 0.43, 20.0) * 0.6 + grain(at + 0.17, 48.0) * 0.4;
          t.y += (g - 0.5) * 0.75 + (stain - 0.5) * 0.4 - pit * 0.25 - vein * 0.22 + (smoothstep(0.7, 0.95, spark) * 0.4 - smoothstep(0.3, 0.05, spark) * 0.35) * stone;
          gl_FragColor = vec4(t, 0.0, 1.0);
        }`,
      { map: { value: null }, grit: { value: 0 } },
    )
    this.slope = baker(
      `uniform sampler2D map; uniform vec2 relief; uniform vec3 from; // 1 / size, sharpness, original picture (tone in r)
        vec2 dot_(float x, float y) { vec2 c = textureLod(map, at + vec2(x, y) * from.x, from.y).rg; return from.z > 0.5 ? c.gr : c; }
        void main() {
          vec2 c = dot_(0.0, 0.0);
          float nw = dot_(-1.0, 1.0).r, ne = dot_(1.0, 1.0).r, sw = dot_(-1.0, -1.0).r, se = dot_(1.0, -1.0).r;
          float l = dot_(-1.0, 0.0).r * 2.0 + nw + sw, r = dot_(1.0, 0.0).r * 2.0 + ne + se;
          float d = dot_(0.0, -1.0).r * 2.0 + sw + se, u = dot_(0.0, 1.0).r * 2.0 + nw + ne;
          vec3 n = normalize(vec3((l - r) * relief.x, (d - u) * relief.y, 8.0));
          gl_FragColor = vec4(n.xy * 0.5 + 0.5, clamp(c.x, 0.0, 1.0), clamp(c.y, 0.0, 1.0));
        }`,
      { map: { value: null }, relief: { value: new Vector2() }, from: { value: new Vector3() } },
    )
  }
  // w and l: size of the picture in metres, size: in pixels. The grain of a large picture is a lot of work at once, so it
  // can be done in strips. Returns the picture after the last one.
  bake(map, w, l, depth, grain, size, strip = 0, strips = 1) {
    // The economical level does without the grain.
    const fine = size > 512
    const { slope, rough } = this
    if (fine) {
      if (this.half?.width !== size) this.rest()
      this.half ??= new WebGLRenderTarget(size, size, { format: RGFormat, type: HalfFloatType, minFilter: NearestFilter, magFilter: NearestFilter, wrapS: RepeatWrapping, wrapT: RepeatWrapping, depthBuffer: false })
      rough.uniforms.map.value = map
      rough.uniforms.grit.value = grain
      const high = size / strips
      this.half.scissorTest = strips > 1
      this.half.scissor.set(0, strip * high, size, high)
      bake(this.renderer, rough, this.half)
    }
    if (strip < strips - 1) return null
    const to = this.target(size)
    slope.uniforms.map.value = fine ? this.half.texture : map
    slope.uniforms.from.value.set(1 / size, fine ? 0 : Math.max(0, Math.log2(map.image.width / size)), fine ? 0 : 1)
    slope.uniforms.relief.value.set((depth * size) / w, (depth * size) / l)
    bake(this.renderer, slope, to)
    return to
  }
  // A smaller copy of a finished picture: its own small copies hold the right slopes.
  shrink(from, size) {
    const to = this.target(size)
    this.copy.uniforms.map.value = from.texture
    this.copy.uniforms.lod.value = Math.log2(from.width / size)
    bake(this.renderer, this.copy, to)
    return to
  }
  target(size) {
    return new WebGLRenderTarget(size, size, { minFilter: LinearMipmapLinearFilter, magFilter: LinearFilter, wrapS: RepeatWrapping, wrapT: RepeatWrapping, generateMipmaps: true, depthBuffer: false, anisotropy: size > 512 ? 8 : 2 })
  }
  rest() {
    this.half?.dispose()
    this.half = null
  }
  dispose() {
    this.rest()
    this.copy.dispose()
    this.rough.dispose()
    this.slope.dispose()
  }
}

// Ground of the meadow: tufts, patches of earth and the wind running over it
const grown = /* glsl */ `
  float blow = gust(vWorld.xz);
  float dist = distance(vWorld, uEye);
  float tuft = noise2(vWorld.xz * vec2(9.0, 5.0)) * 0.6 + noise2(vWorld.xz * vec2(23.0, 13.0)) * 0.4;
  float near = smoothstep(45.0, 12.0, dist);
  vec3 field = meadow(diffuseColor.rgb, vWorld.xz) * mix(1.0, 0.62 + 0.62 * tuft, near) * (1.0 + 0.3 * blow);
  // Bare earth and needles
  float bare = smoothstep(0.52, 0.75, noise2(vWorld.xz * 0.35 + 4.0) * 0.7 + tuft * 0.35) * near;
  diffuseColor.rgb = mix(field, mix(vec3(0.16, 0.085, 0.04), vec3(0.3, 0.17, 0.08), tuft), bare * 0.7);
`

// DETAIL 0: flat stones. 1: puddles. 2 and 3: real depth with shadows in the joints and a true mirror.
const head = 'attribute vec2 _way; varying vec4 vWay;'
const place = `vWay = vec4(_way, (place * vec4(1.0, 0.0, 0.0, 0.0)).x, normal.y);`
const headFragment = /* glsl */ `
varying vec4 vWay;
uniform sampler2D uStone;
uniform vec4 uSize; // 1 / width, 1 / length, depth, moss
uniform vec4 uKind; // shine, lantern light, meadow creeping in, place of the lanterns on the right
uniform vec4 uMore; // see "more" above
uniform float uPixel; // size of a pixel at a distance of one metre
uniform vec3 uDark, uMid, uLight, uJoint, uMoss;
${mirrored}
#if DETAIL > 1
${traced}
#endif
`
const color = /* glsl */ `
  vec3 ray = vWorld - uEye;
  float far = length(ray);
  ray /= far;
  vec2 at = vWay.xy * uSize.xy;
  vec2 gx = dFdx(at), gy = dFdy(at);
  float own = 1.0;
  float side = sign(vWay.z);
  #if DETAIL > 1
  float close = 1.0 - smoothstep(12.0, 18.0, far);
  if (close > 0.0 && vWay.w > 0.5) {
    // The size of a pixel comes from the distance: derivatives are the same for four pixels, which shows as steps.
    float dots = float(textureSize(uStone, 0).x);
    float lod = max(0.0, log2(far * uPixel * dots * uSize.x / sqrt(max(-ray.y, 0.12))) - 1.0);
    vec2 down = ray.xz * side / max(-ray.y, 0.22) * uSize.z * close * uSize.xy;
    float layer = 1.0, before = 1.0, h = textureLod(uStone, at, lod).b, last = h;
    for (int i = 0; i < STEPS; i++) {
      if (h >= layer) break;
      last = h; before = layer;
      layer -= 1.0 / float(STEPS);
      h = textureLod(uStone, at + down * (1.0 - layer), lod).b;
    }
    // Halve the last step a few times, otherwise every edge has stairs.
    for (int i = 0; i < 4; i++) {
      float mid = (before + layer) * 0.5, m = textureLod(uStone, at + down * (1.0 - mid), lod).b;
      if (m >= mid) { layer = mid; h = m; } else { before = mid; last = m; }
    }
    float over = before - last;
    layer = mix(before, layer, clamp(over / max(over + h - layer, 0.0001), 0.0, 1.0));
    at += down * (1.0 - layer);
    // Does the neighbouring stone stand in the sun?
    vec3 sun = uSunDir;
    vec2 up = sun.xz * side / max(sun.y, 0.42 * length(sun.xz)) * uSize.z * close * uSize.xy * (1.0 - layer);
    float block = 0.0;
    for (int i = 1; i <= SHADE; i++) {
      float t = float(i) / float(SHADE + 1);
      block = max(block, (textureLod(uStone, at + up * t, lod).b - mix(layer, 1.0, t)) * (1.0 - t * 0.6));
    }
    own = 1.0 - clamp(block * 5.0, 0.0, 1.0) * close;
  }
  #endif
  vec4 stone = textureGrad(uStone, at, gx, gy);
  float high = stone.b;
  float wide = noise2(vWorld.xz * vec2(0.42, 0.27));
  float fine = noise2(vWorld.xz * 1.9 + 7.0);
  // Three tones of stone, darker towards the joints
  vec3 rock = mix(mix(uDark, uMid, smoothstep(0.05, 0.5, stone.a)), uLight, smoothstep(0.45, 1.0, stone.a));
  rock *= 0.78 + 0.3 * wide;
  // Some stones come from another quarry: a little redder or bluer than their neighbours.
  rock *= mix(vec3(1.09, 0.99, 0.9), vec3(0.93, 1.0, 1.1), smoothstep(0.25, 0.75, fine));
  float top = smoothstep(0.22, 0.5, high);
  vec3 base = mix(uJoint, rock, top);
  float grown = smoothstep(0.0, 0.3, uSize.w * (wide * 0.75 + fine * 0.45) + 0.12 - high * 0.72 + MOSS);
  base = mix(base, uMoss * (0.55 + 0.75 * fine), grown * 0.9);
  float paint = 0.0;
  LINES
  base *= mix(0.84, 1.05, smoothstep(0.1, 0.85, high));
  float steel = 0.0;
  #if DETAIL > 1
    EXTRAS
  #endif
  // Water collects in the joints first and then drowns whole stones.
  // In the dry stages puddles are shallow: a soft shore, and the stones below shine through. A smooth mirror without
  // anything in it would look like a blue sticker.
  float pool = 0.0, wet = uAir.w, thin = smoothstep(0.3, 0.15, wet);
  #if DETAIL > 0
    float dent = noise2(vWorld.xz * vec2(0.5, 0.3) + 3.7) * 0.72 + noise2(vWorld.xz * vec2(1.5, 1.1)) * 0.28;
    float level = (dent - 0.78 + wet * 0.34 + (TRACK) * 0.05) * 5.5;
    pool = smoothstep(0.0, 0.07 + 0.25 * thin, level - high * 0.55 - 0.35) * smoothstep(0.02, 0.1, wet) * POOLS;
    // Far ahead a puddle is only a dark speck that looks like dirt.
    pool *= smoothstep(38.0, 16.0, far);
  #else
    pool = wet * smoothstep(0.42, 0.7, wide) * 0.6 * POOLS;
  #endif
  float damp = clamp(wet * 1.1 + smoothstep(-0.9, 0.2, pool), 0.0, 1.0) * max(DAMP, pool) * smoothstep(0.05, 0.4, wet);
  base *= mix(vec3(1.0), vec3(0.5, 0.53, 0.58), damp * (1.0 - paint * 0.9));
  base = mix(base, base * mix(vec3(0.4, 0.46, 0.5), vec3(0.95, 0.97, 0.98), thin), pool);
  diffuseColor.rgb = base;
`
const shade = /* glsl */ `
  roughnessFactor = mix(mix(0.95, uKind.x, top * (1.0 - grown)), mix(0.6, 0.45, stone.a), damp * (1.0 - paint * 0.8) * (1.0 - grown * 0.7));
  roughnessFactor = mix(roughnessFactor, 0.34, abs(steel));
  metalnessFactor = max(metalnessFactor, max(steel, 0.0) * 0.85);
  roughnessFactor = mix(roughnessFactor, 0.06 + 0.22 * thin, pool);
`
// What makes every stretch of the road different. The places come from the position, so nothing repeats in sight.
const extras = /* glsl */ `
  float px = far * 0.0014 + 0.002;
  vec2 road0 = vec2(vWorld.x, -vWorld.z);
  // Fine noise needs small numbers, otherwise the chip runs out of digits far from the start.
  vec2 near0 = vec2(vWorld.x, vWay.y + 7.0);
  if (uMore.z > 0.0) {
    // Worn down: two tracks of cart wheels filled with earth, dry needles and small stones
    float worn = smoothstep(0.5, 0.86, noise2(road0 * vec2(0.55, 0.13) + 11.0) * 0.75 + fine * 0.25 + 0.22 * exp(-2.25 * (abs(vWorld.x) - 1.5) * (abs(vWorld.x) - 1.5)));
    if (worn * 1.35 - high * 0.86 > 0.019) {
    vec2 turned0 = mat2(0.8, 0.6, -0.6, 0.8) * near0;
    float grit0 = noise2(turned0 * 26.0) * 0.45 + noise2(near0 * 11.0) * 0.35 + noise2(turned0.yx * 57.0) * 0.2;
    // Pebbles
    float stone0 = 0.0;
    #if DETAIL > 2
    vec2 g0 = turned0 * 9.0, i0 = floor(g0);
    float p1 = hash21(i0), d0 = length(fract(g0) - 0.5 - (vec2(p1, fract(p1 * 13.0)) - 0.5) * 0.5) - 0.1 - 0.16 * fract(p1 * 29.0);
    stone0 = smoothstep(0.05, -0.03, d0) * step(0.62, p1) * smoothstep(24.0, 10.0, far);
    #endif
    float cover0 = smoothstep(0.1, 0.32, worn * 1.35 - high * 0.86 + (grit0 - 0.5) * 0.16);
    vec3 soil0 = mix(vec3(0.27, 0.17, 0.09), vec3(0.45, 0.31, 0.185), smoothstep(0.2, 0.8, grit0) * 0.7 + wide * 0.3);
    #if DETAIL > 2
    soil0 = mix(soil0 * (1.0 - 0.45 * smoothstep(0.16, 0.0, d0) * step(0.62, p1)), mix(uMid, uLight, fract(p1 * 7.0)) * 0.85, stone0);
    #endif
    base = mix(base, soil0, cover0 * 0.94);
    vec2 crumbs = (vec2(noise2(turned0 * 61.0), noise2(turned0.yx * 57.0 + 9.0)) - 0.5) * 0.16 * smoothstep(16.0, 6.0, far);
    #if DETAIL > 2
    crumbs = mix(crumbs, (fract(g0) - 0.5 - (vec2(p1, fract(p1 * 13.0)) - 0.5) * 0.5) * mat2(0.8, 0.6, -0.6, 0.8) * 1.5, stone0);
    #endif
    stone.rg = mix(stone.rg, vec2(0.5) + (stone.rg - 0.5) * 0.5 + crumbs, cover0);
    own = mix(own, 1.0, cover0 * 0.7); grown *= 1.0 - cover0; high = mix(high, max(high, 0.5), cover0); paint *= 1.0 - cover0 * 0.8;
    }
  }
  #if DETAIL > 2
  // Cast iron covers with a ring of bars and a rose in the middle
  float n1 = floor(road0.y / 17.0), pick0 = hash21(vec2(n1, 3.1));
  vec2 c0 = road0 - vec2((floor(pick0 * 3.0) - 1.0) * 2.3 + (hash21(vec2(n1, 8.8)) - 0.5) * 0.8, (n1 + 0.2 + 0.6 * hash21(vec2(n1, 6.4))) * 17.0);
  float r0 = max(length(c0), 0.001);
  if (r0 < 0.52 && uMore.y > hash21(vec2(n1, 2.2))) {
    float a0 = atan(c0.y, c0.x), lid0 = smoothstep(px, -px, r0 - 0.36), frame0 = smoothstep(px, -px, r0 - 0.44);
    float soft0 = px * 3.0 + 0.012;
    float bars = smoothstep(-soft0 / r0 * 0.3, soft0 / r0 * 0.3, cos(a0 * 24.0) * 0.05) * smoothstep(0.32 + soft0, 0.32, r0) * smoothstep(0.2 - soft0, 0.2, r0);
    float rose = smoothstep(soft0, -soft0, r0 - 0.11 - 0.05 * cos(a0 * 5.0)) * smoothstep(-soft0, soft0, r0 - 0.035);
    float ring0 = smoothstep(0.012 + soft0, 0.012, abs(r0 - 0.178)) + smoothstep(0.012 + soft0, 0.012, abs(r0 - 0.34));
    float raised = clamp(bars + rose + ring0, 0.0, 1.0);
    vec3 iron0 = mix(vec3(0.07, 0.07, 0.075), vec3(0.3, 0.29, 0.28), raised) * (0.8 + 0.4 * fine);
    base = mix(base, mix(uJoint * 0.9, uMid * 0.8, 0.5 + 0.5 * fine), frame0);
    base = mix(base, iron0 * smoothstep(0.0, 0.018, abs(r0 - 0.363)), lid0);
    stone.rg = mix(stone.rg, vec2(0.5) + vec2(raised - 0.5) * 0.04, frame0);
    high = mix(high, 0.5 + 0.2 * raised, frame0); own = mix(own, 1.0, frame0); paint *= 1.0 - frame0; grown *= 1.0 - frame0;
    steel = max(steel, lid0 * (0.35 + 0.5 * raised));
  }
  #endif
  // Tram rails: a polished head, a groove beside it, both set in a strip of tar
  if (uMore.x > 0.5) {
    float to = abs(mod(vWorld.x + 1.15, 2.3) - 1.15) - 0.5, wide0 = max(px, 0.004);
    float bed = smoothstep(0.012 + wide0, -wide0, abs(to) - 0.1);
    base = mix(base, uJoint * (0.75 + 0.5 * fine), bed * 0.9);
    stone.rg = mix(stone.rg, vec2(0.5), bed); high = mix(high, 0.55, bed); own = mix(own, 1.0, bed); grown *= 1.0 - bed;
    float rail = smoothstep(wide0, -wide0, abs(to - 0.012) - 0.034) * min(1.0, 0.05 / wide0);
    float groove = smoothstep(wide0, -wide0, abs(to + 0.045) - 0.02) * min(1.0, 0.03 / wide0);
    base = mix(base * (1.0 - groove * 0.85), vec3(0.95, 0.96, 0.98) * (0.8 + 0.3 * noise2(vec2(to * 400.0, near0.y * 0.8))), rail);
    high = mix(high, 1.0, rail);
    steel = max(steel, rail * 0.6);
  }
  #if DETAIL > 2
  // Daisies and clover in the joints
  if (far < 20.0 && uMore.w > 0.0) {
    vec2 g = near0 * 3.1, id0 = floor(g);
    float r1 = hash21(id0 + 3.0 + floor(road0.y / 12.0));
    if (r1 > 1.0 - 0.2 * uMore.w * smoothstep(0.3, 0.7, wide)) {
      vec2 o = fract(g) - 0.5 - (vec2(hash21(id0 + 9.0), hash21(id0 + 17.0)) - 0.5) * 0.45;
      float r2 = length(o), a1 = atan(o.y, o.x) + r1 * 60.0;
      float leaf0 = smoothstep(0.03, 0.0, r2 - 0.21 - 0.05 * cos(a1 * 3.0)), bloom = smoothstep(0.02, 0.0, r2 - 0.125 - 0.03 * cos(a1 * 8.0));
      vec3 kind0 = fract(r1 * 91.0) < 0.6 ? vec3(0.96, 0.95, 0.9) : fract(r1 * 91.0) < 0.8 ? vec3(0.95, 0.72, 0.12) : vec3(0.72, 0.42, 0.9);
      float see0 = smoothstep(20.0, 14.0, far);
      base = mix(base, uMoss * (0.8 + 0.5 * fine), leaf0 * see0);
      base = mix(base, mix(kind0, vec3(0.95, 0.65, 0.08), smoothstep(0.055, 0.03, r2)), bloom * see0);
      grown = max(grown, leaf0 * see0);
      high = mix(high, 0.9, leaf0 * see0);
    }
  }
  #endif
`
const relief = /* glsl */ `
  vec2 tilt = (stone.rg * 2.0 - 1.0) * mix(1.0, 0.25, smoothstep(8.0, 32.0, far) * max(0.35, damp));
  vec2 wave = vec2(0.0);
  float crest = 0.0;
  #if DETAIL > 0
    // Tiny ripples from the wind, rings from the last drops
    wave = vec2(sin(vWorld.x * 9.0 + vWorld.z * 5.0 + uTime * 2.1) + sin(vWorld.x * -6.0 + vWorld.z * 11.0 - uTime * 2.7), sin(vWorld.z * 8.0 - vWorld.x * 3.0 + uTime * 1.9) + sin(vWorld.z * 13.0 + uTime * 3.3)) * 0.006 * smoothstep(30.0, 8.0, far);
    #if DETAIL > 1
    if (pool > 0.02 && far < 22.0) {
      vec2 cell = vWorld.xz * 0.8, id = floor(cell), in0 = fract(cell) - 0.5;
      float when = uTime * 0.55 + hash21(id) * 9.0;
      vec2 off = in0 - (vec2(hash21(id + floor(when) * 3.7), hash21(id.yx + floor(when) * 1.3)) - 0.5) * 0.5;
      float r = length(off), t = fract(when) * 0.62;
      wave += off / max(r, 0.01) * sin((r - t) * 62.0) * smoothstep(0.07, 0.0, abs(r - t)) * (1.0 - t / 0.62) * 0.1;
      // Rings around Fino's feet
      // A soft limit: cut off hard, the steep parts became flat plates.
      vec2 trod = rippled(vWorld.xz) * 4.0;
      trod /= 1.0 + 1.2 * length(trod);
      crest = length(trod);
      wave += trod;
    }
    #endif
  #endif
  tilt = mix(tilt * (1.0 - paint * 0.3), wave + tilt * 0.3 * thin, pool) * side;
  vec3 along = vec3(worldNormal.y, -worldNormal.x, 0.0);
  worldNormal = normalize(worldNormal * sqrt(max(0.05, 1.0 - dot(tilt, tilt))) + along * tilt.x + vec3(0.0, 0.0, tilt.y));
  normal = normalize((viewMatrix * vec4(worldNormal, 0.0)).xyz);
`
const finish = /* glsl */ `
  // Wet stones shine, but the low sun must not turn the whole street white.
  vec3 spark = max(reflectedLight.directSpecular - 0.35, vec3(0.0)) * damp * (1.0 - pool);
  outgoingLight -= spark;
  float hollow = mix(smoothstep(0.0, 0.6, high) * 0.4 + 0.6, 1.0, pool);
  outgoingLight -= (reflectedLight.directDiffuse + reflectedLight.directSpecular - spark) * (1.0 - own) * 0.55 * (1.0 - pool);
  outgoingLight -= reflectedLight.indirectDiffuse * (1.0 - hollow);
  #if DETAIL > 0
  if (damp > 0.01) {
    float edge = 1.0 - max(dot(worldNormal, -ray), 0.0);
    float glance = edge * edge * edge;
    vec3 back = reflect(ray, worldNormal);
    float strong = mix(damp * top * (0.05 + 0.3 * glance), (0.3 + 0.62 * glance) * (1.0 - 0.3 * thin), pool) * (1.0 - paint * 0.6);
    #if DETAIL > 1
      vec2 move = worldNormal.xz * mix(vec2(0.035, 0.05), vec2(0.1, 0.16), pool) * vec2(1.0, -1.0);
      // Puddles fade out far ahead, so the clear picture has to turn into the smeared one without a line.
      float crisp = smoothstep(0.35, 0.85, pool);
      vec4 seen = crisp > 0.0 ? mirrored(move, 0.0) : vec4(0.0);
      if (crisp < 1.0) seen = mix(smeared(move, 0.045, 2.2), seen, crisp);
      // Without the second picture (dry stages) a puddle still shows the trees and houses around the street.
      vec3 over = (uMirrorAt.z > 0.5 ? skyLight(back, mix(0.5, 0.03, pool)) : gleam(back, 0.05)) * (1.0 - seen.a) + seen.rgb;
      // Water in the shade that shows nothing but sky would be a pure blue sheet.
      over = mix(vec3(dot(over, vec3(0.3, 0.59, 0.11))) * vec3(0.9, 1.08, 1.38), over, mix(0.45, 1.0, seen.a));
    #else
      vec3 over = skyLight(back, mix(0.5, 0.03, pool));
      // Dark fronts of the houses left and right
      float rise = back.y / max(abs(back.x), 0.02) * (7.0 - abs(vWorld.x));
      over = mix(over, uSkyLow * 0.22, smoothstep(10.0, 8.5, rise) * FRONTS * smoothstep(0.0, 0.1, abs(back.x)));
    #endif
    outgoingLight = mix(outgoingLight, over, clamp(strong, 0.0, 1.0));
    // The crests of the rings catch the light of the sky.
    outgoingLight += (uSkyLow * 0.07 + uSunColor * 0.025 * own) * crest * crest * pool * (1.0 - roofed * uRoofTint.a);
  }
  // Long golden stripes below the lanterns
  if (uLamps.w > 0.01 && roofed < 0.5) {
    float gold = 0.0;
    vec2 here = vWorld.xz - uEye.xz;
    float next = floor((-uEye.z - uLamps.y) / uLamps.x) + 1.0;
    for (int i = 0; i < STREAKS * 2; i++) {
      float x = i < STREAKS ? -LAMPS.x : LAMPS.y;
      float n = float(i < STREAKS ? i : i - STREAKS);
      vec2 to = vec2(x - uEye.x, -((next + n) * uLamps.x + uLamps.y) - uEye.z);
      float away = length(to);
      vec2 dir = to / away;
      float go = dot(here, dir);
      float off = dot(here, vec2(-dir.y, dir.x)) + worldNormal.x * mix(0.5, 1.2, pool);
      // The mirror point lies between the eye and the lamp.
      float mid = away * uEye.y / (uEye.y + 3.5);
      gold += exp(-off * off * mix(34.0, 90.0, pool) - abs(go - mid) / (1.2 + away * 0.13)) * step(go, away) * smoothstep(0.5, 5.0, -to.y) * smoothstep((float(STREAKS) - 0.1) * uLamps.x, (float(STREAKS) - 1.4) * uLamps.x, -to.y);
    }
    outgoingLight += vec3(1.0, 0.56, 0.2) * gold * uLamps.w * mix(0.35 + 0.9 * damp * top, 2.4, pool) * uKind.y;
  }
  #endif
`
const fill = (text, words) => Object.entries(words).reduce((s, [k, v]) => s.replaceAll(k, v), text)

// Street, pavement, meadows and the lake
export class Ground extends Row {
  build() {
    const { look, ctx } = this
    this.mirror = this.keep(new Mirror(ctx))
    this.trace = ctx.trace = this.keep(new Trace(ctx))
    this.lake = lake(ctx, this.mirror)
    this.keep(this.lake.material)
    this.keep(this.lake.tile)
    this.oven = this.keep(new Oven(ctx.renderer))
    this.raw = []
    this.pixel = { value: 0.002 }
    this.wait = this.strip = 0
    this.maps = {}
    const tile = (w, l, seg = 6) => this.keep(new PlaneGeometry(w, l, 1, seg).rotateX(-Math.PI / 2))
    const plain = this.keep(solid(look, { roughness: 1 }, { name: 'ground', headFragment: wind + meadow, color: grown, uniforms: { uWind: { value: ctx.calm ? 0.25 : 1 } } }))
    const stage = (s, name, words, n) => {
      const c = (hex) => ({ value: new Color(hex) })
      const u = {
        ...this.mirror.u,
        ...this.trace.u,
        uStone: { value: look.clear },
        uPixel: this.pixel,
        // Whole repeats for each tile of the road, otherwise the stones would be cut where two tiles meet.
        uSize: { value: new Vector4(1 / (3.7 * (s.size || 1)), Math.max(1, Math.round((TILE * 0.25) / (s.size || 1))) / TILE, s.depth, s.mossy) },
        uKind: { value: new Vector4(s.shine, 1, s.green || 0, n > 2 ? 5.05 : 4) },
        uMore: { value: new Vector4(...(s.more || [0, 0, 0, 0])) },
        uDark: c(s.dark), uMid: c(s.mid), uLight: c(s.light), uJoint: c(s.joint), uMoss: c(s.moss),
      }
      const change = (text) => fill(text, words)
      const m = this.keep(solid(look, {}, { name, head, headFragment, move: place, color: change(color), shade, relief, finish: change(finish), uniforms: u }))
      m.defines = { ...m.defines, DETAIL: 0, STEPS: 8, SHADE: 4, STREAKS: 2 }
      this.raw.push({ s, n, road: name === 'road', map: null, u })
      return m
    }
    const lanes = /* glsl */ `
      float mark = abs(abs(vWay.x - 3.7) - 1.15);
      float dash = abs(mod(vWay.y, 4.0) - 2.0);
      paint = smoothstep(0.09, 0.07, mark + (fine - 0.5) * 0.03) * smoothstep(1.24, 1.2, dash);
      paint *= smoothstep(0.14, 0.36, hash21(vec2(floor(vWay.y / 4.0) + floor(vWorld.z / 12.0) * 3.0, sign(vWay.x - 3.7))) * 0.45 + fine * 0.5 + 0.12);
      paint *= smoothstep(0.3, 0.5, high) * (0.75 + 0.25 * smoothstep(0.2, 0.55, wide * 0.5 + stone.a * 0.6));
      base = mix(base, vec3(0.98, 0.96, 0.9), paint * 0.94);`
    // Gutter along the kerb with an iron drain every 12 m
    const gutter = /* glsl */ `
      float ax = abs(vWay.x - 3.7), row = floor((ax - 3.38) / 0.16);
      float drip = step(3.38, ax);
      vec2 slab = vec2(fract((ax - 3.38) / 0.16), fract(vWay.y * 1.6 + row * 0.5));
      float seam = min(min(slab.x, 1.0 - slab.x) * 0.16, min(slab.y, 1.0 - slab.y) * 0.62);
      float body = smoothstep(0.0, 0.03, seam);
      float shadeOf = hash21(vec2(floor(vWay.y * 1.6 + row * 0.5), row + 3.0));
      base = mix(base, mix(uJoint, mix(uMid, uLight, 0.2 + 0.5 * shadeOf) * (0.75 + 0.3 * wide), body), drip);
      stone.rg = mix(stone.rg, vec2(0.5) + (stone.rg - 0.5) * 0.35, drip);
      high = mix(high, 0.3 + body * 0.45, drip);
      vec2 grate = abs(vec2(ax - 3.53, vWay.y - 2.0)) - vec2(0.13, 0.26);
      float iron = step(max(grate.x, grate.y), 0.0);
      float bar = smoothstep(0.32, 0.4, abs(fract((vWay.y - 2.0) * 13.5) - 0.5)) * step(max(grate.x + 0.03, grate.y + 0.035), 0.0);
      base = mix(base, mix(vec3(0.05, 0.055, 0.065), vec3(0.0), bar), iron);
      high = mix(high, 1.0 - bar, iron);`
    const kerb = /* glsl */ `
      float edge0 = step(vWay.x, 0.29);
      float seam = min(abs(fract(vWay.y + 0.5) - 0.5), abs(vWay.x - 0.29) * 1.0);
      float body = smoothstep(0.004, 0.02, seam);
      float shadeOf = hash21(vec2(floor(vWay.y), 5.0) + floor(vWorld.z / 12.0));
      base = mix(base, mix(uJoint, mix(uMid, uLight, 0.35 + 0.6 * shadeOf) * (0.85 + 0.25 * fine), body), edge0);
      base = mix(uJoint, base, smoothstep(0.0, 0.018, abs(vWay.x - 0.29)));
      stone.rg = mix(stone.rg, vec2(0.5) + (vec2(noise2(vWay.xy * 34.0), noise2(vWay.yx * 37.0)) * 0.6 + vec2(noise2(vWay.xy * 83.0), noise2(vWay.yx * 89.0)) * 0.4 - 0.5) * 0.17 * smoothstep(18.0, 6.0, far), edge0);
      base *= 1.0 + (noise2(vWay.xy * 60.0) * 0.5 + noise2(vWay.xy * 130.0) * 0.5 - 0.5) * 0.3 * edge0 * smoothstep(14.0, 5.0, far);
      high = mix(high, body, edge0);
      grown *= 1.0 - edge0;
      // The meadow creeps over the last stones.
      float creep = smoothstep(2.0, 2.52, vWay.x + (fine - 0.5) * 0.7 + (0.5 - high) * 0.35) * uKind.z;
      base = mix(base, uMoss * (0.5 + 0.7 * fine), creep);
      grown = max(grown, creep);`
    const track = 'exp(-pow(abs(abs(mod(vWorld.x + 1.15, 2.3) - 1.15) - 0.62) * 4.0, 2.0)) + 1.5 * exp(-pow(abs(abs(vWorld.x) - 3.56) * 6.0, 2.0))'
    this.roads = stones.map((s, i) => stage(s, 'road', { LINES: lanes + gutter, DAMP: '1.0', EXTRAS: extras, MOSS: '(0.08 * smoothstep(2.6, 3.4, abs(vWorld.x)))', TRACK: track, POOLS: '1.0', FRONTS: 'smoothstep(0.1, 0.4, wet)', LAMPS: 'vec2(4.0, uKind.w)' }, i))
    this.walks = walks.map((s, i) => stage(s, 'walk', { LINES: kerb, DAMP: '0.35', EXTRAS: '', MOSS: '0.0', TRACK: '-0.4', POOLS: '0.85', FRONTS: '0.0', LAMPS: 'vec2(4.0, uKind.w)' }, i))
    this.tiles = {}
    const walkShape = this.walkTile()
    this.walks.forEach((m, i) => (this.tiles['walk' + i] = this.pool(walkShape, 36, m, 3)))
    const roadShape = tile(LANE * 3 + 0.5, TILE)
    const { position } = roadShape.attributes
    roadShape.setAttribute('_way', new BufferAttribute(new Float32Array(position.count * 2).map((_, i) => (i % 2 ? position.getZ(i >> 1) : position.getX(i >> 1) + 3.7)), 2))
    this.roads.forEach((m, i) => (this.tiles['road' + i] = this.pool(roadShape, 18, m, 3)))
    Object.assign(this.tiles, {
      wiese: this.pool(this.fieldTile(), 36, plain, 3),
      water: this.pool((this.waters = [tile(150, TILE), this.waterTile()])[1], 26, this.lake.material, 0),
    })
    for (const [k, mesh] of Object.entries(this.tiles)) {
      mesh.userData.flat = true
      mesh.name = 'boden-' + k
      if (k !== 'water') for (let i = 0; i < mesh.instanceMatrix.count; i++) mesh.setColorAt(i, first)
    }
  }
  // Meadow on the right side, from the pavement up into the hills
  fieldTile() {
    const xs = [5.6, 6.2, 6.5, 6.8, 7.2, 8, 13, 18, 23, 28, 34, 41, 48, 116]
    const at = []
    const index = []
    const seg = 4
    for (let s = 0; s <= seg; s++) for (const x of xs) at.push(x, hill(x), TILE / 2 - (s * TILE) / seg)
    const p = xs.length
    for (let s = 0; s < seg; s++) for (let i = 0; i < p - 1; i++) index.push(s * p + i, s * p + i + 1, (s + 1) * p + i, s * p + i + 1, (s + 1) * p + i + 1, (s + 1) * p + i)
    const g = new BufferGeometry()
    g.setAttribute('position', new BufferAttribute(new Float32Array(at), 3))
    g.setIndex(index)
    g.computeVertexNormals()
    return this.keep(g)
  }
  // Fine near the quay, where the waves lift it
  waterTile() {
    const xs = [0, 0.5, 1, 1.6, 2.3, 3.1, 4, 5, 6.2, 7.6, 9.3, 11.4, 14, 17.5, 22, 30, 45, 80, 150]
    const seg = 14
    const g = new PlaneGeometry(1, TILE, xs.length - 1, seg).rotateX(-Math.PI / 2)
    const { position } = g.attributes
    for (let i = 0; i < position.count; i++) position.setX(i, xs[i % xs.length] - 75)
    return this.keep(g)
  }
  walkTile() {
    const profile = [[0, -0.02], [0, 0.11], [0.012, 0.145], [0.045, 0.17], [0.09, 0.178], [0.3, 0.18], [2.5, 0.18], [2.5, 0.18], [2.55, -0.8]]
    const at = []
    const way = []
    const index = []
    const seg = 6
    for (let s = 0; s <= seg; s++)
      for (const [x, y] of profile) {
        const z = TILE / 2 - (s * TILE) / seg
        at.push(x, y, z)
        way.push(x, z)
      }
    const p = profile.length
    for (let s = 0; s < seg; s++) for (let i = 0; i < p - 1; i += 1) if (i !== 6) index.push(s * p + i, s * p + i + 1, (s + 1) * p + i, s * p + i + 1, (s + 1) * p + i + 1, (s + 1) * p + i)
    const g = new BufferGeometry()
    g.setAttribute('position', new BufferAttribute(new Float32Array(at), 3))
    g.setAttribute('_way', new BufferAttribute(new Float32Array(way), 2))
    g.setIndex(index)
    g.computeVertexNormals()
    return this.keep(g)
  }
  attach(course) {
    super.attach(course)
    this.trace.attach()
  }
  quality(level) {
    this.mirror.quality(level)
    this.trace.quality(level)
    // Pictures of 4096 x 4096 points only where there is enough memory: on computers, and only for the stones in sight.
    const { capabilities } = this.ctx.renderer
    const strong = capabilities.maxTextureSize > 8000 && matchMedia('(pointer: fine)').matches
    this.sizes = [[512, 512], [1024, 1024], [2048, 1024], [strong ? 4096 : 2048, 2048]][level]
    this.baked = false
    this.fetch(level)
    this.lake.material.defines.DETAIL = level
    // Only the good levels have waves that lift the water.
    this.tiles.water.geometry = this.waters[level > 1 ? 1 : 0]
    this.lake.material.needsUpdate = true
    for (const m of [...this.roads, ...this.walks]) {
      // The pavement is seen from further away and needs no real depth except on the best level.
      Object.assign(m.defines, { DETAIL: this.roads.includes(m) || level > 2 ? level : Math.min(level, 1), STEPS: level > 2 ? 14 : 8, SHADE: level > 2 ? 6 : 4, STREAKS: level > 1 ? 4 : 3 })
      m.needsUpdate = true
    }
  }
  // Drawings of the stones. The simple levels load small ones, and a finished picture that is large enough needs none.
  fetch(level) {
    this.strip = 0
    const [large, small] = this.sizes
    for (const r of this.raw) {
      if (r.size >= (r.road ? large : small)) continue
      const name = 'boden-' + r.s.map
      const file = level < 2 && r.s.map !== 'bogen' ? name + '-klein' : name
      // Level 0 needs the smaller copies that only its own drawing has.
      r.map = (level && this.maps[name]) || (this.maps[file] ??= this.ctx.texture(file + '.webp', { mips: !level }))
    }
  }
  // Prepares the pictures of the stones: what is in sight at once, the others one by one while nobody notices.
  bake() {
    const here = this.stageAt(this.course.z - TILE)
    const far = route[this.stageAt(this.course.z + AHEAD)].terrain
    // Two towns can share a surface. Keep at most the current and upcoming
    // 4K road in memory even when the route returns to an earlier surface.
    const surface = route[here].terrain
    const upcoming = route[here + 1]?.terrain
    const [large, small] = this.sizes
    const huge = large > 2048
    const size = (r) => (!r.road ? small : huge && r.n !== surface && r.n !== upcoming ? 0 : large)
    for (const r of this.raw)
      if (r.done && !size(r)) {
        r.done.dispose()
        r.done = r.size = null
      }
    const less = (r) => r.size > size(r)
    const next = this.raw.filter((r) => size(r) && r.size !== size(r) && (less(r) || r.map?.image)).sort((a, b) => a.n - b.n)
    const now = next.filter((r) => (r.n === surface || r.n === far) && !r.done)
    let strips = 1
    if (!now.length && next.length && ++this.wait > 24) {
      now.push(next.find((r) => r.n === upcoming) || next[0])
      strips = size(now[0]) > 1024 ? 8 : 1
    }
    if (now[0] !== this.begun || strips === 1) this.strip = 0
    this.begun = now[0]
    for (const r of now) {
      const old = r.done
      const made = less(r) ? this.oven.shrink(old, size(r)) : this.oven.bake(r.map, 3.7, 4, r.s.depth, r.s.grain, size(r), this.strip, strips)
      if (!made) return void this.strip++
      this.strip = 0
      r.done = made
      r.size = size(r)
      r.u.uStone.value = r.done.texture
      old?.dispose()
      this.wait = 0
    }
    if (next.length > now.length || this.raw.some((r) => r.map && !r.map.image)) return
    this.baked = !huge
    if (!now.length && huge) return
    this.oven.rest()
    // The largest ones are made again and again, so their drawings stay.
    if (huge) return Object.values(this.maps).forEach((m) => m.dispose())
    this.raw.forEach((r) => (r.map = null))
    Object.values(this.maps).forEach(this.ctx.pictures.drop)
    this.maps = {}
  }
  dispose() {
    super.dispose()
    this.raw.forEach((r) => r.done?.dispose())
  }
  frame(dt) {
    if (!this.baked) this.bake()
    const { camera, renderer } = this.ctx
    this.pixel.value = (2 * Math.tan((camera.fov * Math.PI) / 360)) / renderer.domElement.height
    const { z, x, y, speed, phase } = this.course
    this.trace.frame(dt, x, -z, phase === 'run' ? Math.min(1.4, speed / 13) * Math.max(0, 1 - y * 0.3) : 0)
    this.mirror.on = this.look.now.wet > 0.25
    const from = Math.floor((z - 18) / TILE)
    if (from === this.slot) return
    this.slot = from
    const count = {}
    const lay = (name, x, y, at, color, turn = 0) => {
      const mesh = this.tiles[name]
      const n = (count[name] = (count[name] || 0) + 1) - 1
      mesh.setMatrixAt(n, m4.makeRotationY(turn).setPosition(x, y, -at))
      if (color) mesh.setColorAt(n, color)
    }
    for (let i = 0; i < 16; i++) {
      const at = (from + i) * TILE
      const stop = this.stageAt(at)
      const s = route[stop].terrain
      const p = lookAt(stop)
      // Tunnels and bridges bring their own ground, see run-passage.js.
      const way = this.ctx.passage.tile(at)
      if (way === 'gate') {
        for (const side of [-80.8, 80.8]) lay('water', side, -0.62, at)
        continue
      }
      lay('road' + s, 0, 0, at, stop && this.stageAt(at - TILE) !== stop ? first : other)
      if (way === 'bridge') continue
      lay('walk' + s, LANE * 1.5 + 0.25, 0, at)
      lay('walk' + s, -LANE * 1.5 - 0.25, 0, at, null, Math.PI)
      if (way) continue
      lay('wiese', 0, -0.02, at, p.ground, Math.PI)
      if (s === 3) lay('water', 80.8, -0.62, at)
      else lay('wiese', 0, -0.02, at, p.ground)
    }
    for (const [k, mesh] of Object.entries(this.tiles)) {
      mesh.count = count[k] || 0
      mesh.instanceMatrix.needsUpdate = true
      if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true
    }
  }
}
