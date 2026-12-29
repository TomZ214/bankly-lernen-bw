import { day, isDay, plural, sample } from './model'

// Days until a question comes back. It moves on one step each time it is still known when it is due.
const gaps = [1, 3, 7, 14, 30, 60, 120]
export const isNote = (n) => Array.isArray(n) && n.length === 2 && Number.isInteger(n[0]) && n[0] >= 0 && n[0] < gaps.length && isDay(n[1])
const noteOf = (memo, id) => (isNote(memo[id]) ? memo[id] : null)

// Wrong answers get a note. Unanswered exam questions only enter the error book.
export function answeredIds({ memo }, pool) {
  const ids = new Set()
  for (const { id } of pool) if (noteOf(memo, id)) ids.add(id)
  return ids
}

// A day further ahead than the step allows comes from a clock that was wrong.
// Compute each step's latest possible date at most once per scan. Never
// retain deadlines across days or a change to the device clock.
function dueOn(on) {
  const latest = []
  return ([step, date]) => date <= on || date > (latest[step] ??= day(gaps[step]))
}

// memo: question ID -> [step, day on which it is due]
export function remember(memo, qs, isRight) {
  const next = { ...memo }
  const isDue = dueOn(day())
  qs.forEach((q, i) => {
    const note = noteOf(memo, q.id)
    if (!isRight(q, i)) next[q.id] = [0, day(gaps[0])]
    // Repeating a question before its day proves nothing yet.
    else if (!note || isDue(note)) {
      const step = note ? Math.min(note[0] + 1, gaps.length - 1) : 0
      next[q.id] = [step, day(gaps[step])]
    }
  })
  return next
}
// One next appointment per question. Overdue entries and dates beyond the
// current step (e.g. after a clock correction) follow the same rules as review().
export function schedule(data, pool) {
  const today = day()
  const isDue = dueOn(today)
  const open = new Set(data.mistakes)
  const byDay = new Map()
  let errors = 0
  let overdue = 0
  for (const q of pool) {
    if (open.has(q.id)) {
      errors++
      continue
    }
    const note = noteOf(data.memo, q.id)
    if (!note) continue
    if (note[1] < today) overdue++
    const date = isDue(note) ? today : note[1]
    if (!byDay.has(date)) byDay.set(date, [])
    byDay.get(date).push(q)
  }
  return { byDay, errors, overdue }
}

// Statistics only need a count. No second pass or sorted list of questions.
export function memoryStats(data, pool) {
  const open = new Set(data.mistakes)
  const parts = [0, 0, 0]
  const byTomorrow = dueOn(day(1))
  let soon = 0
  for (const q of pool) {
    const note = noteOf(data.memo, q.id)
    if (!note) continue
    const missed = open.has(q.id)
    parts[missed || note[0] < 2 ? 0 : note[0] < 4 ? 1 : 2]++
    if (!missed && byTomorrow(note)) soon++
  }
  return { parts, soon }
}
// One round of open mistakes and questions that are due today. Neither crowds out the other.
export function review(data, pool) {
  const open = new Set(data.mistakes)
  const isDue = dueOn(day())
  const errors = []
  const due = []
  for (const q of pool) {
    if (open.has(q.id)) errors.push(q)
    else {
      const note = noteOf(data.memo, q.id)
      if (note && isDue(note)) due.push(q)
    }
  }
  due.sort((a, b) => {
    const x = data.memo[a.id]
    const y = data.memo[b.id]
    return x[1] < y[1] ? -1 : x[1] > y[1] ? 1 : x[0] - y[0]
  })
  const n = errors.length,
    all = n + due.length
  if (!all) return null
  const share = due.length ? Math.max(6, 10 - due.length) : 10
  const first = sample(errors, share)
  return {
    title: due.length ? 'Wissen auffrischen' : 'Fehler wiederholen',
    info:
      n && due.length
        ? n + ' Fehler · ' + due.length + ' zum Auffrischen'
        : all > 10
          ? '10 von ' + all + ' Fragen'
          : n
            ? plural(n, 'offene Frage', 'offene Fragen')
            : plural(all, 'Frage ist', 'Fragen sind') + ' heute dran',
    qs: sample([...first, ...due.slice(0, 10 - first.length)]),
  }
}
