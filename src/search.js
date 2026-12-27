// "Überweisung" also matches "Ueberweisung" in every search field.
export const normal = (s) =>
  s.toLowerCase().replaceAll('ä', 'ae').replaceAll('ö', 'oe').replaceAll('ü', 'ue').replaceAll('ß', 'ss')
// The results are already there, so confirming only puts the keyboard away.
export const searchKeys = {
  enterKeyHint: 'search',
  onKeyDown: (e) => e.key === 'Enter' && e.currentTarget.blur(),
}
// "LF 4" and "Lernfeld 4" mean exactly this field, not every text containing a 4.
export function askedField(query) {
  const number = query.trim().match(/^(?:lf|lernfeld)\s*(\d+)$/i)
  return number ? Number(number[1]) : null
}
// Build the search text once, when a lesson first participates in a search.
const index = new WeakMap()
export function teaches(l, term) {
  if (!term) return true
  if (!index.has(l)) {
    index.set(l, normal([l.title, l.note, ...l.qs.map((q) => q.prompt + ' ' + q.answer)].join(' ')))
  }
  return index.get(l).includes(term)
}
