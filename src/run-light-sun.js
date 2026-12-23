import { BasicDepthPacking, DepthTexture, DirectionalLight, Frustum, HalfFloatType, LessEqualCompare, LinearFilter, Matrix4, NearestFilter, OrthographicCamera, RedFormat, UnsignedByteType, UnsignedIntType, Vector3, Vector4, WebGLRenderTarget } from 'three'

// The sun and its shadows. The best level draws two shadow pictures into one texture, one above the other: the lower one
// covers the whole street, the upper one only the road around Fino, so that every stone and shoe has a sharp shadow.
const sizes = [1024, 1536, 2048, 2048]
// left, right, top, bottom, distance of the light, far end. The numbers of the wide one also stand in run-row.js.
const WIDE = [-14, 14, 30, -20, 100, 170]
const FINE = [-16, 16, 32, -21, 100, 170]
const CLOSE = [-7, 7, 7.5, -6.5, 100, 170]
const right = new Vector3()
const high = new Vector3()

export class Sun {
  constructor(look) {
    this.look = look
    this.light = new DirectionalLight('#fff', 1)
    this.light.castShadow = true
    const { shadow } = this.light
    shadow.bias = -0.0005
    shadow.normalBias = 0.045
    shadow.radius = 2.5
    this.close = { camera: new OrthographicCamera(), matrix: new Matrix4(), frustum: new Frustum() }
    const cameras = [shadow.camera, this.close.camera]
    shadow.getCamera = (i = 0) => cameras[i]
    shadow.getFrustum = (i = 0) => (i ? this.close.frustum : shadow._frustum)
    shadow.updateMatrices = () => this.update()
    // Set by the scene: runs right before the shadows are drawn
    this.before = null
    // Read by the shaders of the best level, see "open" below
    this.u = look.u
    Object.assign(look.u, {
      // From a place in the wide shadow picture to the same place in the close one
      uShMul: { value: new Vector3() },
      uShAdd: { value: new Vector3() },
      // Size of a metre in the pictures: close x and y, wide x and y
      uShPer: { value: new Vector4() },
      // A metre towards the light, smallest blur in the close and in the wide picture, turn of the pattern
      uShBlur: { value: new Vector4() },
      // How far away from the light things are, as a plain picture
      uShDepth: { value: look.clear },
    })
  }
  quality(level) {
    const { shadow } = this.light
    const size = sizes[level]
    const both = level > 2
    this.both = both
    this.free()
    this.size = size
    shadow.mapSize.set(size, size)
    shadow._viewportCount = both ? 2 : 1
    shadow._frameExtents.set(1, both ? 2 : 1)
    shadow._viewports = both ? [new Vector4(0, 0, 1, 1), new Vector4(0, 1, 1, 1)] : [new Vector4(0, 0, 1, 1)]
    shadow.bias = both ? -0.00022 : -0.00032
    shadow.normalBias = both ? 0.032 : 0.045
    // As three.js would do it, but the colour is only one number: nothing worth keeping, or the depth for soft shadows.
    const depthTexture = new DepthTexture(size, both ? size * 2 : size, UnsignedIntType)
    Object.assign(depthTexture, { compareFunction: LessEqualCompare, minFilter: LinearFilter, magFilter: LinearFilter })
    shadow.map = new WebGLRenderTarget(size, both ? size * 2 : size, { format: RedFormat, type: both ? HalfFloatType : UnsignedByteType, minFilter: NearestFilter, magFilter: NearestFilter, depthTexture })
    this.u.uShDepth.value = both ? shadow.map.texture : this.look.clear
    const [a, b] = [both ? FINE : WIDE, CLOSE]
    this.set(shadow.camera, a)
    this.set(this.close.camera, b)
    this.far = a[4]
    this.u.uShPer.value.set(1 / (b[1] - b[0]), 0.5 / (b[2] - b[3]), 1 / (a[1] - a[0]), 0.5 / (a[2] - a[3]))
    this.u.uShBlur.value.set(1 / (a[5] - 1), 0.011, 0.034, 0)
  }
  set(camera, [left, r, top, bottom, , far]) {
    Object.assign(camera, { left, right: r, top, bottom, near: 1, far })
    camera.updateProjectionMatrix()
  }
  // x and z: where the middle of the shadow lies. A low sun would throw endless shadows, so their light stands higher.
  aim(x, z) {
    const { light } = this
    const d = this.look.now.dir
    light.target.position.set(x, 0, z)
    light.position.set(d.x, Math.max(d.y, Math.hypot(d.x, d.z) * 0.42), d.z).normalize().multiplyScalar(this.far).add(light.target.position)
  }
  update() {
    this.before?.()
    const { light, close } = this
    const { shadow } = light
    this.place(shadow.camera)
    shadow._updateMatrix(shadow.camera, shadow.matrix, shadow._frustum, this.both ? shadow._viewports[0] : undefined)
    if (!this.both) return
    this.place(close.camera)
    shadow._updateMatrix(close.camera, close.matrix, close.frustum, shadow._viewports[1])
    // Both look in the same direction, so the way from one picture to the other is only a stretch and a shift.
    const w = shadow.matrix.elements
    const c = close.matrix.elements
    const { uShMul, uShAdd } = this.u
    uShMul.value.set(this.ratio(c, w, 0), this.ratio(c, w, 1), this.ratio(c, w, 2))
    uShAdd.value.set(c[12] - w[12] * uShMul.value.x, c[13] - w[13] * uShMul.value.y, c[14] - w[14] * uShMul.value.z)
  }
  ratio(c, w, row) {
    let k = row
    for (const i of [row + 4, row + 8]) if (Math.abs(w[i]) > Math.abs(w[k])) k = i
    return c[k] / w[k]
  }
  // Moves only by whole points of the shadow picture, otherwise the edges of all shadows would crawl while Fino runs.
  place(camera) {
    const { light, size } = this
    camera.position.copy(light.position)
    camera.lookAt(light.target.position)
    camera.updateMatrixWorld()
    const e = camera.matrixWorld.elements
    right.set(e[0], e[1], e[2])
    high.set(e[4], e[5], e[6])
    const [px, py] = [(camera.right - camera.left) / size, (camera.top - camera.bottom) / size]
    const x = right.dot(camera.position)
    const y = high.dot(camera.position)
    camera.position.addScaledVector(right, Math.round(x / px) * px - x).addScaledVector(high, Math.round(y / py) * py - y)
    camera.updateMatrixWorld()
  }
  // All shadow casters write the same number into the picture.
  agree(scene) {
    scene.traverse((o) => {
      const m = o.customDepthMaterial
      if (m && m.depthPacking !== BasicDepthPacking) {
        m.depthPacking = BasicDepthPacking
        m.needsUpdate = true
      }
    })
  }
  free() {
    const { map } = this.light.shadow
    map?.depthTexture.dispose()
    map?.dispose()
    this.light.shadow.map = null
  }
  dispose() {
    this.u.uShDepth.value = this.look.clear
    this.free()
    this.light.dispose()
  }
}

