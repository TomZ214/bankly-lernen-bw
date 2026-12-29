import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { cards } from './src/cards.js'
import { guides } from './src/guides.js'
import { studyLinks } from './src/study-links.js'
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
assert.deepEqual(titles('B-2', '8-2'), ['Restbetrag nach der Wiederanlage'])
assert.deepEqual(titles('W-6'), ['Reales BIP je Einwohner'])
assert.deepEqual(links('4-5', '1-0', '2-10'), links('2-10', '1-0', '4-5'))

const all = studyLinks(lessons)
assert.deepEqual(all.guides, Object.keys(guides).map(Number))
assert.equal(all.cards.length, 27)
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
