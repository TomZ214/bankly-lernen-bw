import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { pastExams, pastSources, relatedPractice } from './src/past-exams.js'

const publisher = 'https://www.grips-pruefungsaufgaben.de'
const shop = publisher + '/web-shop/berufsschule/bankkauffrau-bankkaufmann/'
assert.deepEqual(pastSources[1], {
  number: '26-BS-030',
  url: shop + 'bankkauffrau-bankkaufmann-teil-i-und-finanzassistentin-finanzassistent-teil-i-bank-ausgabe-2026',
})
assert.deepEqual(pastSources[2], {
  number: '26-BS-012',
  url: shop + 'bankkauffrau-bankkaufmann-teil-ii-ausgabe-2026',
})
assert.equal(pastSources.catalog,
  publisher + '/media/5b/a4/a8/1782378702/GRIPS_Prospekt_Fit_fuer_die_Pruefung_2026.pdf?ts=1782378702#page=3')
assert.equal(pastSources.catalog2025, 'https://www.grips-pruefungsaufgaben.de/media/f8/91/84/1769433678/Fit_fuer_die_Pruefung_2025.pdf?ts=1769433678#page=3')
assert.equal(pastSources.catalog2024, 'https://web.archive.org/web/20250120230546/https://www.grips-pruefungsaufgaben.de/shop-pr%C3%BCfungsaufgaben/berufsschule/bankkauffrau-bankkaufmann-teil-2/')
assert.equal(pastSources.sample, 'https://web.archive.org/web/20250806173655id_/https://sef8233f090a9a4e5.jimcontent.com/download/version/1725002633/module/13208803849/name/M24-BS-012_Aufgaben_Bankkaufmann_Teil_II.pdf')
const samplePage = { deutsch: 1, gk: 2, wiso: 3, finanzierung: 4, vermoegen: 5 }
assert.equal(pastSources.ihk,
  'https://www.ihk.de/stuttgart/fuer-azubis/pruefungen/tipps-pruefungsvorbereitung2-1348454#titleInText1')

const terms = [
  ['s2026', 'Sommer 2026'],
  ['w2025', 'Winter 2025/26'],
  ['s2025', 'Sommer 2025'],
  ['w2024', 'Winter 2024/25'],
  ['s2024', 'Sommer 2024'],
  ['w2023', 'Winter 2023/24'],
  ['s2023', 'Sommer 2023'],
  ['w2022', 'Winter 2022/23'],
  ['s2022', 'Sommer 2022'],
  ['w2021', 'Winter 2021/22'],
]
const subjects = {
  konten: ['Konten führen und Anschaffungen finanzieren', 90],
  vermoegen: ['Vermögen aufbauen und Risiken absichern', 90],
  finanzierung: ['Finanzierungsvorhaben begleiten', 90],
  wiso: ['Wirtschafts- und Sozialkunde', 60],
  deutsch: ['Deutsch', null],
  gk: ['Gemeinschaftskunde', null],
}
const links = {
  konten: 'bankkauffrau-kaufmann-finanzassistentin-assistent-teil-1/',
  vermoegen: 'bankkauffrau-kaufmann-teil-2/',
  wiso: 'wiso-kb-i-iii/',
}
const expectedHints = {
  's2025.konten': [['Aufgabe 1.2.3', /Rechnungsbetrag.*US-Dollar/]],
  's2023.konten': [['Aufgabe 1.4.2', /Haftung.*Einzelunternehmer.*Privatvermögen/]],
  'w2022.konten': [
    ['Aufgabe 1.3', /Kirchensteuer.*Abgeltungsteuer.*24,5098\s*%/],
    ['Aufgabe 1.4', /Werkstattbindung.*Leasing.*Kredit.*frei/],
  ],
  'w2024.vermoegen': [['Aufgabe 1.5', /Wertstellung.*Belastung.*11\.\s*(November|11\.)\s*2024/]],
  'w2022.vermoegen': [
    ['Anlage 10', /Zeile 2.*Spalte 1.*Brutto.*Vorjahr/],
    ['Aufgabe 2.2.2', /Kinderzulage.*bis.*2007.*185\s*€/],
  ],
  's2025.wiso': [['Aufgabe 2.1.2', /drei Punkte/]],
  's2023.wiso': [['Aufgabe 2.1.2', /2\.000 t.*Gewinn.*Erlös.*Kosten/]],
}
const expectedPractice = {
  's2025.konten': ['3-12-0', 'A-0-0', '3-9-1'],
  's2023.konten': ['A-0-3', '3-0-1', '3-5-0'],
  'w2022.konten': ['A-1-0', 'A-1-1', 'A-1-2', 'A-1-3', '5-6-2'],
  'w2024.vermoegen': ['B-0-0', 'B-0-1'],
  'w2022.vermoegen': ['B-0-2', 'B-0-3', 'B-0-4'],
  's2023.wiso': ['W-1-3', '6-5-0', '11-3-2'],
}

