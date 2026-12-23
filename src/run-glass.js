import { HalfFloatType, LinearFilter, PerspectiveCamera, Scene, Vector2, Vector4, WebGLRenderTarget } from 'three'
import { pass, tex } from './run-light-view'

// What glass and gold see around them: the sky with its clouds, the houses left and right, the lanterns and the street.
// It belongs to the place, so the reflections glide over the surface while Fino runs past.
export const around = /* glsl */ `
vec3 streetAround(vec3 at, vec3 d, float rough) {
  vec3 c = skyLight(vec3(d.x, max(d.y, 0.0), d.z), rough);
  #ifndef LEAN
    float side = d.x < 0.0 ? -1.0 : 1.0, near = 1.0 / max(abs(d.x), 0.004), open0 = 1.0 - roofed;
    // Houses: a row of gables, each with its own height, colour and windows
    float t = (8.4 - side * at.x) * near, soft = 0.02 + rough * 0.5;
    vec2 w = vec2(at.z + d.z * t, at.y + d.y * t);
    float house = w.x / 7.3 + side * 0.31, id = floor(house), r = hash21(vec2(id, side + 5.0)), x = house - id - 0.5;
    float roof = 5.2 + r * 2.6 + (0.5 - abs(x)) * 5.0 * smoothstep(0.35, 0.75, fract(r * 9.7)) * 0.8 + smoothstep(0.06, 0.04, abs(x - 0.2)) * 0.9;
    float on = smoothstep(roof + soft * t, roof - soft * t * 0.6 - 0.05, w.y) * smoothstep(90.0, 45.0, t) * open0;
    vec3 wall = mix(uSkyMid, uSkyLow, 0.65) * (0.16 + 0.2 * r) * vec3(1.0, 0.86, 0.74) + uSunColor * 0.012;
    vec2 g = abs(fract(vec2(w.x / 1.8, w.y / 2.5)) - vec2(0.5, 0.56)), e = 0.05 + vec2(soft * t * 0.5);
    float pane = smoothstep(0.26 + e.x, 0.26 - e.x, g.x) * smoothstep(0.3 + e.y, 0.3 - e.y, g.y) * step(w.y, 5.2 + r * 2.6);
    float lit = step(0.35, hash21(floor(vec2(w.x / 1.8, w.y / 2.5)) + side)) * uLamps.w;
    wall += pane * (vec3(1.0, 0.6, 0.27) * lit * 1.9 + uSkyMid * (0.25 - 0.2 * uLamps.w));
    wall *= 0.55 + 0.45 * smoothstep(5.2 + r * 2.6, 0.0, w.y);
    c = mix(c, mix(uSkyLow, wall, exp(-t * 0.022)), on);
    // Street and walkway
    float down = smoothstep(0.02 + soft, -0.02, d.y);
    if (down > 0.0) {
      float u = max(at.y, 0.12) / max(-d.y, 0.03);
      vec2 p = at.xz + d.xz * u;
      float stones = 0.72 + 0.5 * noise2(p * 2.3) * exp(-u * 0.12);
      vec3 floor0 = ((uSkyMid * 0.3 + uSkyLow * 0.35) * 0.32 * uSky.w + uSunColor * 0.05 * (0.4 + uSunDir.y)) * stones;
      floor0 = mix(floor0, uRoofTint.rgb * 0.4, roofed * uRoofTint.a);
      c = mix(c, mix(floor0, floor0 * 1.35, smoothstep(3.4, 3.7, abs(p.x))), down);
    }
    if (uLamps.w > 0.01 && open0 > 0.0) {
      for (int i = 0; i < 2; i++) {
        float x0 = (i == 0 ? -1.0 : 1.0) * (uLamps.z - 0.4), s = (x0 - at.x) * (d.x < 0.0 ? -near : near);
        if (s < 0.0) continue;
        vec2 h = vec2((fract((-(at.z + d.z * s) - uLamps.y) / uLamps.x + 0.5) - 0.5) * uLamps.x, at.y + d.y * s - 3.4);
        float q = dot(h, h) / (0.05 + rough * rough * s * 2.0);
        c += vec3(1.0, 0.62, 0.28) * uLamps.w * open0 * (5.0 * exp(-q) + 0.9 / (1.0 + q * 0.6)) / (1.0 + rough * 5.0);
      }
    }
  #endif
  return c;
}
// Sun or moon as a small hot spot in a mirror. "size" 0 = sharp.
vec3 sunIn(vec3 d, float size) {
  float s = max(dot(d, uSunDir), 0.0);
  return uSunColor * (pow(s, mix(900.0, 60.0, size)) * mix(4.0, 0.5, size) + pow(s, 40.0) * 0.12) * (1.0 - roofed);
}
// Colours of a thin film like on a soap bubble. um: thickness in thousandths of a millimetre, c: cosine to the eye
vec3 thinFilm(float um, float c) {
  vec3 s = sin(8.357 * um * sqrt(1.0 - (1.0 - c * c) * 0.565) / vec3(0.64, 0.535, 0.45));
  return s * s;
}
// A window with a cross, somewhere behind the camera. r: where the ray goes, l: where the window is
float window0(vec3 r, vec3 l, vec2 size, float soft) {
  float f = dot(r, l);
  if (f < 0.25) return 0.0;
  vec3 x = normalize(cross(vec3(0.0, 1.0, 0.0), l));
  vec2 q = vec2(dot(r, x), dot(r, cross(l, x))) / f, b = abs(q);
  vec2 s = smoothstep(size + soft, size - soft, b) * (1.0 - 0.75 * smoothstep(0.022 + soft, 0.022, b));
  return s.x * s.y * (0.62 + 0.38 * q.y / size.y);
}
`
// Light below a ball of glass as a share of what is there, so that stones keep their pattern: a soft pool, a ring where
// the ball stands and the net of light that glass throws away from the sun. at: place on the street, mid and size: the ball
export const fallen = /* glsl */ `
vec3 fallen(vec3 at, vec3 mid, vec3 size, vec3 warm, float strong) {
  vec2 g = at.xz - mid.xz;
  float r = length(g), high = mid.y / size.y, touch = r - sqrt(max(1.0 - high * high, 0.0)) * size.x;
  vec3 k = warm * exp(-r * r * 0.7 / (size.x * size.x)) * strong / (0.4 + high * 0.6);
  k += vec3(0.55, 0.85, 1.0) * exp(-touch * touch * (touch < 0.0 ? 60.0 : 260.0)) * 0.7 * step(high, 1.0);
  roofed = roofAt(at);
  float sun = smoothstep(0.05, 0.2, uSunDir.y) * clamp(dot(uSunColor, vec3(0.1)), 0.0, 1.0) * (1.0 - roofed);
  if (sun > 0.01) {
    // A ray from here to the sun passes the middle of the ball at the distance m.
    vec3 o = (at - mid) / size, e = uSunDir / size;
    vec3 q = o - e * (dot(o, e) / dot(e, e));
    float m = length(q), px = fwidth(m) + 0.01;
    float w1 = noise2(q.xy * 5.0 + q.z * 3.0 + uTime * 0.7), w2 = noise2(q.xy * 7.0 - q.z * 4.0 - uTime * 0.9 + 9.0);
    float net = pow(max(1.0 - abs(w1 + w2 - 1.0) * 1.7, 0.0), 6.0), ring = exp(-pow(abs(m - 0.88) / (0.09 + px), 2.0));
    vec3 hue = 0.6 + 0.4 * cos(6.2832 * (m * 2.2 + vec3(0.0, 0.33, 0.62)));
    k += (hue * ring * 0.75 + vec3(1.0, 0.93, 0.78) * net * 0.5 * smoothstep(0.95, 0.4, m) + vec3(1.0, 0.9, 0.7) * exp(-m * m * 14.0) * 0.6) * sun;
    k -= vec3(0.1) * smoothstep(1.02, 0.9, m) * sun;
  }
  return k;
}
`

