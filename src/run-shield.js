import { AddEquation, CustomBlending, DoubleSide, DstColorFactor, Mesh, NoBlending, OneFactor, PlaneGeometry, SphereGeometry, Vector3, Vector4 } from 'three'
import { around, fallen } from './run-glass'
import { KIND, mixed } from './run-particles'
import { free } from './run-surface'

// Seconds until the ball is complete, until it breaks after a hit, and until nothing is left
const BUILD = 0.85
const HOLD = 0.16
const BREAK = 0.42
const SIZE = new Vector3(1.13, 1.17, 1.13)
const MIDDLE = 1.0

// The skin of the ball, the same for all levels. p: place on the ball with radius 1
const skin = /* glsl */ `
uniform vec3 uAt, uSize, uFrom;
uniform vec4 uWob;
// how far it has grown, how far it has gone, seconds since the hit, strength
uniform vec4 uLife;
${around}
float turnFrom(vec3 p) { return acos(clamp(dot(p, uFrom), -0.9999, 0.9999)); }
// Out of round: springy with every step, a dent where something hit it
float swell(vec3 p) {
  float w = uWob.x * (p.y * p.y - 0.4) + uWob.y * p.x * p.y + 0.005 * (sin(p.x * 4.0 + uTime * 2.3) + sin(p.y * 5.0 - uTime * 1.9 + p.z * 3.0));
  if (uLife.z < 1.5) { float a = turnFrom(p); w -= uWob.z * exp(-a * a * 2.2) - uWob.z * 0.25; }
  return w;
}
// Rings that run over the ball from the place of the hit, for the slope of the surface
vec3 ripple(vec3 p) {
  if (uLife.z > 1.5) return vec3(0.0);
  float a = turnFrom(p), front = uLife.z * 6.5 - a;
  float w = sin(front * 11.0) * smoothstep(-0.05, 0.12, front) * exp(-max(front, 0.0) * 1.5) * exp(-uLife.z * 2.2);
  return (p * cos(a) - uFrom) / max(sin(a), 0.05) * w * 0.55;
}
// x: is there any skin yet or still, y: the glowing border of it
vec2 there(vec3 p) {
  if (uLife.x >= 1.3 && uLife.y <= 0.0) return vec2(1.0, 0.0);
  float n = noise2(p.xy * 3.4 + p.z * vec2(2.1, 1.3) + 7.0) * 0.6 + noise2(p.zy * 9.0 + p.x * 5.0) * 0.4;
  float up = uLife.x * 1.12 - (p.y * 0.42 + 0.44 + n * 0.16);
  float on = smoothstep(0.0, 0.035, up), rim = smoothstep(0.13, 0.0, up);
  if (uLife.y > 0.0) {
    float left = turnFrom(p) / 3.1416 * 0.8 + n * 0.3 - uLife.y * 1.15;
    on *= smoothstep(0.0, 0.03, left);
    rim = max(rim, smoothstep(0.075, 0.0, left));
  }
  return vec2(on, rim * on);
}
// Six-sided cells: x = distance to the border, yz = number of the cell
vec3 cells(vec2 p) {
  const vec2 s = vec2(1.0, 1.7320508);
  vec4 c = floor(vec4(p, p - vec2(0.5, 1.0)) / s.xyxy) + 0.5;
  vec4 h = vec4(p - c.xy * s, p - (c.zw + 0.5) * s);
  bool one = dot(h.xy, h.xy) < dot(h.zw, h.zw);
  vec2 q = abs(one ? h.xy : h.zw);
  return vec3(0.5 - max(dot(q, s * 0.5), q.x), one ? c.xy : c.zw + 0.5);
}
// rgb: light of the skin, a: how much of the picture behind it is covered. n looks to the eye, d away from it.
vec4 skin(vec3 p, vec3 n, vec3 d, float front, vec2 state, float calm) {
  float c = clamp(-dot(n, d), 0.0, 1.0), f = 1.0 - c, f2 = f * f, edge = f2 * f2;
  vec3 r = reflect(d, n), at = uAt + p * uSize;
  #ifndef RICH
    vec3 hue = 0.5 + 0.5 * cos(6.2832 * (c * 1.5 + p.y * 0.4 + uTime * 0.05 + vec3(0.0, 0.33, 0.62)));
    vec3 light = skyLight(r, 0.0) * (0.03 + edge * 0.8 * mix(vec3(1.0), hue, 0.4)) + sunIn(r, 0.2);
    light += mix(vec3(0.15, 0.5, 1.0), hue, 0.5) * f2 * 0.16 * front;
    return vec4(light + state.y * vec3(1.0, 0.9, 0.7), edge * 0.6);
  #else
    // The film is thin above and thick below, streams wind through it.
    float slow = uTime * 0.16;
    vec2 q = p.xy * 1.5 + p.z * vec2(1.1, -0.9) + vec2(slow * 0.6, -slow);
    float a = noise2(q * 1.3), b = noise2(q * 2.6 + a * 2.6 + vec2(-slow * 1.4, 4.0));
    float um = 0.4 - 0.15 * p.y + 0.2 * (b - 0.5) + 0.13 * (a - 0.5);
    vec3 hue = thinFilm(um, c);
    float glint = dot(hue, vec3(0.33));
    hue = max(mix(vec3(glint), hue, 1.25), 0.0);
    vec3 env = streetAround(at, r, 0.0);
    vec3 light = env * (hue * (0.009 + 0.62 * f2) * (0.6 + 0.5 * f) + edge * vec3(0.46, 0.54, 0.6));
    light += sunIn(r, 0.25) * (0.35 + 0.65 * front);
    light *= calm;
    // Towards the sun the thick edge gathers its light.
    float ahead = max(dot(d, uSunDir), 0.0);
    light += (uSunColor * 0.12 + uGlow * 0.4) * edge * ahead * ahead * (1.0 - roofed);
    // A cool glow of its own, so that it can be seen in front of everything
    light += mix(vec3(0.08, 0.42, 1.0), hue * vec3(0.7, 1.0, 1.2), 0.45) * (f2 * f * (0.5 + 0.5 * a)) * mix(0.75, 1.0, uAir.z);
    if (front > 0.5) {
      vec3 sky = mix(mix(uSkyMid, uSkyLow, 0.5), vec3(1.0), 0.45), warm = mix(sky, vec3(1.0, 0.72, 0.4), uLamps.w * 0.7);
      vec3 l1 = (vec4(-0.74, 0.66, 0.13, 0.0) * viewMatrix).xyz, l2 = (vec4(0.83, 0.2, 0.52, 0.0) * viewMatrix).xyz;
      light += warm * (window0(r, l1, vec2(0.17, 0.25), 0.02) * 2.4 + window0(r, l2, vec2(0.09, 0.16), 0.03) * 0.8) * (0.75 + 0.5 * hue);
    }
    // Cells of light: they wake where light falls on the ball, where it grows and where it was hit.
    float beat = uLife.z < 1.5 ? exp(-pow(abs(turnFrom(p) - uLife.z * 6.5) * 2.4, 2.0)) * exp(-uLife.z * 1.2) * 2.2 : 0.0;
    float drift = smoothstep(0.62, 0.9, noise2(p.xy * 1.4 + vec2(p.z * 1.7 - uTime * 0.22, uTime * 0.13)));
    float awake = drift * (0.16 + 0.5 * f2) * calm + beat + state.y * state.y * 0.5;
    vec2 chart = p.xy / max(length(p.xy), 0.001) * acos(min(abs(p.z), 0.9999));
    if (awake > 0.01) {
      vec3 h = cells(chart * 5.2 + 40.0);
      float e = fwidth(chart.x) + fwidth(chart.y);
      float pulse = 0.5 + 0.5 * sin(uTime * 2.0 + hash21(h.yz) * 40.0);
      float net = exp(-h.x * h.x / (0.0009 + e * e * 3.0)) * 0.75 + exp(-h.x * 11.0) * 0.45;
      vec3 power = mix(vec3(0.2, 0.62, 1.0), vec3(1.0, 0.86, 0.55), clamp(beat * 0.6 + state.y * 0.5, 0.0, 0.85));
      light += power * awake * (net + 0.22 * pulse * smoothstep(0.0, 0.4, h.x)) * 0.9;
    }
    // Tiny sparks drift upwards on it.
    vec2 g = chart * 4.6 + vec2(sin(uTime * 0.31) * 0.6, -uTime * 0.34), id = floor(g);
    float k = hash21(id + front * 31.0), twinkle = max(sin(uTime * (1.3 + k) + k * 50.0), 0.0);
    vec2 o = fract(g) - 0.5 - (vec2(k, fract(k * 17.3)) - 0.5) * 0.7;
    float s = length(o), wide = 0.02 + 0.5 * fwidth(g.x);
    light += vec3(1.0, 0.93, 0.78) * step(0.66, k) * twinkle * twinkle * (exp(-s * s / (wide * wide)) * 1.8 + 0.02 / (0.03 + s * s * 60.0) * smoothstep(0.4, 0.1, s)) * (0.4 + 0.6 * front);
    float glowing = state.y * state.y; glowing *= glowing;
    light += mix(vec3(1.0, 0.82, 0.5), hue * 1.6, 0.3) * (glowing * 2.4 + glowing * glowing * 3.0);
    return vec4(light, min(edge * 0.75 + state.y * 0.2, 1.0));
  #endif
}
`

