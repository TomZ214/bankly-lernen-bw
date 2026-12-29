import assert from 'node:assert/strict'
import { hasPaperAnswer, paperNotes, paperScore, pointLabel } from './src/paper-score.js'

const row = (earned = '', possible = '', text = '', number = '') => ({ earned, possible, text, number })
const marked = row(' 2,5 ', '4.0', '120 € × 2\n= 240 €', '1.2.3')
const answer = row('', '', 'Noch offen')
assert.equal(hasPaperAnswer(row(' ', '', '\n')), false)
for (const item of [marked, answer, row('0'), row('', '1'), row('', '', '', '3a')]) assert(hasPaperAnswer(item))
assert.equal(paperScore([answer, row()]).total, null)
assert.equal(paperScore([row('0', '1')]).total.percent, '0 %')
assert.equal(paperScore([row('1', '3')]).total.percent, '33,3 %')
assert.equal(paperScore([row('0,1', ',5'), row('.2', '0.5')]).total.earned, 0.3)
assert.equal(paperScore([row('0.125', '0,125')]).total.percent, '100 %')
const answers = [marked, row('0', '6'), answer, row()]
const result = paperScore(answers)
assert.deepEqual(result.total, { earned: 2.5, possible: 10, percent: '25 %', scope: '2 von 3 Aufgaben bewertet' })
assert.equal(pointLabel(result.total), '2,5 von 10 Punkten')

for (const invalid of [row('0'), row('', '4'), row('0', '0'), row('5', '4'), row('1', '-2'),
  ...['-1', '2.', '1,2.3', '1e2', 'NaN', 'Infinity', '0,0001', '1 0', 'abc'].map(value => row(value, '100'))]) {
  const score = paperScore([marked, invalid])
  assert.equal(score.problem, 1)
  assert(score.rows[1].issue)
  assert.equal(score.total, null)
}

const term = { label: 'Winter 2025/26' }
const notes = entries => paperNotes(2, term, { title: 'Wirtschafts- und Sozialkunde', minutes: 60 }, entries)
assert.match(notes(answers), /GAP 2 · Winter 2025\/26\nWirtschafts- und Sozialkunde/)
for (const title of ['Deutsch', 'Gemeinschaftskunde']) {
  const school = paperNotes(2, term, { title, minutes: null }, answers)
  assert.match(school, /Berufsschulabschluss · Winter 2025\/26/)
  assert.doesNotMatch(school, /GAP/)
}
assert.match(notes(answers), /Aufgabe 1\.2\.3\n120 € × 2\n= 240 €/)
assert.match(notes(answers), /2,5 von 10 Punkten · 25 %/)
assert.doesNotMatch(notes(answers), /Antwort 4/)
assert.match(notes([marked, row('x', '3')]), /Erreicht x · Möglich 3/)
assert.doesNotMatch(notes([marked, row('', '3')]), /%/)
console.log('Eigene Antworten, Teilpunkte, Selbstkontrolle und TXT-Ausgabe geprüft.')

// A fixed practice sheet is blank until the user writes or marks a task.
// A partial mark must never appear as a final percentage.
const marks = [3, 4, 5]
const sheet = { title: 'Rechnung in US-Dollar', minutes: 12, sheet: { marks } }
const training = { label: 'Bankly-Übung' }
const first = [row('3'), row('', '', 'Zweiter Rechenweg'), row()]
assert.equal(paperScore([row(), row(), row()], marks).count, 0)
assert.equal(paperScore(first, marks).total, null)
assert.equal(paperScore(first, marks).progress, '1 von 3 Aufgaben bewertet')
assert.equal(paperScore([row('0'), row(), row('1,5')], marks).progress, '2 von 3 Aufgaben bewertet')
const partial = paperNotes(1, training, sheet, first)
assert.match(partial, /Aufgabe 2\nZweiter Rechenweg/)
assert.match(partial, /1 von 3 Aufgaben bewertet/)
assert.doesNotMatch(partial, /%|Aufgabe 3/)
const over = [row('3'), row('4.5'), row('0')]
assert.equal(paperScore(over, marks).problem, 1)
assert.match(paperNotes(1, training, sheet, over), /Möglich 4\nDu hast mehr Punkte/)
const complete = [row('2,5'), row('0'), row('5')]
assert.deepEqual(paperScore(complete, marks).total, {
  earned: 7.5, possible: 12, percent: '62,5 %', scope: '3 von 3 Aufgaben bewertet',
})
assert.match(paperNotes(1, training, sheet, complete), /7,5 von 12 Punkten · 62,5 %/)
console.log('Bankly-Blätter · vorgegebene Punkte, leere und unvollständige Selbstkontrolle sowie Gesamtergebnis geprüft.')
