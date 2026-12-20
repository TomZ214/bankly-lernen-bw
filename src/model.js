import early from './early.json'
import late from './late.json'
import bw from './bw.json'
import extra1 from './extra1.json'
import extra2 from './extra2.json'
import extraBW from './extraBW.json'
import praxis from './praxis.json'
const extra = [...extra1, ...extra2, ...extraBW, ...praxis]
const recent = new Set(praxis.flatMap((f) => f.lessons))
// Append new material so saved lesson and question IDs remain stable.
export const fields = [...early, ...late, ...bw].map((f) => ({
  ...f,
  gap: f.lf <= 5 || f.lf === 'A' ? 1 : 2,
  lessons: [...f.lessons, ...extra.filter((x) => x.lf === f.lf).flatMap((x) => x.lessons)].map((l, i) => ({
    recent: recent.has(l),
    advanced: Math.max(0, i - f.lessons.length + 1),
    ...l,
    id: f.lf + '-' + i,
    lf: f.lf,
    qs: l.q.map(([prompt, answer, b, c, explanation], n) => ({
      prompt,
      examField: l.examField,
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
export { sample } from './random.js'
export const paths = { 1: [2, 3, 4, 5, 1, 'A'], 2: [8, 9, 12, 13, 6, 7, 10, 11, 'W', 'B'] }
export const label = (lf) =>
  typeof lf === 'number' ? 'Lernfeld ' + lf : lf === 'W' ? 'WiSo BW' : 'Praxis BW'
export const defaults = {
  gap: 1,
  theme: 'system',
  vault: {},
  worn: {},
  cases: {},
  hints: true,
  startAnimation: true,
  introduced: false,
  arcade: {},
  clips: {},
  solved: {},
  subjects: [],
  study: false,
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
export function restore(storageKey = key) {
  try {
    return { ...defaults, ...JSON.parse(localStorage.getItem(storageKey)) }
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
