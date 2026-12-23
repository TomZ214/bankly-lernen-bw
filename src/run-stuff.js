import { LinearFilter, LinearMipmapLinearFilter, RepeatWrapping, Vector2, WebGLArrayRenderTarget } from 'three'
import { baker, sheet as plane } from './run-bake'

// Pictures of materials, drawn by the graphics chip at the start: nothing to download, sharp and without seams.
// Every layer holds the slope of the surface (rg, 0.5 = flat) and two marks (b, a). The size of a tile in metres and
// what the marks mean:
//   0 plaster 1.6    height, blotches              4 stone 1.2     tone, pits
//   1 paint 0.8      where it chips first, scratches  5 cloth 0.16   thread, fluff
//   2 brushed metal 0.5  lines, smudges            6 dirt 3.2      r drips, g blotches, b splashes, a dust (no slope)
//   3 wood 1.2, grain along x: tone, cracks        7 bark 1.0      height, lichen
const LAYERS = 8
const shader = /* glsl */ `
uniform float uWhich, uEdge;
uniform vec2 uSlope;
float h1(vec2 p) { p = fract(p * vec2(0.1031, 0.1130) + uWhich * 0.137); p += dot(p, p.yx + 33.33); return fract((p.x + p.y) * p.x * 17.3); }
vec2 h2(vec2 p) { return vec2(h1(p), h1(p + 71.7)); }
// Smooth noise with n cells on the tile. Slopes at the corners instead of heights, otherwise the cells show as squares.
float vn(vec2 p, vec2 n) {
  p *= n; vec2 i = floor(p), f = p - i, u = f * f * f * (f * (f * 6.0 - 15.0) + 10.0);
  float c[4];
  for (int k = 0; k < 4; k++) {
    vec2 o = vec2(float(k & 1), float(k >> 1));
    float a = h1(mod(i + o, n)) * 6.2831853;
    c[k] = dot(vec2(cos(a), sin(a)), f - o);
  }
  return clamp(0.5 + 0.72 * mix(mix(c[0], c[1], u.x), mix(c[2], c[3], u.x), u.y), 0.0, 1.0);
}
float vn(vec2 p, float n) { return vn(p, vec2(n)); }
float fbm(vec2 p, float n) { return vn(p, n) * 0.5 + vn(p + 0.31, n * 2.0) * 0.27 + vn(p + 0.17, n * 4.0) * 0.15 + vn(p + 0.71, n * 8.0) * 0.08; }
// Distance to the nearest of n x n scattered points, in cells
float dots(vec2 p, float n, float much) {
  p *= n; vec2 i = floor(p), f = p - i; float d = 9.0;
  for (int k = 0; k < 9; k++) {
    vec2 o = vec2(float(k % 3), float(k / 3)) - 1.0, c = mod(i + o, n);
    if (h1(c + 5.3) > much) continue;
    d = min(d, length(o + 0.15 + 0.7 * h2(c) - f) / (0.45 + 0.9 * h1(c + 9.1)));
  }
  return d;
}
// Fine scratches that end somewhere on the tile
float scratches(vec2 p, float thin, int n) {
  float s = 0.0;
  for (int i = 0; i < n; i++) {
    vec2 r = h2(vec2(float(i), 3.0)), q = fract(p - r + 0.5) - 0.5;
    float a = h1(vec2(float(i), 8.0)) * 3.1416, l = 0.04 + 0.2 * h1(vec2(float(i), 11.0));
    vec2 way = vec2(cos(a), sin(a));
    float along = dot(q, way), off = dot(q, vec2(-way.y, way.x)) + along * along * (h1(vec2(float(i), 17.0)) - 0.5) * 1.5;
    s = max(s, smoothstep(thin * 1.6, thin * 0.4, abs(off)) * smoothstep(l, l * 0.6, abs(along)) * (0.3 + 0.7 * h1(vec2(float(i), 23.0))));
  }
  return s;
}
// Holes with a ragged rim
float pits(vec2 p) {
  p += 0.006 * vec2(vn(p, 80.0), vn(p + 0.37, 80.0)) + 0.012 * vec2(vn(p, 31.0), vn(p + 0.37, 31.0));
  return max(smoothstep(0.42, 0.12, dots(p, 46.0, 0.4)), smoothstep(0.45, 0.25, dots(p + 0.3, 19.0, 0.2)) * 0.7);
}
float rings(vec2 p, out float core) {
  float bend = (vn(p, vec2(2.0, 5.0)) - 0.5) * 2.2 + (vn(p, vec2(5.0, 11.0)) - 0.5) * 0.7;
  // One knot that the grain flows around
  vec2 k = (fract(p - vec2(0.62, 0.41) + 0.5) - 0.5) * vec2(15.0, 38.0);
  float d = length(k);
  core = smoothstep(1.0, 0.75, d);
  bend += 2.6 * exp(-d * 0.75) * sign(k.y) * smoothstep(0.0, 0.6, abs(k.y));
  float r = fract(p.y * 25.0 + bend * 1.6);
  return mix(smoothstep(0.0, 0.75, r) * smoothstep(1.0, 0.86, r), 0.5 + 0.5 * cos(d * 14.0), core);
}
float height(vec2 p) {
  int w = int(uWhich + 0.5);
  float c;
  if (w == 0) {
    vec2 q = p + 0.05 * vec2(vn(p, 5.0), vn(p + 0.4, 5.0));
    float trowel = abs(vn(q, vec2(9.0, 15.0)) - 0.5) * 2.0;
    return trowel * 0.5 + fbm(q, 14.0) * 0.55 + pow(vn(p, 190.0), 2.0) * 0.16 + vn(p, 330.0) * 0.07 - smoothstep(0.35, 0.1, dots(p, 40.0, 0.3)) * 0.14;
  }
  if (w == 1) return vn(p, 74.0) * 0.6 + vn(p + 0.3, 151.0) * 0.3 + vn(p, 330.0) * 0.1;
  if (w == 2) return vn(p, vec2(4.0, 210.0)) * 0.45 + vn(p, vec2(9.0, 420.0)) * 0.4 + vn(p, vec2(2.0, 61.0)) * 0.25;
  if (w == 3) return rings(p, c) * 0.3 + vn(p, vec2(11.0, 280.0)) * 0.42 + vn(p, vec2(4.0, 90.0)) * 0.3 - smoothstep(0.72, 0.86, vn(p, vec2(9.0, 150.0))) * 0.7;
  if (w == 4) return fbm(p, 11.0) * 0.6 + vn(p, 90.0) * 0.2 + vn(p, 190.0) * 0.16 + vn(p, 330.0) * 0.1 - pits(p) * 0.34;
  if (w == 5) {
    vec2 q = p * 48.0, i = floor(q), f = q - i - 0.5;
    float over = mod(i.x + i.y, 2.0);
    float one = sqrt(max(1.0 - 3.3 * f.y * f.y, 0.0)) * (0.55 + 0.45 * cos(f.x * 3.1416)), two = sqrt(max(1.0 - 3.3 * f.x * f.x, 0.0)) * (0.55 + 0.45 * cos(f.y * 3.1416));
    return mix(max(one, two * 0.55), max(two, one * 0.55), over) + (vn(p, 240.0) - 0.5) * 0.3;
  }
  if (w == 7) {
    vec2 q = p + vec2(0.05, 0.02) * (vn(p, vec2(5.0, 3.0)) - 0.5) + vec2(0.02, 0.0) * vn(p, vec2(13.0, 7.0));
    float ridge = 1.0 - abs(vn(q, vec2(11.0, 2.0)) - 0.5) * 2.0;
    return ridge * ridge * 0.9 + (1.0 - abs(vn(q, vec2(23.0, 6.0)) - 0.5) * 2.0) * 0.4 + fbm(p, 24.0) * 0.4;
  }
  return 0.0;
}
void main() {
  vec2 p = at;
  int w = int(uWhich + 0.5);
  if (w == 6) {
    float run = vn(p, vec2(47.0, 2.0)) * 0.6 + vn(p, vec2(101.0, 5.0)) * 0.4;
    float drips = smoothstep(0.55, 0.8, run) * smoothstep(0.3, 0.75, vn(p, vec2(7.0, 3.0)));
    float spots = smoothstep(0.55, 0.25, dots(p, 60.0, 0.32)) * 0.7 + smoothstep(0.5, 0.2, dots(p + 0.21, 23.0, 0.22));
    gl_FragColor = vec4(drips, smoothstep(0.25, 0.75, fbm(p, 4.0)), min(spots, 1.0) * smoothstep(0.35, 0.65, vn(p, 7.0)), vn(p, 53.0) * 0.4 + vn(p + 0.3, 117.0) * 0.35 + vn(p, 290.0) * 0.25);
    return;
  }
  // In a loop, because three calls would make the program three times as long and slow to translate.
  vec3 near;
  for (int k = 0; k < 3; k++) near[k] = height(p + uEdge * vec2(float(k == 1), float(k == 2)));
  float h = near.x;
  vec2 slope = (near.yz - h) / uEdge * uSlope;
  vec2 mark = vec2(h, 0.0);
  float core;
  if (w == 0) mark = vec2(clamp(h, 0.0, 1.0), smoothstep(0.25, 0.75, fbm(p, 3.0)));
  if (w == 1) mark = vec2(smoothstep(0.24, 0.76, fbm(p, 12.0) * 0.72 + vn(p, 130.0) * 0.16 + vn(p, 260.0) * 0.12), scratches(p, 0.00085, 46));
  if (w == 2) mark = vec2(clamp(h, 0.0, 1.0), clamp(smoothstep(0.35, 0.75, fbm(p, 4.0)) * 0.7 + scratches(p, 0.0012, 18) * 0.6, 0.0, 1.0));
  if (w == 3) mark = vec2(clamp(0.1 + rings(p, core) * 0.34 + vn(p, vec2(6.0, 120.0)) * 0.34 + vn(p, vec2(3.0, 9.0)) * 0.34 - core * 0.3, 0.0, 1.0), max(smoothstep(0.74, 0.9, vn(p, vec2(9.0, 170.0))), smoothstep(0.82, 0.88, vn(p, vec2(4.0, 41.0)))));
  if (w == 4) mark = vec2(fbm(p + 0.5, 24.0) * 0.7 + vn(p, 210.0) * 0.3, pits(p));
  if (w == 5) mark = vec2(clamp(h, 0.0, 1.0), fbm(p, 9.0));
  if (w == 7) mark = vec2(clamp(h * 0.6, 0.0, 1.0), smoothstep(0.55, 0.75, fbm(p, 6.0)));
  gl_FragColor = vec4(clamp(slope, -1.0, 1.0) * 0.5 + 0.5, mark);
}`
// How deep each surface is, in metres, and how wide the tile
const deep = [0.0085, 0.00042, 0.00035, 0.0016, 0.0045, 0.0011, 0, 0.022]
const wide = [1.6, 0.8, 0.5, 1.2, 1.2, 0.16, 3.2, 1]

