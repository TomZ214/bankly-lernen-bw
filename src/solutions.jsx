import React, { useLayoutEffect, useRef } from 'react'
import { ArrowUp, Bookmark, Check, ChevronRight, Lightbulb, RotateCcw, X } from 'lucide-react'
import { findField, glue, label, plural, sample } from './model'
import { CoachLink } from './coach'
import { AmountText, QuestionText } from './question'
import { coachFor } from './coach-cases'
import './solutions.css'

function Answer({ q, number, answer, wrong, marked, setModal }) {
  const lesson = (wrong || marked) && findField(q.lf).lessons.find((l) => q.id.startsWith(l.id + '-'))
  return (
    <article className={'box review' + (wrong ? ' missed' : '')}>
      <small>
        {marked && <span className="review-badge"><Bookmark size={13} fill="currentColor" /> Markiert</span>}
        {label(q.lf)} · {q.title}
      </small>
      <strong><QuestionText number={number} prompt={q.prompt} /></strong>
      {wrong && (
        <p className="bad">
          <X size={18} />
          <span>{answer ? <>Deine Antwort · <AmountText text={answer} /></> : 'Keine Antwort'}</span>
        </p>
      )}
      <p className="good">
        <Check size={18} />
        <span>Richtig · <AmountText text={q.answer} /></span>
      </p>
      <p>{glue(q.explanation)}</p>
      {(wrong || marked) && coachFor[q.id] && <CoachLink kind={coachFor[q.id]} setModal={setModal} />}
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
export function Solutions({ session, answers, flags, filter, setFilter, begin, resultTitle, setModal }) {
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
    return { q, number: i + 1, answer: answers[i], wrong, name, marked: flags.includes(i) }
  })
  const scope = filter?.name ? rows.filter((row) => row.name === filter.name) : rows
  const mistakes = scope.filter((row) => row.wrong)
  const marked = scope.filter((row) => row.marked)
  const mode = filter?.mode
  const visible = mode === 'errors' ? mistakes : mode === 'marked' ? marked : scope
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
        {(mistakes.length > 0 || marked.length > 0) && (
          <div className="review-filters" role="group" aria-label="Antworten filtern">
            <button aria-pressed={!mode} onClick={() => setFilter({ name: filter?.name })}>
              Alle {scope.length}
            </button>
            {mistakes.length > 0 && (
              <button className="errors" aria-pressed={mode === 'errors'} onClick={() => setFilter({ name: filter?.name, mode: 'errors' })}>
                Fehler ({mistakes.length})
              </button>
            )}
            {marked.length > 0 && (
              <button className="tagged" aria-pressed={mode === 'marked'} onClick={() => setFilter({ name: filter?.name, mode: 'marked' })}>
                Markiert ({marked.length})
              </button>
            )}
          </div>
        )}
        <div className="stack">
          {visible.map((row) => <Answer key={row.q.id} {...row} setModal={setModal} />)}
        </div>
        {mode && (
          <button
            className="primary wide"
            onClick={() => begin({
              title: mode === 'marked' ? 'Markierte Fragen' : school ? 'Fehler aus der Berufsschule' : 'Fehler wiederholen',
              school,
              qs: sample(visible.map((row) => row.q)),
            })}
          >
            <RotateCcw size={18} />
            {plural(visible.length, 'Frage', 'Fragen')} wiederholen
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
