import { validAwardDays } from './awards.js'
import early from './early.json'
import late from './late.json'
import bw from './bw.json'
import extra1 from './extra1.json'
import extra2 from './extra2.json'
import extraBW from './extraBW.json'
import praxis from './praxis.json'
import mehr from './mehr.json'
// Questions with numbers in them that have nothing to calculate
const noted = new Set(
  (
    '1-2-3 1-6-2 1-10-2 1-11-0 2-4-2 2-7-3 2-12-1 2-12-2 3-10-4 3-13-0 4-10-0 4-10-1 4-10-2 4-11-4 5-10-2 5-11-3 5-12-3 ' +
    '6-1-0 6-9-2 7-7-1 7-7-2 8-3-2 8-10-2 9-9-2 10-10-4 12-1-2 12-5-2 12-7-3 W-0-2 B-0-3'
  ).split(' '),
)
const extra = [...extra1, ...extra2, ...extraBW, ...praxis, ...mehr]
const recent = new Set(mehr.flatMap((f) => f.lessons))
// Saved progress refers to the lesson IDs in the content files. Never change or reuse an ID.
export const fields = [...early, ...late, ...bw].map((f) => ({
  ...f,
  gap: f.lf <= 5 || f.lf === 'A' ? 1 : 2,
  lessons: [...f.lessons, ...extra.filter((x) => x.lf === f.lf).flatMap((x) => x.lessons)].map((l, i) => ({
    recent: recent.has(l),
    advanced: Math.max(0, i - f.lessons.length + 1),
    ...l,
    lf: f.lf,
    qs: l.q.map(([prompt, answer, b, c, explanation], n) => ({
      prompt,
      examField: l.examField,
      answer,
      options: [answer, b, c],
      explanation,
      id: l.id + '-' + n,
      calc: /\d/.test(prompt) && /\d/.test(answer) && !noted.has(l.id + '-' + n),
      lf: f.lf,
      title: l.title,
    })),
  })),
}))
const fieldById = new Map(fields.map((f) => [f.lf, f]))
export const findField = (lf) => fieldById.get(lf)
export const lessons = fields.flatMap((f) => f.lessons)
export const questions = lessons.flatMap((l) => l.qs)
export const questionsByGap = { 1: [], 2: [] }
for (const q of questions) questionsByGap[findField(q.lf).gap].push(q)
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
  started: false,
  arcade: {},
  clips: {},
  flash: {},
  runner: {},
  solved: {},
  awardDays: {},
  subjects: [],
  study: false,
  view: { 1: 2, 2: 8 },
  done: {},
  mistakes: [],
  memo: {},
  days: {},
  goal: 30,
  results: [],
  date: '',
  correct: 0,
  total: 0,
}
export const key = 'bankly.de.v1'
export const isDay = (d) =>
  typeof d === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(d) && Number.isFinite(Date.parse(d))
const kind = (v) => (v === null ? 'null' : Array.isArray(v) ? 'list' : typeof v)
// Damaged entries fall back to their default, the remaining progress is kept.
function repair(saved) {
  const data = { ...defaults, ...saved }
  for (const k in defaults) if (kind(data[k]) !== kind(defaults[k])) data[k] = defaults[k]
  if (data.runner.bonuses !== undefined && !Array.isArray(data.runner.bonuses))
    data.runner = { ...data.runner, bonuses: [] }
  if (![1, 2].includes(data.gap)) data.gap = defaults.gap
  if (![1, 2].every((n) => paths[n].includes(data.view[n]))) data.view = defaults.view
  if (data.date && !isDay(data.date)) data.date = ''
  data.awardDays = validAwardDays(data)
  return data
}
// An unreadable profile must be kept separate from an empty browser.
export function readProfile(storageKey = key) {
  let raw
  try {
    raw = localStorage.getItem(storageKey)
    if (raw === null) return null
    const saved = JSON.parse(raw)
    if (kind(saved) === 'object') return { data: repair(saved), damaged: null }
  } catch {
    if (raw === undefined) return null
  }
  return { data: defaults, damaged: raw }
}
export const restore = (storageKey = key) => readProfile(storageKey)?.data || defaults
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
const span = (date) => Math.round((Date.parse(date) - Date.parse(day())) / 86400000)
// Lessons per week needed to finish one part of the exam in time.
export function pace(gap, date, data) {
  if (!isDay(date) || date <= day()) return null
  const days = span(date)
  const open = lessons.filter((l) => findField(l.lf).gap === gap && !data.done[l.id]).length
  const perWeek = Math.min(open, Math.ceil((open * 7) / days))
  return { days, open, perWeek, tight: open / days > 3 }
}
export const plural = (n, one, many) => n + ' ' + (n === 1 ? one : many)
export const sum = (days) => Object.values(days).reduce((a, b) => a + b, 0)
export const score = (f, data) => f.lessons.filter((l) => data.done[l.id]).length
// Keeps a number and its unit on one line.
export const glue = (text) => text.replace(/(\d) (?=[€%]|XP)/g, '$1\u00a0')
export const pct = (n, total) => (total ? Math.round((n / total) * 100) : 0)
