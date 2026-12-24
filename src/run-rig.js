import { BufferAttribute, BufferGeometry, DataTexture, FloatType, InstancedBufferAttribute, InstancedMesh, Matrix4, MeshDepthMaterial, NearestFilter, RGBAFormat } from 'three'
import { shorten } from './run-row'

// Moving figures, above all the pieces of broken things. The processor works out all bones and writes them into one
// small picture, one row for each figure: 4 points with its colours and mood, then 3 points (rows of a matrix) per bone.
// So any number of figures with the same shape needs one draw call.
export const BONES = 20
const HEAD = 4
const WIDE = HEAD + BONES * 3
const posed = /* glsl */ `
uniform highp sampler2D uRig;
attribute float _row;
attribute vec4 _bone;
void posed(vec3 at, inout vec3 p, inout vec3 n) {
  int row0 = int(_row + 0.5);
  ivec2 b0 = ivec2(_bone.xy * 63.0 + 0.5) * 3 + ${HEAD};
  vec4 r0 = texelFetch(uRig, ivec2(b0.x, row0), 0), r1 = texelFetch(uRig, ivec2(b0.x + 1, row0), 0), r2 = texelFetch(uRig, ivec2(b0.x + 2, row0), 0);
  if (_bone.z > 0.02) {
    r0 = mix(r0, texelFetch(uRig, ivec2(b0.y, row0), 0), _bone.z);
    r1 = mix(r1, texelFetch(uRig, ivec2(b0.y + 1, row0), 0), _bone.z);
    r2 = mix(r2, texelFetch(uRig, ivec2(b0.y + 2, row0), 0), _bone.z);
  }
  vec4 q = vec4(at, 1.0);
  p = vec3(dot(r0, q), dot(r1, q), dot(r2, q));
  n = vec3(dot(r0.xyz, n), dot(r1.xyz, n), dot(r2.xyz, n));
  n /= max(length(n), 0.0001);
}
`
// Goes to the start of "move" of any material: afterwards everything works with the moved point and its direction.
export const riggedHead = posed
export const rigged = /* glsl */ `
  vec3 turned0 = objectNormal;
  posed(position, transformed, turned0);
  transformedNormal = normalize((viewMatrix * vec4(turned0, 0.0)).xyz);
  vNormal = transformedNormal;
`

export class Rig {
  constructor(rows) {
    this.data = new Float32Array(WIDE * rows * 4)
    this.texture = new DataTexture(this.data, WIDE, rows, RGBAFormat, FloatType)
    this.texture.minFilter = this.texture.magFilter = NearestFilter
    this.free = Array.from({ length: rows }, (_, i) => rows - 1 - i)
    this.world = new Float32Array(BONES * 12)
    this.uniforms = { uRig: { value: this.texture } }
  }
  // A row for a new figure, or -1 if all are taken
  take() {
    return this.free.length ? this.free.pop() : -1
  }
  give(row) {
    this.data.fill(0, row * WIDE * 4, (row + 1) * WIDE * 4)
    this.free.push(row)
  }
  note(row, at, x, y, z, w) {
    const i = row * WIDE * 4 + at
    const { data } = this
    data[i] = x
    data[i + 1] = y
    data[i + 2] = z
    data[i + 3] = w
  }
  // The place of the whole figure. Bones without a parent hang on it.
  root(x, y, z, turn, size, pitch = 0, roll = 0) {
    const r = this.base ??= new Float32Array(12)
    turns(r, pitch, turn, roll, size, size, size)
    r[3] = x
    r[7] = y
    r[11] = z
  }
  // One bone: turned by x, y, z (first z, then x, then y) around its joint. "joints" are the places in the resting figure.
  // moved: shift in the space of the parent. upright: keeps the direction of the whole figure instead of its parent's.
  bone(row, joints, i, parent, x = 0, y = 0, z = 0, sx = 1, sy = 1, sz = 1, mx = 0, my = 0, mz = 0, upright = false) {
    turns(turn, x, y, z, sx, sy, sz)
    this.hang(row, joints, i, parent, mx, my, mz, upright)
  }
  // The same for joints that bend around one slanted line in the plane of the picture, like elbows
  bend(row, joints, i, parent, ax, ay, angle) {
    const c = Math.cos(angle)
    const s = Math.sin(angle)
    const k = 1 - c
    turn[0] = c + ax * ax * k
    turn[1] = turn[4] = ax * ay * k
    turn[2] = ay * s
    turn[5] = c + ay * ay * k
    turn[6] = -ax * s
    turn[8] = -ay * s
    turn[9] = ax * s
    turn[10] = c
    this.hang(row, joints, i, parent, 0, 0, 0, false)
  }
  hang(row, joints, i, parent, mx, my, mz, upright) {
    const w = this.world
    const j = joints[i]
    const o = i * 12
    let px = j[0] + mx
    let py = j[1] + my
    let pz = j[2] + mz
    let p = this.base
    let q = 0
    if (parent >= 0) {
      p = w
      q = parent * 12
      px -= joints[parent][0]
      py -= joints[parent][1]
      pz -= joints[parent][2]
    }
    const d = upright ? this.base : p
    const e = upright ? 0 : q
    for (let r = 0; r < 12; r += 4) {
      const a = d[e + r]
      const b = d[e + r + 1]
      const c = d[e + r + 2]
      w[o + r] = a * turn[0] + b * turn[4] + c * turn[8]
      w[o + r + 1] = a * turn[1] + b * turn[5] + c * turn[9]
      w[o + r + 2] = a * turn[2] + b * turn[6] + c * turn[10]
      w[o + r + 3] = p[q + r] * px + p[q + r + 1] * py + p[q + r + 2] * pz + p[q + r + 3]
    }
    this.send(row, i, j[0], j[1], j[2])
  }
  // Writes a bone into the picture so that it moves points of the resting figure.
  send(row, i, x, y, z) {
    const w = this.world
    const o = i * 12
    const { data } = this
    let at = (row * WIDE + HEAD + i * 3) * 4
    for (let r = o; r < o + 12; r += 4) {
      data[at++] = w[r]
      data[at++] = w[r + 1]
      data[at++] = w[r + 2]
      data[at++] = w[r + 3] - w[r] * x - w[r + 1] * y - w[r + 2] * z
    }
  }
  // A loose piece: its middle goes to x, y, z.
  loose(row, i, j, x, y, z, q, size) {
    const w = this.world
    const o = i * 12
    const [a, b, c, d] = [q.x, q.y, q.z, q.w]
    w[o] = (1 - 2 * (b * b + c * c)) * size
    w[o + 1] = 2 * (a * b - c * d) * size
    w[o + 2] = 2 * (a * c + b * d) * size
    w[o + 4] = 2 * (a * b + c * d) * size
    w[o + 5] = (1 - 2 * (a * a + c * c)) * size
    w[o + 6] = 2 * (b * c - a * d) * size
    w[o + 8] = 2 * (a * c - b * d) * size
    w[o + 9] = 2 * (b * c + a * d) * size
    w[o + 10] = (1 - 2 * (a * a + b * b)) * size
    w[o + 3] = x
    w[o + 7] = y
    w[o + 11] = z
    this.send(row, i, j[0], j[1], j[2])
  }
  upload() {
    this.texture.needsUpdate = true
  }
  dispose() {
    this.texture.dispose()
  }
}
const turn = new Float32Array(12)
// Matrix for "first z, then x, then y", with a size for each axis
function turns(m, x, y, z, sx, sy, sz) {
  const a = Math.cos(x)
  const b = Math.sin(x)
  const c = Math.cos(y)
  const d = Math.sin(y)
  const e = Math.cos(z)
  const f = Math.sin(z)
  m[0] = (c * e + d * f * b) * sx
  m[1] = (d * e * b - c * f) * sy
  m[2] = a * d * sz
  m[4] = a * f * sx
  m[5] = a * e * sy
  m[6] = -b * sz
  m[8] = (c * f * b - d * e) * sx
  m[9] = (d * f + c * e * b) * sy
  m[10] = a * c * sz
}

