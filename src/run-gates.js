import { CanvasTexture, Color, DoubleSide, Group, InstancedMesh, Mesh, Object3D, PlaneGeometry, SRGBColorSpace } from 'three'
import { LANE } from './run-course'
import { mixed } from './run-particles'
import { inside } from './run-portal'
import { AHEAD } from './run-row'
import { flat, free, shiny } from './run-surface'

export const laneColors = ['#0fa88a', '#7a56e0', '#c9500f']
const tints = laneColors.map((c) => new Color(c))
const good = new Color('#3fe0a5')
const bad = new Color('#ff6d6d')
const plain = new Color('#ffffff')
const paler = tints.map((c) => c.clone().lerp(plain, 0.12))
const dummy = new Object3D()
const HEIGHT = 2.62
const WAY = 26

function drawSign(c, text, letter, color) {
  const x = c.getContext('2d')
  // A reused sign keeps its transform. Set it absolutely, including on retries.
  x.setTransform(c.width / 384, 0, 0, c.height / 226, 0, 0)
  x.clearRect(0, 0, 384, 226)
  x.fillStyle = color
  x.beginPath()
  x.roundRect(0, 0, 384, 226, 30)
  x.fill()
  x.fillStyle = '#ffffff'
  x.beginPath()
  x.roundRect(11, 11, 362, 204, 22)
  x.fill()
  x.fillStyle = color
  x.beginPath()
  x.roundRect(152, -20, 80, 66, 18)
  x.fill()
  x.textAlign = 'center'
  x.textBaseline = 'middle'
  x.fillStyle = '#fff'
  x.font = '900 34px "Nunito", sans-serif'
  x.fillText(letter, 192, 24)
  x.fillStyle = '#0c2036'
  let size = 66
  let rows = []
  const fits = () => {
    x.font = '900 ' + size + 'px "Nunito", sans-serif'
    rows = ['']
    for (const word of text.split(' ')) {
      const parts = word.split('\u00ad')
      parts.forEach((part, i) => {
        const line = rows.at(-1)
        const joined = line + (line && !i ? ' ' : '') + part
        const dash = i < parts.length - 1 ? '-' : ''
        if (!line || x.measureText(joined + dash).width <= 336) rows[rows.length - 1] = joined
        else {
          if (i) rows[rows.length - 1] += '-'
          rows.push(part)
        }
      })
    }
    return rows.length * size * 1.02 <= 160 && rows.every((r) => x.measureText(r).width <= 340)
  }
  while (!fits() && size > 24) size -= 3
  rows.forEach((row, i) => x.fillText(row, 192, 129 + (i - (rows.length - 1) / 2) * size * 1.02))
}
function sheet() {
  const c = document.createElement('canvas')
  c.width = 576
  c.height = 339
  const t = new CanvasTexture(c)
  t.colorSpace = SRGBColorSpace
  t.anisotropy = 8
  return t
}

