import { AddEquation, CustomBlending, DynamicDrawUsage, Float32BufferAttribute, InstancedBufferAttribute, InstancedBufferGeometry, Mesh, OneFactor, OneMinusSrcAlphaFactor } from 'three'
import { free } from './run-surface'

// Colours are written premultiplied: alpha 0 adds light, alpha 1 covers. So one draw call can do both.
export const mixed = {
  transparent: true,
  depthWrite: false,
  blending: CustomBlending,
  blendEquation: AddEquation,
  blendSrc: OneFactor,
  blendDst: OneMinusSrcAlphaFactor,
}
export const plate = () => {
  const g = new InstancedBufferGeometry()
  g.setAttribute('position', new Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3))
  g.setIndex([0, 1, 2, 0, 2, 3])
  return g
}
// Shapes of the particles. drop: water, pearl: ball of glass, shard: splinter of glass that turns, crown: water that a shoe
// or a fish throws up
export const KIND = { spark: 0, glow: 1, smoke: 2, paper: 3, floorRing: 4, ring: 5, star: 6, drop: 7, pearl: 8, shard: 9, crown: 10, leaf: 3.4 }
const SIZE = 1800
const put = (list, i, a, b, c, d) => {
  list[i] = a
  list[i + 1] = b
  list[i + 2] = c
  list[i + 3] = d
}

