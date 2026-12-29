import React, { useState } from 'react'
import { ErrorBookLink } from './error-book'
import { ScheduleLink } from './schedule'
import {
  ArrowRight,
  Calculator,
  Pencil,
  SquarePen,
  Printer,
  BookOpen,
  ChevronDown,
  ClipboardCheck,
  ListChecks,
  RotateCcw,
  X,
} from 'lucide-react'
import { fields, label, lessons, plural, sample } from './model'
import { isNote } from './memory'
import { catalogHits, parseSearch } from './search'
import { FilmList } from './films'
import { useKept } from './view'
import { guides } from './guides'
import { CatalogSearch } from './pages'
import { arrive } from './motion'

import { schoolRound } from './random'
import { cases, coachFor, drawCase } from './coach-cases'
import { studyLinks } from './study-links'
import { StudyArt } from './study-art'
import './study.css'

// Only the exam paths split the BW cases into A and B. Keep the original
// lessons so saved selections, videos and results still use their own IDs.
const practice = fields.filter((f) => f.lf === 'A' || f.lf === 'B')
const schoolFields = [
  ...fields.filter((f) => !practice.includes(f)),
  {
    lf: 'BW',
    title: 'Praxisfälle aus dem Bankalltag',
    full: 'Praxisfälle in BW · Baden-Württemberg',
    lessons: practice.flatMap((f) => f.lessons),
  },
]

