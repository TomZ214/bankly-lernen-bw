import { Color, HalfFloatType, LinearFilter, LinearMipmapLinearFilter, Matrix4, PerspectiveCamera, RepeatWrapping, Vector2, Vector4, WebGLRenderTarget } from 'three'
import { bake, baker } from './run-bake'
import { free } from './run-surface'

const flipY = new Matrix4().makeScale(1, -1, 1)
const colour = new Color()

// A small second picture of the street, seen from below: houses, lanterns, obstacles and Fino as wet stones and the lake
// mirror them. It is drawn right before the main picture and only while there is something wet to look at.
export class Mirror {
  constructor(ctx) {
    this.ctx = ctx
    this.on = false
    this.camera = new PerspectiveCamera()
    this.camera.matrixAutoUpdate = this.camera.matrixWorldAutoUpdate = false
    this.camera.layers.set(1)
    // Fino's fur and rows of small things take less effort in here.
    this.camera.userData.mirror = true
    this.u = {
      uMirror: { value: null },
      // Size of one pixel of the main picture, strength of the mirror, sharpest level
      uMirrorAt: { value: new Vector4(1, 1, 0, 0) },
    }
    this.size = new Vector2()
    const { scene } = ctx
    this.before = scene.onBeforeRender
    this.hook = (renderer, s, camera, target) => {
      if (camera === ctx.camera) this.draw(renderer, s, camera, target)
    }
    scene.onBeforeRender = this.hook
    // Which things are worth a reflection: solid parts and signs, but no ground, sky or particles.
    this.choose = (o) => {
      if (o.isLight) o.layers.enable(1)
      else if (o.isMesh) {
        const m = o.material
        if (o.near !== 0 && o.count !== 0 && (((m.isMeshStandardMaterial || (m.isMeshBasicMaterial && m.map)) && !o.userData.flat) || o.userData.mirror)) o.layers.enable(1)
        else o.layers.disable(1)
      }
    }
  }
  quality(level) {
    this.share = [0, 0, 0.4, 0.5][level]
    this.target?.dispose()
    this.target = null
    this.u.uMirror.value = this.ctx.look.clear
    this.u.uMirrorAt.value.z = 0
    this.fresh = true
  }
  draw(renderer, scene, camera, target) {
    if (target) this.size.set(target.width, target.height)
    else renderer.getDrawingBufferSize(this.size)
    const at = this.u.uMirrorAt.value
    at.x = 1 / this.size.x
    at.y = 1 / this.size.y
    at.z = 0
    // The shadows are drawn after this hook, so the very first picture has none that the mirror could use.
    const { fresh } = this
    this.fresh = false
    if (fresh || !this.on || !this.share) return
    const w = Math.max(2, Math.round(this.size.x * this.share))
    const h = Math.max(2, Math.round(this.size.y * this.share))
    if (!this.target) this.target = new WebGLRenderTarget(w, h, { type: HalfFloatType, minFilter: LinearMipmapLinearFilter, magFilter: LinearFilter, generateMipmaps: true, samples: 4 })
    else if (this.target.width !== w || this.target.height !== h) this.target.setSize(w, h)
    // Mirror the world at the street, then the picture itself, so that the triangles keep their front side.
    const c = this.camera
    c.matrixWorldInverse.copy(flipY).multiply(camera.matrixWorldInverse).multiply(flipY)
    c.matrixWorld.copy(c.matrixWorldInverse).invert()
    c.projectionMatrix.copy(camera.projectionMatrix)
    c.projectionMatrixInverse.copy(camera.projectionMatrixInverse)
    scene.traverse(this.choose)
    const { uBend, uEye } = this.ctx.look.u
    uBend.value.y *= -1
    uEye.value.y *= -1
    const { shadowMap } = renderer
    const { autoUpdate } = shadowMap
    const alpha = renderer.getClearAlpha()
    renderer.getClearColor(colour)
    shadowMap.autoUpdate = false
    this.u.uMirror.value = this.ctx.look.clear
    renderer.setClearColor(0, 0)
    renderer.setRenderTarget(this.target)
    renderer.clear()
    renderer.render(scene, c)
    renderer.setRenderTarget(target)
    renderer.setClearColor(colour, alpha)
    shadowMap.autoUpdate = autoUpdate
    uBend.value.y *= -1
    uEye.value.y *= -1
    this.u.uMirror.value = this.target.texture
    at.z = 1
  }
  dispose() {
    if (this.ctx.scene.onBeforeRender === this.hook) this.ctx.scene.onBeforeRender = this.before
    this.target?.dispose()
  }
}
// What the mirror shows at this pixel, moved by a wave (in parts of the picture) and blurred by "soft" levels.
export const mirrored = /* glsl */ `
uniform sampler2D uMirror; uniform vec4 uMirrorAt;
vec4 mirrored(vec2 move, float soft) {
  vec2 at = gl_FragCoord.xy * uMirrorAt.xy;
  at = vec2(at.x, 1.0 - at.y) + move * vec2(1.0, -1.0);
  return textureLod(uMirror, clamp(at, 0.002, 0.998), soft) * uMirrorAt.z;
}
// The same, smeared from top to bottom like on wet stone
vec4 smeared(vec2 move, float tall, float soft) {
  return (mirrored(move + vec2(0.0, tall), soft) + mirrored(move + vec2(0.0, tall * 0.35), soft) * 1.4 + mirrored(move - vec2(0.0, tall * 0.35), soft) * 1.4 + mirrored(move - vec2(0.0, tall), soft)) / 4.8;
}
`

