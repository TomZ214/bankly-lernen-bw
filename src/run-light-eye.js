import { CanvasTexture, HalfFloatType, NearestFilter, RepeatWrapping, WebGLRenderTarget } from 'three'
import { pass, tex } from './run-light-view'

// The eye gets used to dark and bright places: a picture of one single point holds how bright the last second was (r), how
// bright the journey was before (g), and what that means for the exposure (b). In a tunnel the picture slowly opens up,
// outside the light is dazzling for a moment. Over time everything returns to the look of the town.
const look = `
uniform sampler2D map, old; uniform vec3 uPace;
void main() {
  float sum = 0.0, all = 0.0;
  for (int i = 0; i < 64; i++) {
    vec2 q = (vec2(float(i % 8), float(i / 8)) + 0.5 + (fract(uPace.z * vec2(0.618, 0.755)) - 0.5) * 0.9) / 8.0;
    float w = 1.2 - distance(q, vec2(0.5, 0.45));
    vec3 c = texture2D(map, q).rgb;
    if (isnan(c.r + c.g + c.b) || isinf(c.r + c.g + c.b)) c = vec3(0.2);
    sum += clamp(log2(dot(c, vec3(0.25, 0.6, 0.15)) + 0.02), -5.0, 1.5) * w; all += w;
  }
  float now = sum / all;
  vec4 o = texture2D(old, vec2(0.5));
  if (isnan(o.r + o.g)) o.rg = vec2(now);
  float quick = uPace.x > 0.99 ? now : mix(o.r, now, uPace.x), slow = uPace.x > 0.99 ? now : mix(o.g, now, uPace.y);
  gl_FragColor = vec4(quick, slow, clamp(exp2((slow - quick) * 0.42), 0.72, 1.5), 1.0);
}`

export class Eye {
  constructor() {
    this.look = pass(look, { map: tex(), old: tex(), uPace: { value: { x: 1, y: 1, z: 0 } } })
    this.turn = 0
    this.time = 0
    this.gap = 0
  }
  resize() {
    this.old ??= [0, 1].map(() => new WebGLRenderTarget(1, 1, { type: HalfFloatType, minFilter: NearestFilter, magFilter: NearestFilter, depthBuffer: false }))
    this.first = true
  }
  get now() {
    return this.old[this.turn]
  }
  draw(screen, from, time, cut) {
    const dt = Math.min(0.1, Math.max(0, time - this.time))
    this.time = time
    const u = this.look.uniforms
    u.map.value = from.texture
    u.old.value = this.now.texture
    const p = u.uPace.value
    p.x = this.first || cut ? 1 : 1 - Math.exp(-dt * 1.5)
    // The slow value moves in larger steps, smaller ones would be lost: the picture has only eleven bits.
    this.gap += dt
    p.y = this.gap > 0.5 ? 1 - Math.exp(-this.gap * 0.07) : 0
    if (p.y) this.gap = 0
    p.z = (p.z + 1) % 64
    this.first = false
    this.turn = 1 - this.turn
    screen.draw(this.look, this.now)
  }
  free() {
    this.old?.forEach((t) => t.dispose())
    this.old = null
  }
  dispose() {
    this.free()
    this.look.dispose()
  }
}

// Dust and faint streaks on the glass of the lens, painted once
export function dirt() {
  const n = 256
  const c = document.createElement('canvas')
  c.width = c.height = n
  const x = c.getContext('2d')
  x.fillStyle = '#000'
  x.fillRect(0, 0, n, n)
  let seed = 11
  const r = () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646
  x.globalCompositeOperation = 'lighter'
  for (let i = 0; i < 90; i++) {
    const size = i < 14 ? 14 + r() * 26 : 1.5 + r() * 7
    const [a, b, strong] = [r() * n, r() * n, (i < 14 ? 0.1 : 0.3) * (0.3 + r())]
    // Drawn at all sides, so that the picture can repeat
    for (const [dx, dy] of [[0, 0], [n, 0], [-n, 0], [0, n], [0, -n]]) {
      const g = x.createRadialGradient(a + dx, b + dy, 0, a + dx, b + dy, size)
      g.addColorStop(0, `rgba(255,255,255,${strong * 0.6})`)
      g.addColorStop(0.75, `rgba(255,255,255,${strong})`)
      g.addColorStop(1, 'rgba(255,255,255,0)')
      x.fillStyle = g
      x.fillRect(a + dx - size, b + dy - size, size * 2, size * 2)
    }
  }
  const t = new CanvasTexture(c)
  t.wrapS = t.wrapT = RepeatWrapping
  return t
}
