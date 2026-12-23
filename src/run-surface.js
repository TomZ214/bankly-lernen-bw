import { InstancedBufferAttribute, MeshBasicMaterial, MeshStandardMaterial, ShaderChunk, ShaderMaterial, Vector4 } from 'three'
import { open } from './run-light-sun'

// Where a triangle covers only the edge of a pixel, its values would be read outside of it. On thin or steep triangles they
// shoot far beyond every limit there, and single pixels become glowing squares or black dots. "centroid" stays inside.
// Goes first into the vertex shader ('out') and the fragment shader ('in').
export const centred = (way) => `#undef varying\n#define varying centroid ${way}\n`

// Shared shader code: sky colour, haze and lanterns. Everything reads the same values from run-look.js.
export const air = /* glsl */ `
uniform float uTime;
uniform vec3 uEye, uSunDir, uSunColor, uSkyTop, uSkyMid, uSkyLow, uGlow;
uniform vec4 uAir, uLamps, uSky;
uniform float uHazy;
uniform sampler2D uClouds;
// Roof over the street, see run-passage.js. uRoof: begin, end, distance of the lamps, shift between left and right.
// uRoofLamp: x, height, how far they burn already, strength. uRoofTint: light inside, how much of the sky it replaces.
uniform vec4 uRoof, uRoofLamp, uRoofTint;
// Set at the start of a shader with the place it draws, so that the sky knows whether it can be seen from there.
float roofed = 0.0;
float roofAt(vec3 at) {
  float z = -at.z;
  return smoothstep(uRoof.x - 1.0, uRoof.x + 8.0, z) * smoothstep(uRoof.y + 1.0, uRoof.y - 10.0, z) * step(abs(at.x), 7.6) * step(at.y, 9.0);
}
float hash21(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float noise2(vec2 p) {
  vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash21(i), hash21(i + vec2(1, 0)), f.x), mix(hash21(i + vec2(0, 1)), hash21(i + vec2(1, 1)), f.x), f.y);
}
// The sky without clouds, sun disc and stars
vec3 skyBase(vec3 d) {
  float h = max(d.y, 0.0);
  vec3 c = mix(uSkyLow, uSkyMid, smoothstep(0.0, 0.24, h));
  c = mix(c, uSkyTop, smoothstep(0.08, 0.72, h));
  float s = max(dot(d, uSunDir), 0.0);
  return c + uGlow * (pow(s, 5.0) * 0.34 + pow(s, 48.0) * 0.55);
}
// The cloud picture covers the view towards -z: x = azimuth from -80 to 80 degrees, y = elevation from 0 to 75 degrees
// with more detail near the horizon. Directions behind the camera are mirrored.
vec2 skyUv(vec3 d) {
  float az = atan(d.x, abs(d.z));
  float el = asin(clamp(d.y, 0.0, 1.0));
  return vec2(clamp(az / 2.7925 + 0.5, 0.002, 0.998), clamp(sqrt(el / 1.309), 0.004, 0.996));
}
vec3 skyFrom(vec2 uv) {
  float az = (uv.x - 0.5) * 2.7925;
  float el = uv.y * uv.y * 1.309;
  return vec3(sin(az) * cos(el), sin(el), -cos(az) * cos(el));
}
#ifdef RICH
uniform sampler2D uAround;
uniform vec3 uCool;
// Reads the sheet of run-mirror.js. t: direction as angles, part: place and size in pixels
vec2 aroundAt(vec3 d) { return vec2(atan(d.x + 1e-5, -d.z) * 0.1591549 + 0.5, asin(clamp(d.y, -0.9999, 0.9999)) * 0.3183099 + 0.5); }
vec3 aroundIn(vec2 t, vec4 part) { return textureLod(uAround, (part.xy + 0.5 + t * (part.zw - 1.0)) / 256.0, 0.0).rgb; }
#endif
// Below a roof the light comes in from the sides and is thrown up by the floor. The economical level has no shadows there.
vec3 underRoof(vec3 d) {
  #ifdef LEAN
    return uRoofTint.rgb;
  #else
    return uRoofTint.rgb * (1.6 - 0.8 * d.y);
  #endif
}
// What a surface sees of the sky. Rough surfaces get a blurred picture.
vec3 skyLight(vec3 d, float rough) {
  #ifdef RICH
    // uCool: what is left of the light after many bounces, colder than the sun
    if (rough > 0.95) return mix(aroundIn(aroundAt(d), vec4(128.0, 192.0, 128.0, 64.0)) + uCool * (0.7 + 0.3 * d.y), underRoof(d), roofed * uRoofTint.a);
  #endif
  vec3 up = normalize(vec3(d.x, max(d.y, 0.02), d.z));
  #ifdef LEAN
    // Clouds as an even veil
    float high = up.y;
    vec3 c = mix(mix(uSkyLow, uSkyMid, smoothstep(0.0, 0.24, high)), uSkyTop, smoothstep(0.08, 0.72, high) * (1.0 - 0.5 * uSky.x));
  #else
    vec3 c = skyBase(up);
    vec4 clouds = textureLod(uClouds, skyUv(up), rough * 7.0);
    c = mix(c, clouds.rgb / max(clouds.a, 0.001), clouds.a * 0.85);
  #endif
  // Below the horizon there is only light bounced back from the street.
  c = mix(c, mix(uSkyLow, uSunColor * 0.16, 0.5) * 0.34, smoothstep(0.12, -0.35 - rough * 0.3, d.y));
  return mix(c, underRoof(d), roofed * uRoofTint.a);
}
// Mirror image for a surface: the whole street, not only the sky
vec3 gleam(vec3 d, float rough) {
  #ifdef RICH
    vec2 t = aroundAt(d);
    float k = rough < 0.3 ? max(rough - 0.05, 0.0) * 4.0 : rough < 0.55 ? 1.0 + (rough - 0.3) * 4.0 : 2.0 + min((rough - 0.55) * 3.333, 1.0);
    vec4 one = k < 1.0 ? vec4(0.0, 0.0, 256.0, 128.0) : k < 2.0 ? vec4(0.0, 128.0, 128.0, 64.0) : vec4(128.0, 128.0, 128.0, 64.0);
    vec4 two = k < 1.0 ? vec4(0.0, 128.0, 128.0, 64.0) : k < 2.0 ? vec4(128.0, 128.0, 128.0, 64.0) : vec4(0.0, 192.0, 128.0, 64.0);
    vec3 c = mix(aroundIn(t, one), aroundIn(t, two), k < 3.0 ? fract(k) : 1.0);
    return mix(c, uRoofTint.rgb, roofed * uRoofTint.a);
  #else
    return skyLight(d, rough);
  #endif
}
// Shadows of the clouds: large soft spots that drift over street and houses. 1 is full sun.
float cloudShade(vec3 at) {
  vec2 p = at.xz - uSunDir.xz / max(uSunDir.y, 0.3) * at.y + vec2(uTime * 1.1, uTime * 0.7);
  float n = noise2(p * 0.026) * 0.68 + noise2(p * 0.083 + 5.0) * 0.32;
  return 1.0 - smoothstep(0.76 - uSky.x * 0.24, 0.94 - uSky.x * 0.24, n + 0.06) * (0.45 - 0.32 * uAir.z);
}
// Light and haze between the eye and a point: rgb is added, a is what is left of the colour behind it
vec4 airTo(vec3 at) {
  vec3 ray = at - uEye;
  float far = length(ray);
  vec3 d = ray / max(far, 0.001);
  float mist = uAir.y * 0.02 * exp(-max(at.y, 0.0) * 0.42);
  #ifndef LEAN
    mist *= 0.65 + 0.7 * noise2(at.xz * 0.045 + vec2(uTime * 0.12, uTime * 0.05));
  #endif
  float thick = 1.0 - exp(-max(far - 9.0, 0.0) * (uAir.x + mist));
  thick *= mix(uHazy, 1.0, smoothstep(45.0, 90.0, far));
  float under = roofAt(at) * uRoofTint.a;
  thick *= 1.0 - 0.7 * under;
  // Everything has vanished before new houses appear.
  thick = max(thick, smoothstep(118.0, 158.0, far));
  return vec4(mix(skyBase(normalize(vec3(d.x, max(d.y, 0.0), d.z))), uRoofTint.rgb * 1.6, under) * thick, 1.0 - thick);
}
vec3 inAir(vec3 color, vec3 at) {
  vec4 a = airTo(at);
  return color * a.a + a.rgb;
}
// The lamps of a tunnel or a covered bridge
vec3 roofLight(vec3 at, vec3 n) {
  float place = (-at.z - uRoof.x) / uRoof.z;
  vec3 sum = vec3(0.0);
  for (int i = 0; i < 2; i++) {
    float shift = float(i) * uRoof.w, near = (floor(place + 0.5 - shift) + shift) * uRoof.z;
    vec3 to = vec3((i == 0 ? -1.0 : 1.0) * uRoofLamp.x, uRoofLamp.y, -(near + uRoof.x)) - at;
    float l = dot(to, to);
    sum += (0.3 + 0.7 * max(dot(n, to) / sqrt(l), 0.0)) / (1.0 + l * 0.1) * smoothstep(0.52, 0.3, abs(to.z) / uRoof.z) * smoothstep(0.0, 2.5, uRoofLamp.z - near);
  }
  return sum * vec3(1.0, 0.58, 0.25) * uRoofLamp.w;
}
// Rows of lanterns on both sides of the street, without a real light source for each of them
vec3 lampLight(vec3 at, vec3 n) {
  vec3 inner = roofed > 0.01 ? roofLight(at, n) * roofed : vec3(0.0);
  if (uLamps.w < 0.01) return inner;
  float place = -at.z - uLamps.y;
  vec3 sum = vec3(0.0);
  for (int i = 0; i < 2; i++) {
    float side = i == 0 ? -1.0 : 1.0;
    float near = floor(place / uLamps.x + 0.5) * uLamps.x;
    vec3 to = vec3(side * (uLamps.z - 0.55) + (i == 0 ? 0.0 : smoothstep(0.5, 0.9, uAir.z) * 1.05), 3.5, -(near + uLamps.y)) - at;
    float l = dot(to, to);
    sum += (0.35 + 0.65 * max(dot(n, to) / sqrt(l), 0.0)) / (1.0 + l * 0.16) * smoothstep(9.5, 5.0, abs(to.z));
  }
  return sum * vec3(1.0, 0.62, 0.28) * 5.2 * uLamps.w * (1.0 - roofed) + inner;
}
`
const bend = /* glsl */ `
  float away = max(0.0, -mvPosition.z - 7.0);
  mvPosition.xy += uBend * away * away;
`
// The shadow picture covers only the street around Fino. Towards its edge all shadows fade, so that none of them appears
// at once when he runs on. c = place in the picture, 0 to 1. Its lower end lies far ahead and gets more room.
export const rim = /* glsl */ `
float rimOf(vec3 c) {
  #ifdef FINE
    // Here the lower half of the picture holds the whole street, see run-light-sun.js.
    c.y *= 2.0;
  #endif
  vec2 e = min(c.xy, 1.0 - c.xy) / vec2(0.06, c.y < 0.5 ? 0.17 : 0.06);
  return c.z < 1.0 ? smoothstep(0.0, 1.0, min(e.x, e.y)) : 0.0;
}
`
// Detailed and simple version of a thing take turns: over some metres both are drawn, each with the points that the other
// one leaves out. uSwap: distance from Fino where the detailed one has vanished, length of the change, his z.
// uWay: 1 detailed, -1 simple, 2 has no simple version and grows out of the ground, 0 always there
export const swapHead = 'uniform vec3 uSwap; uniform float uWay; varying float vSwap;\n'
export const swapAt = 'vSwap = clamp((-place[3].z - uSwap.z - uSwap.x) / uSwap.y + 1.0, 0.0, 1.0);\n'
export const swapCut = /* glsl */ `
  if (uWay != 0.0 && uWay < 1.5) {
    float grain0 = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715))));
    if (uWay > 0.0 ? grain0 < vSwap : grain0 >= vSwap) discard;
  }
`
export const swapGone = '(uWay > 0.0 ? vSwap >= 1.0 : uWay < 0.0 && vSwap <= 0.0)'
// The sun for all solid things: the soft shadows of the best level or those of three.js, both below drifting clouds
const sunny = /* glsl */ `
#if defined(USE_SHADOWMAP) && NUM_DIR_LIGHT_SHADOWS > 0
  ${rim}
  #ifdef FINE
    ${open}
  #elif !defined(LEAN)
    // Even soft edge from nine looks (after I. Castano). The random looks of three.js show as dots on phones.
    float evenly(highp sampler2DShadow map, vec3 c, vec2 size) {
      if (c.x < 0.0 || c.x > 1.0 || c.y < 0.0 || c.y > 1.0 || c.z > 1.0) return 1.0;
      vec2 p = c.xy * size + 0.5, base = floor(p), s = p - base;
      base -= 0.5;
      vec3 wx = vec3(4.0 - 3.0 * s.x, 7.0, 1.0 + 3.0 * s.x), wy = vec3(4.0 - 3.0 * s.y, 7.0, 1.0 + 3.0 * s.y);
      vec3 x = (vec3((3.0 - 2.0 * s.x) / wx.x - 2.0, (3.0 + s.x) / 7.0, s.x / wx.z + 2.0) + base.x) / size.x;
      vec3 y = (vec3((3.0 - 2.0 * s.y) / wy.x - 2.0, (3.0 + s.y) / 7.0, s.y / wy.z + 2.0) + base.y) / size.y;
      float sum = 0.0;
      for (int i = 0; i < 3; i++) sum += wy[i] * (wx.x * texture(map, vec3(x.x, y[i], c.z)) + wx.y * texture(map, vec3(x.y, y[i], c.z)) + wx.z * texture(map, vec3(x.z, y[i], c.z)));
      return sum / 144.0;
    }
  #endif
  float sunAt(highp sampler2DShadow map, vec2 size, float strong, float bias, float soft, vec4 c) {
    #ifdef FINE
      float s = sunOpen(map, c.xyz, bias);
    #elif !defined(LEAN)
      float s = evenly(map, c.xyz / c.w + vec3(0.0, 0.0, bias), size);
    #else
      float s = getShadow(map, size, strong, bias, soft, c);
    #endif
    s = mix(1.0, s, rimOf(c.xyz / c.w));
    #ifdef DRIFT
      if (s > 0.0) s *= cloudShade(vWorld);
    #endif
    return s;
  }
#endif
`
const put = (code, mark, text) => {
  if (!code.includes(mark)) throw new Error('Shader mark missing: ' + mark)
  return code.replace(mark, text)
}
// Light for the economical level: one tap for the shadow, one highlight, the sky without its clouds. Uses the same names
// as the big shader of three.js, so that all snippets work in both.
const lean = ({ mats, color, shade, relief, glow, finish }) => /* glsl */ `
#include <common>
#include <color_pars_fragment>
#include <map_pars_fragment>
#include <lights_pars_begin>
#include <shadowmap_pars_fragment>
${rim}
uniform vec3 diffuse, emissive;
uniform float roughness, metalness, opacity;
varying vec3 vViewPosition, vNormal;
void main() {
  vec4 diffuseColor = vec4(diffuse, opacity);
  vec3 totalEmissiveRadiance = emissive;
  #include <map_fragment>
  #include <color_fragment>
  roofed = roofAt(vWorld);
  ${color}
  float roughnessFactor = roughness, metalnessFactor = metalness;
  ${mats ? 'roughnessFactor *= vMat.x; metalnessFactor = max(metalnessFactor, vMat.y);' : ''}
  ${shade}
  vec3 normal = normalize(vNormal);
  #ifdef DOUBLE_SIDED
    normal *= gl_FrontFacing ? 1.0 : -1.0;
  #endif
  vec3 worldNormal = transformDirectionByInverseViewMatrix(normal, viewMatrix);
  ${relief}
  worldNormal = transformDirectionByInverseViewMatrix(normal, viewMatrix);
  ${mats ? 'totalEmissiveRadiance += diffuseColor.rgb * vMat.z * 4.0;' : ''}
  ${glow}
  vec3 body0 = diffuseColor.rgb * (1.0 - metalnessFactor), mirror0 = mix(vec3(0.04), diffuseColor.rgb, metalnessFactor);
  float rough0 = clamp(roughnessFactor, 0.06, 1.0);
  vec3 eyeWay0 = normalize(vViewPosition), sunWay0 = directionalLights[0].direction;
  float open0 = 1.0;
  #if defined(USE_SHADOWMAP) && NUM_DIR_LIGHT_SHADOWS > 0
    vec3 at0 = vDirectionalShadowCoord[0].xyz;
    if (receiveShadow && at0.x > 0.0 && at0.x < 1.0 && at0.y > 0.0 && at0.y < 1.0 && at0.z < 1.0) open0 = mix(1.0, texture(directionalShadowMap[0], at0 + vec3(0.0, 0.0, directionalLightShadows[0].shadowBias)), rimOf(at0));
  #endif
  float roof0 = 1.0 - 0.93 * roofed * uRoofTint.a;
  vec3 sun0 = directionalLights[0].color * max(dot(normal, sunWay0), 0.0) * open0 * roof0 * RECIPROCAL_PI;
  vec3 around = skyLight(worldNormal, 1.0);
  ReflectedLight reflectedLight = ReflectedLight(vec3(0.0), vec3(0.0), vec3(0.0), vec3(0.0));
  reflectedLight.directDiffuse = body0 * (sun0 + directionalLights[1].color * max(dot(normal, directionalLights[1].direction), 0.0) * roof0 * RECIPROCAL_PI);
  reflectedLight.indirectDiffuse = body0 * (mix(vec3(dot(around, vec3(0.3, 0.5, 0.2))), around, 0.5) * uSky.w * 0.78 + lampLight(vWorld, worldNormal) * RECIPROCAL_PI);
  vec3 half0 = normalize(sunWay0 + eyeWay0);
  float a2 = rough0 * rough0 * rough0 * rough0, nh = max(dot(normal, half0), 0.0), lh = max(dot(sunWay0, half0), 0.0);
  float peak = nh * nh * (a2 - 1.0) + 1.00001;
  reflectedLight.directSpecular = mirror0 * sun0 * min(a2 / (peak * peak * max(0.1, lh * lh) * (rough0 * 4.0 + 2.0)), 60.0);
  float nv = max(dot(normal, eyeWay0), 0.0);
  vec3 gleam = mirror0 * (1.0 - rough0 * 0.45) + (1.0 - rough0) * exp2(-9.28 * nv) * 0.6;
  reflectedLight.indirectSpecular = gleam * skyLight(transformDirectionByInverseViewMatrix(reflect(-eyeWay0, normal), viewMatrix), rough0) * uSky.w;
  vec3 outgoingLight = reflectedLight.directDiffuse + reflectedLight.indirectDiffuse + reflectedLight.directSpecular + reflectedLight.indirectSpecular + totalEmissiveRadiance;
  ${finish}
  outgoingLight = inAir(outgoingLight, vWorld);
  #include <opaque_fragment>
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`
const sunLoop = put(ShaderChunk.lights_fragment_begin, 'getShadow( directionalShadowMap[ i ]', 'sunAt( directionalShadowMap[ i ]')
let count = 0

