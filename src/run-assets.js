// Shared by the game button and the GLTF loader, without importing Three.js into the study pages.
export const runModels = ['fino', 'welt', 'huete', 'reise']
const revisions = typeof __RUN_REVISIONS__ === 'undefined' ? {} : __RUN_REVISIONS__
export function runAsset(file) {
  const version = revisions[file]
  return '/lauf/' + file + (version ? '?v=' + version : '')
}
export const modelUrl = (name) => runAsset(name + '.glb')
