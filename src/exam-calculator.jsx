import React, { useState } from 'react'
import { CheckCircle2, CircleAlert, RotateCcw, FileText } from 'lucide-react'
import { Dialog } from './session'
import { areas, mark, marks, readPoints, simulate } from './exam-score'
import './exam-calculator.css'

const fmt = n => n.toLocaleString('de-DE', { maximumFractionDigits: 3 })
const unit = n => n === 1 ? 'Punkt' : 'Punkte'
const example = ['60', '65', '41', '', '52']
const empty = areas.map(() => '')

function reason({ below, enough, second }, points) {
  if (below === 1) {
    const area = areas.find((_, i) => i > 0 && points[i] !== null && points[i] < 30)
    return '„' + area.short + '“ liegt unter 30 Punkten.'
  }
  if (below > 1) return 'In GAP 2 liegen ' + below + ' Bereiche unter 30 Punkten.'
  if (enough === 0) return 'In GAP 2 erreicht kein Bereich 50 Punkte. Nötig sind drei.'
  if (enough < 3) {
    const verb = enough === 1 ? 'erreicht' : 'erreichen'
    return `Erst ${enough} von 4 Bereichen in GAP 2 ${verb} 50 Punkte. Nötig sind drei.`
  }
  if (second < 50) return 'GAP 2 liegt mit ' + fmt(second) + ' Punkten unter der Grenze von 50.'
  return 'Du brauchst insgesamt mindestens 50 Punkte.'
}

function Preview({ plan, target, points }) {
  if (!plan) return (
    <div className="score-preview invalid">
      <CircleAlert size={20} aria-hidden="true" />
      Gib in den markierten Feldern ganze Zahlen von 0 bis 100 ein.
    </div>
  )
  const { missing, total, needed, passed } = plan
  const n = needed ?? total
  let title, detail
  if (needed === null) {
    title = 'Ziel außer Reichweite'
    detail = passed
      ? 'Auch mit 100 Punkten je offenem Bereich bleibst du unter ' + target + ' Punkten.'
      : reason(plan, points)
  } else if (missing.length) {
    title = missing.length === 1 ? 'Noch nötig für' : 'Je Bereich nötig'
    detail = missing.length === 1 ? missing[0].short : 'Bei gleicher Punktzahl in allen ' + missing.length + ' offenen Bereichen.'
  } else if (passed) {
    title = 'Bestanden im Modell'
    detail = 'Note ' + mark(total) + (total < target ? '. Dein Ziel liegt bei ' + target + ' Punkten.' : '')
  } else {
    title = 'Nicht bestanden'
    detail = reason(plan, points)
  }
  return (
    <div className={'score-preview' + (!passed ? ' unmet' : total < target ? ' short' : '')}>
      <div className="score-ring">
        <b>{fmt(n)}</b> {needed === null ? 'max. gesamt' : unit(n)}
      </div>
      <div><strong>{title}</strong><span>{detail}</span></div>
    </div>
  )
}

function Rules({ plan, target }) {
  const { missing, total, second, enough, below, alternatives, needed } = plan
  const checks = [
    [total >= 50, 'Gesamtergebnis', 'Mindestens 50 Punkte', fmt(total)],
    [second >= 50, 'Ergebnis in GAP 2', 'Mindestens 50 Punkte', fmt(second)],
    [enough >= 3, 'Mindestens drei Bereiche in GAP 2', 'Je mindestens 50 Punkte', enough + ' von 4'],
    [below === 0, 'Alle Bereiche in GAP 2', 'Je mindestens 30 Punkte', (4 - below) + ' von 4'],
  ]
  return (
    <>
      <section className="score-rules">
        <h3>Voraussetzungen zum Bestehen</h3>
        {missing.length > 0 && (
          <p>Die Rechnung setzt für jedes freie Feld {needed ?? 100} {unit(needed)} an.</p>
        )}
        <ul>
          {checks.map(([ok, rule, minimum, value]) => (
            <li key={rule} className={ok ? 'met' : 'unmet'}>
              {ok ? <CheckCircle2 size={18} aria-label="Erfüllt" role="img" />
                : <CircleAlert size={18} aria-label="Nicht erfüllt" role="img" />}
              <span>{rule}<small>{minimum}</small></span><b>{value}</b>
            </li>
          ))}
        </ul>
        {target > 50 && (
          <div className="score-goal">
            Dein Notenziel
            <b>{fmt(total)} / {target} Punkte</b>
          </div>
        )}
      </section>
      {alternatives.length > 0 && (
        <section className="score-supplement">
          <h3>Mündliche Ergänzungsprüfung</h3>
          <p>Mit einer Ergänzungsprüfung in genau einem Bereich könntest du noch bestehen.</p>
          <ul>{alternatives.map(({ area, oral }) => (
            <li key={area.title}>Mindestens {oral} {unit(oral)} in „{area.title}“</li>
          ))}</ul>
          <p>Die schriftliche Leistung zählt doppelt, die Ergänzung einfach. Kläre den Antrag mit deiner IHK.</p>
        </section>
      )}
    </>
  )
}

