import { Vector2 } from 'three'
import { pass, seen, tex } from './run-light-view'

// Smooth edges and calm stones for the best level: every picture is drawn a part of a pixel further, and the last ones are
// laid over it at the place where they belong now. What does not fit to its neighbours is thrown away, so nothing leaves
// a trail behind.
const blend = `${seen}
uniform sampler2D map, depth, old, oldSmall; uniform vec2 uSize; uniform float uCut;
// A broken pixel (not a number) would stay in all later pictures and grow.
vec3 pack0(vec3 c) { if (isnan(c.r + c.g + c.b) || isinf(c.r + c.g + c.b)) return vec3(0.0); c /= 1.0 + max(c.r, max(c.g, c.b)); return vec3(dot(c, vec3(0.25, 0.5, 0.25)), dot(c, vec3(0.5, 0.0, -0.5)), dot(c, vec3(-0.25, 0.5, -0.25))); }
vec3 open0(vec3 c) { c = vec3(c.x + c.y - c.z, c.x + c.z, c.x - c.y - c.z); return max(c / max(1.0 - max(c.r, max(c.g, c.b)), 0.004), 0.0); }
vec3 before0(vec2 uv) {
  // Sharp curve through the old pixels with five looks
  vec2 p = uv * uSize, c = floor(p - 0.5) + 0.5, f = p - c;
  vec2 w0 = f * (-0.5 + f * (1.0 - 0.5 * f)), w1 = 1.0 + f * f * (-2.5 + 1.5 * f), w2 = f * (0.5 + f * (2.0 - 1.5 * f)), w3 = f * f * (-0.5 + 0.5 * f);
  vec2 w = w1 + w2, a = (c - 1.0) / uSize, b = (c + w2 / w) / uSize, d = (c + 2.0) / uSize;
  vec4 s = vec4(pack0(texture2D(old, vec2(b.x, a.y)).rgb), 1.0) * w.x * w0.y + vec4(pack0(texture2D(old, vec2(a.x, b.y)).rgb), 1.0) * w0.x * w.y + vec4(pack0(texture2D(old, b).rgb), 1.0) * w.x * w.y + vec4(pack0(texture2D(old, vec2(d.x, b.y)).rgb), 1.0) * w3.x * w.y + vec4(pack0(texture2D(old, vec2(b.x, d.y)).rgb), 1.0) * w.x * w3.y;
  return s.rgb / s.a;
}
void main() {
  vec2 px = 1.0 / uSize;
  // The nearest of the neighbours decides how the pixel moves, so edges move with their thing.
  vec2 near = uv0; float d = texture2D(depth, uv0).r;
  for (int i = 0; i < 4; i++) {
    vec2 at = uv0 + (vec2(float(i & 1), float(i >> 1)) * 2.0 - 1.0) * px;
    float e = texture2D(depth, at).r;
    if (e < d) { d = e; near = at; }
  }
  float z = zOf(d), was;
  vec3 place = worldAt(near, z);
  vec2 to = uv0 - near + wasAt(place, z, was);
  vec3 c = pack0(texture2D(map, uv0).rgb), mean = c, var0 = c * c;
  for (int i = 0; i < 9; i++) {
    if (i == 4) continue;
    vec3 s = pack0(texture2D(map, uv0 + (vec2(float(i % 3), float(i / 3)) - 1.0) * px).rgb);
    mean += s; var0 += s * s;
  }
  mean /= 9.0;
  vec3 wide = sqrt(max(var0 / 9.0 - mean * mean, 0.0)) * 1.15 + 0.0008;
  float k = foxAt(place) ? 0.2 : 0.085;
  if (uCut > 0.5 || to.x < 0.0 || to.y < 0.0 || to.x > 1.0 || to.y > 1.0) k = 1.0;
  else if (z > 170.0) {
    // Stars are smaller than a pixel. They may stay, unless something stood in front of them a moment ago.
    float free = 1e6;
    for (int i = 0; i < 4; i++) free = min(free, texture2D(oldSmall, to + (vec2(float(i & 1), float(i >> 1)) * 2.0 - 1.0) * px * 3.0).a);
    if (free > 170.0) wide *= 3.0;
    else k = 0.5;
  }
  vec3 o = k > 0.99 ? c : before0(to);
  // Pull the old colour towards the middle until it fits.
  vec3 off = (o - mean) / wide;
  float m = max(abs(off.x), max(abs(off.y), abs(off.z)));
  if (m > 1.0) o = mean + (o - mean) / m;
  gl_FragColor = vec4(open0(mix(o, c, k)), 1.0);
}`

// Copies the calm picture. In a sprint everything but Fino is smeared along its way.
const copy = `${seen}
uniform sampler2D map, small; uniform float uRush;
void main() {
  vec3 c = texture2D(map, uv0).rgb;
  if (uRush > 0.01) {
    float z = texture2D(small, uv0).a, was;
    vec3 place = worldAt(uv0, z);
    if (!foxAt(place)) {
      vec2 way = (uv0 - wasAt(place, z, was)) * uRush;
      way *= min(1.0, 0.035 / max(length(way), 0.0001));
      float j = grain(gl_FragCoord.xy) - 0.5, all = 1.0;
      for (int i = 1; i < 8; i++) {
        vec2 at = uv0 + way * ((float(i) + j) / 7.0 - 0.5);
        float e = texture2D(small, at).a, w = foxAt(worldAt(at, e)) ? 0.0 : 1.0;
        c += texture2D(map, at).rgb * w; all += w;
      }
      c /= all;
    }
  }
  gl_FragColor = vec4(c, 1.0);
}`

export class Still {
  constructor(view) {
    this.view = view
    const { u } = view
    this.blend = pass(blend, { ...u, map: tex(), depth: tex(), old: tex(), oldSmall: tex(), uSize: { value: new Vector2() }, uCut: { value: 1 } })
    this.copy = pass(copy, { ...u, map: tex(), small: tex(), uRush: { value: 0 } })
    this.all = [this.blend, this.copy]
  }
  resize(target, w, h, depthTexture) {
    this.free()
    this.old = [target(w, h), target(w, h)]
    // Particles are drawn on top of the calm picture, so it needs the distances, too.
    this.clean = target(w, h, { depthBuffer: true, depthTexture })
    this.turn = 0
  }
  free() {
    this.old?.forEach((t) => t.dispose())
    this.clean?.dispose()
    this.old = this.clean = null
  }
  draw(screen, map, depth, small, smallBefore, rush) {
    const { old, view } = this
    this.turn = 1 - this.turn
    let u = this.blend.uniforms
    u.map.value = map.texture
    u.depth.value = depth
    u.old.value = old[1 - this.turn].texture
    u.oldSmall.value = smallBefore.texture
    u.uSize.value.set(map.width, map.height)
    u.uCut.value = view.cut ? 1 : 0
    screen.draw(this.blend, old[this.turn])
    u = this.copy.uniforms
    u.map.value = old[this.turn].texture
    u.small.value = small.texture
    u.uRush.value = rush
    // Clearing would also wipe the distances of the main picture.
    const { renderer } = screen
    renderer.autoClear = false
    screen.draw(this.copy, this.clean)
    renderer.autoClear = true
  }
  dispose() {
    this.free()
    for (const m of this.all) m.dispose()
  }
}
