import { sample } from './random.js'

export const RUN = 12
// Nobody wants to do sums while running towards a gate: "calc" marks small sums, and percentages count as well.
export const MATHS = 2
export const maths = (q) => q.calc || q.options.some((o) => o.includes('%'))

// Preserve the shuffled order for ties. Draw from less represented fields,
// then less represented lessons within the same level of mastery.
function lowest(cards, score) {
  const best = Math.min(...cards.map(score))
  return cards.filter((q) => score(q) === best)
}

export function deal(pool, flash, recent = new Set()) {
  const rest = sample(pool)
  const hand = []
  const fields = new Map()
  const lessons = new Map()
  let misses = 0
  let sums = 0
  const priority = ({ id }) => {
    if (flash[id] === 0) return misses < 4 ? 0 : 4
    if (recent.has(id)) return 3
    return flash[id] === undefined ? 1 : 2
  }
  while (hand.length < RUN && rest.length) {
    const available = sums < MATHS ? rest : rest.filter((q) => !maths(q))
    if (!available.length) break
    const due = lowest(available, priority)
    const level = lowest(due, (q) => flash[q.id] ?? 0)
    const group = lowest(level, (q) => fields.get(q.lf) || 0)
    const [card] = lowest(group, (q) => lessons.get(q.lesson) || 0)
    hand.push(card)
    rest.splice(rest.indexOf(card), 1)
    fields.set(card.lf, (fields.get(card.lf) || 0) + 1)
    lessons.set(card.lesson, (lessons.get(card.lesson) || 0) + 1)
    if (flash[card.id] === 0) misses++
    if (maths(card)) sums++
  }

  // Mix the review cards into the run. Space out sums and alternate topics
  // whenever possible, even when practising just one field.
  const easy = sample(hand.filter((q) => !maths(q)))
  const sumsAt = new Map(hand.filter(maths).map((q, i) => [2 + i * 6 + Math.floor(Math.random() * 3), q]))
  const topic = fields.size > 1 ? 'lf' : 'lesson'
  const run = []
  for (let i = 0; i < hand.length; i++) {
    if (sumsAt.has(i)) run.push(sumsAt.get(i))
    else if (easy.length) {
      const last = run.at(-1)?.[topic]
      const next = sumsAt.get(i + 1)?.[topic]
      const [card] = lowest(easy, (q) => Number(q[topic] === last) + Number(q[topic] === next))
      run.push(card)
      easy.splice(easy.indexOf(card), 1)
    }
  }
  return [...run, ...hand.filter((q) => !run.includes(q)), ...rest]
}
