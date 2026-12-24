import { day, isDay, plural, sample } from './model'

// Days until a question comes back. It moves on one step each time it is still known when it is due.
const gaps = [1, 3, 7, 14, 30, 60, 120]
export const isNote = (n) => Array.isArray(n) && n.length === 2 && Number.isInteger(n[0]) && n[0] >= 0 && n[0] < gaps.length && isDay(n[1])
const noteOf = (memo, id) => (isNote(memo[id]) ? memo[id] : null)
// A day further ahead than the step allows comes from a clock that was wrong.
const isDue = ([step, date], on = day()) => date <= on || date > day(gaps[step])

// memo: question ID -> [step, day on which it is due]
export function remember(memo, qs, isRight) {
  const next = { ...memo }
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
// Open mistakes have their own list.
export function dueQuestions(data, pool, on = day()) {
  const open = new Set(data.mistakes)
  return pool
    .map((q) => [q, noteOf(data.memo, q.id)])
    .filter(([q, note]) => note && isDue(note, on) && !open.has(q.id))
    .sort((a, b) => (a[1][1] < b[1][1] ? -1 : a[1][1] > b[1][1] ? 1 : a[1][0] - b[1][0]))
    .map(([q]) => q)
}
// Open mistakes count as fresh, whatever has been known before.
export function strengths(data, pool) {
  const open = new Set(data.mistakes)
  const count = [0, 0, 0]
  for (const q of pool) {
    const note = noteOf(data.memo, q.id)
    if (note) count[open.has(q.id) || note[0] < 2 ? 0 : note[0] < 4 ? 1 : 2]++
  }
  return count
}
// One round of open mistakes and questions that are due today. Neither crowds out the other.
export function review(data, pool) {
  const errors = pool.filter((q) => data.mistakes.includes(q.id))
  const due = dueQuestions(data, pool)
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
