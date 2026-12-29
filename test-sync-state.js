import assert from 'node:assert/strict'
import { progressOf, withProgress, mergeProgress } from './src/progress.js'
import { exchange } from './src/sync.js'
import { firstAward, validAwardDays } from './src/awards.js'
import { canClaimBonus, bonusAmount } from './src/season.js'
import { endpoint, mockStore } from './test-cloud-store.js'

const empty = progressOf({
  gap: 1, view: { 1: 2, 2: 8 }, subjects: [], study: false, goal: 30, date: '', days: {},
  total: 0, correct: 0, done: {}, results: [], mistakes: [], memo: {}, clips: {}, solved: {},
  cases: {}, worn: {}, vault: {}, arcade: {}, flash: {}, runner: {},
})
const day = '2026-04-04'
// A guide and the original case have different IDs. One guided case on two devices still earns 15 XP.
const fromPhone = { ...empty, days: { [day]: 15 }, solved: { '7-buchung': true } }
const fromDesk = { ...empty, days: { [day]: 30 }, solved: { 7: true, '7-buchung': true } }
const combinedCases = mergeProgress(empty, fromPhone, fromDesk, empty)
assert.deepEqual(combinedCases.solved, fromDesk.solved)
assert.deepEqual(combinedCases.days, { [day]: 30 })

// A duplicate on one day must not consume the XP from a lesson on the next.
const award = (profile, group, id, d) => ({ ...profile, ...firstAward(profile, group, id, d) })
const old = '2026-03-30', yesterday = '2026-03-31', today = '2026-04-01'
const mergeBoth = (start, a, b, days, dates) => {
  const snapshot = structuredClone([start, a, b])
  for (const [left, right] of [[a, b], [b, a]]) {
    const merged = mergeProgress(start, left, right, empty)
    assert.deepEqual(merged.days, days)
    if (dates) assert.deepEqual(merged.awardDays, dates)
    assert.deepEqual(validAwardDays(merged), merged.awardDays || {})
    const claims = new Set([...(a.runner.bonuses || []), ...(b.runner.bonuses || [])])
    for (const id of claims) assert(canClaimBonus(merged.days, id))
    assert.deepEqual(mergeProgress(merged, merged, merged, empty), merged)
  }
  assert.deepEqual([start, a, b], snapshot)
}
const once = award(empty, 'solved', '7-buchung', yesterday)
const acrossDays = { ...once, days: { [yesterday]: 15, [today]: 25 } }
assert.deepEqual(award(acrossDays, 'solved', '7-buchung', today), acrossDays)
mergeBoth(empty, acrossDays, once, acrossDays.days, once.awardDays)
mergeBoth(empty, acrossDays, award(empty, 'solved', '7-buchung', today), acrossDays.days, once.awardDays)
mergeBoth(empty, { ...acrossDays, awardDays: undefined }, { ...once, awardDays: undefined }, acrossDays.days)
assert(!Object.hasOwn(progressOf(empty), 'awardDays'))
assert.deepEqual(withProgress(once, empty).awardDays, {})
assert.deepEqual(validAwardDays({
  ...once, clips: { rate: true }, awardDays: { ...once.awardDays, 'clips:rate': yesterday },
}), {})

// A second device learns that a one-time award moved to an earlier day while
// it was offline. A local edit must not bring the stale credit back.
const first = award(empty, 'clips', 'zins', old)
const stale = award(empty, 'clips', 'zins', yesterday)
mergeBoth(stale, { ...stale, goal: 50 }, first, first.days, first.awardDays)
const distinct = award(stale, 'clips', 'rate', yesterday)
mergeBoth(stale, distinct, first, { [old]: 10, [yesterday]: 10 }, { ...distinct.awardDays, ...first.awardDays })
mergeBoth(stale, { ...first, goal: 15 }, { ...first, study: true }, first.days, first.awardDays)
const extra = { ...stale, days: { [yesterday]: 35 } }
mergeBoth(stale, extra, { ...first, days: { [old]: 10, [yesterday]: 25 } },
  { [old]: 10, [yesterday]: 50 }, first.awardDays)

