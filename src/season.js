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
const fmt = new Intl.DateTimeFormat('de-DE', { month: 'long', year: 'numeric' })
export function season(days, month) {
  const [year, m] = month.split('-').map(Number)
  const [name, color, shade, fox] = editions[m - 1]
  const label = fmt.format(new Date(year, m - 1, 1))
  let xp = 0,
    bonus = 0
  for (const [date, value] of Object.entries(days)) {
    if (!date.startsWith(month + '-')) continue
    xp += value
    const prev = new Date(date + 'T00:00:00Z')
    prev.setUTCDate(prev.getUTCDate() - 1)
    if (
      Number.isFinite(prev.valueOf()) &&
      prev.getUTCFullYear() >= 0 &&
      prev.getUTCFullYear() <= 9999 &&
      prev.toISOString().slice(0, 10) in days
    )
      bonus += 5
  }
  const points = xp + bonus
  const prizes = [
    ['avatar', 'Fino in ' + shade, 'Profilbild', 'fino'],
    ['title', fox, 'Profiltitel', 'name'],
    ['scene', name + ' über der Stadt', 'Lernpfad', 'day'],
    ['avatar', name + '-Wappen', 'Profilbild', 'shield'],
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
  return { name, color, label, xp, bonus, points, prizes, level, next: prizes[level] }
}
export function equipment(data) {
  const worn = {}
  for (const [kind, id] of Object.entries(data.worn)) {
    if (typeof id !== 'string' || !/^\d{4}-(0[1-9]|1[0-2])-[0-5]$/.test(id)) continue
    const reward = season(data.days, id.slice(0, 7)).prizes[Number(id.at(-1))]
    if (reward.open && reward.kind === kind) worn[kind] = reward
  }
  return worn
}
