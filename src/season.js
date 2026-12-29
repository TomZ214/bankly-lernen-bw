// Earned rewards are reconstructed from the XP ledger, including older backups.
const editions = [
  ['Eiskristall', '#368acc', 'Eisblau', 'Polarfuchs'],
  ['Rubin', '#cb466a', 'Rubinrot', 'Rubinfuchs'],
  ['Kleeblatt', '#299865', 'Kleegrün', 'Glücksfuchs'],
  ['Kirschblüte', '#bc5289', 'Kirschrosa', 'Blütenfuchs'],
  ['Smaragd', '#008779', 'Smaragdgrün', 'Waldfuchs'],
  ['Sommerwind', '#0f91b2', 'Lagune', 'Wellenfuchs'],
  ['Sonnenlicht', '#cf711b', 'Bernstein', 'Sonnenfuchs'],
  ['Koralle', '#db5944', 'Koralle', 'Rifffuchs'],
  ['Weinberg', '#9254ad', 'Traube', 'Bergfuchs'],
  ['Herbstgold', '#ba601e', 'Kupfer', 'Goldfuchs'],
  ['Sternennacht', '#5654be', 'Indigo', 'Sternenfuchs'],
  ['Nordlicht', '#3974cb', 'Polarblau', 'Winterfuchs'],
]
export const targets = [20, 60, 120, 200, 300, 450]
export const runTarget = targets[1]
const fmt = new Intl.DateTimeFormat('de-DE', { month: 'long', year: 'numeric' })

function streakBonus(days, date) {
  const prev = new Date(date + 'T00:00:00Z')
  prev.setUTCDate(prev.getUTCDate() - 1)
  if (!(prev.getUTCFullYear() >= 0 && prev.getUTCFullYear() <= 9999)) return 0
  return prev.toISOString().slice(0, 10) in days ? 5 : 0
}

// A public playtest shortcut only. It never grants account rights, XP or pass rewards.
const runCodeKey = 'bankly.fino.dev'
export function runCodeActive() {
  try {
    return localStorage.getItem(runCodeKey) === 'on'
  } catch {
    return false
  }
}
// A device unlock never changes a profile, so listen for it separately.
export function watchRunCode(refresh) {
  const change = (e) => {
    if (e.key === runCodeKey || e.key === null) refresh()
  }
  const visible = () => {
    if (!document.hidden) refresh()
  }
  window.addEventListener('storage', change)
  window.addEventListener('pageshow', visible)
  document.addEventListener('visibilitychange', visible)
  return () => {
    window.removeEventListener('storage', change)
    window.removeEventListener('pageshow', visible)
    document.removeEventListener('visibilitychange', visible)
  }
}
export function setRunCode(code) {
  if (code !== '7094') return false
  localStorage.setItem(runCodeKey, 'on')
  return true
}

export function canRun(data, currentMonth) {
  return earnedRun(data, currentMonth) || runCodeActive()
}

// Keep prior players, even after a zero-XP run. A graphics setting isn't a run.
// Otherwise the same monthly ledger as the pass grants permanent access.
function earnedRun({ days, arcade, runner }, currentMonth) {
  if (
    arcade?.['run-1']?.count > 0 ||
    arcade?.['run-2']?.count > 0 ||
    runner?.best > 0 ||
    runner?.coins > 0 ||
    runner?.recent?.length ||
    runner?.hats?.length
  ) return true
  return [...monthlyPoints(days, currentMonth).values()].some((points) => points >= runTarget)
}

function monthlyPoints(days, currentMonth) {
  const totals = new Map()
  for (const [date, xp] of Object.entries(days)) {
    const month = date.slice(0, 7)
    if (month > currentMonth) continue
    const points = (totals.get(month) || 0) + xp + streakBonus(days, date)
    totals.set(month, points)
  }
  return totals
}

