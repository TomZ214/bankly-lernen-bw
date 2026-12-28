import React, { useEffect, useRef, useState } from 'react'
import { ArrowLeft, ArrowRight, BookOpenCheck, Check, ChevronDown, ChevronRight, Lightbulb, Search } from 'lucide-react'
import { findField, glue, label, lessons, plural } from './model'
import { drawPractice } from './random'
import { askedField, normal, searchKeys } from './search'
import { Dialog } from './session'
import { LessonFilms } from './films'
import { coachFor } from './coach-cases'
import { CoachLink } from './coach'
import './error-book.css'

export function ErrorBookLink({ data, setModal, school = false }) {
  if (!data.mistakes.length) return null
  return (
    <button className="book-link" onClick={() => setModal({ book: { scope: school ? 'school' : 'all' } })}>
      <span className="book-cover"><BookOpenCheck size={24} /></span>
      <span>
        <strong>{school ? 'Fehlerheft zur Klassenarbeit' : 'Mein Fehlerheft'}</strong>
        <small>{school ? 'Nur deine Schulthemen' : plural(data.mistakes.length, 'offene Frage', 'offene Fragen') + ' · GAP 1 und 2'}</small>
      </span>
      <ChevronRight size={20} />
    </button>
  )
}

// Only open questions enter the index. Looking something up never changes
// the stored mistakes or awards XP. Only a completed round can do that.
function groupsFor(data, scope, query) {
  const open = new Set(data.mistakes)
  const school = new Set(data.subjects)
  const field = askedField(query)
  const words = field ? [] : normal(query.trim()).split(/\s+/).filter(Boolean)
  const groups = []
  for (const lesson of lessons) {
    const lf = findField(lesson.lf)
    if (scope === 'school' && !school.has(lesson.id)) continue
    if (typeof scope === 'number' && lf.gap !== scope) continue
    if (field && field !== lf.lf) continue
    const qs = lesson.qs.filter((q) => {
      if (!open.has(q.id)) return false
      if (!words.length) return true
      const haystack = normal([lesson.title, label(lf.lf), lf.title, q.prompt].join(' '))
      return words.every((word) => haystack.includes(word))
    })
    if (qs.length) groups.push({ lesson, qs })
  }
  return groups.sort((a, b) => b.qs.length - a.qs.length)
}

const initial = 6

