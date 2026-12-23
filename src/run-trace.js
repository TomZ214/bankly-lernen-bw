import { HalfFloatType, LinearFilter, RGBAFormat, Vector2, Vector4, WebGLRenderTarget } from 'three'
import { baker, sheet } from './run-bake'

// What Fino leaves behind: a strip of ground that keeps up with him. r = height of the water, g = height one step
// before, b = how far the wind he makes pushes the grass (it gets up again slowly), a = the side it is pushed to.
// Puddles, lake and meadow read it, so his steps make real rings and the meadow opens around him.
const WIDE = 20
const LONG = 30
const STEP = 1 / 60

export const traced = /* glsl */ `
uniform highp sampler2D uTrace; uniform vec4 uTraceAt; // x and z of the corner, 1 / width, 1 / length (0 = switched off)
vec4 traceAt(vec2 at) {
  vec2 q = (at - uTraceAt.xy) * uTraceAt.zw;
  vec2 edge = smoothstep(vec2(0.0), vec2(0.06), q) * smoothstep(vec2(1.0), vec2(0.94), q);
  return textureLod(uTrace, q, 0.0) * edge.x * edge.y * step(0.0001, uTraceAt.z);
}
// How far the meadow is pushed aside, with sign
float pushedAt(vec2 at) { vec4 t = traceAt(at); return t.b * t.a; }
// Slope of the water
vec2 rippled(vec2 at) {
  vec2 d = vec2(0.07, 0.0);
  return vec2(traceAt(at - d.xy).r - traceAt(at + d.xy).r, traceAt(at - d.yx).r - traceAt(at + d.yx).r);
}
`

export class Trace {
  constructor({ renderer, look }) {
    this.renderer = renderer
    this.look = look
    this.u = { uTrace: { value: look.clear }, uTraceAt: { value: new Vector4(0, 0, 0, 0) } }
    const v4 = () => new Vector4()
    this.v = {
      map: { value: null },
      // Size of a point, way the strip has moved since the last step in points
      px: { value: new Vector2() }, moved: { value: new Vector2() }, area: { value: v4() },
      // x, z, radius, strength of up to six pushes into the water
      push_: { value: Array.from({ length: 6 }, v4) },
      // x, z and strength of the wind he makes while he runs
      press_: { value: v4() },
      fresh: { value: 1 },
    }
    this.material = baker(
      `uniform highp sampler2D map; uniform vec2 px, moved; uniform vec4 area, push_[6], press_; uniform float fresh;
      vec4 get(vec2 o) { vec2 q = at + (moved + o) * px; return textureLod(map, q, 0.0) * step(0.0, q.x) * step(q.x, 1.0) * step(0.0, q.y) * step(q.y, 1.0); }
      void main() {
        if (fresh > 0.5) { gl_FragColor = vec4(0.0); return; }
        vec4 c = get(vec2(0.0));
        float around = get(vec2(1.0, 0.0)).r + get(vec2(-1.0, 0.0)).r + get(vec2(0.0, 1.0)).r + get(vec2(0.0, -1.0)).r;
        float corners = get(vec2(1.0, 1.0)).r + get(vec2(-1.0, 1.0)).r + get(vec2(1.0, -1.0)).r + get(vec2(-1.0, -1.0)).r;
        // The wave equation; the corners keep the rings round.
        float next = 2.0 * c.r - c.g + 0.32 * ((around * 0.8 + corners * 0.2) - 4.0 * c.r);
        next = mix(next, (around + c.r) * 0.2, 0.02) * 0.984;
        vec2 here = area.xy + at * area.zw;
        for (int i = 0; i < 6; i++) {
          float d = length(here - push_[i].xy) / push_[i].z;
          next += push_[i].w * exp(-d * d * 3.0) * (1.0 - d * d * 1.6);
        }
        // Wide across the street, short along it: it reaches the meadow on both sides.
        vec2 to = here - press_.xy, part = to / vec2(5.4, 1.5);
        float near = exp(-dot(part, part)) * press_.z;
        float pressed = max(c.b * 0.975 - 0.0004, near);
        float side = near >= c.b * 0.975 && near > 0.02 ? clamp(to.x * 0.4, -1.0, 1.0) : c.a;
        gl_FragColor = vec4(clamp(next, -1.0, 1.0), clamp(c.r, -1.0, 1.0), max(pressed, 0.0), side * step(0.001, pressed));
      }`,
      this.v,
    )
    this.sheet = sheet(this.material)
    this.pushes = []
    for (let i = 0; i < 6; i++) this.v.push_.value[i].set(0, 0, 1, 0)
    this.n = 0
    this.rest = 0
  }
  quality(level) {
    this.drop()
    this.res = [0, 0, 11, 15][level]
    this.u.uTrace.value = this.look.clear
    this.u.uTraceAt.value.z = 0
  }
  attach() {
    this.v.fresh.value = 1
  }
  // Something falls into the water. Only the last six of one picture count.
  push(x, z, radius, power) {
    if (this.res) this.v.push_.value[this.n++ % 6].set(x, z, radius, power)
  }
  frame(dt, x, z, wind) {
    if (!this.res) return
    const w = WIDE * this.res
    const h = LONG * this.res
    const { u, v } = this
    this.maps ??= [0, 1].map(() => new WebGLRenderTarget(w, h, { type: HalfFloatType, format: RGBAFormat, minFilter: LinearFilter, magFilter: LinearFilter, depthBuffer: false }))
    this.rest = Math.min(this.rest + dt, STEP * 3)
    // He stands closer to the lower end of the strip: what lies behind him is seen longer.
    const cell = 1 / this.res
    const cx = -WIDE / 2
    const cz = Math.round((z - LONG * 0.62) / cell) * cell
    const before = this.renderer.getRenderTarget()
    v.px.value.set(1 / w, 1 / h)
    while (this.rest >= STEP) {
      this.rest -= STEP
      const old = u.uTraceAt.value
      v.moved.value.set(0, v.fresh.value ? 0 : Math.round((cz - old.y) * this.res))
      if (Math.abs(v.moved.value.y) > h) v.fresh.value = 1
      v.area.value.set(cx, cz, WIDE, LONG)
      v.press_.value.set(x, z, wind, 0)
      const [from, to] = this.maps
      v.map.value = from.texture
      this.renderer.setRenderTarget(to)
      this.renderer.render(this.sheet.scene, this.sheet.camera)
      this.maps.reverse()
      old.set(cx, cz, 1 / WIDE, 1 / LONG)
      u.uTrace.value = to.texture
      v.fresh.value = 0
      for (const p of v.push_.value) p.w = 0
      this.n = 0
    }
    this.renderer.setRenderTarget(before)
  }
  drop() {
    this.maps?.forEach((m) => m.dispose())
    this.maps = null
    this.v.fresh.value = 1
    this.rest = STEP
  }
  dispose() {
    this.drop()
    this.sheet.dispose()
    this.material.dispose()
  }
}
