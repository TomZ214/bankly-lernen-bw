import { Color } from 'three'
import { packed } from './run-rig'
import { hash } from './run-row'

// Who lives along the way. The file leute.glb (media/3d/leute.py) holds heads, bodies, tails, hats and things to carry.
// Each figure is put together from them once, so it is drawn in one go.
// Joints of the resting figure as in leute.py, in the axes of three.js
export const HIP = 0, CHEST = 1, HEAD = 2, EAR_L = 3, EAR_R = 4, ARM_L = 5, FORE_L = 6, ARM_R = 7, FORE_R = 8, LEG_L = 9, KNEE_L = 10, LEG_R = 11, KNEE_R = 12, TAIL = 13, MOUTH = 14, THING = 15, THING_L = 16, BIKE = 17, WHEEL_F = 18, WHEEL_B = 19
export const joints = [
  [0, 0.44, 0], [0, 0.6, 0], [0, 0.8, 0], [0.17, 1.36, -0.02], [-0.17, 1.36, -0.02],
  [0.165, 0.715, 0], [0.265, 0.6, 0], [-0.165, 0.715, 0], [-0.265, 0.6, 0],
  [0.1, 0.42, 0], [0.105, 0.24, 0], [-0.1, 0.42, 0], [-0.105, 0.24, 0],
  [0, 0.47, -0.15], [0, 1, 0.36], [-0.375, 0.475, 0], [0.375, 0.475, 0],
  [0, 0, 0], [0, 0.27, 0.46], [0, 0.27, -0.4],
]

const fur = { igel: '#ffe0bd', dachs: '#5a5760', hase: '#d8c4b2', baer: '#8a5530', storch: '#fbfaf4', katze: '#e8a04c', maus: '#b5afbc', schwein: '#f8b3ae', reh: '#b9763f', biber: '#7a4a2a' }
const lid = { igel: '#f0c99c', dachs: '#26242c', storch: '#2b2b33' }
const long = { hase: 'schweif_kurz', katze: 'schweif_lang', maus: 'schweif_maus', biber: 'schweif_biber', reh: 'schweif_kurz', schwein: 0, baer: 'schweif_kurz' }
// head, body, things; hold: how the arms carry them (see run-people.js)
const who = {
  baecker: ['igel', 'latz', ['hut_koch', 'ding_brezel'], 'tray'],
  briefträger: ['dachs', 'hose', ['hut_post', 'ding_rucksack']],
  wanderer: ['dachs', 'hose', ['hut_wandern', 'ding_rucksack', 'ding_stock'], 'stick'],
  wanderin: ['hase', 'latz', ['ding_rucksack', 'ding_stock'], 'stick'],
  bollenhut: ['reh', 'kleid', ['hut_bollen']],
  bollenhut2: ['katze', 'kleid', ['hut_bollen', 'ding_korb'], 'basket'],
  sammler: ['igel', 'hose', ['ding_korb'], 'basket'],
  storch: ['storch', 'hose', []],
  musikant: ['baer', 'latz', ['hut_wandern', 'ding_akkordeon'], 'accordion'],
  musikant2: ['baer', 'latz', ['hut_stroh', 'ding_akkordeon'], 'accordion'],
  ballonkind: ['maus', 'latz', ['ding_ballon'], 'balloon'],
  ballonkind2: ['schwein', 'kleid', ['ding_ballon'], 'balloon'],
  schirm: ['katze', 'mantel', ['ding_schirm'], 'umbrella'],
  schirm2: ['maus', 'mantel', ['ding_schirm'], 'umbrella'],
  schirm3: ['schwein', 'mantel', ['ding_schirm'], 'umbrella'],
  einkauf: ['hase', 'kleid', ['ding_taschen'], 'bags'],
  einkauf2: ['katze', 'kleid', ['ding_taschen'], 'bags'],
  gast: ['schwein', 'hose', ['ding_tasse'], 'cup'],
  gast2: ['maus', 'kleid', ['ding_tasse'], 'cup'],
  gast3: ['hase', 'mantel', ['ding_tasse'], 'cup'],
  leser: ['biber', 'hose', ['ding_zeitung'], 'paper'],
  marktfrau: ['schwein', 'kleid', ['hut_stroh']],
  nachbar: ['biber', 'latz', []],
  nachbarin: ['reh', 'kleid', []],
  radler: ['storch', 'hose', ['hut_stroh', 'ding_rad'], 'bike'],
  laterne: ['katze', 'mantel', ['hut_muetze', 'ding_laterne'], 'lantern'],
  laterne2: ['hase', 'mantel', ['ding_laterne'], 'lantern'],
  laternenkind: ['maus', 'mantel', ['hut_muetze', 'ding_laterne'], 'lantern'],
  laternenkind2: ['igel', 'mantel', ['ding_laterne'], 'lantern'],
  angler: ['biber', 'hose', ['hut_wandern', 'ding_angel'], 'rod'],
  angler2: ['baer', 'hose', ['hut_stroh', 'ding_angel'], 'rod'],
}
const byte = (x) => Math.max(0, Math.min(255, Math.round(x * 255)))
const tone = new Color()

