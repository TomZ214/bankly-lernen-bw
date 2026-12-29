import { findField, label } from './model'

// "Überweisung" also matches "Ueberweisung" in every search field.
export const normal = (s) =>
  s.toLowerCase().replaceAll('ä', 'ae').replaceAll('ö', 'oe').replaceAll('ü', 'ue').replaceAll('ß', 'ss')
// The results are already there, so confirming only puts the keyboard away.
export const searchKeys = {
  enterKeyHint: 'search',
  onKeyDown: (e) => e.key === 'Enter' && e.currentTarget.blur(),
}
// In a combined search, "AG" should not match the end of "Vertrag".
function wordTest(word) {
  if (/^[a-z0-9]{1,2}$/.test(word)) {
    const token = new RegExp('\\b' + word + '\\b')
    return (text) => token.test(text)
  }
  return (text) => text.includes(word)
}

// Keep the full term as the view key. A field number restricts every hit,
// even in a query like "LF3 Devisen" or "Devisen Lernfeld 3".
export function parseSearch(query) {
  const term = normal(query.trim())
  const fields = new Set()
  const text = term.replace(/(?:^|\s)(?:lf|lernfeld)\s*(\d+):?(?=\s|$)/g, (_, number) => {
    fields.add(Number(number))
    return ' '
  })
  const tests = text.split(/\s+/).filter(Boolean).map(wordTest)
  return {
    term,
    tests,
    inField: (lf) => !fields.size || (fields.size === 1 && fields.has(lf)),
    matches: (text) => tests.every((test) => test(text)),
  }
}

// Normalize each record once, independently of the query and word order.
const index = new WeakMap()
function indexed(item, build) {
  if (!index.has(item)) index.set(item, normal(build(item).join(' ')))
  return index.get(item)
}
const fieldText = (f) => [label(f.lf), f.title, f.full]
const lessonText = (l) => [l.title, l.note, ...l.qs.map((q) => q.prompt + ' ' + q.answer)]
const cardText = ([title, answer, task]) => [title, answer, task?.prompt]

// A field name can qualify a topic ("WiSo BIP"). The remaining words
// must all occur in a single lesson or a single card.
export function catalogHits(field, { term, tests }, deck = []) {
  const rest = tests.filter((test) => !test(indexed(field, fieldText)))
  if (!rest.length) return { found: null, cards: [] }
  const found = field.lessons.filter((l) => {
    // Keep suggesting lesson titles as the first letters are typed.
    if (term.length <= 2 && normal(l.title).includes(term)) return true
    const text = indexed(l, lessonText)
    // At school the two BW case collections share a heading.
    const group = field.lf === 'BW' && indexed(findField(l.lf), fieldText)
    return rest.every((test) => test(text) || (group && test(group)))
  })
  const cards = deck.filter((card) => {
    const text = indexed(card, cardText)
    return rest.every((test) => test(text))
  })
  return { found, cards }
}
