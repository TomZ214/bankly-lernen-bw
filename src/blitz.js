import list from './blitz.json'
import { findField, paths } from './model'
import { deal } from './run-deck.js'

// Short questions for "Fino Run". Saved progress refers to the IDs. Never change or reuse an ID.
const tight = (text) => text.replace(/ (?=[€%])/g, '\u00a0')
export const blitz = list.map(({ id, lf, lesson, calc = false, q }) => {
  const [prompt, a, b, c, explanation] = q.map(tight)
  return { id, lf, lesson, calc, prompt, options: [a, b, c], explanation }
})
export const LEARNED = 3
export const pool = (gap, lf) =>
  blitz.filter((q) => (lf ? q.lf === lf : findField(q.lf).gap === gap))
// A field needs enough questions for a whole run without repetition.
export const runFields = (gap) => paths[gap].filter((lf) => pool(gap, lf).length >= 16)
export const learned = (gap, flash, lf) => pool(gap, lf).filter((q) => flash[q.id] >= LEARNED).length

export function deck(gap, lf, flash, recent) {
  const cards = deal(pool(gap, lf), flash, recent)
  let i = 0
  return () => cards[i++ % cards.length]
}
// A question that was right only at the second attempt still comes first in the next run.
export const recall = (flash, answers) =>
  answers.reduce(
    (now, { q, ok, again }) => ({ ...now, [q.id]: ok && !again ? Math.min(LEARNED, (now[q.id] || 0) + 1) : 0 }),
    flash,
  )
