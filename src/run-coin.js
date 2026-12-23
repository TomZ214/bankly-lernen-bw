import { Vector4 } from 'three'
import { solid } from './run-surface'

// Gold of the coins: pearls along the rim, fine rays in the field and a milled edge, all engraved by the shader, and a
// bright band that runs over them. "rich" (0 to 1) lets them glow while every coin counts twice.
export const minted = (look, rich) =>
  solid(look, { vertexColors: true, roughness: 0.27, metalness: 0.78 }, {
    name: 'muenze',
    head: 'varying vec4 vCoin; varying vec3 vCoinX, vCoinY;',
    move: `vCoin = vec4(position, normal.z);
      vCoinX = normalize((viewMatrix * place * vec4(1.0, 0.0, 0.0, 0.0)).xyz); vCoinY = normalize((viewMatrix * place * vec4(0.0, 1.0, 0.0, 0.0)).xyz);`,
    headFragment: `varying vec4 vCoin; varying vec3 vCoinX, vCoinY; uniform vec4 uGlint, uWay; uniform float uRich0;
      // Height of the engraving on the face
      float minted(vec2 p) {
        float r = length(p), a = atan(p.y, p.x);
        float bead = fract(a * 32.0 / 6.28318) - 0.5;
        float pearls = sqrt(max(1.0 - (bead * bead * 5.0 + pow(abs(r - 0.268) / 0.0185, 2.0)), 0.0));
        float rays = (0.5 + 0.5 * cos(a * 48.0)) * smoothstep(0.245, 0.23, r) * smoothstep(0.03, 0.1, r) * 0.38;
        float line0 = smoothstep(0.006, 0.0, abs(r - 0.243)) * 0.7;
        return max(max(pearls, rays), line0);
      }`,
    color: `
      float sharp0 = 0.0, cut0 = 0.0;
      #ifndef LEAN
        float r0 = length(vCoin.xy), foot0 = fwidth(r0) + 0.0001;
        sharp0 = smoothstep(0.024, 0.006, foot0);
        cut0 = sharp0 * step(0.75, abs(vCoin.w)) * smoothstep(0.094, 0.088, abs(vCoin.z));
        if (cut0 > 0.0) diffuseColor.rgb *= mix(1.0, 0.82 + 0.36 * minted(vCoin.xy), cut0);
      #endif`,
    relief: `
      #ifndef LEAN
        if (cut0 > 0.0) {
          vec2 e0 = vec2(max(0.003, foot0 * 0.7), 0.0);
          float h0 = minted(vCoin.xy);
          vec2 slope0 = (vec2(minted(vCoin.xy + e0.xy), minted(vCoin.xy + e0.yx)) - h0) / e0.x * 0.0075 * cut0;
          normal = normalize(normal - vCoinX * slope0.x - vCoinY * slope0.y);
        }
        float milled = (1.0 - smoothstep(0.3, 0.6, abs(vCoin.w))) * step(0.33, r0) * sharp0;
        if (milled > 0.0) {
          float a0 = atan(vCoin.y, vCoin.x);
          normal = normalize(normal + (vCoinY * vCoin.x - vCoinX * vCoin.y) / r0 * sin(a0 * 72.0) * 0.55 * milled);
        }
      #endif`,
    glow: `totalEmissiveRadiance += diffuseColor.rgb * (uGlint.x + uAir.z * uGlint.y + uGlint.z * smoothstep(uGlint.w, 0.0, abs(fract(dot(vWorld, uWay.xyz) - uTime * uWay.w) - 0.5)) + uRich0 * (0.35 + 0.25 * sin(uTime * 5.0 + vWorld.z)));`,
    // Bright yellow outline, so that they stand out from every street
    finish: `float turn0 = 1.0 - clamp(dot(normalize(vViewPosition), normal), 0.0, 1.0);
      outgoingLight += vec3(1.0, 0.62, 0.16) * turn0 * turn0 * turn0 * (0.7 - 0.35 * uAir.z);`,
    uniforms: { uGlint: { value: new Vector4(0.26, 0.3, 1.6, 0.12) }, uWay: { value: new Vector4(0.064, 0.16, -0.08, 0.7) }, uHazy: { value: 0.45 }, uRich0: rich },
  })
