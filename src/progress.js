import { hats } from './run-hats.js'
import { recentQuestions } from './run-deck.js'
import { bonusAmount } from './season.js'

// A shared snapshot contains learning data, never a login, device preferences or a guest profile.
const fields = [
  'gap', 'view', 'subjects', 'study', 'goal', 'date', 'days', 'total', 'correct', 'done', 'results',
  'mistakes', 'memo', 'clips', 'solved', 'cases', 'worn', 'vault', 'arcade', 'flash',
]
const hardware = ['level', 'calm', 'mute']
export function progressOf(data) {
  const part = Object.fromEntries(fields.map((key) => [key, data[key]]))
  const runner = {}
  for (const key of ['best', 'coins', 'bonuses', 'hats', 'hat', 'recent'])
    if (Object.hasOwn(data.runner, key)) runner[key] = data.runner[key]
  return { ...part, runner }
}

export function withProgress(data, shared) {
  const progress = progressOf(shared)
  for (const key of hardware) if (key in data.runner) progress.runner[key] = data.runner[key]
  return { ...data, ...progress }
}

export const same = (a, b) => a === b || JSON.stringify(a) === JSON.stringify(b)
const union = (a = [], b = []) => [...new Set([...a, ...b])]
const keys = (a, b) => union(Object.keys(a), Object.keys(b))
const mapBoth = (a, b, fn) => Object.fromEntries(keys(a, b).map((key) => [key, fn(a[key], b[key], key)]))
const high = (a = 0, b = 0) => Math.max(a, b)

// Results are newest first and capped at 40. Two real rounds can have exactly the same score.
function newResults(list, old) {
  if (!old.length) return list
  const i = list.findIndex((r, i) => same(r, old[0]) && same(list.slice(i), old.slice(0, list.length - i)))
  return i < 0 ? list : list.slice(0, i)
}
function combineResults(base, local, remote) {
  if (base) {
    const added = newResults(local, base)
    return [...added, ...remote].sort((a, b) => b.day.localeCompare(a.day)).slice(0, 40)
  }
  // Old snapshots have no common checkpoint. Preserve the larger multiplicity, not two copies.
  const rest = local.slice()
  for (const r of remote) {
    const i = rest.findIndex((x) => same(x, r))
    if (i !== -1) rest.splice(i, 1)
  }
  return [...remote, ...rest].sort((a, b) => b.day.localeCompare(a.day)).slice(0, 40)
}

// Reconcile independently learned material against the last shared checkpoint. A first import of
// two older profiles uses the larger value per day. There is no way to tell how much they overlap.
export function mergeProgress(base, local, remote, empty) {
  if (!remote || same(remote, base)) return local
  if (same(local, base) || (!base && same(local, empty))) return remote
  const start = base || empty
  const pick = (before, here, there) =>
    same(before, here) || (!base && !same(before, there)) ? there : here
  const earned = (before = 0, here = 0, there = 0) =>
    base ? Math.max(here, there, here + there - before) : high(here, there)
  const scores = (key, best) => mapBoth(local[key], remote[key], (a, b, id) =>
    a && b ? { count: earned(start[key][id]?.count, a.count, b.count), best: best(a.best, b.best) } : a || b,
  )
  const changed = (key, id) => !same(start[key][id], local[key][id])
  const chooseEntry = (key, conflict) => mapBoth(local[key], remote[key], (a, b, id) => {
    if (!changed(key, id)) return b ?? a
    if (a === undefined || b === undefined || same(start[key][id], b)) return a ?? b
    return conflict(a, b)
  })
  const overlap = (key) => Object.keys(local[key]).filter((id) => !start[key][id] && remote[key][id]).length
  // A transfer question, a monthly case and a specialist case each award XP just once.
  let repeated = base ? 10 * overlap('clips') + 15 * (overlap('cases') + overlap('solved')) : 0
  const days = mapBoth(local.days, remote.days, (a, b, d) => earned(start.days[d], a, b))
  for (const d of Object.keys(local.days).sort().reverse()) {
    if (!repeated) break
    const remove = Math.min(repeated, Math.max(0, days[d] - (remote.days[d] || 0)))
    days[d] -= remove
    repeated -= remove
    if (!days[d] && !(d in remote.days)) delete days[d]
  }
  const earlier = start.runner, left = local.runner, right = remote.runner
  const runner = { ...right }
  for (const [k, v] of Object.entries(left)) if (!(k in runner)) runner[k] = v
  if ('best' in runner) runner.best = high(left.best, right.best)
  if ('hat' in runner) runner.hat = pick(earlier.hat, left.hat, right.hat) ?? ''
  if ('recent' in runner) {
    // A replay moves an existing ID to the end. Only the unchanged prefix
    // is still in the order of the last shared hand, possibly with gaps.
    const localIds = left.recent || []
    let prefix = 0
    for (const id of earlier.recent || []) {
      if (id === localIds[prefix]) prefix++
    }
    runner.recent = recentQuestions(right.recent, localIds.slice(prefix))
  }
  if ('coins' in runner) runner.coins = base
    ? (left.coins || 0) + (right.coins || 0) - (earlier.coins || 0)
    : high(left.coins, right.coins)
  for (const collection of ['hats', 'bonuses']) {
    if (!(collection in runner)) continue
    runner[collection] = union(right[collection], left[collection])
    // The same unlock on two offline devices is still only one purchase or one bonus.
    for (const id of left[collection] || []) {
      if (base && !earlier[collection]?.includes(id) && right[collection]?.includes(id)) {
        runner.coins = (runner.coins || 0) + (collection === 'hats' ? hats[id][1] : -bonusAmount(id))
      }
    }
  }
  if ('coins' in runner) runner.coins = Math.max(0, runner.coins)
  const out = { ...remote }
  for (const key of ['gap', 'goal', 'date', 'study']) out[key] = pick(start[key], local[key], remote[key])
  out.view = mapBoth(local.view, remote.view, (a, b, gap) => pick(start.view[gap], a, b))
  for (const key of ['subjects', 'mistakes']) {
    // Removed on one device and untouched on the other means resolved.
    const old = new Set(start[key]), here = new Set(local[key]), there = new Set(remote[key])
    out[key] = union(remote[key], local[key]).filter((id) => !old.has(id) || (here.has(id) && there.has(id)))
  }
  for (const key of ['clips', 'cases', 'solved']) out[key] = { ...remote[key], ...local[key] }
  out.worn = mapBoth(local.worn, remote.worn, (a, b, k) => pick(start.worn[k], a, b) ?? null)
  out.done = mapBoth(local.done, remote.done, high)
  out.arcade = scores('arcade', Math.max)
  out.vault = scores('vault', Math.min)
  out.flash = chooseEntry('flash', (a, b) => a && b ? high(a, b) : 0)
  out.memo = chooseEntry('memo', (a, b) => a[1] < b[1] ? a : b)
  out.days = days
  out.correct = earned(start.correct, local.correct, remote.correct)
  out.total = earned(start.total, local.total, remote.total)
  out.results = combineResults(base?.results, local.results, remote.results)
  out.runner = runner
  return out
}
