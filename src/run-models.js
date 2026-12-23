import { BufferAttribute, BufferGeometry } from 'three'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js'
import { parts } from './run-cast'

// Skeleton of Fino (written by media/3d/fino.py): name, parent, joint in the same axes as three.js. He looks towards +z.
export const bones = [
  ['huefte', null, [0, 0.46, 0]],
  ['bauch', 'huefte', [0, 0.55, -0.01]],
  ['brust', 'bauch', [0, 0.67, -0.01]],
  ['kopf', 'brust', [0, 0.85, -0.01]],
  ['kiefer', 'kopf', [0, 1.1, 0.16]],
  ['schopf', 'kopf', [0, 1.6, 0.12]],
  ['ohrL', 'kopf', [0.27, 1.5, -0.03]],
  ['spitzeL', 'ohrL', [0.355, 1.73, -0.035]],
  ['ohrR', 'kopf', [-0.27, 1.5, -0.03]],
  ['spitzeR', 'ohrR', [-0.355, 1.73, -0.035]],
  ['braueL', 'kopf', [0.19, 1.515, 0.36]],
  ['braueR', 'kopf', [-0.19, 1.515, 0.36]],
  ['armL', 'brust', [0.165, 0.745, 0]],
  ['ellbogenL', 'armL', [0.275, 0.625, 0]],
  ['handL', 'ellbogenL', [0.38, 0.51, 0]],
  ['fingerL', 'handL', [0.425, 0.461, 0.004]],
  ['armR', 'brust', [-0.165, 0.745, 0]],
  ['ellbogenR', 'armR', [-0.275, 0.625, 0]],
  ['handR', 'ellbogenR', [-0.38, 0.51, 0]],
  ['fingerR', 'handR', [-0.425, 0.461, 0.004]],
  ['beinL', 'huefte', [0.095, 0.425, 0]],
  ['knieL', 'beinL', [0.104, 0.265, 0.012]],
  ['fussL', 'knieL', [0.11, 0.105, -0.012]],
  ['zehL', 'fussL', [0.114, 0.045, 0.105]],
  ['beinR', 'huefte', [-0.095, 0.425, 0]],
  ['knieR', 'beinR', [-0.104, 0.265, 0.012]],
  ['fussR', 'knieR', [-0.11, 0.105, -0.012]],
  ['zehR', 'fussR', [-0.114, 0.045, 0.105]],
  ['tasche', 'brust', [0, 0.7, -0.17]],
  ['knoten', 'brust', [0, 0.735, 0.165]],
  ['krawatte', 'knoten', [0, 0.6, 0.2]],
  ['schweif0', 'huefte', [0, 0.47, -0.14]],
  ['schweif1', 'schweif0', [0, 0.5287, -0.2888]],
  ['schweif2', 'schweif1', [0, 0.5911, -0.4469]],
  ['schweif3', 'schweif2', [0, 0.6535, -0.605]],
  ['schweif4', 'schweif3', [0, 0.7159, -0.7631]],
  ['schweif5', 'schweif4', [0, 0.7783, -0.9212]],
]
export const face = { eye: [0.186, 1.29, 0.3167], size: [0.118, 0.152, 0.082], yaw: 0.227, nose: [0.0, 1.18, 0.4713], head: [0, 1.235, 0] }

export async function loadModels(names = ['fino', 'welt', 'huete', 'reise']) {
  const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder)
  const files = await Promise.all(names.map((name) => loader.loadAsync('/lauf/' + name + '.glb')))
  const shape = {}
  for (const { scene } of files) {
    scene.updateMatrixWorld(true)
    scene.traverse((o) => {
      if (!o.isMesh) return
      // People and animals stay small: they are put together in run-cast.js.
      if (o.name === 'leute') return void (shape.leute = parts(o))
      // The compressed files store small integers, so unpack them before moving the origin.
      const g = new BufferGeometry()
      for (const [name, size] of [['position', 3], ['normal', 3], ['color', 3], ['uv', 2], ['_mat', 4], ['_bone', 4], ['_weight', 4], ['_tone', 4], ['_comb', 4], ['_karte', 2]]) {
        const from = o.geometry.getAttribute(name)
        if (!from) continue
        const to = new Float32Array(from.count * size)
        for (let i = 0; i < from.count; i++) {
          to[i * size] = from.getX(i)
          to[i * size + 1] = from.getY(i)
          if (size > 2) to[i * size + 2] = from.getZ(i)
          if (size > 3) to[i * size + 3] = from.getW(i)
        }
        g.setAttribute(name, new BufferAttribute(to, size))
      }
      // Roughness, metal, glow and kind of surface. Older files do not have it.
      if (!g.getAttribute('_mat') && !g.getAttribute('_tone')) g.setAttribute('_mat', new BufferAttribute(new Float32Array(g.getAttribute('position').count * 4).map((_, i) => (i % 4 ? 0 : 0.78)), 4))
      g.setIndex(o.geometry.index)
      g.applyMatrix4(o.matrixWorld)
      shape[o.name] = g
    })
  }
  return shape
}
