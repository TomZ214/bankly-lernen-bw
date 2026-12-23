import { AddEquation, BackSide, BufferAttribute, Color, CustomBlending, Curve, DstColorFactor, ExtrudeGeometry, InstancedMesh, LatheGeometry, Object3D, OneFactor, PlaneGeometry, Shape, SphereGeometry, TorusGeometry, TubeGeometry, Vector2, Vector3 } from 'three'
import { mergeGeometries, toCreasedNormals } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import { LANE } from './run-course'
import { around, fallen } from './run-glass'
import { mixed } from './run-particles'
import { free, solid } from './run-surface'

export const powerColors = { shield: new Color('#1f6bff'), magnet: new Color('#ff3b45'), double: new Color('#8a4dff'), heart: new Color('#ff4f8e') }
const RADIUS = 0.82
const MANY = 6

// ---- The four pieces: gold with enamel, made of outlines ----
const GOLD = ['#ffc75c', 0.17, 1, 0]
const PALE = ['#fff0c8', 0.2, 0.85, 0.06]
const BLUE = ['#0f4fe0', 0.14, 0, 0.05]
const RED = ['#e3121f', 0.14, 0, 0.04]
const VIOLET = ['#5a22d8', 0.14, 0, 0.05]
const RUBY = ['#f0104e', 0.1, 0, 0.09]
const WHITE = ['#f4f6fb', 0.18, 0.75, 0.05]

// Gives a part its colour and what it is made of: roughness, metal, glow
function dress(geometry, [colour, rough, metal, glow]) {
  let g = geometry.index ? geometry.toNonIndexed() : geometry
  g.deleteAttribute('uv')
  g.deleteAttribute('normal')
  g = toCreasedNormals(g, 0.7)
  const n = g.attributes.position.count
  const c = new Color(colour)
  const paint = new Float32Array(n * 3)
  const mat = new Float32Array(n * 4)
  for (let i = 0; i < n; i++) c.toArray(paint, i * 3), mat.set([rough, metal, glow, 0], i * 4)
  g.setAttribute('color', new BufferAttribute(paint, 3))
  g.setAttribute('_mat', new BufferAttribute(mat, 4))
  return g
}
// Outline with a rounded border, "z" is the middle of its thickness
function plate(points, deep, round, z = 0, hole, steps = 4) {
  const shape = new Shape(points)
  if (hole) shape.holes.push(new Shape(hole))
  return new ExtrudeGeometry(shape, { depth: deep, bevelThickness: round, bevelSize: round, bevelOffset: -round, bevelSegments: steps, curveSegments: 6 }).translate(0, 0, z - deep / 2)
}
// Line of even width along points, with sharp corners
function stroke(points, wide) {
  const [left, right] = [[], []]
  points.forEach(([x, y], i) => {
    const [a, b] = [points[Math.max(0, i - 1)], points[Math.min(points.length - 1, i + 1)]]
    const way = (p, q) => new Vector2(q[0] - p[0], q[1] - p[1]).normalize()
    const one = i ? way(a, [x, y]) : way([x, y], b)
    const two = i < points.length - 1 ? way([x, y], b) : one
    const n = new Vector2(-(one.y + two.y), one.x + two.x).normalize()
    const far = wide / 2 / Math.max(0.35, n.dot(new Vector2(-one.y, one.x)))
    left.push(new Vector2(x + n.x * far, y + n.y * far))
    right.unshift(new Vector2(x - n.x * far, y - n.y * far))
  })
  return [...left, ...right]
}
const ring = (f, n = 72) => Array.from({ length: n }, (_, i) => f((i / n) * Math.PI * 2))
const scaled = (points, k, y = 0) => points.map((p) => new Vector2(p.x * k, (p.y - y) * k + y))

