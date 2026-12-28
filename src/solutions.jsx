import React, { useLayoutEffect, useRef } from 'react'
import { ArrowUp, Check, ChevronRight, Lightbulb, RotateCcw, X } from 'lucide-react'
import { findField, glue, label, plural, sample } from './model'
import { CoachLink } from './coach'
import { coachFor } from './coach-cases'
import './solutions.css'

function Answer({ q, number, answer, wrong, setModal }) {
  const lesson = wrong && findField(q.lf).lessons.find((l) => q.id.startsWith(l.id + '-'))
  return (
    <article className={'box review' + (wrong ? ' missed' : '')}>
      <small>{label(q.lf)} · {q.title}</small>
      <strong>{number}. {q.prompt}</strong>
      {wrong && (
        <p className="bad">
          <X size={18} />
          <span>Deine Antwort · {answer || 'Keine Antwort'}</span>
        </p>
      )}
      <p className="good">
        <Check size={18} />
        <span>Richtig · {q.answer}</span>
      </p>
      <p>{glue(q.explanation)}</p>
      {wrong && coachFor[q.id] && <CoachLink kind={coachFor[q.id]} setModal={setModal} />}
      {lesson?.note && (
        <details>
          <summary><Lightbulb size={17} /> Merksatz zur Lektion <ChevronRight size={17} /></summary>
          <p>{glue(lesson.note)}</p>
        </details>
      )}
    </article>
  )
}

// Keep answer numbers and topic totals tied to the original round, even when
// the last questions were unanswered or the reader switches filters.
export function Solutions({ session, answers, filter, setFilter, begin, resultTitle, setModal }) {
  const { qs, minutes, school } = session
  const heading = useRef(null)
  const topics = new Map()
  const rows = qs.map((q, i) => {
    const wrong = answers[i] !== q.answer
    const name = school ? q.title : label(q.lf) + ' · ' + findField(q.lf).title
    const topic = topics.get(name) || { name, total: 0, right: 0 }
    topic.total++
    if (!wrong) topic.right++
    topics.set(name, topic)
    return { q, number: i + 1, answer: answers[i], wrong, name }
  })
  const scope = filter?.name ? rows.filter((row) => row.name === filter.name) : rows
  const mistakes = scope.filter((row) => row.wrong)
  const visible = filter?.errors ? mistakes : scope
  useLayoutEffect(() => {
    if (!filter?.jump) return
    heading.current.focus({ preventScroll: true })
    heading.current.scrollIntoView({ block: 'start' })
  }, [filter])
  return (
    <>
      {(school || minutes) && (
        <article className="box review-summary">
          <h3>Ergebnis nach {school ? 'Thema' : 'Lernfeld'}</h3>
          {[...topics.values()]
            .sort((a, b) => a.right / a.total - b.right / b.total)
            .map(({ name, right, total }) => (
              <button
                className="log"
                key={name}
                onClick={() => setFilter({ name, jump: true })}
                aria-label={name + ', ' + right + ' von ' + total + ' richtig. Lösungen ansehen'}
                aria-controls="solutions"
              >
                <span>{name}</span>
                <b className={right === total ? 'complete' : ''}>{right} / {total}</b>
                <ChevronRight size={17} />
              </button>
            ))}
        </article>
      )}
      <section id="solutions" aria-labelledby="solutions-title">
        <h2 id="solutions-title" ref={heading} tabIndex={-1}>Deine Auswertung</h2>
        {filter?.name && (
          <button
            className="review-scope"
            aria-label={'Filter entfernen. ' + filter.name}
            onClick={() => setFilter({ jump: true })}
          >
            {filter.name}<X size={17} />
          </button>
        )}
        {mistakes.length > 0 && (
          <div className="review-filters" role="group" aria-label="Antworten filtern">
            <button aria-pressed={!filter?.errors} onClick={() => setFilter({ name: filter?.name })}>
              Alle {scope.length}
            </button>
            <button aria-pressed={!!filter?.errors} onClick={() => setFilter({ name: filter?.name, errors: true })}>
              Fehler ({mistakes.length})
            </button>
          </div>
        )}
        <div className="stack">
          {visible.map((row) => <Answer key={row.q.id} {...row} setModal={setModal} />)}
        </div>
        {filter?.errors && (
          <button
            className="primary wide"
            onClick={() => begin({
              title: school ? 'Fehler aus der Berufsschule' : 'Fehler wiederholen',
              school,
              qs: sample(mistakes.map((row) => row.q)),
            })}
          >
            <RotateCcw size={18} />
            {plural(mistakes.length, 'Frage', 'Fragen')} wiederholen
          </button>
        )}
        <button
          className="review-up"
          onClick={() => {
            resultTitle.current.focus({ preventScroll: true })
            window.scrollTo(0, 0)
          }}
        >
          <ArrowUp size={17} /> Zum Ergebnis
        </button>
      </section>
    </>
  )
}
