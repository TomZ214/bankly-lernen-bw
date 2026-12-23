import { BackSide, HalfFloatType, LinearFilter, LinearMipmapLinearFilter, Mesh, SphereGeometry, Vector2, Vector3, Vector4, WebGLRenderTarget } from 'three'
import { cloudColour, Clouds, window3 } from './run-clouds'
import { Far, Flyers, ranges } from './run-far'
import { Horizon } from './run-horizon'
import { free } from './run-surface'

// Things that only belong to one time of day: veils = thin clouds very high up, aurora = northern lights
const extras = [
  { veil: 1, aurora: 0 },
  { veil: 0.35, aurora: 0 },
  { veil: 0.9, aurora: 0 },
  { veil: 0.3, aurora: 1 },
]

const domeShader = /* glsl */ `
varying vec3 p;
uniform vec4 uVeil, uStreak;
uniform vec3 uStreakTo;
uniform vec2 uBow0;
// Rainbow with its paler twin outside. A real one never stands below the sun, but nobody minds.
vec3 bow(vec3 d) {
  float r = acos(clamp(dot(d, vec3(0.052, -0.21, -0.9763)), -1.0, 1.0));
  float t = (0.548 - r) / 0.05, u = (r - 0.665) / 0.07;
  vec3 one = clamp(1.0 - abs(vec3(t) - vec3(0.18, 0.47, 0.78)) * vec3(3.4, 3.2, 3.4), 0.0, 1.0);
  one = one * one * (3.0 - 2.0 * one) + vec3(0.22, 0.0, 0.3) * smoothstep(0.2, 0.0, abs(t - 0.95));
  vec3 two = clamp(1.0 - abs(vec3(u) - vec3(0.2, 0.5, 0.8)) * 3.2, 0.0, 1.0);
  // Between the two it is a little darker, inside a little brighter.
  return one * 0.27 + two * 0.05 + 0.035 * smoothstep(0.52, 0.44, r) - 0.02 * smoothstep(0.0, 0.3, t + 1.2) * step(t, 0.0);
}
// Ice clouds: long threads, combed by the wind
float veil(vec2 q, float slide) {
  q = mat2(0.86, -0.5, 0.5, 0.86) * q + vec2(slide, 0.0);
  vec4 wide = texture(uNoise, vec3(q * vec2(0.09, 0.16), 0.2 + uTime * 0.0012));
  vec4 thin = texture(uNoise, vec3(q * vec2(0.16, 0.95) + wide.rg * 0.22, 0.7));
  return smoothstep(0.42, 0.82, wide.g) * smoothstep(0.25, 0.95, thin.g * 0.75 + thin.b * 0.4);
}
vec3 stars(vec3 d) {
  vec2 q = vec2(atan(d.x, -d.z), asin(clamp(d.y, -1.0, 1.0))) * 46.0;
  vec3 sum = vec3(0.0);
  for (int i = 0; i < 2; i++) {
    vec2 cell = floor(q), at = fract(q) - 0.5;
    float r = hash21(cell + 7.0), much = i == 0 ? 0.62 : 0.8;
    if (r > much) {
      vec2 off = vec2(hash21(cell + 31.0), hash21(cell + 57.0)) - 0.5;
      float big = (r - much) / (1.0 - much);
      big = 0.15 + big * big * big;
      float l = length(at - off * 0.7);
      float beat = 0.72 + 0.28 * sin(uTime * (1.2 + r * 2.6) + r * 400.0) * uVeil.w;
      sum += mix(vec3(0.7, 0.82, 1.0), vec3(1.0, 0.86, 0.7), hash21(cell + 91.0)) * (smoothstep(0.1, 0.0, l) * 2.6 + exp(-l * 16.0) * 0.5) * big * beat;
    }
    q *= 2.1;
  }
  return sum;
}
vec3 aurora(vec3 d) {
  vec3 sum = vec3(0.0);
  float az = atan(d.x, -d.z);
  for (int i = 0; i < 3; i++) {
    float k = float(i);
    float fold = texture(uNoise, vec3(az * 0.36 + k * 0.31, uTime * 0.009 + k * 0.4, 0.5)).g - 0.5;
    float foot = 0.17 + k * 0.055 + fold * 0.4;
    float up = d.y - foot;
    if (up < -0.02) continue;
    float ray = texture(uNoise, vec3(az * 1.5 + fold * 1.4, uTime * 0.018, k * 0.3)).b;
    float light = smoothstep(-0.02, 0.012, up) * exp(-up * (8.0 + 12.0 * (1.0 - ray))) * (0.25 + ray * ray * 1.7);
    sum += mix(vec3(0.05, 0.85, 0.5), vec3(0.42, 0.16, 0.95), smoothstep(0.02, 0.2, up)) * light * 0.32;
  }
  return sum;
}
void main() {
  vec3 d = normalize(p);
  vec3 c = skyBase(d);
  float s = dot(d, uSunDir), near = max(1.0 - s, 0.0);
  float night = uAir.z;
  vec4 clouds = cloudLight(cloudData(d), d);
  #if LEVEL > 0
    if (clouds.a < 0.995) {
  #endif
  if (uSky.z > 0.01) c += stars(d) * uSky.z * smoothstep(0.02, 0.16, d.y) * smoothstep(0.004, 0.03, near);
  #if LEVEL > 0
    if (uVeil.y > 0.01) c += aurora(d) * uVeil.y;
    // Shooting star: "uStreak" = start and age, "uStreakTo" = way
    if (uStreak.w > 0.0) {
      vec3 to = d - uStreak.xyz;
      float along = dot(to, uStreakTo) / dot(uStreakTo, uStreakTo);
      float off = length(to - uStreakTo * along);
      float head = uStreak.w * 1.6;
      c += vec3(0.75, 0.88, 1.0) * smoothstep(0.0028, 0.0, off) * smoothstep(head - 0.5, head, along) * step(along, head) * smoothstep(1.0, 0.5, uStreak.w) * 5.0;
    }
  #endif
  // Sun by day, moon with its dark plains by night
  float moon = smoothstep(0.42, 0.68, night);
  float disc = mix(smoothstep(0.00034, 0.00026, near), smoothstep(0.00062, 0.00052, near), moon);
  vec3 face = uSunColor * 1.6;
  if (moon > 0.0 && disc > 0.0) {
    vec3 side = normalize(cross(vec3(0.0, 1.0, 0.0), uSunDir));
    vec2 q = vec2(dot(d, side), dot(d, cross(uSunDir, side))) / 0.034;
    float seas = noise2(q * 2.1 + 4.0) * 0.65 + noise2(q * 5.0) * 0.35;
    face = mix(face, vec3(0.86, 0.93, 1.1) * (1.05 - 0.55 * smoothstep(0.4, 0.66, seas)) * (0.75 + 0.35 * sqrt(max(1.0 - dot(q, q), 0.0))) * 1.05, moon);
  }
  c = mix(c, face, disc);
  // Corona and a faint ring of ice crystals
  c += uGlow * (exp(-near * 1100.0) * 0.7 + exp(-near * 160.0) * 0.22) * (1.0 - disc);
  float ring = acos(clamp(s, -1.0, 1.0)) - mix(0.3, 0.16, moon);
  c += uGlow * exp(-ring * ring * (ring < 0.0 ? 9000.0 : 1600.0)) * 0.09;
  #if LEVEL > 0
    // High veils stand far behind the heaped clouds and move much slower.
    vec2 q = d.xz / (max(d.y, 0.0) + 0.09);
    float ice = veil(q, uVeil.z) * uVeil.x * smoothstep(0.03, 0.2, d.y);
    vec3 iceLight = mix(uSkyLow, vec3(1.0), 0.25) * 0.62 + uSunColor * (0.05 + 0.17 * exp(-near * 14.0)) * (1.0 - night * 0.8);
    iceLight *= 1.0 - 0.72 * night;
    c = mix(c, iceLight, ice * (0.62 - 0.35 * night));
    }
  #endif
  #if LEVEL > 1
    // Far away it is still raining: slanted curtains below the clouds
    if (uBow0.y > 0.01 && d.y < 0.3) {
      float az = atan(d.x, -d.z) + d.y * 0.22;
      vec4 n = texture(uNoise, vec3(az * 0.55, 0.4 + uTime * 0.002, 0.2));
      vec4 m = texture(uNoise, vec3(az * 3.4 + d.y * 0.3, d.y * 0.25 + uTime * 0.03, 0.6));
      float fall = smoothstep(0.52, 0.8, n.g) * (0.55 + 0.7 * m.b) * smoothstep(0.3, 0.12, d.y + 0.08 * m.r);
      c = mix(c, uSkyMid * 0.42 + uSkyLow * 0.12, fall * 0.62 * uBow0.y);
    }
  #endif
  c = c * (1.0 - clouds.a) + clouds.rgb;
  #if LEVEL > 0
    if (uBow0.x > 0.01) c = max(c + bow(d) * uBow0.x * smoothstep(-0.02, 0.1, d.y) * (1.0 - 0.45 * clouds.a), 0.0);
  #endif
  gl_FragColor = vec4(c, 1.0);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`

