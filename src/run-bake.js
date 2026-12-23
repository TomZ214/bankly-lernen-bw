import { BufferAttribute, BufferGeometry, Camera, Mesh, NoBlending, Scene, ShaderMaterial } from 'three'

// Pictures that the graphics chip works out once: one triangle covers the whole target, "at" runs from 0 to 1.
const camera = new Camera()
export const baker = (fragmentShader, uniforms = {}) =>
  new ShaderMaterial({
    depthTest: false,
    depthWrite: false,
    blending: NoBlending,
    toneMapped: false,
    uniforms,
    vertexShader: 'varying vec2 at; void main() { at = position.xy * 0.5 + 0.5; gl_Position = vec4(position.xy, 0.0, 1.0); }',
    fragmentShader: 'varying vec2 at;\n' + fragmentShader,
  })
// One triangle that is kept, for pictures that are worked out again and again
export function sheet(material) {
  const shape = new BufferGeometry().setAttribute('position', new BufferAttribute(new Float32Array([-1, -1, 0, 3, -1, 0, -1, 3, 0]), 3))
  const mesh = new Mesh(shape, material)
  mesh.frustumCulled = false
  return { scene: new Scene().add(mesh), camera, dispose: () => shape.dispose() }
}
export function bake(renderer, material, target) {
  const { scene, dispose } = sheet(material)
  const before = renderer.getRenderTarget()
  renderer.setRenderTarget(target)
  renderer.render(scene, camera)
  renderer.setRenderTarget(before)
  dispose()
}
