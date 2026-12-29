import React, { useEffect, useRef, useState } from 'react'
import {
  ArrowRight, ArrowLeftRight, Banknote, Calculator, Check, ChevronRight, CircleCheck,
  Coins, CreditCard, Lightbulb, Percent, RefreshCw, ReceiptText, SquarePen, Timer, Trophy,
} from 'lucide-react'
import { Dialog } from './session'
import { parseInput } from './advanced'
import { findField, glue, label } from './model'
import { useKept } from './view'
import { amount, cases, drawCase, guidance } from './coach-cases'
import './coach.css'

const symbols = {
  karte: CreditCard, import: ArrowLeftRight, zins: Timer, rate: ReceiptText,
  kupon: Coins, kredit: Banknote, skonto: Percent,
}

export function Arithmetic({ gap, view, setModal, children }) {
  const [guided, choose] = useKept(view, 'coach', false)
  return (
    <div className="arithmetic">
      <div className="math-method" role="group" aria-label="Art der Rechenaufgabe">
        <button aria-pressed={!guided} onClick={() => choose(false)}>Auswahlfragen</button>
        <button aria-pressed={guided} onClick={() => choose(true)}><SquarePen size={17} />Rechencoach</button>
      </div>
      {guided ? (
        <section className="coach-menu" aria-label="Rechencoach">
          <h3>In drei Schritten zur Lösung</h3>
          <p>Rechne erst mit Tipps und dann mit neuen Zahlen allein.</p>
          <div className="coach-choices">
            {Object.entries(cases).map(([kind, { fields, title }]) => {
              const lf = fields.find((num) => findField(num).gap === gap)
              if (!lf) return null
              const Icon = symbols[kind]
              return (
                <button key={kind} className={'coach-option case-' + kind} aria-haspopup="dialog"
                  onClick={() => setModal({ coach: drawCase(kind) })}>
                  <span className="coach-symbol"><Icon size={24} /></span>
                  <span><small>{label(lf)}</small>{title}</span>
                  <ChevronRight size={19} />
                </button>
              )
            })}
          </div>
        </section>
      ) : children}
    </div>
  )
}

// Launch above the current screen so the result, player and original score are kept.
export function CoachLink({ kind, setModal }) {
  if (!Object.hasOwn(cases, kind)) return null
  return (
    <button className="coach-link" type="button" aria-haspopup="dialog" onClick={() => setModal({ coach: drawCase(kind) })}>
      <Calculator size={19} /> Mit neuen Zahlen üben <ChevronRight size={17} />
    </button>
  )
}

function Solution({ task, final }) {
  return (
    <div className="coach-line">
      <span>{task.title}</span>
      <strong>{amount(task.answer, task.unit)}</strong>
      <small>{glue(task.calculation)}</small>
      {task.explanation && (
        <p>{glue(task.explanation)}{!final && task.followup && ' ' + task.followup}</p>
      )}
    </div>
  )
}

function Story({ item, index, solo, complete }) {
  if (!complete && (solo || !index)) return (
    <>
      <p className="coach-story">{item.story}</p>
      {solo && item.conditions && <p className="coach-story">{item.conditions}</p>}
    </>
  )
  const liability = !complete && index === 1 && item.conditions
  return (
    <>
      <details className="coach-recap">
        <summary>Fall noch einmal lesen</summary>
        <p>{item.story}</p>
        {!liability && item.conditions && <p>{item.conditions}</p>}
      </details>
      {liability && <p className="coach-story">{item.conditions}</p>}
    </>
  )
}

