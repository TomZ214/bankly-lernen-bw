import React, { useState } from 'react'
import { CheckCircle2, CircleAlert, RotateCcw, Sparkles } from 'lucide-react'
import { Dialog } from './session'
import { areas, mark, marks, readPoints, simulate } from './exam-score'
import './exam-calculator.css'

const fmt = n => n.toLocaleString('de-DE', { maximumFractionDigits: 3 })
const unit = n => n === 1 ? 'Punkt' : 'Punkte'
const example = ['60', '65', '41', '', '52']
const empty = areas.map(() => '')

function Preview({ plan, target }) {
  if (!plan) return <div className="score-preview invalid">Bitte gib pro Bereich eine ganze Zahl von 0 bis 100 ein.</div>
  const { missing, total, needed, passed } = plan
  const open = missing.length
  const success = passed && total >= target
  const n = open && needed !== null ? needed : total
  let title = passed ? 'Bestanden im Modell' : 'Bestehensregel verfehlt'
  let detail = passed ? 'Note ' + mark(total) + (success ? '' : ' · Ziel verfehlt') : 'Prüfe unten, welche Regel noch fehlt.'
  if (open) {
    title = open === 1 ? 'Noch nötig' : 'Je Bereich nötig'
    detail = open === 1 ? missing[0].short : 'Bei gleicher Punktzahl in allen ' + open + ' offenen Bereichen.'
    if (!success) {
      title = 'Ziel außer Reichweite'
      detail = 'Selbst mit 100 Punkten in jedem freien Feld. Unten siehst du die Rechnung.'
    }
  }
  return (
    <div className={'score-preview' + (success ? '' : ' unmet')}>
      <div className="score-ring" style={{ '--percent': n + '%' }}>
        <b>{fmt(n)}</b> {open && needed === null ? 'max. gesamt' : unit(n)}
      </div>
      <div><strong>{title}</strong><span>{detail}</span></div>
    </div>
  )
}

function Rules({ plan, target }) {
  const { missing, total, second, enough, below, alternatives, needed } = plan
  const checks = [
    [total >= 50, 'Gesamt mindestens 50', fmt(total)],
    [second >= 50, 'GAP 2 mindestens 50', fmt(second)],
    [enough >= 3, 'GAP 2 · mindestens dreimal 50', enough + ' von 4'],
    [below === 0, 'GAP 2 · alle ab 30', (4 - below) + ' von 4'],
  ]
  if (target > 50) checks.push([total >= target, 'Dein Notenziel', fmt(total) + ' / ' + target])
  return (
    <>
      <section className="score-rules">
        <h3>Bestehensregeln</h3>
        {missing.length > 0 && (
          <p>Für jedes freie Feld setzt die Rechnung {needed ?? 100} {unit(needed)} an.</p>
        )}
        <ul>
          {checks.map(([ok, rule, value]) => (
            <li key={rule} className={ok ? 'met' : 'unmet'}>
              {ok ? <CheckCircle2 size={18} aria-label="Erfüllt" role="img" />
                : <CircleAlert size={18} aria-label="Nicht erfüllt" role="img" />}
              <span>{rule}</span><b>{value}</b>
            </li>
          ))}
        </ul>
      </section>
      {alternatives.length > 0 && (
        <section className="score-supplement">
          <h3>Mündliche Ergänzung</h3>
          <p>Zum Bestehen käme auf Antrag eine Ergänzungsprüfung in genau einem Bereich infrage.</p>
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
        <small className="eyebrow">Bankkaufleute · Simulation</small>
        <h2 id="dialogtitle">GAP-Rechner</h2>
        <label className="score-target">Dein Ziel
          <select value={target} onChange={e => setTarget(Number(e.target.value))}>
            <option value="50">Bestehen</option>
            {[2, 1, 0].map(i => <option key={i} value={marks[i][0]}>Note {i + 1} ab {marks[i][0]}</option>)}
          </select>
        </label>
        <div role="status" aria-atomic="true"><Preview plan={plan} target={target} /></div>
        <div className="score-tools">
          <h3>Deine Punkte</h3>
          <button type="button" onClick={() => setValues(blank ? example : empty)}>
            {blank ? <><Sparkles size={16} /> Beispiel</> : <><RotateCcw size={15} /> Leeren</>}
          </button>
        </div>
        <p id="score-help">0 bis 100, ganze Punkte. Lass offene Felder frei.</p>
        <div className="score-inputs">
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
        </div>
        {plan && <Rules plan={plan} target={target} />}
        <details>
          <summary>Wie wird gerechnet?</summary>
          <p>Jeder Bereich zählt mit seinem Anteil am Gesamtergebnis. Für GAP 2 teilst du die gewichtete Summe der vier zugehörigen Bereiche durch 0,8. Vor dem Vergleich mit den Grenzen wird hier nicht gerundet.</p>
          <p>Bei freien Feldern sucht Bankly die kleinste gemeinsame ganze Punktzahl für dein Ziel. Andere Kombinationen können ebenfalls reichen. Null Punkte setzen eine bewertete Prüfungsleistung voraus.</p>
          <p>Eine mündliche Ergänzung ist in einem schriftlichen Bereich von GAP 2 unter 50 Punkten möglich, wenn sie den Ausschlag für das Bestehen geben kann.</p>
          <p>Grundlage sind <a href="https://www.gesetze-im-internet.de/bankkflausbv/__15.html" target="_blank" rel="noreferrer">§ 15</a> und <a href="https://www.gesetze-im-internet.de/bankkflausbv/__16.html" target="_blank" rel="noreferrer">§ 16 BankkflAusbV</a>.</p>
        </details>
        <small>Modell ohne Rundung. Maßgeblich ist der Bescheid deiner IHK. Beim Schließen werden die Eingaben verworfen.</small>
        <button className="secondary wide" onClick={close}>Fertig</button>
      </div>
    </Dialog>
  )
}
