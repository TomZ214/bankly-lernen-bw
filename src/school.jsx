import React, { useState } from 'react'
import { ErrorBookLink } from './error-book'
import { ScheduleLink } from './schedule'
import {
  ArrowRight,
  ArrowLeft,
  BookOpen,
  ChevronDown,
  ClipboardCheck,
  GraduationCap,
  Layers,
  RotateCcw,
  Search,
  X,
} from 'lucide-react'
import { fields, findField, label, lessons, sample } from './model'
import { askedField, normal, searchKeys, teaches } from './search'
import { FilmList } from './films'
import { useKept } from './view'
import { guides } from './guides'
import { FieldTile } from './pages'
import { arrive } from './motion'

// Mix one question per selected topic before drawing the next one from the same topic.
export function schoolRound(selection, limit) {
  const groups = sample(selection).map((l) => sample(l.qs))
  const qs = []
  while (qs.length < limit && groups.some((g) => g.length)) {
    for (const g of groups) if (g.length && qs.length < limit) qs.push(g.pop())
  }
  return qs
}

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

function Group({ field, visible, query, ids, change }) {
  const [expanded, toggle] = useState(false)
  const count = field.lessons.filter((l) => ids.has(l.id)).length
  const all = visible.every((l) => ids.has(l.id))
  const select = field.lf === 'BW' ? 'Alle Fälle wählen' : 'Ganzes Lernfeld wählen'
  const open = expanded || !!query
  return (
    <article className="box field" ref={arrive}>
      <button className="fieldrow" aria-expanded={open} onClick={() => toggle(!expanded)} disabled={!!query}>
        <FieldTile lf={field.lf} />
        <span>
          <small className="eyebrow">{label(field.lf)}</small>
          <strong>{field.title}</strong>
        </span>
        {count > 0 && <b className="marked">{count} gewählt</b>}
        <ChevronDown className={open ? 'rotate' : ''} />
      </button>
      {open && (
        <div className="drawer">
          <button className="selectall" onClick={() => change(visible, !all)}>
            {all ? 'Auswahl hier aufheben' : query ? 'Alle Treffer hier wählen' : select}
          </button>
          {visible.map((l) => (
            <label key={l.id} className="topic-option">
              <input type="checkbox" checked={ids.has(l.id)} onChange={(e) => change([l], e.target.checked)} />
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
  const count = choices.includes(wanted) ? wanted : Math.min(10, pool.length)
  const minutes = Math.ceil(count * 1.5)
  const byField = [...new Set(selection.map((l) => l.lf))]
  function run(timed = false) {
    begin({
      title: timed ? 'Klassenarbeit auf Probe' : 'Meine Schulthemen',
      school: true,
      qs: schoolRound(selection, count),
      minutes: timed ? minutes : undefined,
    })
  }
  return (
    <div className="stack school-plan">
      <button className="backlink" onClick={edit}>
        <ArrowLeft size={17} />
        Themen ändern
      </button>
      <div className="tip">
        <h3>
          {selection.length === 1 ? 'Ein Thema' : selection.length + ' Themen'} · {pool.length} Fragen
        </h3>
        <p>{selection.map((l) => l.title).join(' · ')}</p>
      </div>
      <article className="box">
        <h3 className="withicon">
          <Layers />
          Stoff wiederholen
        </h3>
        <p>
          Frage dich zuerst selbst, was du über jedes Thema weißt. Vergleiche dann deine Erklärung mit dem
          Merksatz.
        </p>
        <button
          className="secondary"
          onClick={() =>
            setModal({ cards: selection.map((l) => [l.title, l.note]), title: 'Meine Schulthemen' })
          }
        >
          Merksätze lernen <ArrowRight size={17} />
        </button>
        {byField
          .filter((lf) => guides[lf])
          .map((lf) => (
            <button key={lf} className="line study-sheet" onClick={() => setModal({ guide: lf })}>
              <BookOpen />
              {label(lf)} · {guides[lf].title}
              <ArrowRight />
            </button>
          ))}
      </article>
      <FilmList {...{ data, begin }} topics={selection.map((l) => l.id)} />
      <article className="box">
        <h3>Wissen testen</h3>
        <div className="goals school-count" role="group" aria-label="Anzahl der Fragen">
          {choices.map((n) => (
            <button key={n} onClick={() => choose(n)} aria-pressed={count === n}>
              {n === pool.length ? 'Alle (' + n + ')' : n}
            </button>
          ))}
        </div>
        <p>
          {count < selection.length
            ? 'Zufällige Auswahl aus deinen Themen.'
            : 'Die Fragen verteilen sich auf alle gewählten Themen.'}{' '}
          Im Übungsmodus bekommst du die Lösung sofort. In der Probearbeit hast du {minutes} Minuten und
          siehst die Auswertung am Ende.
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
        {pool.some((q) => data.memo[q.id]) && <ScheduleLink school {...{ data, setModal }} />}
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
    </div>
  )
}
export function School({ data, update, begin, setModal, view }) {
  const [query, search] = useKept(view, 'query', '')
  const ids = new Set(data.subjects)
  const selection = lessons.filter((l) => ids.has(l.id))
  const change = (group, add) => {
    const next = new Set(ids)
    group.forEach((l) => (add ? next.add(l.id) : next.delete(l.id)))
    update({ subjects: [...next] })
  }
  const plan = (study) => {
    update({ study })
    window.scrollTo(0, 0)
  }
  if (data.study && selection.length)
    return <Study {...{ data, selection, begin, setModal, view }} edit={() => plan(false)} />
  const term = normal(query.trim())
  const asked = askedField(query)
  const found = schoolFields.flatMap((field) => {
    if (asked && field.lf !== asked) return []
    const whole =
      !term || field.lf === asked || normal([label(field.lf), field.title, field.full].join(' ')).includes(term)
    const visible = whole
      ? field.lessons
      : field.lessons.filter(
          (l) => teaches(l, term) || (field.lf === 'BW' && normal(findField(l.lf).full).includes(term)),
        )
    return visible.length ? [{ field, visible }] : []
  })
  return (
    <div className="stack school-choose">
      <div className="tip">
        <h3 className="withicon">
          <GraduationCap />
          Was kommt in der Arbeit dran?
        </h3>
        <p>
          Kombiniere Themen aus allen 13 Lernfeldern, WiSo und den Praxisfällen für Baden-Württemberg.
          Deine Auswahl bleibt gespeichert.
        </p>
      </div>
      <div className="school-action">
        <div>
          <strong>{selection.length === 1 ? '1 Thema' : selection.length + ' Themen'}</strong>
          {selection.length > 0 && <button onClick={() => update({ subjects: [] })}>Auswahl leeren</button>}
        </div>
        <button disabled={!selection.length} className="primary" onClick={() => plan(true)}>
          Lernen <ArrowRight size={18} />
        </button>
      </div>
      {selection.length > 0 && (
        <div className="chips">
          {selection.map((l) => (
            <button key={l.id} aria-label={l.title + ' entfernen'} onClick={() => change([l], false)}>
              {l.title}
              <X size={15} />
            </button>
          ))}
        </div>
      )}
      <label className="search">
        <Search size={20} />
        <input
          aria-label="Schulthema suchen"
          type="search"
          {...searchKeys}
          placeholder="z. B. Zinsen oder Vollmacht"
          value={query}
          onChange={(e) => search(e.target.value)}
        />
      </label>
      {!found.length && <p role="status">Kein Treffer. Probiere einen anderen Fachbegriff.</p>}
      {found.map(({ field, visible }) => (
        <Group key={field.lf} {...{ field, visible, ids, change }} query={term} />
      ))}
    </div>
  )
}