function shieldPiece() {
  const half = []
  for (let i = 0; i <= 8; i++) half.push(new Vector2(0.46 * (i / 8), 0.44 + 0.07 * (1 - Math.sin(((i / 8) * Math.PI) / 2)) - 0.03 * Math.sin((i / 8) * Math.PI)))
  for (let i = 1; i <= 18; i++) {
    const t = i / 18
    half.push(new Vector2(0.46 * Math.sqrt(1 - t ** 2.6) * (1 - 0.06 * Math.sin(t * Math.PI)), 0.44 - 1.04 * t ** 1.15))
  }
  const all = [...half, ...half.slice(1, -1).reverse().map((p) => new Vector2(-p.x, p.y))].reverse()
  return [
    dress(plate(all, 0.1, 0.05, 0, scaled(all, 0.76)), GOLD),
    dress(plate(scaled(all, 0.8), 0.07, 0.035), BLUE),
    dress(plate(stroke([[-0.2, 0.02], [-0.06, -0.15], [0.21, 0.2]], 0.12).reverse(), 0.17, 0.03), PALE),
  ]
}
class Bow extends Curve {
  getPoint(t, to = new Vector3()) {
    // Two legs and half a circle between them
    const [leg, r] = [0.36, 0.3]
    const all = leg * 2 + Math.PI * r
    const s = t * all
    if (s < leg) return to.set(-r, leg - 0.12 - s, 0)
    if (s > all - leg) return to.set(r, -0.12 + s - (all - leg), 0)
    const a = Math.PI + (s - leg) / r
    return to.set(Math.cos(a) * r, Math.sin(a) * r - 0.12, 0)
  }
}
function magnetPiece() {
  const parts = [dress(new TubeGeometry(new Bow(), 56, 0.145, 22), RED)]
  const tip = new LatheGeometry([[0, 0.23], [0.09, 0.225], [0.125, 0.2], [0.145, 0.165], [0.15, 0.1], [0.15, 0]].reverse().map(([x, y]) => new Vector2(x, y)), 26)
  for (const x of [-0.3, 0.3]) {
    parts.push(dress(tip.clone().translate(x, 0.24, 0), WHITE))
    parts.push(dress(new TorusGeometry(0.148, 0.032, 10, 30).rotateX(Math.PI / 2).translate(x, 0.235, 0), GOLD))
  }
  return parts
}
function doublePiece() {
  const lathe = (points) => new LatheGeometry(points.map(([x, y]) => new Vector2(x, y)), 64).rotateX(Math.PI / 2)
  const two = []
  for (let i = 0; i <= 14; i++) {
    const a = ((165 - i * 14.6) * Math.PI) / 180
    two.push([0.15 + Math.cos(a) * 0.115, 0.1 + Math.sin(a) * 0.115])
  }
  two.push([0.05, -0.17])
  const parts = [
    dress(lathe([[0.4, -0.07], [0.44, -0.1], [0.5, -0.1], [0.54, -0.06], [0.55, 0], [0.54, 0.06], [0.5, 0.1], [0.44, 0.1], [0.4, 0.07]]), GOLD),
    dress(lathe([[0, -0.075], [0.42, -0.05], [0.42, 0.05], [0.3, 0.068], [0.15, 0.078], [0, 0.082]]), VIOLET),
    dress(plate(stroke(two, 0.085).reverse(), 0.17, 0.022, 0.03), PALE),
    dress(plate(stroke([[0.012, -0.19], [0.285, -0.19]], 0.085).reverse(), 0.17, 0.022, 0.03), PALE),
  ]
  for (const a of [Math.PI / 4, -Math.PI / 4]) {
    const [x, y] = [Math.cos(a) * 0.115, Math.sin(a) * 0.115]
    parts.push(dress(plate(stroke([[-0.17 - x, -0.05 - y], [-0.17 + x, -0.05 + y]], 0.08).reverse(), 0.17, 0.022, 0.03), PALE))
  }
  return parts
}
function heartPiece() {
  const outline = ring((t) => new Vector2(16 * Math.sin(t) ** 3, 13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t) + 2.5).multiplyScalar(0.0325), 90).reverse()
  return [dress(plate(outline, 0.1, 0.045, 0, scaled(outline, 0.8, 0.03)), GOLD), dress(plate(scaled(outline, 0.9, 0.03), 0.02, 0.17, 0, undefined, 9), RUBY)]
}
export const pieces = () => Object.fromEntries(Object.entries({ shield: shieldPiece, magnet: magnetPiece, double: doublePiece, heart: heartPiece }).map(([name, make]) => [name, mergeGeometries(make())]))

