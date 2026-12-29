import React from 'react'
import { ChevronDown, ChevronRight } from 'lucide-react'
import dollars from './boegen/usd.pdf?url&no-inline'
import trade from './boegen/valuta.pdf?url&no-inline'
import profit from './boegen/wiso.pdf?url&no-inline'
import studio from './boegen/usd.svg?inline'
import calendar from './boegen/valuta.svg?inline'
import bag from './boegen/wiso.svg?inline'
import usd from './boegen/usd.json'
import valuta from './boegen/valuta.json'
import wiso from './boegen/wiso.json'
import './past-sheets.css'

// Original Bankly exercises, independent of the selected year and subject.
// Never use a real sitting as their term, including in the text export.
const sheets = [
  { id: 'usd', gap: 1, title: 'Rechnung in US-Dollar', topic: 'Zahlungsverkehr', url: dollars, image: studio, reading: usd },
  { id: 'valuta', gap: 2, title: 'Aktienkauf und Valuta', topic: 'Wertpapiere', url: trade, image: calendar, reading: valuta },
  { id: 'wiso', gap: 2, title: 'Welcher Plan lohnt sich?', topic: 'WiSo', url: profit, image: bag, reading: wiso },
]

export function PastSheets({ openPaper }) {
  function choose({ id, title, gap, reading, url }) {
    const marks = reading.questions.map(question => question.marks)
    openPaper({
      gap, term: { id: 'Training', label: 'Bankly-Übung' },
      subject: { id, title, minutes: 12, hints: [], sheet: { marks, reading, url, filename: 'Bankly-' + id + '.pdf' } },
    })
  }
  return (
    <details className="past-panel past-sheets">
      <summary>
        <span className="past-sheets-art" aria-hidden="true"><i /><i /><i /></span>
        <span><b>Ohne Heft üben</b><small>Drei Bankly-Fälle mit Lösungen</small></span>
        <ChevronDown size={20} aria-hidden="true" />
      </summary>
      <p>Jeder Fall enthält drei Aufgaben zu früheren Prüfungsthemen. Starte den Timer für 12 Minuten oder übe ohne Zeitlimit.</p>
      {sheets.map(sheet => (
        <button key={sheet.id} data-sheet={sheet.id} aria-haspopup="dialog" onClick={() => choose(sheet)}>
          <img alt="" src={sheet.image} width="64" height="52" />
          <span>
            <small>GAP {sheet.gap} · {sheet.topic}</small>
            <b>{sheet.title}</b>
          </span>
          <ChevronRight size={19} aria-hidden="true" />
        </button>
      ))}
    </details>
  )
}
