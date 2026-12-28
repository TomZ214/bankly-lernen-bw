export const sample = (pool, n = pool.length) => {
  const items = pool.slice()
  for (let i = items.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[items[i], items[j]] = [items[j], items[i]]
  }
  return items.slice(0, n)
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
