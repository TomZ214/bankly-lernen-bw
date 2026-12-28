import {
  BufferAttribute,
  BufferGeometry,
  DataTexture,
  DoubleSide,
  FloatType,
  InstancedBufferGeometry,
  LinearFilter,
  LinearMipmapLinearFilter,
  Matrix4,
  Mesh,
  MeshDepthMaterial,
  PlaneGeometry,
  RepeatWrapping,
  RGBADepthPacking,
  RGBAFormat,
  UniformsLib,
  UniformsUtils,
  Vector3,
  Vector4,
  WebGLRenderTarget,
} from 'three'
import { bake, baker } from './run-bake'
import { rust, scatter, tufts } from './run-locks'
import { bones, face } from './run-models'
import { air, free, solid } from './run-surface'

// Bones in the vertex shader: three rows of a matrix for each bone, relative to the model.
const rig = /* glsl */ `
uniform vec4 uBones[${bones.length * 3}];
attribute vec4 _bone, _weight;
void joints(out vec4 a, out vec4 b, out vec4 c) {
  a = b = c = vec4(0.0);
  for (int i = 0; i < 4; i++) {
    int k = int(_bone[i] * 63.0 + 0.5) * 3;
    a += uBones[k] * _weight[i]; b += uBones[k + 1] * _weight[i]; c += uBones[k + 2] * _weight[i];
  }
  float w = 1.0 / max(dot(_weight, vec4(1.0)), 0.001);
  a *= w; b *= w; c *= w;
}
vec3 posePoint(vec3 p, vec4 a, vec4 b, vec4 c) {
  vec4 q = vec4(p, 1.0);
  return vec3(dot(a, q), dot(b, q), dot(c, q));
}
vec3 poseDirection(vec3 n, vec4 a, vec4 b, vec4 c) {
  return normalize(vec3(dot(a.xyz, n), dot(b.xyz, n), dot(c.xyz, n)));
}
void posed(inout vec3 p, inout vec3 n) {
  vec4 a, b, c;
  joints(a, b, c);
  p = posePoint(p, a, b, c);
  n = poseDirection(n, a, b, c);
}
`
// Tie, hem and sleeves of the shirt move before the bones do their work.
const clothHead = /* glsl */ `${rig}
uniform vec4 uTie[5]; uniform float uRush;
void loose(inout vec3 p, inout vec3 n) {
  float tie = 0.0, bag = 0.0;
  for (int i = 0; i < 4; i++) { float b = _bone[i] * 63.0; tie += _weight[i] * step(28.5, b) * step(b, 30.5); bag += _weight[i] * step(27.5, b) * step(b, 28.5); }
  float t = clamp((0.7 - p.y) / 0.0625, 0.0, 3.999);
  int k = int(t);
  p += mix(uTie[k].xyz, uTie[k + 1].xyz, fract(t)) * tie;
  // Waves run through hem and sleeves.
  float hem = smoothstep(0.55, 0.41, p.y) * step(0.3, p.y) * step(abs(p.x), 0.27) + smoothstep(0.26, 0.34, abs(p.x)) * step(0.52, p.y);
  float beat = sin(atan(p.x, p.z) * 5.0 + p.y * 14.0 + uTime * 17.0) * 0.6 + sin(atan(p.x, p.z) * 9.0 - uTime * 24.0) * 0.4;
  p += (vec3(n.x, 0.12, n.z) * (0.010 + 0.017 * beat) + vec3(0.0, 0.006, -0.014)) * hem * uRush * (1.0 - tie) * (1.0 - bag);
}
`
// While nothing can hurt Fino he shines, most of all along his outline. a = how much light covers him here, rim = 1 where
// the surface turns away from the eye.
const safe = /* glsl */ `
uniform float uSafe;
vec4 guarded(float rim) { float a = uSafe * (0.13 + 0.80 * smoothstep(0.25, 0.95, rim)); return vec4(vec3(2.1, 1.85, 1.45) * a, 1.0 - a); }
`
// Light for fur, eyes and mouth, worked out per vertex: soft light of the sky, sun with shadow, haze.
const lit = /* glsl */ `
${safe}#include <shadowmap_pars_vertex>
struct DirectionalLight { vec3 direction; vec3 color; };
uniform DirectionalLight directionalLights[NUM_DIR_LIGHTS];
#ifdef USE_SHADOWMAP
  uniform sampler2DShadow directionalShadowMap[NUM_DIR_LIGHT_SHADOWS];
#endif
varying vec3 vSky, vSun, vN, vL, vV, vWorld;
varying vec4 vHaze;
void light(vec3 world, vec3 n) {
  vWorld = world;
  vN = n;
  vL = normalize((vec4(directionalLights[0].direction, 0.0) * viewMatrix).xyz);
  vV = normalize(uEye - world);
  roofed = roofAt(world);
  float roof1 = 1.0 - 0.93 * roofed * uRoofTint.a;
  vec3 around = skyLight(n, 1.0);
  vSky = mix(vec3(dot(around, vec3(0.3, 0.5, 0.2))) * vec3(1.08, 1.0, 0.92), around, 0.22) * uSky.w * 1.12;
  vSky += lampLight(world, n) * 0.32;
  vSky += vec3(1.0, 0.86, 0.68) * uAir.z * 0.16;
  vec3 back = normalize((vec4(directionalLights[1].direction, 0.0) * viewMatrix).xyz);
  vSky += directionalLights[1].color * 0.3183 * mix(0.4, 1.0, roof1) * max(dot(n, back) * 0.75 + 0.25, 0.0);
  // Sunlight that seeps through from the other side
  vSky += directionalLights[0].color * 0.045 * roof1 * (0.5 + 0.5 * n.y);
  float open = 1.0;
  #ifdef USE_SHADOWMAP
    vec4 at = directionalShadowMatrix[0] * vec4(world + n * 0.06, 1.0);
    vec3 s = at.xyz / at.w;
    s.z -= 0.0008;
    if (s.x > 0.0 && s.x < 1.0 && s.y > 0.0 && s.y < 1.0 && s.z < 1.0) {
      float px = 1.6 / directionalLightShadows[0].shadowMapSize.x;
      open = (texture(directionalShadowMap[0], s + vec3(px, px * 0.4, 0.0)) + texture(directionalShadowMap[0], s + vec3(-px * 0.4, px, 0.0)) + texture(directionalShadowMap[0], s - vec3(px, px * 0.4, 0.0)) + texture(directionalShadowMap[0], s - vec3(-px * 0.4, px, 0.0))) * 0.25;
    }
  #endif
  vSun = directionalLights[0].color * 0.3183 * open * roof1;
  vHaze = airTo(world);
  vec4 shine = guarded(1.0 - abs(dot(n, vV)));
  vHaze = vec4(vHaze.rgb * shine.a + shine.rgb, vHaze.a * shine.a);
}
`
const place = /* glsl */ `
  vec4 mvPosition = viewMatrix * vec4(world, 1.0);
  #include <bend>
  gl_Position = projectionMatrix * mvPosition;
`
const seen = 'varying vec3 vSky, vSun, vN, vL, vV, vWorld; varying vec4 vHaze;\n'
const show = /* glsl */ `
  gl_FragColor = vec4(c * vHaze.a + vHaze.rgb, a);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
`