// Turns a standard material into one that follows the curved world, the sky and the time of day.
// Options (all GLSL snippets are optional):
//   head     declarations for the vertex shader           headFragment  declarations for the fragment shader
//   move     changes "transformed" (object space) and may use "place" (world matrix) and vMat
//   color    changes "diffuseColor", runs before the light; may use vWorld, vMat, vUv2
//   shade    changes "roughnessFactor" and "metalnessFactor"
//   relief   changes "normal" (view space)
//   glow     adds to "totalEmissiveRadiance"
//   finish   changes "outgoingLight" before the haze
//   uniforms further uniforms
//   mats     the geometry has the attribute _mat: roughness, metal, glow, kind (0 plain, 0.25 leaf, 0.5 window, 0.75 cloth, 1 lamp)
export function surface(look, material, options = {}) {
  const { head = '', headFragment = '', move = '', color = '', shade = '', relief = '', glow = '', finish = '', uniforms = {}, mats = false } = options
  const id = ++count
  const lit = material instanceof MeshStandardMaterial
  material.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, look.u, uniforms)
    s.vertexShader =
      centred('out') +
      `uniform vec2 uBend; uniform float uTime; uniform vec4 uAir;\nvarying vec3 vWorld; varying vec4 vMat;\n${mats ? 'attribute vec4 _mat;' : ''}\n${head}\n` +
      put(
        put(s.vertexShader, '#include <begin_vertex>', `#include <begin_vertex>
        #ifdef USE_INSTANCING
          mat4 place = modelMatrix * instanceMatrix;
        #else
          mat4 place = modelMatrix;
        #endif
        vMat = ${mats ? '_mat' : 'vec4(1.0, 0.0, 0.0, 0.0)'};
        ${move}
        vWorld = (place * vec4(transformed, 1.0)).xyz;`),
        '#include <project_vertex>',
        `#include <project_vertex>
        ${bend}
        gl_Position = projectionMatrix * mvPosition;`,
      )
    if (lit && material.defines.LEAN) {
      s.fragmentShader = centred('in') + air + 'varying vec3 vWorld; varying vec4 vMat;\n' + headFragment + '\n' + lean({ mats, color, shade, relief, glow, finish })
      return
    }
    let f = s.fragmentShader
    f = put(f, '#include <color_fragment>', '#include <color_fragment>\nroofed = roofAt(vWorld);\n' + color)
    if (lit) {
      f = put(f, '#include <metalnessmap_fragment>', `#include <metalnessmap_fragment>
        ${mats ? 'roughnessFactor *= vMat.x; metalnessFactor = max(metalnessFactor, vMat.y);' : ''}
        ${shade}`)
      f = put(f, '#include <normal_fragment_maps>', '#include <normal_fragment_maps>\nvec3 worldNormal = transformDirectionByInverseViewMatrix(normal, viewMatrix);\n' + relief + '\nworldNormal = transformDirectionByInverseViewMatrix(normal, viewMatrix);')
      f = put(f, '#include <emissivemap_fragment>', `#include <emissivemap_fragment>
        ${mats ? 'totalEmissiveRadiance += diffuseColor.rgb * vMat.z * 4.0;' : ''}
        ${glow}`)
      f = put(f, '#include <shadowmap_pars_fragment>', '#include <shadowmap_pars_fragment>\n' + sunny)
      f = put(f, '#include <lights_fragment_begin>', sunLoop)
      f = put(f, '#include <lights_fragment_maps>', `#include <lights_fragment_maps>
        reflectedLight.directDiffuse *= 1.0 - 0.93 * roofed * uRoofTint.a;
        reflectedLight.directSpecular *= 1.0 - 0.95 * roofed * uRoofTint.a;
        // Light from the whole sky is paler than the sky itself.
        vec3 around = skyLight(worldNormal, 1.0);
        vec3 glide = transformDirectionByInverseViewMatrix(reflect(-geometryViewDir, geometryNormal), viewMatrix);
        #ifdef RICH
          // Close to the ground a thing sees mostly its own shadow, below it nothing at all.
          float foot = smoothstep(-0.15, 1.1, vWorld.y + worldNormal.y * 0.35);
          irradiance += PI * mix(vec3(dot(around, vec3(0.3, 0.5, 0.2))), around, 0.85) * uSky.w * mix(1.0, 0.3 + 0.7 * foot, 0.5 - 0.5 * worldNormal.y);
          irradiance += lampLight(vWorld, worldNormal);
          radiance += gleam(glide, material.roughness) * uSky.w * mix(1.0, 0.25 + 0.75 * smoothstep(0.0, 0.9, vWorld.y), smoothstep(0.1, -0.4, glide.y));
        #else
          irradiance += PI * mix(vec3(dot(around, vec3(0.3, 0.5, 0.2))), around, 0.5) * uSky.w * 0.78;
          irradiance += lampLight(vWorld, worldNormal);
          radiance += skyLight(glide, material.roughness) * uSky.w;
        #endif
      `)
    }
    // White is white from 16 on. Brighter sparks would eat up a whole pixel even where they cover only its edge.
    f = put(f, '#include <opaque_fragment>', `${finish}
      outgoingLight = clamp(inAir(outgoingLight, vWorld), 0.0, 16.0);
      #include <opaque_fragment>`)
    s.fragmentShader = centred('in') + air + 'varying vec3 vWorld; varying vec4 vMat;\n' + headFragment + '\n' + f
  }
  // Each call gets its own program unless the caller gives a name for shared use.
  const key = options.name || 'surface' + id
  material.customProgramCacheKey = () => key + (mats ? 'm' : '')
  material.fog = false
  return look.know(material)
}
export const solid = (look, values = {}, options) => surface(look, new MeshStandardMaterial({ roughness: 1, metalness: 0, ...values }), options)
export const flat = (look, values = {}, options) => surface(look, new MeshBasicMaterial(values), options)
// Coins, bonus items, gates and steel share one program. glint: steady glow, glow by night, strength and width of a bright
// band that runs over them. way: direction of the band and its speed. Every pool needs colours per copy, see plainly().
export const shiny = (look, values, [glow = 0, night = 0, band = 0, wide = 0.1] = [], way = [0, 0, 0, 0], clear = 1) =>
  solid(look, { vertexColors: true, ...values }, {
    name: 'glanz',
    headFragment: 'uniform vec4 uGlint, uWay;',
    glow: 'totalEmissiveRadiance += diffuseColor.rgb * (uGlint.x + uAir.z * uGlint.y + uGlint.z * smoothstep(uGlint.w, 0.0, abs(fract(dot(vWorld, uWay.xyz) - uTime * uWay.w) - 0.5)));',
    uniforms: { uGlint: { value: new Vector4(glow, night, band, wide) }, uWay: { value: new Vector4(...way) }, uHazy: { value: clear } },
  })
export const plainly = (mesh) => {
  mesh.instanceColor = new InstancedBufferAttribute(new Float32Array(mesh.instanceMatrix.count * 3).fill(1), 3)
  return mesh
}
// A free shader that knows the sky. Call inAir() yourself if haze is wanted.
export const free = (look, { uniforms = {}, vertexShader, fragmentShader, ...rest }) =>
  look.know(
    new ShaderMaterial({
      ...rest,
      uniforms: { ...look.u, ...uniforms },
      vertexShader: centred('out') + 'uniform vec2 uBend;\n' + vertexShader.replace('#include <bend>', bend),
      fragmentShader: centred('in') + air + fragmentShader,
    }),
  )
