import { BackSide, BoxGeometry, BufferAttribute, BufferGeometry, CylinderGeometry, DoubleSide, InstancedBufferAttribute, InstancedBufferGeometry, LatheGeometry, LinearFilter, LinearMipmapLinearFilter, Mesh, PlaneGeometry, RepeatWrapping, Vector2, Vector4, WebGLRenderTarget } from 'three'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import { free } from './run-surface'

// Mountains, one line per stage: size of the Alps, far ridge, middle ridge and firs in front.
// "side" shifts the Alps to one side (1 = only right), "sea" is how high the mist stands between the ridges.
export const land = [
  { rise: [0.7, 0.85, 0.7, 0.72], side: 0, sea: 1 },
  { rise: [0.0, 0.85, 0.7, 0.66], side: 0, sea: 0.45 },
  { rise: [0.85, 0.75, 0.6, 0.66], side: 0, sea: 0.8 },
  { rise: [1.2, 0.7, 0.55, 0.66], side: 1, sea: 0.7 },
]

// himmel-berge.webp holds three strips (Alps, ridge, firs), each as four grey pictures: slope sideways, slope upwards,
// material, outline. They are packed into the four channels of one picture at the start.
const packShader = /* glsl */ `
uniform sampler2D uSheet;
void main() {
  vec2 uv = gl_FragCoord.xy / uSize;
  float strip = floor(uv.y * 3.0), v = clamp(fract(uv.y * 3.0), 0.003, 0.997);
  vec4 c;
  for (int i = 0; i < 4; i++) {
    float row = strip * 4.0 + float(i);
    c[i] = textureLod(uSheet, vec2(uv.x, 1.0 - (row + 1.0 - v) / 12.0), 0.0).r;
  }
  c.a = smoothstep(0.12, 0.88, c.a);
  gl_FragColor = c;
}`

// Everything on the horizon in direction d, premultiplied. Goes from front to back and stops when nothing shines through.
export const ranges = /* glsl */ `
uniform sampler2D uLand;
uniform vec4 uRise, uMove, uSea;
uniform vec3 uHill;
uniform float uLod;
#ifdef NOISE
  uniform sampler3D uNoise;
#endif
vec4 landscape(vec3 d) {
  float flat_ = length(d.xz);
  float e = d.y / flat_, az = atan(d.x, -d.z) + uSea.w;
  if (e > 0.32) return vec4(0.0);
  vec3 low = skyBase(normalize(vec3(d.x, 0.0, d.z)));
  float toSun = max(dot(vec2(d.x, d.z) / flat_, normalize(uSunDir.xz)), 0.0);
  // The sun stands behind the mountains. Light from the side shows their shape better.
  vec3 l = normalize(vec3((uSunDir.x * -d.z + uSunDir.z * d.x) / flat_ * 2.2, uSunDir.y + 0.22, 0.3));
  vec3 mistTop = low * 1.06 + uSunColor * (0.018 + 0.05 * toSun * toSun * toSun);
  vec3 cool = mix(uSkyTop, uSkyMid, 0.6);
  vec4 sum = vec4(0.0);
  for (int i = 0; i < 4; i++) {
    float k = float(i);
    int pick = 3 - i;
    float size = uRise[pick];
    if (size < 0.05) continue;
    if (i == 3) size *= mix(1.0, smoothstep(-0.12, 0.3, az), uSea.y);
    // Every ridge further back begins a little higher.
    float base = i == 0 ? -0.075 : -0.045 + k * 0.012;
    float v = (e - base) / (0.262 * size + 0.0001);
    vec4 m = vec4(0.5, 0.5, 0.5, 0.0);
    float u = az / (2.0944 * uRise[pick]) + uMove[pick] + k * 0.37;
    if (v < 1.0) m = textureLod(uLand, vec2(u, (clamp(v, 0.012, 0.985) + (i == 0 ? 2.0 : i == 3 ? 0.0 : 1.0)) / 3.0), uLod);
    // Mist that lies in the valley in front of this ridge
    float puff = 0.5;
    #ifdef NOISE
      vec4 n = textureLod(uNoise, vec3((az + uMove[pick] * 1.6) * (0.62 + k * 0.2) + uTime * 0.003, e * 1.3 + k * 0.3, uTime * 0.006 + k * 0.23), 0.0);
      puff = n.r * 0.65 + n.b * 0.35;
    #endif
    float edge = -0.03 + k * 0.014 + uSea.x * (0.095 * smoothstep(0.35, 0.9, puff) - 0.004);
    // The pictures end at the bottom, so the mist hides them there.
    edge = max(edge, base + 0.086 * size + 0.002 + 0.03 * puff);
    float mist = smoothstep(edge, edge - 0.035 - 0.02 * uSea.x, e);
    vec3 fog = mix(mistTop, low, smoothstep(0.0, -0.04, e - edge));
    vec3 c = vec3(0.0);
    if (m.a > 0.004) {
      vec3 nn = vec3(m.r * 2.0 - 1.0, m.g, 0.0);
      nn.z = sqrt(max(1.0 - dot(nn, nn), 0.0));
      float lit = max(dot(nn, l), 0.0);
      float snow = i == 3 ? smoothstep(0.47, 0.62, m.b) : 0.0;
      float deep = i == 3 ? mix(min(m.b * 2.0, 1.0), m.b * 2.0 - 1.0, snow) : m.b;
      vec3 stuff = i == 3 ? mix(vec3(0.17, 0.17, 0.2), vec3(0.92, 0.95, 1.0), snow) : uHill * (0.42 + 0.14 * k);
      c = stuff * (cool * (0.35 + 0.75 * deep) * 0.9 + uSunColor * lit * lit * (0.3 + 0.7 * deep) * 0.26);
      // Blue distance, warm near the sun
      c = mix(c, mix(low, cool, 0.7 - 0.45 * toSun), 0.05 + k * 0.13 + 0.12 * toSun);
    }
    float a = max(m.a, mist);
    c = mix(c, fog, mist / max(a, 0.001));
    if (m.a < a) c = mix(fog, c, m.a / a);
    sum += vec4(c, 1.0) * a * (1.0 - sum.a);
    if (sum.a > 0.995) break;
  }
  return sum;
}
`