// Sky, clouds, stars and the mountains on the horizon
export class Sky {
  constructor(ctx) {
    const { scene, look } = ctx
    this.look = look
    this.clouds = new Clouds(ctx)
    this.calm = ctx.calm
    this.drift = 0
    this.rest = 5
    const uniforms = {
      ...this.clouds.u,
      // thin high clouds, aurora, how far the high clouds have moved, twinkling
      uVeil: { value: new Vector4(1, 0, 0, ctx.calm ? 0 : 1) },
      uStreak: { value: new Vector4() },
      // rainbow, distant rain
      uBow0: { value: new Vector2() },
      uStreakTo: { value: new Vector3(0, -1, 0) },
    }
    this.u = uniforms
    this.far = new Far(ctx, this.clouds)
    this.flyers = new Flyers(ctx, this.clouds)
    this.horizon = new Horizon(ctx)
    this.dome = new Mesh(
      new SphereGeometry(300, 32, 20),
      free(look, {
        side: BackSide,
        depthWrite: false,
        uniforms,
        defines: { LEVEL: 2 },
        vertexShader: 'varying vec3 p; void main() { p = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); gl_Position.z = gl_Position.w * 0.999999; }',
        fragmentShader: window3 + cloudColour + domeShader,
      }),
    )
    // Drawn after everything solid, so only the pixels that show the sky cost something
    this.dome.renderOrder = 10
    this.dome.frustumCulled = false
    // What surfaces see of the clouds: see skyLight() in run-surface.js
    this.mirror = new WebGLRenderTarget(256, 128, { type: HalfFloatType, depthBuffer: false, generateMipmaps: true, minFilter: LinearMipmapLinearFilter, magFilter: LinearFilter })
    this.reflect = this.clouds.pass(window3 + cloudColour + ranges + `
      void main() {
        vec3 d = skyFrom(gl_FragCoord.xy / vec2(256.0, 128.0));
        vec4 near = landscape(d);
        gl_FragColor = near + cloudLight(cloudData(d), d) * (1.0 - near.a);
      }`, { ...uniforms, ...this.far.u })
    look.u.uClouds.value = this.mirror.texture
    this.count = 0
    scene.add(this.dome)
  }
  quality(level) {
    this.clouds.quality(level)
    this.far.quality(level)
    this.flyers.quality(level)
    this.horizon.quality(level)
    this.dome.material.defines = level ? { LEVEL: level, CRISP: 1 } : { LEVEL: 0 }
    this.dome.material.needsUpdate = true
    this.level = level
    this.count = 0
  }
  // Runs before the scene is drawn. "travel" is the way covered so far, "part" the share of the stage.
  frame(dt, camera, travel, part) {
    this.dome.position.copy(camera.position)
    const fresh = this.look.jumped
    this.clouds.frame(dt, travel)
    this.far.frame(dt, travel, fresh)
    this.flyers.frame(dt, camera, travel, fresh)
    this.horizon.frame(dt, camera, part, fresh)
    this.high(dt, travel, fresh, part)
    if (fresh || this.count++ % (this.level ? 6 : 30) === 0) this.clouds.draw(this.reflect, this.mirror)
  }
  // Veils, aurora and shooting stars
  high(dt, travel, snap, part) {
    const { uVeil, uStreak, uStreakTo, uBow0 } = this.u
    const goal = extras[this.look.stage]
    const k = snap ? 1 : 1 - Math.exp(-0.5 * dt)
    const v = uVeil.value
    v.x += (goal.veil - v.x) * k
    v.y += (goal.aurora - v.y) * k
    if (v.y < 0.01) v.y = 0
    v.z = (travel * 0.0012 + (this.drift += dt * (this.calm ? 0.002 : 0.008))) % 100
    // The rainbow greets everyone who leaves the tunnel and fades when the street is dry.
    const wet = this.look.stage === 1
    const b = uBow0.value
    b.x += ((wet ? Math.min(1, Math.max(0, (0.72 - part) * 4)) : 0) - b.x) * k
    b.y += ((wet ? 1 : this.look.stage === 2 ? 0.35 : 0) - b.y) * k
    // The first shooting star comes when Fino leaves the covered bridge.
    if (this.look.stage !== 3) this.greeted = false
    else if (!this.greeted && part < 0.05) this.greeted = true, this.rest = 0.25
    const s = uStreak.value
    if (s.w > 0) {
      s.w += dt / 1.1
      if (s.w > 1) s.w = 0
    } else if (this.look.stage === 3 && !this.calm && (this.rest -= dt) < 0) {
      this.rest = 7 + Math.random() * 9
      const az = (Math.random() - 0.5) * 0.5
      const way = Math.random() < 0.5 ? -1 : 1
      s.set(Math.sin(az), 0.36 + Math.random() * 0.06, -Math.cos(az), 0)
      const l = Math.hypot(s.x, s.y, s.z)
      s.set(s.x / l, s.y / l, s.z / l, 0.001)
      uStreakTo.value.set(way * 0.2, -0.09, 0)
    }
  }
  dispose() {
    this.look.u.uClouds.value = this.look.clear
    this.dome.geometry.dispose()
    this.dome.material.dispose()
    this.mirror.dispose()
    this.reflect.dispose()
    this.far.dispose()
    this.flyers.dispose()
    this.horizon.dispose()
    this.clouds.dispose()
  }
}
