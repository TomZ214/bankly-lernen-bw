import { Matrix4, Mesh, OrthographicCamera, PlaneGeometry, Scene, ShaderMaterial, Vector2, Vector3, Vector4 } from 'three'

// What all steps between the 3D picture and the screen need: a surface that fills the picture, and the way from a pixel
// back to its place in the world, now and one picture ago.
const vertexShader = 'varying vec2 uv0; void main() { uv0 = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }'
export const pass = (fragmentShader, uniforms = {}, more) =>
  new ShaderMaterial({ vertexShader, fragmentShader: 'varying vec2 uv0;\n' + fragmentShader, uniforms, depthTest: false, depthWrite: false, toneMapped: false, ...more })
export const tex = (value = null) => ({ value })

export class Screen {
  constructor(renderer) {
    this.renderer = renderer
    this.camera = new OrthographicCamera(-1, 1, 1, -1, 0, 1)
    this.scene = new Scene()
    this.quad = new Mesh(new PlaneGeometry(2, 2), null)
    this.quad.frustumCulled = false
    this.scene.add(this.quad)
  }
  draw(material, to) {
    this.quad.material = material
    this.renderer.setRenderTarget(to)
    this.renderer.render(this.scene, this.camera)
  }
  dispose() {
    this.quad.geometry.dispose()
  }
}

// The world is bent down with the distance (see "bend" in run-surface.js), so a place has to be straightened first.
export const seen = /* glsl */ `
uniform vec4 uVLens, uVBefore, uVBend;
uniform mat4 uVWorld, uVBack, uVView;
uniform vec3 uVFox, uVStep, uVMove;
uniform vec2 uVShift;
float grain(vec2 p) { return fract(52.9829189 * fract(dot(p, vec2(0.06711056, 0.00583715)))); }
// Distance along the view for a value of the depth picture
float zOf(float d) { return uVLens.z * uVLens.w / (uVLens.w - d * (uVLens.w - uVLens.z)); }
vec3 viewAt(vec2 uv, float z) { return vec3((uv * 2.0 - 1.0 - uVShift) * uVLens.xy * z, -z); }
vec3 worldAt(vec2 uv, float z) {
  vec3 v = viewAt(uv, z);
  // Sky and mountains are not bent, they travel with the eye.
  float a = z > 170.0 ? 0.0 : max(0.0, z - 7.0);
  v.xy -= uVBend.xy * a * a;
  return (uVWorld * vec4(v, 1.0)).xyz;
}
vec3 toView(vec3 at) {
  vec3 v = (uVView * vec4(at, 1.0)).xyz;
  float a = max(0.0, -v.z - 7.0);
  v.xy += uVBend.xy * a * a;
  return v;
}
// Fino runs with the camera, everything else stands still: a box around him tells which pixels are his.
bool foxAt(vec3 at) {
  vec3 q = abs(at - uVFox - vec3(0.0, 1.3, 0.0));
  return q.x < 0.85 && q.y < 1.26 && q.z < 0.95;
}
// Where in the last picture was this place? "z" is its distance there.
vec2 wasAt(vec3 at, float far, out float z) {
  if (foxAt(at)) at -= uVStep;
  else if (far > 170.0) at -= uVMove;
  vec3 v = (uVBack * vec4(at, 1.0)).xyz;
  z = max(-v.z, 0.01);
  float a = far > 170.0 ? 0.0 : max(0.0, z - 7.0);
  v.xy += uVBend.zw * a * a;
  return v.xy / (z * uVBefore.xy) * 0.5 + 0.5;
}
`

export class View {
  constructor(look) {
    this.look = look
    this.fresh = true
    this.count = 0
    const v = (value) => ({ value })
    this.u = {
      // Half size of the view one metre away, near and far end
      uVLens: v(new Vector4()),
      uVBefore: v(new Vector4()),
      // Bend of the world now and before
      uVBend: v(new Vector4()),
      uVWorld: v(new Matrix4()),
      uVView: v(new Matrix4()),
      uVBack: v(new Matrix4()),
      uVFox: v(new Vector3()),
      uVStep: v(new Vector3()),
      uVMove: v(new Vector3()),
      // The whole picture trembles by parts of a pixel, that is how edges get smooth over time.
      uVShift: v(new Vector2()),
    }
    this.fox = new Vector3()
    this.eye = new Vector3()
  }
  // Before drawing. "still": tremble for a picture of this size
  begin(camera, fox, width, height, still) {
    const { u, look } = this
    const { uBend } = look.u
    const up = Math.tan((camera.fov * Math.PI) / 360)
    camera.updateMatrixWorld()
    u.uVLens.value.set(up * camera.aspect, up, camera.near, camera.far)
    u.uVWorld.value.copy(camera.matrixWorld)
    u.uVView.value.copy(camera.matrixWorldInverse)
    u.uVMove.value.setFromMatrixPosition(camera.matrixWorld)
    this.next ??= new Vector3()
    this.next.copy(u.uVMove.value)
    u.uVMove.value.sub(this.eye)
    // After a jump there is nothing to compare with.
    this.cut = this.fresh || u.uVMove.value.lengthSq() > 9
    u.uVFox.value.copy(fox)
    u.uVStep.value.copy(fox).sub(this.fox)
    if (this.cut) this.keep(up * camera.aspect, up)
    u.uVBend.value.x = uBend.value.x
    u.uVBend.value.y = uBend.value.y
    if (this.cut) u.uVMove.value.set(0, 0, 0), u.uVStep.value.set(0, 0, 0), u.uVBend.value.set(uBend.value.x, uBend.value.y, uBend.value.x, uBend.value.y)
    this.fresh = false
    this.count = (this.count + 1) % 4096
    const { uVShift } = u
    if (still) {
      const [x, y] = [this.halton(2) - 0.5, this.halton(3) - 0.5]
      uVShift.value.set((x * 2) / width, (y * 2) / height)
      camera.projectionMatrix.elements[8] -= uVShift.value.x
      camera.projectionMatrix.elements[9] -= uVShift.value.y
      camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert()
    } else uVShift.value.set(0, 0)
  }
  halton(base) {
    let [f, r, i] = [1, 0, (this.count % 8) + 1]
    while (i > 0) {
      f /= base
      r += f * (i % base)
      i = Math.floor(i / base)
    }
    return r
  }
  keep(x, y) {
    const { u } = this
    u.uVBack.value.copy(u.uVView.value)
    u.uVBefore.value.set(x, y, 0, 0)
    u.uVBend.value.z = u.uVBend.value.x
    u.uVBend.value.w = u.uVBend.value.y
  }
  // After drawing: this picture becomes the last one.
  end(camera) {
    const { u } = this
    this.keep(u.uVLens.value.x, u.uVLens.value.y)
    this.fox.copy(u.uVFox.value)
    this.eye.copy(this.next)
    camera.updateProjectionMatrix()
  }
}