export class Far {
  constructor({ scene, look, texture, camera, renderer }, clouds) {
    Object.assign(this, { look, camera, renderer, clouds })
    this.sheet = texture('himmel-berge.webp', { repeat: false })
    this.sheet.minFilter = LinearFilter
    this.sheet.generateMipmaps = false
    this.wide = 2048
    this.size = new Vector2()
    this.u = {
      uLand: { value: look.clear },
      uRise: { value: new Vector4(...land[0].rise) },
      uMove: { value: new Vector4() },
      // height of the mist, Alps only on one side, free, turn of the street
      uSea: { value: new Vector4(1, 0, 0, 0) },
      uHill: { value: look.now.hill },
      uLod: { value: 0 },
      uNoise: clouds.u.uNoise,
    }
    this.mesh = new Mesh(
      new CylinderGeometry(240, 240, 150, 48, 1, true).translate(0, 10, 0),
      free(look, {
        side: BackSide,
        transparent: true,
        uniforms: this.u,
        defines: {},
        vertexShader: 'varying vec3 p; void main() { p = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
        fragmentShader: ranges + `varying vec3 p;
          void main() {
            vec4 c = landscape(normalize(p));
            if (c.a < 0.01) discard;
            gl_FragColor = vec4(c.rgb / c.a, c.a);
            #include <tonemapping_fragment>
            #include <colorspace_fragment>
          }`,
      }),
    )
    this.mesh.renderOrder = -9
    this.mesh.frustumCulled = false
    this.mesh.visible = false
    scene.add(this.mesh)
  }
  quality(level) {
    const { material } = this.mesh
    if (!!material.defines.NOISE === !!level) return
    material.defines = level ? { NOISE: 1 } : {}
    material.needsUpdate = true
  }
  pack() {
    const { clouds, wide } = this
    this.target = new WebGLRenderTarget(wide, (wide * 3) / 8, { depthBuffer: false, generateMipmaps: true, minFilter: LinearMipmapLinearFilter, magFilter: LinearFilter, wrapS: RepeatWrapping })
    const m = clouds.pass('uniform vec2 uSize;' + packShader, { uSheet: { value: this.sheet }, uSize: { value: new Vector2(wide, (wide * 3) / 8) } })
    clouds.draw(m, this.target)
    m.dispose()
    // The large sheet is not needed any more.
    this.sheet.dispose()
    this.sheet.image.close?.()
    this.u.uLand.value = this.target.texture
    this.packed = this.mesh.visible = true
  }
  frame(dt, travel, snap) {
    const { u, look, camera } = this
    if (!this.packed && this.sheet.image?.complete !== false && this.sheet.image?.width) this.pack()
    const goal = land[look.stage]
    const k = snap ? 1 : 1 - Math.exp(-0.5 * dt)
    for (let i = 0; i < 4; i++) u.uRise.value.setComponent(i, u.uRise.value.getComponent(i) + (goal.rise[i] - u.uRise.value.getComponent(i)) * k)
    const sea = u.uSea.value
    sea.x += (goal.sea - sea.x) * k
    sea.y += (goal.side - sea.y) * k
    // The street turns a little, and the ridges move against each other: the nearer, the faster.
    sea.w = look.u.uBend.value.x * 260
    const x = camera.position.x
    u.uMove.value.set(x * 0.0006 + travel * 0.00003, x * 0.0016 + travel * 0.0001, x * 0.0032 + travel * 0.00024, x * 0.0065 + travel * 0.0006)
    this.renderer.getDrawingBufferSize(this.size)
    u.uLod.value = Math.max(0, Math.log2((((this.wide / 2.0944) * 2) / this.size.y) * Math.tan((camera.fov * Math.PI) / 360) * 1.3) - 0.35)
    this.mesh.position.copy(camera.position)
  }
  dispose() {
    this.target?.dispose()
    this.mesh.geometry.dispose()
    this.mesh.material.dispose()
  }
}

