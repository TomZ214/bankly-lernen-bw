import { BufferAttribute, BufferGeometry, Color, CustomBlending, Group, InstancedMesh, Mesh, NoBlending, Object3D, OneFactor, PlaneGeometry, Vector3 } from 'three'
import { ALWAYS, BEAM, Glow, HALO, POOL } from './run-glow'
import { Mist } from './run-mist'
import { HAZE, hill } from './run-nature'
import { KIND } from './run-particles'
import { hash, shorten } from './run-row'
import { plainly, solid } from './run-surface'
import { dressed, townPaint } from './run-window'

// The ways between the stages: a tunnel into Stuttgart, a bridge to Ulm, a town gate with a covered bridge to the lake.
// Light, weather and houses change while they are out of sight. The rules only know the free road, see course.passages.
const kinds = [null, 'tunnel', 'bridge', 'gate']
const dummy = new Object3D()
const tone = new Color()
const dusk = new Color()
const WIDE = 5.95
const LEG = 3
const RISE = 4.3
const smooth = (a, b, v) => {
  const t = Math.min(1, Math.max(0, (v - a) / (b - a)))
  return t * t * (3 - 2 * t)
}
// Smooth noise in space, 0 to 1
function noise(x, y, z) {
  const [i, j, k] = [Math.floor(x), Math.floor(y), Math.floor(z)]
  const f = (v) => v * v * (3 - 2 * v)
  const [u, v, w] = [f(x - i), f(y - j), f(z - k)]
  let sum = 0
  for (let n = 0; n < 8; n++) sum += hash(i + (n & 1) + (k + (n >> 2)) * 57, j + ((n >> 1) & 1)) * (n & 1 ? u : 1 - u) * (n & 2 ? v : 1 - v) * (n & 4 ? w : 1 - w)
  return sum
}
const rough = (x, y, z) => noise(x, y, z) * 0.55 + noise(x * 2.1 + 9, y * 2.1, z * 2.1) * 0.3 + noise(x * 4.3, y * 4.3 + 5, z * 4.3) * 0.15
// A sheet of points at(i, j) => [x, y, z] and what the rock shader wants to know there: mark(point, normal) => [shade, green, wet]
function sheet(n, m, at, mark, inside) {
  const place = new Float32Array((n + 1) * (m + 1) * 3)
  const index = []
  for (let i = 0; i <= n; i++) for (let j = 0; j <= m; j++) place.set(at(i, j), (i * (m + 1) + j) * 3)
  for (let i = 0; i < n; i++)
    for (let j = 0; j < m; j++) {
      const a = i * (m + 1) + j
      if (inside) index.push(a, a + m + 1, a + 1, a + 1, a + m + 1, a + m + 2)
      else index.push(a, a + 1, a + m + 1, a + 1, a + m + 2, a + m + 1)
    }
  const g = new BufferGeometry()
  g.setAttribute('position', new BufferAttribute(place, 3))
  g.setIndex(index)
  g.computeVertexNormals()
  const c = new Float32Array(place.length)
  for (let i = 0; i < place.length; i += 3) c.set(mark(place.subarray(i, i + 3), g.attributes.normal.array.subarray(i, i + 3)), i)
  g.setAttribute('color', new BufferAttribute(c, 3))
  return g
}
// The vault of the tunnel, a from 0 (left) to 1 (right)
const vault = (a, grow = 0) => {
  const way = a * 2 * (LEG + 0.4) + a * 0
  const legs = (LEG + 0.4) / (2 * (LEG + 0.4) + 16)
  if (a < legs) return [-WIDE - grow, -0.4 + (a / legs) * (LEG + 0.4), -1, 0]
  if (a > 1 - legs) return [WIDE + grow, -0.4 + ((1 - a) / legs) * (LEG + 0.4), 1, 0]
  const t = Math.PI * (1 - (a - legs) / (1 - 2 * legs)) + way * 0
  const [x, y] = [Math.cos(t), Math.sin(t)]
  return [x * (WIDE + grow), LEG + y * (RISE + grow), x, y]
}
// Rock, moss and grass out of the noise of the clouds. The colours of the points hold shade, green and wetness.
const rock = (ctx, noise3, gap, whole) =>
  solid(ctx.look, { vertexColors: true, blending: CustomBlending, blendSrcAlpha: OneFactor }, {
    name: 'fels',
    headFragment: `uniform sampler3D uNoise; uniform vec3 uHole0; uniform float uWhole0;
      #if ROCK > 0
        float bump0(vec3 p) { return textureLod(uNoise, p * vec3(0.13, 0.17, 0.13), 0.0).r * 0.62 + texture(uNoise, p * 0.47).r * 0.26 + texture(uNoise, p * 1.3).b * 0.12; }
      #endif
      #ifdef RICH
        uniform highp sampler2DArray uStuff;
        // The picture of stone laid on from three sides, w: how much from each. rg turn into a slope in the world.
        vec4 stoneAt(vec3 p, vec3 w) {
          vec4 a = texture(uStuff, vec3(p.zy, 4.0)), b = texture(uStuff, vec3(p.xz, 4.0)), c = texture(uStuff, vec3(p.xy, 4.0));
          return vec4((vec3(0.0, a.y, a.x) - vec3(0.0, 0.5, 0.5)) * w.x + (vec3(b.x, 0.0, b.y) - vec3(0.5, 0.0, 0.5)) * w.y + (vec3(c.x, c.y, 0.0) - vec3(0.5, 0.5, 0.0)) * w.z, a.b * w.x + b.b * w.y + c.b * w.z);
        }
      #endif`,
    color: `vec3 mark0 = vColor.rgb;
      float far0 = distance(vWorld, uEye);
      // Mountains rise slowly out of the haze, before anything on them can be seen.
      diffuseColor.a = max(smoothstep(172.0, 138.0, far0), uWhole0);
      if (diffuseColor.a < 0.01) discard;
      #if ROCK > 0
        float high0 = bump0(vWorld);
        vec4 wide0 = texture(uNoise, vWorld * 0.031 + 0.3), fine0 = texture(uNoise, vWorld * 0.83);
      #else
        // The rock fills the whole picture, so the economical level gets by with two looks into the noise.
        vec4 wide0 = textureLod(uNoise, vWorld * vec3(0.13, 0.17, 0.13), 0.0), fine0 = texture(uNoise, vWorld * 0.62);
        float high0 = wide0.r * 0.62 + fine0.r * 0.38;
      #endif
      // The day falls in through a hole in the roof with a ragged rim.
      float rim0 = 9.0;
      if (vWorld.y > 5.2 && uHole0.z > 0.0) {
        rim0 = length((vWorld.xz - uHole0.xy) * vec2(1.0, 0.8)) - uHole0.z - (high0 - 0.45) * 1.5;
        if (rim0 < 0.0) discard;
      }
      float layer0 = 0.5 + 0.5 * sin(vWorld.y * 2.3 + wide0.g * 9.0 + vWorld.x * 0.3 + high0 * 2.5);
      vec3 stone0 = mix(vec3(0.16, 0.125, 0.105), vec3(0.5, 0.41, 0.33), smoothstep(0.25, 0.75, high0 + (layer0 - 0.5) * 0.22));
      stone0 = mix(stone0, vec3(0.44, 0.27, 0.17), smoothstep(0.45, 0.75, wide0.r) * 0.45);
      stone0 *= 0.45 + 0.8 * smoothstep(0.1, 0.55, high0);
      #ifdef RICH
        vec3 side0 = abs(transformDirectionByInverseViewMatrix(normalize(vNormal), viewMatrix));
        side0 *= side0 * side0; side0 /= side0.x + side0.y + side0.z;
        vec4 grain0 = stoneAt(vWorld / 1.9, side0), block0 = stoneAt(vWorld / 7.3 + 0.37, side0);
        // Beds of rock, one above the other: each has its own colour, water has washed out the seams.
        float bed0 = vWorld.y * 1.25 + wide0.g * 4.0 + vWorld.x * 0.1 + block0.a * 0.9, part0 = fract(bed0), own0 = hash21(vec2(floor(bed0), 5.0));
        float seam0 = smoothstep(0.0, 0.09, part0) * smoothstep(1.0, 0.82, part0);
        // Slate, colder than the timber in front of it
        stone0 = mix(stone0, dot(stone0, vec3(0.35, 0.5, 0.15)) * vec3(1.0, 1.06, 1.26), 0.72);
        stone0 *= mix(vec3(0.8, 0.86, 1.0), vec3(1.3, 1.16, 1.0), own0) * (0.4 + 1.1 * grain0.a) * (0.62 + 0.72 * block0.a) * (0.45 + 0.55 * seam0);
      #endif
      float moss0 = smoothstep(0.42, 0.62, mark0.g + 0.6 * smoothstep(1.1, 0.0, rim0) + (fine0.r - 0.5) * 0.42 + (high0 - 0.45) * 0.5);
      vec3 green0 = mix(vec3(0.05, 0.12, 0.025), vec3(0.24, 0.36, 0.07), fine0.r * 0.7 + wide0.g * 0.45 - 0.1);
      float wet0 = 0.0;
      #if ROCK > 0
        wet0 = mark0.b * smoothstep(0.42, 0.7, texture(uNoise, vec3(vWorld.x * 0.3, vWorld.y * 0.03, vWorld.z * 0.3)).g);
      #endif
      diffuseColor.rgb = mix(stone0 * (1.0 - 0.45 * wet0), green0, moss0) * mark0.r;`,
    shade: `
      #ifdef RICH
        roughnessFactor = mix(mix(0.66 + 0.3 * grain0.a, 0.14, wet0), 1.0, moss0);
      #else
        roughnessFactor = mix(mix(0.92, 0.42, wet0), 1.0, moss0);
      #endif`,
    relief: `
      #if ROCK > 1
        if (far0 < 90.0) {
          vec3 slope0 = vec3(bump0(vWorld + vec3(0.07, 0.0, 0.0)), bump0(vWorld + vec3(0.0, 0.07, 0.0)), bump0(vWorld + vec3(0.0, 0.0, 0.07))) - high0;
          slope0 *= 15.0 * smoothstep(70.0, 15.0, far0) * (1.0 - 0.4 * moss0);
          #ifdef RICH
            slope0 -= (grain0.xyz * 1.5 + block0.xyz * 1.7 + vec3(0.0, smoothstep(0.75, 1.0, part0) - smoothstep(0.2, 0.0, part0), 0.0) * 0.55 * (1.0 - side0.y)) * (1.0 - 0.6 * moss0) * smoothstep(90.0, 25.0, far0);
          #endif
          worldNormal = normalize(worldNormal - (slope0 - worldNormal * dot(slope0, worldNormal)));
          normal = normalize((viewMatrix * vec4(worldNormal, 0.0)).xyz);
        }
      #endif`,
    uniforms: { uNoise: noise3, uHole0: gap, uWhole0: whole },
  })
