import { Vector2, Vector4 } from 'three'
import { pass, seen, tex } from './run-light-view'
import { air } from './run-surface'

// Light that becomes visible in the air: the way from the eye to every pixel is walked in a few steps, and each step asks
// the shadow picture whether the sun shines there. So beams stand between houses, trees and gates, and clouds of mist
// drift through them. By night the lanterns get soft halos. A small picture is enough, time smooths it.
const march = `${air}${seen}
uniform sampler2D depth; uniform highp sampler2DShadow uShade; uniform mat4 uShadeAt; uniform float uTurn, uHalf; uniform vec4 uGold, uThick;
// Sunlight at an ordinary place. The good level has no single beams, there full sun is the usual thing.
#if STEPS > 9
  const float USUAL = 0.85;
#else
  const float USUAL = 0.98;
#endif
// Trees and roofs let the light through in single beams. They stand still in the direction of the sun, so that all of them
// seem to come from it.
float beamAt(vec3 p) {
  vec2 q = p.xz - uSunDir.xz / max(uSunDir.y, 0.12) * p.y, along = normalize(uSunDir.xz);
  float n = noise2(vec2(dot(q, vec2(along.y, -along.x)) * 1.7, dot(q, along) * uSunDir.y * 1.2 + uTime * 0.07));
  return mix(1.0, smoothstep(0.25, 0.8, n) * 2.0, min(uThick.x * 1.8, 0.8));
}
float mistAt(vec3 p) {
  float up = max(p.y, 0.0), low = exp(-up * 0.26);
  vec2 q = p.xz * 0.11 + vec2(uTime * 0.05, uTime * 0.11) + p.y * vec2(0.13, 0.21);
  float n = noise2(q);
  #if STEPS > 9
    n = n * 0.62 + noise2(q * 2.7 + vec2(-uTime * 0.09, p.y * 0.5)) * 0.38;
  #endif
  return 0.2 * exp(-up * 0.07) + low * uThick.x * smoothstep(0.18, 0.85, n) * 2.4;
}
// Light of a lamp along the whole way through the air, without steps: this integral has an exact answer. It ends softly a
// few metres away, so that the night between the lamps stays dark. Most of the light falls down like a cone.
float halo(vec3 lamp, vec3 way, float far, float size) {
  float b = dot(lamp, way), h = sqrt(max(dot(lamp, lamp) - b * b, 0.0) + size);
  vec3 q = way * clamp(b, 0.0, far) - lamp;
  float down = 0.3 + 0.7 * smoothstep(0.2, -0.85, q.y / (length(q) + 0.2)), away = dot(q, q);
  return (atan((far - b) / h) + atan(b / h)) / h * down / (1.0 + away * 0.16) * smoothstep(30.0, 6.0, away);
}
void main() {
  float d = texture2D(depth, uv0).r, z = zOf(d), end = min(z, 60.0);
  float j = grain(gl_FragCoord.xy + uTurn * 5.588238);
  vec3 ray = normalize(worldAt(uv0, 20.0) - uEye);
  float s = max(dot(ray, uSunDir), 0.0);
  float shine = 0.16 + 0.5 * pow(s, 4.0) + 0.45 * pow(s, 24.0);
  float beam = 0.0, veil = 0.0, before = 0.0;
  for (int i = 0; i < STEPS; i++) {
    float t = (float(i) + j) / float(STEPS), way = 0.6 + (end - 0.6) * t * t, next = 0.6 + (end - 0.6) * pow((float(i) + 1.0) / float(STEPS), 2.0);
    vec3 p = worldAt(uv0, way);
    // The haze in run-surface.js already contains the light of an ordinary place. Only the difference counts here: more
    // in the beams, less in the shadows between them. So the picture keeps its colours instead of getting milky.
    float open = USUAL;
    vec3 at = (uShadeAt * vec4(p, 1.0)).xyz;
    vec2 rim = min(at.xy, vec2(1.0, uHalf) - at.xy) * vec2(1.0, 1.0 / uHalf);
    float edge = smoothstep(0.0, 0.08, min(rim.x, rim.y));
    if (edge > 0.0 && at.z < 1.0) open = mix(open, textureLod(uShade, vec3(at.xy, at.z - 0.0004), 0.0), edge);
    #if STEPS > 9
      open *= beamAt(p);
    #endif
    float m = mistAt(p) * (next - before) * exp(-way * 0.012);
    before = next;
    beam += (open - USUAL) * m;
    veil += open * m;
  }
  vec3 c = uSunColor * (max(beam, 0.0) + veil * 0.025) * shine * uThick.y;
  c -= (uSkyLow * 0.5 + uGlow * pow(s, 5.0) * 0.4) * min(max(-beam, 0.0) * uThick.z, 0.17);
  if (uLamps.w > 0.01) {
    vec3 way = normalize(viewAt(uv0, 1.0));
    float far = z * length(viewAt(uv0, 1.0)), gold = 0.0;
    float first = floor((-uEye.z - uLamps.y) / uLamps.x) + 1.0;
    for (int i = 0; i < LAMPS * 2; i++) {
      float side = i < LAMPS ? -1.0 : 1.0, n = float(i < LAMPS ? i : i - LAMPS);
      vec3 lamp = toView(vec3(side * (uLamps.z - 0.55) + (side < 0.0 ? 0.0 : smoothstep(0.5, 0.9, uAir.z) * 1.05), 3.45, -((first + n) * uLamps.x + uLamps.y)));
      gold += halo(lamp, way, far, 0.12) * smoothstep(1.0, 7.0, -lamp.z) * smoothstep(float(LAMPS), float(LAMPS) - 1.0, n) / (1.0 + max(-lamp.z, 0.0) * 0.012);
    }
    c += vec3(1.0, 0.6, 0.27) * gold * uLamps.w * uThick.w;
  }
  // The open vault
  if (uGold.w > 0.01) {
    vec3 way = normalize(viewAt(uv0, 1.0));
    c += vec3(1.0, 0.68, 0.26) * halo(toView(uGold.xyz), way, z * length(viewAt(uv0, 1.0)), 1.2) * uGold.w;
  }
  gl_FragColor = vec4(c, z);
}`

