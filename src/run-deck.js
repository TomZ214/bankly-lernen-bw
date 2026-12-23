import { sample } from './random.js'

export const RUN = 12
// Nobody wants to do sums while running towards a gate: "calc" marks small sums, and percentages count as well.
export const MATHS = 2
export const maths = (q) => q.calc || q.options.some((o) => o.includes('%'))

// Order of the questions for one run. Missed questions come first, then new ones, then those answered correctly the
// fewest times. Only a few have to do with numbers, and never two in a row.
export function deal(pool, flash) {
  const all = sample(pool)
  const missed = all.filter((q) => flash[q.id] === 0).slice(0, 4)
  const rest = all
    .filter((q) => !missed.includes(q))
    .sort((a, b) => (flash[a.id] ?? 0.5) - (flash[b.id] ?? 0.5))
  const queue = [...missed, ...rest]
  const hard = queue.filter(maths).slice(0, MATHS)
  const easy = queue.filter((q) => !maths(q))
  // As many as would have come up anyway, so that new questions still come before known ones.
  const due = queue.slice(0, RUN)
  const sums = hard.filter((q, i) => due.includes(q) || easy.length + i < RUN)
  const first = sample(easy.slice(0, RUN - sums.length))
  // One in the first half and one in the second, not right at the start.
  sums.forEach((q, i) => first.splice(2 + i * 6 + Math.floor(Math.random() * 3), 0, q))
  return [...first, ...queue.filter((q) => !first.includes(q))]
}