// All flying particles. The graphics chip moves them; the program only writes their start values into a ring buffer.
export class Particles {
  constructor({ scene, look }) {
    this.share = 1
    this.clock = 0
    const g = plate()
    this.parts = ['aFrom', 'aSpeed', 'aTint', 'aKind'].map((name) => {
      const a = new InstancedBufferAttribute(new Float32Array(SIZE * 4), 4)
      a.setUsage(DynamicDrawUsage)
      g.setAttribute(name, a)
      return a
    })
    this.now = { value: 0 }
    this.mesh = new Mesh(
      g,
      free(look, {
        ...mixed,
        uniforms: { uNow: this.now },
        vertexShader: `attribute vec4 aFrom, aSpeed, aTint, aKind; uniform float uNow; uniform vec3 uEye;
          varying vec2 at; varying vec4 tint; varying vec4 state; varying float thin;
          void main() {
            float t = uNow - aFrom.w, k = t / max(aSpeed.w, 0.001), kind = aKind.x, seed = aKind.w;
            at = position.xy; tint = aTint; state = vec4(kind, k, seed, 1.0); thin = 1.0;
            if (t < 0.0 || k >= 1.0 || aSpeed.w <= 0.0) { gl_Position = vec4(2.0, 2.0, 2.0, 1.0); return; }
            float drag = max(aKind.z, 0.001), slow = exp(-drag * t);
            // Exact path with air resistance and gravity
            vec3 fall = vec3(0.0, -aKind.y / drag, 0.0);
            vec3 p = aFrom.xyz + fall * t + (aSpeed.xyz - fall) * (1.0 - slow) / drag;
            vec3 v = fall + (aSpeed.xyz - fall) * slow;
            float size = aTint.w;
            // Confetti right in front of the camera would hide the street.
            if (kind > 2.5 && kind < 3.5) size *= smoothstep(1.5, 5.0, distance(p, uEye));
            // Beside the quay the lake lies lower than the street.
            if (kind > 6.5) { if (p.y < (p.x > 6.0 ? -0.62 : 0.0)) size = 0.0; }
            else if (kind < 3.5 && p.y < 0.05) p.y = 0.05 + (0.05 - p.y) * 0.3 * exp(-t);
            if (kind > 2.5 && kind < 3.5) p.xz += vec2(sin(t * 5.0 + seed * 40.0), cos(t * 4.0 + seed * 30.0)) * 0.16;
            vec4 mvPosition;
            if (kind > 3.5 && kind < 4.5) {
              float r = size * (1.0 - pow(1.0 - k, 3.0));
              mvPosition = modelViewMatrix * vec4(p + vec3(position.x, 0.0, position.y) * r, 1.0);
            } else {
              mvPosition = modelViewMatrix * vec4(p, 1.0);
              float far = max(-mvPosition.z, 0.5);
              if (kind < 0.5 || (kind > 6.5 && kind < 8.5)) {
                // Drawn out along the way they fly while the shutter is open. What gets longer gets thinner.
                vec2 way = (modelViewMatrix * vec4(v, 0.0)).xy;
                float len = length(way);
                way = len > 0.01 ? way / len : vec2(0.0, 1.0);
                float wide = size * (kind < 0.5 ? 0.62 : 1.0), pull = min(len * (kind < 0.5 ? 0.026 : 0.011), size * (kind < 0.5 ? 14.0 : 3.0));
                // Never thinner than a pixel, or it would flicker: paler instead.
                float least = far * 0.0009;
                thin = min(1.0, wide / least);
                wide = max(wide, least);
                mvPosition.xy += way * (position.y * (wide + pull) - (kind < 0.5 ? pull * 0.7 : 0.0)) + vec2(way.y, -way.x) * position.x * wide;
                state.w = wide / (wide + pull);
              } else if ((kind > 2.5 && kind < 3.5) || (kind > 8.5 && kind < 9.5)) {
                float a = t * (4.0 + seed * 6.0) + seed * 60.0, b = t * (7.0 + seed * 5.0) + seed * 9.0;
                vec2 q = vec2(position.x, position.y * cos(b)) * size * min(1.0, (1.0 - k) * 4.0);
                // How the light falls on it while it turns
                state.w = kind > 8.5 ? cos(b * 2.0 + 0.7) : 0.55 + 0.45 * abs(cos(b + 0.6));
                mvPosition.xy += mat2(cos(a), sin(a), -sin(a), cos(a)) * q;
              } else if (kind > 9.5) {
                mvPosition.xy += position.xy * size + vec2(0.0, size * 0.62);
              } else {
                float grow = kind > 4.5 && kind < 5.5 ? 1.0 - pow(1.0 - k, 3.0) : kind > 1.5 && kind < 2.5 ? 0.4 + 0.9 * sqrt(k) : 1.0;
                vec2 q = position.xy;
                if (kind > 5.5 && kind < 6.5) { float a = (seed - 0.5) * 0.9 + t * (seed - 0.5) * 2.0; q = mat2(cos(a), sin(a), -sin(a), cos(a)) * q; }
                mvPosition.xy += q * size * grow;
              }
            }
            #include <bend>
            thin *= exp(mvPosition.z * 0.012);
            gl_Position = projectionMatrix * mvPosition;
          }`,
        fragmentShader: `varying vec2 at; varying vec4 tint; varying vec4 state; varying float thin;
          // Crown of water: a ring of film that leans outwards, with fingers at its upper edge. y: height, x: around
          vec2 film(float x, float y, float side, float k, float seed) {
            float wide = 0.34 + 0.3 * sqrt(k), lean = 1.0 + max(y, 0.0) * 0.55;
            float u = x / (wide * lean);
            if (abs(u) > 1.0) return vec2(0.0);
            float deep = sqrt(1.0 - u * u) * side, turn0 = atan(u, deep) * 1.9 + seed * 60.0;
            float up = y + deep * wide * 0.42;
            float finger = pow(noise2(vec2(turn0 * 2.4, seed * 9.0 + k * 1.5)), 1.5) * 0.9 + 0.22 + 0.25 * noise2(vec2(turn0 * 6.0, k * 3.0));
            float high = finger * 1.15 * sin(min(k * 1.25 + 0.12, 1.0) * 3.1416) * (1.0 - 0.25 * k);
            float in0 = smoothstep(high + 0.03, high - 0.03, up) * smoothstep(-0.03, 0.03, up);
            float rim = smoothstep(0.16, 0.0, abs(up - high + 0.05)) + pow(abs(u), 6.0) * 0.8;
            return vec2(in0, rim * in0);
          }
          void main() {
            float kind = state.x, k = state.y, r = length(at), left = 1.0 - k;
            vec4 c = vec4(0.0);
            if (kind < 0.5) {
              // Ember: white-hot head, its own colour behind it, redder and weaker towards the end
              float reach = 1.0 / max(state.w, 0.02), y = at.y * reach, top = reach - 1.0;
              float t = clamp((y + reach) / (top + reach), 0.0, 1.0), x = at.x / (0.12 + 0.88 * t), ahead = max(y - top, 0.0);
              float body = exp(-x * x * 7.0 - ahead * ahead * 7.0) * t * t * smoothstep(1.0, 0.7, abs(at.x));
              float head = exp(-(at.x * at.x + (y - top) * (y - top)) * 16.0);
              vec3 cool = mix(tint.rgb * tint.rgb * vec3(1.1, 0.75, 0.6), tint.rgb, left);
              c = vec4((cool * body * 1.9 + mix(cool, vec3(1.0), 0.6) * head * 4.0) * min(left * 1.6, 1.0) * (1.0 - k * 0.4 * (0.5 + 0.5 * sin(k * 40.0 + state.z * 50.0))), 0.0);
            } else if (kind < 1.5) c = vec4(tint.rgb * (1.7 * pow(max(0.0, 1.0 - r), 2.4) + 2.6 * exp(-r * r * 46.0)) * left * min(1.0, k * 9.0), 0.0);
            else if (kind < 2.5) {
              // A small cloud: round, lit from the side of the sun, torn at the edge while it fades
              float n1 = noise2(at * 2.1 + state.z * 50.0), n2 = noise2(at * 5.2 - state.z * 30.0 + k * 1.5);
              float puff = max(0.0, 1.0 - r) * (0.5 + 0.7 * n1 + 0.4 * n2);
              float a = smoothstep(0.02 + k * 0.22, 0.62, puff) * left * sqrt(left) * min(1.0, k * 12.0) * 0.62;
              vec3 n = normalize(vec3(at + (vec2(n1, n2) - 0.5) * 0.9, sqrt(max(1.0 - r * r, 0.05))));
              float sun = dot(n, (viewMatrix * vec4(uSunDir, 0.0)).xyz);
              c = vec4(tint.rgb * (uSkyMid * 0.4 + uSkyLow * 0.35 * (0.8 + 0.3 * n.y) + uSunColor * (0.03 + 0.1 * max(sun * 0.6 + 0.4, 0.0))) * a, a);
            } else if (kind < 3.5) {
              if (kind > 3.2) {
                // A pointed leaf with a pale rib and a stalk
                float y = at.y * 0.5 + 0.5, wide = 0.62 * sqrt(max(y * (1.0 - y), 0.0)) * (1.35 - y * 0.8) * 2.0;
                if (abs(at.x) > max(wide, y < 0.16 ? 0.07 : 0.0)) discard;
                float rib = abs(at.x), side = smoothstep(0.05, 0.0, abs(fract((y - rib * 0.9) * 5.0) - 0.5)) * step(0.05, rib);
                c.rgb = vec3(0.8 + 0.35 * smoothstep(0.1, 0.0, rib) + 0.1 * side - 0.25 * smoothstep(0.55, 1.0, rib / max(wide, 0.01)) + 0.12 * sign(at.x));
              } else {
                // Paper with a bend and a gleam that runs over it
                vec2 q = abs(at);
                if (length(max(q - 0.8, 0.0)) > 0.2) discard;
                c.rgb = vec3(0.8 + 0.3 * at.y * sin(state.z * 40.0) + 0.9 * smoothstep(0.25, 0.0, abs(at.y - (state.w - 0.75) * 4.0)));
              }
              c = vec4(c.rgb * tint.rgb * (uSkyMid * 0.4 + uSkyLow * 0.35 + 0.18 + uSunColor * 0.1) * 1.5 * state.w, 1.0);
            } else if (kind < 5.5) {
              // A wave of pressure: sharp in front, soft and torn behind
              float w = kind < 4.5 ? 0.3 : 0.22, turn0 = atan(at.y, at.x), edge = 1.0 - r;
              float band = smoothstep(0.0, 0.035, edge) * smoothstep(w, 0.0, edge);
              float torn = noise2(vec2(abs(turn0) * 5.0 + state.z * 40.0, k * 4.0)), fine = noise2(vec2(abs(turn0) * 17.0, edge * 9.0 + k * 6.0));
              band *= band * (0.3 + 0.8 * torn + 0.5 * fine);
              float line = exp(-pow(abs(edge - 0.045) / 0.022, 2.0)) * (0.4 + 0.6 * torn);
              c = vec4((tint.rgb * (band * 2.1 + smoothstep(1.0, 0.2, r) * step(r, 1.0) * 0.05) + mix(tint.rgb, vec3(1.0), 0.5) * line * 1.3) * left * left, 0.0);
            } else if (kind < 6.5) {
              // A glint like in a lens: two fine long rays, two short ones, a soft round light
              vec2 q = abs(at), d = abs(vec2(at.x + at.y, at.x - at.y)) * 0.7071;
              float ray = exp(-q.x * 26.0) * pow(max(1.0 - q.y, 0.0), 2.5) + exp(-q.y * 26.0) * pow(max(1.0 - q.x, 0.0), 2.5);
              float less = exp(-d.x * 30.0) * pow(max(1.0 - d.y * 2.0, 0.0), 2.0) + exp(-d.y * 30.0) * pow(max(1.0 - d.x * 2.0, 0.0), 2.0);
              float beat = sin(k * 3.1416);
              c = vec4((tint.rgb * (ray * 1.6 + less * 0.7 + exp(-r * r * 14.0) * 0.5) + vec3(1.0, 0.97, 0.9) * exp(-r * r * 160.0) * 3.5) * beat * beat, 0.0);
            } else if (kind < 8.5) {
              // A drop is a small lens: it shows sky below and street above, a hot spot from the sun and a bright edge.
              if (r > 1.0) discard;
              vec3 n = vec3(at, sqrt(max(1.0 - r * r, 0.0)));
              float edge = pow(1.0 - n.z, 2.0), soft = smoothstep(1.0, 0.75, r);
              bool glass = kind > 7.5;
              vec3 sky = mix(uSkyLow, uSkyMid, 0.5) * uSky.w, through = mix(sky, (uSkyMid * 0.3 + uSkyLow * 0.3) * 0.3, smoothstep(-0.45, 0.5, at.y));
              vec3 hue = glass ? tint.rgb * (0.55 + 0.45 * cos(6.2832 * (n.z * 1.3 + state.z * 3.0 + vec3(0.0, 0.33, 0.62)))) + 0.25 : tint.rgb;
              float hot = exp(-dot(at - vec2(-0.3, 0.42), at - vec2(-0.3, 0.42)) * 22.0) + 0.4 * exp(-dot(at - vec2(0.35, -0.5), at - vec2(0.35, -0.5)) * 14.0);
              float a = (glass ? 0.25 + 0.5 * edge : 0.5 + 0.3 * edge) * soft * min(left * 3.0, 1.0);
              c = vec4(hue * (through * a * 1.1 + sky * edge * (glass ? 0.9 : 0.45) * soft) + (uSunColor * 0.16 + uSkyMid * 0.5 + uLamps.w * vec3(0.9, 0.55, 0.25)) * hot * soft, a);
              c *= min(left * 3.0, 1.0);
            } else if (kind < 9.5) {
              // Splinter: three edges that catch the light, clear in the middle
              float s = state.z * 6.2832;
              float e = min(min(dot(at, vec2(cos(s), sin(s))) + 0.42, dot(at, vec2(cos(s + 1.9), sin(s + 1.9))) + 0.34), dot(at, vec2(cos(s + 4.1), sin(s + 4.1))) + 0.5);
              if (e < 0.0) discard;
              float flash = pow(max(state.w, 0.0), 14.0), rim = smoothstep(0.16, 0.0, e);
              vec3 hue = 0.6 + 0.4 * cos(6.2832 * (state.w * 0.7 + e + vec3(0.0, 0.33, 0.62)));
              c = vec4(mix(uSkyLow, uSkyMid, 0.5) * (0.12 + 0.75 * rim) * mix(tint.rgb, hue, 0.5) + tint.rgb * flash * (0.12 + 2.4 * rim * rim + 0.5 * smoothstep(0.4, -0.6, at.y + at.x)), 0.14 + 0.25 * rim) * min(left * 4.0, 1.0);
            } else {
              vec2 back = film(at.x, at.y * 0.95 + 0.5, -1.0, k, state.z), front = film(at.x, at.y * 0.95 + 0.5, 1.0, k, state.z);
              vec3 sky = mix(uSkyLow, uSkyMid, 0.5) * uSky.w;
              float a = max(front.x * 0.3 + front.y * 0.32, back.x * 0.16) * left;
              c = vec4(tint.rgb * sky * (a * 0.55 + (front.y * 0.55 + back.y * 0.3) * left) + (uSunColor * 0.05 + uLamps.w * vec3(0.3, 0.18, 0.08)) * (front.y * front.y + back.y * back.y * 0.5) * left, a);
            }
            if (c.a + c.r + c.g + c.b < 0.004) discard;
            gl_FragColor = c * min(1.0, thin * 1.1);
            #include <tonemapping_fragment>
            #include <colorspace_fragment>
          }`,
      }),
    )
    this.mesh.frustumCulled = false
    this.mesh.renderOrder = 6
    this.clear()
    scene.add(this.mesh)
  }
  clear() {
    this.next = this.pending = 0
    this.until = this.tailUntil = 0
    this.mesh.visible = false
    this.mesh.geometry.instanceCount = 0
    for (const part of this.parts) part.clearUpdateRanges()
  }
  // One particle. "delay" lets it start later.
  add(kind, x, y, z, vx, vy, vz, color, size, life, { fall = 0, drag = 1, delay = 0 } = {}) {
    const i = this.next * 4
    const [from, speed, tint, extra] = this.parts
    put(from.array, i, x, y, z, this.clock + delay)
    put(speed.array, i, vx, vy, vz, life)
    put(tint.array, i, color.r, color.g, color.b, size)
    put(extra.array, i, kind, fall, drag, Math.random())
    this.until = Math.max(this.until, this.clock + delay + life)
    this.pending++
    this.next = (this.next + 1) % SIZE
    // On wrap, the previous lap (including delayed effects) can still be on screen.
    if (!this.next) this.tailUntil = this.until
  }
  many(n) {
    return Math.max(1, Math.round(n * this.share))
  }
  // Uploads only what is new.
  frame(dt) {
    this.clock += dt
    this.now.value = this.clock
    if (this.clock >= this.until) {
      if (this.mesh.visible || this.pending) this.clear()
      return
    }
    this.mesh.visible = true
    this.mesh.geometry.instanceCount = this.clock < this.tailUntil ? SIZE : this.next
    if (!this.pending) return
    const from = this.next - this.pending
    for (const a of this.parts) {
      if (this.pending >= SIZE) a.addUpdateRange(0, SIZE * 4)
      else if (from >= 0) a.addUpdateRange(from * 4, this.pending * 4)
      else {
        a.addUpdateRange((SIZE + from) * 4, -from * 4)
        if (this.next) a.addUpdateRange(0, this.next * 4)
      }
      a.needsUpdate = true
    }
    this.pending = 0
  }
  dispose() {
    this.mesh.geometry.dispose()
    this.mesh.material.dispose()
  }
}
