import React, { useState } from 'react'
import {
  ArrowRight,
  ArrowLeft,
  BookOpen,
  ChevronDown,
  ClipboardCheck,
  GraduationCap,
  Layers,
  MapPin,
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
const regions = [...new Set(lessons.map((l) => l.region).filter(Boolean))]

function Topics({ visible, ids, change, filtered, regional }) {
  const all = visible.every((l) => ids.has(l.id))
  const select = regional
    ? visible.length === 1 ? 'Diesen Fall wählen' : 'Alle ' + visible.length + ' Fälle wählen'
    : filtered ? 'Alle Treffer hier wählen' : 'Ganzes Lernfeld wählen'
  return (
    <>
      <button className="selectall" onClick={() => change(visible, !all)}>
        {all ? 'Auswahl hier aufheben' : select}
      </button>
      {visible.map((l) => (
        <label key={l.id} className="topic-option">
          <input type="checkbox" checked={ids.has(l.id)} onChange={(e) => change([l], e.target.checked)} />
          <span>
            {regional && (
              <small className="eyebrow">
                {label(l.lf)} · GAP {findField(l.lf).gap}
              </small>
            )}
            {l.title}
          </span>
        </label>
      ))}
    </>
  )
}
function Group({ field, visible, query, ids, change }) {
  const [expanded, toggle] = useState(false)
  const count = field.lessons.filter((l) => ids.has(l.id)).length
  const open = expanded || !!query
  return (
    <article className="box field" ref={arrive}>
      <button className="fieldrow" aria-expanded={open} onClick={() => toggle(!expanded)} disabled={!!query}>
        <FieldTile lf={field.lf} />
        <span>
          <small className="eyebrow">
            {label(field.lf)}
            {field.lf === 'A' || field.lf === 'B' ? ' · GAP ' + field.gap : ''}
          </small>
          <strong>{field.title}</strong>
        </span>
        {count > 0 && <b className="marked">{count} gewählt</b>}
        <ChevronDown className={open ? 'rotate' : ''} />
      </button>
      {open && (
        <div className="drawer">
          <Topics {...{ visible, ids, change }} filtered={!!query} />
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
  const [region, chooseRegion] = useKept(view, 'region', '')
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
  const found = fields.flatMap((field) => {
    if (asked && field.lf !== asked) return []
    const whole = !term || field.lf === asked || normal([label(field.lf), field.title, field.full].join(' ')).includes(term)
    const visible = field.lessons.filter((l) => (!region || l.region === region) && (whole || teaches(l, term)))
    return visible.length ? [{ field, visible }] : []
  })
  const cases = region ? found.flatMap((group) => group.visible) : []
  return (
    <div className="stack school-choose">
      <div className="tip">
        <h3 className="withicon">
          <GraduationCap />
          Was kommt in der Arbeit dran?
        </h3>
        <p>
          Kombiniere deine Schulthemen oder übe mit Praxisfällen aus deiner Region. Deine Auswahl bleibt
          gespeichert.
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
      <div className="filters school-regions" role="group" aria-label="Praxisfälle nach Region">
        {['', ...regions].map((city) => (
          <button key={city} aria-pressed={region === city} onClick={() => chooseRegion(city)}>
            {city && <MapPin size={16} aria-hidden="true" />}
            {city || 'Alle'}
          </button>
        ))}
      </div>
      {!found.length ? (
        <p role="status">
          {region
            ? 'Kein Treffer in ' + region + '. Wähle „Alle“ oder ändere den Suchbegriff.'
            : 'Kein Treffer. Probiere einen anderen Fachbegriff.'}
        </p>
      ) : region ? (
        <article className="box regional-cases">
          <h3 aria-live="polite">
            {cases.length === 1 ? 'Ein Praxisfall' : cases.length + ' Praxisfälle'} aus {region}
          </h3>
          <Topics visible={cases} {...{ ids, change }} filtered regional />
        </article>
      ) : (
        found.map(({ field, visible }) => (
          <Group key={field.lf} {...{ field, visible, ids, change }} query={term} />
        ))
      )}
    </div>
  )
}
