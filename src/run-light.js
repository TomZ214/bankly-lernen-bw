import { Vector2 } from 'three'
import { pass, seen, tex } from './run-light-view'

// Indirect light of the best level. For every second pixel it looks around in the picture: what is close by takes light
// away (dark corners) or sends its own colour over (a red front on the street, the bright road on Fino's belly).
// Outside the picture the light of the sky from run-surface.js stays as it is.

// Smaller copy of the picture: colour and distance side by side, so that one look is enough for both
const halve = `${seen}
uniform sampler2D map, depth; uniform vec2 uSize;
void main() {
  // The nearest of four pixels, by turns the farthest: so thin things are neither lost nor blown up.
  vec2 px = 1.0 / uSize;
  float a = texture2D(depth, uv0 + px * vec2(-0.5, -0.5)).r, b = texture2D(depth, uv0 + px * vec2(0.5, -0.5)).r, c = texture2D(depth, uv0 + px * vec2(-0.5, 0.5)).r, d = texture2D(depth, uv0 + px * vec2(0.5, 0.5)).r;
  float z = zOf(min(min(a, b), min(c, d)));
  vec3 col = texture2D(map, uv0).rgb;
  if (isnan(col.r + col.g + col.b) || isinf(col.r + col.g + col.b)) col = vec3(0.0);
  gl_FragColor = vec4(max(col / max(1.0, max(col.r, max(col.g, col.b)) / 5.0), 0.0), z);
}`

const around = `${seen}
uniform sampler2D small; uniform vec2 uSize; uniform float uTurn;
const float HALF = 1.5707963;
const int SLICES = 2, STEPS = 7;
float bits(uint v) {
  v -= (v >> 1u) & 0x55555555u; v = (v & 0x33333333u) + ((v >> 2u) & 0x33333333u);
  return float((((v + (v >> 4u)) & 0x0F0F0F0Fu) * 0x01010101u) >> 24u);
}
vec3 at(vec2 uv) { return viewAt(uv, texture2D(small, uv).a); }
void main() {
  vec2 px = 1.0 / uSize;
  vec3 p = at(uv0);
  float z = -p.z;
  if (z > 62.0) { gl_FragColor = vec4(0.0, 0.0, 0.0, 1.0); return; }
  vec3 r = at(uv0 + vec2(px.x, 0.0)) - p, l = p - at(uv0 - vec2(px.x, 0.0)), u = at(uv0 + vec2(0.0, px.y)) - p, d = p - at(uv0 - vec2(0.0, px.y));
  vec3 n = normalize(cross(abs(r.z) < abs(l.z) ? r : l, abs(u.z) < abs(d.z) ? u : d));
  vec3 v = normalize(-p);
  p += n * z * 0.0025;
  float j = grain(gl_FragCoord.xy + uTurn * 5.588238), k = fract(grain(gl_FragCoord.yx + 17.0) + uTurn * 0.618034);
  // Eight metres around, but never more than a part of the picture
  float reach = min(8.0 / z / uVLens.y * 0.5, 0.42);
  vec3 light = vec3(0.0); float free = 0.0;
  for (int s = 0; s < SLICES; s++) {
    float phi = (float(s) + j) * 3.14159265 / float(SLICES);
    vec2 o = vec2(cos(phi), sin(phi));
    vec3 axis = normalize(cross(vec3(o, 0.0), v)), flat0 = n - axis * dot(n, axis);
    float long0 = max(length(flat0), 0.0001);
    vec3 side0 = cross(v, axis);
    float tilt = sign(dot(side0, flat0)) * acos(clamp(dot(flat0, v) / long0, -1.0, 1.0));
    uint seenBits = 0u, dark = 0u;
    for (int i = 0; i < STEPS * 2; i++) {
      float way = i < STEPS ? 1.0 : -1.0, t = (float(i < STEPS ? i : i - STEPS) + k) / float(STEPS);
      vec2 off = o * way * (t * t * reach + 1.5 * px.y);
      off.x *= uVLens.y / uVLens.x;
      vec2 to = uv0 + off;
      if (to.x < 0.0 || to.y < 0.0 || to.x > 1.0 || to.y > 1.0) continue;
      // Exactly in the middle of a pixel, otherwise a flat street seems to have steps and darkens itself.
      to = (floor(to * uSize) + 0.5) * px;
      vec4 c = texture2D(small, to);
      vec3 q = viewAt(to, c.a) - p;
      float far = length(q);
      q /= far;
      // Everything is as thick as half a metre, light passes behind it.
      vec2 h = acos(clamp(vec2(dot(q, v), dot(normalize(q * far - v * 0.5), v)), -1.0, 1.0));
      h = clamp((way * -h + tilt + HALF) / 3.14159265, 0.0, 1.0);
      if (way > 0.0) h = h.yx;
      uint from = uint(h.x * 32.0 + 0.5), many = uint(h.y * 32.0 + 0.5) - from;
      if (many == 0u) continue;
      uint b = (many > 31u ? 0xFFFFFFFFu : ((1u << many) - 1u)) << from;
      light += c.rgb * bits(b & ~seenBits) * max(dot(n, q), 0.0) * smoothstep(12.0, 3.0, far);
      seenBits |= b;
      if (far < 2.2) dark |= b;
    }
    free += 1.0 - bits(dark) / 32.0;
  }
  float count = float(SLICES);
  gl_FragColor = vec4(light / count / 32.0, clamp(free / count, 0.0, 1.0));
}`

