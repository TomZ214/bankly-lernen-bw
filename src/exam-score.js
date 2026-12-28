// BankkflAusbV §§ 15 and 16. Order matches the input fields, weights are percentages of the whole exam.
export const areas = [
  { title: 'Konten führen und Anschaffungen finanzieren', short: 'GAP 1 · Konten und Kredite', weight: 20 },
  { title: 'Vermögen aufbauen und Risiken absichern', short: 'Vermögen und Risiken', weight: 20, oral: true },
  { title: 'Finanzierungsvorhaben begleiten', short: 'Finanzierung', weight: 20, oral: true },
  { title: 'Kunden beraten', short: 'Kunden beraten', weight: 30 },
  { title: 'Wirtschafts- und Sozialkunde', short: 'WiSo', weight: 10, oral: true },
]

export const marks = [
  [92, 'sehr gut'],
  [81, 'gut'],
  [67, 'befriedigend'],
  [50, 'ausreichend'],
  [30, 'mangelhaft'],
  [0, 'ungenügend'],
]
export function mark(points) {
  const i = marks.findIndex(([from]) => points >= from)
  return i + 1 + ' (' + marks[i][1] + ')'
}

// An empty field is an unknown. Zero is an actual result.
export function readPoints(value) {
  const s = value.trim()
  if (!s) return null
  return /^\d{1,3}$/.test(s) && Number(s) <= 100 ? Number(s) : NaN
}

// Keep the oral 2:1 weighting as integer thirds through every comparison.
function grade(points, scale = 1) {
  const part = points.slice(1)
  const sum = part.reduce((total, p, i) => total + areas[i + 1].weight * p, 0)
  const total = (sum + points[0] * areas[0].weight) / (100 * scale)
  const second = sum / (80 * scale)
  const enough = part.filter(p => p >= 50 * scale).length
  const below = part.filter(p => p < 30 * scale).length
  return { total, second, enough, below, passed: total >= 50 && second >= 50 && enough >= 3 && !below }
}

// Show each possible single alternative separately. Never combine two oral supplements.
function supplements(points) {
  const out = []
  const scaled = points.map(p => p * 3)
  for (const [i, area] of areas.entries()) {
    if (!area.oral || points[i] >= 50) continue
    for (let oral = 0; oral <= 100; oral++) {
      scaled[i] = points[i] * 2 + oral
      if (grade(scaled, 3).passed) {
        out.push({ area, oral })
        break
      }
    }
    scaled[i] = points[i] * 3
  }
  return out
}

export function simulate(points, target) {
  if (points.length !== areas.length || points.some(n => n !== null && (!Number.isInteger(n) || n < 0 || n > 100))) return null
  const missing = areas.filter((_, i) => points[i] === null)
  if (!missing.length) {
    const result = grade(points)
    return { ...result, missing, alternatives: result.passed ? [] : supplements(points) }
  }
  // With the same score in each blank, the first passing combination is the minimum.
  for (let n = 0; n <= 100; n++) {
    const result = grade(points.map(p => p ?? n))
    const meets = result.passed && result.total >= target
    if (meets || n === 100) return { ...result, missing, needed: meets ? n : null, alternatives: [] }
  }
}