// Gold and enamel see the street around them, see streetAround() in run-glass.js.
export const mirrored = /* glsl */ `
#ifndef LEAN
  vec3 way9 = normalize(vWorld - uEye);
  float face9 = clamp(-dot(way9, worldNormal), 0.0, 1.0), slant9 = pow(1.0 - face9, 5.0);
  vec3 back9 = reflect(way9, worldNormal), street9 = streetAround(vWorld, back9, roughnessFactor * 0.8);
  // Hollows see less of it.
  street9 *= hollow9;
  street9 += sunIn(back9, 0.35) * 0.6;
  outgoingLight += mix(street9 * (0.05 + 0.6 * slant9), street9 * mix(diffuseColor.rgb, vec3(1.0), slant9 * 0.7) * 1.05 - reflectedLight.indirectSpecular * 0.85, metalnessFactor);
#endif
`
export const jewelled = (look) =>
  solid(look, { vertexColors: true }, {
    name: 'juwel',
    mats: true,
    head: 'varying vec3 vPiece, vSide, vUp;',
    move: `vPiece = position; vSide = normalize((place * vec4(1.0, 0.0, 0.0, 0.0)).xyz); vUp = normalize((place * vec4(0.0, 1.0, 0.0, 0.0)).xyz);`,
    headFragment: 'varying vec3 vPiece, vSide, vUp;' + around,
    // Below the enamel the gold is engraved with fine waves. They lie deeper, so they shift when it turns.
    color: `
      #ifndef LEAN
        if (vMat.y < 0.5) {
          vec3 eye9 = normalize(uEye - vWorld);
          vec2 p9 = vPiece.xy - vec2(dot(eye9, vSide), dot(eye9, vUp)) * 0.05;
          float r9 = length(p9), a9 = atan(p9.y, p9.x + 0.0001), fine9 = smoothstep(0.02, 0.006, fwidth(r9));
          float cut9 = sin(a9 * 36.0 + sin(r9 * 46.0) * 1.6), gleam9 = pow(0.5 + 0.5 * cos(a9 * 2.0 + dot(eye9, vSide) * 7.0 + 0.6), 3.0);
          diffuseColor.rgb *= 0.72 + 0.62 * smoothstep(0.52, 0.0, r9) + fine9 * (0.16 * cut9 + gleam9 * (0.35 + 0.5 * cut9));
          diffuseColor.rgb += fine9 * gleam9 * max(cut9, 0.0) * 0.06;
        }
      #endif`,
    glow: `float hollow9 = 1.0;
      totalEmissiveRadiance += diffuseColor.rgb * (0.1 + 0.2 * uAir.z);`,
    finish: mirrored,
    uniforms: { uHazy: { value: 0.45 } },
  })

// ---- Balls of thick glass around them ----
const vertexShader = `varying vec3 vPlace, vMid, vTint; varying float vBig;
  void main() {
    mat4 place = modelMatrix * instanceMatrix;
    vMid = place[3].xyz; vBig = length(place[0].xyz); vTint = instanceColor;
    vPlace = (place * vec4(position, 1.0)).xyz;
    vec4 mvPosition = viewMatrix * vec4(vPlace, 1.0);
    #include <bend>
    gl_Position = projectionMatrix * mvPosition;
  }`
const head = `varying vec3 vPlace, vMid, vTint; varying float vBig; ${around}`
const dummy = new Object3D()

