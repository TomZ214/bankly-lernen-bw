const publisher = 'https://www.grips-pruefungsaufgaben.de'
const shop = publisher + '/web-shop/berufsschule/bankkauffrau-bankkaufmann/'
const updates = publisher + '/sonstiges/inhaltsaktualisierungen/berufsschule/'

export const pastSources = {
  1: {
    url: shop + 'bankkauffrau-bankkaufmann-teil-i-und-finanzassistentin-finanzassistent-teil-i-bank-ausgabe-2026',
    number: '26-BS-030',
  },
  2: {
    url: shop + 'bankkauffrau-bankkaufmann-teil-ii-ausgabe-2026',
    number: '26-BS-012',
  },
  catalog2025: publisher + '/media/f8/91/84/1769433678/Fit_fuer_die_Pruefung_2025.pdf?ts=1769433678#page=3',
  catalog2024: 'https://web.archive.org/web/20250120230546/https://www.grips-pruefungsaufgaben.de/shop-pr%C3%BCfungsaufgaben/berufsschule/bankkauffrau-bankkaufmann-teil-2/',
  sample: 'https://web.archive.org/web/20250806173655id_/https://sef8233f090a9a4e5.jimcontent.com/download/version/1725002633/module/13208803849/name/M24-BS-012_Aufgaben_Bankkaufmann_Teil_II.pdf',
  catalog: publisher + '/media/5b/a4/a8/1782378702/GRIPS_Prospekt_Fit_fuer_die_Pruefung_2026.pdf?ts=1782378702#page=3',
  ihk: 'https://www.ihk.de/stuttgart/fuer-azubis/pruefungen/tipps-pruefungsvorbereitung2-1348454#titleInText1',
  times: 'https://www.ihk.de/ulm/hauptnavigation/ausbildungsbetriebe-azubis/beratung-und-infos/infos-fuer-ausbildungsbetriebe/pruefungsinhalte-und-ansprechpartner-berufe-a-z-/bankkaufmann-6954638',
}

// Prüfungszeiten nach BankkflAusbV §§ 8, 11, 12 und 14. Deutsch und GK sind Berufsschulfächer.
const subjects = {
  konten: { title: 'Konten führen und Anschaffungen finanzieren', minutes: 90 },
  vermoegen: { title: 'Vermögen aufbauen und Risiken absichern', minutes: 90 },
  finanzierung: { title: 'Finanzierungsvorhaben begleiten', minutes: 90 },
  wiso: { title: 'Wirtschafts- und Sozialkunde', minutes: 60 },
  deutsch: { title: 'Deutsch', minutes: null },
  gk: { title: 'Gemeinschaftskunde', minutes: null },
}

// Öffentliche Korrekturhinweise zu den in der Bankausgabe enthaltenen Terminen.
const konten = updates + 'bankkauffrau-kaufmann-finanzassistentin-assistent-teil-1/'
const vermoegen = updates + 'bankkauffrau-kaufmann-teil-2/'
const wiso = updates + 'wiso-kb-i-iii/'
const hints = {
  konten: {
    s2025: [{ ref: 'Aufgabe 1.2.3', topic: 'Gefragt ist der Rechnungsbetrag in US-Dollar.', url: konten }],
    s2023: [{ ref: 'Aufgabe 1.4.2', revealsAnswer: true, topic: 'Die Haftung der Einzelunternehmerin umfasst auch ihr Privatvermögen.', url: konten }],
    w2022: [
      { ref: 'Aufgabe 1.3', revealsAnswer: true, topic: 'Wegen der Kirchensteuer sinkt der Satz der Abgeltungsteuer in diesem Fall auf 24,5098 %.', url: konten },
      { ref: 'Aufgabe 1.4', revealsAnswer: true, topic: 'Die Werkstattbindung gilt im Beispiel für das Leasing, beim Kredit ist die Werkstatt frei wählbar.', url: konten },
    ],
  },
  vermoegen: {
    w2024: [{ ref: 'Aufgabe 1.5', revealsAnswer: true, topic: 'Für die Wertstellung der Belastung gilt der 11. November 2024.', url: vermoegen }],
    w2022: [
      { ref: 'Anlage 10', revealsAnswer: true, topic: 'In Zeile 2, Spalte 1 ist das Bruttojahreseinkommen des Vorjahres gemeint.', url: vermoegen },
      { ref: 'Aufgabe 2.2.2', revealsAnswer: true, topic: 'Die volle Kinderzulage für bis Ende 2007 geborene Kinder beträgt im damaligen Fall 185 €.', url: vermoegen },
    ],
  },
  wiso: {
    s2025: [{ ref: 'Aufgabe 2.1.2', topic: 'Hier sind höchstens drei Punkte erreichbar.', url: wiso }],
    s2023: [{ ref: 'Aufgabe 2.1.2', revealsAnswer: true, topic: 'Bei etwas mehr als 2.000 t ist der Gewinn am höchsten. Dort übersteigt der Erlös die Kosten um den größten Betrag.', url: wiso }],
  },
}