// Crystals glow from the inside: veins of light deep in the stone move against the faces when Fino runs past.
const crystal = (look) =>
  solid(look, { vertexColors: true, roughness: 0.12, metalness: 0.1 }, {
    name: 'kristall',
    glow: /* glsl */ `
      float steady0 = 0.42;
      #ifdef RICH
        vec3 look0 = normalize(vWorld - uEye), deep0 = vWorld + refract(look0, worldNormal, 0.62) * 0.4;
        float vein0 = noise2(deep0.xy * vec2(9.0, 4.0) + deep0.z * 7.0) * noise2(deep0.zy * vec2(13.0, 5.0) + 3.0);
        steady0 = 0.1 + 1.5 * vein0 * vein0 + 0.75 * pow(1.0 - abs(dot(look0, worldNormal)), 3.0);
      #endif
      totalEmissiveRadiance += diffuseColor.rgb * (steady0 + 0.9 * smoothstep(0.16, 0.0, abs(fract(dot(vWorld, vec3(0.05, 0.12, 0.03)) - uTime * 0.16) - 0.5)));`,
  })
// Light and lamps of each way: colour inside (at the end: "late"), how much of the sky is gone, distance of the lamps, shift, x, height, strength
const roofs = {
  tunnel: { tint: [0.07, 0.088, 0.15], dark: 1, every: 10, shift: 0.5, x: 4.55, y: 3.1, power: 8.5 },
  bridge: { tint: [0, 0, 0], dark: 0, every: 12, shift: 0, x: 4.4, y: 3.5, power: 0 },
  gate: { tint: [0.46, 0.32, 0.27], late: [0.32, 0.25, 0.27], dark: 0.72, every: 6, shift: 0, x: 3.95, y: 3.15, power: 4.2 },
}
const crystals = ['#5cf0ff', '#b98bff', '#ff9ad8', '#7dffc6']

