import { canClaimBonus } from './season.js'

// Only these activities award XP just once, even if completed on two devices.
export const awardXP = { clips: 10, cases: 15, solved: 15 }

export function firstAward(data, group, id, today) {
  if (data[group][id]) return {}
  return {
    [group]: { ...data[group], [id]: true },
    days: { ...data.days, [today]: (data.days[today] || 0) + awardXP[group] },
    awardDays: { ...data.awardDays, [group + ':' + id]: today },
  }
}

// Optional metadata. A damaged reference must never invalidate a usable backup.
export function validAwardDays(data) {
  const valid = {}
  const sum = {}
  for (const [key, date] of Object.entries(data.awardDays || {})) {
    const [group, id, extra] = key.split(':')
    if (extra !== undefined || !Object.hasOwn(awardXP, group) || data[group]?.[id] !== true) continue
    if (typeof date !== 'string' || !/^\d{4}-\d\d-\d\d$/.test(date) || !data.days[date]) continue
    valid[key] = date
    sum[date] = (sum[date] || 0) + awardXP[group]
  }
  for (const [key, d] of Object.entries(valid)) if (sum[d] > data.days[d]) delete valid[key]
  return valid
}

// Another device can correct a previously shared award to a different
// day while this device is offline. Reconcile only the moved awards as
// independent credits again, so their old date is no longer an XP floor.
export function awardCheckpoint(base, local, remote) {
  let shared = base
  for (const [key, date] of Object.entries(base?.awardDays || {})) {
    const left = local.awardDays?.[key], right = remote.awardDays?.[key]
    if (!left || !right || (left === date && right === date)) continue
    const [group, id] = key.split(':')
    if (!Object.hasOwn(awardXP, group) || !base[group]?.[id] || !(shared.days[date] >= awardXP[group])) continue
    if (shared === base) shared = { ...base, days: { ...base.days } }
    if (shared[group] === base[group]) shared[group] = { ...base[group] }
    delete shared[group][id]
    shared.days[date] -= awardXP[group]
    if (!shared.days[date]) delete shared.days[date]
  }
  return shared
}

// 'days' is the new ledger, never a device's saved copy. Try the later credit
// first. At a month boundary the other day may be the only safe choice, even
// for a bonus earned the following day through the streak.
export function reconcileAwards(base, local, remote, days) {
  const dates = { ...remote.awardDays, ...local.awardDays }
  if (!base) return dates
  const duplicates = []
  for (const [group, xp] of Object.entries(awardXP)) {
    for (const id of Object.keys(local[group])) {
      if (base[group][id] || !remote[group][id]) continue
      const key = group + ':' + id
      const left = local.awardDays?.[key], right = remote.awardDays?.[key]
      duplicates.push({ key, xp, left, right })
    }
  }
  if (!duplicates.length) return dates

  const claimed = [...new Set([...(local.runner.bonuses || []), ...(remote.runner.bonuses || [])])]
  // For a legacy credit only its own device's undated growth can be used.
  // Reserve every known credit, including other cases on the same day.
  function untracked(profile) {
    const free = new Map(Object.entries(profile.days).map(([d, n]) => [d, n - (base.days[d] || 0)]))
    for (const [key, d] of Object.entries(profile.awardDays || {})) {
      const [group, id] = key.split(':')
      if (profile[group]?.[id] && !base[group]?.[id]) free.set(d, free.get(d) - awardXP[group])
    }
    return free
  }
  const a = untracked(local), b = untracked(remote)
  const remove = (date, xp, probe = false) => {
    const before = days[date] || 0
    if (before - (base.days[date] || 0) < xp) return false
    days[date] -= xp
    if (!days[date] && !(date in base.days)) delete days[date]
    const safe = claimed.every((id) => canClaimBonus(days, id))
    if (probe || !safe) days[date] = before
    return safe
  }
  // Old saves had no timestamps. Prefer dates where both devices gained
  // enough XP, then use a whole credit on one day. Never split across days.
  const legacy = (xp, left, right) => {
    const candidates = []
    for (const d of Object.keys(days).sort().reverse()) {
      const l = !left && a.get(d) >= xp
      const r = !right && b.get(d) >= xp
      if (l || r) candidates.push({ d, common: l && r, source: l ? a : b })
    }
    return candidates.sort((x, y) => y.common - x.common)
  }
  // Fixed dates first, then larger awards. A smaller award may fit on either
  // side of a pass threshold while a larger one fits only on one side.
  for (const item of duplicates) {
    const { left, right, xp } = item
    if (!left || !right) item.choices = 3
    else if (left === right) item.choices = 0
    else item.choices = claimed.length && (!remove(left, xp, true) || !remove(right, xp, true)) ? 1 : 2
  }
  duplicates.sort((x, y) => x.choices - y.choices || y.xp - x.xp || x.key.localeCompare(y.key))
  for (const { key, xp, left, right } of duplicates) {
    if (left && right) {
      const [first, last] = [left, right].sort()
      dates[key] = first
      // Retain already spent bonuses if neither adjustment would give a valid profile.
      if (!remove(last, xp) && last !== first && remove(first, xp)) dates[key] = last
    } else if ((left || right) && remove(left || right, xp)) {
      delete dates[key]
    } else {
      for (const { d, source } of legacy(xp, left, right)) {
        if (!remove(d, xp)) continue
        source.set(d, source.get(d) - xp)
        break
      }
    }
  }
  return dates
}