// Colour and light of the coat, for the undercoat and for the tufts on it.
const pelt = /* glsl */ `
// k = cream, dark, rust (0.5 is orange, 0 golden), pink; h = way from the root to the tip, r = random value of the hair
vec3 dyed(vec4 k, float h, float r) {
  float gold = 1.0 - smoothstep(0.0, 0.5, k.z), brown = smoothstep(0.45, 1.0, k.z);
  vec3 root = mix(mix(vec3(0.62, 0.095, 0.007), vec3(0.80, 0.19, 0.015), gold), vec3(0.40, 0.052, 0.006), brown);
  vec3 tip = mix(mix(vec3(1.0, 0.30, 0.030), vec3(1.0, 0.385, 0.052), gold), vec3(0.80, 0.165, 0.016), brown);
  vec3 c = mix(root, tip, h);
  c = mix(c, mix(vec3(0.86, 0.63, 0.43), vec3(1.0, 0.92, 0.78), sqrt(h)), k.x);
  c = mix(c, mix(vec3(0.042, 0.014, 0.011), vec3(0.125, 0.040, 0.027), h), k.y);
  return c * (0.87 + 0.28 * r);
}
// n = side of the tuft, t = along the hair, open = how much light gets there
vec3 combed(vec3 base, vec4 k, vec3 n, vec3 t, vec3 v, float h, float r, float ao, float open) {
  float nl = dot(n, vL) + (r - 0.5) * 0.2, wrap = clamp((nl + 0.42) / 1.42, 0.0, 1.0);
  // Between the tufts light has met hair before, so its colour gets deeper and warmer.
  vec3 deep = mix(base * base * 0.9 + base * 0.1, base, open);
  vec3 c = mix(deep, base, 0.4) * vSky * vec3(1.2, 1.06, 1.0) * ao * open * (0.80 + 0.28 * n.y) + base * vSun * 1.12 * pow(wrap, 1.4) * mix(ao, 1.0, 0.5) * open;
  // Light that leaks through the hair at the dark side of the edge
  c += base * base * vSun * smoothstep(0.35, -0.25, nl) * smoothstep(-0.75, -0.1, nl) * 0.25 * open;
  // Bright orange must not turn pink.
  float most = max(c.r, max(c.g, c.b));
  c *= mix(1.0, (0.9 + 0.35 * (1.0 - exp(-(most - 0.9) / 0.35))) / max(most, 0.001), step(0.9, most) * (1.0 - k.x));
  // Two highlights as on real hair: a sharp pale one from the surface, moved towards the root, and a wide one in the colour
  // of the hair that has been through it, moved towards the tip and broken into glints.
  vec3 tint = mix(vec3(1.0, 0.56, 0.20), vec3(1.0, 0.95, 0.86), k.x), half_ = normalize(vL + v);
  float h1 = dot(normalize(t + n * (0.10 + (r - 0.5) * 0.4)), half_), h2 = dot(normalize(t + n * (-0.18 + (r - 0.5) * 0.6)), half_);
  float gloss1 = pow(max(1.0 - h1 * h1, 0.0), mix(46.0, 80.0, uSoak)), gloss2 = pow(max(1.0 - h2 * h2, 0.0), 10.0);
  c += vSun * smoothstep(-0.1, 0.4, nl) * open * (1.0 - 0.5 * k.y) * (gloss1 * (0.08 + 0.13 * r) * (1.0 + 3.2 * uSoak) * vec3(1.0, 0.93, 0.84) + gloss2 * (0.05 + 0.14 * r) * tint);
  // The sky lies on the coat as a soft band from above.
  float h3 = dot(normalize(t + n * (r - 0.5) * 0.5), normalize(v + vec3(0.0, 1.15, 0.0)));
  c += vSky * pow(max(1.0 - h3 * h3, 0.0), 12.0) * smoothstep(-0.25, 0.5, n.y) * open * ao * (0.14 + 0.34 * r * r + uSoak * 0.4) * mix(tint, vec3(0.9, 0.95, 1.0), 0.35) * (1.0 - 0.4 * k.y);
  return c;
}
// Ears are thin: against the sun they glow red.
vec3 glowing(vec4 k, vec3 n, vec3 v, float ear) {
  float into = dot(-v, uSunDir), back = max(-dot(n, uSunDir), 0.0) * smoothstep(-0.2, 0.7, into) + k.w * max(into, 0.0) * 0.5;
  return uSunColor * ear * back * mix(vec3(0.075, 0.015, 0.005), vec3(0.04, 0.008, 0.005), k.y);
}
// Glowing outline against the sun: here the light comes through the hairs.
vec3 against(vec4 k, vec3 n, vec3 v, float h) {
  float edge = 1.0 - abs(dot(n, v)), ahead = clamp(dot(-v, uSunDir) * 0.5 + 0.5, 0.0, 1.0), behind = ahead * ahead * ahead;
  vec3 through = mix(vec3(1.0, 0.47, 0.15), vec3(1.0, 0.92, 0.78), k.x) * (1.0 - 0.6 * k.y);
  return (uSunColor * 0.34 * through * behind * (1.0 - 0.5 * uSoak) + uSkyMid * 0.16 + uGlow * 0.12) * edge * edge * (0.15 + 0.85 * h) + uSunColor * through * behind * behind * edge * h * 0.14;
}
`

// A tile of 64 x 64 hairs, 112 x 112 on the best level. r = how far up the hair reaches here, g = random value of the hair, ba = way to the middle of its tuft
function strands(renderer, many = 64) {
  const N = many > 64 ? 1024 : 512
  let seed = 11
  const random = () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646
  const dots = (n) => {
    const t = new DataTexture(new Float32Array(n * n * 4).map((_, i) => (i % 4 < 2 ? 0.12 + random() * 0.76 : random())), n, n, RGBAFormat, FloatType)
    t.needsUpdate = true
    return t
  }
  const hairs = dots(many)
  const tufts = dots(14)
  const target = new WebGLRenderTarget(N, N, { depthBuffer: false, generateMipmaps: true, minFilter: LinearMipmapLinearFilter, magFilter: LinearFilter, wrapS: RepeatWrapping, wrapT: RepeatWrapping, anisotropy: 4 })
  const material = baker(
    `uniform highp sampler2D hairs, tufts;
    // Nearest dot: its random values, the way to it
    vec4 near(sampler2D list, int n, vec2 at, out vec2 own) {
      vec2 p = at * float(n), c = floor(p), way = vec2(0.0);
      float best = 81.0;
      for (int j = -1; j < 2; j++) for (int i = -1; i < 2; i++) {
        vec4 dot_ = texelFetch(list, (ivec2(c) + ivec2(i, j) + n) % n, 0);
        vec2 to = c + vec2(i, j) + dot_.xy - p;
        float d = dot(to, to);
        if (d < best) { best = d; own = dot_.zw; way = to; }
      }
      return vec4(way, sqrt(best), 0.0);
    }
    void main() {
      vec2 hair, tuft;
      vec4 a = near(hairs, ${many}, at, hair), b = near(tufts, 14, at, tuft);
      float tall = (0.62 + hair.x * 0.38) * (1.0 - min(0.42, b.z * 0.5)) * (0.86 + tuft.x * 0.14);
      gl_FragColor = vec4(clamp(tall * (1.12 - pow(a.z / 0.72, 1.7)), 0.0, 1.0), hair.y * 0.65 + tuft.y * 0.35, b.xy * 0.5 + 0.5);
    }`,
    { hairs: { value: hairs }, tufts: { value: tufts } },
  )
  bake(renderer, material, target)
  for (const x of [hairs, tufts, material]) x.dispose()
  return target
}

