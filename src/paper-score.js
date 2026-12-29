export function hasPaperAnswer({ number, text, earned, possible }) {
  return Boolean(number.trim() || text.trim() || earned.trim() || possible.trim())
}

function points(value) {
  const raw = value.trim()
  if (!raw) return null
  if (!/^(?:\d+(?:[.,]\d{1,3})?|[.,]\d{1,3})$/.test(raw)) return NaN
  const n = Number(raw.replace(',', '.'))
  return Number.isSafeInteger(Math.round(n * 1000)) ? n : NaN
}

function check(answer) {
  const earned = points(answer.earned)
  const possible = points(answer.possible)
  // A pair of empty fields means the answer hasn't been marked. An explicit zero counts.
  if (earned === null && possible === null) return null
  if (Number.isNaN(earned) || Number.isNaN(possible)) {
    return {
      field: Number.isNaN(earned) ? 'earned' : 'possible',
      issue: 'Gib eine Zahl ab 0 mit bis zu drei Nachkommastellen ein, z. B. 2,5.',
    }
  }
  if (possible === 0) return { field: 'possible', issue: 'Es müssen mehr als 0 Punkte möglich sein.' }
  if (earned === null) return { field: 'earned', issue: 'Ergänze die erreichten Punkte.' }
  if (possible === null) return { field: 'possible', issue: 'Ergänze die möglichen Punkte.' }
  if (earned > possible) return { field: 'earned', issue: 'Du hast mehr Punkte eingetragen als möglich.' }
  return { earned, possible }
}

const format = new Intl.NumberFormat('de-DE').format
export const pointLabel = ({ earned, possible }) =>
  `${format(earned)} von ${format(possible)} ${possible === 1 ? 'Punkt' : 'Punkten'}`

export function paperScore(answers) {
  const count = answers.filter(hasPaperAnswer).length
  const rows = answers.map(check)
  const problem = rows.findIndex(row => row?.issue)
  const marked = rows.filter(Boolean)
  if (problem !== -1 || !marked.length) return { count, rows, problem, total: null }

  // Sum thousandths first. The percentage uses the sum of points, never an average of percentages.
  const sum = key => marked.reduce((total, row) => total + Math.round(row[key] * 1000), 0)
  const earned = sum('earned'), possible = sum('possible')
  const total = {
    earned: earned / 1000,
    possible: possible / 1000,
    percent: format(Math.round(1000 * earned / possible) / 10) + ' %',
    scope: count === 1 ? '1 Aufgabe bewertet' : `${marked.length} von ${count} Aufgaben bewertet`,
  }
  return { count, rows, problem, total }
}

export function paperNotes(gap, term, subject, answers) {
  const { rows, total, problem } = paperScore(answers)
  const exam = subject.minutes === null ? 'Berufsschulabschluss' : 'GAP ' + gap
  const lines = [`Bankly · ${exam} · ${term.label}`, subject.title, 'Meine Antworten']
  answers.forEach((answer, i) => {
    if (!hasPaperAnswer(answer)) return
    const number = answer.number.trim()
    lines.push('', 'Antwort ' + (i + 1) + (number ? ' · Aufgabe ' + number : ''))
    if (answer.text) lines.push(answer.text)
    if (rows[i]?.issue) {
      lines.push(`Erreicht ${answer.earned.trim() || '–'} · Möglich ${answer.possible.trim() || '–'}`, rows[i].issue)
    } else if (rows[i]) lines.push(pointLabel(rows[i]))
  })
  if (total) lines.push('', 'Selbstkontrolle · ' + total.scope, pointLabel(total) + ' · ' + total.percent, 'Kein offizielles Ergebnis.')
  if (problem !== -1) lines.push('', 'Selbstkontrolle offen. Bitte prüfe die Punkte.')
  return lines.join('\n') + '\n'
}
