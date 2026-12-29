import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { cards } from './src/cards.js'
import { guides } from './src/guides.js'
import { guideForLesson, studyLinks } from './src/study-links.js'
import { challenges, challengeField, fieldChallenges, guideChallenge } from './src/challenge.js'
import { schoolRound } from './src/random.js'

const lessons = ['early', 'late', 'bw', 'extra1', 'extra2', 'extraBW', 'praxis', 'mehr']
  .flatMap((file) => JSON.parse(readFileSync('src/' + file + '.json')))
  .flatMap(({ lf, lessons }) => lessons.map(({ id, q }) => ({
    id, lf, qs: q.map((_, n) => ({ id: id + '-' + n, topic: id })),
  })))
const byId = new Map(lessons.map((lesson) => [lesson.id, lesson]))
const links = (...ids) => studyLinks(ids.map((id) => byId.get(id)))
const titles = (...ids) => links(...ids).cards.map(([title]) => title)

assert.deepEqual(links(), { guides: [], cards: [] })
assert.deepEqual(links('2-12', '8-9', '12-3'), links())
assert.deepEqual(links('2-0', 'A-2', '2-0'), links('A-2'))
assert.deepEqual(links('A-2').guides, [2])
assert.deepEqual(titles('A-2'), ['Gehaltseingang und Freiposten'])
assert.deepEqual(titles('2-10'), ['Geldautomat in Prag'])
assert.deepEqual(titles('3-14'), ['Rücklastschriften beim Ruderverein'])
assert.deepEqual(titles('B-2', '8-2'), ['Restbetrag nach der Wiederanlage'])
assert.deepEqual(titles('8-11'), ['Teilverkauf aus dem Fondssparplan'])
assert.deepEqual(titles('8-11', '3-14', '8-11'), [
  'Rücklastschriften beim Ruderverein',
  'Teilverkauf aus dem Fondssparplan',
])
assert.deepEqual(titles('W-6'), ['Reales BIP je Einwohner'])
assert.deepEqual(links('4-5', '1-0', '2-10'), links('2-10', '1-0', '4-5'))

// The link in a lesson and the one in school must teach the same skill.
for (const { id } of lessons) assert.equal(guideForLesson(id), links(id).guides[0])
const guideCases = { '1-0': '1-vertrag', '7-7': '7-buchung', '12-0': '12-rente', 'B-1': '9', '3-2': '2' }
for (const [lesson, id] of Object.entries(guideCases)) {
  const lf = guideForLesson(lesson)
  assert.equal(guideChallenge(lf), id)
  assert.equal(challengeField(id), lf)
  assert(fieldChallenges(lf).includes(id))
}
for (const [id, task] of Object.entries(challenges)) {
  assert(guides[challengeField(id)])
  assert(task.tip && Object.keys(task.hints).length >= 2)
  assert(!Object.hasOwn(task.hints, task.answer))
  assert.equal(task.steps.length, 3)
  assert(task.steps.every(([label, explanation]) => label && explanation))
}
assert.equal(challenges['1-vertrag'].answer, 140 * .85 + 16 - 86.5)
assert.equal(challenges['7-buchung'].answer, 1480 - 620 - 380)
assert.equal(challenges['12-rente'].answer, +(2400 * 1.03 * 1.02 - 1560 - 5160 / 12).toFixed(2))

const all = studyLinks(lessons)
assert.deepEqual(all.guides, Object.keys(guides).map(Number))
assert.equal(all.cards.length, 29)
assert.equal(new Set(all.cards).size, all.cards.length)
assert(all.cards.every((pair) => pair[2] && cards[pair[2].lf].includes(pair)))
// Five short practice sessions should cover the same set as one long one,
// without favouring a particular topic or feeding unseen material into exams.
for (const size of [2, 5, 6, 11]) {
  const selected = lessons.filter((lesson) => lesson.lf === 2).slice(0, size)
  const pool = selected.flatMap(({ qs }) => qs)
  const original = JSON.stringify(selected)
  for (let trial = 0; trial < 250; trial++) {
    const seen = new Set()
    for (let i = 0; i < size; i++) {
      const round = schoolRound(selected, 5, seen)
      if (size >= 5) assert.equal(new Set(round.map((q) => q.topic)).size, 5)
      round.forEach((q) => seen.add(q.id))
    }
    assert.equal(seen.size, pool.length)
  }
  assert.equal(new Set(schoolRound(selected, pool.length)).size, pool.length)
  assert.equal(new Set(schoolRound(selected, pool.length, new Set(pool.map(({ id }) => id)))).size, pool.length)
  assert.equal(JSON.stringify(selected), original)
}
assert.deepEqual(schoolRound([], 10, new Set()), [])
console.log('Schulmaterialien OK · genaue Themen, BW-Fälle, Reihenfolge, Überschneidungen und 1.000 Übungsfolgen')