// Mixes the noisy new picture into the calm old one, wherever both show the same place.
const settle = `${seen}
uniform sampler2D map, small, old, oldSmall; uniform vec2 uSize; uniform float uCut;
void main() {
  vec4 now = texture2D(map, uv0);
  float z = texture2D(small, uv0).a, was;
  vec2 to = wasAt(worldAt(uv0, z), z, was);
  vec4 mean = now, var0 = now * now;
  for (int i = 0; i < 4; i++) {
    vec4 c = texture2D(map, uv0 + (vec2(float(i & 1), float(i >> 1)) * 2.0 - 1.0) * 1.5 / uSize);
    mean += c; var0 += c * c;
  }
  mean /= 5.0;
  vec4 wide = sqrt(max(var0 / 5.0 - mean * mean, 0.0)) * 1.6 + 0.02;
  bool same = to.x > 0.0 && to.y > 0.0 && to.x < 1.0 && to.y < 1.0 && abs(texture2D(oldSmall, to).a - was) < 0.04 * was + 0.06;
  float k = same ? max(uCut, 0.08) : 1.0;
  vec4 then = texture2D(old, to);
  if (isnan(dot(then, vec4(1.0))) || isinf(dot(then, vec4(1.0)))) then = mean;
  gl_FragColor = mix(k > 0.99 ? now : clamp(then, mean - wide, mean + wide), k > 0.99 ? mean : now, k);
}`

// Smooths without crossing edges
const smooth0 = `
uniform sampler2D map, small; uniform vec2 uStep;
void main() {
  float z = texture2D(small, uv0).a; vec4 sum = texture2D(map, uv0) * 1.5; float all = 1.5;
  for (int i = 0; i < 9; i++) {
    if (i == 4) continue;
    vec2 at = uv0 + (vec2(float(i % 3), float(i / 3)) - 1.0) * uStep;
    float w = max(0.0, 1.0 - abs(texture2D(small, at).a - z) / (0.02 * z + 0.02));
    sum += texture2D(map, at) * w; all += w;
  }
  gl_FragColor = sum / all;
}`

// Picks from a small picture the four points around a pixel that lie at the same distance.
export const gather = /* glsl */ `
vec4 gather(sampler2D map, sampler2D far, vec2 size, vec2 uv, float z) {
  vec2 p = uv * size - 0.5, f = fract(p); p = (floor(p) + 0.5) / size;
  vec4 sum = vec4(0.0); float all = 0.0;
  for (int i = 0; i < 4; i++) {
    vec2 o = vec2(float(i & 1), float(i >> 1)), at = p + o / size, m = mix(1.0 - f, f, o);
    float w = (m.x * m.y + 0.002) / (0.02 + abs(textureLod(far, at, 0.0).a - z) / z);
    sum += textureLod(map, at, 0.0) * w; all += w;
  }
  return sum / all;
}
`

// Puts light, dark corners and air into the picture.
const mix0 = `${seen}${gather}
uniform sampler2D map, depth, small, light, air; uniform vec2 uSize, uAirSize; uniform vec3 uSunWay; uniform vec4 uGive;
// Tiny shadows where things touch the ground: a few steps towards the sun through the depth of the picture
float touch(vec2 uv, float z) {
  vec3 p = viewAt(uv, z), way = uSunWay * (0.16 + 0.012 * z);
  float j = grain(gl_FragCoord.xy + uGive.w * 5.588238), hit = 0.0;
  for (int i = 0; i < 6; i++) {
    float t = (float(i) + j) / 6.0;
    vec3 q = p + way * (0.06 + t);
    vec2 at = q.xy / (-q.z * uVLens.xy) * 0.5 + 0.5 + uVShift * 0.5;
    float over = -q.z - zOf(textureLod(depth, at, 0.0).r);
    hit = max(hit, step(0.004 + z * 0.0015, over) * step(over, 0.25) * (1.0 - t * 0.6));
  }
  return hit;
}
void main() {
  vec3 c = texture2D(map, uv0).rgb;
  float d = texture2D(depth, uv0).r, z = zOf(d);
  // Sides that look away from the sun are dark already, they get no touching shadows.
  vec3 at = viewAt(uv0, z), side = cross(dFdx(at), dFdy(at));
  float facing = dot(side, uSunWay) / max(length(side), 1e-6);
  if (z < 62.0) {
    vec4 l = gather(light, small, uSize, uv0, z);
    float fade = smoothstep(62.0, 36.0, z);
    // Fino stays bright, and light from the street must not wash out the depth of his fur.
    bool fox = foxAt(worldAt(uv0, z));
    float open = 1.0 - min((1.0 - l.a) * uGive.y, 0.9) * fade * (fox ? 0.6 : 1.0);
    if (z < 26.0 && facing > 0.02 && !fox) open *= 1.0 - touch(uv0, z) * uGive.z * smoothstep(0.02, 0.25, facing) * smoothstep(26.0, 16.0, z);
    // The colour of the surface itself is not known. Dividing by its brightness gives a good guess.
    float lum = dot(c, vec3(0.3, 0.55, 0.15));
    vec3 own = c / (lum + 0.2);
    // Bright sunlight and reflections do not come from the sky, corners hardly darken them.
    open = mix(open, 1.0, smoothstep(0.7, 2.6, lum) * 0.7);
    c = c * mix(vec3(0.42, 0.4, 0.52), vec3(1.0), open) + l.rgb * own * uGive.x * (fox ? 0.35 : 1.0) * fade * (0.4 + 0.6 * open);
  }
  c = max(c + gather(air, air, uAirSize, uv0, z).rgb, 0.0);
  gl_FragColor = vec4(c, 1.0);
}`

