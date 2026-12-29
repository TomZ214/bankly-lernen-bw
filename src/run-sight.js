import { Box3, Matrix4, Vector3 } from 'three'

const local = new WeakMap()
const box = new Box3()
const matrix = new Matrix4()

// The same house uses the same vertices on both sides of the street, during
// the fade and for shadows. Measure those vertices just once.
export function bounds({ attributes: { position, card } }) {
  if (local.has(position)) return local.get(position)
  let wide = 0
  let leaf = 0
  for (let i = 0; i < position.count; i++) {
    wide = Math.max(wide, Math.hypot(position.getX(i), position.getZ(i)))
    if (card) leaf = Math.max(leaf, Math.abs(card.getX(i)))
  }
  const shape = new Box3().setFromBufferAttribute(position)
  const tall = Math.max(0, shape.max.y)
  // Small plants grow from their roots. Wind moves leaves in world space
  // and a leaf card always faces the camera (run-plants.js).
  if (card) shape.min.y = Math.min(0, shape.min.y)
  const margin = card ? 0.4 + 0.016 * tall * tall : 0.2
  const result = { shape, wide, tall, leaf, margin }
  local.set(position, result)
  return result
}

// Between two layouts Fino can change lanes and the lens can open for a
// sprint. Keep the whole row on the CPU and send the visible copies in their
// original order. Only used without reflections, never for shadow casters.
export class Sight {
  constructor(mesh) {
    this.mesh = mesh
    this.model = bounds(mesh.geometry)
    this.copies = []
    const attrs = Object.values(mesh.geometry.attributes).filter((a) => a.isInstancedBufferAttribute)
    if (mesh.instanceColor) attrs.push(mesh.instanceColor)
    this.data = [mesh.instanceMatrix, ...attrs].map((attr) => ({ attr, source: new attr.array.constructor(attr.array.length) }))
  }
  layout() {
    const { mesh, model, copies } = this
    this.total = mesh.count
    for (const { attr, source } of this.data) source.set(attr.array)
    mesh.updateMatrix()
    for (let i = 0; i < mesh.count; i++) {
      const o = (copies[i] ??= { center: new Vector3(), half: new Vector3() })
      mesh.getMatrixAt(i, matrix)
      matrix.premultiply(mesh.matrix)
      box.copy(model.shape).applyMatrix4(matrix).expandByScalar(model.margin)
      box.getCenter(o.center)
      box.getSize(o.half).multiplyScalar(0.5)
      o.leaf = model.leaf * Math.abs(matrix.elements[5])
      o.at = -matrix.elements[14]
      o.shown = true
    }
  }
  frame(camera, bend) {
    const { mesh, copies, total } = this
    const v = camera.matrixWorldInverse.elements
    const slope = 1 / camera.projectionMatrix.elements[0]
    const swap = mesh.fade?.uSwap.value
    const way = mesh.fade?.uWay.value
    let dirty = false
    let n = 0
    for (let i = 0; i < total; i++) {
      const o = copies[i]
      const { center: c, half: h } = o
      // Only drop copies that have fully faded (swapGone in run-surface.js).
      let shown = !swap || (way > 0 ? o.at < swap.z + swap.x + 0.01 : o.at > swap.z + swap.x - swap.y - 0.01)
      if (shown) {
        // Conservative horizontal bounds in camera space. The vertex shader
        // bends the road after projection into this space, so include even
        // the largest offset at the far end of this box.
        const far = -(v[2] * c.x + v[6] * c.y + v[10] * c.z + v[14]) + Math.abs(v[2]) * h.x + Math.abs(v[6]) * h.y + Math.abs(v[10]) * h.z
        const x = v[0] * c.x + v[4] * c.y + v[8] * c.z + v[12]
        const width = Math.abs(v[0]) * h.x + Math.abs(v[4]) * h.y + Math.abs(v[8]) * h.z + o.leaf
        shown = far > 0 && Math.abs(x) <= width + slope * far + Math.abs(bend) * Math.max(0, far - 7) ** 2
      }
      if (shown !== o.shown) dirty = true
      o.shown = shown
      if (shown) n++
    }
    if (!dirty) return
    mesh.visible = n > 0
    mesh.count = n
    if (!n) return
    for (const { attr, source } of this.data) {
      const { array, itemSize } = attr
      let out = 0
      for (let i = 0; i < total; i++) {
        if (!copies[i].shown) continue
        for (let j = 0; j < itemSize; j++) array[out++] = source[i * itemSize + j]
      }
      attr.clearUpdateRanges()
      attr.addUpdateRange(0, out)
      attr.needsUpdate = true
    }
  }
}
