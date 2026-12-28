import { sample } from './random.js'

export const RUN = 12
export const HISTORY = 3 * (RUN + 1)
export const isBlitzId = (id) => typeof id === 'string' && /^b([1-9]|1[0-3]|W)-\d+$/.test(id)
// Oldest first, across short runs too. Nothing is recorded while the scene
// prepares the next three gates behind the scenes.
export function recentQuestions(previous, seen) {
  const ids = new Set(Array.isArray(previous) ? previous.filter(isBlitzId) : [])
  for (const id of seen) {
    ids.delete(id)
    ids.add(id)
  }
  return [...ids].slice(-HISTORY)
}
// Nobody wants to do sums while running towards a gate: "calc" marks small sums, and percentages count as well.
export const MATHS = 2
export const maths = (q) => q.calc || q.options.some((o) => o.includes('%'))

// Two wordings can test the same fact, e.g. the deposit guarantee limit.
// Before the lanes are shuffled options[0] holds the correct answer.
export const factOf = (q) => q.lesson + ':' + q.options[0]

// Break ties in the original shuffled order, scoring each card only once.
function lowest(cards, score) {
  let best = Infinity
  const tied = []
  for (const card of cards) {
    const value = score(card)
    if (value < best) {
      best = value
      tied.length = 0
    }
    if (value === best) tied.push(card)
  }
  return tied
}

export function deal(pool, flash, recent = []) {
  const rest = sample(pool)
  const facts = new Map(pool.map((q) => [q.id, factOf(q)]))
  // Rest three complete mixed runs, including their rescue questions. In a
  // single field leave half the pool playable, protecting at least one run.
  const windowSize = Math.max(RUN + 1, Math.floor(new Set(facts.values()).size / 2))
  const previous = recentQuestions(recent, []).filter((id) => facts.has(id)).slice(-windowSize)
  const history = new Map(previous.map((id, index) => [facts.get(id), index]))
  const usedFacts = new Set()
  const lastSix = new Set(previous.slice(-6))
  const hand = []
  const fields = new Map()
  const lessons = new Map()
  let misses = 0
  let sums = 0
  const priority = ({ id }) => {
    // Let even a missed question rest. In a small topic only bring back
    // as many cards as necessary, starting with the oldest.
    const fact = facts.get(id)
    if (usedFacts.has(fact)) return Infinity
    if (history.has(fact)) return 4 + history.get(fact)
    if (flash[id] === 0) return misses < 4 ? 0 : 3
    return flash[id] === undefined ? 1 : 2
  }
  while (hand.length < RUN + 1 && rest.length) {
    const available = sums < MATHS ? rest : rest.filter((q) => !maths(q))
    if (!available.length) break
    const due = lowest(available, priority)
    const group = lowest(due, (q) => fields.get(q.lf) || 0)
    const varied = lowest(group, (q) => lessons.get(q.lesson) || 0)
    const [card] = lowest(varied, (q) => flash[q.id] ?? 0)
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
    // Prefer a rescue on a topic of its own. Leave at least one unseen
    // question on the track if there is only one left in the entire pool.
    const known = lowest(fresh, (q) => Number(flash[q.id] === undefined))
    const common = lowest(known, (q) => -fields.get(q.lf))
    const bonus = lowest(common, (q) => lessons.get(q.lesson)).at(-1)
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
  const mixed = fields.size > 1
  const topic = mixed ? 'lf' : 'lesson'
  const remaining = mixed ? fields : lessons
  const preceding = pool.find((q) => q.id === previous.at(-1))
  const run = []
  for (let i = 0; i < hand.length; i++) {
    let card = sumsAt.get(i)
    if (!card && easy.length) {
      const last = run.at(-1) || preceding
      const next = i === RUN - 1 ? rest[0] : sumsAt.get(i + 1)
      const ready = i < 4 ? lowest(easy, (q) => Number(lastSix.has(q.id))) : easy
      const spaced = lowest(ready, (q) => Number(q[topic] === last?.[topic]) + Number(q[topic] === next?.[topic]))
      // Use the largest groups early, or the final gates tend to bunch up.
      card = lowest(spaced, (q) => -remaining.get(q[topic]))[0]
      easy.splice(easy.indexOf(card), 1)
    }
    if (card) {
      run.push(card)
      remaining.set(card[topic], remaining.get(card[topic]) - 1)
    }
  }
  return [...run, ...hand.filter((q) => !run.includes(q)), ...rest]
}