export class Stuff {
  constructor({ look, renderer }) {
    Object.assign(this, { look, renderer })
  }
  quality(level) {
    if (level < 2) return
    const size = level > 2 ? 1024 : 512
    if (this.sheet?.width >= size) return
    this.sheet?.dispose()
    const sheet = (this.sheet = new WebGLArrayRenderTarget(size, size, LAYERS, { depthBuffer: false, generateMipmaps: true, minFilter: LinearMipmapLinearFilter, magFilter: LinearFilter, wrapS: RepeatWrapping, wrapT: RepeatWrapping, anisotropy: 4 }))
    const { texture } = sheet
    const u = { uWhich: { value: 0 }, uEdge: { value: 1 / size }, uSlope: { value: new Vector2() } }
    const oven = baker(shader, u)
    const { renderer } = this
    const { scene, camera, dispose } = plane(oven)
    const before = renderer.getRenderTarget()
    for (let i = 0; i < LAYERS; i++) {
      u.uWhich.value = i
      u.uSlope.value.setScalar(deep[i] / wide[i])
      texture.mipmapsAutoUpdate = i === LAYERS - 1
      renderer.setRenderTarget(sheet, i)
      renderer.render(scene, camera)
    }
    renderer.setRenderTarget(before)
    dispose()
    oven.dispose()
    this.look.u.uStuff.value = texture
  }
  dispose() {
    this.sheet?.dispose()
  }
}