// Takes leute.glb apart into its parts: name -> numbers and triangles
export function parts(mesh) {
  const names = mesh.userData.teile
  const { position, normal, color, _mat, _bone } = mesh.geometry.attributes
  const index = mesh.geometry.index.array
  const n = position.count
  const part = new Uint8Array(n)
  const all = names.map(() => ({ from: [], tris: [] }))
  const at = new Uint32Array(n)
  for (let i = 0; i < n; i++) {
    const p = (part[i] = Math.round(_bone.getW(i) * 255))
    at[i] = all[p].from.push(i) - 1
  }
  for (let i = 0; i < index.length; i += 3) all[part[index[i]]].tris.push(at[index[i]], at[index[i + 1]], at[index[i + 2]])
  const m = mesh.matrixWorld.elements
  const out = {}
  all.forEach(({ from, tris }, k) => {
    const count = from.length
    const o = { count, tris, position: new Float32Array(count * 3), normal: new Int8Array(count * 4), color: new Uint8Array(count * 4), _mat: new Uint8Array(count * 4), _bone: new Uint8Array(count * 4) }
    from.forEach((i, j) => {
      // The file only shifts and scales.
      o.position[j * 3] = position.getX(i) * m[0] + m[12]
      o.position[j * 3 + 1] = position.getY(i) * m[5] + m[13]
      o.position[j * 3 + 2] = position.getZ(i) * m[10] + m[14]
      o.normal[j * 4] = normal.getX(i) * 127
      o.normal[j * 4 + 1] = normal.getY(i) * 127
      o.normal[j * 4 + 2] = normal.getZ(i) * 127
      for (const [name, a] of [['color', color], ['_mat', _mat], ['_bone', _bone]]) {
        o[name][j * 4] = byte(a.getX(i))
        o[name][j * 4 + 1] = byte(a.getY(i))
        o[name][j * 4 + 2] = byte(a.getZ(i))
        o[name][j * 4 + 3] = name === '_mat' ? byte(a.getW(i)) : 255
      }
    })
    out[names[k]] = o
  })
  return out
}
// Joins parts into one geometry. "skin" colours the hands and tails of bodies, which are white in the file.
export function join(list, skin) {
  const count = list.reduce((n, p) => n + p.count, 0)
  const tris = list.reduce((n, p) => n + p.tris.length, 0)
  const lists = { position: [new Float32Array(count * 3), 3], normal: [new Int8Array(count * 4), 4, true], color: [new Uint8Array(count * 4), 4, true], _mat: [new Uint8Array(count * 4), 4, true], _bone: [new Uint8Array(count * 4), 4, true] }
  const index = new Uint16Array(tris)
  let at = 0
  let to = 0
  if (skin) tone.set(skin)
  list.forEach((p, k) => {
    for (const [name, [array, size]] of Object.entries(lists)) array.set(p[name], at * size)
    if (skin && k) {
      const c = lists.color[0]
      const m = lists._mat[0]
      for (let i = at; i < at + p.count; i++) {
        if (m[i * 4 + 3] !== 64 || c[i * 4] < 90) continue
        c[i * 4] *= tone.r
        c[i * 4 + 1] *= tone.g
        c[i * 4 + 2] *= tone.b
      }
    }
    for (const i of p.tris) index[to++] = i + at
    at += p.count
  })
  return packed(lists, index)
}
// All figures as { near, far, hold, head, lid }
export function figures(shape) {
  const out = {}
  for (const [name, [head, body, things, hold = '']] of Object.entries(who)) {
    const names = ['kopf_' + head, 'koerper_' + body, long[head], ...things].filter(Boolean)
    const make = (far) => join(names.map((n) => shape[n + far]), fur[head])
    out[name] = { near: make(''), far: make('_'), hold, head, body, lid: new Color(lid[head] || fur[head]).multiplyScalar(0.8) }
  }
  return out
}

// ---- Scenes on the pavement, one for each slot of 5.4 m and each side. run-props.js puts the furniture there, run-people.js
// the people, so both read the same list. Each entry: weight, name.
const plans = [
  [[3, 'hikers'], [2, 'bollen'], [2, 'mushrooms'], [1, 'band'], [1, 'stork'], [1, 'kids'], [4, '']],
  [[5, 'umbrellas'], [3, 'shopping'], [2, 'cafe'], [2, 'paper'], [1, 'post'], [1, 'kids'], [1, 'baker'], [1, 'bike'], [2, '']],
  [[3, 'stall'], [2, 'cafe'], [2, 'shopping'], [2, 'chat'], [2, 'fountain'], [2, 'baker'], [1, 'band'], [2, 'kids'], [1, 'bike'], [1, 'stork'], [1, '']],
  [[5, 'lanterns'], [2, 'cafe'], [2, 'lanternkids'], [1, 'chat'], [1, 'band'], [2, '']],
  // The quay
  [[4, 'angler'], [3, 'lanterns'], [2, 'lanternkids'], [2, 'bench'], [3, '']],
]
const sums = plans.map((p) => p.reduce((n, [w]) => n + w, 0))
export function scene(k, side, stage) {
  const i = stage === 3 && side > 0 ? 4 : stage
  let left = hash(k * 2.31 + 3, side * 5 + stage) * sums[i]
  for (const [weight, name] of plans[i]) if ((left -= weight) < 0) return name
  return ''
}