export function ErrorBook({ modal, data, setModal, close, begin }) {
  const [view, update] = useState(modal.book)
  const { scope, query = '', topic, limit = initial } = view
  const groups = groupsFor(data, scope, query)
  const group = groups.find((g) => g.lesson.id === topic)
  const pool = groups.flatMap((g) => g.qs)
  const n = Math.min(10, pool.length)
  const run = (qs) => begin({ title: 'Fehlerheft', qs: drawPractice(qs, 10), book: view })
  const select = (lesson) => update({ scope, query, topic: lesson.id, limit })
  const reset = () => update({ scope: 'all' })
  const previous = useRef(null)
  const back = () => update({ scope, query, limit, from: topic })
  useEffect(() => {
    if (!topic && view.from && previous.current) {
      previous.current.focus({ preventScroll: true })
      previous.current.scrollIntoView({ block: 'nearest' })
    }
  }, [topic, view.from])
  const gap = (l) => 'GAP ' + findField(l.lf).gap + ' · ' + label(l.lf)

  if (topic) {
    const lesson = group?.lesson ?? lessons.find((l) => l.id === topic)
    return (
      <Dialog key="topic" close={back}>
        <div className="error-book">
          <button className="book-back" onClick={back}><ArrowLeft size={17} /> Alle Themen</button>
          <small className="eyebrow">{gap(lesson)}</small>
          <h2 id="dialogtitle">{lesson.title}</h2>
          {group ? (
            <>
              <button className="primary wide" onClick={() => run(group.qs)}>
                {plural(group.qs.length, 'Frage', 'Fragen')} üben <ArrowRight size={17} />
              </button>
              <p>Überlege zuerst selbst. Beim Aufklappen siehst du die Lösung und den Grund.</p>
              {group.qs.map((q) => (
                <article className="book-question" key={q.id}>
                  <h3>{q.prompt}</h3>
                  <details open={view.question === q.id} onToggle={(e) => {
                    if (e.currentTarget.open) update((old) => old.question === q.id ? old : { ...old, question: q.id })
                    else update((old) => old.question === q.id ? { ...old, question: null } : old)
                  }}>
                    <summary>Lösung <ChevronDown size={18} /></summary>
                    <div className="book-answer"><Check size={17} /> {q.answer}</div>
                    <p>{glue(q.explanation)}</p>
                    {coachFor[q.id] && (
                      <CoachLink kind={coachFor[q.id]} setModal={(cfg) => setModal({ ...cfg, returnTo: { book: view } })} />
                    )}
                  </details>
                  {group.qs.length > 1 && (
                    <button className="book-single" onClick={() => run([q])}>Nur diese Frage üben <ArrowRight size={15} /></button>
                  )}
                </article>
              ))}
              <details className="book-note">
                <summary><Lightbulb size={17} /> Merksatz <ChevronDown size={18} /></summary>
                <p>{glue(lesson.note)}</p>
              </details>
              <LessonFilms lesson={lesson} begin={({ film }) => begin({ film, book: view })} />
              <button className="wide book-footer" onClick={back}><ArrowLeft size={17} /> Zur Themenliste</button>
            </>
          ) : (
            <div className="book-clear" role="status">
              <BookOpenCheck size={32} />
              <h3>Alle ausgewählten Fragen gelöst!</h3>
              <p>Bankly fragt sie später noch einmal ab.</p>
              <button className="primary wide" onClick={back}>Zum Fehlerheft</button>
            </div>
          )}
        </div>
      </Dialog>
    )
  }
  return (
    <Dialog key="list" close={close}>
      <div className="error-book">
        <small className="eyebrow">Wiederholen</small>
        <h2 id="dialogtitle">Mein Fehlerheft</h2>
        {!data.mistakes.length ? (
          <div className="book-clear">
            <BookOpenCheck size={32} />
            <h3>Alles aufgearbeitet!</h3>
            <p>Dein Fehlerheft ist leer. Später kommen diese Fragen zum Auffrischen zurück.</p>
            <button className="primary wide" onClick={close}>Fertig</button>
          </div>
        ) : (
          <>
            <div className="book-scope" role="group" aria-label="Fehler filtern">
              {[['all', 'Alle'], [1, 'GAP 1'], [2, 'GAP 2'], ['school', 'Schule']].map(([value, name]) =>
                (value !== 'school' || data.subjects.length > 0) && (
                  <button key={value} aria-pressed={scope === value}
                    onClick={() => update({ scope: value, query })}>{name}</button>
                )
              )}
            </div>
            <label className="search">
              <Search size={18} />
              <input type="search" aria-label="Fehlerheft durchsuchen" placeholder="Thema, Frage oder LF 3"
                {...searchKeys} value={query} onChange={(e) => update({ scope, query: e.target.value })} />
            </label>
            {n ? (
              <>
                <div className="book-subtotal" role="status">
                  {plural(pool.length, 'offene Frage', 'offene Fragen')} · {plural(groups.length, 'Thema', 'Themen')}
                </div>
                <button className="primary wide book-run" onClick={() => run(pool)}>
                  {plural(n, 'Frage', 'Fragen')} wiederholen <ArrowRight size={17} />
                </button>
                <p>Tippe auf ein Thema für die Lösungswege. Löse eine Frage richtig und beende die Runde, um sie abzuhaken.</p>
                <div className="book-list">
                  {groups.slice(0, limit).map(({ lesson, qs }) => (
                    <button key={lesson.id} onClick={() => select(lesson)}
                      ref={lesson.id === view.from ? previous : null}>
                      <span>
                        <small>{gap(lesson)}</small>
                        {lesson.title}
                      </span>
                      <b aria-label={plural(qs.length, 'offene Frage', 'offene Fragen')}>{qs.length}</b>
                      <ChevronRight size={18} />
                    </button>
                  ))}
                </div>
                {groups.length > limit ? (
                  <button className="secondary wide" onClick={() => update({ ...view, limit: limit + 10 })}>
                    Weitere Themen <ChevronDown size={16} />
                  </button>
                ) : (
                  <button className="wide book-footer" onClick={close}>Fehlerheft schließen</button>
                )}
              </>
            ) : (
              <>
                <p role="status">{query.trim() ? 'Keine offene Frage passt zu deiner Suche.' :
                  scope === 'school' ? 'In deinen Schulthemen ist gerade keine Frage offen.' :
                    'In diesem Prüfungsteil ist gerade keine Frage offen.'}</p>
                <button className="secondary wide" onClick={reset}>Alle Fehler anzeigen</button>
              </>
            )}
          </>
        )}
      </div>
    </Dialog>
  )
}