// Glass that bends the picture behind it. It is drawn after everything else into a copy of the picture and reads the
// untouched one, so it costs nothing while there is none. "scene" holds the things made of it.
export class Glass {
  constructor() {
    this.scene = new Scene()
    this.scene.matrixWorldAutoUpdate = true
    this.camera = new PerspectiveCamera()
    this.camera.matrixAutoUpdate = this.camera.matrixWorldAutoUpdate = false
    this.copy = pass('uniform sampler2D map; void main() { gl_FragColor = vec4(texture2D(map, uv0).rgb, 1.0); }', { map: tex() })
    // The finished picture, its distances, size of a pixel; half size of the view one metre away, near and far end
    this.u = { uShot: tex(), uDeep: tex(), uDot: { value: new Vector2() }, uLens: { value: new Vector4() } }
  }
  // The copy stays until the size changes, so that nothing has to be made while Fino runs.
  resize(w, h, depth) {
    this.free()
    this.depth = depth
    this.to = new WebGLRenderTarget(w, h, { type: HalfFloatType, minFilter: LinearFilter, magFilter: LinearFilter, depthBuffer: false })
  }
  free() {
    this.to?.dispose()
    this.to = null
  }
  // Returns the picture to go on with.
  draw(screen, from, camera, shift) {
    if (!this.to || !this.scene.children.some((o) => o.visible)) return from
    const { renderer } = screen
    const { camera: eye, u, to } = this
    this.copy.uniforms.map.value = from.texture
    renderer.autoClear = false
    screen.draw(this.copy, to)
    eye.matrixWorld.copy(camera.matrixWorld)
    eye.matrixWorldInverse.copy(camera.matrixWorldInverse)
    eye.projectionMatrix.copy(camera.projectionMatrix)
    // The calm picture does not tremble any more.
    eye.projectionMatrix.elements[8] += shift.x
    eye.projectionMatrix.elements[9] += shift.y
    eye.projectionMatrixInverse.copy(eye.projectionMatrix).invert()
    const up = Math.tan((camera.fov * Math.PI) / 360)
    u.uShot.value = from.texture
    u.uDeep.value = this.depth
    u.uDot.value.set(1 / to.width, 1 / to.height)
    u.uLens.value.set(up * camera.aspect, up, camera.near, camera.far)
    renderer.setRenderTarget(to)
    renderer.render(this.scene, eye)
    renderer.autoClear = true
    return to
  }
  // Draws all of it once into a single pixel, see run-warm.js.
  warm(screen, from, camera) {
    if (!this.to) return
    const hidden = this.scene.children.filter((o) => !o.visible)
    hidden.forEach((o) => (o.visible = true))
    this.to.scissor.set(0, 0, 1, 1)
    this.to.scissorTest = true
    this.draw(screen, from, camera, { x: 0, y: 0 })
    this.to.scissorTest = false
    hidden.forEach((o) => (o.visible = false))
  }
  dispose() {
    this.free()
    this.copy.dispose()
  }
}