// How many balloons and birds there are and how thick the mist beside the street is, one line per stage
const life = [
  { balloons: 1, birds: 1, wisps: 1 },
  { balloons: 0, birds: 1, wisps: 0 },
  { balloons: 1, birds: 1, wisps: 0.3 },
  { balloons: 0, birds: 0, wisps: 0.65 },
]
const instanced = (geometry, count, attributes) => {
  const g = new InstancedBufferGeometry()
  g.index = geometry.index
  for (const [k, v] of Object.entries(geometry.attributes)) g.setAttribute(k, v)
  for (const [k, v] of Object.entries(attributes)) g.setAttribute(k, new InstancedBufferAttribute(new Float32Array(v.flat()), v[0].length))
  g.instanceCount = count
  return g
}
export const lights = /* glsl */ `
  vec3 lightOn(vec3 n, vec3 colour) {
    vec3 around = mix(mix(uSkyLow, uSkyMid, 0.4), mix(uSkyMid, uSkyTop, 0.4), n.y * 0.5 + 0.5);
    float wrap = max(dot(n, uSunDir) * 0.6 + 0.4, 0.0);
    return colour * (around * 1.15 + uSunColor * wrap * wrap * 0.3);
  }`

// Hot-air balloons, birds and wisps of mist. They keep their distance to the camera, so they belong to the sky.
export class Flyers {
  constructor({ scene, look, calm, passage }, clouds) {
    Object.assign(this, { scene, look, calm, passage })
    this.amount = { ...life[0] }
    this.balloons = this.makeBalloons()
    this.birds = this.makeBirds()
    this.wisps = this.makeWisps(clouds)
    this.all = [this.balloons, this.birds, this.wisps]
    for (const m of this.all) {
      m.frustumCulled = false
      scene.add(m)
    }
  }
  makeBalloons() {
    // From the opening at the bottom to the top. "part": 0 = cloth, 1 = basket, 2 = ropes, 3 = flame
    const outline = [[0.16, -1.28], [0.3, -1.1], [0.52, -0.8], [0.78, -0.4], [0.95, 0], [1, 0.3], [0.94, 0.58], [0.78, 0.82], [0.52, 1], [0.24, 1.09], [0, 1.11]]
    const mark = (g, part) => {
      const out = g.index ? g.toNonIndexed() : g
      out.setAttribute('part', new BufferAttribute(new Float32Array(out.attributes.position.count).fill(part), 1))
      return out
    }
    const pieces = [
      mark(new LatheGeometry(outline.map(([x, y]) => new Vector2(x, y)), 24), 0),
      mark(new BoxGeometry(0.26, 0.2, 0.26).translate(0, -1.74, 0), 1),
      mark(new CylinderGeometry(0.02, 0.055, 0.16, 6).translate(0, -1.42, 0), 3),
    ]
    for (const [x, z] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) pieces.push(mark(new BoxGeometry(0.012, 0.42, 0.012).translate(x * 0.12, -1.45, z * 0.12), 2))
    const shape = mergeGeometries(pieces)
    // place: x, y, distance, size    pattern: hue of three colours by number, kind of pattern
    const place = [[-17, 31, 128, 6.4], [30, 47, 176, 6.6], [7, 38, 235, 6.4], [-52, 58, 205, 7], [64, 34, 150, 6]]
    const first = [[0.92, 0.1, 0.09], [0.05, 0.36, 0.78], [0.98, 0.62, 0.05], [0.12, 0.6, 0.42], [0.6, 0.14, 0.62]]
    const second = [[1, 0.86, 0.6], [1, 0.93, 0.86], [0.9, 0.12, 0.2], [1, 0.8, 0.16], [1, 0.72, 0.3]]
    const more = [[0, 0.1], [1, 2.2], [2, 4.1], [0, 5.2], [1, 3.4]]
    const mesh = new Mesh(
      instanced(shape, 5, { place, first, second, more }),
      free(this.look, {
        uniforms: { uSize: { value: 1 }, uFlip: { value: 1 } },
        vertexShader: `attribute float part; attribute vec4 place; attribute vec3 first, second; attribute vec2 more;
          varying vec3 at, n, one, two, own; varying float kind, look2;
          uniform float uTime, uSize, uFlip;
          void main() {
            kind = part; one = first; two = second; own = position; look2 = more.x;
            float t = uTime * SLOW + more.y * 3.0;
            float a = t * 0.06, s = sin(a), c = cos(a);
            float sway = sin(t * 0.4) * 0.05;
            vec3 q = vec3(position.x * c + position.z * s, position.y, position.z * c - position.x * s);
            n = vec3(normal.x * c + normal.z * s, normal.y, normal.z * c - normal.x * s);
            q.xy = mat2(cos(sway), sin(sway), -sin(sway), cos(sway)) * q.xy;
            // They come down from above and leave upwards.
            q = q * place.w + vec3(place.x * uFlip + sin(t * 0.07) * 5.0, place.y + sin(t * 0.23) * 1.8 + (1.0 - uSize) * place.z * 0.6, -place.z);
            at = q;
            gl_Position = projectionMatrix * viewMatrix * (vec4(q, 1.0) + vec4(modelMatrix[3].xyz, 0.0));
          }`,
        fragmentShader: lights + `varying vec3 at, n, one, two, own; varying float kind, look2;
          void main() {
            vec3 d = normalize(at), nn = normalize(n);
            float turn = atan(own.z, own.x) / 6.28318 * 12.0;
            float gore = abs(fract(turn) - 0.5) * 2.0;
            float flame = 0.55 + 0.45 * step(0.55, fract(uTime * 0.13 + one.g * 7.0));
            vec3 c;
            if (kind < 0.5) {
              float px = fwidth(own.y) * 1.2, stripe = clamp(0.5 + (0.5 - abs(mod(turn, 2.0) - 1.0)) / max(fwidth(gore) * 0.7, 0.001), 0.0, 1.0);
              float band = look2 < 0.5 ? stripe : look2 < 1.5 ? smoothstep(0.28 - px, 0.28 + px, abs(own.y - 0.12) + 0.16 * (1.0 - gore)) * 0.9 : smoothstep(-px, px, (abs(fract(own.y * 1.5 + gore * 0.32) - 0.5) - 0.25) / 1.5);
              if (own.y < -0.82 || own.y > 0.97) band = 1.0;
              c = mix(two, one, band);
              // Swollen panels between the seams
              nn = normalize(nn + (fract(turn) - 0.5) * 0.7 * vec3(-nn.z, 0.0, nn.x));
              vec3 lit = lightOn(nn, c) * (0.8 + 0.2 * smoothstep(0.0, 0.25, 1.0 - gore));
              // The low sun and the flame shine through the cloth.
              lit += c * uSunColor * 0.1 * pow(max(dot(d, uSunDir), 0.0), 6.0);
              lit += c * vec3(1.0, 0.5, 0.18) * (0.12 + uAir.z * 1.6) * flame * smoothstep(0.5, -1.3, own.y);
              c = lit;
            } else if (kind < 1.5) c = lightOn(nn, vec3(0.32, 0.16, 0.07));
            else if (kind < 2.5) c = lightOn(nn, vec3(0.12, 0.09, 0.07));
            else c = vec3(4.0, 1.7, 0.5) * flame;
            c = mix(c, skyBase(vec3(d.x, max(d.y, 0.0), d.z)), 1.0 - exp(-length(at) * 0.0012));
            gl_FragColor = vec4(c, 1.0);
            #include <tonemapping_fragment>
            #include <colorspace_fragment>
          }`,
        defines: { SLOW: this.calm ? '0.25' : '1.0' },
      }),
    )
    mesh.renderOrder = 8
    return mesh
  }
  makeBirds() {
    // One wing on each side with a bend, plus a small body. x = -1 to 1
    const g = new BufferGeometry()
    const p = [[0, 0, -0.18], [0.5, 0, -0.1], [0.48, 0, 0.16], [0, 0, 0.2], [1, 0, 0.14]]
    const at = []
    for (const s of [1, -1]) for (const i of [0, 1, 2, 0, 2, 3, 1, 4, 2]) at.push(p[i][0] * s, p[i][1], p[i][2])
    at.push(-0.06, 0, -0.32, 0.06, 0, -0.32, 0, 0, 0.42)
    g.setAttribute('position', new BufferAttribute(new Float32Array(at), 3))
    const count = 14
    const hash = (n) => (Math.sin(n * 91.7) * 43758.5) % 1
    const own = Array.from({ length: count }, (_, i) => {
      const side = i % 2 ? 1 : -1
      const row = Math.ceil(i / 2)
      return [side * row * 1.9 + hash(i) * 0.7, hash(i + 20) * 1.1, row * 1.6 + hash(i + 40) * 0.8, Math.abs(hash(i + 60)) * 6.28]
    })
    const mesh = new Mesh(
      instanced(g, count, { own }),
      free(this.look, {
        side: DoubleSide,
        // uFlock: where a flock flies that keeps company on the bridge, w = 1. Otherwise they circle far away.
        uniforms: { uSize: { value: 1 }, uFlock: { value: new Vector4() } },
        vertexShader: `attribute vec4 own; varying vec3 at; uniform float uTime, uSize; uniform vec4 uFlock; uniform vec3 uEye;
          void main() {
            float t = uTime * SLOW, second = step(8.5, float(gl_InstanceID));
            // Birds beat their wings a few times and then glide.
            float beat = sin(t * mix(9.0, 5.5, uFlock.w) + own.w) * (0.25 + 0.75 * smoothstep(-0.3, 0.4, sin(t * 0.7 + own.w)));
            float w = abs(position.x);
            vec3 q = position;
            q.y = w * (0.12 + beat * 0.5) - w * w * (0.16 + 0.22 * beat);
            float q0 = q.y;
            q *= 1.15 * uSize;
            float a = t * 0.06 + second * 2.6;
            vec3 way = vec3(cos(a) * 34.0, 24.0 + sin(a * 1.7) * 6.0 + second * 7.0, -92.0 + sin(a) * 26.0 - second * 24.0);
            vec2 ahead = normalize(vec2(-sin(a) * 34.0, cos(a) * 26.0));
            q += own.xyz + vec3(0.0, sin(t * 1.3 + own.w) * 0.35, 0.0);
            q = vec3(-q.x * ahead.y - q.z * ahead.x, q.y, q.x * ahead.x - q.z * ahead.y);
            at = q + way;
            vec3 place = at + modelMatrix[3].xyz;
            if (uFlock.w > 0.5) {
              // A line of birds that flies the same way as Fino, always outside of the railing
              float gone = float(gl_InstanceID);
              vec3 f = position; f.y = q0;
              f = f * vec3(1.15, 1.0, 1.0) + vec3(gone * 1.25, sin(t * 0.9 + own.w) * 0.35 + gone * 0.12, gone * 1.5);
              place = uFlock.xyz + f;
              at = place - uEye;
            }
            gl_Position = projectionMatrix * viewMatrix * vec4(place, 1.0);
          }`,
        fragmentShader: `varying vec3 at;
          void main() {
            vec3 d = normalize(at);
            // Close to the camera they are white, against the sky dark
            vec3 near = mix(uSkyLow, vec3(1.0), 0.4) * 0.55 + uSunColor * 0.12;
            gl_FragColor = vec4(mix(mix(uSkyTop * 0.12, skyBase(d), 0.22), near, smoothstep(70.0, 45.0, length(at))), 1.0);
            #include <tonemapping_fragment>
            #include <colorspace_fragment>
          }`,
        defines: { SLOW: this.calm ? '0.3' : '1.0' },
      }),
    )
    mesh.renderOrder = 8
    return mesh
  }
  makeWisps(clouds) {
    const count = 14
    // place: x, y, place along the street, width     The ones that cross the street stay thin.
    const place = Array.from({ length: count }, (_, i) => {
      const side = i % 2 ? 1 : -1
      const over = i % 5 === 4
      return [over ? side * 3 : side * (11.5 + ((i * 7) % 5) * 2.6), over ? 3.6 : 1.5 + (i % 3) * 0.7, (i * 110) / count, over ? 0.5 : 1]
    })
    const mesh = new Mesh(
      instanced(new PlaneGeometry(1, 1, 6, 1), count, { place }),
      free(this.look, {
        transparent: true,
        depthWrite: false,
        uniforms: { uSize: { value: 1 }, uTravel: { value: 0 }, uNoise: clouds.u.uNoise },
        vertexShader: `attribute vec4 place; varying vec3 at, seed; varying float show; uniform float uTime, uTravel;
          void main() {
            float ahead = mod(place.z - uTravel, 110.0) + 8.0;
            float slide = sin(uTime * 0.05 + place.z) * 3.0;
            vec4 mvPosition = viewMatrix * vec4(place.x + slide, place.y, modelMatrix[3].z - ahead, 1.0);
            mvPosition.xy += position.xy * vec2(place.w > 0.8 ? 17.0 : 21.0, place.w > 0.8 ? 4.6 : 3.0);
            show = place.w * smoothstep(9.0, 30.0, ahead) * smoothstep(116.0, 84.0, ahead);
            seed = vec3(position.xy, place.z * 0.137);
            at = vec3(place.x, place.y + position.y * 4.0, modelMatrix[3].z - ahead);
            #include <bend>
            gl_Position = projectionMatrix * mvPosition;
          }`,
        fragmentShader: `varying vec3 at, seed; varying float show; uniform sampler3D uNoise; uniform float uSize;
          void main() {
            vec2 q = seed.xy * 2.0;
            float fade = (1.0 - q.x * q.x) * (1.0 - q.y * q.y);
            fade *= fade;
            vec4 n = texture(uNoise, vec3(seed.x * 0.55 + seed.z + uTime * 0.012, seed.y * 0.2 + seed.z, uTime * 0.014 + seed.z));
            float a = smoothstep(0.28, 0.85, n.g * 0.65 + n.b * 0.35) * fade * show * uSize * 1.1;
            if (a < 0.004) discard;
            vec3 d = normalize(at - uEye);
            float s = max(dot(d, uSunDir), 0.0);
            vec3 c = skyBase(normalize(vec3(d.x, 0.0, d.z))) * 1.05 + uSunColor * (0.025 + 0.09 * s * s * s * s) * (0.5 + n.r);
            gl_FragColor = vec4(c, a);
            #include <tonemapping_fragment>
            #include <colorspace_fragment>
          }`,
      }),
    )
    mesh.renderOrder = 6
    return mesh
  }
  quality(level) {
    this.level = level
    if (level) this.scene.add(this.wisps)
    else this.scene.remove(this.wisps)
  }
  frame(dt, camera, travel, snap) {
    const goal = life[this.look.stage]
    const { amount, passage } = this
    const k = snap ? 1 : 1 - Math.exp(-0.8 * dt)
    if (snap || amount.balloons < 0.03) this.balloons.material.uniforms.uFlip.value = this.look.stage === 2 ? -1 : 1
    for (const name in amount) {
      amount[name] += (goal[name] - amount[name]) * (name === 'balloons' && !snap ? 1 - Math.exp(-0.45 * dt) : k)
      const m = this[name]
      m.visible = amount[name] > 0.02 && (name !== 'wisps' || this.level > 0)
      m.material.uniforms.uSize.value = amount[name]
      m.position.set(camera.position.x * 0.55, name === 'wisps' ? 0 : camera.position.y, camera.position.z)
    }
    // The flock overtakes Fino on the bridge, first on the right, higher and higher above the clouds.
    const way = passage.kind === 'bridge' && passage.now
    const flock = this.birds.material.uniforms.uFlock.value
    const run = way ? (travel - way.from + 26) / (way.to - way.from + 26) : -1
    flock.w = run > 0 && run < 1 ? 1 : 0
    if (flock.w) {
      this.birds.visible = true
      flock.set(7.9 + run * 3, -1.5 + run * 7.5, -travel + 4 - run * 48, 1)
    }
    this.wisps.material.uniforms.uTravel.value = travel % 110
  }
  dispose() {
    for (const m of this.all) {
      m.geometry.dispose()
      m.material.dispose()
    }
  }
}