// How much sun reaches a place. Shadows are sharp where a thing touches the ground and get softer with the distance.
// c = place in the wide shadow picture. Needs the names above and "map", the shadow map of three.js.
export const open = /* glsl */ `
uniform vec3 uShMul, uShAdd;
uniform vec4 uShPer, uShBlur;
uniform highp sampler2D uShDepth;
float sunOpen(highp sampler2DShadow map, vec3 c, float bias) {
  if (c.x <= 0.0 || c.x >= 1.0 || c.y <= 0.0 || c.y >= 0.5 || c.z >= 1.0) return 1.0;
  float turn = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715))) + uShBlur.w) * 6.2831853;
  vec3 s = c * uShMul + uShAdd;
  vec2 rim = min(s.xy - vec2(0.0, 0.5), 1.0 - s.xy) * vec2(1.0, 2.0);
  bool near = min(rim.x, rim.y) > 0.012;
  if (!near) s = c;
  vec2 per = near ? uShPer.xy : uShPer.zw;
  float least = near ? uShBlur.y : uShBlur.z;
  s.z += bias;
  // What stands between here and the sun, and how far away is it?
  float sum = 0.0, all = 0.0;
  for (int i = 0; i < 7; i++) {
    float a = turn + float(i) * 2.3999632, r = sqrt((float(i) + 0.5) / 7.0) * 0.26;
    float z = 1.0 - textureLod(uShDepth, s.xy + vec2(cos(a), sin(a)) * r * per, 0.0).r;
    if (z > 0.002 && z < s.z) { sum += s.z - z; all += 1.0; }
  }
  if (all < 0.5) return 1.0;
  float soft = clamp(sum / all / uShBlur.x * 0.032, least, 0.26);
  float light = 0.0;
  for (int i = 0; i < 9; i++) {
    float a = turn + float(i) * 2.3999632, r = sqrt((float(i) + 0.5) / 9.0) * soft;
    light += texture(map, vec3(s.xy + vec2(cos(a), sin(a)) * r * per, s.z - r * uShBlur.x * 0.3));
  }
  return light / 9.0;
}
`
