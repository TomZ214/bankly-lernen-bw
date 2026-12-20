import early from './early.json'
import late from './late.json'
import bw from './bw.json'
export const fields = [...early, ...late, ...bw].map((f) => ({
  ...f,
  gap: f.lf <= 5 || f.lf === 'A' ? 1 : 2,
  lessons: f.lessons.map((l, i) => ({
    ...l,
    id: f.lf + '-' + i,
    lf: f.lf,
    qs: l.q.map(([prompt, answer, b, c, explanation], n) => ({
      prompt,
      answer,
      options: [answer, b, c],
      explanation,
      id: [f.lf, i, n].join('-'),
      lf: f.lf,
      title: l.title,
    })),
  })),
}))
export const findField = (lf) => fields.find((f) => f.lf === lf)
export const lessons = fields.flatMap((f) => f.lessons)
export const questions = lessons.flatMap((l) => l.qs)
export const sample = (pool, n = pool.length) => {
  const items = pool.slice()
  for (let i = items.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[items[i], items[j]] = [items[j], items[i]]
  }
  return items.slice(0, n)
}
export const paths = { 1: [2, 3, 4, 5, 1, 'A'], 2: [8, 9, 12, 13, 6, 7, 10, 11, 'W', 'B'] }
export const label = (lf) =>
  typeof lf === 'number' ? 'Lernfeld ' + lf : lf === 'W' ? 'WiSo BW' : 'Praxis BW'
export const defaults = {
  gap: 1,
  view: { 1: 2, 2: 8 },
  done: {},
  mistakes: [],
  days: {},
  goal: 30,
  results: [],
  date: '',
  correct: 0,
  total: 0,
}
export const key = 'bankly.de.v1'
export function restore() {
  try {
    return { ...defaults, ...JSON.parse(localStorage.getItem(key)) }
  } catch {
    return defaults
  }
}
export function day(offset = 0) {
  const d = new Date()
  d.setDate(d.getDate() + offset)
  return [
    d.getFullYear(),
    String(d.getMonth() + 1).padStart(2, '0'),
    String(d.getDate()).padStart(2, '0'),
  ].join('-')
}
export function streak(days) {
  let n = 0,
    from = day() in days ? 0 : 1
  while (day(-n - from) in days) n++
  return n
}
export const sum = (days) => Object.values(days).reduce((a, b) => a + b, 0)
export const score = (f, data) => f.lessons.filter((l) => data.done[l.id]).length
export const pct = (n, total) => (total ? Math.round((n / total) * 100) : 0)