// Der jeweilige Nachweis bezieht sich auf das Fach, nicht auf den gesamten Termin.
// Die Bankfächer sind ab Sommer 2022 im Heft 2026 enthalten. Für die anderen
// drei Fächer reichen die sechs Prüfungen je Ausgabe nur drei Jahre zurück.
const part2 = ['s2026', 'w2025', 's2025', 'w2024', 's2024', 'w2023', 's2023', 'w2022', 's2022']
const part1 = [...part2, 'w2021']
const previousEditions = { s2023: 2025, w2022: 2025, s2022: 2024 }

// GRIPS, M24-BS-012, Originalauszüge nur zur Ansicht. Die letzten zwei
// Seiten betreffen die alte Ausbildungsordnung und gehören nicht zur GAP.
const samplePages = { deutsch: 1, gk: 2, wiso: 3, finanzierung: 4, vermoegen: 5 }

function subjectFor(term, id) {
  const subject = { id, ...subjects[id], hints: hints[id]?.[term] ?? [] }
  if (['wiso', 'deutsch', 'gk'].includes(id) && previousEditions[term])
    subject.edition = previousEditions[term]
  const page = term === 's2024' && samplePages[id]
  if (page) subject.sample = { page, url: pastSources.sample + '#page=' + page }
  return subject
}

function exam(id, subjectIds) {
  const year = Number(id.slice(1))
  return {
    id,
    label: id.startsWith('s') ? `Sommer ${year}` : `Winter ${year}/${String(year + 1).slice(-2)}`,
    subjects: subjectIds.map(key => subjectFor(id, key)),
  }
}

export const pastExams = {
  1: part1.map(id => exam(id, ['konten'])),
  2: part2.map(id => exam(id, ['vermoegen', 'finanzierung', 'wiso', 'deutsch', 'gk'])),
}

// These are our own existing questions. Keep this separate from source metadata.
// In particular, a corrected number of points alone tells us nothing about the topic.
export const relatedPractice = {
  's2025.konten': ['Rechnungen in US-Dollar', ['3-12-0', 'A-0-0', '3-9-1']],
  's2023.konten': ['Haftung bei e. K., OHG und KG', ['A-0-3', '3-0-1', '3-5-0']],
  'w2022.konten': ['Kapitalerträge und Leasing', ['A-1-0', 'A-1-1', 'A-1-2', 'A-1-3', '5-6-2']],
  'w2024.vermoegen': ['Kaufabrechnung und Valuta', ['B-0-0', 'B-0-1']],
  'w2022.vermoegen': ['Klassische Riester-Förderung', ['B-0-2', 'B-0-3', 'B-0-4']],
  's2023.wiso': ['Gewinnmaximum und Gewinnschwelle', ['W-1-3', '6-5-0', '11-3-2']],
}