export class Passage {
  constructor(ctx) {
    Object.assign(this, { ctx, look: ctx.look, calm: ctx.calm })
    this.trash = []
    this.groups = {}
    this.trees = []
    this.stones = []
    this.casting = []
    this.rate = 0
    // For run-scene.js: the way Fino is on or about to enter, and how far the camera has joined it
    this.now = null
    this.join = 0
  }
  keep(thing) {
    this.trash.push(thing)
    return thing
  }
  // Runs after the sky exists, because the rock uses its noise.
  build(noise3) {
    const { ctx } = this
    this.paint = this.keep(townPaint(this.look, { calm: this.calm }))
    this.rock = this.keep(rock(ctx, noise3, (this.gap = { value: new Vector3() }), (this.whole = { value: 0 })))
    this.rock.defines.ROCK = 2
    this.glow = this.keep(new Glow(ctx, 90))
    this.mist = this.keep(new Mist(ctx, noise3))
    for (const kind of kinds.slice(1)) {
      const g = (this.groups[kind] = new Group())
      g.visible = false
      ctx.scene.add(g)
      this[kind](g, ctx.shape)
    }
  }
  // Copies of a model inside a group. list: [x, y, place along the way, turn, size]
  stock(group, name, list, shadow = 0, accent = '#c8372c') {
    const g = this.keep(dressed(this.ctx.shape[name], list.length))
    const mesh = this.keep(new InstancedMesh(g, this.paint, list.length))
    list.forEach(([x, y, at, turn = 0, size = 1], i) => {
      this.set(mesh, i, x, y, at, turn, size)
      tone.set(accent).toArray(g.attributes._accent.array, i * 3)
      g.attributes._seed.setXYZW(i, hash(i, 3), hash(i, 5), hash(i, 7), 0)
    })
    mesh.frustumCulled = false
    mesh.castShadow = shadow === 1 || shadow === 2
    mesh.receiveShadow = shadow > 1
    if (mesh.castShadow) {
      shorten(mesh)
      this.casting.push(mesh)
      g.computeBoundingBox()
      const size = Math.max(...list.map(([, , , , s = 1]) => (typeof s === 'number' ? s : Math.max(...s))))
      // From here on its shadow can reach the shadow picture, which ends 62 m ahead: a low sun makes it 2.4 times as long
      // as the thing is high.
      Object.assign(mesh.userData, { at: list.map((l) => l[2]), reach: 62 + 2.4 * size * g.boundingBox.max.y })
    }
    group.add(mesh)
    return mesh
  }
  set(mesh, i, x, y, at, turn, size) {
    dummy.position.set(x, y, -at)
    dummy.rotation.set(0, turn, 0)
    if (typeof size === 'number') dummy.scale.setScalar(size)
    else dummy.scale.set(...size)
    dummy.updateMatrix()
    mesh.setMatrixAt(i, dummy.matrix)
  }
  // Firs on slopes. They are the simple ones of the forest and grow as soon as there is rock below them.
  firs(group, list) {
    const { props, slope } = this.ctx.nature
    // The slopes are much wider than the picture. In groves from left to right only those in sight are drawn.
    const groves = new Map()
    list.forEach((spot, i) => {
      const k = Math.max(-3, Math.min(3, Math.round(spot[0] / 26)))
      if (!groves.has(k)) groves.set(k, [])
      groves.get(k).push([...spot, i])
    })
    for (const grove of groves.values()) {
      const mesh = this.keep(new InstancedMesh(props.tanne_.geometry, slope, grove.length))
      mesh.userData.all = grove
      this.plant(mesh, 1)
      // The world is bent in the distance, so the trees stand a little beside their place.
      mesh.computeBoundingSphere()
      mesh.boundingSphere.radius += 16
      group.add(mesh)
      this.trees.push(mesh)
    }
  }
  // A share of the trees that still covers the whole slope, from near to far
  plant(mesh, share) {
    const { all } = mesh.userData
    const list = all.filter(([x, y]) => hash(x, y + 7) < share).sort((a, b) => a[2] - b[2])
    list.forEach(([x, y, at, size, i], n) => {
      this.set(mesh, n, x, y - 0.3, at, i * 2.4, size)
      const t = hash(i, 2) - 0.5
      mesh.setColorAt(n, tone.setRGB(1 + t * 0.4, 1 + t * 0.2, 1 - t * 0.4))
    })
    mesh.userData.at = list.map((l) => l[2])
    mesh.instanceMatrix.needsUpdate = mesh.instanceColor.needsUpdate = true
  }
  stone(group, geometry, shadow = false) {
    const mesh = new Mesh(this.keep(geometry), this.rock)
    mesh.frustumCulled = false
    mesh.castShadow = mesh.receiveShadow = shadow
    group.add(mesh)
    this.stones.push(mesh)
    return mesh
  }
  tunnel(group) {
    const long = 60
    // In the roof there is a hole through which the day falls in.
    this.hole = [-1.6, 41]
    const n = 80
    const m = 44
    const bumpy = (i, j) => {
      // Both ends are lined with masonry, see "portal" in media/3d/reise.py.
      const at = 2.42 + (i / n) * (long - 4.84)
      const a = j / m
      const [x, y, nx, ny] = vault(a)
      const ends = Math.min(1, Math.min(at + 0.4, long - at + 0.4) / 3)
      let d = (rough(x * 0.32 + 5, y * 0.32, at * 0.32) - 0.28) * 2.6
      d += Math.abs(rough(x * 0.7, y * 0.7 + 3, at * 0.6) - 0.5) * 1.6
      // Walls stay behind the timber, the roof may hang lower between the frames.
      d = Math.max(0.05, d) * ends * (y < 1 ? 0.35 + 0.65 * Math.max(0, y) : 1)
      return [x + nx * d, y + ny * d, -at]
    }
    this.stone(group, sheet(n, m, bumpy, ([x, y, z], [nx, ny]) => {
      const ends = Math.min(-z, long + z)
      const open = Math.hypot(x - this.hole[0], (z + this.hole[1]) * 0.8)
      const hollow = 0.55 + 0.6 * rough(x * 0.7, y * 0.7 + 3, -z * 0.6)
      const light = Math.exp(-ends / 7) + Math.exp(-open / 3.4)
      return [hollow * (y < 0.6 ? 0.6 + y * 0.6 : 1), 0.12 + 0.5 * light + -ny * 0.12 + (rough(x * 0.2, y * 0.2 + 40, z * 0.2) - 0.5) * 0.7, 1 - Math.abs(nx) * 0.2]
    }, true))
    // The mountain: from the arch outwards and backwards
    const rings = 30
    const parts = 72
    const cliff = (i, j) => {
      const a = j / parts
      const s = (i / rings) ** 1.7
      const [x, y] = vault(a, 0.5)
      const t = Math.PI * (1 - a)
      const [cx, cy] = [Math.cos(t), Math.max(0, Math.sin(t))]
      const top = 46 * (0.72 + 0.62 * noise(a * 7 + 3, 1, 1) + 0.24 * noise(a * 23, 4, 2)) * cy ** 0.8
      const px = x + (cx * 104 - x) * s
      const py = y + (top - 0.4 - y) * s
      const back = 1.2 + 34 * s ** 0.8 + (rough(px * 0.07, py * 0.07, 3) - 0.5) * 34 * Math.min(1, s * 4) + (rough(px * 0.22, py * 0.22, 8) - 0.5) * 7 * Math.min(1, s * 14)
      return [px, py, -Math.max(0.3 + s * 8, back)]
    }
    const firs = []
    this.stone(group, sheet(rings, parts, cliff, ([x, y, z], [, ny]) => {
      const step = Math.max(0, ny)
      if (step > 0.3 && Math.hypot(x, y) > 11 && hash(x, y) > 0.55) firs.push([x, y, -z, 0.75 + hash(y, x) * 0.6])
      return [0.62 + 0.6 * rough(x * 0.22, y * 0.22, 8), 0.2 + step * 0.75 + (rough(x * 0.1, y * 0.1, 20) - 0.5) * 0.5 + Math.max(0, 0.35 - y * 0.05), 0.3]
    }))
    this.firs(group, firs)
    this.stock(group, 'portal', [[0, 0, 0]], 1)
    // Nobody looks back at the end, so it is only lined.
    this.stock(group, 'laibung', [[0, 0, long, Math.PI]], 1)
    this.stock(group, 'schwelle', [[0, 0, 0], [0, 0, long]], 3)
    // One frame every five metres, the lamp hangs on the left and on the right in turn.
    this.stock(group, 'stollen', Array.from({ length: 11 }, (_, i) => [0, 0, 5 + i * 5, i % 2 ? 0 : Math.PI]))
    const list = Array.from({ length: 26 }, (_, i) => {
      const side = (i * 7) % 3 ? 1 - 2 * (i % 2) : 2 * (i % 2) - 1
      const at = 4 + hash(i, 8) * 2 + i * 2.05
      const up = i % 5 === 3
      return up ? [side * (5.75 - 0.2), 3.2 + hash(i) * 1.6, at, i, side, 0.9 + hash(i, 4) * 0.9] : [side * (5.35 + hash(i, 1) * 0.5), 0.1, at, i, 0, 0.45 + hash(i, 2) ** 2 * 1.25]
    })
    const gems = plainly(this.keep(new InstancedMesh(this.ctx.shape.kristall, this.keep(crystal(this.look)), list.length)))
    this.gems = list.map(([x, y, at, turn, lean, size], i) => {
      dummy.position.set(x, y, -at)
      dummy.rotation.set(0, turn, lean * 1.25)
      dummy.scale.setScalar(size)
      dummy.updateMatrix()
      gems.setMatrixAt(i, dummy.matrix)
      const c = tone.set(crystals[Math.floor(at / 15) % 4])
      gems.setColorAt(i, c)
      return [x, y + 0.45 * size, at, size, c.r, c.g, c.b]
    })
    gems.frustumCulled = false
    group.add(gems)
  }
  bridge(group) {
    const long = 72
    // Puddles on the bridge would mirror its dark underside.
    this.stock(group, 'bruecke', Array.from({ length: 7 }, (_, i) => [0, 0, 6 + i * 12]), 2).userData.flat = true
    // The tram ends here.
    this.stock(group, 'schwelle', [[0, 0, long]], 3)
    this.stock(group, 'brueckenturm', [-6.75, 6.75].flatMap((x) => [[x, 0, 1.2], [x, 0, long - 1.2]]), 1)
    this.stock(group, 'fahne', [-6.75, 6.75].flatMap((x) => [[x, 5.5, -0.75], [x, 5.5, long - 3.15]]), 0, '#c8372c')
    this.stock(group, 'laterne', Array.from({ length: 10 }, (_, i) => [i % 2 ? 4.95 : -4.95, 1.0, 12 * ((i >> 1) + 1), i % 2 ? Math.PI : 0, 0.85]), 1)
    // The valley with a river, cliffs at both ends
    const n = 64
    const m = 92
    const river = (x) => long / 2 + 7 * Math.sin(x * 0.028 + 0.6) - x * 0.05
    const firs = []
    const ground = (i, j) => {
      const at = -2 + (i / n) * (long + 4)
      const t = j / m - 0.5
      const x = t * 90 + t ** 3 * 900
      const edge = Math.min(at + 2, long + 2 - at)
      const steep = 9 + 9 * noise(x * 0.06, at > long / 2 ? 3 : 9, 1)
      const down = smooth(0.5, steep, edge + (rough(x * 0.12, 1, at * 0.12) - 0.5) * 7 * smooth(0, 4, edge)) ** 0.8
      const bed = -33 + 5 * smooth(5, 24, Math.abs(at - river(x))) + (rough(x * 0.05, 2, at * 0.07) - 0.5) * 9 * smooth(6, 14, Math.abs(at - river(x)))
      const top = Math.abs(x) < 6.2 ? -0.3 : hill(x) - 0.05
      return [x, top + (bed - top) * down, -at]
    }
    this.stone(group, sheet(n, m, ground, ([x, y, z], [, ny]) => {
      const wet = smooth(9, 5, Math.abs(-z - river(x)))
      if (ny > 0.5 && y < -3 && Math.abs(x) > 8.5 && wet < 0.05 && hash(x * 1.3, z) > 0.62) firs.push([x, y, -z, 0.9 + hash(z, x) * 0.9])
      return [0.8 + 0.4 * rough(x * 0.1, 5, z * 0.1), ny * 1.15 - 0.35 - wet, wet]
    }))
    this.firs(group, firs)
    const water = new InstancedMesh(this.keep(new PlaneGeometry(330, 40).rotateX(-Math.PI / 2)), this.ctx.lake, 1)
    this.set(water, 0, 0, -31.6, long / 2, 0, 1)
    water.frustumCulled = false
    water.userData.flat = true
    group.add(this.keep(water))
  }
  gate(group) {
    this.stock(group, 'stadttor', [[0, 0, 0]], 1)
    this.stock(group, 'schwelle', [[0, 0, 0]], 3)
    this.stock(group, 'balkenschwelle', [[0, 0, 60]], 3)
    // The wall between the gate and the roof of the bridge, seen from below the arch
    const roof = [[-4.95, 0], [-4.95, 4.55], [0, 8.1], [4.95, 4.55], [4.95, 0]]
    this.stone(group, sheet(16, 5, (i, j) => {
      const k = Math.min(3, Math.floor(i / 4))
      const t = i / 4 - k
      const x = roof[k][0] + (roof[k + 1][0] - roof[k][0]) * t
      const y = roof[k][1] + (roof[k + 1][1] - roof[k][1]) * t
      return [x * (1 + j * 0.06), y + (y > 0.1 ? j * 0.95 : 0), -5.96 - rough(x, y + j, 2) * 0.15]
    }, () => [1.1, 0.25, 0.1], true))
    this.stock(group, 'bohlen', Array.from({ length: 10 }, (_, i) => [0, 0, 3 + i * 6]), 3)
    this.stock(group, 'holzbruecke', Array.from({ length: 9 }, (_, i) => [0, 0, 9 + i * 6]), 2)
    this.stock(group, 'brueckengiebel', [[0, 0, 60.1]], 0)
    this.flames = this.stock(group, 'licht', Array.from({ length: 18 }, (_, i) => [i % 2 ? 3.95 : -3.95, 3.7, 9 + (i >> 1) * 6]))
  }
  attach(course) {
    this.course = course
    this.join = 0
    this.lit = 0
    this.drip = 0
  }
  // The way that is in sight
  find(z) {
    for (const p of this.course.passages) if (p.to > z - 26 && p.from < z + 172) return p
    return null
  }
  // Nothing else stands there: no houses, trees and lanterns.
  covers(at) {
    for (const { from, to } of this.course.passages) if (at > from - 3.4 && at < to + 3.2) return true
    return false
  }
  // Which way a piece of the road belongs to
  tile(at) {
    for (const { stage, from, to } of this.course.passages) if (at > from && at < to) return kinds[stage]
    return null
  }
  // From which stage to which the light goes at z and how far: written into "tune".
  tune(z) {
    const t = (this.time ??= { from: 0, to: 0, part: 0 })
    t.from = t.to = this.course.stage
    t.part = 0
    for (const { stage, from, to } of this.course.passages) {
      if (z < from || z > to + 1) continue
      const k = (z - from) / (to - from)
      t.from = stage - 1
      t.to = stage
      t.part = [0, smooth(0.16, 0.5, k), smooth(0.02, 0.85, k), smooth(0.1, 0.8, k)][stage]
    }
    return t
  }
  frame(dt, clock, camera, flight) {
    const { course, look } = this
    const { z } = course
    const p = this.find(z)
    const kind = p && kinds[p.stage]
    this.now = p
    this.kind = kind
    for (const k in this.groups) this.groups[k].visible = k === kind
    const { uRoof, uRoofLamp, uRoofTint } = look.u
    this.glow.begin()
    if (p) {
      const r = roofs[kind]
      this.groups[kind].position.z = -p.from
      this.gap.value.set(this.hole[0], -p.from - this.hole[1], kind === 'tunnel' ? 1.75 : 0)
      const ahead = p.from - z
      // Blended with the sky while a part of it is still in the haze, afterwards it hides the sky like everything else.
      const whole = ahead < (kind === 'tunnel' ? 72 : 64)
      this.whole.value = +whole
      this.rock.transparent = !whole
      this.rock.blending = whole ? NoBlending : CustomBlending
      for (const m of this.stones) m.renderOrder = whole ? 0 : -6
      // Nobody can look down into the valley from the town.
      const reach = kind === 'bridge' && ahead > 50 ? 0 : HAZE - ahead
      // From inside the tunnel nobody sees the mountain.
      const under = kind === 'tunnel' && -camera.position.z > p.from + 6
      for (const m of this.trees) if (m.parent.visible) (m.count = m.userData.at.findLastIndex((at) => at < reach) + 1), (m.visible = m.count > 0 && !under)
      // Parts far ahead throw no shadow into the picture yet.
      for (const m of this.casting) if (m.parent.visible) m.casts = m.userData.at.findLastIndex((at) => p.from + at < z + m.userData.reach) + 1
      uRoof.value.set(p.from, p.to, r.every, r.shift)
      tone.fromArray(r.tint)
      if (r.late) tone.lerp(dusk.fromArray(r.late), smooth(0.1, 0.8, (z - p.from) / (p.to - p.from)))
      uRoofTint.value.set(tone.r, tone.g, tone.b, r.dark)
      // The lamps go on well ahead of Fino, so that he never runs into the dark.
      this.lit = kind === 'gate' ? Math.max(0, (z - p.from) * 1.6 + 16) : 1e3
      const flicker = this.calm ? 1 : 0.95 + 0.05 * Math.sin(clock * 11) * Math.sin(clock * 7.3)
      uRoofLamp.value.set(r.x, r.y, this.lit, (kind === 'bridge' ? 5 * look.now.lamps : r.power) * flicker)
      this['shine_' + kind](p, z, clock, flicker, dt)
      this.join = smooth(p.from - 16, p.from + 8, z) * (1 - smooth(p.to - 12, p.to + 8, z))
      const eye = -camera.position.z
      look.inside = r.dark * smooth(p.from - 1, p.from + 8, eye) * smooth(p.to + 1, p.to - 10, eye)
    } else {
      this.join = look.inside = 0
      uRoof.value.set(1e6, 1e6, 10, 0)
    }
    this.glow.end()
    if (!flight && this.mist.veil.visible) this.mist.white(0)
    if (kind === 'bridge') this.mist.bank(-3.6, 13, 0.66, 1, -230, 230, p.from + 2, p.to - 2)
    else if (flight) this.mist.bank(24, 11, 0.6, smooth(24.5, 28, camera.position.y), -260, 260, z - 10, z + 330)
    else this.mist.bank(0, 1, 0, 0, 0, 1, 0, 1)
  }
  shine_tunnel(p, z, clock, flicker, dt) {
    const { glow } = this
    for (let i = 0; i < 11; i++) {
      const at = p.from + 5 + i * 5
      if (at < z - 8 || at > z + 80) continue
      const x = i % 2 ? -4.55 : 4.55
      glow.add(HALO + ALWAYS, x, 3.1, -at + 0.3, 1.7, 1, 0.56, 0.2, 0.9 * flicker)
      glow.add(POOL + ALWAYS, x * 0.86, 0.2, -at, 2.2, 1, 0.5, 0.18, 0.1)
    }
    if (z > p.from - 30) for (const [x, y, at, size, r, g, b] of this.gems) if (p.from + at > z - 7 && p.from + at < z + 40 && size > 0.6) glow.add(HALO + ALWAYS, x * 0.98, y, -p.from - at, 1.1 * size, r, g, b, 0.32)
    // The day waits at the end.
    const near = smooth(p.from - 20, p.from + 10, z) * (1 - smooth(p.to - 16, p.to, z))
    if (near > 0) {
      glow.add(HALO + ALWAYS, 0, 4, -p.to - 1, 10, 0.86, 0.94, 1, 0.75 * near * this.soft)
      for (let i = 0; i < 6; i++) glow.add(BEAM + ALWAYS, -4 + i * 1.6, 6.9 - Math.abs(i - 2.5) * 0.5, -p.to - 0.5, 2.6, 0.8, 0.92, 1, (0.24 + 0.08 * Math.sin(clock * 0.5 + i * 2)) * near * this.soft, 1.5 - i * 0.7, -7, 15 + (i % 3) * 4)
    }
    const [hx, hz] = this.hole
    for (let i = 0; i < 4; i++) glow.add(BEAM + ALWAYS, hx + (i - 1.5) * 0.7, 9.6, -p.from - hz + (i % 2) * 0.8, 0.8, 1, 0.95, 0.8, (0.95 + 0.2 * Math.sin(clock * 0.7 + i)) * (0.3 + 0.7 * this.soft), 1.4 + i * 0.4, -11, 2.8)
    glow.add(POOL + ALWAYS, hx + 1.9, 0.05, -p.from - hz + 2.4, 2.3, 1, 0.95, 0.8, 0.3)
    // Dust dances in the light, water drips from the roof.
    const { bits } = this.ctx
    const to = p.from + hz - z
    if (to < 40 && to > 0 && Math.random() < dt * 12 * (bits?.share || 0)) bits.add(KIND.glow, hx + 1 + Math.random() * 2.4 - 1, 0.6 + Math.random() * 5.5, -p.from - hz + Math.random() * 3, 0.1, -0.12, 0, tone.set('#ffe9b8'), 0.09, 3.2)
    this.drip += dt * 9 * (bits?.share || 0)
    if (z > p.from - 6 && z < p.to - 8) while (this.drip > 1) {
      this.drip--
      const x = (Math.random() - 0.5) * 10
      const at = z + 3 + Math.random() * 22
      if (at > p.to - 3) continue
      bits.add(KIND.drop, x, 6.8, -at, 0, -2, 0, tone.set('#bfe4ff'), 0.03, 0.9, { fall: 16, drag: 0.01 })
      bits.add(KIND.floorRing, x, 0.05, -at, 0, 0, 0, tone, 0.35, 0.5, { delay: 0.78, drag: 0.001 })
    }
    this.drip %= 1
  }
  shine_bridge(p) {
    for (let i = 0; i < 10; i++) this.glow.add(HALO, (i % 2 ? 1 : -1) * 4.48, 3.9, -p.from - 12 * ((i >> 1) + 1), 1.3, 1, 0.6, 0.24, 0.85)
  }
  shine_gate(p, z, clock, flicker) {
    const { glow, flames } = this
    let n = 0
    for (let i = 0; i < 18; i++) {
      const at = 9 + (i >> 1) * 6
      const on = smooth(0, 2.5, this.lit - at + 1)
      if (on <= 0.02) break
      n = i + 1
      // Each one flares up for a moment.
      const flash = 1 + (this.calm ? 0 : 1.6 * Math.max(0, 1 - Math.abs(this.lit - at - 2) / 5))
      glow.add(HALO + ALWAYS, i % 2 ? 3.95 : -3.95, 3.15, -p.from - at + 0.1, 1.35 + 0.4 * flash, 1, 0.6, 0.24, 0.55 * on * flash * flicker)
      glow.add(POOL + ALWAYS, i % 2 ? 3.3 : -3.3, 0.03, -p.from - at, 1.9, 1, 0.52, 0.2, 0.12 * on)
    }
    flames.count = Math.max(1, n)
    flames.visible = n > 0
    for (const x of [-5.45, 5.45]) glow.add(HALO, x, 4.5, -p.from + 0.95, 2.1, 1, 0.6, 0.24, 1)
  }
  quality(level) {
    this.level = level
    // Without HDR light adds up to plain white much sooner.
    this.soft = level ? 1 : 0.3
    for (const m of this.casting) m.castShadow = level > 0
    for (const m of this.trees) this.plant(m, [0.2, 0.35, 1, 1][level])
    this.mist.quality(level)
    this.paint.detail(level)
    this.rock.defines.ROCK = level
    this.rock.needsUpdate = true
  }
  dispose() {
    this.trash.forEach((t) => t.dispose())
  }
}