// Visible parts of Fino: fur, clothes, eyes and mouth on one common skeleton
export class Body {
  constructor(ctx, parent) {
    const { look, shape } = ctx
    this.trash = []
    const keep = (x) => (this.trash.push(x), x)
    this.renderer = ctx.renderer
    this.u = {
      uBones: { value: new Float32Array(bones.length * 12) },
      uShells: { value: 0 },
      uStrands: { value: look.clear },
      // Direction in which the hairs are blown, in the axes of the model
      uWind: { value: new Vector3() },
      // Hair below a hat: height, reach to the side, strength, how much higher at the back
      uPress: { value: new Vector4(9, 1, 0, 0) },
      uHead: { value: new Matrix4() },
      uGaze: { value: new Vector4(0, 0, 1, 0) },
      // For each eye: upper lid, its tilt, lower lid, 0
      uLids: { value: [new Vector4(), new Vector4()] },
      // Smile, opening, width, roundness
      uMouth: { value: new Vector4(0.5, 0, 1, 0) },
      uFine: { value: 0 },
      // How wet the fur is, the wind of the run, the tie moved against its rest
      uSoak: { value: 0 },
      uRush: { value: 0 },
      uTie: { value: Array.from({ length: 5 }, () => new Vector4()) },
      uTufts: { value: look.clear },
      uWidth: { value: 0.01 },
      // How clearly single hairs can be seen
      uClose: { value: 1 },
      uSafe: { value: 0 },
    }
    const lights = () => UniformsUtils.clone(UniformsLib.lights)
    const own = (options) => {
      const m = keep(free(look, { lights: true, ...options, uniforms: {} }))
      m.uniforms = { ...lights(), ...look.u, ...this.u }
      return m
    }
    const add = (geometry, material, name) => {
      const mesh = new Mesh(geometry, material)
      mesh.name = name
      mesh.frustumCulled = false
      mesh.receiveShadow = true
      mesh.userData.mirror = true
      parent.add(mesh)
      return mesh
    }

    // ---- Fur ----
    const fur = keep(new InstancedBufferGeometry())
    for (const k of ['position', 'normal', '_bone', '_weight', '_tone', '_comb', '_karte']) fur.setAttribute(k, shape.fell.getAttribute(k))
    const where = shape.fell.getAttribute('position')
    fur.setAttribute('_rust', new BufferAttribute(new Float32Array(where.count).map((_, i) => rust(where.getX(i), where.getY(i), where.getZ(i))), 1))
    fur.setIndex(shape.fell.index)
    fur.instanceCount = 1
    const furHead = `${rig}
      uniform float uShells, uSoak, uRush; uniform vec3 uWind; uniform vec4 uPress;
      attribute vec4 _tone, _comb; attribute vec2 _karte;
      // Hats sit higher at the back of the head, so the hair stands up to there.
      float pressed(vec3 p) { return 1.0 - uPress.z * smoothstep(uPress.x - 0.03, uPress.x + 0.03, p.y - uPress.w * (1.0 - smoothstep(-0.25, 0.05, p.z))) * smoothstep(uPress.y + 0.03, uPress.y - 0.03, abs(p.x)); }`
    this.fur = add(
      fur,
      own({
        alphaToCoverage: true,
        vertexShader: `${air}
          ${furHead}
          attribute float _rust;
          varying vec4 vTone, vMap; varying vec3 vAlong, vLong;
          ${lit}
          void main() {
            // The outer shells come first, so that the depth test saves work on the inner ones.
            float h = uShells > 0.5 ? 1.0 - float(gl_InstanceID) / uShells : 0.0;
            // Wet hair lies flat.
            float len = _tone.w * 0.16 * pressed(position) * (1.0 - 0.38 * uSoak);
            #ifdef TUFTS
              // Below the tufts there is only a short undercoat.
              len *= mix(1.0, 0.42, smoothstep(0.010, 0.024, len));
            #endif
            float mag = length(_comb.xyz);
            vec3 p = position, n = normal;
            vec3 lay = _comb.xyz - n * dot(_comb.xyz, n);
            // Gusts run over the fur from front to back and part it.
            float wave = sin(dot(position, vec3(7.0, 9.0, 11.0)) + uTime * 21.0) * 0.6 + sin(dot(position, vec3(-17.0, 13.0, 19.0)) + uTime * 31.0) * 0.4;
            vec3 wind = (uWind * (1.0 + 0.55 * wave * uRush) + vec3(0.22 * wave * uRush, 0.0, 0.0)) * (1.0 - 0.6 * uSoak);
            wind -= n * min(dot(wind, n), 0.0);
            float up = uShells > 0.5 ? h : 0.45;
            vec3 hair = n * up * (1.0 - 0.35 * mag * up) + lay * up * (0.35 + 0.6 * up) + wind * up * up;
            p += hair * len;
            vec3 along = lay + wind * 0.5 + n * 0.35;
            vec4 rowX, rowY, rowZ;
            joints(rowX, rowY, rowZ);
            p = posePoint(p, rowX, rowY, rowZ);
            vec3 n2 = poseDirection(n, rowX, rowY, rowZ);
            vec3 t = poseDirection(along, rowX, rowY, rowZ);
            mat3 m = mat3(modelMatrix);
            vec3 world = (modelMatrix * vec4(p, 1.0)).xyz;
            light(world, normalize(m * n2));
            vAlong = normalize(m * t);
            float ear = 0.0;
            for (int i = 0; i < 4; i++) { float b = _bone[i] * 63.0; ear += _weight[i] * step(5.5, b) * step(b, 9.5); }
            vTone = vec4((_tone.xyz - 0.5) * 0.24, _rust); vLong = vec3(len, _comb.w, ear);
            vMap = vec4(_karte, h, mag);
            ${place}
          }`,
        fragmentShader: `
          uniform sampler2D uStrands; uniform float uShells, uSoak, uClose;
          varying vec4 vTone, vMap; varying vec3 vAlong, vLong;
          ${seen}
          ${pelt}
          void main() {
            float h = vMap.z;
            vec2 at = vMap.xy * 2.3;
            float a = 1.0;
            #ifdef SHELLS
              // Hairs of one tuft lean towards each other, wet ones stick together in points.
              #ifdef TUFTS
                const float bias = -0.5;
              #else
                const float bias = 0.12;
              #endif
              vec4 tuft = texture2D(uStrands, at, bias);
              vec4 s = texture2D(uStrands, at + (tuft.ba - 0.5) * mix(0.075, 0.125, uSoak) * h * h, bias - 0.1);
              if (h > 0.001) {
                if (vLong.x < 0.0012) discard;
                float over = s.r - h - uSoak * 0.22 * h * length(tuft.ba - 0.5);
                a = smoothstep(-0.02, 0.10, over + 0.02);
                if (a < 0.1) discard;
              }
              #ifndef TUFTS
                // Lighting should not jump from a dark root to a bright tip
                // when only two or three shells cover the on-screen fur.
                h = mix(h, 0.2 + 0.56 * s.r, 0.62);
              #endif
            #else
              // Filter fine hairs inside a pixel instead of sparkling at each camera step.
              vec4 s = texture2D(uStrands, at, 0.35);
              h = mix(0.48, s.r, 0.78);
            #endif
            // Short hair is no brush: its ground is hardly darker than the hair itself.
            float thin = smoothstep(0.008, 0.022, vLong.x);
            float shift = (s.g - 0.5) * 0.045 * clamp(vLong.x * 30.0, 0.15, 1.0);
            vec4 k = vec4(smoothstep(-0.006, 0.010, vTone.x + shift), smoothstep(-0.03, 0.05, vTone.y + shift * 1.6), clamp(vTone.w + (s.g - 0.5) * 0.3, 0.0, 1.0), smoothstep(-0.02, 0.05, vTone.z));
            #ifdef TUFTS
              vec3 base = dyed(k, mix(0.55, h, thin * uClose), 0.5);
            #else
              vec3 base = dyed(k, h, s.g);
            #endif
            base = mix(base, vec3(1.0, 0.36, 0.33), k.w * mix(0.42, 0.95, smoothstep(0.02, 0.09, vTone.z)));
            // Water between the hairs swallows light.
            base *= mix(vec3(1.0), mix(vec3(0.62, 0.5, 0.45), vec3(0.72, 0.7, 0.68), k.x), uSoak);
            // Less light arrives between the hairs.
            float thick = smoothstep(0.0, 0.03, vLong.x);
            #ifdef SHELLS
              #ifdef TUFTS
                thick *= 0.25 + 0.75 * thin;
              #endif
              float inside = mix(1.0, 0.42 + 0.72 * h, thick * mix(0.95, 0.4, k.x));
            #else
              float inside = mix(1.0, 0.62 + 0.55 * s.r, thick);
            #endif
            #ifdef TUFTS
              inside *= mix(1.0, mix(0.76, 0.9, k.x), thin);
            #endif
            vec3 n = normalize(vN), v = normalize(vV), t = normalize(vAlong);
            vec3 c = combed(base, k, n, t, v, h, s.g, mix(0.42, 1.0, vLong.y), inside);
            c += against(k, n, v, h) * (0.35 + 0.65 * thick);
            c += glowing(k, n, v, vLong.z) * (0.35 + 0.65 * s.r) * (0.6 + 0.8 * noise2(vMap.xy * 21.0)) * inside;
            ${show}
          }`,
      }),
      'fell',
    )
    const depth = (head, code) => {
      const m = keep(new MeshDepthMaterial({ depthPacking: RGBADepthPacking }))
      m.onBeforeCompile = (s) => {
        Object.assign(s.uniforms, { uTime: look.u.uTime }, this.u)
        s.vertexShader = 'uniform float uTime;\n' + head + '\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvec3 flatNormal = normal;\n' + code + '\nposed(transformed, flatNormal);')
      }
      m.customProgramCacheKey = () => 'fino' + code.length
      return m
    }
    this.fur.castShadow = true
    this.fur.customDepthMaterial = depth(furHead, 'transformed += normal * _tone.w * 0.16 * 0.4 * pressed(position);')
    // One shell is enough for the shadow.
    this.fur.onBeforeShadow = () => (fur.instanceCount = 1)
    this.fur.onBeforeRender = (renderer, scene, camera) => (fur.instanceCount = this.layers(renderer, camera) + 1)