// Smooths over time where the old picture shows the same place, otherwise over the neighbours.
const settle = `${seen}
uniform sampler2D map, old; uniform vec2 uSize; uniform float uCut;
void main() {
  vec4 now = texture2D(map, uv0);
  float z = now.a, was, all = 1.0;
  vec3 mean = now.rgb, lo = now.rgb, hi = now.rgb;
  for (int i = 0; i < 8; i++) {
    // Three by three points: exactly there the grain of march adds up to nothing.
    int k = i < 4 ? i : i + 1;
    vec4 c = texture2D(map, uv0 + (vec2(float(k % 3), float(k / 3)) - 1.0) / uSize);
    float w = 1.0 / (1.0 + abs(c.a - z) * 6.0 / z);
    mean += c.rgb * w; all += w;
    lo = min(lo, c.rgb); hi = max(hi, c.rgb);
  }
  mean /= all;
  #ifdef CALMER
    vec2 to = wasAt(worldAt(uv0, z), z, was);
    vec4 o = texture2D(old, to);
    if (uCut < 0.5 && to.x > 0.0 && to.y > 0.0 && to.x < 1.0 && to.y < 1.0 && abs(o.a - was) < 0.15 * was + 0.3) mean = mix(clamp(o.rgb, lo, hi), mean, 0.07);
  #endif
  gl_FragColor = vec4(mean, z);
}`

// For the good level, which adds the air in the last step: four points around the pixel, the ones at its distance count.
export const spread = /* glsl */ `
vec3 spread0(sampler2D map, vec2 size, vec2 uv, float z) {
  vec2 p = uv * size - 0.5, f = fract(p); p = (floor(p) + 0.5) / size;
  vec3 sum = vec3(0.0); float all = 0.0;
  for (int i = 0; i < 4; i++) {
    vec2 o = vec2(float(i & 1), float(i >> 1)), m = mix(1.0 - f, f, o);
    vec4 c = textureLod(map, p + o / size, 0.0);
    float w = (m.x * m.y + 0.002) / (0.04 + abs(c.a - z) / z);
    sum += c.rgb * w; all += w;
  }
  return sum / all;
}
`

export class Air {
  constructor(view) {
    this.view = view
    const { u, look } = view
    const size = () => ({ value: new Vector2() })
    this.march = pass(march, { ...look.u, ...u, depth: tex(), uShade: tex(), uShadeAt: { value: null }, uHalf: { value: 1 }, uTurn: { value: 0 }, uGold: { value: new Vector4() }, uThick: { value: new Vector4() } }, { defines: { STEPS: 8, LAMPS: 2 } })
    this.settle = pass(settle, { ...u, map: tex(), old: tex(), uSize: size(), uCut: { value: 1 } })
    this.vault = this.march.uniforms.uGold.value
    this.all = [this.march, this.settle]
  }
  resize(target, near, w, h, level) {
    this.free()
    const share = level > 2 ? (w * h > 3e6 ? 5 : 3.5) : 5
    const [x, y] = [w / share, h / share]
    this.fresh = target(x, y, near)
    this.old = level > 2 ? [target(x, y, near), target(x, y, near)] : [target(x, y, near)]
    this.turn = 0
    const best = level > 2
    this.march.defines = { STEPS: best ? 22 : 8, LAMPS: best ? 5 : 3 }
    this.settle.defines = best ? { CALMER: 1 } : {}
    this.march.needsUpdate = this.settle.needsUpdate = true
  }
  free() {
    this.fresh?.dispose()
    this.old?.forEach((t) => t.dispose())
    this.fresh = this.old = null
  }
  get now() {
    return this.old[this.turn]
  }
  draw(screen, main, sun) {
    const { view, old } = this
    const { now } = view.look
    let u = this.march.uniforms
    const { shadow } = sun
    u.depth.value = main.depthTexture
    u.uShade.value = shadow.map.depthTexture
    u.uShadeAt.value = shadow.matrix
    u.uHalf.value = 1 / shadow._frameExtents.y
    u.uTurn.value = old.length > 1 ? view.count % 32 : 0
    // Mist, sunlight in it, darkness of the shadows in it, lanterns
    u.uThick.value.set(now.mist, (old.length > 1 ? 0.019 : 0.025) * (1 - now.night * 0.2), 0.12, 0.05 + now.mist * 0.04)
    screen.draw(this.march, this.fresh)
    const last = old[this.turn]
    this.turn = (this.turn + 1) % old.length
    u = this.settle.uniforms
    u.map.value = this.fresh.texture
    u.old.value = old.length > 1 ? last.texture : null
    u.uSize.value.set(this.fresh.width, this.fresh.height)
    u.uCut.value = view.cut ? 1 : 0
    screen.draw(this.settle, this.now)
  }
  dispose() {
    this.free()
    for (const m of this.all) m.dispose()
  }
}