function Group({ field, visible, query, ids, change, view }) {
  const [open, toggle] = useKept(view, 'school-' + field.lf + ':' + query, !!query)
  const drawer = React.useId()
  const count = field.lessons.filter((l) => ids.has(l.id)).length
  const all = visible.every((l) => ids.has(l.id))
  const select = field.lf === 'BW' ? 'Alle Fälle wählen' : 'Ganzes Lernfeld wählen'
  return (
    <article className={'field' + (count ? ' selected' : '')} ref={arrive}>
      <button
        className="fieldrow"
        aria-expanded={open}
        aria-controls={open ? drawer : undefined}
        onClick={() => toggle(!open)}
      >
        <span>
          <small>
            {label(field.lf)} ·{' '}
            {query ? (
              visible.length + ' Treffer'
            ) : count ? (
              <b>
                {count} von {field.lessons.length} gewählt
              </b>
            ) : (
              plural(visible.length, 'Thema', 'Themen')
            )}
            {query && count > 0 && <b> · {count} gewählt</b>}
          </small>
          <strong>{field.title}</strong>
        </span>
        <ChevronDown className={open ? 'rotate' : ''} />
      </button>
      {open && (
        <div className="drawer" id={drawer}>
          <button className="selectall" onClick={() => change(visible, !all)}>
            {all ? 'Auswahl hier aufheben' : query ? 'Alle Treffer hier wählen' : select}
          </button>
          {visible.map((l) => (
            <label key={l.id} className="topic-option">
              <input
                type="checkbox"
                checked={ids.has(l.id)}
                onChange={(e) => change([l], e.target.checked)}
              />
              {l.title}
            </label>
          ))}
        </div>
      )}
    </article>
  )
}
function Study({ data, selection, setModal, begin, edit, view }) {
  const pool = selection.flatMap((l) => l.qs)
  const missed = new Set(data.mistakes)
  const errors = pool.filter((q) => missed.has(q.id))
  const choices = [...new Set([5, 10, 20, pool.length])].filter((n) => n <= pool.length)
  const [wanted, choose] = useKept(view, 'count', 10)
  const [expanded, toggle] = useKept(view, 'study-topics', false)
  const count = choices.includes(wanted) ? wanted : Math.min(10, pool.length)
  const minutes = Math.ceil(count * 1.5)
  // The error book also contains questions left blank in a timed test.
  const seen = new Set(pool.filter((q) => isNote(data.memo[q.id])).map((q) => q.id))
  const answered = seen.size
  const coaches = [...new Set(pool.map((q) => coachFor[q.id]).filter(Boolean))]
  const { guides: sheets, cards } = studyLinks(selection)
  function run(timed = false) {
    begin({
      title: timed ? 'Klassenarbeit auf Probe' : 'Meine Schulthemen',
      school: true,
      qs: schoolRound(selection, count, timed ? null : seen),
      minutes: timed ? minutes : undefined,
    })
  }
  return (
    <div className="stack school-plan">
      <section className="study-summary" aria-label="Meine Schulthemen">
        <StudyArt />
        <div className="study-description">
          <h3>{selection.length === 1 ? 'Ein Thema' : selection.length + ' Themen'}&nbsp;· {pool.length} Fragen</h3>
          {selection.length <= 2 ? (
            <p>{selection.map((l) => l.title).join(' · ')}</p>
          ) : (
            <button aria-expanded={expanded} onClick={() => toggle(!expanded)}>
              {expanded ? 'Themen ausblenden' : 'Gewählte Themen anzeigen'}
              <ChevronDown className={expanded ? 'rotate' : ''} size={16} />
            </button>
          )}
        </div>
        {selection.length > 2 && expanded && (
          <ul>{selection.map((l) => <li key={l.id}>{l.title}</li>)}</ul>
        )}
        <div className="study-progress">
          <div>
            <strong>{answered === pool.length ? 'Alle Fragen geübt' : answered + ' von ' + pool.length + ' geübt'}</strong>
            <div className="study-meter" aria-hidden="true">
              <div style={{ width: (100 * answered) / pool.length + '%' }} />
            </div>
          </div>
          <button onClick={edit}><Pencil size={15} /> Themen ändern</button>
        </div>
      </section>
      <article className="study-round">
        <h3>Wissen testen</h3>
        <div className="goals school-count" role="group" aria-label="Anzahl der Fragen">
          {choices.map((n) => (
            <button key={n} onClick={() => choose(n)} aria-pressed={count === n}>
              {n === pool.length ? 'Alle (' + n + ')' : n}
            </button>
          ))}
        </div>
        <p>
          {count < selection.length && 'Du übst ' + count + ' deiner ' + selection.length + ' Themen. '}
          {answered > 0 && answered < pool.length
            ? 'Beim Üben kommen je Thema neue Fragen zuerst. '
            : 'Beim Üben siehst du die Lösung sofort. '}
          Die Probearbeit dauert {minutes} Minuten. Dein Ergebnis siehst du am Ende.
        </p>
        <div className="study-actions">
          <button className="primary" onClick={() => run()}>
            Jetzt üben <ArrowRight size={17} />
          </button>
          <button className="secondary" onClick={() => run(true)}>
            <ClipboardCheck size={18} />
            Probearbeit starten
          </button>
        </div>
        <button className="worksheet-link" type="button" aria-haspopup="dialog"
          onClick={() => setModal({ worksheet: { selection, count } })}>
          <Printer size={18} /> Arbeitsblatt erstellen
        </button>
        {answered > 0 && <ScheduleLink school {...{ data, setModal }} />}
        {errors.length > 0 && <ErrorBookLink school {...{ data, setModal }} />}
        {errors.length > 0 && (
          <button
            className="line study-sheet"
            onClick={() => begin({ title: 'Fehler aus der Berufsschule', qs: sample(errors), school: true })}
          >
            <RotateCcw />
            {errors.length} Fehler aus diesen Themen wiederholen
            <ArrowRight />
          </button>
        )}
      </article>
      <article className="study-material">
        <h3>Stoff wiederholen</h3>
        <p>Erkläre das Thema in eigenen Worten und vergleiche deine Antwort mit dem Merksatz.</p>
        <button
          className="secondary"
          onClick={() =>
            setModal({ cards: selection.map((l) => [l.title, l.note]), title: 'Meine Schulthemen' })
          }
        >
          Merksätze lernen <ArrowRight size={17} />
        </button>
        {coaches.map((kind) => (
          <button key={kind} className="line study-sheet" aria-haspopup="dialog"
            onClick={() => setModal({ coach: drawCase(kind) })}>
            <Calculator />
            Rechencoach · {cases[kind].title}
            <ArrowRight />
          </button>
        ))}
        {cards.length > 0 && (
          <button className="line study-sheet" aria-haspopup="dialog"
            onClick={() => setModal({ cards: sample(cards), title: 'Rechnen für die Klassenarbeit' })}>
            <SquarePen />
            {cards.length === 1 ? 'Rechenkarte · ' + cards[0][0] : cards.length + ' Rechenkarten zu deinen Themen'}
            <ArrowRight />
          </button>
        )}
        {sheets.map((lf) => (
          <button key={lf} className="line study-sheet" onClick={() => setModal({ guide: lf })}>
            <BookOpen />
            {label(lf)} · {guides[lf].title}
            <ArrowRight />
          </button>
        ))}
      </article>
      <FilmList {...{ data, begin }} topics={selection.map((l) => l.id)} />
    </div>
  )
}
export function School({ data, update, begin, setModal, view }) {
  const [query, search] = useKept(view, 'query', '')
  const [expanded, toggle] = useState(false)
  const input = React.useRef(null)
  const register = React.useRef(null)
  const summary = React.useRef(null)
  const chosen = React.useId()
  const ids = new Set(data.subjects)
  const selection = lessons.filter((l) => ids.has(l.id))
  const change = (group, add) => {
    const next = new Set(ids)
    group.forEach((l) => (add ? next.add(l.id) : next.delete(l.id)))
    if (!next.size && expanded) {
      toggle(false)
      input.current.focus()
    }
    update({ subjects: [...next] })
  }
  const refine = (value) => {
    if (register.current.getBoundingClientRect().top < 0) register.current.scrollIntoView()
    toggle(false)
    search(value)
  }
  const plan = (study) => {
    toggle(false)
    update({ study })
    window.scrollTo(0, 0)
  }
  if (data.study && selection.length)
    return <Study {...{ data, selection, begin, setModal, view }} edit={() => plan(false)} />
  const lookup = parseSearch(query)
  const { term } = lookup
  const found = schoolFields.flatMap((field) => {
    if (!lookup.inField(field.lf)) return []
    const visible = catalogHits(field, lookup).found ?? field.lessons
    return visible.length ? [{ field, visible }] : []
  })
  return (
    <div className="stack school-choose">
      <div className="school-intro">
        <p>Wähle Themen oder ganze Lernfelder. Deine Auswahl bleibt gespeichert.</p>
        <svg
          viewBox="0 0 84 68"
          width="72"
          aria-hidden="true"
          fill="none"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <g transform="rotate(-8 40 34)">
            <rect x="14" y="9" width="47" height="55" rx="6" fill="var(--pale-edge)" />
            <rect x="13" y="6" width="47" height="55" rx="6" fill="var(--pale)" />
            <path d="M25 5v8m10-8v8m10-8v8" stroke="var(--teal)" strokeWidth="3.5" />
            <path d="m22 24 3 3 6-7m-9 16 3 3 6-7" stroke="var(--teal)" strokeWidth="2.6" />
            <path d="M36 24h15M36 36h12M23 49h17" stroke="var(--teal)" strokeWidth="3.5" opacity=".42" />
          </g>
          <g transform="rotate(39 62 35)">
            <path d="M56 19h12v31l-6 10-6-10Z" fill="#ffc65a" />
            <path d="M63 19h5v31h-5z" fill="#f3a342" />
            <path d="M56 19v-5q0-4 4-4h4q4 0 4 4v5" fill="#f4795d" />
            <path d="M56 19h12" stroke="var(--ink)" strokeWidth="3" />
            <path d="M56 50h12l-6 10Z" fill="#f6dbac" />
            <path d="M59 55h6l-3 5Z" fill="#192b42" />
          </g>
        </svg>
      </div>
      <div ref={register} className="school-register">
        <div
          className="catalog-tools"
          onKeyDown={(e) => {
            if (e.key === 'Escape' && expanded) {
              toggle(false)
              summary.current.focus()
            }
          }}
        >
          <CatalogSearch
            {...{ query, input }}
            search={refine}
            label="Schulthema suchen"
            placeholder="Thema oder Lernfeld suchen"
          />
          <div className="school-action">
            <button
              ref={summary}
              className="school-summary"
              disabled={!selection.length}
              aria-expanded={expanded}
              aria-controls={expanded ? chosen : undefined}
              onClick={() => toggle(!expanded)}
            >
              <ListChecks size={20} />
              <strong role="status">{plural(selection.length, 'Thema', 'Themen')}</strong>
              {!!selection.length && <ChevronDown className={expanded ? 'rotate' : ''} size={17} />}
            </button>
            <button disabled={!selection.length} className="primary" onClick={() => plan(true)}>
              Lernen <ArrowRight size={18} />
            </button>
          </div>
          {expanded && selection.length > 0 && (
            <div className="school-selection" id={chosen}>
              <button className="school-clear" onClick={() => change(selection, false)}>
                Auswahl leeren
              </button>
              <div className="chips">
                {selection.map((l) => (
                  <button key={l.id} aria-label={l.title + ' entfernen'} onClick={() => change([l], false)}>
                    {l.title}
                    <X size={15} />
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>
        {!found.length ? (
          <p role="status">Kein Treffer. Probiere einen anderen Fachbegriff.</p>
        ) : (
          term && (
            <span className="catalog-access" role="status">
              {plural(
                found.reduce((sum, group) => sum + group.visible.length, 0),
                'Thema',
                'Themen',
              )}{' '}
              gefunden
            </span>
          )
        )}
        {found.map(({ field, visible }) => (
          <Group key={field.lf + ':' + term} {...{ field, visible, ids, change, view }} query={term} />
        ))}
      </div>
    </div>
  )
}