    // ---- Tufts on top of it, see run-locks.js ----
    this.fell = shape.fell
    this.locks = add(
      keep(new InstancedBufferGeometry()),
      own({
        alphaToCoverage: true,
        side: DoubleSide,
        vertexShader: `${air}
          ${furHead.replace('attribute vec4 _tone, _comb; attribute vec2 _karte;', 'uniform float uWidth, uClose; attribute vec4 _root, _high, _lay, _coat, _form;')}
          varying vec4 vCoat, vLock; varying vec3 vAlong, vSide, vMore;
          ${lit}
          void main() {
            float s = position.y;
            vec3 n = normalize(_high.xyz), lay = _lay.xyz;
            vec4 a, b, c;
            joints(a, b, c);
            mat3 m = mat3(modelMatrix);
            vec3 root = (modelMatrix * vec4(dot(a, vec4(_root.xyz, 1.0)), dot(b, vec4(_root.xyz, 1.0)), dot(c, vec4(_root.xyz, 1.0)), 1.0)).xyz;
            vec3 up = normalize(m * vec3(dot(a.xyz, n), dot(b.xyz, n), dot(c.xyz, n)));
            vec3 v = normalize(uEye - root);
            float flat_ = pressed(_root.xyz), len = _root.w * 0.6 * (0.35 + 0.65 * flat_) * (1.0 - 0.2 * uSoak);
            // Tufts on the far side cost nothing.
            if (dot(up, v) < -0.35 || flat_ < 0.08) { gl_Position = vec4(2.0, 2.0, 2.0, 1.0); return; }
            // Gusts run over the fur from front to back and part it.
            float wave = sin(dot(_root.xyz, vec3(7.0, 9.0, 11.0)) + uTime * 21.0) * 0.6 + sin(dot(_root.xyz, vec3(-17.0, 13.0, 19.0)) + uTime * 31.0 + _form.x * 2.0) * 0.4;
            vec3 wind = (uWind * (1.0 + 0.55 * wave * uRush) + vec3(0.22 * wave * uRush, 0.0, 0.0)) * (1.0 - 0.6 * uSoak) * (0.2 + 0.9 * _high.w);
            wind -= n * min(dot(wind, n), 0.0);
            // Rises from the skin, then bends over and lies down along the comb.
            float mag = length(lay), stand = _high.w * (1.0 - 0.5 * uSoak) * flat_;
            float fall = stand * mix(0.2, 0.6, mag);
            vec3 way = n * (stand * s - fall * s * s) + lay * s * (0.50 + 0.50 * s) + wind * s * s;
            vec3 along = n * (stand - 2.0 * fall * s) + lay * (0.50 + s) + wind * 2.0 * s + n * 0.001;
            way = m * vec3(dot(a.xyz, way), dot(b.xyz, way), dot(c.xyz, way));
            along = normalize(m * vec3(dot(a.xyz, along), dot(b.xyz, along), dot(c.xyz, along)));
            vec3 world = root + way * len;
            // Every tuft turns its broad side to the eye, so that the outline gets real hair.
            vec3 side = cross(v + up * 0.5, along);
            side /= max(length(side), 0.05);
            float wide = uWidth * length(vec3(a.x, b.x, c.x)) * (0.7 + 0.6 * _form.y) * min(1.5, 0.22 + _root.w * 10.0);
            world += side * position.x * wide * (s < 0.1 ? 0.75 : 1.0 - 0.45 * s * s);
            light(world, up);
            vAlong = along; vSide = side;
            vCoat = vec4(_coat.xy, clamp(_coat.z + (_form.y - 0.5) * 0.22 * uClose, 0.0, 1.0), _coat.w);
            vLock = vec4((position.x * 0.5 + 0.5 + floor(_form.x * 3.99)) * 0.25, s, _form.y, _form.w);
            vMore = vec3(mix(0.42, 1.0, _lay.w), _form.z, clamp(len * 16.0 - 0.15, 0.0, 1.0));
            ${place}
          }`,
        fragmentShader: `
          uniform sampler2D uTufts; uniform float uSoak, uClose;
          varying vec4 vCoat, vLock; varying vec3 vAlong, vSide, vMore;
          ${seen}
          ${pelt}
          void main() {
            vec4 q = texture2D(uTufts, vLock.xy);
            float a = clamp((q.r - 0.5) / max(fwidth(q.r) * 1.2, 0.12) + 0.5, 0.0, 1.0);
            if (a < 0.12) discard;
            // Seen from afar single hairs would only flicker.
            float s = vLock.y, r = mix(0.5, q.g * 0.6 + vLock.z * 0.4, uClose), across = fract(vLock.x * 4.0) * 2.0 - 1.0;
            vec3 t = normalize(vAlong), v = normalize(vV), n = normalize(normalize(vN) + vSide * (across * 0.5 + (q.b - 0.5) * 0.5));
            // Tufts on top shade the roots of the next ones.
            float deep = vMore.z * (1.0 - 0.55 * vCoat.x) * (0.2 + 0.8 * uClose);
            float open = (1.0 - 0.4 * deep * smoothstep(0.75, 0.05, s)) * mix(1.0, q.a * 1.3, 0.4 * deep * uClose) * (1.0 - 0.14 * deep * across * across) * mix(0.86, 1.12, vLock.w);
            vec3 base = dyed(vCoat, mix(0.62, 0.34 + 0.58 * smoothstep(0.0, 1.0, s), (0.25 + 0.75 * vMore.z) * (0.3 + 0.7 * uClose)), r);
            base *= mix(vec3(1.0), mix(vec3(0.62, 0.5, 0.45), vec3(0.72, 0.7, 0.68), vCoat.x), uSoak);
            vec3 c = combed(base, vCoat, n, t, v, s, r, vMore.x, open) + against(vCoat, normalize(vN), v, s) * vMore.z * open + glowing(vCoat, normalize(vN), v, vMore.y) * (0.5 + 0.7 * r);
            ${show}
          }`,
      }),
      'haar',
    )
    this.locks.userData.mirror = false
    this.locks.onBeforeRender = (renderer, scene, camera) => {
      const pixels = this.pixels(renderer, camera)
      const share = Math.min(1, Math.max(0.3, pixels / 210))
      this.u.uClose.value = Math.min(1, Math.max(0.25, pixels / 400))
      this.locks.geometry.instanceCount = Math.round(this.many1 * share)
      this.u.uWidth.value = this.wide / Math.sqrt(share)
    }

