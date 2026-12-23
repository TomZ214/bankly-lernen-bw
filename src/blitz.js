import list from './blitz.json'
import { findField, paths } from './model'
import { sample } from './random.js'

// Short questions for "Fino rennt". Saved progress refers to the IDs. Never change or reuse an ID.
const tight = (text) => text.replace(/ (?=[€%])/g, '\u00a0')
export const blitz = list.map(({ id, lf, lesson, q }) => {
  const [prompt, a, b, c, explanation] = q.map(tight)
  return { id, lf, lesson, prompt, options: [a, b, c], explanation }
})
export const LEARNED = 3
export const pool = (gap, lf) =>
  blitz.filter((q) => (lf ? q.lf === lf : findField(q.lf).gap === gap))
// A field needs enough questions for a whole run without repetition.
export const runFields = (gap) => paths[gap].filter((lf) => pool(gap, lf).length >= 16)
export const learned = (gap, flash) => pool(gap).filter((q) => flash[q.id] >= LEARNED).length

// Missed questions come first, then new ones, then those answered correctly the fewest times.
export function deck(gap, lf, flash) {
  const all = sample(pool(gap, lf))
  const missed = all.filter((q) => flash[q.id] === 0).slice(0, 4)
  const rest = all
    .filter((q) => !missed.includes(q))
    .sort((a, b) => (flash[a.id] ?? 0.5) - (flash[b.id] ?? 0.5))
  const first = rest.slice(0, 12 - missed.length)
  const cards = [...sample([...missed, ...first]), ...rest.slice(first.length)]
  let i = 0
  return () => cards[i++ % cards.length]
}
// A question that was right only at the second attempt still comes first in the next run.
export const recall = (flash, answers) =>
  answers.reduce(
    (now, { q, ok, again }) => ({ ...now, [q.id]: ok && !again ? Math.min(LEARNED, (now[q.id] || 0) + 1) : 0 }),
    flash,
  )
