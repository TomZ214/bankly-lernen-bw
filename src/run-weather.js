import { InstancedBufferAttribute, Mesh, Vector2 } from 'three'
import { mixed, plate } from './run-particles'
import { free } from './run-surface'

// Things that fill the air around the camera: pollen in the morning light, rain, leaves and petals, fireflies, wind.
// Each piece lives in a box that wraps around the camera, so nothing has to be moved by the program.
const kinds = {
  pollen: { n: 130, box: [20, 7, 34], stage: 0 },
  leaves: { n: 46, box: [24, 9, 40], stage: 0 },
  rain: { n: 420, box: [20, 13, 30], stage: 1 },
  splash: { n: 90, box: [9, 1, 26], stage: 1 },
  petals: { n: 110, box: [24, 9, 40], stage: 2 },
  fireflies: { n: 120, box: [22, 4, 44], stage: 3 },
  wind: { n: 60, box: [13, 8, 40], stage: -1 },
}
const names = Object.keys(kinds)
const move = {
  pollen: 'p = wrap(seed.xyz * box + vec3(uTime * 0.25, sin(uTime * 0.4 + seed.w * 40.0) * 0.4, uTime * 0.12));',
  leaves: 'p = wrap(seed.xyz * box + vec3(uTime * 0.9 + sin(uTime * 1.1 + seed.w * 30.0) * 0.9, -uTime * (0.7 + seed.w * 0.5), uTime * 0.3 + cos(uTime + seed.w * 20.0) * 0.5));',
  rain: 'p = wrap(seed.xyz * box + vec3(uTime * 1.4, -uTime * (15.0 + seed.w * 5.0), 0.0));',
  splash: 'float t = uTime * 2.6 + seed.w * 7.0, n = floor(t); age = fract(t); p = wrap(vec3(hash21(vec2(n, seed.x * 90.0)), 0.0, hash21(vec2(seed.y * 90.0, n))) * box); p.y = 0.03;',
  petals: 'p = wrap(seed.xyz * box + vec3(uTime * 0.7 + sin(uTime * 0.9 + seed.w * 30.0) * 1.1, -uTime * (0.45 + seed.w * 0.35), uTime * 0.25 + cos(uTime * 0.8 + seed.w * 20.0) * 0.6));',
  fireflies: 'p = wrap(seed.xyz * box + vec3(sin(uTime * 0.7 + seed.w * 50.0), sin(uTime * 0.9 + seed.w * 70.0) * 0.5, cos(uTime * 0.6 + seed.w * 60.0)) * 1.1); p.x += sign(p.x) * 2.6;',
  wind: 'p = wrap(seed.xyz * box + vec3(0.0, 0.0, uTime * 34.0)); p.xy = uEye.xy + normalize(p.xy - uEye.xy + 0.01) * (2.6 + 2.2 * seed.w);',
}
const shape = {
  pollen: 'mvPosition.xy += position.xy * (0.014 + 0.02 * seed.w);',
  leaves: 'tumble(0.1 + 0.05 * seed.w);',
  petals: 'tumble(0.062 + 0.03 * seed.w);',
  rain: 'mvPosition.xy += position.x * vec2(0.009, 0.0) + position.y * vec2(-0.03, 0.34);',
  splash: 'mvPosition = viewMatrix * vec4(p + vec3(position.x, 0.0, position.y) * (0.03 + 0.17 * age), 1.0);',
  fireflies: 'mvPosition.xy += position.xy * (0.12 + 0.1 * seed.w);',
  wind: 'mvPosition = viewMatrix * vec4(p + vec3(0.0, 0.0, position.y * (0.8 + seed.w)), 1.0); mvPosition.xy += normalize(vec2(-(p.y - uEye.y), p.x - uEye.x) + 0.001) * position.x * 0.008;',
}
const paint = {
  pollen: 'float a = max(0.0, 1.0 - r); float s = pow(max(dot(ray, uSunDir), 0.0), 6.0); c = vec4(uSunColor * a * a * (0.1 + 0.9 * s) * (0.6 + 0.4 * sin(uTime * 2.0 + seed0.w * 50.0)), 0.0);',
  leaves: 'vec2 q = vec2(at.x * (1.5 + 0.7 * at.y), at.y); if (length(q) > 1.0) discard; vec3 col = mix(vec3(0.86, 0.42, 0.06), vec3(0.55, 0.62, 0.1), step(0.55, seed0.w)); c = vec4(col * lit(), 1.0);',
  petals: 'vec2 q = vec2(at.x * (1.25 - 0.45 * at.y), at.y); if (length(q) > 1.0 || (at.y > 0.72 && abs(at.x) < (at.y - 0.72) * 1.2)) discard; c = vec4(mix(vec3(1.0, 0.62, 0.74), vec3(1.0, 0.86, 0.88), seed0.w) * lit(), 1.0);',
  rain: 'float a = (1.0 - abs(at.x)) * (1.0 - at.y * at.y); float s = pow(max(dot(ray, uSunDir), 0.0), 5.0); c = vec4((skyBase(ray) * 0.6 + uSunColor * (0.05 + 0.3 * s)) * a * 0.42, a * 0.1);',
  splash: 'float a = smoothstep(0.3, 0.0, abs(r - 0.75)) * (1.0 - age0); c = vec4((uSkyMid * 0.8 + uSunColor * 0.06) * a * 0.55, a * 0.2);',
  fireflies: 'float a = pow(max(0.0, 1.0 - r), 2.6), on = smoothstep(0.1, 0.9, sin(uTime * (0.8 + seed0.w) + seed0.w * 90.0)); c = vec4(vec3(0.8, 1.0, 0.3) * (a * 1.6 + smoothstep(0.2, 0.0, r) * 6.0) * on, 0.0);',
  wind: 'float a = (1.0 - abs(at.x)) * (1.0 - at.y * at.y); c = vec4(vec3(1.0) * a * 0.75, a * 0.15);',
}