// A claimed bonus can depend on the very last day of the previous month.
const earned = (profile, ...ids) => ({
  ...profile, runner: { bonuses: ids, coins: ids.reduce((n, id) => n + bonusAmount(id), 0) },
})
const march = '2026-03-3', april = '2026-04-3'
const earlier = award(empty, 'cases', '2026-03', old)
const later = award({ ...empty, days: { [today]: 195 } }, 'cases', '2026-03', yesterday)
mergeBoth(empty, earlier, earned(later, april), later.days, later.awardDays)
// A move may need to keep the later day to preserve a claimed streak bonus.
mergeBoth(earlier, { ...earlier, goal: 15 }, earned(later, april), later.days, later.awardDays)
// Do not consume a later, unrelated case when the video on the other device has no timestamp.
const start = { ...empty, days: { [old]: 190 } }
const film = earned(award(start, 'clips', 'zins', yesterday), march)
const separate = award(film, 'solved', '7-buchung', '2026-04-15')
const legacyFilm = { ...start, clips: { zins: true }, days: { ...start.days, [today]: 10 } }
mergeBoth(start, separate, legacyFilm, separate.days, separate.awardDays)
// Two independent credits must not both be subtracted from the same limited month.
const two = (a, b) => award(award(empty, 'clips', 'rate', a), 'clips', 'zins', b)
const may = '2026-05-15'
const leftFilm = earned({ ...two(old, may), days: { [old]: 10, [may]: 200 } }, '2026-05-3')
const rightFilm = earned({ ...two(today, today), days: { [today]: 210 } }, april)
mergeBoth(empty, leftFilm, rightFilm, { [may]: 200, [today]: 200 }, { 'clips:rate': today, 'clips:zins': may })
// If neither side has room for a deduction, preserve both spent bonuses and a valid backup.
const paid = (d, bonus) => earned({ ...award(empty, 'solved', '7-buchung', d), days: { [d]: 200 } }, bonus)
mergeBoth(empty, paid(old, march), paid('2026-04-15', april), { [old]: 200, '2026-04-15': 200 })

const cloud = mockStore()
const api = endpoint(cloud, 'anna')
const profile = (xp, id, fields) => ({
  ...empty, days: { [day]: xp }, total: 5, correct: 4, done: { [id]: 4 },
  results: [{ day, title: 'Runde', correct: 4, total: 5, exam: false }], ...fields,
})
function device(initial = empty) {
  let state = { device: crypto.randomUUID(), mode: 'on', base: empty }
  let local = structuredClone(initial)
  const io = {
    empty, state: () => state, local: () => local, validate: (b) => b.profile,
    save: (s) => { state = structuredClone(s) }, adopt: (l) => { local = structuredClone(l) },
    busy: () => false, request: api,
  }
  return io
}
const a = device(profile(25, '1-0', { runner: { best: 44, coins: 950 }, mistakes: ['1-0-0'] }))
const b = device()
assert.equal(await exchange(a), 'current')
assert.equal(await exchange(b), 'current')
assert.deepEqual(a.local(), b.local())
assert.equal((await api('GET', b.state().revision)).unchanged, true)
assert.deepEqual(await endpoint(cloud, 'ben')('GET'), { revision: null })
const failed = async (promise, status) => assert.rejects(promise, (code) => code === status)
await failed(api('PUT', a.state().revision, { version: 2, profile: empty, receipts: { bad: {} } }), 400)
await failed(api('DELETE', 'old'), 409)

// Two devices finish work independently. Even identical-looking results count twice,
// but a one-time case, cosmetic unlock, or bonus may only be credited once.
const round = { day, title: 'Runde', correct: 4, total: 5, exam: false }
const addition = (profile, lesson, xp) => ({
  ...profile, days: { [day]: profile.days[day] + xp },
  done: { ...profile.done, [lesson]: 5 }, total: profile.total + 5, correct: profile.correct + 4,
  results: [round, ...profile.results], runner: { ...profile.runner, hats: ['muetze'], coins: 150 },
  solved: { '3': true },
})
a.adopt({ ...addition(a.local(), '2-0', 40), mistakes: [], goal: 50 })
b.adopt({ ...addition(b.local(), '1-1', 35), subjects: ['2-0'], study: true })
const record = (io) => exchange(io, false)
assert.deepEqual(await Promise.all([record(a), record(b)]), ['current', 'current'])
await exchange(a)
await exchange(b)
assert.deepEqual(a.local(), b.local())
assert.deepEqual(a.local().mistakes, [])
assert.equal(a.local().days[day], 85)
assert.equal(a.local().total, 15)
assert.equal(a.local().correct, 12)
assert.equal(a.local().goal, 50)
assert.equal(a.local().study, true)
assert.equal(a.local().results.length, 3)
assert.equal(a.local().runner.coins, 150)
assert.deepEqual(a.local().done, { '1-0': 4, '2-0': 5, '1-1': 5 })