// Build question IDs and GAP assignments from the same fields as src/model.js.
const questionParts = new Map()
for (const name of ['early', 'late', 'bw', 'extra1', 'extra2', 'extraBW', 'praxis', 'mehr']) {
  const fields = JSON.parse(readFileSync(new URL('./src/' + name + '.json', import.meta.url), 'utf8'))
  for (const { lf, lessons } of fields) {
    const part = lf <= 5 || lf === 'A' ? 1 : 2
    for (const lesson of lessons) {
      for (const index of lesson.q.keys()) {
        const id = lesson.id + '-' + index
        assert(!questionParts.has(id), 'Doppelte Frage im Katalog: ' + id)
        questionParts.set(id, part)
      }
    }
  }
}

const hintParts = new Map()
assert.deepEqual(Object.keys(pastExams), ['1', '2'])
for (const part of [1, 2]) {
  const exams = pastExams[part]
  assert.deepEqual(exams.map(exam => [exam.id, exam.label]), terms.slice(0, part === 1 ? 10 : 9))
  for (const [index, exam] of exams.entries()) {
    const ids = part === 1 ? ['konten'] : ['vermoegen', 'finanzierung']
    if (part === 2) ids.push('wiso', 'deutsch', 'gk')
    assert.deepEqual(exam.subjects.map(s => s.id), ids, exam.label)
    for (const { id, title, minutes, hints, edition, sample } of exam.subjects) {
      const key = exam.id + '.' + id
      const older = ['wiso', 'deutsch', 'gk'].includes(id) && index >= 6
      assert.equal(edition, older ? (index === 8 ? 2024 : 2025) : undefined, key)
      const page = part === 2 && exam.id === 's2024' && samplePage[id]
      if (page) assert.deepEqual(sample, { page, url: pastSources.sample + '#page=' + page }, key)
      else assert.equal(sample, undefined, key)
      assert.deepEqual([title, minutes], subjects[id], key)
      const expected = expectedHints[key] ?? []
      assert.deepEqual(hints.map(hint => hint.ref), expected.map(([ref]) => ref), key)
      if (hints.length) hintParts.set(key, part)
      for (const [i, hint] of hints.entries()) {
        assert.match(hint.topic, expected[i][1], key)
        assert.equal(hint.url, publisher + '/sonstiges/inhaltsaktualisierungen/berufsschule/' + links[id], key)
      }
    }
  }
}
assert(!Object.hasOwn(relatedPractice, 's2025.wiso'), 'Die reine Punktkorrektur belegt kein Übungsthema.')
assert.deepEqual(Object.keys(relatedPractice).sort(), Object.keys(expectedPractice).sort())
const used = new Set()
for (const [key, [title, ids]] of Object.entries(relatedPractice)) {
  assert(hintParts.has(key), 'Übung ohne Korrekturhinweis: ' + key)
  assert.match(title, /\S/, key)
  for (const id of ids) {
    assert(questionParts.has(id), 'Unbekannte Übungsfrage: ' + id)
    assert.equal(questionParts.get(id), hintParts.get(key), key + ' · ' + id)
    assert(!used.has(id), 'Mehrfach zugeordnete Übungsfrage: ' + id)
    used.add(id)
  }
  assert.deepEqual([...ids].sort(), [...expectedPractice[key]].sort(), key)
}
assert.equal(used.size, 19)
console.log('BW-Archiv geprüft. 10 GAP-1- und 9 GAP-2-Termine, 55 Fachbelegungen, 5 Auszüge, 9 Hinweise, 19 eigene Fragen.')
