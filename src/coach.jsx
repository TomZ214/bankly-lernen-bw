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
          <h3>In drei Schritten rechnen</h3>
          <p>Trag jeden Zwischenschritt ein. Danach probierst du es mit neuen Zahlen ohne Hilfe.</p>
          <div className="coach-choices">
            {Object.entries(cases).map(([kind, { fields, title }]) => {
              const lf = fields.find((num) => findField(num).gap === gap)
              if (!lf) return null
              const Icon = symbols[kind]
              return (
                <button key={kind} className={'coach-option case-' + kind}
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
    <button className="coach-link" type="button" onClick={() => setModal({ coach: drawCase(kind) })}>
      <Calculator size={19} /> Mit neuen Zahlen üben <ChevronRight size={17} />
    </button>
  )
}

function Solution({ task }) {
  return (
    <div className="coach-line">
      <span>{task.title}</span>
      <strong>{amount(task.answer, task.unit)}</strong>
      <small>{glue(task.calculation)}</small>
      {task.explanation && <small>{glue(task.explanation)}</small>}
    </div>
  )
}

export function Coach({ exercise, close }) {
  const [round, setRound] = useState({ item: exercise, solo: false })
  const { item, solo } = round
  const [index, advance] = useState(0)
  const [assisted, help] = useState(false)
  const [value, edit] = useState('')
  const [state, mark] = useState(null)
  const [tip, showTip] = useState(false)
  const field = useRef(null)
  const next = useRef(null)
  const heading = useRef(null)
  const first = useRef(true)
  const Icon = symbols[item.kind]
  const last = item.steps.length - 1
  const task = item.steps[index]
  const complete = state?.key === 'correct' || state?.key === 'revealed'
  const finished = complete && index === last
  const incorrect = state?.key === 'wrong' || state?.key === 'invalid'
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
    if (!state) return
    const target = complete ? next.current : field.current
    target?.focus({ preventScroll: true })
    if (!complete) target?.select()
    const area = complete ? target?.parentElement : target?.form
    area?.scrollIntoView({ block: 'nearest' })
  }, [state, complete])

  function submit(e) {
    e.preventDefault()
    if (complete) return
    const answer = parseInput(value, task.unit)
    const plain = value.trim().replace(',', '.')
    if (answer !== task.answer && /^\d+\.\d{3,}$/.test(plain) && Math.abs(Number(plain) - task.answer) < 0.01)
      return mark({ key: 'invalid', message: 'Fast. Runde auf Cent. Ab einer 5 an der dritten Nachkommastelle rundest du auf.' })
    if (answer === null || !Number.isFinite(answer))
      return mark({ key: 'invalid', message: 'Gib einen Betrag mit höchstens zwei Nachkommastellen ein, zum Beispiel 125,50.' })
    if (answer !== task.answer)
      return mark({ key: 'wrong', message: guidance(task, answer) })
    mark({ key: 'correct' })
  }

  function goTo(n) {
    advance(n)
    edit('')
    mark(null)
    showTip(false)
  }
  function another(solve) {
    setRound({ item: drawCase(item.kind), solo: solve })
    help(false)
    goTo(solve ? last : 0)
  }

  return (
    <Dialog close={close} unsaved={!complete && value.trim() ? 'Deine Eingabe verwerfen?' : undefined}>
      <div className={'coach case-' + item.kind}>
        <small className="eyebrow">
          <span>Rechencoach · </span>{solo ? 'Selbst lösen' : 'Schritt ' + active + ' von ' + progress}
        </small>
        <h2 id="dialogtitle" ref={heading} tabIndex={-1}>{item.title}</h2>
        <div className="coach-track" aria-hidden="true">
          {Array.from({ length: progress }, (_, i) =>
            <i key={i} className={i < active - 1 || (i === active - 1 && complete) ? 'covered' : i === active - 1 ? 'current' : ''} />
          )}
        </div>
        {!finished && (
          <>
            {solo || !index ? <p className="coach-story">{item.story}</p> : (
              <details className="coach-recap">
                <summary>Fall noch mal lesen</summary>
                <p>{item.story}</p>
              </details>
            )}
            {item.conditions && (solo || index === 1) && <p className="coach-story">{item.conditions}</p>}
            <div className="coach-receipt">
              <div><Icon size={18} /> Angaben</div>
              <dl>
                {item.facts.map(([name, text]) => <div key={name}><dt>{name}</dt><dd>{text}</dd></div>)}
                {!solo && item.steps.slice(0, index).map((s) => (
                  <div key={s.title} className="coach-done">
                    <dt><Check size={15} /> {s.title}</dt><dd>{amount(s.answer, s.unit)}</dd>
                  </div>
                ))}
              </dl>
            </div>
          </>
        )}
        {complete ? (
          <section className={'coach-checked' + (finished ? ' final' : '')} key={index}>
            <div className={state.key === 'revealed' || (finished && assisted) ? 'shown' : 'solved'} role="status">
              {finished ? (
                assisted ? <><Lightbulb /> Rechenweg vollständig</>
                : <><Trophy /> {solo ? 'Selbst gelöst!' : 'Alle drei Schritte richtig!'}</>
              ) : state.key === 'revealed' ? <><Lightbulb /> So geht dieser Schritt</> : <><CircleCheck /> Richtig!</>}
            </div>
            {finished ? (
              <>
                <p>{item.story}</p>
                {item.conditions && <p>{item.conditions}</p>}
                {item.steps.map((s) => <Solution key={s.title} task={s} />)}
                <div className="coach-end">
                  <button className="primary" ref={next} onClick={() => another(true)}>
                    <RefreshCw size={17} /> {solo ? 'Neue Aufgabe' : 'Jetzt ohne Hilfe'}
                  </button>
                  <button className="secondary" onClick={close}>Fertig</button>
                </div>
              </>
            ) : (
              <>
                <Solution task={task} />
                {task.followup && <p>{task.followup}</p>}
                <div className="coach-end">
                  <button className="primary" ref={next} onClick={() => goTo(index + 1)}>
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
            <div id="coach-feedback" role="status" aria-atomic="true">
              {(incorrect || tip) && (
                <div className={'coach-tip' + (incorrect ? ' bad-input' : '')}>
                  <strong><Lightbulb size={17} /> {incorrect ? state.key === 'invalid' ? 'Eingabe prüfen' : 'Noch nicht ganz' : 'Tipp'}</strong>
                  {glue(incorrect ? state.message : task.hint)}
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
              ) : tip || state?.key === 'wrong' ? (
                <button type="button" className="secondary" onClick={() => {
                  help(true)
                  mark({ key: 'revealed' })
                }}>Schritt zeigen</button>
              ) : (
                <button type="button" className="secondary" onClick={() => showTip(true)}>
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
