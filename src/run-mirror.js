import { ClampToEdgeWrapping, HalfFloatType, LinearFilter, LinearMipmapLinearFilter, Vector4, WebGLRenderTarget } from 'three'
import { free } from './run-surface'

// Light from all around for the good levels. A small picture shows what a thing in the middle of the street sees: sky and
// clouds, both rows of houses or trees, road, lanterns. From it come reflections for every roughness and the soft light
// that includes what the sunlit street throws back. One small part is drawn anew with every picture.
//
// The sheet is 256 x 256: lower half = sharp, above it four parts of 128 x 64 (rough 0.3, 0.55, 0.85 and soft light).
// First and last column show the same direction, so there is no seam behind the camera.
const SIZE = 256
const parts = [[0, 0, 256, 128], [0, 128, 128, 64], [128, 128, 128, 64], [0, 192, 128, 64], [128, 192, 128, 64]]
const way = /* glsl */ `
uniform vec4 uPart;
vec3 wayOf() {
  vec2 t = (gl_FragCoord.xy - uPart.xy - 0.5) / (uPart.zw - 1.0);
  float az = (t.x - 0.5) * 6.2831853, el = (t.y - 0.5) * 3.1415926;
  return vec3(sin(az) * cos(el), sin(el), -cos(az) * cos(el));
}
`
const street = /* glsl */ `
uniform vec3 uFront, uFront2, uTop, uRoad0, uWalk0, uMeadow;
uniform vec4 uPlace;
// Colour of a lit surface. The sky is multiplied by uSky.w later on, so sunlight is divided by it here.
vec3 lit(vec3 own, vec3 n, float open) {
  vec3 sky = mix(uSkyLow, uSkyMid, 0.55) * (0.42 + 0.2 * n.y);
  return own * (sky + uSunColor * max(dot(n, uSunDir), 0.0) * open * 0.3183 / max(uSky.w, 0.3));
}
void main() {
  vec3 d = wayOf();
  vec3 up = normalize(vec3(d.x, max(d.y, 0.004), d.z));
  vec4 clouds = textureLod(uClouds, skyUv(up), 0.0);
  vec3 c = mix(skyBase(up), clouds.rgb / max(clouds.a, 0.001), clouds.a);
  vec3 haze = skyBase(normalize(vec3(d.x, 0.02, d.z)));
  float night = uAir.z;
  // Road, pavement and meadow
  if (d.y < -0.002) {
    float t = 1.3 / -d.y;
    vec3 p = d * t;
    float x = abs(p.x), open = 0.3 + 0.7 * smoothstep(0.35, 0.65, noise2(p.xz * 0.21 + 3.0));
    vec3 own = mix(uRoad0, uWalk0, smoothstep(3.5, 3.7, x));
    own = mix(own, uMeadow, smoothstep(6.8, 7.4, x));
    own *= 0.8 + 0.4 * noise2(p.xz * 2.3);
    vec3 g = lit(own * 0.62, vec3(0.0, 1.0, 0.0), open);
    // The lake on the right mirrors the sky.
    g = mix(g, skyBase(vec3(d.x, -d.y, d.z)) * 0.8, uPlace.w * smoothstep(7.0, 7.6, p.x));
    g += uLamps.w * vec3(1.0, 0.55, 0.22) * own * 0.5 * exp(-pow(abs(fract(p.z / 16.2) - 0.5) * 5.0, 2.0));
    c = mix(haze, g, exp(-t * 0.02));
  }
  float side = d.x < 0.0 ? -1.0 : 1.0;
  vec3 wall = vec3(-side, 0.0, 0.0);
  // Trees
  float t = 8.6 / max(abs(d.x), 0.001);
  vec3 p = d * t;
  float high = p.y + 1.3;
  if (uPlace.z > 0.01 && t < 90.0) {
    float cell = p.z / 3.1 + side * 7.3, r = hash21(vec2(floor(cell), side));
    float tip = 4.5 + 5.5 * r, slim = abs(fract(cell) - 0.5) * 2.0;
    float edge = max(tip * (1.0 - slim) + 0.35 * sin(high * 9.0), 1.6 + 0.5 * noise2(p.zz * 2.0));
    float on = smoothstep(0.25, -0.25, high - edge) * uPlace.z * step(0.0, high);
    vec3 leaf = uMeadow * mix(0.32, 1.05, clamp(high / 8.0 + 0.3 * r, 0.0, 1.0)) * (0.7 + 0.6 * noise2(p.zy * vec2(2.0, 4.0)));
    c = mix(c, mix(haze, lit(leaf, wall, 1.0) + uSunColor * leaf * 0.05, exp(-t * 0.022)), on);
  }
  // Houses with roofs and windows
  float town = side < 0.0 ? uPlace.x : uPlace.y;
  t = 7.9 / max(abs(d.x), 0.001);
  p = d * t;
  high = p.y + 1.3;
  if (town > 0.01 && t < 110.0) {
    float cell = p.z / 6.4 + side * 3.1, id = floor(cell), f = abs(fract(cell) - 0.5) * 2.0;
    float r = hash21(vec2(id, 4.0 + side)), eaves = 7.0 + 2.6 * r, top = eaves + 3.0 * (1.0 - f) + 0.8;
    float on = smoothstep(0.12, -0.12, high - top) * step(0.0, high) * town;
    vec3 own = mix(uFront, uFront2, hash21(vec2(id, 9.0)));
    own = mix(own, uTop, smoothstep(eaves - 0.1, eaves + 0.1, high));
    vec2 w = vec2(fract(cell * 4.0), fract(high / 2.9));
    float pane = smoothstep(0.2, 0.26, w.x) * smoothstep(0.8, 0.74, w.x) * smoothstep(0.22, 0.28, w.y) * smoothstep(0.85, 0.79, w.y) * step(high, eaves);
    vec3 g = lit(own * mix(0.55, 1.0, smoothstep(0.0, 4.0, high)), wall, 1.0);
    float glow = step(0.45, hash21(floor(vec2(cell * 4.0, high / 2.9)) + 3.0)) * min(night * 1.5, 1.0) + 0.12;
    g = mix(g, uSkyMid * 0.35 + vec3(1.0, 0.58, 0.24) * glow * 1.7, pane);
    // Shops with their awnings
    g = mix(g, vec3(1.0, 0.66, 0.34) * (0.18 + night * 1.5) * (0.5 + w.x), step(high, 2.5) * step(0.4, high) * step(f, 0.85));
    c = mix(c, mix(haze, g, exp(-t * 0.02)), on);
  }
  // Lanterns: warm points that wander over smooth paint
  if (uLamps.w > 0.01) for (int i = -2; i <= 2; i++) {
    vec3 l = normalize(vec3(side * 4.4, 2.3, float(i) * 16.2 + 5.0));
    float a = 1.0 - dot(d, l);
    c += vec3(1.0, 0.62, 0.28) * uLamps.w * (9.0 * exp(-a * 5200.0) + 0.9 * exp(-a * 160.0)) / (1.0 + abs(float(i)) * 0.4);
  }
  if (isnan(c.r + c.g + c.b)) c = vec3(0.0);
  gl_FragColor = vec4(clamp(c, 0.0, 9.0), 1.0);
}`
// Looks around within the cone of a roughness. Rough parts take blurred pixels, so few looks are enough.
const soften = /* glsl */ `
uniform sampler2D uStreet;
uniform float uRough;
void main() {
  vec3 n = wayOf(), a = normalize(abs(n.y) < 0.9 ? cross(n, vec3(0.0, 1.0, 0.0)) : cross(n, vec3(1.0, 0.0, 0.0))), b = cross(n, a), sum = vec3(0.0);
  float all = 0.0;
  if (uRough < 0.01) { gl_FragColor = vec4(textureLod(uStreet, gl_FragCoord.xy / vec2(256.0, 128.0), 0.0).rgb, 1.0); return; }
  float a2 = pow(uRough, 4.0);
  for (int i = 0; i < 40; i++) {
    float u = (float(i) + 0.5) / 40.0, turn = float(i) * 2.3999632, cosine, w = 1.0;
    vec3 l;
    if (uRough > 0.95) { cosine = sqrt(1.0 - u); l = vec3(cos(turn) * sqrt(u), sin(turn) * sqrt(u), cosine); }
    else {
      cosine = sqrt((1.0 - u) / (1.0 + (a2 - 1.0) * u));
      float s = sqrt(max(1.0 - cosine * cosine, 0.0));
      vec3 h = vec3(cos(turn) * s, sin(turn) * s, cosine);
      l = 2.0 * h.z * h - vec3(0.0, 0.0, 1.0);
      w = max(l.z, 0.0);
    }
    if (w <= 0.0) continue;
    vec3 d = a * l.x + b * l.y + n * l.z;
    vec2 at = vec2(atan(d.x + 1e-5, -d.z) * 0.1591549 + 0.5, asin(clamp(d.y, -0.9999, 0.9999)) * 0.3183099 + 0.5);
    sum += textureLod(uStreet, at, uRough < 0.4 ? 1.5 : uRough < 0.7 ? 3.0 : 4.0).rgb * w;
    all += w;
  }
  gl_FragColor = vec4(sum / max(all, 0.001), 1.0);
}`

