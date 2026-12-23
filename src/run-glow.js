import { AddEquation, CustomBlending, DoubleSide, InstancedBufferAttribute, InstancedBufferGeometry, Mesh, OneFactor, PlaneGeometry, SrcAlphaFactor, ZeroFactor } from 'three'
import { free } from './run-surface'

// Halos, light pools and light beams: soft additive quads, all in one draw call.
export const HALO = 0
export const POOL = 1
export const BEAM = 2
// Light on the road in front of a vehicle: brightens what is there, so that the stones stay visible
export const ROAD = 3
// Added to one of the above: shines with the lanterns (default), with the dark, or always
export const NIGHT = 0.25
export const ALWAYS = 0.5
export class Glow {
  constructor(ctx, count) {
    this.count = count
    const quad = new PlaneGeometry(2, 2)
    const g = (this.geometry = new InstancedBufferGeometry())
    g.setIndex(quad.index)
    g.setAttribute('position', quad.attributes.position)
    // place + size, way (direction * length) + kind, colour + strength
    for (const name of ['_at', '_way', '_tint']) g.setAttribute(name, new InstancedBufferAttribute(new Float32Array(count * 4), 4))
    g.instanceCount = 0
    this.material = free(ctx.look, {
      transparent: true,
      depthWrite: false,
      // Adds light. Alpha above 1 also multiplies what is behind it, where the picture has room for more than white.
      blending: CustomBlending,
      blendEquation: AddEquation,
      blendSrc: OneFactor,
      blendDst: SrcAlphaFactor,
      blendSrcAlpha: ZeroFactor,
      blendDstAlpha: OneFactor,
      // Beams that point down show their back.
      side: DoubleSide,
      forceSinglePass: true,
      vertexShader: /* glsl */ `
        attribute vec4 _at, _way, _tint;
        uniform vec3 uEye;
        uniform vec4 uAir, uLamps;
        varying vec3 vUse;
        varying vec4 vTint;
        void main() {
          float kind = floor(_way.w);
          float rest = _way.w - kind;
          vec2 q = position.xy;
          vec3 at = _at.xyz;
          vUse = vec3(q, kind);
          float far = distance(at, uEye);
          float on = rest < 0.1 ? uLamps.w : rest < 0.4 ? uAir.z : 1.0;
          vTint = vec4(_tint.rgb, _tint.a * on * exp(-far * uAir.x * 1.5) * smoothstep(150.0, 110.0, far));
          vec4 mvPosition;
          if (kind < 0.5) {
            mvPosition = viewMatrix * vec4(at, 1.0);
            mvPosition.xyz *= 1.0 - min(0.5 / far, 0.3);
            float size = _at.w;
            #ifdef LEAN
              // Without the wide range of brightness a row of far lanterns would melt into one bright band.
              if (rest < 0.1) {
                size *= 1.0 - 0.5 * smoothstep(20.0, 70.0, far);
                vTint.a /= 1.0 + far * far * 0.0004;
              }
            #endif
            mvPosition.xy += q * size;
          } else if (kind < 1.5 || kind > 2.5) mvPosition = viewMatrix * vec4(at + vec3(q.x * _at.w, 0.0, -q.y * _way.z), 1.0);
          else {
            float t = q.y * 0.5 + 0.5;
            vec3 p = at + _way.xyz * t;
            // A beam gets wider. Its two triangles only agree on the place across when that is given in metres, else the light
            // breaks off along the line between them.
            vUse.x *= 0.14 + 0.86 * t;
            p += normalize(cross(_way.xyz, p - uEye) + vec3(0.0001)) * vUse.x * _at.w;
            vTint.a *= smoothstep(4.0, 11.0, distance(p, uEye));
            mvPosition = viewMatrix * vec4(p, 1.0);
          }
          #include <bend>
          gl_Position = projectionMatrix * mvPosition;
          if (_tint.a * on < 0.004) gl_Position = vec4(0.0, 0.0, 2.0, 1.0);
        }`,
      fragmentShader: /* glsl */ `
        varying vec3 vUse;
        varying vec4 vTint;
        void main() {
          float a, more = 0.0;
          if (vUse.z > 2.5) {
            // Two lobes that start at the bumper and run out softly
            float t = 0.5 - vUse.y * 0.5, x = abs(vUse.x) - 0.4 * (1.0 - t);
            a = exp(-x * x * mix(16.0, 5.0, t)) * smoothstep(0.0, 0.08, t) * (1.0 - t) * (1.0 - t) * smoothstep(1.0, 0.75, abs(vUse.x));
            more = a * vTint.a * 5.0;
          } else if (vUse.z < 1.5) {
            float r = dot(vUse.xy, vUse.xy);
            a = max(0.0, 1.0 - r);
            a = vUse.z < 0.5 ? a * a * a * 0.55 + 0.5 * a * exp(-r * 22.0) : a * a;
          } else {
            float t = vUse.y * 0.5 + 0.5;
            float x = vUse.x / (0.14 + 0.86 * t);
            x = max(1.0 - x * x, 0.0);
            a = x * x * (1.0 - t) * (1.0 - t) * smoothstep(0.0, 0.05, t);
          }
          gl_FragColor = vec4(vTint.rgb * vTint.a * a, 1.0 + more);
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
        }`,
    })
    this.mesh = new Mesh(g, this.material)
    this.mesh.frustumCulled = false
    this.mesh.renderOrder = 5
    ctx.scene.add(this.mesh)
    this.n = 0
    quad.dispose()
  }
  begin() {
    this.n = 0
  }
  add(kind, x, y, z, size, r, g, b, strength, wx = 0, wy = 0, wz = size) {
    if (this.n >= this.count) return
    const { _at, _way, _tint } = this.geometry.attributes
    _at.setXYZW(this.n, x, y, z, size)
    _way.setXYZW(this.n, wx, wy, wz, kind)
    _tint.setXYZW(this.n++, r, g, b, strength)
  }
  end() {
    const g = this.geometry
    g.instanceCount = this.n
    this.mesh.visible = this.n > 0
    if (this.n) for (const name of ['_at', '_way', '_tint']) g.attributes[name].needsUpdate = true
  }
  dispose() {
    this.geometry.dispose()
    this.material.dispose()
  }
}