    // ---- Clothes ----
    const cloth = keep(
      solid(look, { vertexColors: true, roughness: 1 }, {
        name: 'fino-stoff',
        mats: true,
        uniforms: this.u,
        head: clothHead + 'varying vec3 vBind;',
        move: 'vBind = position; vec3 turned = normal; loose(transformed, turned); posed(transformed, turned); vNormal = normalize(normalMatrix * turned);',
        headFragment: safe + 'varying vec3 vBind; uniform float uFine, uRush, uSoak;',
        // Threads of the fabric, only close to the camera
        color: `float woven = step(0.7, vMat.w) * step(vMat.w, 0.8);
          float close = woven * uFine * smoothstep(7.5, 2.5, length(vWorld - uEye));
          vec2 thread = vec2(vBind.x + vBind.z, vBind.y) * 480.0;
          float weave = sin(thread.x) * sin(thread.y);
          diffuseColor.rgb *= 1.0 + close * weave * 0.075;
          diffuseColor.rgb *= 1.0 - woven * uSoak * 0.3;
          // Soft folds that wander over the shirt in the wind
          float shirt = woven * step(0.2, vBind.y) * step(-0.2, vBind.z) * uFine;
          vec2 crease = vec2(vBind.x * 13.0 + vBind.z * 9.0, vBind.y * 5.0 - uTime * 3.0 * uRush);
          float folds = noise2(crease) + 0.5 * noise2(crease * 2.3 + 5.0);
          diffuseColor.rgb *= 1.0 - shirt * smoothstep(0.75, 0.35, folds) * 0.10;
          // Profile of the soles
          float sole = step(0.93, vMat.x) * step(vMat.w, 0.1) * smoothstep(0.019, 0.016, vBind.y);
          float rib = abs(fract((vBind.z + abs(abs(vBind.x) - 0.114) * 0.7) * 26.0) - 0.5);
          float soft_ = fwidth(rib) + 0.02;
          diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.75, 0.95, 0.85) * (0.5 + 0.5 * vColor.g), sole * smoothstep(0.17 + soft_, 0.17 - soft_, rib));`,
        // Coin and buckles keep some shine in the dark.
        glow: 'totalEmissiveRadiance += diffuseColor.rgb * (0.03 + vMat.y * 0.28) * uSky.w;',
        relief: `normal = normalize(normal + close * 0.13 * vec3(cos(thread.x) * sin(thread.y), sin(thread.x) * cos(thread.y), 0.0));
          normal = normalize(normal + shirt * vec3(noise2(crease + vec2(0.35, 0.0)) - noise2(crease - vec2(0.35, 0.0)), (noise2(crease + vec2(0.0, 0.35)) - noise2(crease - vec2(0.0, 0.35))) * 0.5, 0.0) * 0.55);`,
        finish: `float edge = 1.0 - clamp(dot(normalize(vViewPosition), normal), 0.0, 1.0);
          vec3 toSun = normalize(vWorld - uEye);
          float behind = pow(clamp(dot(toSun, uSunDir) * 0.5 + 0.5, 0.0, 1.0), 3.0);
          outgoingLight += (uSunColor * 0.05 * behind + uSkyMid * 0.16 + uGlow * 0.08) * edge * edge * edge * (0.35 + 0.65 * diffuseColor.rgb);
          vec4 shine = guarded(edge);
          outgoingLight = outgoingLight * shine.a + shine.rgb;`,
      }),
    )
    this.cloth = add(shape.stoff, cloth, 'stoff')
    this.cloth.castShadow = true
    this.cloth.customDepthMaterial = depth(clothHead, 'loose(transformed, flatNormal);')

    // ---- Mouth: drawn on a piece of the snout ----
    this.mouth = add(
      shape.mund,
      own({
        alphaToCoverage: true,
        vertexShader: `${air}
          ${rig}
          varying vec3 vBind;
          ${lit}
          void main() {
            vec3 p = position, n = normal;
            vBind = position - vec3(${face.head.map((x) => x.toFixed(3)).join(', ')});
            posed(p, n);
            vec3 world = (modelMatrix * vec4(p, 1.0)).xyz;
            light(world, normalize(mat3(modelMatrix) * n));
            ${place}
          }`,
        fragmentShader: `
          uniform vec4 uMouth;
          varying vec3 vBind;
          ${seen}
          void main() {
            vec2 p = vBind.xy;
            float w = 0.098 * uMouth.z, u = p.x / w, f = 1.0 - u * u;
            float arc = sqrt(max(f, 0.0));
            float top = -0.152 + uMouth.x * 0.040 * (u * u - 0.42) + uMouth.w * 0.03 * arc;
            float slope = uMouth.x * 0.040 * 2.0 * u / w;
            float low = top - uMouth.y * 0.105 * pow(max(f, 0.0), 0.62) - uMouth.w * 0.02 * arc;
            float px = max(fwidth(p.x) + fwidth(p.y), 0.0004) * 0.6;
            float line = 0.0052;
            // Distance to the upper lip and to the lower lip
            float dTop = abs(p.y - top) / sqrt(1.0 + slope * slope);
            vec2 corner = vec2(abs(p.x) - w, p.y - (-0.152 + uMouth.x * 0.040 * 0.58));
            float ends = length(corner);
            float lip = f > 0.0 ? dTop : ends;
            float open = uMouth.y + uMouth.w;
            float inside = f > 0.0 ? min(top - p.y, p.y - low) : -ends;
            lip = min(lip, abs(inside) + step(open, 0.02));
            // Fold from the nose to the mouth
            float fold = max(abs(p.x) - 0.001, max(p.y + 0.085, top - p.y));
            lip = min(lip, max(fold, 0.0));
            float a = max(smoothstep(line + px, line - px, lip), smoothstep(-px, px, inside) * step(0.02, open));
            if (a < 0.05) discard;
            vec3 lipColor = vec3(0.075, 0.016, 0.014);
            vec3 base = vec3(0.22, 0.008, 0.02) * (0.55 + 0.45 * smoothstep(0.0, 0.03, inside));
            float t = length((p - vec2(0.0, low + 0.012)) / vec2(w * 0.72, 0.022 + 0.030 * open)) - 1.0;
            vec3 tongue = mix(vec3(0.93, 0.13, 0.16), vec3(1.0, 0.27, 0.27), smoothstep(-0.1, -0.8, t)) * (1.0 - 0.35 * smoothstep(0.006, 0.0, abs(p.x)));
            base = mix(base, tongue, smoothstep(0.06, -0.06, t));
            // Two small corner teeth
            float tooth = top - p.y - 0.021 * max(1.0 - abs(abs(u) - 0.58) / 0.17, 0.0) * smoothstep(0.1, 0.35, open);
            base = mix(vec3(0.95, 0.93, 0.88), base, smoothstep(-px, px, tooth));
            base = mix(lipColor, base, smoothstep(line * 0.7 - px, line * 0.7 + px, inside));
            vec3 n = normalize(vN);
            vec3 c = base * (vSky + vSun * clamp(dot(n, vL) * 0.7 + 0.3, 0.0, 1.0));
            vec3 r = reflect(-normalize(vV), n);
            c += pow(max(dot(r, vL), 0.0), 30.0) * vSun * 0.25 * smoothstep(0.1, -0.3, t);
            ${show}
          }`,
      }),
      'mund',
    )

