import { lessons, questions } from './model'

// A round in progress. iPhones close web apps in the background, and the answers would be gone.
const name = (user) => 'bankly.runde:' + (user?.id || 'gast')
const LIFE = 36 * 3600000

const read = (user) => JSON.parse(localStorage.getItem(name(user)))
// Keep the last-ID key readable by older tabs. A second tab may still be
// answering an earlier round after its errors have already been repeated.
function recent(user) {
  try {
    const now = Date.now()
    const entries = JSON.parse(localStorage.getItem(name(user) + ':gebucht') || '[]')
    return new Map(entries.filter(([id, at]) => typeof id === 'string' && Math.abs(now - at) <= LIFE))
  } catch {
    return new Map()
  }
}
const isOver = (user, id) =>
  localStorage.getItem(name(user) + ':fertig') === id || recent(user).has(id)

export function keepRound(user, { title, qs, lesson, minutes, school }, state) {
  try {
    if (isOver(user, state.id)) return
    localStorage.setItem(
      name(user),
      JSON.stringify({ title, ids: qs.map((q) => q.id), lesson: lesson?.id, minutes, school, at: Date.now(), ...state }),
    )
  } catch {
    // Without storage the round only lasts as long as the page.
  }
}
export function dropRound(user, id) {
  try {
    // Only an explicit profile replacement may discard a different round.
    if (id !== undefined && read(user)?.id !== id) return
    localStorage.removeItem(name(user))
  } catch {
    // Nothing has been kept.
  }
}
// Closes a round. Returns false if it already counts because another tab has finished it.
export function bookRound(user, id) {
  try {
    const last = localStorage.getItem(name(user) + ':fertig')
    const booked = recent(user)
    if (last === id || booked.has(id)) return false
    localStorage.setItem(name(user) + ':fertig', id)
    dropRound(user, id)
    if (last) {
      booked.set(last, Date.now())
      localStorage.setItem(name(user) + ':gebucht', JSON.stringify([...booked]))
    }
  } catch {
    // Without storage there is no second copy.
  }
  return true
}
const questionById = new Map(questions.map((q) => [q.id, q]))
const same = (a, b) => a.length === b.length && a.every((text) => b.includes(text))
// Returns the session with the state to resume, or null. New content must not meet old answers.
export function keptRound(user) {
  try {
    const { ids, lesson, title, minutes, school, at, id, order, idx, answers, checked, end } = read(user)
    const qs = ids.map((id) => questionById.get(id))
    const now = Date.now()
    if (
      typeof title !== 'string' ||
      typeof id !== 'string' ||
      isOver(user, id) ||
      !qs.length ||
      now - at > LIFE ||
      now < at - LIFE ||
      // A test whose time has run out in the meantime is evaluated as it is.
      (minutes && !(end <= now + minutes * 60000)) ||
      !(idx >= 0 && idx < qs.length) ||
      !(answers.length === idx || answers.length === idx + 1) ||
      !qs.every((q, i) => same(order[i], q.options)) ||
      !answers.every((text, i) => order[i].includes(text))
    )
      return null
    return {
      title,
      qs,
      lesson: lesson && lessons.find((l) => l.id === lesson),
      minutes: minutes || undefined,
      school: !!school,
      resume: { id, order, idx, answers, checked: !!checked && answers.length > idx, end },
    }
  } catch {
    return null
  }
}