export class Light {
  constructor(view) {
    const { u } = (this.view = view)
    const size = () => ({ value: new Vector2() })
    this.halve = pass(halve, { ...u, map: tex(), depth: tex(), uSize: size() })
    this.around = pass(around, { ...u, small: tex(), uSize: size(), uTurn: { value: 0 } })
    this.settle = pass(settle, { ...u, map: tex(), small: tex(), old: tex(), oldSmall: tex(), uSize: size(), uCut: { value: 1 } })
    this.smooth = pass(smooth0, { map: tex(), small: tex(), uStep: size() })
    // Strength: colour of the light, dark corners, touching shadows, turn of the grain
    this.mix = pass(mix0, { ...u, map: tex(), depth: tex(), small: tex(), light: tex(), air: tex(), uSize: size(), uAirSize: size(), uSunWay: { value: view.look.now.dir.clone() }, uGive: { value: { x: 2.1, y: 1.8, z: 0.45, w: 0 } } })
    this.all = [this.halve, this.around, this.settle, this.smooth, this.mix]
  }
  resize(target, near, w, h) {
    this.free()
    // Big screens get by with every third pixel.
    const share = w * h > 3e6 ? 3 : 2
    const [x, y] = [w / share, h / share]
    this.small = [target(x, y, near), target(x, y, near)]
    this.old = [target(x, y), target(x, y)]
    this.work = [target(x, y), target(x, y)]
    this.turn = 0
  }
  free() {
    for (const t of [...(this.small || []), ...(this.old || []), ...(this.work || [])]) t.dispose()
    this.small = this.old = this.work = null
  }
  // Distance and colours of this picture
  get now() {
    return this.small[this.turn]
  }
  get before() {
    return this.small[1 - this.turn]
  }
  look(screen, main) {
    this.turn = 1 - this.turn
    const u = this.halve.uniforms
    u.map.value = main.texture
    u.depth.value = main.depthTexture
    u.uSize.value.set(main.width, main.height)
    screen.draw(this.halve, this.now)
  }
  draw(screen) {
    const { turn, small, old, work, view } = this
    const now = small[turn]
    let u = this.around.uniforms
    u.small.value = now.texture
    u.uSize.value.set(now.width, now.height)
    u.uTurn.value = view.count % 32
    screen.draw(this.around, work[0])
    u = this.settle.uniforms
    u.map.value = work[0].texture
    u.small.value = now.texture
    u.old.value = old[1 - turn].texture
    u.oldSmall.value = small[1 - turn].texture
    u.uSize.value.set(now.width, now.height)
    u.uCut.value = view.cut ? 1 : 0
    screen.draw(this.settle, old[turn])
    u = this.smooth.uniforms
    u.small.value = now.texture
    u.map.value = old[turn].texture
    u.uStep.value.set(2.2 / now.width, 2.2 / now.height)
    screen.draw(this.smooth, work[0])
    u.map.value = work[0].texture
    u.uStep.value.set(1 / now.width, 1 / now.height)
    screen.draw(this.smooth, work[1])
  }
  blend(screen, main, air, to) {
    const { small, turn, work, view } = this
    const u = this.mix.uniforms
    u.map.value = main.texture
    u.depth.value = main.depthTexture
    u.small.value = small[turn].texture
    u.light.value = work[1].texture
    u.air.value = air.texture
    u.uSize.value.set(small[turn].width, small[turn].height)
    u.uAirSize.value.set(air.width, air.height)
    u.uSunWay.value.copy(view.look.now.dir).transformDirection(view.u.uVView.value)
    u.uGive.value.w = view.count % 32
    screen.draw(this.mix, to)
  }
  dispose() {
    this.free()
    for (const m of this.all) m.dispose()
  }
}