// The balls, their light on the street and a ray of light above them that can be seen from afar
export class Jewels {
  constructor(ctx) {
    this.ctx = ctx
    this.trash = []
    const { look, scene } = ctx
    const pool = (geometry, material, order) => {
      const mesh = new InstancedMesh(geometry, material, MANY)
      mesh.setColorAt(0, powerColors.shield)
      mesh.count = 0
      mesh.frustumCulled = false
      mesh.renderOrder = order
      scene.add(mesh)
      this.trash.push(geometry, material, mesh)
      return mesh
    }
    const ball = (this.round = new SphereGeometry(1, 48, 32))
    this.trash.push((this.plain = new SphereGeometry(1, 28, 18)))
    // What the eye sees through the ball: the street upside down, coloured by the glass. The piece stands in front of it.
    this.back = pool(
      ball,
      free(look, {
        side: BackSide,
        vertexShader,
        fragmentShader: `${head}
          void main() {
            roofed = roofAt(vMid);
            vec3 d = normalize(vPlace - cameraPosition), o = (cameraPosition - vMid) / vBig;
            float b = dot(o, d), r2 = clamp(dot(o, o) - b * b, 0.0, 1.0), h = sqrt(1.0 - r2);
            vec3 p = normalize(o - d * (b + h));
            vec3 t1 = refract(d, p, 0.68), p2 = p - 2.0 * dot(p, t1) * t1, t2 = refract(t1, -p2, 1.47);
            if (dot(t2, t2) < 0.01) t2 = reflect(t1, -p2);
            float thick = -dot(p, t1);
            vec3 seen = streetAround(vMid + p2 * vBig, normalize(t2), 0.03);
            vec3 col = seen * mix(vec3(1.0), vTint * 1.3 + 0.1, 0.16 + 0.36 * thick * thick);
            // Light that the piece throws into the glass, and streaks in it
            float m = length(cross(p, t1));
            float veil = noise2(vec2(atan(p2.y, p2.x) * 2.0, uTime * 0.25 + vMid.z)) * noise2(p2.xy * 3.5 - uTime * 0.2);
            col += vTint * (exp(-m * m * 5.0) * 0.34 + veil * 0.45 + m * m * m * 0.5) * (0.6 + 0.5 * uAir.z);
            gl_FragColor = vec4(inAir(col, vMid), 1.0);
            #include <tonemapping_fragment>
            #include <colorspace_fragment>
          }`,
      }),
      0,
    )
    this.front = pool(
      ball,
      free(look, {
        ...mixed,
        vertexShader,
        fragmentShader: `${head}
          void main() {
            roofed = roofAt(vMid);
            vec3 d = normalize(vPlace - cameraPosition), n = normalize(vPlace - vMid);
            float c = clamp(-dot(n, d), 0.0, 1.0), f = 1.0 - c, f2 = f * f, edge = f2 * f2;
            vec3 r = reflect(d, n), hue = thinFilm(0.42 - 0.1 * n.y, c);
            vec3 light = (streetAround(vPlace, r, 0.0) * (0.045 + edge * 0.8) + sunIn(r, 0.2)) * mix(vec3(1.0), hue * 1.5, 0.3);
            // The edge gathers the colour of the glass.
            light += vTint * (f2 * f * 1.15 + edge * 0.5) * (0.6 + 0.4 * n.y);
            vec3 sky = mix(mix(uSkyMid, uSkyLow, 0.5), vec3(1.0), 0.5), l1 = (vec4(-0.72, 0.68, 0.13, 0.0) * viewMatrix).xyz, l2 = (vec4(0.8, -0.5, 0.33, 0.0) * viewMatrix).xyz;
            light += mix(sky, vec3(1.0, 0.75, 0.45), uLamps.w * 0.6) * (window0(r, l1, vec2(0.2, 0.28), 0.03) * 1.9 + window0(r, l2, vec2(0.24, 0.1), 0.12) * 0.35);
            // Specks of gold that glide through the glass
            vec2 g = (n - d * dot(n, d)).xy * 5.0 + vec2(sin(uTime * 0.4 + vMid.z) * 0.5, -uTime * 0.45), id = floor(g);
            float k = hash21(id + floor(vMid.z)), s = length(fract(g) - 0.5 - (vec2(k, fract(k * 17.3)) - 0.5) * 0.7);
            light += vec3(1.0, 0.85, 0.5) * step(0.6, k) * exp(-s * s * 260.0) * 2.2 * pow(max(sin(uTime * (1.2 + k) + k * 50.0), 0.0), 2.0) * smoothstep(0.95, 0.6, f);
            // The sun shines through and gathers on the other side.
            light += (uSunColor * 0.12 + uLamps.w * 0.4) * (vTint + 0.25) * pow(max(dot(n, -uSunDir), 0.0), 14.0) * (1.0 - roofed);
            vec4 a = airTo(vMid);
            gl_FragColor = vec4(light * a.a + a.rgb * edge * 0.6, edge * 0.6);
            #include <tonemapping_fragment>
            #include <colorspace_fragment>
          }`,
      }),
      3,
    )
    this.back.userData.mirror = this.front.userData.mirror = true
    this.floor = pool(
      new PlaneGeometry(4.6, 6.4).rotateX(-Math.PI / 2).translate(0, 0, 0.9),
      free(look, {
        transparent: true,
        depthWrite: false,
        blending: CustomBlending,
        blendEquation: AddEquation,
        blendSrc: DstColorFactor,
        blendDst: OneFactor,
        polygonOffset: true,
        polygonOffsetFactor: -2,
        polygonOffsetUnits: -2,
        vertexShader,
        fragmentShader: `varying vec3 vPlace, vMid, vTint; varying float vBig; ${fallen}
          void main() {
            vec2 g = vPlace.xz - vMid.xz;
            vec2 far = smoothstep(vec2(2.3, 3.2), vec2(1.5, 2.1), abs(g - vec2(0.0, 0.9)));
            vec3 mid = vec3(vMid.x, 1.12, vMid.z);
            gl_FragColor = vec4(fallen(vPlace, mid, vec3(0.8), mix(vTint * 2.4, vec3(1.0), 0.12), 0.75 + 0.9 * uAir.z) * far.x * far.y, 1.0);
          }`,
      }),
      1,
    )
    // Far away a slender ray leads the eye to it, close by it has faded.
    this.rays = pool(
      new PlaneGeometry(1.5, 7).translate(0, 4.2, 0),
      free(look, {
        ...mixed,
        vertexShader: `varying vec2 at; varying vec3 vTint, vMid;
          void main() {
            at = vec2(position.x / 0.75, (position.y - 0.7) / 7.0); vTint = instanceColor; vMid = instanceMatrix[3].xyz;
            vec4 mvPosition = viewMatrix * vec4(vMid.x, position.y, vMid.z, 1.0);
            mvPosition.x += position.x;
            #include <bend>
            gl_Position = projectionMatrix * mvPosition;
          }`,
        fragmentShader: `varying vec2 at; varying vec3 vTint, vMid;
          void main() {
            float wide = 0.35 + 0.5 * at.y, x = at.x / wide, up = 1.0 - at.y;
            float beam = exp(-x * x * 5.0) * 0.6 + exp(-x * x * 60.0) * 0.8;
            float ray = 0.55 + 0.75 * noise2(vec2(x * 3.5 + vMid.z, uTime * 0.5)) * noise2(vec2(x * 8.0 - uTime * 0.3, at.y * 2.0 - uTime * 0.6));
            float a = beam * ray * up * up * smoothstep(0.0, 0.12, at.y) * smoothstep(1.0, 0.75, abs(at.x)) * smoothstep(7.0, 22.0, distance(vMid, uEye));
            gl_FragColor = vec4(mix(vTint, vec3(1.0), 0.22) * a * 0.75, 0.0);
            #include <tonemapping_fragment>
            #include <colorspace_fragment>
          }`,
      }),
      3,
    )
    this.all = [this.back, this.front, this.floor, this.rays]
  }
  attach(course) {
    this.course = course
  }
  // The pieces themselves are placed by run-track.js.
  frame(clock) {
    const c = this.course
    let n = 0
    for (const m of c.money) {
      if (!m.power || m.taken !== undefined || m.z < c.z - 8) continue
      if (m.z > c.z + 95 || n >= MANY) break
      dummy.position.set(m.lane * LANE, m.y + 0.15 + Math.sin(clock * 3) * 0.12, -m.z)
      dummy.scale.setScalar(RADIUS * (1 + Math.sin(clock * 4) * 0.012))
      dummy.updateMatrix()
      for (const mesh of [this.back, this.front, this.rays]) mesh.setMatrixAt(n, dummy.matrix)
      dummy.position.y = 0.026
      dummy.scale.setScalar(1)
      dummy.updateMatrix()
      this.floor.setMatrixAt(n, dummy.matrix)
      for (const mesh of this.all) mesh.setColorAt(n, powerColors[m.power])
      n++
    }
    for (const mesh of this.all) {
      mesh.count = n
      mesh.visible = n > 0
      if (n) mesh.instanceMatrix.needsUpdate = mesh.instanceColor.needsUpdate = true
    }
  }
  // What a level never shows gets no shader either.
  quality(level) {
    const { scene } = this.ctx
    this.back.geometry = this.front.geometry = level > 1 ? this.round : this.plain
    if (level > 1) scene.add(this.floor)
    else scene.remove(this.floor)
  }
  dispose() {
    this.trash.forEach((t) => t.dispose())
  }
}
