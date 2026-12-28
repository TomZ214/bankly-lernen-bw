import React, { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { ArrowRight, Check, ChevronRight, Flag, RotateCcw, X } from 'lucide-react'
import { day, label, plural, sample } from './model'
import { canRun } from './season'
import { recentQuestions } from './run-deck'
import { Dialog } from './session'
import './gate-review.css'

function Gates({ cleared = false }) {
  return (
    <svg className="gate-art" viewBox="0 0 64 54" fill="none" aria-hidden="true">
      <path d="M3 42 21 24h22l18 18-29 9Z" fill="#7042dd" opacity=".21" />
      {[3, 37, 20].map((x, i) => (
        <g key={x} transform={'translate(' + x + ' ' + (i === 2 ? 11 : 4) + ')'}>
          <path d="M0 33V8L5 1h14l5 7v25h-6V11H6v22Z" fill={i === 2 ? '#0c7d72' : '#6340bb'} />
          <path d="M3 29V8l3-4h12l3 4v21" stroke={i === 2 ? '#43e7b6' : '#b79aff'} strokeWidth="4" />
          <path d="M5 10 8 6h8l3 4v22H5Z" fill={i === 2 ? '#165052' : '#392775'} />
          {i === 2 && cleared && <path d="m7 19 3 3 7-8" stroke="#90ffda" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />}
        </g>
      ))}
    </svg>
  )
}

export function GateLink({ data, setModal }) {
  if (!canRun(data, day().slice(0, 7))) return null
  const open = Object.values(data.flash).filter((value) => value === 0).length
  if (!open) return null
  return (
    <button className="gate-launch" aria-haspopup="dialog" onClick={() => setModal({ gateReview: 'all' })}>
      <Gates />
      <span>
        <strong>Verpasste Tore üben</strong>
        <small>Fino Run · {plural(open, 'offenes Tor', 'offene Tore')}</small>
      </span>
      <ChevronRight size={19} aria-hidden="true" />
    </button>
  )
}

// Prioritise questions that have rested. Two wordings of the same fact
// need only one slot, even if they were both missed in different runs.
function makeRound(blitz, data, scope) {
  const recent = recentQuestions(data.runner.recent, [])
  const missed = blitz.filter((q) => data.flash[q.id] === 0 && (scope === 'all' || scope.includes(q.id)))
  const byAge = sample(missed).sort((a, b) => recent.indexOf(a.id) - recent.indexOf(b.id))
  const facts = new Set()
  const cards = []
  for (const q of byAge) {
    const key = q.lesson + ':' + q.options[0]
    if (facts.has(key)) continue
    facts.add(key)
    cards.push({ q, choices: sample(q.options) })
    if (cards.length === 5) break
  }
  return cards
}

function Round({ bank, data, update, close, modal }) {
  const [cards, deal] = useState(() => makeRound(bank.blitz, data, modal.gateReview))
  const [at, move] = useState(0)
  const [results, record] = useState([])
  const answered = results.length > at
  const heading = useRef(null)
  const feedback = useRef(null)
  const { q, choices } = cards[at] ?? {}
  const score = results.filter((choice, i) => choice === cards[i].q.options[0]).length
  useLayoutEffect(() => {
    const target = answered ? feedback.current : heading.current
    target.focus({ preventScroll: true })
    if (answered) target.scrollIntoView({ block: 'nearest' })
    else target.closest('dialog').scrollTop = 0
  }, [at, answered])

  function check(choice) {
    if (answered) return
    const ok = choice === q.options[0]
    record([...results, choice])
    // Record one correction immediately, even when closing between gates.
    // Regular questions, records, coins and XP are independent of this drill.
    if (data.flash[q.id] === 0) update({
      flash: bank.recall(data.flash, [{ q, ok }]),
      runner: { ...data.runner, recent: recentQuestions(data.runner.recent, [q.id]) },
    })
  }
  if (!q) {
    // A repeat is a deliberate choice. Do not mix in other runs or corrected gates.
    const missed = cards.filter(({ q }, i) => results[i] !== q.options[0] && data.flash[q.id] === 0)
    const cleared = cards.length > 0 && score === cards.length
    function retry() {
      deal(makeRound(bank.blitz, data, missed.map(({ q }) => q.id)))
      record([])
      move(0)
    }
    return (
      <div className="gate-finish">
        {cleared ? <Gates cleared /> : <div className="gate-crumb"><Flag size={16} aria-hidden="true" /> Fino Run</div>}
        <h2 id="dialogtitle" ref={heading} tabIndex={-1}>
          {cards.length ? score + ' von ' + cards.length + ' korrigiert' : 'Keine offenen Tore gefunden'}
        </h2>
        {missed.length > 0 ? (
          <div className="gate-recap">
            <h3>Noch offen</h3>
            <p>Öffne eine Frage, um die Lösung zu sehen.</p>
            <ul>
              {missed.map(({ q }) => (
                <li key={q.id}>
                  <details>
                    <summary>{q.prompt} <ChevronRight size={17} aria-hidden="true" /></summary>
                    <strong>{q.options[0]}</strong>
                    <p>{q.explanation}</p>
                  </details>
                </li>
              ))}
            </ul>
          </div>
        ) : (
          <p>
            {!cards.length
              ? 'Zu deinen gespeicherten Toren ist gerade keine passende Frage verfügbar.'
              : !cleared
              ? 'Für diese Runde sind keine weiteren Fragen offen.'
              : cards.length === 1
              ? 'Beantworte diese Frage im Lauf noch zweimal in Folge richtig. Dann gilt sie als sicher.'
              : 'Jede dieser Fragen gilt als sicher, wenn du sie im Lauf noch zweimal in Folge richtig beantwortest.'}
          </p>
        )}
        {missed.length > 0 && (
          <button className="primary wide" onClick={retry}>
            <RotateCcw size={18} /> {plural(missed.length, 'Tor', 'Tore')} erneut üben
          </button>
        )}
        <button className={(missed.length ? 'secondary' : 'primary') + ' wide'} onClick={close}>
          Fertig {cleared && <Check size={19} />}
        </button>
      </div>
    )
  }
  const ok = results[at] === q.options[0]
  return (
    <>
      <div className="gate-crumb"><Flag size={16} aria-hidden="true" /> Fino Run · {label(q.lf)}</div>
      <div className="gate-track">
        <span>Tor {at + 1} von {cards.length}</span>
        {cards.map(({ q: item }, i) => (
          <i key={item.id} aria-hidden="true" className={i < results.length
            ? results[i] === item.options[0] ? 'hit' : 'miss' : i === at ? 'now' : ''} />
        ))}
      </div>
      <h2 id="dialogtitle" ref={heading} tabIndex={-1}>{q.prompt}</h2>
      <div className="gate-options">
        {choices.map((choice, i) => {
          const right = answered && choice === q.options[0]
          const wrong = answered && !right && choice === results[at]
          return (
            <button
              key={choice}
              disabled={answered}
              className={right ? 'hit' : wrong ? 'miss' : ''}
              aria-label={right ? choice + ', richtig' : wrong ? choice + ', deine falsche Antwort' : undefined}
              onClick={() => check(choice)}
            >
              <b aria-hidden="true">{right ? <Check size={19} /> : wrong ? <X size={19} /> : 'ABC'[i]}</b>
              <span>{choice}</span>
            </button>
          )
        })}
      </div>
      {!answered ? <p className="gate-note">Übungsrunde ohne Zeitdruck. XP und Münzen sammelst du im Lauf.</p> : (
        <div ref={feedback} tabIndex={-1} className="gate-bottom" role="group" aria-labelledby="gate-reason">
          <div id="gate-reason" className={'gate-feedback ' + (ok ? 'hit' : 'miss')}>
            <strong>{ok ? 'Richtig · 1 von 3 Treffern' : 'Richtig ist „' + q.options[0] + '“.'}</strong>
            <p>{q.explanation}</p>
          </div>
          <button className="primary wide" onClick={() => move(at + 1)}>
            {at + 1 === cards.length ? 'Auswertung' : 'Nächstes Tor'} <ArrowRight size={19} />
          </button>
        </div>
      )}
    </>
  )
}

export function GateReview(props) {
  const [bank, loaded] = useState()
  useEffect(() => {
    let active = true
    import('./run-questions').then(
      (module) => active && loaded(module),
      () => active && loaded(null),
    )
    return () => { active = false }
  }, [])
  // The launcher disappears when the last outstanding gate is corrected.
  function close() {
    props.close()
    requestAnimationFrame(() => {
      if (document.activeElement === document.body && !document.querySelector('.gate-launch'))
        document.querySelector('.run-promo')?.focus({ preventScroll: true })
    })
  }
  return (
    <Dialog close={close}>
      <div className="gate-review">
        {bank ? <Round {...props} bank={bank} close={close} /> : (
          <>
            <h2 id="dialogtitle">Verpasste Tore</h2>
            {bank === null ? (
              <>
                <p role="alert">Die Fragen konnten nicht geladen werden. Prüfe deine Verbindung und lade die Seite neu. Deine Tore bleiben gespeichert.</p>
                <button className="secondary wide" onClick={close}>Zurück</button>
              </>
            ) : <p role="status">Die Fragen laden …</p>}
          </>
        )}
      </div>
    </Dialog>
  )
}