function Receipt({ item, index, solo, shown }) {
  const Icon = symbols[item.kind]
  return (
    <div className="coach-receipt">
      <div><Icon size={17} aria-hidden="true" /> {item.kind === 'karte' ? 'Abhebungen' : 'Angaben'}</div>
      <dl>
        {item.facts.map(([name, text]) => {
          const [label, timing] = name.split(/ (?=(?:vor|nach) der Sperranzeige$)/)
          return (
            <div key={name}>
              <dt>{label}{timing && <span> {timing}</span>}</dt>
              <dd>{text}</dd>
            </div>
          )
        })}
        {!solo && item.steps.slice(0, index).map((s, i) => (
          <div key={s.title} className={'coach-done' + (shown.includes(i) ? ' shown' : '')}>
            <dt>
              {shown.includes(i) ? <Lightbulb size={15} role="img" aria-label="Lösung gezeigt" />
                : <Check size={15} role="img" aria-label="Selbst berechnet" />}
              {s.title}
            </dt>
            <dd>{amount(s.answer, s.unit)}</dd>
          </div>
        ))}
      </dl>
    </div>
  )
}

export function Coach({ exercise, close }) {
  const [round, setRound] = useState({ item: exercise, solo: false })
  const { item, solo } = round
  const [index, advance] = useState(0)
  const [shown, help] = useState([])
  const assisted = shown.length > 0
  const [value, edit] = useState('')
  const [state, mark] = useState(null)
  // A hint stays useful while typing a correction. Only the submitted value is invalid.
  const [tip, showTip] = useState(null)
  const field = useRef(null)
  const feedback = useRef(null)
  const heading = useRef(null)
  const first = useRef(true)
  const last = item.steps.length - 1
  const task = item.steps[index]
  const complete = state?.key === 'correct' || state?.key === 'revealed'
  const finished = complete && index === last
  const incorrect = state?.key === 'wrong' || state?.key === 'invalid'
  const message = state?.message ?? tip?.message
  const title = state?.key === 'invalid' ? 'Eingabe prüfen' : incorrect ? 'Noch nicht ganz' : tip?.title
  const active = solo ? 1 : index + 1
  const progress = solo ? 1 : item.steps.length
  useEffect(() => {
    if (first.current) {
      first.current = false
      return
    }
    const root = heading.current.closest('dialog')
    root.scrollTop = 0
    heading.current.focus({ preventScroll: true })
  }, [round, index])
  useEffect(() => {
    // Keep the learner's scroll position when they start editing after a check.
    if (!state) return
    if (complete) {
      const area = feedback.current
      const target = finished ? area : area.querySelector('button')
      target.focus({ preventScroll: true })
      if (finished) area.closest('dialog').scrollTop = 0
      else area.scrollIntoView({ block: 'nearest' })
    } else {
      if (incorrect) {
        field.current.focus({ preventScroll: true })
        field.current.select()
      }
      field.current.form.scrollIntoView({ block: 'nearest' })
      // Above a phone keyboard there may not be room for the entire form.
      feedback.current.scrollIntoView({ block: 'nearest' })
    }
  }, [state, complete, finished, incorrect])

  function submit(e) {
    e.preventDefault()
    if (complete) return
    const answer = parseInput(value, task.unit)
    const plain = value.trim().replace(',', '.')
    if (answer !== task.answer && /^\d+\.\d{3,}$/.test(plain) && Math.abs(Number(plain) - task.answer) < 0.01)
      return mark({ key: 'invalid', message: 'Fast. Runde auf Cent. Ab einer 5 an der dritten Nachkommastelle rundest du auf.' })
    if (answer === null || !Number.isFinite(answer))
      return mark({ key: 'invalid', message: 'Gib einen Betrag mit höchstens zwei Nachkommastellen ein, zum Beispiel 125,50.' })
    if (answer !== task.answer) {
      showTip({ title: 'Zum letzten Versuch', message: guidance(task, answer) })
      return mark({ key: 'wrong' })
    }
    mark({ key: 'correct' })
  }

  function goTo(n) {
    advance(n)
    edit('')
    mark(null)
    showTip(null)
  }
  function another(solve) {
    setRound({ item: drawCase(item.kind), solo: solve })
    help([])
    goTo(solve ? last : 0)
  }

  return (
    <Dialog close={close} unsaved={!complete && value.trim() ? 'Deine Eingabe verwerfen?' : undefined}>
      <div className={'coach case-' + item.kind}>
        <div className="coach-heading">
          <small className="eyebrow">
            <span>Rechencoach · </span>{solo ? 'Selbst lösen' : 'Schritt ' + active + ' von ' + progress}
          </small>
          <h2 id="dialogtitle" ref={heading} tabIndex={-1}>{item.title}</h2>
          <div className="coach-track" aria-hidden="true">
            {Array.from({ length: progress }, (_, i) =>
              <i key={i} className={shown.includes(i) ? 'shown' : i < active - 1 || (i === active - 1 && complete)
                ? 'covered' : i === active - 1 ? 'current' : ''} />
            )}
          </div>
        </div>
        {!finished && (
          <>
            <Story {...{ item, index, solo, complete }} />
            <Receipt {...{ item, index, solo, shown }} />
          </>
        )}
        {complete ? (
          <section className={'coach-checked' + (finished ? ' final' : '')} key={index}
            ref={feedback} tabIndex={-1} aria-labelledby="coach-result">
            <div id="coach-result" className={state.key === 'revealed' || (finished && assisted) ? 'shown' : 'solved'} role="status">
              {finished ? (
                assisted ? <><Lightbulb /> Rechenweg vollständig</>
                : <><Trophy /> {solo ? 'Selbst gelöst!' : 'Alle drei Schritte richtig!'}</>
              ) : state.key === 'revealed' ? <><Lightbulb /> So geht dieser Schritt</> : <><CircleCheck /> Richtig!</>}
            </div>
            {finished ? (
              <>
                <Story item={item} complete />
                {item.steps.map((s) => <Solution key={s.title} task={s} final />)}
                <div className="coach-end">
                  <button className="primary" onClick={() => another(true)}>
                    <RefreshCw size={17} /> {solo ? 'Neue Aufgabe' : 'Jetzt ohne Hilfe'}
                  </button>
                  <button className="secondary" onClick={close}>Fertig</button>
                </div>
              </>
            ) : (
              <>
                <Solution task={task} />
                <div className="coach-end">
                  <button className="primary" onClick={() => goTo(index + 1)}>
                    Weiter <ArrowRight size={18} />
                  </button>
                </div>
              </>
            )}
          </section>
        ) : (
          <form className="coach-ask" onSubmit={submit} key={index} noValidate>
            <label htmlFor="coach-number">{task.question}</label>
            <div className="coach-amount">
              <input ref={field} id="coach-number" aria-describedby="coach-unit coach-feedback"
                inputMode="decimal" autoComplete="off" maxLength={25} placeholder="0,00"
                aria-invalid={incorrect} value={value}
                onChange={(e) => {
                  edit(e.target.value)
                  if (state) mark(null)
                }}
              />
              <b id="coach-unit" className={/€|eur|usd/i.test(value) ? 'coach-hide-unit' : ''}>{task.unit}</b>
            </div>
            <div ref={feedback} id="coach-feedback" role="status" aria-atomic="true">
              {message && (
                <div className={'coach-tip' + (incorrect ? ' bad-input' : '')}>
                  <strong><Lightbulb size={17} /> {title}</strong>
                  {glue(message)}
                </div>
              )}
            </div>
            <div className="coach-end">
              <button type="submit" className="primary">Prüfen <ArrowRight size={16} /></button>
              {solo ? (
                <button type="button" className="secondary"
                  onClick={() => {
                    setRound({ item, solo: false })
                    goTo(0)
                  }}>
                  Schritt für Schritt
                </button>
              ) : tip ? (
                <button type="button" className="secondary" onClick={() => {
                  help([...shown, index])
                  mark({ key: 'revealed' })
                }}>Schritt zeigen</button>
              ) : (
                <button type="button" className="secondary" onClick={() => {
                  mark({ key: 'tip' })
                  showTip({ title: 'Tipp', message: task.hint })
                }}>
                  <Lightbulb size={17} /> Tipp
                </button>
              )}
            </div>
          </form>
        )}
      </div>
    </Dialog>
  )
}