    // ---- Eyes: ball, upper and lower lid for both sides. "_eye" = side, part, across, along ----
    const eye = keep(new BufferGeometry())
    const points = []
    const index = []
    const grid = (side, part, nx, ny) => {
      const first = points.length / 4
      for (let j = 0; j <= ny; j++) for (let i = 0; i <= nx; i++) points.push(side, part, (i / nx) * 2 - 1, j / ny)
      for (let j = 0; j < ny; j++)
        for (let i = 0; i < nx; i++) {
          const a = first + j * (nx + 1) + i
          const b = a + nx + 1
          if (part === 1) index.push(a, a + 1, b, b, a + 1, b + 1)
          else if (part === 2) index.push(a, b, a + 1, b, b + 1, a + 1)
          else index.push(a, a + 1, b, b, a + 1, b + 1)
        }
    }
    for (const side of [1, -1]) {
      grid(side, 0, 18, 14)
      grid(side, 1, 14, 5)
      grid(side, 2, 14, 4)
    }
    eye.setAttribute('_eye', new BufferAttribute(new Float32Array(points), 4))
    eye.setAttribute('position', new BufferAttribute(new Float32Array((points.length / 4) * 3), 3))
    eye.setIndex(index)
    const list = (a) => a.map((x) => x.toFixed(4)).join(', ')
    this.eyes = add(
      eye,
      own({
        vertexShader: `${air}
          uniform mat4 uHead; uniform vec4 uLids[2];
          attribute vec4 _eye;
          varying vec3 vBall; varying vec4 vEye; varying vec3 vAcross, vUp;
          ${lit}
          void main() {
            vec4 lid = _eye.x > 0.0 ? uLids[0] : uLids[1];
            float a = _eye.z * 1.5708, e, k = 1.0;
            if (_eye.y < 0.5) e = mix(-1.7, 1.7, _eye.w);
            else {
              float t = _eye.w;
              float rim = _eye.y < 1.5 ? mix(1.12, -0.46, lid.x) + lid.y * a * _eye.x : mix(-1.24, -0.1, lid.z) + 0.1 * a * a * lid.z;
              rim = clamp(rim, -1.3, 1.3);
              e = mix(rim, _eye.y < 1.5 ? 1.9 : -1.9, max(t - 0.2, 0.0) / 0.8);
              // The edge of the lid has some thickness.
              k = (t < 0.1 ? 1.004 : 1.075) + (t < 0.1 ? 0.0 : 0.02 * sin(t * 3.14));
            }
            vec3 q = vec3(sin(a), cos(a) * sin(e), cos(a) * cos(e));
            vBall = q; vEye = _eye;
            float yaw = ${face.yaw.toFixed(4)} * _eye.x, c = cos(yaw), s = sin(yaw);
            vec3 size = vec3(${list(face.size)});
            vec3 p = q * size * k, n = normalize(q / size);
            mat3 turn = mat3(c, 0.0, -s, 0.0, 1.0, 0.0, s, 0.0, c);
            p = turn * p + vec3(${face.eye[0]} * _eye.x, ${face.eye[1]}, ${face.eye[2]});
            p = (uHead * vec4(p, 1.0)).xyz;
            mat3 m = mat3(modelMatrix) * mat3(uHead);
            vec3 world = (modelMatrix * vec4(p, 1.0)).xyz;
            vAcross = normalize(m * turn * vec3(1.0, 0.0, 0.0)); vUp = normalize(m * vec3(0.0, 1.0, 0.0));
            light(world, normalize(m * (turn * n)));
            ${place}
          }`,
        fragmentShader: `
          uniform vec4 uGaze; uniform vec4 uLids[2]; uniform sampler2D uStrands;
          varying vec3 vBall; varying vec4 vEye; varying vec3 vAcross, vUp;
          ${seen}
          void main() {
            float a = 1.0;
            vec3 n = normalize(vN), v = normalize(vV), c;
            float sun = clamp(dot(n, vL) * 0.7 + 0.3, 0.0, 1.0);
            if (vEye.y > 0.5) {
              float up = step(vEye.y, 1.5);
              vec3 skin = mix(vec3(0.95, 0.80, 0.64), vec3(1.0, 0.27, 0.03), up);
              skin *= 0.62 + 0.62 * texture2D(uStrands, vBall.xy * vec2(0.34, 0.30), -1.0).r;
              skin = mix(mix(vec3(0.45, 0.20, 0.13), vec3(0.045, 0.010, 0.008), up), skin, smoothstep(0.27, 0.31, vEye.w + (1.0 - up) * 0.10));
              c = skin * (vSky * 0.8 + vSun * sun);
            } else {
              vec2 q = vBall.xy;
              vec2 look = vec2(dot(v, vAcross), dot(v, vUp)), sunAt = vec2(dot(vL, vAcross), dot(vL, vUp));
              // The iris lies behind the cornea: seen from the side it moves deeper into the eye.
              vec2 g = q - uGaze.xy - look * 0.12;
              vec2 e = g * vec2(1.0, 0.86);
              float r = length(e), px = fwidth(r) + 0.004;
              vec2 dir = e / max(r, 0.001);
              vec3 white = mix(vec3(0.86, 0.88, 0.93), vec3(1.0), smoothstep(-0.9, 0.3, q.y));
              white *= 1.0 - 0.45 * smoothstep(0.55, 1.0, length(q * vec2(0.96, 0.9)));
              // Fibres around the pupil, noise on a circle has no seam
              float fibre = noise2(dir * 11.0 + r * 1.5) * 0.55 + noise2(dir * 25.0 - r * 2.5) * 0.45;
              // The hollow of the iris catches the light on the side away from it.
              vec2 from = normalize(sunAt * 0.6 + vec2(0.0, 0.75));
              float bowl = smoothstep(0.25, -0.75, dot(e, from)) * smoothstep(0.28, 0.62, r);
              vec3 iris = mix(vec3(0.075, 0.020, 0.010), vec3(0.62, 0.19, 0.03), bowl * (0.45 + 0.85 * fibre));
              iris += vec3(1.0, 0.42, 0.07) * pow(bowl, 3.0) * (0.12 + 0.5 * fibre * fibre);
              iris *= 1.0 - 0.35 * smoothstep(0.1, 0.05, abs(r - 0.52 * uGaze.z)) * (1.0 - fibre);
              iris = mix(iris, vec3(0.020, 0.006, 0.005), smoothstep(0.60, 0.70, r));
              float hole = 0.44 * uGaze.z + (fibre - 0.5) * 0.02;
              iris = mix(vec3(0.007, 0.003, 0.004), iris, smoothstep(hole - 0.02, hole + 0.05, r));
              float inIris = smoothstep(0.71 + px, 0.71 - px, r);
              vec3 base = mix(white, iris, inIris);
              // Lids: the upper one throws a soft shadow, water stands on the edge of the lower one.
              vec4 lid = vEye.x > 0.0 ? uLids[0] : uLids[1];
              float a0 = asin(clamp(vBall.x, -1.0, 1.0)), e0 = atan(vBall.y, max(vBall.z, 0.001));
              float roof = mix(1.12, -0.46, lid.x) + lid.y * a0 * vEye.x, sill = mix(-1.24, -0.1, lid.z) + 0.1 * a0 * a0 * lid.z;
              float shaded = 1.0 - 0.55 * smoothstep(0.62, 0.05, roof - e0);
              c = base * (vSky * 1.05 + vSun * sun * 0.8) * shaded;
              // The cornea bulges over the iris and mirrors the sky.
              vec3 nc = normalize(n + (vAcross * g.x + vUp * g.y) * 0.45 * inIris);
              vec3 r3 = reflect(-v, nc);
              float fres = 0.035 + 0.6 * pow(1.0 - max(dot(nc, v), 0.0), 4.0);
              c += skyLight(r3, 0.12) * uSky.w * (fres + 0.05 * inIris * smoothstep(-0.1, 0.5, r3.y)) * shaded;
              // Catch lights: they follow the eye a little less than the pupil.
              vec2 spot = q - uGaze.xy * 0.75 - look * 0.25;
              float big = length((spot - vec2(0.23, 0.32)) * vec2(1.0, 0.8)) - 0.175;
              float small_ = length((spot - vec2(-0.24, -0.34)) * vec2(1.0, 0.85)) - 0.08;
              float shine = smoothstep(px, -px, big) + 0.55 * smoothstep(px * 1.5, -px * 1.5, small_);
              c += shine * (0.55 + dot(vSky, vec3(0.3)) * 0.7 + uSunColor * 0.05);
              float brim = smoothstep(0.13, 0.05, e0 - sill) * smoothstep(-0.02, 0.03, e0 - sill);
              c = mix(c, c * vec3(1.0, 0.86, 0.82), brim * 0.6);
              c += brim * smoothstep(0.35, 0.9, sin(a0 * 5.0 + 1.2) * 0.5 + 0.5) * (vSky * 0.45 + vSun * 0.25);
            }
            ${show}
          }`,
      }),
      'augen',
    )
    this.shells = 0
    // Distance to the camera, written by run-scene.js
    this.far = 5
  }
  // Pixels for each metre of Fino
  pixels(renderer, camera) {
    const { height } = renderer.getRenderTarget() || renderer.domElement
    return (height * camera.projectionMatrix.elements[5]) / 2 / Math.max(1, this.far)
  }
  // Seen from afar the hair is only a few pixels long and needs fewer shells.
  layers(renderer, camera) {
    const { mirror } = camera.userData
    if (this.shells) {
      const px = this.pixels(renderer, camera)
      // Medium used all four fur layers even on a tiny silhouette. Save those
      // vertices for the close-up, when individual hairs actually separate.
      this.u.uShells.value = this.shells === 4
        ? Math.min(4, Math.max(2, Math.round(px * 0.015)))
        : Math.min(mirror ? this.shells / 2 : this.shells, Math.max(mirror ? 3 : 5, Math.round(px * (this.many > 64 ? 0.075 : 0.055))))
    }
    return this.u.uShells.value
  }
  quality(level) {
    // Finer hair for the best level, baked when it is needed
    const many = level > 2 ? 112 : 64
    if (many !== this.many) {
      this.hairs?.dispose()
      this.hairs = strands(this.renderer, many)
      this.many = many
      this.u.uStrands.value = this.hairs.texture
    }
    this.shells = [0, 4, 6, 12][level]
    // Tufts from level 2 on
    const count = [0, 0, 11000, 18000][level]
    if (count && count !== this.many1) {
      this.locks.geometry.dispose()
      this.locks.geometry = scatter(this.fell, count, level > 2 ? 4 : 3)
      this.tufts ??= tufts(this.renderer)
      this.u.uTufts.value = this.tufts.texture
    }
    this.many1 = count
    this.wide = level > 2 ? 0.0105 : 0.0135
    this.locks.visible = count > 0
    this.u.uShells.value = this.shells
    this.u.uFine.value = level > 0 ? 1 : 0
    const m = this.fur.material
    m.defines = this.shells ? { SHELLS: 1, ...(count && { TUFTS: 1 }) } : {}
    m.needsUpdate = true
  }
  dispose() {
    this.hairs?.dispose()
    this.tufts?.dispose()
    this.locks.geometry.dispose()
    this.trash.forEach((x) => x.dispose())
  }
}

