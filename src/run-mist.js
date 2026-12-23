import { DoubleSide, Mesh, PlaneGeometry, Vector4 } from 'three'
import { free } from './run-surface'

// A bank of clouds seen from above: the sea of clouds below the bridge and under the flight at the start. The rays are
// followed through the noise that also shapes the clouds in the sky. A second sheet right in front of the camera is the
// white moment when the flight dives through the bank.
const steps = [4, 6, 10, 26]
export class Mist {
  constructor({ scene, look, calm }, noise) {
    this.calm = calm
    this.u = {
      // top, thickness, how much of it is filled, strength
      uBank: { value: new Vector4(-12, 8, 0.5, 0) },
      // where it ends: x left and right, begin and end along the street
      uBankAt: { value: new Vector4(-150, 150, 0, 100) },
      uVeil0: { value: 0 },
      uNoise: noise,
    }
    this.mesh = new Mesh(
      new PlaneGeometry(1, 1).rotateX(-Math.PI / 2),
      free(look, {
        side: DoubleSide,
        forceSinglePass: true,
        transparent: true,
        depthWrite: false,
        uniforms: this.u,
        defines: { STEPS: 9, GRAIN: '0.0' },
        vertexShader: `uniform vec4 uBank, uBankAt; varying vec3 at;
          void main() {
            at = vec3(mix(uBankAt.x, uBankAt.y, position.x + 0.5), uBank.x, -mix(uBankAt.z, uBankAt.w, position.z + 0.5));
            vec4 mvPosition = viewMatrix * vec4(at, 1.0);
            // The sheet has only four corners, so it bends less than the street. Nobody sees where it ends.
            gl_Position = projectionMatrix * mvPosition;
          }`,
        fragmentShader: `varying vec3 at; uniform vec4 uBank, uBankAt; uniform sampler3D uNoise;
          // Height of the heads above the floor of the bank, about 0 to 1. Below 0 there is a hole.
          float heads(vec2 p, float lod) {
            float t = uTime * 0.0022;
            vec4 n = textureLod(uNoise, vec3(p.x * 0.0085 + t, 0.31 + t, p.y * 0.0105), lod);
            vec4 m = textureLod(uNoise, vec3(p.x * 0.027 - t, 0.72, p.y * 0.031 + t), lod);
            return n.r * 0.85 + n.g * 0.5 + m.r * 0.42 - 1.05 + uBank.z;
          }
          void main() {
            vec3 ray = at - uEye;
            float far = length(ray);
            ray /= far;
            if (ray.y > -0.004) discard;
            // Thins out for ten metres before both ends and to the sides, so that no straight edge shows.
            float rim = smoothstep(0.0, 0.1, min(at.x - uBankAt.x, uBankAt.y - at.x) / (uBankAt.y - uBankAt.x)) * smoothstep(0.0, 10.0, min(-at.z - uBankAt.z, at.z + uBankAt.w));
            float go = min(uBank.y / -ray.y, 75.0) / float(STEPS);
            float j = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715))));
            // Blurred as much as the steps are long, otherwise the edges crumble into shreds: heads and their small curls
            float lod = clamp(log2(max(far * 0.012, go * 0.22)), 0.0, 3.0);
            float lod1 = clamp(log2(max(far * 0.012 / sqrt(-ray.y), go * 0.65)), 0.0, 4.5);
            float left = 1.0;
            vec3 sum = vec3(0.0);
            float s = max(dot(ray, uSunDir), 0.0);
            // Deep between the heads it is as blue as the sky above, the heads catch the sun, thin edges glow.
            vec3 dark = mix(uSkyTop, uSkyMid, 0.5) * 0.62 + uSkyLow * 0.16;
            vec3 warm = uSunColor * (0.18 + 0.08 * s * s) + uSkyLow * 0.42;
            vec3 edge = uSunColor * 0.3 * pow(s, 4.0) + uGlow * 0.25 * s;
            vec2 toSun = normalize(uSunDir.xz + 0.0001) * 7.0;
            // Only the best level smooths grain over time. For the others the way through the air ends exactly at the surface,
            // so the rays need no scattered start, which would stay in the picture as a pattern of dots.
            float t = go * j * GRAIN, last = 0.0, over = 0.0;
            for (int i = 0; i < STEPS; i++) {
              vec3 p = at + ray * t;
              float h = 1.0 + (p.y - uBank.x) / uBank.y;
              float top = heads(p.xz, lod);
              // Long steps through the open air, short ones inside
              float room = h - 0.16 - top;
              if (room > 0.0) {
                if (h < 0.0) break;
                last = t;
                over = room;
                t += go * (0.4 + min(room * 1.8, 1.0));
                continue;
              }
              if (over > 0.0) {
                t = mix(last, t, over / (over - room));
                over = 0.0;
                p = at + ray * t;
                h = 1.0 + (p.y - uBank.x) / uBank.y;
                top = h - 0.16;
              }
              if (h < 0.0) break;
              float stride = go * 0.42;
              t += stride;
              float fine = textureLod(uNoise, p * 0.083 + vec3(0.0, uTime * 0.004, 0.0), lod1).b;
              float d = smoothstep(0.0, 0.3, top - h + (fine - 0.6) * 0.5);
              if (d < 0.01) continue;
              float open = clamp(0.12 + h * 0.8 + (fine - 0.6) * 0.55 + (top - heads(p.xz + toSun, lod + 1.0)) * 1.15 - (top - h) * 0.5, 0.0, 1.0);
              float a = 1.0 - exp(-d * stride * 0.6);
              sum += (mix(dark, warm, open * open * (3.0 - 2.0 * open)) + edge * (1.0 - d) * open) * a * left;
              left *= 1.0 - a;
              if (left < 0.03) break;
            }
            float a = (1.0 - left) * rim * uBank.w;
            if (a < 0.004) discard;
            vec4 air0 = airTo(at);
            float haze0 = (1.0 - air0.a) * 0.75;
            gl_FragColor = vec4(mix(sum / max(1.0 - left, 0.001), air0.rgb / max(1.0 - air0.a, 0.001), haze0), a);
            #include <tonemapping_fragment>
            #include <colorspace_fragment>
          }`,
      }),
    )
    this.mesh.renderOrder = 4
    this.veil = new Mesh(
      new PlaneGeometry(2, 2),
      free(look, {
        transparent: true,
        depthWrite: false,
        depthTest: false,
        uniforms: this.u,
        vertexShader: 'varying vec2 q; void main() { q = position.xy; gl_Position = vec4(position.xy, 0.0, 1.0); }',
        fragmentShader: `varying vec2 q; uniform float uVeil0; uniform sampler3D uNoise;
          void main() {
            // Puffs that fly past the lens from the middle outwards
            vec2 p = q * (0.5 + 0.35 * uVeil0);
            vec4 n = texture(uNoise, vec3(p * 0.5 + 0.3, uTime * 0.35));
            vec4 m = texture(uNoise, vec3(p * 1.3, uTime * 0.6 + 0.4));
            float a = smoothstep(0.0, 0.5, uVeil0 * 1.55 - (1.0 - (n.r * 0.6 + n.g * 0.25 + m.r * 0.3)));
            vec3 c = uSkyLow * 0.8 + uSunColor * (0.09 + 0.06 * n.r) + uSkyMid * 0.1;
            gl_FragColor = vec4(c, clamp(a, 0.0, 1.0));
            #include <tonemapping_fragment>
            #include <colorspace_fragment>
          }`,
      }),
    )
    this.veil.renderOrder = 30
    for (const m of [this.mesh, this.veil]) {
      m.frustumCulled = false
      m.visible = false
      scene.add(m)
    }
  }
  // Puts the bank somewhere. Strength 0 hides it.
  bank(top, tall, fill, power, x0, x1, z0, z1) {
    this.u.uBank.value.set(top, tall, fill, power)
    this.u.uBankAt.value.set(x0, x1, z0, z1)
    this.mesh.visible = power > 0.01
  }
  white(k) {
    this.u.uVeil0.value = k
    this.veil.visible = k > 0.01
  }
  quality(level) {
    Object.assign(this.mesh.material.defines, { STEPS: steps[level], GRAIN: level > 2 ? '0.8' : '0.0' })
    this.mesh.material.needsUpdate = true
  }
  dispose() {
    for (const m of [this.mesh, this.veil]) {
      m.geometry.dispose()
      m.material.dispose()
    }
  }
}
