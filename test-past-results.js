import assert from 'node:assert/strict'
import { pastExams } from './src/past-exams.js'
import { pastResults } from './src/past-results.js'

// IHK-Landesdaten BW vom 29.12.2026, ungerundet in der Reihenfolge
// Teilnehmende, bestanden, Gesamtprüfung, Fach 5071, Fach 8337, Fach 8338.
const raw = {
  s2026: [922, 897, 75.164856, 80.08792, 71.33869, 72.95391],
  w2025: [853, 819, 70.135994, 74.05606, 65.405815, 70.20208],
  s2025: [831, 821, 76.13959, 74.40405, 73.279045, 77.60812],
  w2024: [681, 664, 71.31131, 69.65224, 73.03499, 66.77293],
  s2024: [807, 800, 76.54523, 80.25153, 74.63457, 72.741974],
  w2023: [608, 598, 73.46546, 73.72032, 70.04583, 72.642624],
  s2023: [842, 830, 76.345604, 78.09871, 72.84042, 73.82291],
  w2022: [714, 697, 71.85854, 72.73269, 70.45897, 66.32267],
  s2022: [872, 864, 78.73853, 78.26202, 79.29533, 77.68457],
}

assert.deepEqual(Object.keys(pastResults), Object.keys(raw))
assert.deepEqual(Object.keys(pastResults), pastExams[2].map(exam => exam.id))
for (const { id, label } of pastExams[2]) {
  const { bericht, ...scores } = pastResults[id]
  const [teilgenommen, bestanden, gesamt, wiso, vermoegen, finanzierung] = raw[id]
  assert.deepEqual(scores, {
    teilgenommen, bestanden, gesamt: Math.round(gesamt),
    vermoegen: Math.round(vermoegen), finanzierung: Math.round(finanzierung), wiso: Math.round(wiso),
  }, label)

  const url = new URL(bericht)
  assert.equal(url.origin + url.pathname, 'https://pes.ihk.de/auswertung', label)
  assert.deepEqual(Object.fromEntries(url.searchParams), {
    knr: '82161242827B703E6ACF9C726942A1E4',
    jobId: '701600000000',
    pruefungsJahr: label.match(/\d{4}/)[0],
    pruefungsTermin: label.startsWith('Winter') ? '4' : '2',
    dihkGruppe: '409',
    jobBez: 'Bankkaufmann/Bankkauffrau  (VO: 2020)',
  }, label)
}
console.log('IHK-Landesergebnisse BW für neun Abschlusstermine und Berichtslinks geprüft.')