// Woollen balls on hats: position and radius in the axes of the model
const wool = {
  muetze: { dye: [0.98, 0.93, 0.84], balls: [[0, 1.93, -0.03, 0.15]] },
  bollenhut: {
    dye: [0.9, 0.028, 0.035],
    balls: [
      [0, 1.683, 0.388, 0.135], [0, 1.627, -0.41, 0.135], [-0.43, 1.655, -0.011, 0.135], [0.43, 1.655, -0.011, 0.135], [-0.31, 1.67, 0.279, 0.12], [0.31, 1.67, 0.279, 0.12], [-0.31, 1.629, -0.3, 0.12],
      [0.31, 1.629, -0.3, 0.12], [0, 1.813, 0.169, 0.145], [0, 1.786, -0.21, 0.145], [-0.21, 1.799, -0.021, 0.145], [0.21, 1.799, -0.021, 0.145], [0, 1.889, -0.027, 0.16],
    ],
  },
}
// The hat itself with knitting, straw, metal and glass, and its woollen balls in shells
export class Hat {
  constructor(ctx, parent, body) {
    this.shape = ctx.shape
    this.trash = []
    const keep = (x) => (this.trash.push(x), x)
    this.material = keep(
      solid(ctx.look, { vertexColors: true, roughness: 1 }, {
        name: 'fino-hut',
        mats: true,
        uniforms: { uFine: body.u.uFine, uSafe: body.u.uSafe },
        head: 'varying vec3 vBind;',
        move: 'vBind = position;',
        headFragment: safe + 'varying vec3 vBind; uniform float uFine;',
        color: `float knit = step(0.55, vMat.w) * step(vMat.w, 0.62), straw = step(0.62, vMat.w) * step(vMat.w, 0.7);
          float near_ = uFine * smoothstep(9.0, 3.5, length(vWorld - uEye));
          float turn_ = atan(vBind.x, vBind.z) * 0.15915;
          // Rows of V-shaped stitches
          vec2 st = vec2(turn_ * 72.0, vBind.y * 46.0);
          float half_ = abs(fract(st.x) - 0.5) * 2.0;
          float row = fract(st.y - half_ * 0.55);
          float yarn = sqrt(max(1.0 - pow(abs(half_ - 0.5) * 1.9, 2.0), 0.0)) * sqrt(max(1.0 - pow(abs(row - 0.5) * 1.8, 2.0), 0.0));
          // Norwegian pattern, stitch by stitch, on the red part
          float line_ = floor(st.y - half_ * 0.55) - 73.0, sx = abs(mod(floor(st.x), 8.0) - 3.5);
          float motif = step(abs(line_), 0.1) + step(abs(line_ - 8.0), 0.1) + step(abs(abs(line_ - 4.0) + sx - 2.5), 0.1) * step(abs(line_ - 4.0), 2.6) + step(sx, 0.6) * step(abs(line_ - 4.0), 0.1);
          diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.95, 0.90, 0.80), clamp(motif, 0.0, 1.0) * knit * step(vColor.g, vColor.r * 0.4));
          diffuseColor.rgb *= mix(1.0, 0.42 + 0.78 * yarn, knit * near_);
          float glass = step(0.05, vMat.w) * step(vMat.w, 0.2) * step(vMat.z, 0.05);
          diffuseColor.rgb = mix(diffuseColor.rgb, mix(vec3(1.0, 0.33, 0.06), vec3(0.03, 0.10, 0.42), smoothstep(1.17, 1.33, vBind.y)), glass);
          float r_ = length(vBind.xz);
          float plait = sin(r_ * 330.0 + sin(turn_ * 6.2832 * 60.0) * 1.2) * 0.5 + 0.5;
          diffuseColor.rgb *= mix(1.0, 0.86 + 0.26 * plait, straw * near_);`,
        relief: `normal = normalize(normal + near_ * (knit * vec3((half_ - 0.5) * 0.5, (0.5 - row) * 0.5, 0.0) + straw * vec3(0.0, (plait - 0.5) * 0.35, 0.0)));`,
        glow: 'totalEmissiveRadiance += diffuseColor.rgb * uSky.w * 0.2 * (1.0 - vMat.y);',
        finish: `float edge = 1.0 - clamp(dot(normalize(vViewPosition), normal), 0.0, 1.0);
          float behind = pow(clamp(dot(normalize(vWorld - uEye), uSunDir) * 0.5 + 0.5, 0.0, 1.0), 3.0);
          outgoingLight += (uSunColor * 0.06 * behind + uSkyMid * 0.16 + uGlow * 0.08) * edge * edge * edge * (0.3 + 0.7 * diffuseColor.rgb) * (1.0 + 2.0 * knit);
          // Stones and glasses shine from within
          float gem = step(0.05, vMat.w) * step(vMat.w, 0.2) * step(0.1, vMat.z);
          outgoingLight += diffuseColor.rgb * gem * (0.35 + 1.4 * pow(1.0 - edge, 6.0));
          vec4 shine = guarded(edge);
          outgoingLight = outgoingLight * shine.a + shine.rgb;`,
      }),
    )
    const add = (geometry, material) => {
      const mesh = new Mesh(geometry, material)
      mesh.matrixAutoUpdate = false
      mesh.frustumCulled = false
      mesh.castShadow = mesh.receiveShadow = true
      mesh.visible = false
      mesh.userData.mirror = true
      parent.add(mesh)
      return mesh
    }
    this.mesh = add(this.shape.muetze, this.material)
    const u = { ...body.u, uDye: { value: new Vector3() }, uShells: { value: 0 } }
    const m = keep(
      free(ctx.look, {
        lights: true,
        alphaToCoverage: true,
        vertexShader: `${air}
          uniform float uShells; uniform vec3 uWind;
          attribute vec4 _ball; attribute vec2 _karte;
          varying vec3 vMap;
          ${lit}
          void main() {
            float h = uShells > 0.5 ? 1.0 - float(gl_InstanceID) / uShells : 0.85;
            vec3 n = normal;
            vec3 p = _ball.xyz + (n * mix(0.68, 1.18, h) + (uWind * 0.16 + vec3(0.0, -0.10, 0.0)) * h * h) * _ball.w;
            vec3 world = (modelMatrix * vec4(p, 1.0)).xyz;
            light(world, normalize(mat3(modelMatrix) * n));
            vMap = vec3(_karte, h);
            ${place}
          }`,
        fragmentShader: `uniform sampler2D uStrands; uniform vec3 uDye;
          varying vec3 vMap;
          ${seen}
          void main() {
            float h = vMap.z, a = 1.0;
            vec4 s = texture2D(uStrands, vMap.xy * 1.5, -1.0);
            #ifdef SHELLS
              a = smoothstep(-0.02, 0.1, s.r * 1.15 - h);
              if (h > 0.06 && a < 0.1) discard;
              if (h <= 0.06) a = 1.0;
            #endif
            vec3 n = normalize(vN), v = normalize(vV);
            float nl = dot(n, vL) + (s.g - 0.5) * 0.3, wrap = clamp((nl + 0.45) / 1.45, 0.0, 1.0);
            vec3 base = uDye * (0.78 + 0.4 * s.g);
            vec3 c = base * (vSky + vSun * 1.4 * pow(wrap, 1.35)) * (0.30 + 0.80 * h);
            float edge = 1.0 - abs(dot(n, v)), behind = pow(clamp(dot(-v, uSunDir) * 0.5 + 0.5, 0.0, 1.0), 3.0);
            c += (uSunColor * 0.12 * behind * (0.3 + 0.7 * uDye) + uSkyMid * 0.15) * edge * edge * h;
            ${show}
          }`,
        uniforms: {},
      }),
    )
    m.uniforms = { ...UniformsUtils.clone(UniformsLib.lights), ...ctx.look.u, ...u }
    this.u = u
    this.wool = {}
    for (const name of Object.keys(wool)) this.wool[name] = keep(this.balls(wool[name].balls))
    this.fluff = add(this.wool.muetze, m)
    this.fluff.castShadow = false
    this.fluff.onBeforeRender = () => (this.fluff.geometry.instanceCount = u.uShells.value + 1)
    this.layers = 0
  }
  // A cube blown up to a ball: evenly spread triangles and an even map for the hairs
  balls(list) {
    const n = list.length > 4 ? 5 : 8
    const position = []
    const normal = []
    const ball = []
    const map = []
    const index = []
    const v = new Vector3()
    for (const b of list)
      for (let f = 0; f < 6; f++) {
        const first = position.length / 3
        for (let j = 0; j <= n; j++)
          for (let i = 0; i <= n; i++) {
            const x = Math.tan(((i / n) * 2 - 1) * (Math.PI / 4))
            const y = Math.tan(((j / n) * 2 - 1) * (Math.PI / 4))
            const s = f % 2 ? -1 : 1
            const axis = f >> 1
            v.set(axis === 0 ? s : axis === 1 ? y : x * s, axis === 0 ? x * s : axis === 1 ? s : y, axis === 0 ? y : axis === 1 ? x * s : s).normalize()
            position.push(b[0], b[1], b[2])
            normal.push(v.x, v.y, v.z)
            ball.push(...b)
            map.push((i / n) * b[3] * 1.6 + f * 0.31 + b[0], (j / n) * b[3] * 1.6 + f * 0.17 + b[2])
          }
        for (let j = 0; j < n; j++)
          for (let i = 0; i < n; i++) {
            const a = first + j * (n + 1) + i
            index.push(a, a + 1, a + n + 1, a + n + 1, a + 1, a + n + 2)
          }
      }
    const g = new InstancedBufferGeometry()
    const set = (name, data, size) => g.setAttribute(name, new BufferAttribute(new Float32Array(data), size))
    set('position', position, 3)
    set('normal', normal, 3)
    set('_ball', ball, 4)
    set('_karte', map, 2)
    g.setIndex(index)
    g.instanceCount = 1
    return g
  }
  wear(name) {
    this.name = name
    if (name) this.mesh.geometry = this.shape[name]
    if (this.wool[name]) {
      this.fluff.geometry = this.wool[name]
      this.u.uDye.value.set(...wool[name].dye)
    }
  }
  frame(matrix) {
    this.mesh.visible = !!this.name
    this.fluff.visible = !!this.wool[this.name]
    this.mesh.matrix.copy(matrix)
    this.fluff.matrix.copy(matrix)
    this.mesh.matrixWorldNeedsUpdate = this.fluff.matrixWorldNeedsUpdate = true
  }
  quality(level) {
    this.u.uShells.value = [0, 6, 9, 12][level]
    this.fluff.material.defines = level ? { SHELLS: 1 } : {}
    this.fluff.material.needsUpdate = true
  }
  dispose() {
    this.trash.forEach((x) => x.dispose())
  }
}