// Question gates: three portals of light, one for each answer. A track of arrows leads into them.
export class Gates {
  constructor(ctx) {
    Object.assign(this, { look: ctx.look, scene: ctx.scene, calm: ctx.calm })
    this.frames = new InstancedMesh(
      ctx.shape.tor,
      shiny(ctx.look, { roughness: 0.35 }, [0.12, 0.4, 1.3, 0.1], [0, 0.24, 0, 0.45]),
      12,
    )
    for (let i = 0; i < 12; i++) this.frames.setColorAt(i, plain)
    this.frames.frustumCulled = false
    this.frames.castShadow = true
    this.signShape = new PlaneGeometry(2.04, 1.2)
    this.wall = new PlaneGeometry(LANE * 3, HEIGHT).translate(0, HEIGHT / 2, 0)
    this.floor = new PlaneGeometry(LANE * 3, WAY, 1, 14).rotateX(-Math.PI / 2)
    this.gates = new Map()
    this.power = { value: 1 }
    this.scene.add(this.frames)
    // Gates that are not in use. The first ones are made at the start, so nothing has to be built while Fino runs.
    this.spare = []
    for (let i = 0; i < 2; i++) this.spare.push(this.make())
    // Signs that still have to be written: one per picture, long before they can be read
    this.blank = []
  }
  attach(course) {
    this.course = course
    for (const g of this.gates.values()) this.drop(g)
    this.gates.clear()
  }
  add(gate) {
    const g = this.spare.pop() || this.make()
    this.fit(g)
    g.gone = undefined
    g.group.visible = true
    g.group.position.z = -gate.z
    g.signs.forEach((sign, i) => {
      sign.visible = false
      this.blank.push({ g, gate, sign, i })
    })
    this.gates.set(gate, g)
    return g
  }
  write({ sign, gate, i }) {
    const { map } = sign.material
    drawSign(map.image, gate.options[i], 'ABC'[i], laneColors[i])
    map.needsUpdate = true
    sign.visible = true
  }
  make() {
    const { look, scene } = this
    const group = new Group()
    const u = {
      uLane: { value: tints },
      // brightness, lane of Fino, seconds since he went through (or -1), height reached while rising
      uNear: { value: 0 },
      uHere: { value: 0 },
      uGone: { value: -1 },
      uHit: { value: 0 },
      uWin: { value: good },
      uPower: this.power,
    }
    const signs = laneColors.map((_, i) => {
      const sign = new Mesh(this.signShape, flat(look, { map: sheet(), transparent: true }, { name: 'sign' }))
      sign.position.set((i - 1) * LANE, 3.27, 0.185)
      sign.renderOrder = 4
      group.add(sign)
      return sign
    })
    const lanes = `uniform vec3 uLane[3]; uniform float uNear, uHere, uGone, uHit, uPower; uniform vec3 uWin;
      varying vec2 at; varying vec3 spot;
      vec3 laneColor(float n) { return n < 0.5 ? uLane[0] : n < 1.5 ? uLane[1] : uLane[2]; }`
    const wall = free(look, {
      ...mixed,
      side: DoubleSide,
      uniforms: u,
      vertexShader: `varying vec2 at; varying vec3 spot;
        void main() { at = position.xy; vec4 w = modelMatrix * vec4(position, 1.0); spot = w.xyz; vec4 mvPosition = viewMatrix * w;
        #include <bend>
        gl_Position = projectionMatrix * mvPosition; }`,
      defines: { WORLD: 1 },
      fragmentShader: `${lanes}
        #if WORLD
        ${inside}
        #endif
        void main() {
          float n = clamp(floor(at.x / ${LANE.toFixed(1)} + 1.5), 0.0, 2.0);
          float x = at.x - (n - 1.0) * ${LANE.toFixed(1)};
          if (abs(x) > 0.91) discard;
          float rim = min(min(0.91 - abs(x), at.y + 0.02), ${HEIGHT.toFixed(2)} - at.y);
          float a = noise2(vec2(x * 1.9 + n * 7.0, at.y * 1.5 - uTime * 0.9));
          float b = noise2(vec2(x * 3.1 - uTime * 0.35, at.y * 2.6 - uTime * 1.5) + a * 1.6);
          float vein = pow(1.0 - abs(b * 2.0 - 1.0), 9.0);
          float line = 0.5 + 0.5 * sin(at.y * 42.0 - uTime * 3.0);
          float mine = 1.0 - smoothstep(0.4, 1.1, abs(uHere - n));
          vec3 c = laneColor(n);
          float light = exp(-rim * 9.0) * 2.2 + vein * 0.9 + 0.12 + line * 0.05;
          light *= 0.55 + 0.75 * mine;
          float cover = 0.10 + 0.10 * mine;
          vec3 back = c;
          #if WORLD
            // Another place behind the opening. Right in front of him it clears, so that he sees where he lands.
            float away = uEye.z - spot.z;
            back = inside(n, vec2(x, at.y), uEye.x - (n - 1.0) * ${LANE.toFixed(1)}, away);
            back *= mix(0.5, 0.95, uSky.w - uAir.z * 0.45) * (0.8 + 0.25 * mine);
            cover = mix(0.5, 0.97, smoothstep(5.0, 12.0, away));
            light = exp(-rim * 11.0) * 1.7 + exp(-rim * 4.0) * (0.12 + 0.6 * vein) + 0.05 * vein * mine;
            light *= 0.6 + 0.7 * mine;
            // The opening is as thick as the frame.
            back *= 0.45 + 0.55 * smoothstep(0.0, 0.2, rim);
            back = inAir(back, spot);
          #endif
          float rest0 = 1.0;
          if (uGone >= 0.0) {
            // The curtain bursts where Fino went through, the others go out.
            bool hit = abs(n - uHit) < 0.5;
            float r = length(vec2(x, at.y - 1.0)), wave = uGone * 5.5;
            c = mix(c, uWin, hit ? 1.0 : 0.0);
            #if WORLD
              // It breaks like glass: splinters light up and go out one after the other, from the middle to the frame.
              vec2 g = vec2(x, at.y) * 3.4, id0 = floor(g), best = id0;
              float d1 = 9.0, d2 = 9.0;
              for (int i = 0; i < 9; i++) {
                vec2 id = id0 + vec2(float(i % 3) - 1.0, float(i / 3) - 1.0);
                float d = length(id + 0.2 + 0.6 * vec2(hash21(id), hash21(id + 7.0)) - g);
                if (d < d1) { d2 = d1; d1 = d; best = id; } else d2 = min(d2, d);
              }
              float when = length((best + 0.5) / 3.4 - vec2(0.0, 1.0)) * (hit ? 0.045 : 0.09) + hash21(best + 3.0) * 0.05;
              float life = clamp((uGone - when) * 14.0, 0.0, 1.0), crack = smoothstep(0.1, 0.0, d2 - d1);
              float stay = (1.0 - life) * step(d1, 0.95 - life * 0.9);
              back = mix(back, hit ? c * 0.8 : back, 0.7);
              light = (crack * 1.3 + 0.35 * smoothstep(0.0, 0.4, life) + 0.1) * stay * (hit ? 1.6 : 0.7);
              cover *= stay * (hit ? 0.5 : 0.8) * exp(-uGone * 3.0);
              rest0 = 0.0;
            #endif
            float rest = (hit ? smoothstep(wave - 0.1, wave + 0.35, r) : 1.0) * exp(-uGone * 8.0);
            if (rest0 > 0.5) light = light * rest + (hit ? smoothstep(0.3, 0.0, abs(r - wave)) * 5.0 * exp(-uGone * 4.5) : 0.0);
            if (rest0 > 0.5) cover *= rest;
            // Without its frame it must not end in straight lines.
            float soft = mix(1.0, smoothstep(0.0, 0.45, rim), min(uGone * 12.0, 1.0));
            light *= soft;
            cover *= soft;
          }
          // It goes out on its way from Fino to the camera, otherwise it hides him like a coloured pane.
          float near = uNear * smoothstep(2.5, 6.0, uEye.z - spot.z);
          float air0 = exp(-max(length(spot - uEye) - 9.0, 0.0) * uAir.x * 1.2) * near;
          #if WORLD
            gl_FragColor = vec4(c * light * 1.5 * uPower * air0 + back * cover * near, cover * near);
          #else
            gl_FragColor = vec4((c * light * 1.5 * uPower + c * cover) * air0, cover * air0);
          #endif
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
        }`,
    })
    const floor = free(look, {
      ...mixed,
      uniforms: u,
      vertexShader: `varying vec2 at; varying vec3 spot;
        void main() { at = position.xz; vec4 w = modelMatrix * vec4(position, 1.0); spot = w.xyz; vec4 mvPosition = viewMatrix * w;
        #include <bend>
        gl_Position = projectionMatrix * mvPosition; }`,
      fragmentShader: `${lanes}
        void main() {
          float n = clamp(floor(at.x / ${LANE.toFixed(1)} + 1.5), 0.0, 2.0);
          float x = abs(at.x - (n - 1.0) * ${LANE.toFixed(1)});
          if (x > 1.07) discard;
          float along = 0.5 - at.y / ${WAY.toFixed(1)};
          float mine = 1.0 - smoothstep(0.4, 1.1, abs(uHere - n));
          float arrow = fract(at.y * 0.36 - x * 0.42 + 1.0 + uTime * 1.7);
          float chevron = smoothstep(0.0, 0.08, arrow) * smoothstep(0.42, 0.3, arrow) * smoothstep(0.98, 0.86, x);
          float edge = smoothstep(0.1, 0.0, abs(x - 0.99));
          vec3 c = laneColor(n);
          // Blue wet stones shining through turn orange into red, the colour of a wrong answer: more yellow, and it covers more.
          float warm = 0.0;
          #ifndef LEAN
            warm = step(1.5, n);
            c.g += 0.07 * warm;
          #endif
          float fade = smoothstep(0.0, 0.3, along) * smoothstep(0.0, 0.05, 1.0 - along) * uNear * exp(-max(length(spot - uEye) - 9.0, 0.0) * uAir.x);
          fade *= uGone >= 0.0 ? exp(-uGone * 5.0) : 1.0;
          float a = (0.2 + 0.12 * warm * (1.0 - mine) + 0.18 * mine + chevron * (0.1 + 0.22 * mine)) * fade;
          float light = (edge * (0.6 + 1.3 * mine) + chevron * mine * 0.6) * fade * (0.55 + 0.45 * smoothstep(1.0, 0.1, along) );
          float cover = min(a * (0.85 + 0.65 * warm), 0.9);
          gl_FragColor = vec4(c * (max(a * 0.95, cover) + light * uPower * 0.7), cover);
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
        }`,
    })
    const curtain = new Mesh(this.wall, wall)
    curtain.renderOrder = 3
    const way = new Mesh(this.floor, floor)
    way.position.set(0, 0.035, WAY / 2 + 0.2)
    way.renderOrder = 1
    group.add(curtain, way)
    group.visible = false
    scene.add(group)
    return { group, curtain, way, u, signs, wall, trash: [...signs.flatMap((s) => [s.material.map, s.material]), wall, floor] }
  }
  drop(g) {
    g.group.visible = false
    this.blank = this.blank.filter((b) => b.g !== g)
    this.spare.push(g)
  }
  frame(dt, resting) {
    const c = this.course
    const { z } = c
    let n = 0
    for (const gate of c.gates) {
      if (gate.z < z - 14 || gate.z > z + AHEAD) continue
      const g = this.gates.get(gate) || this.add(gate)
      const { u } = g
      // They rise out of the ground in front of Fino and fly up and away once he is through, so that they never cover him.
      if (gate.done) {
        g.gone = (g.gone ?? 0) + dt
        if (resting) gate.age = (gate.age || 0) + dt
      }
      const up = gate.done ? Math.max(0, z - gate.z - 0.3) * 3.5 + Math.max(0, (gate.age || 0) - 0.15) * 14 : 0
      const far = this.calm ? 1 : Math.min(1, Math.max(0, (z + 112 - gate.z) / 26))
      u.uNear.value = Math.min(1, Math.max(0, (z + 78 - gate.z) / 26))
      u.uHere.value = c.x / LANE + 1
      u.uGone.value = gate.done ? g.gone : -1
      u.uHit.value = gate.chosen ?? 1
      u.uWin.value = gate.chosen === gate.right ? good : bad
      g.curtain.visible = !gate.done || (g.gone < 0.6 && !(gate.age > 0.3))
      for (let i = 0; i < 3; i++) {
        const k = Math.min(1, Math.max(0, far * 1.5 - i * 0.25))
        const rise = 1 + 2.4 * (k - 1) ** 3 + 1.4 * (k - 1) ** 2
        const y = up - (1 - rise) * 5.4
        g.group.children[i].position.y = 3.27 + y
        if (n >= 12) continue
        dummy.position.set((i - 1) * LANE, y, -gate.z)
        dummy.updateMatrix()
        this.frames.setMatrixAt(n, dummy.matrix)
        this.frames.setColorAt(n++, gate.done ? (i === gate.right ? good : i === gate.chosen ? bad : plain) : paler[i])
      }
    }
    for (const [gate, g] of this.gates)
      if (gate.z < z - 14) {
        this.drop(g)
        this.gates.delete(gate)
      }
    // Far away one sign per picture is enough, close by all of them are needed at once.
    do {
      const next = this.blank.shift()
      if (next) this.write(next)
    } while (this.blank.length && this.blank[0].gate.z < z + 80)
    this.frames.count = n
    if (n) this.frames.instanceMatrix.needsUpdate = this.frames.instanceColor.needsUpdate = true
  }
  // Without the bright colour range of the higher levels, light adds up faster.
  quality(level) {
    this.power.value = level ? 1 : 0.2
    this.frames.castShadow = level > 0
    this.level = level
    for (const g of [...this.spare, ...this.gates.values()]) this.fit(g)
  }
  fit({ wall }) {
    const world = this.level > 1 ? 1 : 0
    if (wall.defines.WORLD === world) return
    wall.defines.WORLD = world
    wall.needsUpdate = true
  }
  dispose() {
    for (const g of [...this.spare, ...this.gates.values()]) {
      this.scene.remove(g.group)
      g.trash.forEach((t) => t.dispose())
    }
    this.gates.clear()
    for (const t of [this.frames, this.frames.material, this.signShape, this.wall, this.floor]) t.dispose()
  }
}
