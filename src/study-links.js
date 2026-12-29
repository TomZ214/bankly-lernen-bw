import { cards as decks } from './cards.js'

// Match the specific skill practised in the lesson, including BW cases.
// Sharing a Lernfeld alone is not enough.
const guideLessons = {
  1: ['1-0', '1-5'],
  2: ['2-0', '3-2', 'A-2'],
  3: ['3-3', '3-9', '3-13', 'A-0'],
  4: ['4-2', '4-5', '4-9'],
  5: ['5-2', '5-8'],
  6: ['6-5'],
  7: ['7-1', '7-4', '7-7'],
  8: ['8-0', '8-4'],
  9: ['9-0', '9-3', '9-10', 'B-1'],
  10: ['10-2', '10-4'],
  11: ['11-1', '11-2', '11-5'],
  12: ['12-0', '12-4'],
  13: ['13-1', '13-4'],
}

export function guideForLesson(id) {
  const key = Object.keys(guideLessons).find((lf) => guideLessons[lf].includes(id))
  return key && Number(key)
}

// Calculation cards have unique titles, but their position in a deck may change.
// No current lesson works through a deductible followed by partial reimbursement.
const cardLessons = {
  'Auszahlung nach einem Vorschuss': ['1-4'],
  'Absagen beim Filialworkshop': ['1-7'],
  'Dispozinsen nach einer Gutschrift': ['2-4', '2-8', '5-0', '5-5'],
  'Geldautomat in Prag': ['2-10'],
  'Gehaltseingang und Freiposten': ['2-0', 'A-2'],
  'Kartenzahlungen im Café': ['3-6'],
  'Teilretoure vor dem Skonto': ['B-3'],
  'Export mit zwei Wechselkursen': ['3-3', '3-7'],
  'Rücklastschriften beim Ruderverein': ['3-14'],
  'Vorschusszinsen beim Sparbuch': ['4-1'],
  'Lücke beim Bausparen': ['4-4', '4-7'],
  'Zinsstaffel nach einer Auszahlung': ['4-2', '4-5'],
  'Leasing mit Sonderzahlung': ['5-0', '5-6'],
  'Was spart die Umschuldung?': ['5-9'],
  'Kreditrate vor der nächsten Jahresprämie': ['5-1', '5-13', 'A-3'],
  'Mindestpreis und Angebotsüberhang': ['6-8'],
  'Versicherung zum Bilanzstichtag': ['7-6'],
  'Zusätzliche Einzelwertberichtigung': ['7-2', '7-5', '7-8'],
  'Fehlende Bezugsrechte zukaufen': ['8-4'],
  'Restbetrag nach der Wiederanlage': ['8-2', 'B-2'],
  'Teilverkauf aus dem Fondssparplan': ['8-11'],
  'Bereitstellungszinsen beim Hausbau': ['9-6'],
  'Zwei Jahre Preissteigerung': ['10-2', '10-4', 'W-2'],
  'Konditionsbeitrag einer Einlage': ['11-1', '11-5'],
  'Freie Zeit für Beratung': ['11-5'],
  'Gliedertaxe mit Progression': ['12-5'],
  'Erste Auszahlung beim Factoring': ['13-6'],
  'Tariferhöhung beim Wechsel in Teilzeit': ['W-5'],
  'Reales BIP je Einwohner': ['10-4', 'W-6'],
}

// Filter the original decks once per selection so overlaps never repeat a card.
const calculations = Object.values(decks).flat().filter(([, , task]) => task)

export function studyLinks(selection) {
  const selected = new Set(selection.map((lesson) => lesson.id))
  const matches = (ids) => ids?.some((id) => selected.has(id))
  return {
    guides: Object.keys(guideLessons).filter((lf) => matches(guideLessons[lf])).map(Number),
    cards: calculations.filter(([title]) => matches(cardLessons[title])),
  }
}