// A tile of water waves, calculated once: slope (rg), height (b)
function waves(renderer) {
  const to = new WebGLRenderTarget(256, 256, { minFilter: LinearMipmapLinearFilter, magFilter: LinearFilter, wrapS: RepeatWrapping, wrapT: RepeatWrapping, generateMipmaps: true, depthBuffer: false, anisotropy: 8 })
  const material = baker(`
      void main() {
        vec2 slope = vec2(0.0); float high = 0.0, seed = 1.7;
        vec2 p = at;
        for (int i = 0; i < 34; i++) {
          seed = fract(seed * 7.1317 + 0.317);
          float turn = (seed - 0.5) * 3.3, f = 2.0 + float(i) * 0.62;
          vec2 k = floor(vec2(sin(turn), cos(turn)) * f + 0.5);
          if (dot(k, k) < 0.5) continue;
          float a = dot(k, p) * 6.28318 + float(i) * 2.4, size = 1.0 / (dot(k, k) + 3.0);
          // Crests are narrower than the valleys.
          float w = exp(sin(a) - 1.0);
          high += w * size; slope += k * w * cos(a) * size;
        }
        gl_FragColor = vec4(slope * 0.42 + 0.5, high * 0.8, 1.0);
      }`)
  bake(renderer, material, to)
  material.dispose()
  return to
}
// Three long waves that really lift the water near the quay: height and slope at a point
const swell = /* glsl */ `
vec3 swell0(vec2 p, float t, float fade) {
  vec3 sum = vec3(0.0);
  for (int i = 0; i < 3; i++) {
    vec2 k = i == 0 ? vec2(0.55, 0.32) : i == 1 ? vec2(0.36, -0.86) : vec2(1.35, 0.7);
    float size = (i == 0 ? 0.075 : i == 1 ? 0.05 : 0.026) * fade, a = dot(k, p) + t * (i == 0 ? 1.1 : i == 1 ? 1.5 : 2.1);
    // Crests are narrower than the valleys.
    float w = exp(sin(a) - 1.0);
    sum += vec3(w * 2.0 - 0.9, 2.0 * w * cos(a) * k) * size;
  }
  return sum;
}
`
// The lake: long swell and small waves, sky and town mirrored in it, a glittering path below the moon, foam at the quay
export function lake(ctx, mirror) {
  const tile = waves(ctx.renderer)
  const material = free(ctx.look, {
    uniforms: { ...mirror.u, uWaves: { value: tile.texture }, uFlow: { value: ctx.calm ? 0.4 : 1 } },
    vertexShader: `varying vec3 vWorld; varying float vDeep; uniform float uTime, uFlow; uniform vec3 uEye;
      ${swell}
      void main() {
        vec4 at = modelMatrix * instanceMatrix * vec4(position, 1.0);
        #if DETAIL > 1
          at.y += swell0(at.xz, uTime * uFlow, smoothstep(0.4, 4.0, at.x - 6.2) * smoothstep(55.0, 20.0, distance(at.xyz, uEye))).x;
        #endif
        vWorld = at.xyz;
        vec4 mvPosition = viewMatrix * at;
        vDeep = projectionMatrix[1][1];
        #include <bend>
        gl_Position = projectionMatrix * mvPosition;
      }`,
    fragmentShader: `varying vec3 vWorld; varying float vDeep; uniform sampler2D uWaves; uniform float uFlow;
      ${mirrored}
      ${swell}
      void main() {
        vec3 ray = vWorld - uEye;
        float far = length(ray);
        ray /= far;
        vec2 p = vWorld.xz;
        float t = uTime * uFlow, shore = abs(vWorld.x) - 6.2;
        vec4 big = texture2D(uWaves, p * vec2(0.052, 0.074) + vec2(-t * 0.011, t * 0.016));
        vec4 low = texture2D(uWaves, p.yx * vec2(0.21, 0.17) + vec2(t * 0.031, -t * 0.02));
        vec2 slope = (big.rg - 0.5) * 0.62 + (low.rg - 0.5) * 0.5;
        #if DETAIL > 0
          vec4 tiny = texture2D(uWaves, p * vec2(0.83, 0.71) + vec2(-t * 0.05, t * 0.07));
          vec2 spark = slope + (tiny.rg - 0.5) * 1.1;
          slope += (tiny.rg - 0.5) * 0.3 * smoothstep(40.0, 6.0, far);
        #else
          vec2 spark = slope * 1.8;
        #endif
        float swell = big.b * 0.65 + low.b * 0.35;
        #if DETAIL > 1
          vec3 lift = swell0(p, t, smoothstep(0.4, 4.0, shore) * smoothstep(75.0, 25.0, far));
          slope += lift.yz * 0.9; spark += lift.yz * 0.6;
          swell = mix(swell, clamp(0.45 + lift.x * 4.5, 0.0, 1.0), 0.4 * smoothstep(75.0, 25.0, far));
        #endif
        // Seen flat, the backs of the waves are hidden.
        slope *= mix(1.0, 0.4, smoothstep(20.0, 110.0, far));
        vec3 n = normalize(vec3(-slope.x, 1.0, -slope.y));
        float face = max(dot(n, -ray), 0.02);
        float mirrorish = 0.03 + 0.97 * pow(1.0 - face, 5.0);
        vec3 back = reflect(ray, n); back.y = abs(back.y);
        vec3 over = skyLight(back, 0.12);
        #if DETAIL > 1
          vec2 move = vec2(slope.x * 0.09, 0.62 * vDeep / far + abs(slope.y) * 0.07);
          vec4 seen = (mirrored(move, 1.2) + mirrored(move * vec2(1.0, 1.0) + vec2(0.0, 0.018), 2.0)) * 0.5;
          // Sparks of the fireworks have no body, only light, and would drown in the blur.
          over = over * (1.0 - seen.a) + seen.rgb * (1.0 + 4.0 * smoothstep(0.35, 0.0, seen.a));
        #endif
        vec3 light = mix(uSkyMid, uSkyTop, 0.4) * uSky.w;
        vec3 depth = mix(vec3(0.1, 0.62, 0.62), vec3(0.02, 0.16, 0.36), smoothstep(0.0, 9.0, shore + low.b * 1.5));
        // The crests let some light through.
        vec3 body = depth * (light * (0.5 + 0.35 * swell) + uSunColor * 0.05) + vec3(0.05, 0.5, 0.48) * smoothstep(0.55, 1.0, swell) * (light * 0.35 + uSunColor * 0.03);
        vec3 c = mix(body, over, clamp(mirrorish * 0.92, 0.0, 1.0));
        #if DETAIL > 1
          // Path of light below the moon. It frays towards the open water, so that it can be seen beside the street.
          vec2 way = normalize(ray.xz), to = normalize(uSunDir.xz);
          float off = way.x * to.y - way.y * to.x + slope.x * 0.3;
          float path = exp(-off * off * (off < 0.0 ? 9.0 : 120.0)) * step(0.0, dot(way, to));
          vec3 m = normalize(vec3(-spark.x * 0.9, 1.0, -spark.y * 0.9));
          float glint = pow(max(dot(reflect(ray, m), uSunDir), 0.0), 40.0);
          // Every small wave flashes when it stands right.
          vec2 g0 = vec2(p.x * 2.6, (vWorld.z - floor(uEye.z / 24.0) * 24.0) * 1.5) + slope * 1.5, i0 = floor(g0);
          float own0 = hash21(i0 + 40.0), blink0 = pow(0.501 + 0.499 * sin(t * (1.2 + own0 * 1.6) + own0 * 60.0), 12.0);
          float star0 = smoothstep(0.42, 0.05, length((fract(g0) - 0.5) * vec2(1.0, 1.5))) * blink0 * step(0.45, own0);
          float sparks = smoothstep(0.4, 0.95, glint + swell * 0.45) * (0.25 + 0.75 * smoothstep(0.35, 0.7, swell));
          c += uSunColor * path * (0.03 + 0.14 * swell * swell + sparks * 0.9 + star0 * 2.2 * smoothstep(70.0, 20.0, far)) + uSunColor * pow(glint, 14.0) * 1.2;
          // Lamps of the villages on the other shore, long and broken on the waves
          float az0 = atan(way.x, -way.y) * 34.0 + slope.x * 1.4, lamp0 = hash21(vec2(floor(az0), 3.0));
          float line0 = exp(-pow(abs(fract(az0) - 0.5) * 7.0, 2.0)) * step(0.45, lamp0) * smoothstep(26.0, 70.0, far) * smoothstep(0.15, 0.6, swell + tiny.b * 0.4);
          c += mix(vec3(1.0, 0.56, 0.2), vec3(1.0, 0.36, 0.45), step(0.85, lamp0)) * line0 * uAir.z * (0.25 + 0.5 * fract(lamp0 * 13.0));
          // The beach: wet sand with pebbles, clear shallow water with a net of light, and lace that comes and goes
          float reach0 = 0.75 + 0.34 * sin(t * 0.8 + noise2(p * vec2(0.3, 0.42)) * 7.0) + (low.b - 0.5) * 0.5;
          float dry0 = shore + 0.35 - reach0, under0 = max(dry0, 0.0);
          vec3 lit0 = light * 0.8 + uSunColor * 0.2 + lampLight(vWorld, vec3(0.0, 1.0, 0.0)) * 0.22;
          if (dry0 < 5.0 && far < 60.0) {
            vec2 b0 = vec2(p.x, vWorld.z - floor(uEye.z / 24.0) * 24.0) + slope * min(under0, 1.2) * 0.35;
            vec2 q0 = b0 * 5.0, c0 = floor(q0);
            float p0 = hash21(c0), d0 = length((fract(q0) - 0.5 - (vec2(p0, fract(p0 * 17.0)) - 0.5) * 0.4) * vec2(1.0, 1.3)) - 0.16 - 0.2 * fract(p0 * 31.0);
            float grain0 = noise2(b0 * 23.0) * 0.5 + noise2(b0 * 3.0) * 0.5;
            vec3 bed0 = mix(vec3(0.34, 0.27, 0.19), vec3(0.62, 0.52, 0.38), grain0);
            bed0 = mix(bed0 * (1.0 - 0.35 * smoothstep(0.12, 0.0, d0) * step(0.4, p0)), mix(vec3(0.3, 0.32, 0.36), vec3(0.8, 0.76, 0.72), fract(p0 * 7.0)), smoothstep(0.05, -0.04, d0) * step(0.4, p0));
            float net0 = texture2D(uWaves, b0 * 0.42 + vec2(t * 0.02, -t * 0.013)).b * texture2D(uWaves, b0.yx * 0.5 - vec2(t * 0.017, t * 0.011)).b;
            vec3 seen0 = bed0 * lit0 * (0.75 + 2.2 * smoothstep(0.12, 0.42, net0) * smoothstep(0.0, 0.5, under0));
            // Water swallows the red first.
            seen0 *= exp(-under0 * vec3(1.5, 0.62, 0.55));
            float wet0 = smoothstep(-0.75, -0.05, dry0);
            vec3 sand0 = bed0 * lit0 * mix(1.0, 0.5, wet0) + skyLight(reflect(ray, vec3(0.0, 1.0, 0.0)), 0.25) * wet0 * mix(0.05, 0.45, pow(clamp(1.0 + ray.y, 0.0, 1.0), 3.0));
            c = dry0 < 0.0 ? sand0 : mix(c, seen0 + over * mirrorish * 0.7, exp(-under0 * 0.62) * 0.9);
          }
          float bubble0 = texture2D(uWaves, p * 0.8 + slope * 0.05 + vec2(t * 0.02, 0.0)).b * 0.5 + texture2D(uWaves, p.yx * 2.1 - slope * 0.05).b * 0.5;
          float lace0 = smoothstep(0.46, 0.2, bubble0);
          float foam = smoothstep(0.16, 0.0, abs(dry0 - 0.05) - 0.02) * (0.25 + 0.75 * lace0) + smoothstep(0.75, 0.0, dry0) * step(0.0, dry0) * lace0 * 0.85;
          foam += smoothstep(0.32, 0.0, abs(shore + (bubble0 - 0.4) * 1.2 - 2.1 - 0.5 * sin(t * 0.8 + 1.4 + noise2(p * vec2(0.3, 0.42)) * 7.0))) * lace0 * lace0 * 0.7;
          // Crests of the larger waves break a little.
          foam += smoothstep(0.78, 0.98, swell) * lace0 * 0.35 * smoothstep(40.0, 12.0, far);
          c = mix(c, lit0 * 1.15, clamp(foam, 0.0, 1.0) * 0.85 * smoothstep(60.0, 25.0, far));
        #else
        // Path of light below the moon, broken into sparks
        vec2 way = normalize(ray.xz), to = normalize(uSunDir.xz);
        float off = way.x * to.y - way.y * to.x + slope.x * 0.35;
        float path = exp(-off * off * 120.0) * step(0.0, dot(way, to));
        vec3 m = normalize(vec3(-spark.x * 0.9, 1.0, -spark.y * 0.9));
        float glint = pow(max(dot(reflect(ray, m), uSunDir), 0.0), 40.0);
        float sparks = smoothstep(0.5, 0.95, glint + swell * 0.35) * (0.25 + 0.75 * smoothstep(0.35, 0.7, swell));
        c += uSunColor * (path * (0.12 + 0.3 * swell * swell) + path * sparks * 2.6 + pow(glint, 14.0) * 1.2);
        // Foam rolls against the quay.
        float roll = sin(t * 0.9 + noise2(p * vec2(0.2, 0.35)) * 6.0) * 0.28;
        // The valleys between the waves of the picture look like a net of bubbles.
        float net = texture2D(uWaves, p * 0.55 + slope * 0.06 + vec2(t * 0.014, 0.0)).b * 0.55 + texture2D(uWaves, p.yx * 1.35 - slope * 0.05).b * 0.45;
        float lace = 1.0 - smoothstep(0.2, 0.62, net);
        float foam = smoothstep(0.0, 0.35, lace - max(shore - 0.3 + roll, 0.0) * 1.1) * (0.4 + 0.6 * lace);
        foam += smoothstep(0.5, 0.0, abs(shore - 1.5 + roll * 1.6 + (lace - 0.5) * 0.4)) * lace * 0.7;
        c = mix(c, (light * 0.85 + uSunColor * 0.16 + lampLight(vWorld, vec3(0.0, 1.0, 0.0)) * 0.12) * 0.95, clamp(foam, 0.0, 1.0) * 0.8 * smoothstep(60.0, 25.0, far));
        #endif
        gl_FragColor = vec4(inAir(c, vWorld), 1.0);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  })
  material.defines = { DETAIL: 1 }
  return { material, tile }
}
