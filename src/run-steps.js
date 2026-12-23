import { InstancedBufferAttribute, Mesh } from 'three'
import { mixed, plate } from './run-particles'
import { free } from './run-surface'

const COUNT = 40
// Prints of his shoes: dark and wet on dry stones after the rain, earth in the Schwarzwald, and streaks where he slid.
// One plate for each print, the oldest one is used again.
export class Steps {
  constructor({ scene, look }) {
    this.scene = scene
    this.next = 0
    this.look = look
    const g = plate()
    // x, z, direction, time / left or right (0: streak), strength, water or earth
    this.spot = new InstancedBufferAttribute(new Float32Array(COUNT * 4), 4)
    this.kind = new InstancedBufferAttribute(new Float32Array(COUNT * 4), 4)
    g.setAttribute('aSpot', this.spot)
    g.setAttribute('aSort', this.kind)
    this.mesh = new Mesh(
      g,
      free(look, {
        ...mixed,
        polygonOffset: true,
        polygonOffsetFactor: -2,
        polygonOffsetUnits: -2,
        vertexShader: `uniform float uTime; attribute vec4 aSpot, aSort; varying vec2 vAt; varying vec4 vSort; varying vec3 vWorld;
          void main() {
            float age = (uTime - aSpot.w) / 4.5, c = cos(aSpot.z), s = sin(aSpot.z);
            vAt = position.xy; vSort = vec4(aSort.xy, age, aSort.z);
            vec2 size = abs(aSort.x) < 0.5 ? vec2(0.2, 0.34) : vec2(0.085, 0.155), p = position.xy * size;
            vWorld = vec3(aSpot.x + p.x * c - p.y * s, 0.028, aSpot.y - p.x * s - p.y * c);
            vec4 mvPosition = viewMatrix * vec4(vWorld, 1.0);
            #include <bend>
            gl_Position = age < 0.0 || age > 1.0 || aSort.y <= 0.0 ? vec4(2.0, 2.0, 2.0, 1.0) : projectionMatrix * mvPosition;
          }`,
        fragmentShader: `varying vec2 vAt; varying vec4 vSort; varying vec3 vWorld;
          void main() {
            vec2 p = vAt; float side = vSort.x, a;
            float grit = noise2(vWorld.xz * 34.0) * 0.6 + noise2(vWorld.xz * 90.0) * 0.4;
            if (abs(side) < 0.5) a = smoothstep(1.0, 0.35, abs(p.x)) * smoothstep(1.0, 0.5, abs(p.y)) * smoothstep(0.1, 0.8, noise2(vec2(p.x * 9.0 + side, vWorld.z * 1.4)) + 0.15);
            else {
              // A sole: ball and heel, bent a little inwards, with the arrows of the profile
              p.x = p.x * side + 0.12 * p.y * p.y - 0.05;
              float ball = length((p - vec2(0.0, 0.36)) / vec2(0.86, 0.6)), heel = length((p - vec2(0.02, -0.62)) / vec2(0.66, 0.36));
              float waist = max(abs(p.x) / 0.5, abs(p.y + 0.15) / 0.42), sole = min(min(ball, heel), waist);
              float rib = abs(fract(p.y * 3.4 + abs(p.x) * 1.7) - 0.5), px = fwidth(p.y) * 3.4;
              a = smoothstep(1.0, 0.86, sole) * mix(0.5, 1.0, smoothstep(0.13 - px, 0.2 + px, rib));
            }
            float left = 1.0 - vSort.z;
            // It dries from the edges.
            a *= smoothstep(-0.1, 0.35, left * 1.25 - grit * 0.75) * vSort.y;
            // Under water there is no print. The same puddles as in run-ground.js, for a stone of middle height
            float dent = noise2(vWorld.xz * vec2(0.5, 0.3) + 3.7) * 0.72 + noise2(vWorld.xz * vec2(1.5, 1.1)) * 0.28;
            float way = exp(-pow(abs(abs(mod(vWorld.x + 1.15, 2.3) - 1.15) - 0.62) * 4.0, 2.0));
            a *= 1.0 - smoothstep(0.55, 0.7, (dent - 0.78 + uAir.w * 0.34 + way * 0.05) * 5.5);
            vec3 to = vWorld - uEye;
            float wet = vSort.w, gloss = pow(max(1.0 - abs(normalize(to).y), 0.0), 4.0) * wet;
            vec3 c = mix(uSunColor * vec3(0.014, 0.009, 0.005), skyLight(vec3(0.0, 0.9, -0.4), 0.8) * (0.02 + 0.3 * gloss), wet);
            a *= exp(-max(length(to) - 9.0, 0.0) * 0.05);
            gl_FragColor = vec4(c * a, a);
            #include <tonemapping_fragment>
            #include <colorspace_fragment>
          }`,
      }),
    )
    this.mesh.frustumCulled = false
    this.mesh.renderOrder = 1
    this.mesh.visible = false
  }
  // side: 1 left, -1 right, 0 a streak
  add(x, z, turn, side, power, wet) {
    if (!this.on) return
    const i = this.next
    this.next = (i + 1) % COUNT
    this.spot.setXYZW(i, x, z, turn, this.look.u.uTime.value)
    this.kind.setXYZW(i, side, power, wet, 0)
    this.spot.needsUpdate = this.kind.needsUpdate = true
    this.mesh.visible = true
  }
  clear() {
    this.kind.array.fill(0)
    this.kind.needsUpdate = true
    this.mesh.visible = false
  }
  quality(level) {
    this.on = level > 0
    if (this.on) this.scene.add(this.mesh)
    else this.clear(), this.scene.remove(this.mesh)
  }
  dispose() {
    this.mesh.geometry.dispose()
    this.mesh.material.dispose()
  }
}
