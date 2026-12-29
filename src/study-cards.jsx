import React, { useLayoutEffect, useRef, useState } from 'react'
import { Check, RotateCcw } from 'lucide-react'
import { parseInput } from './advanced'
import { AmountText } from './question'
import { Dialog } from './session'
import './study-cards.css'

function CalculationInput({ task, flip, remember }) {
  const [value, setValue] = useState('')
  const [attempt, mark] = useState(null)
  const field = useRef(null)
  const hint = useRef(null)
  useLayoutEffect(() => {
    if (!attempt) return
    field.current.focus({ preventScroll: true })
    field.current.select()
    // Keep the submit button reachable when the keyboard leaves enough room.
    field.current.form.scrollIntoView({ block: 'nearest' })
    field.current.closest('.num-input').scrollIntoView({ block: 'nearest' })
    hint.current.scrollIntoView({ block: 'nearest' })
  }, [attempt])
  function check(e) {
    e.preventDefault()
    const n = parseInput(value, '€')
    if (n === null) return mark({ value, format: true, message: 'Gib einen Eurobetrag ein, zum Beispiel 15,50.' })
    if (n === task.answer) return flip('correct')
    remember()
    mark({ value, message: (n < task.answer ? 'Zu niedrig. ' : 'Zu hoch. ') + task.hint })
  }
  const editing = attempt && attempt.value !== value
  return (
    <form className="calculation" onSubmit={check}>
      <label className="num-input">
        Dein Ergebnis
        <span>
          <input
            ref={field}
            inputMode="decimal"
            enterKeyHint="done"
            aria-label="Dein Ergebnis in Euro"
            autoComplete="off"
            placeholder="0,00"
            aria-invalid={!!attempt && !editing}
            aria-describedby="card-hint"
            value={value}
            onChange={(e) => setValue(e.target.value)}
          />
          {!/€|euro?/i.test(value) && '€'}
        </span>
      </label>
      <div id="card-hint" ref={hint} role="status" aria-atomic="true">
        {attempt && !(editing && attempt.format) && (
          <p className={editing ? 'card-previous' : 'bad'}>
            {editing && <strong>Zum letzten Versuch</strong>}
            <AmountText text={attempt.message} />
          </p>
        )}
      </div>
      <button type="submit" className="primary wide">
        Ergebnis prüfen
      </button>
      <button type="button" className="secondary wide" onClick={() => flip('solution')}>
        Rechenweg anzeigen
      </button>
    </form>
  )
}

// Retries belong to this round. A correction, revealing a calculation and
// requeuing the same card should lead to just one place in the next deck.
export function Cards({ deck, close }) {
  const [queue, next] = useState(deck.cards)
  const [count, setCount] = useState(deck.cards.length)
  const [hard, setHard] = useState([])
  const [back, flip] = useState(null)
  const [title, answer, task] = queue[0] || []
  const heading = useRef(null)
  const result = useRef(null)
  useLayoutEffect(() => {
    const dialog = heading.current.closest('dialog')
    if (!back) {
      dialog.scrollTop = 0
      if (dialog.open) heading.current.focus({ preventScroll: true })
      return
    }
    result.current.focus({ preventScroll: true })
    const tall = result.current.offsetHeight > dialog.clientHeight - 100
    result.current.scrollIntoView({ block: tall ? 'start' : 'center' })
  }, [queue, back])
  const remember = () => setHard((list) => list.includes(queue[0]) ? list : [...list, queue[0]])
  const proceed = (again) => {
    if (again || back === 'solution') remember()
    next(again ? [...queue.slice(1), queue[0]] : queue.slice(1))
    flip(null)
  }
  const retry = () => {
    next(hard)
    setCount(hard.length)
    setHard([])
  }
  return (
    <Dialog close={close}>
      <div className="study-deck">
        <small className="eyebrow">{deck.title}</small>
        {!!queue.length && count > 1 && (
          <div className="deck-count">
            <progress aria-label="Erledigte Karten" value={count - queue.length} max={count} />
            <span>{queue.length} offen</span>
          </div>
        )}
        <h2 id="dialogtitle" ref={heading} tabIndex={-1} aria-describedby={queue.length ? undefined : 'deck-tally'}>
          {title || 'Alle Karten geschafft!'}
        </h2>
        {task && <p className="case-prompt"><AmountText text={task.prompt} /></p>}
        {!queue.length ? (
          <div className="deck-summary">
            <div className="deck-tally" id="deck-tally">
              <svg width="62" height="62" viewBox="0 0 64 64" aria-hidden="true">
                <rect x="6" y="12" width="36" height="44" rx="6" transform="rotate(-13 24 34)" fill="#5483df" />
                <rect x="18" y="6" width="36" height="45" rx="6" transform="rotate(8 36 28)" fill="#fff" stroke="#90c0e0" strokeWidth="1.5" />
                <path d="M28 17l18 2.5m-19 6 13 1.8" stroke="#8fa9c1" strokeWidth="3" strokeLinecap="round" />
                <circle cx="45" cy="45" r="15" fill="#00765f" stroke="#85f5cc" strokeWidth="2" />
                <path className="deck-tick" d="M38 45l5 5 9-10" fill="none" stroke="#fff" strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
              <div>
                <strong>{count === 1 ? '1 Karte' : count + ' Karten'}</strong>
                <span>{hard.length === 0 ? (count === 1 ? 'auf Anhieb gewusst' : 'alle auf Anhieb gewusst')
                  : count === hard.length ? 'zur Wiederholung bereit' : (count - hard.length) + ' direkt gewusst'}</span>
              </div>
            </div>
            {hard.length > 0 && (
              <>
                {hard.length === 1 ? (
                  <div className="deck-single"><small>Zum Wiederholen</small>{hard[0][0]}</div>
                ) : (
                  <details className="deck-review">
                    <summary>Welche Karten kommen noch mal?</summary>
                    <ol>{hard.map(([name], i) => <li key={i}>{name}</li>)}</ol>
                  </details>
                )}
                <button className="primary wide deck-retry" onClick={retry}>
                  <RotateCcw size={18} /> {hard.length === 1 ? '1 Karte' : hard.length + ' Karten'} wiederholen
                </button>
              </>
            )}
            <button className={(hard.length ? 'secondary' : 'primary') + ' wide'} onClick={close}>Fertig</button>
          </div>
        ) : back ? (
          <>
            <div
              className="tip"
              ref={result}
              role="group"
              aria-labelledby={task ? 'deck-label' : undefined}
              aria-label={task ? undefined : 'Antwort'}
              aria-describedby="deck-answer"
              tabIndex={-1}
            >
              {task && (
                <strong id="deck-label">
                  {back === 'correct' ? 'Richtig!' : 'Rechenweg'} ·{' '}
                  {task.answer.toLocaleString('de-DE', { style: 'currency', currency: 'EUR' })}
                </strong>
              )}
              <p id="deck-answer"><AmountText text={answer} /></p>
            </div>
            <div className="actions">
              <button className="secondary" onClick={() => proceed(true)}>Noch mal</button>
              <button className="primary" onClick={() => proceed(false)}>
                {back === 'solution' ? 'Verstanden' : back === 'correct' ? 'Weiter' : 'Gewusst'}
                <Check size={18} />
              </button>
            </div>
          </>
        ) : task ? (
          <CalculationInput task={task} flip={flip} remember={remember} />
        ) : (
          <button className="primary wide" onClick={() => flip('concept')}>Antwort zeigen</button>
        )}
      </div>
    </Dialog>
  )
}
