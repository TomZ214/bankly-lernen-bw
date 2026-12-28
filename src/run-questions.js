import list from './blitz.json'

// Short questions for "Fino Run". Saved progress refers to the IDs. Never change or reuse an ID.
const tight = (text) => text.replace(/ (?=[€%])/g, '\u00a0')
export const blitz = list.map(({ id, lf, lesson, calc = false, q }) => {
  const [prompt, a, b, c, explanation] = q.map(tight)
  return { id, lf, lesson, calc, prompt, options: [a, b, c], explanation }
})
export const LEARNED = 3

export function recall(flash, answers) {
  const now = { ...flash }
  for (const { q, ok } of answers) now[q.id] = ok ? Math.min(LEARNED, (now[q.id] || 0) + 1) : 0
  return now
}
