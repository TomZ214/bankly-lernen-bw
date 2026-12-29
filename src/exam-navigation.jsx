import React, { useEffect, useRef, useState } from 'react'
import { ArrowRight, Bookmark, Clock3, Grid2X2 } from 'lucide-react'
import './exam-navigation.css'

export function ExamTools({ flags, index, mark, open }) {
  const active = flags.includes(index)
  return (
    <div className="exam-tools">
      <button onClick={open} aria-haspopup="dialog">
        <Grid2X2 size={17} /> Übersicht
        {flags.length > 0 && <span aria-label={flags.length + ' markiert'}>{flags.length}</span>}
      </button>
      <button onClick={mark} aria-label="Frage markieren" aria-pressed={active}>
        <Bookmark size={18} fill={active ? 'currentColor' : 'none'} /> {active ? 'Markiert' : 'Markieren'}
      </button>
    </div>
  )
}

// Only the state of the answer belongs here. Neither the correct option
// nor the lesson's solution is available to the navigation component.
export function Overview({ answers, flags, unanswered, index, total, move, finish, remaining }) {
  const [confirm, ask] = useState(false)
  const title = useRef(null)
  const items = Array.from({ length: total }, (_, n) => n)
  const order = items.map((n) => (index + 1 + n) % total)
  const target = unanswered ? order.find((i) => !answers[i]) : order.find((i) => flags.includes(i))
  useEffect(() => {
    title.current.closest('dialog').scrollTop = 0
    title.current.focus({ preventScroll: true })
  }, [confirm])
  return (
    <div className="exam-overview">
      <small className="eyebrow"><Clock3 size={15} /> Noch {remaining} min</small>
      <h2 id="dialogtitle" ref={title} tabIndex={-1}>{confirm ? 'Schon abgeben?' : 'Fragenübersicht'}</h2>
      {confirm ? (
        <>
          <p>
            {unanswered === 1 ? 'Eine Frage ist noch offen. Sie zählt' :
              unanswered + ' Fragen sind noch offen. Sie zählen'} bei der Abgabe als falsch.
          </p>
          <button className="primary wide" onClick={() => move(target)}>Weiter bearbeiten</button>
          <button className="secondary wide" onClick={finish}>Trotzdem abgeben</button>
          <button className="overview-back" onClick={() => ask(false)}>Zurück zur Übersicht</button>
        </>
      ) : (
        <>
          <div className="exam-counts">
            <span>{total - unanswered} <b>beantwortet</b><i>von {total}</i></span>
            <span>{unanswered} offen</span>
            <span><Bookmark size={14} fill="currentColor" /> {flags.length} markiert</span>
          </div>
          <div className="exam-grid" role="group" aria-label="Direkt zur Frage">
            {items.map((i) => {
              const flagged = flags.includes(i)
              return (
                <button key={i} className={answers[i] ? 'filled' : ''}
                  aria-current={i === index ? 'step' : undefined}
                  aria-label={'Frage ' + (i + 1) + (answers[i] ? ', beantwortet' : ', offen') + (flagged ? ', markiert' : '')}
                  onClick={() => move(i)}>
                  {i + 1}
                  {flagged && <Bookmark size={15} fill="currentColor" />}
                </button>
              )
            })}
          </div>
          {target !== undefined && (
            <button className="primary wide" onClick={() => move(target)}>
              {unanswered ? 'Zur offenen Frage ' : 'Zur Markierung '} {target + 1} <ArrowRight size={18} />
            </button>
          )}
          {unanswered < total && (
            <button className={(target === undefined ? 'primary' : 'secondary') + ' wide'}
              onClick={(e) => unanswered ? ask(true) : finish(e)}>
              {unanswered ? 'Vorzeitig abgeben' : 'Jetzt auswerten'}
            </button>
          )}
        </>
      )}
    </div>
  )
}
