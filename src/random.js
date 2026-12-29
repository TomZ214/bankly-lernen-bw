export const sample = (pool, n = pool.length) => {
  const items = pool.slice()
  for (let i = items.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[items[i], items[j]] = [items[j], items[i]]
  }
  return items.slice(0, n)
}

// Keep school selections balanced even when one topic is more familiar.
// For practice, deal fresh questions first within each topic. Topics with
// more unseen material get the extra slots in incomplete passes. A mock
// exam uses the same rotation, without looking at the learner's history.
export function schoolRound(selection, limit, seen) {
  const groups = sample(selection).map(({ qs }) => {
    const fresh = [], used = []
    for (const q of sample(qs)) (seen?.has(q.id) ? used : fresh).push(q)
    return { fresh, used }
  })
  if (seen) groups.sort((a, b) => b.fresh.length - a.fresh.length)
  const drawn = []
  while (drawn.length < limit) {
    const before = drawn.length
    for (const { fresh, used } of groups) {
      const q = fresh.pop() || used.pop()
      if (q) drawn.push(q)
      if (drawn.length === limit) break
    }
    if (drawn.length === before) break
  }
  return drawn
}

// In a mixed round alternate fields. Within a single field alternate lessons.
// Prefer unseen questions when requested, then fill any remaining slots once.
export function drawPractice(pool, n, seen) {
  const acrossFields = pool.some((q) => q.lf !== pool[0].lf)
  const rounds = [new Map(), new Map()]
  for (const q of sample(pool)) {
    const group = acrossFields ? q.lf : q.id.slice(0, q.id.lastIndexOf('-'))
    const groups = rounds[seen?.has(q.id) ? 1 : 0]
    if (!groups.has(group)) groups.set(group, [])
    groups.get(group).push(q)
  }
  const chosen = []
  for (const groups of rounds) {
    // Shuffle the groups themselves so small fields have an equal chance to start.
    const piles = sample([...groups.values()])
    while (chosen.length < n && piles.some((pile) => pile.length)) {
      for (const pile of piles) if (pile.length && chosen.length < n) chosen.push(pile.pop())
    }
  }
  return chosen
}