// The good levels look at the finished picture through the ball: every pixel meets its front and its back at once.
const lens = /* glsl */ `
uniform sampler2D uShot, uDeep;
uniform vec4 uLens;
uniform vec2 uDot;
varying vec3 vPlace;
${skin}
float farAt(vec2 uv, float slant) { return uLens.z * uLens.w / (uLens.w - texture2D(uDeep, uv).r * (uLens.w - uLens.z)) / slant; }
// The picture at uv + k * way, split into its colours
vec3 split(vec2 uv, vec2 way) {
  #ifdef FINE
    vec3 sum = vec3(0.0);
    for (int i = 0; i < 6; i++) {
      float t = float(i) / 5.0;
      sum += texture2D(uShot, uv + way * (0.8 + 0.4 * t)).rgb * max(vec3(1.0 - t * 2.0, 1.0 - abs(t - 0.5) * 2.5, t * 2.0 - 1.0), 0.0);
    }
    return sum / vec3(1.8, 1.5, 1.8);
  #else
    return vec3(texture2D(uShot, uv + way * 0.82).r, texture2D(uShot, uv + way).g, texture2D(uShot, uv + way * 1.18).b);
  #endif
}
void main() {
  vec2 uv = gl_FragCoord.xy * uDot;
  vec3 d = normalize(vPlace - uEye);
  roofed = roofAt(uAt);
  float slant = max(dot(d, -vec3(viewMatrix[0].z, viewMatrix[1].z, viewMatrix[2].z)), 0.1);
  vec3 o = (uEye - uAt) / uSize, e = d / uSize;
  float a = dot(e, e), b = -dot(o, e) / a;
  // The point of the ray that is nearest to the middle tells how close to the edge it passes.
  vec3 q = o + e * b;
  float r = length(q), rho = 1.0 + swell(q / max(r, 0.001)), rr = r / rho, px = max(fwidth(rr), 0.0005);
  if (rr > 1.0 + px) discard;
  float h = sqrt(max(rho * rho - r * r, 0.0) / a), near = b - h, back = b + h;
  vec3 pF = normalize(o + e * near), pB = normalize(o + e * back);
  vec3 wF = ripple(pF), wB = ripple(pB);
  vec2 sF = there(pF), sB = there(pB);
  // Thick glass at the edge bends the world, the middle stays clear.
  float r2 = rr * rr, r4 = r2 * r2, r8 = r4 * r4;
  vec2 lens0 = 0.5 / (uLens.xy * b);
  vec2 way = (viewMatrix * vec4(q * uSize, 0.0)).xy * lens0 * (0.03 * r4 + 0.3 * r8 * r2) * sF.x;
  way += (viewMatrix * vec4(wF * sF.x + wB * sB.x * 0.6, 0.0)).xy * lens0 * 0.55;
  vec2 to = uv + way;
  to = abs(to); to = 1.0 - abs(1.0 - to);
  way = to - uv;
  float far = farAt(to, slant);
  if (far < near) { way = vec2(0.0); far = farAt(uv, slant); }
  vec3 col = split(uv, way);
  vec3 base = texture2D(uShot, uv).rgb;
  // Fino and the stones below him stand in the light of the ball.
  float inner = smoothstep(back + 0.02, back - 0.06, far) * sF.x;
  col *= 1.0 + vec3(0.12, 0.09, 0.04) * inner * uLife.w * (1.0 + uAir.z);
  vec4 s;
  float behind = smoothstep(-0.04, 0.04, far - back) * sB.x;
  if (behind > 0.0) {
    s = skin(pB, -normalize(pB / uSize) - wB, d, 0.0, sB, 1.0) * vec4(vec3(0.6), 0.5);
    col = mix(col, vec3(0.0), s.a * behind) + s.rgb * behind;
  }
  // Glass swallows a little light where the way through it is long.
  col *= mix(vec3(1.0), vec3(0.66, 0.84, 0.9), r8 * r4 * sF.x);
  // In front of Fino the glass stays clear, only the windows shine there.
  float before = smoothstep(back + 0.02, back - 0.06, farAt(uv, slant));
  s = skin(pF, normalize(pF / uSize) + wF, d, 1.0, sF, 1.0 - 0.8 * before * (1.0 - r8));
  // Inner side of the glass wall: a second, finer line of light
  float wall = exp(-pow(abs(rr - 0.945) / 0.012, 2.0)) * (0.35 + 0.65 * noise2(pF.xy * 3.0 + uTime * 0.2));
  s.rgb += (streetAround(uAt, normalize(q + vec3(0.0, 0.35, 0.0)), 0.3) * 0.35 + vec3(0.03, 0.1, 0.18)) * wall;
  col = mix(col, vec3(0.0), s.a * sF.x) + s.rgb * sF.x;
  gl_FragColor = vec4(mix(base, col, smoothstep(1.0 + px * 0.5, 1.0 - px, rr) * smoothstep(-0.05, 0.05, farAt(uv, slant) - near)), 1.0);
  if (isnan(gl_FragColor.r + gl_FragColor.g + gl_FragColor.b)) gl_FragColor.rgb = base;
}
`

