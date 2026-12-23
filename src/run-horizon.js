import { BufferAttribute, BufferGeometry, Color, ConeGeometry, Group, LatheGeometry, Mesh, SphereGeometry, Vector2, Vector4 } from 'three'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import { lights } from './run-far'
import { mixed, plate } from './run-particles'
import { hash } from './run-row'
import { free } from './run-surface'

// Things between the last houses and the mountains: a castle, villages, a viaduct with a steam train and an airship.
// They follow the camera like the mountains but come closer during a stage, so the distance gets real depth.
// One place per stage: angle in degrees (0 = straight ahead), distance at the beginning and at the end, height, size
const places = [
  { castle: [9.5, 226, 178, 20, 0.8], viaduct: [-2, 226, 176, 11.5, 1], village: [-24, 205, 170, 5, 0.9] },
  { airship: [-7, 215, 170, 47, 1] },
  { castle: [-17, 225, 176, 15, 0.7], village: [19, 212, 172, 7, 1] },
  { village: [17, 228, 190, 1.5, 0.95], castle: [33, 225, 190, 14, 0.6] },
]
const names = ['castle', 'village', 'viaduct', 'airship']
const tone = new Color()

// Every piece becomes one geometry with colour and glow for each point. Red below 0 means: colour of the hills.
const dye = (g, colour, glow = 0) => {
  const out = g.index ? g.toNonIndexed() : g
  const n = out.attributes.position.count
  const c = new Float32Array(n * 3)
  const l = new Float32Array(n)
  const from = g.attributes.color
  if (from) {
    c.set(out.attributes.color.array)
    for (let i = 0; i < n; i++) l[i] = out.attributes._mat.getZ(i)
  } else {
    if (typeof colour === 'number') tone.setRGB(-colour, 0, 0)
    else tone.set(colour)
    for (let i = 0; i < n; i++) tone.toArray(c, i * 3)
    l.fill(glow)
  }
  const clean = new BufferGeometry()
  clean.setAttribute('position', new BufferAttribute(new Float32Array(out.attributes.position.array), 3))
  clean.setAttribute('normal', new BufferAttribute(new Float32Array(out.attributes.normal.array), 3))
  clean.setAttribute('color', new BufferAttribute(c, 3))
  clean.setAttribute('glow', new BufferAttribute(l, 1))
  return clean
}
// A wooded hill with a flat top at y = 0
const mound = (x, z, wide, deep, flat, seed, many = 150) => {
  const parts = []
  const height = (r, a) => {
    const t = Math.max(0, (r - flat) / (1 - flat))
    return -deep * t ** 1.45 * (0.9 + 0.35 * Math.sin(a * 3 + seed) * t)
  }
  const rings = 7
  const around = 26
  const at = []
  const index = []
  for (let i = 0; i <= rings; i++)
    for (let j = 0; j <= around; j++) {
      const a = (j / around) * Math.PI * 2
      const r = i / rings
      at.push(x + Math.cos(a) * r * wide, height(r, a) - 0.4, z + Math.sin(a) * r * wide * 0.6)
      if (i && j) {
        const k = i * (around + 1) + j
        index.push(k, k - 1, k - around - 1, k - 1, k - around - 2, k - around - 1)
      }
    }
  const body = new BufferGeometry()
  body.setAttribute('position', new BufferAttribute(new Float32Array(at), 3))
  body.setIndex(index)
  body.computeVertexNormals()
  parts.push(dye(body, 0.62))
  for (let i = 0; i < many; i++) {
    // Only the side that can be seen gets trees.
    const a = hash(i, seed) * Math.PI
    const r = flat + (0.02 + 0.98 * hash(i, seed + 3)) * (1 - flat)
    const s = 2.6 + hash(i, seed + 5) * 2.6
    parts.push(dye(new ConeGeometry(s * 0.42, s * 1.9, 5).translate(x + Math.cos(a) * r * wide, height(r, a) + s * 0.6, z + Math.sin(a) * r * wide * 0.6), 0.5 + 0.4 * hash(i, seed + 7)))
  }
  return parts
}
const airship = () => {
  const outline = [[0, -13], [1.1, -12.4], [2.4, -10.4], [3.5, -7], [4, -2.5], [4, 2], [3.5, 6], [2.5, 9.4], [1.2, 11.7], [0, 12.4]]
  const hull = new LatheGeometry(outline.map(([x, y]) => new Vector2(x, y)), 20).rotateZ(-Math.PI / 2)
  const parts = [dye(hull, '#f7eddc')]
  const { position, color } = parts[0].attributes
  for (let i = 0; i < position.count; i++) {
    const [x, y] = [position.getX(i), position.getY(i)]
    if (Math.abs(y) < 0.9 || x > 9.5) tone.set(Math.abs(y) < 0.35 ? '#ffc94a' : '#c9443a').toArray(color.array, i * 3)
  }
  for (let i = 0; i < 4; i++) parts.push(dye(new ConeGeometry(2.6, 5.4, 4).scale(1, 1, 0.12).rotateZ(Math.PI / 2 - 0.3).translate(-9.6, 2.9, 0).rotateX((i * Math.PI) / 2), '#c9443a'))
  parts.push(dye(new SphereGeometry(1, 10, 6).scale(3.4, 0.9, 0.9).translate(1.5, -4.5, 0), '#5b3c2c'))
  for (let i = 0; i < 5; i++) for (const z of [-0.86, 0.86]) parts.push(dye(new SphereGeometry(0.34, 6, 5).translate(-0.6 + i, -4.35, z), '#ffd28a', 1))
  parts.push(dye(new SphereGeometry(0.4, 6, 5).translate(12.6, 0, 0), '#fff2cc', 1), dye(new SphereGeometry(0.35, 6, 5).translate(-13.2, 0, 0), '#ff5a48', 1))
  return parts
}