// A successful write goes unacknowledged, then device B finishes another quiz while A is down.
a.adopt({ ...a.local(), days: { [day]: 95 } })
a.request = async (...args) => {
  await api(...args)
  throw new Error('Lost response')
}
await assert.rejects(() => record(a), /Lost response/)
assert(a.state().pending)
await exchange(b)
assert.equal(b.local().days[day], 95)
b.adopt({ ...b.local(), days: { [day]: 110 } })
await record(b)
a.request = api
a.adopt({ ...a.local(), days: { [day]: 100 } })
a.busy = () => true
assert.equal(await exchange(a), 'deferred')
assert.equal(a.local().days[day], 100)
a.busy = () => false
await exchange(a)
await exchange(b)
assert.equal(b.local().days[day], 115)
assert.deepEqual(a.local(), b.local())

// Keep later answers dirty while the first upload is on the wire.
a.adopt({ ...a.local(), goal: 15 })
a.request = async (...args) => {
  const response = await api(...args)
  a.adopt({ ...a.local(), goal: 100 })
  return response
}
assert.equal(await record(a), 'again')
a.request = api
await record(a)
await exchange(b)
assert.equal(b.local().goal, 100)

// A stale, offline tab may not silently restore a deleted cloud snapshot.
const offline = device()
await exchange(offline)
offline.adopt({ ...offline.local(), days: { [day]: 150 } })
await api('DELETE', a.state().revision)
b.adopt({ ...b.local(), days: { [day]: 135 } })
assert.equal(await record(b), 'deleted')
assert.equal(b.state().mode, 'off')
assert.equal(b.local().days[day], 135)
assert.equal((await api('GET')).backup, null)

// Even if the owner restarts sync with fresh progress before the offline device reconnects,
// the deleted profile must stay local. Further updates to the new profile must still work.
const fresh = device(profile(10, '1-0'))
fresh.save({ ...fresh.state(), restart: true })
await exchange(fresh)
const another = device()
await exchange(another)
assert.deepEqual(another.local(), fresh.local())
another.adopt({ ...another.local(), goal: 50 })
await record(another)
await exchange(fresh)
assert.equal(fresh.local().goal, 50)
assert.equal((await api('GET', fresh.state().revision)).unchanged, true)
assert.equal(await record(offline), 'deleted')
assert.equal(offline.state().mode, 'off')
assert.equal(offline.local().days[day], 150)
assert.deepEqual((await api('GET')).backup.profile, fresh.local())

// A pre-upgrade deletion marker has no generation. Carry it across reactivation,
// and keep it distinct from the next deletion even if the same data is re-uploaded.
const legacy = endpoint(cloud, 'legacy')
const copy = (await api('GET')).backup
const original = await legacy('PUT', null, copy)
await cloud.setJSON('legacy', { backup: null }, { onlyIfMatch: original.revision })
const resumed = await legacy('PUT', (await legacy('GET')).revision, copy)
assert.equal((await legacy('GET', original.revision)).backup, null)
await legacy('DELETE', resumed.revision)
await legacy('PUT', (await legacy('GET')).revision, copy)
assert.equal((await legacy('GET', resumed.revision)).backup, null)
assert.deepEqual((await legacy('GET')).backup, copy)

// An offline replay moves an older ID to the back, even if the other
// device was active at the same time. Neither history should disappear.
const history = (recent) => profile(10, '1-0', { runner: { recent } })
const shared = history(['b1-1', 'b2-1', 'b3-1', 'b4-1'])
const replay = history(['b1-1', 'b3-1', 'b4-1', 'b2-1'])
const more = history(['b1-1', 'b2-1', 'b3-1', 'b4-1', 'b4-2'])
assert.deepEqual(mergeProgress(shared, replay, more, empty).runner.recent, ['b1-1', 'b3-1', 'b4-1', 'b4-2', 'b2-1'])
assert.deepEqual(mergeProgress(shared, { ...replay, goal: 50 }, { ...shared, goal: 10 }, empty).runner, replay.runner)

const existing = profile(20, '1-0', { runner: { coins: 400 } })
const imported = mergeProgress(null, existing, profile(40, '2-0'), empty)
assert.equal(imported.days[day], 40)
assert.equal(imported.results.length, 1)
assert.equal(imported.total, 5)
assert.equal(imported.runner.coins, 400)
assert.deepEqual(imported.done, { '1-0': 4, '2-0': 4 })
const phone = { ...existing, theme: 'dark', runner: { level: 1, mute: true, calm: false, coins: 400, unknown: true } }
assert.deepEqual(progressOf(phone), existing)
const restored = withProgress(phone, { ...empty, runner: { coins: 60, level: 3 } })
assert.equal(restored.theme, 'dark')
assert.deepEqual(restored.runner, { coins: 60, level: 1, mute: true, calm: false })
console.log('Konten, Offline-Konflikte, gleiche Ergebnisse, verlorene Bestätigung, parallele Antworten, Geräteeinstellungen und Löschschutz OK')