// Soft dark spot on the ground: one for the body, one below each shoe
export class Blot {
  constructor(ctx) {
    this.u = { uShoes: { value: new Vector4() }, uHigh: { value: new Vector3(1, 1, 1) } }
    const plane = new PlaneGeometry(2.4, 2.4)
    plane.rotateX(-Math.PI / 2)
    this.mesh = new Mesh(
      plane,
      free(ctx.look, {
        transparent: true,
        depthWrite: false,
        polygonOffset: true,
        polygonOffsetFactor: -2,
        polygonOffsetUnits: -2,
        uniforms: this.u,
        vertexShader: `varying vec2 vAt;
          void main() {
            vAt = position.xz;
            vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);
            #include <bend>
            gl_Position = projectionMatrix * mvPosition;
          }`,
        fragmentShader: `uniform vec4 uShoes; uniform vec3 uHigh; varying vec2 vAt;
          float spot(vec2 p, vec2 size) { p /= size; return exp(-dot(p, p) * 2.2); }
          void main() {
            float body = spot(vAt, vec2(0.55, 0.62) * (1.0 - min(uHigh.z, 2.0) * 0.12)) * 0.5 / (1.0 + uHigh.z * 0.25);
            float l = spot(vAt - uShoes.xy, vec2(0.15, 0.22) * (1.0 + uHigh.x * 2.5)) * 0.62 * exp(-uHigh.x * 7.0);
            float r = spot(vAt - uShoes.zw, vec2(0.15, 0.22) * (1.0 + uHigh.y * 2.5)) * 0.62 * exp(-uHigh.y * 7.0);
            float a = 1.0 - (1.0 - body) * (1.0 - l) * (1.0 - r);
            gl_FragColor = vec4(uSkyTop * 0.03, a * smoothstep(1.2, 0.8, length(vAt)));
            #include <tonemapping_fragment>
            #include <colorspace_fragment>
          }`,
      }),
    )
    this.mesh.renderOrder = 1
    ctx.scene.add(this.mesh)
  }
  // "high" is the height of the soles above the ground.
  frame(x, z, body, lx, lz, lh, rx, rz, rh) {
    this.mesh.position.set(x, 0.025, z)
    this.u.uShoes.value.set(lx - x, lz - z, rx - x, rz - z)
    this.u.uHigh.value.set(Math.max(0, lh), Math.max(0, rh), Math.max(0, body))
  }
  dispose() {
    this.mesh.geometry.dispose()
    this.mesh.material.dispose()
  }
}