export function ExamCalculator({ close }) {
  const [values, setValues] = useState(empty)
  const [target, setTarget] = useState(50)
  const points = values.map(readPoints)
  const blank = points.every(n => n === null)
  const plan = simulate(points, target)
  return (
    <Dialog close={close}>
      <div className="exam-score">
        <div className="score-heading">
          <h2 id="dialogtitle">GAP-Rechner</h2>
          <label className="score-target">Dein Ziel
            <select value={target} onChange={e => setTarget(Number(e.target.value))}>
              <option value="50">Bestehen</option>
              {[2, 1, 0].map(i => <option key={i} value={marks[i][0]}>Note {i + 1} ab {marks[i][0]}</option>)}
            </select>
          </label>
        </div>
        <div className="score-work">
          <div className="score-status" role="status" aria-atomic="true">
            <Preview plan={plan} target={target} points={points} />
          </div>
          <section className="score-inputs">
            <div className="score-tools">
              <h3>Deine Punkte</h3>
              <button type="button" onClick={() => setValues(blank ? example : empty)}>
                {blank ? <><FileText size={16} /> Beispiel</> : <><RotateCcw size={15} /> Leeren</>}
              </button>
            </div>
            <p id="score-help">Gib ganze Punkte von 0 bis 100 ein. Was du noch nicht weißt, lässt du frei.</p>
            {areas.map((area, i) => (
              <React.Fragment key={area.title}>
                {i === 1 && <div className="score-separator">GAP 2 · 80 %</div>}
                <label>
                  <span>{area.short}</span>
                  <small>{area.weight} %</small>
                  <input type="text" inputMode="numeric" autoComplete="off" placeholder="–" value={values[i]}
                    aria-label={area.short + (i ? ', GAP 2' : '') + ', ' + area.weight + ' Prozent'}
                    aria-invalid={Number.isNaN(points[i])}
                    aria-describedby="score-help"
                    enterKeyHint={i === areas.length - 1 ? 'done' : 'next'}
                    onKeyDown={e => {
                      if (e.key !== 'Enter' || e.nativeEvent.isComposing) return
                      e.preventDefault()
                      const next = e.currentTarget.closest('.score-inputs').querySelectorAll('input')[i + 1]
                      if (next) next.focus()
                      else e.currentTarget.blur()
                    }}
                    onChange={e => setValues(values.map((old, j) => i === j ? e.target.value : old))} />
                </label>
              </React.Fragment>
            ))}
          </section>
          {plan && <Rules plan={plan} target={target} />}
        </div>
        <details>
          <summary>Wie wird gerechnet?</summary>
          <p>Jeder Bereich zählt mit seinem Anteil am Gesamtergebnis. Für GAP 2 teilst du die gewichtete Summe der vier zugehörigen Bereiche durch 0,8. Vor dem Vergleich mit den Grenzen wird hier nicht gerundet.</p>
          <p>Für alle freien Felder nimmt Bankly dieselbe Punktzahl an und sucht den niedrigsten Wert, der für dein Ziel reicht. Andere Kombinationen können ebenfalls reichen. Trage 0 nur ein, wenn die Leistung mit null Punkten bewertet wurde.</p>
          <p>Eine mündliche Ergänzung ist in einem schriftlichen Bereich von GAP 2 unter 50 Punkten möglich, wenn sie den Ausschlag für das Bestehen geben kann.</p>
          <p>Grundlage sind <a href="https://www.gesetze-im-internet.de/bankkflausbv/__15.html" target="_blank" rel="noreferrer">§ 15</a> und <a href="https://www.gesetze-im-internet.de/bankkflausbv/__16.html" target="_blank" rel="noreferrer">§ 16 BankkflAusbV</a>.</p>
        </details>
        <small>Modell ohne Rundung. Maßgeblich ist der Bescheid deiner IHK. Beim Schließen werden die Eingaben verworfen.</small>
        <button className="secondary wide" onClick={close}>Fertig</button>
      </div>
    </Dialog>
  )
}