export class Weather {
  constructor({ scene, look, calm }) {
    this.scene = scene
    this.look = look
    this.calm = calm
    this.meshes = {}
    for (const name of names) {
      const { n, box } = kinds[name]
      const g = plate()
      const seed = new Float32Array(n * 4).map(() => Math.random())
      g.setAttribute('seed', new InstancedBufferAttribute(seed, 4))
      const on = { value: 0 }
      const mesh = new Mesh(
        g,
        free(look, {
          ...mixed,
          uniforms: { on },
          vertexShader: `attribute vec4 seed; uniform float uTime, on; uniform vec3 uEye; uniform vec4 uRoof, uRoofTint;
            varying vec2 at; varying vec4 seed0; varying vec3 ray; varying float age0, turn;
            const vec3 box = vec3(${box.map((v) => v.toFixed(1)).join(', ')});
            float hash21(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
            // The middle of the box lies in front of the camera.
            vec3 wrap(vec3 q) { vec3 mid = vec3(uEye.x, box.y * 0.5, uEye.z - box.z * 0.42); return mod(q - mid, box) - box * 0.5 + mid; }
            vec4 mvPosition;
            void tumble(float size) {
              float a = uTime * (1.0 + seed.w * 2.0) + seed.x * 60.0, b = uTime * (2.0 + seed.y * 2.5) + seed.z * 9.0;
              turn = cos(b);
              mvPosition.xy += mat2(cos(a), sin(a), -sin(a), cos(a)) * vec2(position.x * turn, position.y) * size;
            }
            void main() {
              at = position.xy; seed0 = seed; turn = 1.0;
              float age = 0.0; vec3 p;
              const float near = ${name === 'leaves' || name === 'petals' ? '-3.4' : '-1.2'};
              ${move[name]}
              age0 = age; ray = normalize(p - uEye);
              mvPosition = viewMatrix * vec4(p, 1.0);
              ${shape[name]}
              #include <bend>
              // Nothing falls or flies under a roof, see run-passage.js.
              float under = step(uRoof.x - 1.0, -p.z) * step(-p.z, uRoof.y + 1.0) * step(abs(p.x), 7.6) * step(0.3, uRoofTint.a);
              gl_Position = seed.x < on && under < 0.5 && mvPosition.z < near ? projectionMatrix * mvPosition : vec4(2.0, 2.0, 2.0, 1.0);
            }`,
          fragmentShader: `varying vec2 at; varying vec4 seed0; varying vec3 ray; varying float age0, turn; uniform float on;
            vec3 lit() { return (uSkyMid * 0.4 + uSkyLow * 0.35 + 0.1 + uSunColor * 0.13 * (0.5 + 0.5 * abs(turn))) * 1.1 + uSunColor * 0.12 * pow(max(dot(ray, uSunDir), 0.0), 4.0); }
            void main() {
              float r = length(at); vec4 c = vec4(0.0);
              ${paint[name]}
              gl_FragColor = c;
              #include <tonemapping_fragment>
              #include <colorspace_fragment>
            }`,
        }),
      )
      mesh.frustumCulled = false
      mesh.renderOrder = 5
      mesh.visible = false
      this.meshes[name] = { mesh, on, n, part: 1 }
    }
    this.now = Object.fromEntries(names.map((n) => [n, 0]))
    this.fresh = true
    this.wind = new Vector2()
  }
  attach(course) {
    this.course = course
    this.fresh = true
  }
  // rush = 0 to 1, the sprint
  frame(dt, stage, inside, rush) {
    const k = this.fresh ? 1 : 1 - Math.exp(-dt * 0.8)
    this.fresh = false
    for (const name of names) {
      const { stage: home } = kinds[name]
      let goal = home === stage ? 1 : 0
      // The shower stops in the middle of the town.
      if (home === 1) goal *= Math.min(1, Math.max(0, (0.55 - inside) * 5))
      if (name === 'wind') this.now[name] = this.calm ? 0 : rush
      else this.now[name] += (goal * (this.calm ? 0.35 : 1) - this.now[name]) * k
      const { mesh, on, part } = this.meshes[name]
      on.value = this.now[name] * part
      mesh.visible = on.value > 0.01
    }
  }
  quality(level) {
    for (const name of names) this.meshes[name].part = [0.3, 0.6, 1, 1][level]
    this.meshes.splash.part = level ? 1 : 0
    // What a level never shows gets no shader either.
    for (const { mesh, part } of Object.values(this.meshes)) {
      if (part) this.scene.add(mesh)
      else this.scene.remove(mesh)
    }
  }
  dispose() {
    for (const { mesh } of Object.values(this.meshes)) {
      mesh.geometry.dispose()
      mesh.material.dispose()
    }
  }
}