export function season(days, month) {
  const [year, m] = month.split('-').map(Number)
  const [name, color, shade, fox] = editions[m - 1]
  const label = fmt.format(new Date(year, m - 1, 1))
  const daily = []
  let xp = 0,
    bonus = 0
  for (const [date, value] of Object.entries(days)) {
    if (!date.startsWith(month + '-')) continue
    daily.push(value)
    xp += value
    bonus += streakBonus(days, date)
  }
  const points = xp + bonus
  const prizes = [
    ['avatar', 'Fino in ' + shade, 'Outfit', 'fino'],
    ['title', fox, 'Profiltitel', 'name'],
    ['scene', name + ' über der Stadt', 'Lernpfad', 'day'],
    ['avatar', name + '-Wappen', 'Fliegeroutfit', 'shield'],
    ['scene', 'Nacht in ' + shade, 'Lernpfad', 'night'],
    [
      'title',
      'Meisterfuchs · ' + String(m).padStart(2, '0') + '/' + String(year).slice(-2),
      'Goldtitel',
      'master',
    ],
  ].map(([kind, title, type, style], i) => ({
    id: month + '-' + i,
    kind,
    title,
    type,
    style,
    color,
    month,
    target: targets[i],
    open: points >= targets[i],
  }))
  const level = prizes.filter((r) => r.open).length
  const missions = [
    [
      'avatar',
      'Fino im All',
      'Raumanzug',
      'space',
      'Verdiene 50 XP an einem Tag.',
      Math.max(0, ...daily),
      50,
      'XP',
    ],
    [
      'trail',
      'Sternenspur',
      'Lernpfad',
      'trail',
      'Lerne an drei verschiedenen Tagen.',
      daily.length,
      3,
      'Tage',
    ],
    [
      'celebration',
      'Sternenregen',
      'Erfolgseffekt',
      'burst',
      'Erreiche an fünf Tagen jeweils 20 XP.',
      daily.filter((v) => v >= 20).length,
      5,
      'Tage',
    ],
  ].map(([kind, title, type, style, task, amount, goal, unit], i) => ({
    id: month + '-' + (6 + i),
    kind,
    title,
    type,
    style,
    color,
    month,
    task,
    amount: Math.min(goal, amount),
    goal,
    unit,
    open: amount >= goal,
  }))
  return {
    name,
    color,
    label,
    xp,
    bonus,
    points,
    prizes,
    missions,
    rewards: [...prizes, ...missions],
    level,
    next: prizes[level],
  }
}
export function equipment(data) {
  const worn = {}
  for (const [kind, id] of Object.entries(data.worn)) {
    if (typeof id !== 'string' || !/^\d{4}-(0[1-9]|1[0-2])-[0-8]$/.test(id)) continue
    const reward = season(data.days, id.slice(0, 7)).rewards[Number(id.at(-1))]
    if (reward.open && reward.kind === kind) worn[kind] = reward
  }
  return worn
}

// Each award is linked to its original month, independent of the current
// balance. Buying an item can never make a spent bonus available again.
export function bonusAmount(id) {
  if (typeof id !== 'string' || !/^\d{4}-(0[1-9]|1[0-2])-[35]$/.test(id)) return 0
  return id.endsWith('-3') ? 800 : 1700
}

export function canClaimBonus(days, id) {
  return !!bonusAmount(id) && season(days, id.slice(0, 7)).prizes[Number(id.at(-1))].open
}

// One pass over the ledger, including earlier seasons, for the home shortcut.
export function unclaimedCoins({ days, runner }, month) {
  const claimed = new Set(runner.bonuses)
  let amount = 0
  for (const [key, points] of monthlyPoints(days, month)) {
    for (const tier of [3, 5]) {
      const id = key + '-' + tier
      if (points >= targets[tier] && !claimed.has(id)) amount += bonusAmount(id)
    }
  }
  return amount
}

export function claimBonus({ days, runner = {} }, id) {
  const { bonuses = [], coins = 0 } = runner
  if (bonuses.includes(id) || !canClaimBonus(days, id)) return runner
  const balance = coins + bonusAmount(id)
  if (!Number.isSafeInteger(balance)) return runner
  return { ...runner, coins: balance, bonuses: [...bonuses, id] }
}