// Many figures with the same shape. show() lists the rows that are to be drawn in this picture.
export class Troupe {
  constructor(scene, geometry, count, material, shade) {
    const g = new BufferGeometry()
    for (const [name, a] of Object.entries(geometry.attributes)) g.setAttribute(name, a)
    g.setIndex(geometry.index)
    g.setAttribute('_row', new InstancedBufferAttribute(new Float32Array(count), 1))
    const mesh = (this.mesh = new InstancedMesh(g, material, count))
    const one = new Matrix4()
    for (let i = 0; i < count; i++) mesh.setMatrixAt(i, one)
    mesh.frustumCulled = false
    mesh.receiveShadow = true
    mesh.count = 0
    mesh.customDepthMaterial = shade
    shorten(mesh)
    this.rows = g.attributes._row
    this.n = 0
    scene.add(mesh)
  }
  begin() {
    this.n = 0
    this.mesh.casts = this.mesh.near = 0
    this.fresh = false
  }
  // Those that throw a shadow have to come first.
  add(row, casts = false) {
    const { array } = this.rows
    if (this.n >= array.length) return
    if (array[this.n] !== row) {
      array[this.n] = row
      this.fresh = true
    }
    this.n++
    // Only those near Fino have a shadow and a reflection.
    if (casts) this.mesh.casts = this.mesh.near = this.n
  }
  end() {
    const { mesh } = this
    mesh.count = this.n
    mesh.visible = this.n > 0
    if (this.fresh) this.rows.needsUpdate = true
  }
  dispose() {
    this.mesh.dispose()
    this.mesh.geometry.dispose()
  }
}

// Shadows of moving figures
export function rigShade(rig) {
  const m = new MeshDepthMaterial()
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, rig.uniforms)
    s.vertexShader = posed + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvec3 turned0 = vec3(0.0, 1.0, 0.0);\nposed(position, transformed, turned0);')
  }
  m.customProgramCacheKey = () => 'rigshade'
  return m
}

// A geometry whose points keep the small numbers of the file: less memory, less to upload
export function packed(lists, index) {
  const g = new BufferGeometry()
  for (const [name, [array, size, norm]] of Object.entries(lists)) g.setAttribute(name, new BufferAttribute(array, size, norm))
  g.setIndex(new BufferAttribute(index, 1))
  return g
}
