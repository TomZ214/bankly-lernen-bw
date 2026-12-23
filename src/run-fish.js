import { BufferAttribute, Color, InstancedMesh, Matrix4, Quaternion, SphereGeometry, Vector3 } from 'three'
import { KIND } from './run-particles'
import { plainly, shiny } from './run-surface'

const WATER = -0.62
const LONG = 1.15
const back = new Color('#5d7fa8')
const belly = new Color('#f4f7ff')
const drop = new Color('#dcebff')
const m4 = new Matrix4()
const at = new Vector3()
const turn = new Quaternion()
const ahead = new Vector3(0, 0, 1)
const way = new Vector3()
const size = new Vector3()

function body() {
  const g = new SphereGeometry(1, 10, 16).rotateX(Math.PI / 2)
  const p = g.attributes.position
  const colour = new Float32Array(p.count * 3)
  const c = new Color()
  for (let i = 0; i < p.count; i++) {
    const z = p.getZ(i)
    const around = Math.max(0.001, Math.hypot(p.getX(i), p.getY(i)))
    const [x, y] = [p.getX(i) / around, p.getY(i) / around]
    // Slim towards the tail, where the fin opens again
    const thick = Math.sqrt(Math.max(0, 1 - z * z)) * (z < 0 ? 1 + z * 0.75 : 1)
    const fin = Math.max(0, -z - 0.72) / 0.28
    p.setXYZ(i, x * thick * 0.075 * (1 - fin * 0.8), y * (thick * 0.115 + fin * 0.13), z * 0.34 - (fin ? Math.abs(y) * fin * 0.07 : 0))
    c.copy(belly).lerp(back, Math.min(1, Math.max(0, y * 1.4 + 0.45)))
    c.toArray(colour, i * 3)
  }
  g.setAttribute('color', new BufferAttribute(colour, 3))
  g.computeVertexNormals()
  return g
}

// Now and then a fish jumps out of Lake Constance, a second one follows it.
export class Fish {
  constructor({ scene, look, calm }, bits) {
    Object.assign(this, { look, calm, bits })
    this.mesh = plainly(new InstancedMesh(body(), shiny(look, { roughness: 0.28, metalness: 0.45 }, [0.06, 0.25]), 2))
    this.mesh.frustumCulled = false
    this.mesh.count = 0
    scene.add(this.mesh)
    this.jumps = [0, 1].map(() => ({ t: 9, x: 0, z: 0, dx: 0, dz: 0, high: 1 }))
    this.wait = 2
  }
  splash(x, z, n) {
    for (let i = this.bits.many(n); i > 0; i--) {
      const a = Math.random() * 6.28
      const k = 0.4 + Math.random() * 1.1
      this.bits.add(KIND.drop, x + Math.cos(a) * 0.08, WATER + 0.02, z + Math.sin(a) * 0.08, Math.cos(a) * k, 1.6 + Math.random() * 2.2, Math.sin(a) * k, drop, 0.03, 0.75, { fall: 9, drag: 0.4 })
    }
    this.bits.add(KIND.floorRing, x, WATER + 0.06, z, 0, 0, 0, drop, 1.1, 1.2)
    this.bits.add(KIND.floorRing, x, WATER + 0.06, z, 0, 0, 0, drop, 0.7, 1.1, { delay: 0.25 })
  }
  // No fish may hang in the air when the game goes on without them.
  rest() {
    this.mesh.count = 0
    for (const j of this.jumps) j.t = 9
  }
  frame(dt, z, stage) {
    this.wait -= dt
    if (this.wait < 0 && stage === 3) {
      this.wait = (this.calm ? 9 : 4) + Math.random() * 4
      const x = 8.6 + Math.random() * 3
      const from = -z - 14 - Math.random() * 9
      this.jumps.forEach((j, i) => Object.assign(j, { t: -0.35 * i, x: x + i * 0.5, z: from - i * 0.4, dx: 1.1 + Math.random() * 0.5, dz: -0.9 - Math.random() * 0.5, high: 1.15 - i * 0.3 }))
    }
    let n = 0
    for (const j of this.jumps) {
      if (j.t > LONG) continue
      const before = j.t
      j.t += dt
      if (before < 0 && j.t >= 0) this.splash(j.x, j.z, 9)
      if (j.t < 0) continue
      const u = j.t / LONG
      if (u >= 1) {
        this.splash(j.x + j.dx, j.z + j.dz, 14)
        continue
      }
      at.set(j.x + j.dx * u, WATER - 0.12 + 4 * u * (1 - u) * j.high, j.z + j.dz * u)
      way.set(j.dx, 4 * (1 - 2 * u) * j.high, j.dz).normalize()
      this.mesh.setMatrixAt(n++, m4.compose(at, turn.setFromUnitVectors(ahead, way), size.set(1.7 + Math.sin(j.t * 34) * 0.2, 1.7, 1.7)))
    }
    this.mesh.count = n
    if (n) this.mesh.instanceMatrix.needsUpdate = true
  }
  dispose() {
    this.mesh.geometry.dispose()
    this.mesh.material.dispose()
    this.mesh.dispose()
  }
}