export class Mirror {
  constructor({ look }, clouds) {
    Object.assign(this, { look, clouds, step: 0 })
    const u = look.u
    const set = (more) => ({ type: HalfFloatType, depthBuffer: false, magFilter: LinearFilter, wrapS: ClampToEdgeWrapping, ...more })
    this.street = new WebGLRenderTarget(256, 128, set({ generateMipmaps: true, minFilter: LinearMipmapLinearFilter }))
    this.sheet = new WebGLRenderTarget(SIZE, SIZE, set({ minFilter: LinearFilter }))
    const material = (fragmentShader, uniforms) =>
      free(look, { uniforms, depthTest: false, depthWrite: false, toneMapped: false, vertexShader: 'void main() { gl_Position = vec4(position.xy, 0.0, 1.0); }', fragmentShader: way + fragmentShader })
    const { now } = look
    this.see = material(street, { uPart: { value: new Vector4(0, 0, 256, 128) }, uPlace: { value: now.place }, uFront: { value: now.front }, uFront2: { value: now.front2 }, uTop: { value: now.roof }, uRoad0: { value: now.road }, uWalk0: { value: now.walk }, uMeadow: { value: now.ground } })
    this.soften = material(soften, { uPart: { value: new Vector4() }, uStreet: { value: this.street.texture }, uRough: { value: 0 } })
    u.uAround.value = this.sheet.texture
  }
  quality(level) {
    this.on = level > 1
    this.step = 0
  }
  part(i) {
    const { uPart, uRough } = this.soften.uniforms
    uPart.value.fromArray(parts[i])
    uRough.value = [0, 0.3, 0.55, 0.85, 1][i]
    this.sheet.scissorTest = true
    this.sheet.scissor.fromArray(parts[i])
    this.clouds.draw(this.soften, this.sheet)
  }
  frame(fresh) {
    if (!this.on) return
    const { step } = this
    if (fresh || !step) {
      this.clouds.draw(this.see, this.street)
      for (let i = 0; i < 5; i++) this.part(i)
      this.step = 1
      return
    }
    // One part per picture, the street itself together with the cheap copy
    const i = (step - 1) % 5
    if (!i) this.clouds.draw(this.see, this.street)
    this.part(i)
    this.step++
  }
  dispose() {
    this.look.u.uAround.value = this.look.clear
    for (const t of [this.street, this.sheet, this.see, this.soften]) t.dispose()
  }
}