// The ball that protects Fino ("Einlagensicherung"): glass that bends the street behind it, with the colours of a soap
// bubble. The economical levels and the puddles see a simpler ball without refraction.
export class Shield {
  constructor(ctx) {
    this.ctx = ctx
    const { look, glass, scene } = ctx
    this.u = {
      uAt: { value: new Vector3() },
      uSize: { value: SIZE.clone() },
      uFrom: { value: new Vector3(0, -0.15, -1).normalize() },
      uWob: { value: new Vector4() },
      uLife: { value: new Vector4(0, 0, 9, 1) },
    }
    this.lens = new Mesh(
      new PlaneGeometry(2, 2),
      free(look, {
        defines: { RICH: 1 },
        depthTest: false,
        depthWrite: false,
        blending: NoBlending,
        uniforms: { ...this.u, ...glass.u },
        vertexShader: `uniform vec3 uAt, uSize; varying vec3 vPlace;
          void main() {
            vec4 mvPosition = viewMatrix * vec4(uAt, 1.0);
            mvPosition.xy += position.xy * uSize.y * 1.22;
            vPlace = uAt + (vec4(position.xy * uSize.y * 1.22, 0.0, 0.0) * viewMatrix).xyz;
            gl_Position = projectionMatrix * mvPosition;
          }`,
        fragmentShader: lens,
      }),
    )
    glass.scene.add(this.lens)
    this.ball = new Mesh(
      new SphereGeometry(1, 40, 28),
      free(look, {
        ...mixed,
        side: DoubleSide,
        uniforms: this.u,
        vertexShader: `varying vec3 vBall, vPlace; ${skin.slice(0, skin.indexOf('// Rings')).replace(around, 'uniform float uTime;')}
          void main() {
            vBall = position;
            vPlace = uAt + position * uSize * (1.0 + swell(position));
            vec4 mvPosition = viewMatrix * vec4(vPlace, 1.0);
            #include <bend>
            gl_Position = projectionMatrix * mvPosition;
          }`,
        fragmentShader: `varying vec3 vBall, vPlace; ${skin}
          void main() {
            if (vPlace.y < 0.0) discard;
            vec3 p = normalize(vBall);
            vec2 state = there(p);
            if (state.x < 0.01) discard;
            roofed = roofAt(uAt);
            float front = gl_FrontFacing ? 1.0 : 0.0;
            gl_FragColor = skin(p, normalize(p / uSize) * (front * 2.0 - 1.0) + ripple(p), normalize(vPlace - cameraPosition), front, state, 1.0) * mix(0.5, 1.0, front) * state.x;
            #include <tonemapping_fragment>
            #include <colorspace_fragment>
          }`,
      }),
    )
    this.ball.userData.mirror = true
    this.ball.renderOrder = 5
    // Light on the street: a warm pool, a ring where the ball stands and the pattern that glass throws away from the sun.
    this.pool = new Mesh(
      new PlaneGeometry(6, 9, 1, 9).rotateX(-Math.PI / 2).translate(0, 0, 1.6),
      free(look, {
        transparent: true,
        depthWrite: false,
        blending: CustomBlending,
        blendEquation: AddEquation,
        blendSrc: DstColorFactor,
        blendDst: OneFactor,
        polygonOffset: true,
        polygonOffsetFactor: -2,
        polygonOffsetUnits: -2,
        uniforms: this.u,
        vertexShader: `uniform vec3 uAt; varying vec3 vPlace;
          void main() {
            vPlace = vec3(uAt.x, 0.026, uAt.z) + position;
            vec4 mvPosition = viewMatrix * vec4(vPlace, 1.0);
            #include <bend>
            gl_Position = projectionMatrix * mvPosition;
          }`,
        fragmentShader: `uniform vec3 uAt, uSize; uniform vec4 uLife; varying vec3 vPlace; ${fallen}
          void main() {
            vec2 g = vPlace.xz - uAt.xz;
            float r = length(g);
            vec3 k = fallen(vPlace, uAt, uSize, vec3(1.0, 0.86, 0.66), 0.14 + 1.1 * uAir.z);
            float left = clamp(uLife.x, 0.0, 1.0) * (1.0 - clamp(uLife.y * 1.4, 0.0, 1.0));
            float flash = uLife.z < 1.0 ? exp(-uLife.z * 5.0) * 0.9 : 0.0;
            vec2 far = smoothstep(vec2(3.0, 4.4), vec2(2.0, 3.0), abs(g - vec2(0.0, 1.6)));
            gl_FragColor = vec4(k * (left + flash * exp(-r * r * 0.4)) * uLife.w * far.x * far.y, 1.0);
          }`,
      }),
    )
    this.pool.renderOrder = 1
    this.pool.frustumCulled = this.ball.frustumCulled = this.lens.frustumCulled = false
    scene.add(this.ball, this.pool)
    this.grown = 0
    this.squash = { at: 0, v: 0 }
    this.dent = { at: 0, v: 0 }
    this.side = 0
    this.show(false)
  }
  show(on) {
    this.lens.visible = on && this.level > 1
    this.ball.visible = on
    this.pool.visible = on
  }
  hit() {
    this.u.uLife.value.z = 0
    this.dent.v = 2.6
    this.shed = 0
  }
  spring(s, dt, stiff, brake) {
    s.v += (-stiff * s.at - brake * s.v) * dt
    s.at += s.v * dt
  }
  // on: the shield is active. "pose" tells about the steps, see run-fino.js.
  frame(dt, on, root, pose, speed) {
    const { uAt, uSize, uWob, uLife } = this.u
    const { calm } = this.ctx
    const life = uLife.value
    if (on && !this.on) {
      this.grown = 0
      life.y = 0
      life.z = 9
      this.squash.v = calm ? 0 : 1.6
    }
    this.on = on
    life.z += dt
    if (on) this.grown = Math.min(1.35, this.grown + (dt / BUILD) * 1.1)
    // After a hit the ball rings for a moment, then it bursts from there.
    const breaking = !on && this.grown > 0 && life.z < HOLD + BREAK
    if (breaking) life.y = Math.min(1, Math.max(0, (life.z - HOLD) / BREAK))
    else if (!on) this.grown = Math.max(0, life.z < 2 ? 0 : this.grown - dt * 3)
    this.show(on || this.grown > 0)
    if (!on && !this.grown) return
    if (pose.step !== this.step) {
      this.step = pose.step
      if (!calm && root.position.y < 0.05) this.squash.v -= 0.34
    }
    if (dt > 0) {
      const k = Math.min(dt, 0.04)
      this.spring(this.squash, k, 190, 7)
      this.spring(this.dent, k, 240, 9)
      const vx = this.last === undefined ? 0 : (root.position.x - this.last) / dt
      this.side += ((calm || Math.abs(vx) > 40 ? 0 : vx * -0.012) - this.side) * (1 - Math.exp(-9 * dt))
    }
    this.last = root.position.x
    life.x = this.grown
    // It pops up a little too large and settles.
    const pop = 1 - 0.32 * (1 - Math.min(1, this.grown)) ** 2 + (calm ? 0 : Math.sin(Math.min(1, this.grown / 1.3) * Math.PI) * 0.05) + life.y * 0.07
    uSize.value.copy(SIZE).multiplyScalar(pop)
    uAt.value.set(root.position.x, root.position.y + MIDDLE + this.squash.at * 0.05, root.position.z)
    uWob.value.set(this.squash.at, this.side, calm ? 0 : this.dent.at, 0)
    if (breaking && life.y > 0) this.burst(dt, speed)
  }
  // Drops and splinters come off the border while it runs around the ball.
  burst(dt, speed) {
    const { bits } = this.ctx
    const { uAt, uSize, uFrom, uLife } = this.u
    this.shed += (dt / BREAK) * (this.ctx.calm ? 26 : 120) * bits.share
    const p = this.way || (this.way = new Vector3())
    while (this.shed > 1) {
      this.shed--
      const a = Math.min(Math.PI, uLife.value.y * 1.35 * Math.PI + (Math.random() - 0.5) * 0.5)
      const b = Math.random() * Math.PI * 2
      p.set(Math.sin(a) * Math.cos(b), Math.sin(a) * Math.sin(b), uFrom.value.z * Math.cos(a))
      const v = 1.4 + Math.random() * 2.6
      const drop = Math.random() < 0.72
      bits.add(drop ? KIND.pearl : KIND.shard, uAt.value.x + p.x * uSize.value.x, Math.max(0.06, uAt.value.y + p.y * uSize.value.y), uAt.value.z + p.z * uSize.value.z, p.x * v, p.y * v + 1.2, p.z * v * 0.6 - speed * 0.75, skinTint(), drop ? 0.03 + Math.random() ** 3 * 0.09 : 0.06 + Math.random() * 0.08, 0.7 + Math.random() * 0.6, { fall: 6.5, drag: 0.9 })
    }
  }
  quality(level) {
    this.level = level
    // Good levels need the simple ball only for the mirror in puddles.
    this.ball.layers.set(level > 1 ? 1 : 0)
    // What a level never shows gets no shader either.
    if (level > 1) this.ctx.scene.add(this.pool)
    else this.ctx.scene.remove(this.pool)
  }
  dispose() {
    for (const m of [this.lens, this.ball, this.pool]) m.geometry.dispose(), m.material.dispose()
  }
}
const tints = [[0.55, 0.85, 1], [1, 0.9, 0.7], [0.8, 0.7, 1], [0.6, 1, 0.9], [1, 1, 1]].map(([r, g, b]) => ({ r, g, b }))
const skinTint = () => tints[Math.floor(Math.random() * tints.length)]
