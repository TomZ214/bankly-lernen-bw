import { BufferGeometry, Color, Float32BufferAttribute, Vector4 } from 'three'
import { solid } from './run-surface'

// Past 32 metres the three nested cylinders of the mint are smaller than a pixel apart.
// Retain the silhouette, euro on both faces and the same travelling glint.
export function distantCoin() {
  const positions = [], colors = [], indices = []
  const gold = new Color('#ffbe2e'), field = new Color('#ffe08a'), mark = new Color('#fff6d2')
  const vertex = (x, y, z, color) => {
    colors.push(color.r, color.g, color.b)
    return positions.push(x, y, z) / 3 - 1
  }
  const quad = (a, b, c, d) => indices.push(a, b, c, a, c, d)
  const sides = 16
  for (let i = 0; i < sides; i++) {
    const a = i * 2 * Math.PI / sides
    const x = 0.36 * Math.cos(a), y = 0.36 * Math.sin(a)
    const j = vertex(x, y, -0.055, gold)
    vertex(x, y, 0.055, gold)
    const k = (j + 2) % (sides * 2)
    quad(j, k, k + 1, j + 1)
  }
  for (const sign of [-1, 1]) {
    const center = vertex(0, 0, sign * 0.055, field)
    for (let i = 0; i < sides; i++) {
      const a = i * 2 * Math.PI / sides
      const j = vertex(sign * 0.36 * Math.cos(a), 0.36 * Math.sin(a), sign * 0.055, gold)
      indices.push(center, j, center + 1 + (i + 1) % sides)
    }
    const point = (x, y) => vertex(sign * x, y, sign * 0.095, mark)
    for (let i = 0; i <= 8; i++) {
      const a = Math.PI * (0.25 + 1.5 * i / 8)
      const j = point(0.02 + 0.105 * Math.cos(a), 0.105 * Math.sin(a))
      point(0.02 + 0.155 * Math.cos(a), 0.155 * Math.sin(a))
      if (i) quad(j - 2, j - 1, j + 1, j)
    }
    for (const y of [-0.032, 0.032])
      quad(point(-0.14, y - 0.016), point(0.05, y - 0.016), point(0.05, y + 0.016), point(-0.14, y + 0.016))
  }
  const g = new BufferGeometry()
  g.setAttribute('position', new Float32BufferAttribute(positions, 3))
  g.setAttribute('color', new Float32BufferAttribute(colors, 3))
  g.setIndex(indices)
  g.computeVertexNormals()
  return g
}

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
