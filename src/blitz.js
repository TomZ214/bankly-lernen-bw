import { findField, paths } from './model'
import { deal, RUN } from './run-deck.js'
import { blitz, LEARNED } from './run-questions'
export { blitz, LEARNED, recall } from './run-questions'

export const pool = (gap, lf) =>
  blitz.filter((q) => (lf ? q.lf === lf : findField(q.lf).gap === gap))
// A field needs enough questions for a whole run without repetition.
export const runFields = (gap) => paths[gap].filter((lf) => pool(gap, lf).length >= RUN + 1)
export const learned = (gap, flash, lf) => pool(gap, lf).filter((q) => flash[q.id] >= LEARNED).length

export function deck(gap, lf, flash, recent) {
  const cards = deal(pool(gap, lf), flash, recent)
  return (index) => cards[index]
}
