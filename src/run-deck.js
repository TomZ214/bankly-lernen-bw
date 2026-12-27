import { sample } from './random.js'

export const RUN = 12
export const isBlitzId = (id) => typeof id === 'string' && /^b([1-9]|1[0-3]|W)-\d+$/.test(id)
// Oldest first, across short runs too. Nothing is recorded while the scene
// prepares the next three gates behind the scenes.
export function recentQuestions(previous, seen) {
  const ids = new Set(Array.isArray(previous) ? previous.filter(isBlitzId) : [])
  for (const id of seen) {
    ids.delete(id)
    ids.add(id)
  }
  return [...ids].slice(-(RUN + 1))
}
// Nobody wants to do sums while running towards a gate: "calc" marks small sums, and percentages count as well.
export const MATHS = 2
export const maths = (q) => q.calc || q.options.some((o) => o.includes('%'))

// Preserve the shuffled order for ties. Draw from less represented fields,
// then less represented lessons within the same level of mastery.
function lowest(cards, score) {
  const best = Math.min(...cards.map(score))
  return cards.filter((q) => score(q) === best)
}

export function deal(pool, flash, recent = []) {
  const rest = sample(pool)
  const previous = recentQuestions(recent, [])
  const history = new Map(previous.map((id, index) => [id, index]))
  // Two wordings can test the same fact, e.g. the deposit guarantee limit.
  // Before the lanes are shuffled options[0] holds the correct answer.
  const facts = new Map(pool.map((q) => [q.id, q.lesson + ':' + q.options[0]]))
  const usedFacts = new Set(previous.map((id) => facts.get(id)))
  const lastSix = new Set(previous.slice(-6))
  const hand = []
  const fields = new Map()
  const lessons = new Map()
  let misses = 0
  let sums = 0
  const priority = ({ id }) => {
    // Let even a missed question rest. In a small topic only bring back
    // as many cards as necessary, starting with the oldest.
    if (history.has(id)) return 5 + history.get(id)
    if (usedFacts.has(facts.get(id))) return 4
    if (flash[id] === 0) return misses < 4 ? 0 : 3
    return flash[id] === undefined ? 1 : 2
  }
  while (hand.length < RUN + 1 && rest.length) {
    const available = sums < MATHS ? rest : rest.filter((q) => !maths(q))
    if (!available.length) break
    const due = lowest(available, priority)
    const level = lowest(due, (q) => flash[q.id] ?? 0)
    const group = lowest(level, (q) => fields.get(q.lf) || 0)
    const [card] = lowest(group, (q) => lessons.get(q.lesson) || 0)
    hand.push(card)
    usedFacts.add(facts.get(card.id))
    rest.splice(rest.indexOf(card), 1)
    fields.set(card.lf, (fields.get(card.lf) || 0) + 1)
    lessons.set(card.lesson, (lessons.get(card.lesson) || 0) + 1)
    if (flash[card.id] === 0) misses++
    if (maths(card)) sums++
  }

  // Reserve one of the selected cards before ordering the gates. Prefer a
  // non-calculation from a well-represented field and keep errors on the track.
  if (hand.length > RUN) {
    const spare = lowest(hand.filter((q) => !maths(q)), (q) => Number(flash[q.id] === 0))
    const fresh = lowest(spare, (q) => Number(lastSix.has(q.id)))
    // Keep higher-priority cards on the track, even when only one is new.
    const bonus = lowest(fresh, (q) => -fields.get(q.lf)).at(-1)
    rest.unshift(...hand.splice(hand.indexOf(bonus), 1))
  }

  // Mix the review cards into the run. Space out sums and alternate topics
  // whenever possible, even when practising just one field.
  const easy = sample(hand.filter((q) => !maths(q)))
  const sumsAt = new Map()
  hand.filter(maths).forEach((q, i) => {
    const slot = 2 + i * 6 + Math.floor(Math.random() * 3)
    sumsAt.set(lastSix.has(q.id) ? Math.max(4, slot) : slot, q)
  })
  const topic = fields.size > 1 ? 'lf' : 'lesson'
  const run = []
  for (let i = 0; i < hand.length; i++) {
    if (sumsAt.has(i)) run.push(sumsAt.get(i))
    else if (easy.length) {
      const last = run.at(-1)?.[topic]
      const next = sumsAt.get(i + 1)?.[topic]
      const ready = i < 4 ? lowest(easy, (q) => Number(lastSix.has(q.id))) : easy
      const [card] = lowest(ready, (q) => Number(q[topic] === last) + Number(q[topic] === next))
      run.push(card)
      easy.splice(easy.indexOf(card), 1)
    }
  }
  return [...run, ...hand.filter((q) => !run.includes(q)), ...rest]
}
