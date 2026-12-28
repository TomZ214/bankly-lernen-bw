import React, { useEffect, useState } from 'react'
import { Clock3, ArrowRight, MessagesSquare, ClipboardCheck, BookOpen, Calculator } from 'lucide-react'
import { sample, questions } from './model'
import { Dialog, clock } from './session'
import { areas } from './exam-score'

const menu = [
  [areas[0], 90, [2, 3, 4, 5, 'A']],
  [areas[1], 90, [8, 12, 'B']],
  [areas[2], 90, [9, 13, 'B']],
  [areas[4], 60, [1, 6, 10, 'W']],
]
const consult = [
  [
    'Konten führen',
    'Eine Auszubildende aus Aalen möchte ihr erstes eigenes Gehaltskonto. Sie erledigt alles am Handy, hebt aber oft Bargeld ab. „Onlinebanking ist mir zu unsicher.“',
    'Alter und gegebenenfalls gesetzliche Vertretung klären. Kontonutzung, Abhebungen und Zugänglichkeit erfragen. Zwei Modelle mit Jahreskosten gegenüberstellen. Sichere Freigaben, Sperrweg und Umgang mit Phishing erklären.',
  ],
  [
    'Anschaffungen finanzieren',
    'Ein Berufseinsteiger aus Pforzheim möchte ein Auto für 18.000 € kaufen. Er hat 4.000 € gespart, die Probezeit endet in drei Monaten. „Die niedrigste Monatsrate ist doch die beste, oder?“',
    'Rücklage und Haushaltsüberschuss ermitteln. Kreditwürdigkeit, Laufzeit und Gesamtbetrag prüfen. Eine mögliche Schlussrate sowie Kostenrisiken und Widerruf ansprechen.',
  ],
  [
    'Vermögen aufbauen',
    'Eine Kundin aus Heidelberg möchte 20.000 € aus einer Erbschaft anlegen. Sie braucht einen Teil in zwei Jahren für eine Weiterbildung. „Mein Kollege rät mir zu einer einzigen Aktie.“',
    'Ziele, Zeiträume und Liquiditätsreserve trennen. Kenntnisse, Erfahrungen, finanzielle Verhältnisse, Risikotoleranz, Verlusttragfähigkeit und Nachhaltigkeitspräferenzen erfragen. Diversifikation, Kosten, Schwankungen und Dokumentation erläutern.',
  ],
  [
    'Risiken absichern',
    'Ein junger Vater aus Ravensburg ist Alleinverdiener. Seine Familie wohnt zur Miete. „Bei Krankheit habe ich doch die gesetzliche Rente.“',
    'Bestehende Absicherung, Einkommen und laufende Kosten klären. Erwerbsminderung und Berufsunfähigkeit abgrenzen. Versorgungslücken bei Arbeitskraftverlust und Tod, Gesundheitsfragen, Laufzeiten und Ausschlüsse besprechen.',
  ],
  [
    'Baufinanzierung begleiten',
    'Ein Paar aus Heilbronn plant den Kauf eines Hauses für 410.000 € und verfügt über 85.000 € Eigenkapital. „Reicht es, wenn die Rate unserer bisherigen Miete entspricht?“',
    'Erwerbsnebenkosten und Renovierung ergänzen. 5 % Grunderwerbsteuer im BW-Beispiel entsprechen 20.500 €. Rücklage, Bewirtschaftung, Zinsbindung, Tilgung, Restschuld und Grundschuld besprechen.',
  ],
]
const openCases = [
  [
    1,
    'Dollarüberweisung ins Ausland',
    'Eine Einzelkauffrau muss 13.200 USD an einen US-Lieferanten überweisen. Die Bank rechnet mit 1,10 USD je Euro und berechnet 0,15 % Entgelt vom Eurogegenwert, mindestens 20 €. Berechne die Kontobelastung. Erkläre das Kursrisiko und die persönliche Haftung.',
    '13.200 / 1,10 = 12.000 €. 0,15 % davon sind 18 €, deshalb greift das Mindestentgelt von 20 €. Die Belastung beträgt 12.020 €. Sinkt der Dollarbetrag je Euro, steigt der benötigte Eurobetrag. Die Einzelkauffrau haftet grundsätzlich auch mit ihrem Privatvermögen.',
  ],
  [
    1,
    'Kontenvergleich & Jahreskosten',
    'Ein Kunde tätigt 35 Buchungen im Monat. Klassik kostet 4,90 € plus 0,20 € je Buchung, Komfort 10,90 € pauschal. Erkläre deine Empfehlung einschließlich Jahresersparnis und nenne zwei weitere Prüfpunkte beim Kontowechsel.',
    'Klassik kostet monatlich 11,90 €, Komfort 10,90 €. Bei konstanter Nutzung spart der Kunde mit Komfort 12 € pro Jahr. Kläre etwa Kartenkosten, Bargeldversorgung und den gewünschten Umfang der Ermächtigung zur Kontowechselhilfe.',
  ],
  [
    1,
    'Projektarbeit zum Phishing-Schutz',
    'Die Bank plant einen Workshop gegen Phishing für eine Schulklasse. Formuliere ein messbares Ziel und beschreibe von der Planung bis zur Auswertung drei Arbeitsschritte. Wie schützt du personenbezogene Daten?',
    'Beispielziel: Am Ende erkennen mindestens 80 % der Klasse vier von fünf Betrugsmerkmalen. Zuständigkeiten und Termin festlegen, Fälle mit fiktiven Daten üben, anonymen Abschlusstest auswerten. Keine echten Konto- oder Anmeldedaten abfragen.',
  ],
  [
    2,
    'Immobilienkauf & Monatsrate',
    'Eine Familie kauft für 500.000 € eine Wohnung ohne Makler. Rechne mit 5 % Grunderwerbsteuer, 2 % für Notar und Grundbuch sowie 135.000 € verfügbarem Eigenkapital. Berechne Kreditbedarf und Monatsrate bei 3,6 % Sollzins und 2,4 % anfänglicher Tilgung. Nenne zwei Risiken.',
    'Nebenkosten 35.000 €, Gesamtkosten 535.000 €. Kreditbedarf 400.000 €. Rate = 400.000 × 0,06 / 12 = 2.000 €. Prüfe etwa Einkommensausfall und Anschlusszinsrisiko bei Restschuld.',
  ],
  [
    2,
    'Stückzinsen beim Anleihekauf',
    'Eine Kundin kauft eine Anleihe mit 10.000 € Nennwert zu 98,50 %. Kupon 3 % jährlich. Seit der letzten Zinszahlung sind nach 30/360 genau 90 Zinstage vergangen. Berechne Kurswert und Belastung ohne Spesen. Erkläre das Zinsänderungsrisiko.',
    'Kurswert 9.850 €. Stückzinsen 10.000 × 0,03 × 90 / 360 = 75 €. Die Belastung beträgt 9.925 €. Steigen Marktzinsen, sinkt bei sonst gleichen Bedingungen typischerweise der Kurs einer festverzinslichen Anleihe. Bei vorzeitigem Verkauf droht ein Kursverlust.',
  ],
  [
    2,
    'WiSo · Konjunktur',
    'In einer Region sinken die Auftragseingänge, die Lagerbestände steigen und Unternehmen verschieben Investitionen. Ordne die Konjunkturphase ein. Nenne eine fiskalpolitische Gegenmaßnahme und eine mögliche Folge für das Kreditgeschäft.',
    'Die Kombination spricht für einen Abschwung. Öffentliche Investitionen können die Nachfrage stabilisieren. Geringere Umsätze können Liquiditätsbedarf und Ausfallrisiko der Firmenkunden erhöhen, während die Nachfrage nach Investitionsdarlehen sinken kann.',
  ],
]
export function CaseDialog({ modal, close }) {
  const { oral, item } = modal,
    [name, text, answer] = item
  const [reveal, setReveal] = useState(false),
    [phase, setPhase] = useState(0),
    [until, setUntil] = useState(0),
    [remaining, setTime] = useState(0),
    [notes, write] = useState('')
  useEffect(() => {
    if (!until) return
    const tick = () => setTime((left) => Math.min(left, Math.max(0, Math.ceil((until - Date.now()) / 1000))))
    const handle = setInterval(tick, 250)
    return () => clearInterval(handle)
  }, [until])
  function start() {
    const seconds = phase ? 1800 : 900
    setTime(seconds)
    setUntil(Date.now() + seconds * 1000)
    setPhase(phase + 1)
  }
  return (
    <Dialog
      close={close}
      unsaved={
        notes.trim() ? 'Deine Notizen verwerfen?' : phase > 0 && !reveal ? 'Gesprächssimulation beenden?' : ''
      }
    >
      <small className="eyebrow">{oral ? 'Gesprächssimulation' : 'Offene Aufgabe'}</small>
      <h2 id="dialogtitle">{name}</h2>
      <p>{text}</p>
      {oral && (
        <>
          <p>
            Spiele das Gespräch laut oder zu zweit durch. Die Prüfungszeit für Auswahl und Vorbereitung
            beträgt zusammen 15 Minuten, das Gespräch dauert 30 Minuten.
          </p>
          {phase > 0 && (
            <b className="timer">
              <Clock3 />
              {phase === 1 ? 'Vorbereitung' : 'Gespräch'} · {clock(remaining)}
            </b>
          )}
          {phase < 2 && (
            <button className="secondary wide" onClick={start}>
              {phase ? 'Gespräch starten' : 'Vorbereitung starten'}
            </button>
          )}
        </>
      )}
      <textarea
        aria-label="Deine Notizen"
        placeholder="Deine Notizen für diesen Fall …"
        value={notes}
        onChange={(e) => write(e.target.value)}
      />
      {reveal && (
        <div className="tip">
          <strong>{oral ? 'Gesprächsleitfaden' : 'Lösungsvorschlag'}</strong>
          <p>{answer}</p>
          {oral && (
            <p>
              Hast du den Einwand aufgegriffen, den Nutzen verständlich erklärt, weiteren Bedarf erfragt und
              einen konkreten nächsten Schritt vereinbart?
            </p>
          )}
        </div>
      )}
      <button className="primary wide" onClick={() => (reveal ? close() : setReveal(true))}>
        {reveal ? 'Fertig' : oral ? 'Leitfaden einblenden' : 'Lösung vergleichen'}
      </button>
      <small>Selbstkontrolle ohne XP. Deine Notizen werden beim Schließen verworfen.</small>
    </Dialog>
  )
}
export function Exam({ data, begin, setModal, go }) {
  const gap = data.gap
  // Every field contributes the same number of questions as long as it has some.
  function test([{ title }, , numbers], size, minutes) {
    const groups = sample(numbers).map((n) =>
      sample(questions.filter((q) => q.lf === n && (!q.examField || numbers.includes(q.examField)))),
    )
    const qs = []
    while (qs.length < size && groups.some(g => g.length)) {
      for (const g of groups) if (g.length && qs.length < size) qs.push(g.pop())
    }
    begin({ title, qs: sample(qs), minutes })
  }
  return (
    <div className="stack">
      <div className="tip">
        <h3>
          GAP {gap} · {gap === 1 ? 20 : 80} % der Gesamtnote
        </h3>
        <p>
          Der Kurztest hat 10 Fragen in 12 Minuten, die Probeprüfung 30 in 35 Minuten. Du kannst Fragen
          markieren und deine Antworten bis zur Abgabe ändern. Die Angaben pro Bereich gelten für die echte Prüfung.
        </p>
        <button className="score-link" onClick={() => setModal({ calculator: true })} aria-haspopup="dialog">
          <Calculator size={23} />
          <span>GAP-Rechner<small>Wie viele Punkte brauche ich noch?</small></span>
          <ArrowRight size={19} />
        </button>
      </div>
      {menu
        .filter((m, i) => (gap === 1 ? i === 0 : i > 0))
        .map((m) => (
          <article key={m[0].title} className="box">
            <small className="eyebrow">
              Schriftlich · {m[1]} Min. · {m[0].weight} %
            </small>
            <h3>{m[0].title}</h3>
            <div className="exam-actions">
              <button className="primary" onClick={() => test(m, 10, 12)}>
                <ClipboardCheck size={18} />
                Kurztest starten
              </button>
              <button className="secondary" onClick={() => test(m, 30, 35)}>
                <Clock3 size={18} />
                Probeprüfung
              </button>
            </div>
          </article>
        ))}
      {gap === 2 && (
        <article className="box">
          <small className="eyebrow">Mündlich · 15 + 30 Min. · {areas[3].weight} %</small>
          <h3>{areas[3].title}</h3>
          <p>Wähle zum Üben eine von fünf Situationen. In der Prüfung stehen zwei zur Wahl.</p>
          {consult.map((item) => (
            <button key={item[0]} className="line" onClick={() => setModal({ item, oral: true })}>
              <MessagesSquare />
              {item[0]}
              <ArrowRight />
            </button>
          ))}
        </article>
      )}
      <article className="box">
        <h3>Offene Fälle aus BW</h3>
        <p>Schreibe deine Lösung auf und vergleiche sie anschließend mit dem Lösungsweg.</p>
        {openCases
          .filter((c) => c[0] === gap)
          .map(([, ...item]) => (
            <button className="line" key={item[0]} onClick={() => setModal({ item })}>
              <BookOpen />
              {item[0]}
              <ArrowRight />
            </button>
          ))}
      </article>
      <button className="secondary" onClick={() => go(6)}>
        Prüfungsordnung & Quellen
      </button>
    </div>
  )
}