export class Horizon {
  constructor({ scene, look, shape, calm }) {
    Object.assign(this, { scene, look, shape, calm })
    this.clock = 0
    this.materials = []
    this.groups = {}
    this.trash = []
    this.show = Object.fromEntries(names.map((n) => [n, 0]))
    this.stage = -1
  }
  // The economical level never sees any of this, so it is only made when a better one is chosen.
  build() {
    const { look, shape } = this
    const make = (parts, fade) => {
      const g = mergeGeometries(parts)
      parts.forEach((p) => p.dispose())
      this.trash.push(g)
      const m = new Mesh(g, this.paint(look, fade))
      m.frustumCulled = false
      m.renderOrder = -8
      return m
    }
    const turned = (name) => shape[name].clone()
    const castle = make([...mound(0, 0, 62, 44, 0.24, 1, 190), dye(turned('burg'))], [-26, -8])
    const village = make([...mound(0, -4, 78, 26, 0.24, 5, 150), dye(turned('dorf'))], [-15, -3])
    // The line crosses the valley between two hills.
    const viaduct = make([dye(turned('viadukt')), ...mound(-72, -4, 58, 40, 0.04, 9, 130).map((g) => g.translate(0, 13, 0)), ...mound(76, -4, 62, 40, 0.04, 14, 130).map((g) => g.translate(0, 15, 0))], [-15, -5])
    this.train = make([dye(turned('zug'))], [-99, -98])
    this.train.position.set(0, 0.35, 0)
    viaduct.add(this.train)
    const ship = make(airship(), [-99, -98])
    this.steam = this.makeSteam(look)
    viaduct.add(this.steam)
    for (const [name, m] of [['castle', castle], ['village', village], ['viaduct', viaduct], ['airship', ship]]) {
      const g = (this.groups[name] = new Group())
      g.add(m)
      g.visible = false
    }
  }
  paint(look, fade) {
    const material = free(look, {
      transparent: true,
      uniforms: { uFog0: { value: new Vector4(fade[0], fade[1], 0, 1) } },
      vertexShader: `attribute vec3 color; attribute float glow; uniform vec3 uEye; varying vec3 at, n, dye0; varying vec2 more0;
        void main() {
          vec4 p = modelMatrix * vec4(position, 1.0);
          at = p.xyz - uEye; n = mat3(modelMatrix) * normal; dye0 = color; more0 = vec2(glow, position.y);
          gl_Position = projectionMatrix * viewMatrix * p;
        }`,
      fragmentShader: lights + `varying vec3 at, n, dye0; varying vec2 more0; uniform vec4 uFog0; uniform vec3 uHill;
        void main() {
          vec3 d = normalize(at);
          bool green = dye0.r < 0.0;
          vec3 c = lightOn(normalize(n), green ? uHill * -dye0.r : dye0) * (green ? 0.8 : 0.95);
          // Windows shine as soon as it gets dark.
          float dusk = smoothstep(0.1, 0.8, uAir.z);
          c = mix(c, vec3(1.0, 0.62, 0.25) * (0.35 + 2.6 * dusk), more0.x > 0.05 ? 0.25 + 0.75 * dusk : 0.0);
          vec3 low = skyBase(normalize(vec3(d.x, 0.0, d.z)));
          float toSun = max(dot(d, uSunDir), 0.0);
          vec3 cool = mix(uSkyTop, uSkyMid, 0.6);
          float deep = smoothstep(uFog0.y + 9.0, uFog0.x, more0.y);
          c = mix(c, mix(low, cool, 0.55 - 0.45 * toSun), 0.12 * (more0.x > 0.05 ? 1.0 - dusk : 1.0));
          c = mix(c, low * 1.05 + uSunColor * 0.02, deep * 0.85);
          float a = smoothstep(uFog0.x, uFog0.y, more0.y) * uFog0.w;
          if (a < 0.01) discard;
          gl_FragColor = vec4(c, a);
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
        }`,
    })
    material.uniforms.uHill = { value: look.now.hill }
    this.materials.push(material)
    return material
  }
  // White steam trails behind the engine.
  makeSteam(look) {
    const g = plate()
    g.instanceCount = 14
    const mesh = new Mesh(
      g,
      free(look, {
        ...mixed,
        uniforms: { uTrain: { value: new Vector4() } },
        vertexShader: `uniform vec4 uTrain; varying vec3 q0;
          void main() {
            // uTrain: place, way since the start, strength
            float k = float(gl_InstanceID) + fract(uTrain.y * 0.4), age = k / 14.0;
            vec4 mvPosition = modelViewMatrix * vec4(uTrain.x - 1.9 - k * 2.5, 4.4 + age * 6.5 + sin(k * 2.1 - uTrain.y * 0.84) * 0.5 * age, 0.0, 1.0);
            mvPosition.xy += position.xy * (0.9 + age * 3.4);
            q0 = vec3(position.xy, (1.0 - age) * smoothstep(0.0, 0.08, age) * uTrain.z);
            gl_Position = projectionMatrix * mvPosition;
          }`,
        fragmentShader: `varying vec3 q0;
          void main() {
            float r = dot(q0.xy, q0.xy);
            float a = (1.0 - r) * (1.0 - r) * step(r, 1.0) * q0.z * 0.75;
            vec3 c = uSkyLow * 0.85 + uSunColor * (0.1 + 0.05 * q0.y);
            gl_FragColor = vec4(c * a, a);
            #include <tonemapping_fragment>
            #include <colorspace_fragment>
          }`,
      }),
    )
    mesh.frustumCulled = false
    mesh.renderOrder = -7
    this.trash.push(g, mesh.material)
    return mesh
  }
  // part = how far the stage has been run, 0 to 1
  frame(dt, camera, part, snap) {
    const stage = this.look.stage
    const { groups, show } = this
    this.clock += dt * (this.calm ? 0.3 : 1)
    if (!this.level) return
    for (const name of names) {
      const goal = places[stage][name]
      // A piece that has to move first disappears where it was.
      const at = (this[name] ??= { stage: -1 })
      const right = at.stage === stage
      if (!right && (snap || show[name] < 0.02)) at.stage = stage
      show[name] = snap ? (goal ? 1 : 0) : Math.min(1, Math.max(0, show[name] + (goal && right ? dt : -dt) / 1.2))
      const spot = places[at.stage]?.[name]
      const g = groups[name]
      g.visible = !!spot && show[name] > 0.01
      if (!g.visible) continue
      const [angle, far, near, y, size] = spot
      const a = (angle * Math.PI) / 180 + this.look.u.uBend.value.x * 90
      const way = far + (near - far) * (at.stage === stage ? part : 1)
      const drift = name === 'airship' ? Math.sin(this.clock * 0.03 + 0.6) * 34 : 0
      g.position.set(camera.position.x * 0.8 + Math.sin(a) * way + drift, y + (name === 'airship' ? Math.sin(this.clock * 0.4) * 0.8 : 0), camera.position.z - Math.cos(a) * way)
      g.scale.setScalar(size)
      // It turns round slowly where its way ends.
      if (name === 'airship') g.rotation.set(0, Math.PI / 2 - (Math.PI / 2 - 0.35) * Math.sin((Math.PI / 2) * Math.max(-1, Math.min(1, Math.cos(this.clock * 0.03 + 0.6) * 4))), 0.03)
      g.children[0].material.uniforms.uFog0.value.w = show[name]
    }
    if (groups.viaduct.visible) {
      const round = 34
      const t = (this.clock + 14) % round
      const x = -78 + t * 6.4
      this.train.visible = this.steam.visible = x < 104
      this.train.position.x = x
      this.train.material.uniforms.uFog0.value.w = show.viaduct
      this.steam.material.uniforms.uTrain.value.set(x, this.clock * 6.4 * 0.4, show.viaduct * (this.level > 1 ? 1 : 0), 0)
    }
  }
  quality(level) {
    this.level = level
    if (level && !this.train) this.build()
    // Whatever is not in the scene gets no shaders.
    for (const g of Object.values(this.groups)) {
      if (level) this.scene.add(g)
      else this.scene.remove(g), (g.visible = false)
    }
  }
  dispose() {
    this.trash.forEach((t) => t.dispose())
    this.materials.forEach((m) => m.dispose())
  }
}
