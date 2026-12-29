import React, { useState } from 'react'
import { createPortal } from 'react-dom'
import { ChevronLeft, ChevronRight, Printer, Shuffle } from 'lucide-react'
import { Dialog } from './session'
import { sample, schoolRound } from './random'
import { AmountText } from './question'
import printStyles from './worksheet-print.css?inline'
import './worksheet.css'

// The paper and the solutions always use one draw, including the answer order.
// A short number pairs loose pages even if several sheets are printed at once.
function draw(selection, count, previous) {
  const number = previous ? previous % 9999 + 1 : Math.floor(1000 + Math.random() * 9000)
  const exercises = schoolRound(selection, count).map((q) => ({
    ...q, options: sample(q.options),
  }))
  return { number: String(number).padStart(4, '0'), exercises }
}
const letters = 'ABC'

function Exercise({ item, index, solution = false, previewLabel }) {
  const short = item.options.every((text) => text.length < 24)
  const prompt = <strong><AmountText text={item.prompt} /></strong>
  return (
    <div className="paper-exercise">
      <b className="paper-nr">{index + 1}</b>
      <div>
        {solution ? (
          <>
            <strong>{letters[item.options.indexOf(item.answer)]} · <AmountText text={item.answer} /></strong>
            <span className="paper-topic"> {item.title}</span>
            <div className="paper-why"><AmountText text={item.explanation} /></div>
          </>
        ) : (
          <>
            {previewLabel ? (
              <span aria-live="polite" aria-atomic="true">
                <span className="paper-position">{previewLabel}. </span>
                {prompt}
              </span>
            ) : prompt}
            <div className={'paper-options' + (short ? ' concise' : '')}>
              {item.options.map((option, i) => (
                <div key={i}><b>{letters[i]}</b><span><AmountText text={option} /></span></div>
              ))}
            </div>
            {item.calc && <div className="paper-steps" aria-hidden="true" />}
          </>
        )}
      </div>
    </div>
  )
}

const Section = React.memo(function Section({ sheet, solution = false }) {
  const n = sheet.exercises.length
  return (
    <section className={solution ? 'paper-key' : 'paper-test'}>
      <header>
        <div><img src="/mark.svg" alt="" width="24" height="24" /> Bankly</div>
        <span>Bankkaufleute · BW</span>
        <b>Bogen {sheet.number}</b>
      </header>
      <h1>{solution ? 'Lösungen und Rechenwege' : 'Klassenarbeit auf Probe'}</h1>
      {solution ? (
        <div className="paper-hint">Ein Punkt je richtiger Antwort. Wiederhole die Themen, bei denen du unsicher warst.</div>
      ) : (
        <>
          <div className="paper-student"><b>Name</b><i /><b>Datum</b><i /><b>Punkte</b><i /> / {n}</div>
          <div className="paper-hint">
            {n} Aufgaben · {Math.ceil(n * 1.5)} Minuten · Kreuze jeweils genau eine Antwort an.
          </div>
        </>
      )}
      {sheet.exercises.map((q, i) => <Exercise key={q.id} item={q} index={i} solution={solution} />)}
    </section>
  )
})

export function Worksheet({ selection, count, close }) {
  const [sheet, setSheet] = useState(() => draw(selection, count))
  const [withAnswers, include] = useState(true)
  const [index, go] = useState(0)
  const [error, fail] = useState(false)
  const position = `Aufgabe ${index + 1} von ${count}`
  // Keep focus on the arrow at either end without adding a disabled tab stop.
  const browse = (target) => {
    const disabled = target < 0 || target >= count
    return {
      'aria-disabled': disabled,
      tabIndex: disabled ? -1 : undefined,
      onClick: disabled ? undefined : () => go(target),
    }
  }
  const shuffle = () => {
    go(0)
    const next = draw(selection, count, Number(sheet.number))
    if (count > 1 && next.exercises[0].id === sheet.exercises[index].id) next.exercises.push(next.exercises.shift())
    setSheet(next)
  }
  function print() {
    try {
      window.print()
    } catch {
      fail(true)
    }
  }
  return (
    <Dialog close={close}>
      <div className="worksheet">
        <small className="eyebrow">Druckvorschau</small>
        <h2 id="dialogtitle">Dein Arbeitsblatt</h2>
        <div className="paper-preview">
          <div className="paper-browse">
            <button type="button" aria-label="Vorige Aufgabe" {...browse(index - 1)}>
              <ChevronLeft size={20} />
            </button>
            <span aria-hidden="true">{position}</span>
            <button type="button" aria-label="Nächste Aufgabe" {...browse(index + 1)}>
              <ChevronRight size={20} />
            </button>
          </div>
          <Exercise item={sheet.exercises[index]} index={index} previewLabel={position} />
        </div>
        <label>
          <input type="checkbox" checked={withAnswers} onChange={(e) => include(e.target.checked)} />
          Lösungen auf eigenen Seiten
        </label>
        <p>Wähle im Druckdialog einen Drucker oder speichere das Blatt als PDF.</p>
        {count > 20 && <p role="status">Du hast {count} Aufgaben gewählt. Über die Fragenauswahl kannst du das Blatt kürzen.</p>}
        {error && <p role="alert">Öffne die Druckfunktion im Menü deines Browsers.</p>}
        <div className="worksheet-actions">
          <button type="button" className="secondary" onClick={shuffle}><Shuffle size={17} /> Neu mischen</button>
          <button type="button" className="primary" onClick={print}><Printer size={18} /> Drucken</button>
        </div>
      </div>
      {createPortal(
        <div className="worksheet-paper">
          <style media="print">{printStyles.replace('BogenNr', 'Bogen ' + sheet.number)}</style>
          <Section sheet={sheet} />
          {withAnswers && <Section sheet={sheet} solution />}
        </div>,
        document.body,
      )}
    </Dialog>
  )
}
