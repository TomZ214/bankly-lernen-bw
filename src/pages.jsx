import React, { useState } from 'react'
import { arrive } from './motion'
import { ErrorBook, ErrorBookLink } from './error-book'
import { Schedule, ScheduleLink } from './schedule'
import {
  ArrowRight,
  Monitor,
  Moon,
  Sun,
  BookOpen,
  ChevronRight,
  ChevronDown,
  Check,
  Search,
  ExternalLink,
  RotateCcw,
  Calculator,
  Layers,
  Lightbulb,
  MapPin,
  Scale,
  X,
} from 'lucide-react'
import {
  fields,
  questions,
  lessons,
  paths,
  findField,
  label,
  sample,
  day,
  streak,
  sum,
  defaults,
  score,
  pct,
  isDay,
  pace,
  plural,
  glue,
} from './model'
import { catalogHits, parseSearch, searchKeys } from './search'
import { useKept } from './view'
import { Bolt, Flame } from './art'
import { Account } from './account'
import { memoryStats } from './memory'
import { LessonFilms } from './films'
import { PassLink, Profile } from './pass'
import { CompanionSettings } from './fino'
import { Backup } from './backup'
import { guides } from './guides'
import { cards } from './cards'
import { AmountText } from './question'
import { challenges, fieldChallenges, guideChallenge } from './challenge'
import { guideForLesson } from './study-links'
import { Advanced, parseInput } from './advanced'
import { Coach } from './coach'
import { makeCase } from './coach-cases'
import { equipment, runTarget, canRun, setRunCode } from './season'
import { LibraryArt, SubjectArt } from './library-art'
import { Dialog } from './session'
import { CaseDialog } from './exam'
import { ExamCalculator } from './exam-calculator'
import { Worksheet } from './worksheet'
import { GateReview } from './gate-review'
import { grades } from './run-grades'
import { measured } from './run-tune'
import './catalog.css'
export { Exam } from './exam'
const month = new Intl.DateTimeFormat('de-DE', { month: 'short' })
const compactDate = (d) => d.split('-').reverse().join('.')
const goals = [15, 30, 50, 100]
function Goals({ data, update }) {
  return (
    <div className="goals">
      {goals.map((n) => (
        <button key={n} aria-pressed={data.goal === n} onClick={() => update({ goal: n })}>
          {n} XP
        </button>
      ))}
    </div>
  )
}
const tones = ['teal', 'violet', 'blue', 'amber', 'coral']
export function CatalogSearch({ query, search, input, label, placeholder }) {
  function clear() {
    search('')
    input.current.focus()
  }
  return (
    <div className="search">
      <Search size={20} />
      <input
        ref={input}
        aria-label={label}
        type="search"
        {...searchKeys}
        placeholder={placeholder}
        value={query}
        onChange={(e) => search(e.target.value)}
      />
      {query && (
        <button aria-label="Suche löschen" onClick={clear}>
          <X size={19} />
        </button>
      )}
    </div>
  )
}
export function CatalogHeading({ data }) {
  const { avatar, title } = equipment(data)
  const done = fields.reduce((n, field) => n + score(field, data), 0)
  return (
    <>
      <div className="catalog-title">
        <h1>Lernfelder</h1>
        <p>{done ? plural(done, 'Lektion', 'Lektionen') + ' geschafft' : lessons.length + ' Lektionen'}</p>
      </div>
      <LibraryArt avatar={avatar} title={title} />
    </>
  )
}

function FieldTile({ lf }) {
  const Icon = lf === 'W' ? Scale : MapPin
  const at = typeof lf === 'number' ? lf - 1 : lf === 'A' ? 3 : lf === 'B' ? 4 : 2
  return (
    <i className={'icon-tile tone-' + tones[at % 5]} aria-hidden="true">
      {typeof lf === 'number' ? lf : <Icon size={21} />}
    </i>
  )
}
function FieldSummary({ f, completed, found, title }) {
  const size = f.lessons.length
  const complete = completed === size
  return (
    <>
      <SubjectArt lf={f.lf} />
      <span className="field-head">
        <small>
          <b>{label(f.lf)}</b> · GAP {f.gap}
        </small>
        <strong>{title}</strong>
        <span className="field-count" aria-hidden={found ? undefined : true}>
          {found ? (
            found.length + ' Treffer'
          ) : complete ? (
            <>
              <Check size={15} strokeWidth={3} />
              Geschafft
            </>
          ) : completed ? (
            completed + ' von ' + size
          ) : (
            size + ' Lektionen'
          )}
        </span>
        <span className="catalog-access">
          {completed} von {size} Lektionen abgeschlossen
        </span>
        {completed > 0 && !complete && <progress max={size} value={completed} aria-hidden="true" />}
      </span>
      <ChevronDown />
    </>
  )
}

// found: only these lessons match the search
function Field({ f, data, show, details = false, lesson, setModal, view, found, term }) {
  // What has been closed in one search is open again in the next.
  const [open, toggle] = useKept(view, 'field-' + f.lf + (found ? ':' + term : ''), null)
  const expanded = details && (open ?? !!found)
  const completed = score(f, data)
  const size = f.lessons.length
  const drawer = React.useId()
  // The two BW case collections share a title. Show which topics each one covers.
  const [title, description] = typeof f.lf === 'number' ? [f.title, f.full] : f.full.split(' · ')
  return (
    <article
      className="field"
      data-progress={details && completed ? (completed === size ? 'done' : 'started') : undefined}
      ref={details ? arrive : undefined}
    >
      <button
        className="fieldrow"
        onClick={() => (details ? toggle(!expanded) : show(f))}
        aria-expanded={details ? expanded : undefined}
        aria-controls={expanded ? drawer : undefined}
      >
        {details ? (
          <FieldSummary f={f} completed={completed} found={found} title={title} />
        ) : (
          <>
            <FieldTile lf={f.lf} />
            <span>
              <small className="eyebrow">
                {label(f.lf)} · GAP {f.gap}
              </small>
              <strong>{f.title}</strong>
              <progress max={size} value={completed} aria-hidden="true" />
            </span>
            <b className={completed === size ? 'is-complete' : ''}>
              <span aria-hidden="true">{completed}/{size}</span>
              <span className="catalog-access">
                {completed} von {size} Lektionen abgeschlossen
              </span>
            </b>
            <ChevronRight />
          </>
        )}
      </button>
      {expanded && (
        <div id={drawer} className="drawer">
          {!found && description && <p>{description}</p>}
          {!found && guides[f.lf] && (
            <button className="line" onClick={() => setModal({ guide: f.lf })}>
              <BookOpen />
              Lernzettel · {guides[f.lf].title}
              <ChevronRight />
            </button>
          )}
          {(found || f.lessons).map((l) => (
            <button key={l.id} className="line" onClick={() => lesson(l)}>
              {data.done[l.id] ? (
                <Check aria-label="Abgeschlossen" />
              ) : (
                <span>{f.lessons.indexOf(l) + 1}</span>
              )}
              {l.title}
              <ChevronRight />
            </button>
          ))}
          {!found && fieldChallenges(f.lf).map((id) => (
            <button key={id} className="line" onClick={() => setModal({ challenge: id })}>
              {data.solved[id] ? <Check aria-label="Gelöst" /> : <Calculator />}
              Profi-Fall · {challenges[id].title}
              <ChevronRight />
            </button>
          ))}
          {!found && cards[f.lf] && (
            <button className="line" onClick={() => setModal({ cards: cards[f.lf], title: label(f.lf) })}>
              <Layers />
              {cards[f.lf].length} Karteikarten
              <ChevronRight />
            </button>
          )}
          {!found && (
            <button className="secondary wide" onClick={() => show(f)}>
              Im Lernpfad öffnen
              <ArrowRight size={17} />
            </button>
          )}
        </div>
      )}
    </article>
  )
}
export function Pages(ctx) {
  const register = React.useRef(null)
  const input = React.useRef(null)
  const [query, search] = useKept(ctx.view, 'query', ''),
    [filter, change] = useKept(ctx.view, 'filter', 0)
  // The search stays at the top even deep in the register. Show the first hit after a change.
  function refine(value, next = filter) {
    if (register.current.getBoundingClientRect().top < 0) register.current.scrollIntoView()
    search(value)
    change(next)
  }
  const lookup = parseSearch(query)
  const { term } = lookup
  const hits = []
  const fresh = []
  const foundCards = []
  for (const f of fields) {
    if (!lookup.inField(f.lf) || (filter && filter !== 3 && f.gap !== filter)) continue
    const { found, cards: pairs } = catalogHits(f, lookup, filter === 3 ? [] : cards[f.lf])
    if (filter === 3) {
      fresh.push(...(found ?? f.lessons).filter((l) => l.recent))
      continue
    }
    if (!found || found.length) hits.push([f, found])
    for (const pair of pairs) foundCards.push([f, pair])
  }
  return (
    <div className="stack catalog" ref={register} data-searching={term ? true : undefined}>
      <div className="catalog-tools">
        <CatalogSearch
          {...{ query, input }}
          search={refine}
          label="Lernfelder und Lektionen suchen"
          placeholder="Lernfeld oder Thema suchen"
        />
        <div className="filters" role="group" aria-label="Lernfelder filtern">
          {['Alle', 'GAP 1', 'GAP 2', 'Neu'].map((t, i) => (
            <button key={t} aria-pressed={filter === i} onClick={() => refine(query, i)}>
              {t}
            </button>
          ))}
        </div>
      </div>
      {(hits.length || fresh.length || foundCards.length) > 0 && (
        <div className="catalog-access" role="status">
          {filter === 3
            ? plural(fresh.length, 'neues Thema', 'neue Themen')
            : plural(hits.length, 'Bereich', 'Bereiche')}
          {foundCards.length > 0 && ' und ' + plural(foundCards.length, 'Karteikarte', 'Karteikarten')}
        </div>
      )}
      {fresh.length > 0 && (
        <article className="box fresh">
          <h3>{fresh.length === 1 ? 'Ein neues Thema' : fresh.length + ' neue Themen'}</h3>
          {fresh.map((l) => (
            <button key={l.id} className="line" onClick={() => ctx.lesson(l)}>
              <div>
                <small>
                  {label(l.lf)} · GAP {findField(l.lf).gap}
                </small>
                <strong>{l.title}</strong>
              </div>
              {ctx.data.done[l.id] ? <Check /> : <ChevronRight />}
            </button>
          ))}
        </article>
      )}
      {!fresh.length && !foundCards.length && hits.length === 0 && (
        <div className="catalog-empty">
          <p role="status">
            {filter ? 'Kein Treffer mit diesem Filter.' : 'Kein Treffer. Versuche ein anderes Thema.'}
          </p>
          {filter > 0 && <button onClick={() => refine(query, 0)}>Alle Lernfelder durchsuchen</button>}
        </div>
      )}
      {hits.map(([f, found]) => (
        <Field key={f.lf + (found ? ':' + term : '')} {...ctx} {...{ f, found, term }} details />
      ))}
      {foundCards.length > 0 && (
        <article className="box">
          <h3>Karteikarten</h3>
          {foundCards.map(([f, pair]) => (
            <button
              className="line"
              key={pair[0]}
              onClick={() => ctx.setModal({ cards: [pair], title: label(f.lf) })}
            >
              {pair[2] ? <Calculator /> : <Layers />}
              {pair[0]}
              <ChevronRight />
            </button>
          ))}
        </article>
      )}
    </div>
  )
}
function Memory({ data, setModal }) {
  const { parts, soon } = memoryStats(data, questions)
  const known = parts[0] + parts[1] + parts[2]
  if (!known) return null
  return (
    <article className="box memory">
      <h3>Dein Gedächtnis</h3>
      <p>
        Bankly fragt Gelerntes in immer größeren Abständen noch einmal ab.{' '}
        {soon === 0
          ? 'Bis morgen ist nichts fällig.'
          : soon === 1
            ? 'Bis morgen ist eine Frage fällig.'
            : 'Bis morgen sind ' + soon + ' Fragen fällig.'}
      </p>
      <div className="strength" aria-hidden="true">
        {parts.map((n, i) => n > 0 && <i key={i} className={'s' + i} style={{ flexGrow: n }} />)}
      </div>
      <dl>
        {['Frisch', 'Gefestigt', 'Sitzt'].map((name, i) => (
          <div key={name}>
            <dt>
              <i className={'s' + i} aria-hidden="true" />
              {name}
            </dt>
            <dd>{parts[i]}</dd>
          </div>
        ))}
      </dl>
      <ScheduleLink {...{ data, setModal }} />
    </article>
  )
}
export function Stats({ data, show, go, setModal }) {
  const plan = pace(data.gap, data.date, data)
  const [all, showAll] = useState(false)
  return (
    <div className="stack">
      <PassLink {...{ go, data }} />
      <div className="figures">
        {[
          [sum(data.days), 'XP gesamt', 'amber', <Bolt size={24} />],
          [streak(data.days), streak(data.days) === 1 ? 'Tag in Folge' : 'Tage in Folge', 'coral', <Flame size={24} />],
          [pct(data.correct, data.total) + ' %', 'Richtig', 'teal', <Check size={24} strokeWidth={3.4} />],
          [data.mistakes.length, data.mistakes.length === 1 ? 'Offener Fehler' : 'Offene Fehler', 'violet', <RotateCcw size={22} strokeWidth={3} />],
        ].map(([n, t, tone, icon]) => (
          <div key={t} className={'tone-' + tone}>
            <i aria-hidden="true">{icon}</i>
            <b>{n}</b>
            {t}
          </div>
        ))}
      </div>
      <ErrorBookLink {...{ data, setModal }} />
      {data.date && (
        <article className="tip exam-date">
          <span className="sheet" aria-hidden="true">
            <small>{month.format(new Date(data.date + 'T12:00'))}</small>
            <b>{Number(data.date.slice(8))}</b>
          </span>
          <div>
            <h3>Dein Prüfungstermin</h3>
            <p>
              {compactDate(data.date)} ·{' '}
              {data.date === day()
                ? 'Heute'
                : data.date < day()
                  ? 'Vergangen'
                  : plural(Math.round((Date.parse(data.date) - Date.parse(day())) / 86400000), 'Tag', 'Tage') +
                    ' verbleibend'}
            </p>
            {plan?.open > 0 && (
              <p>
                {plan.days < 7
                  ? 'In GAP ' +
                    data.gap +
                    (plan.open === 1 ? ' ist noch eine Lektion' : ' sind noch ' + plan.open + ' Lektionen') +
                    ' offen. Übe jetzt vor allem mit den Kurztests und deinen offenen Fehlern.'
                  : 'Mit ' +
                    plural(plan.perWeek, 'Lektion', 'Lektionen') +
                    ' pro Woche schaffst du ' +
                    (plan.open === 1 ? 'die letzte offene' : 'die offenen ' + plan.open) +
                    ' in GAP ' +
                    data.gap +
                    ' bis dahin.' +
                    (plan.tight ? ' Das wird knapp, starte mit den Kurztests.' : '')}
              </p>
            )}
          </div>
        </article>
      )}
      <article className="box">
        <h3>Lernfortschritt</h3>
        <p>
          {Object.keys(data.done).length} von {lessons.length} Lektionen abgeschlossen · {data.correct} von{' '}
          {data.total} Antworten richtig
        </p>
        {[1, 2].map((n) => {
          const list = lessons.filter((l) => findField(l.lf).gap === n)
          const done = list.filter((l) => data.done[l.id]).length
          return (
            <div key={n} className="meter">
              <div className="between">
                <strong>GAP {n}</strong>
                <span>
                  {done} / {list.length}
                </span>
              </div>
              <progress max={list.length} value={done} />
            </div>
          )
        })}
        <button className="secondary" onClick={() => go(1)}>
          Nach Lernfeld ansehen
          <ChevronRight size={18} />
        </button>
      </article>
      <Memory {...{ data, setModal }} />
      <article className="box">
        <h3>Profi-Fälle & Tresore</h3>
        <p>{Object.keys(data.solved).length} von {Object.keys(challenges).length} Profi-Fällen gelöst</p>
        {[1, 2].map((n) => (
          <div key={n} className="log between">
            <span>
              GAP {n}
              <small>
                {data.vault[n]
                  ? 'Bester Durchlauf mit ' + plural(data.vault[n].best, 'Fehlversuch', 'Fehlversuchen')
                  : 'Noch kein Tresor geöffnet'}
              </small>
            </span>
            <b>{data.vault[n]?.count || 0} × geöffnet</b>
          </div>
        ))}
        <button className="secondary" onClick={() => go(2)}>
          Zum Üben <ChevronRight size={18} />
        </button>
      </article>
      <article className="box">
        <h3>Letzte Runden</h3>
        {data.results.length ? (
          data.results.slice(0, all ? 40 : 6).map((r, i) => (
            <div className="log between" key={i}>
              <span>
                {r.title}
                <small>
                  {compactDate(r.day)}
                  {r.exam && r.title !== 'Klassenarbeit auf Probe' ? (r.total > 10 ? ' · Probeprüfung' : ' · Kurztest') : ''}
                </small>
              </span>
              <b className={'score tone-' + (r.correct >= r.total * 0.8 ? 'teal' : 'amber')}>
                {r.correct} / {r.total}
              </b>
            </div>
          ))
        ) : (
          <>
            <p>Hier siehst du nach der ersten Runde deine Ergebnisse.</p>
            <button className="primary" onClick={() => go(0)}>
              Zum Lernpfad
            </button>
          </>
        )}
        {data.results.length > 6 && !all && (
          <button className="secondary" onClick={() => showAll(true)}>
            Alle {data.results.length} anzeigen <ChevronDown size={18} />
          </button>
        )}
      </article>
    </div>
  )
}
function RunCode({ begin }) {
  const [error, notify] = useState('')
  const apply = (e) => {
    e.preventDefault()
    try {
      if (!setRunCode(e.currentTarget.elements.devCode.value.trim())) {
        return notify('Der Code stimmt nicht. Bitte versuche es noch einmal.')
      }
    } catch {
      return notify('Der Browser konnte die Einstellung nicht speichern.')
    }
    begin({ game: 'run' })
  }
  return (
    <article className="box run-code">
      <h3><label htmlFor="run-dev-code">Dev-Code für Fino Run</label></h3>
      <p>Mit einem Code kannst du Fino Run schon vor Stufe 2 spielen.</p>
      <form onSubmit={apply}>
        <input id="run-dev-code" name="devCode" type="text" inputMode="numeric" autoComplete="off"
          placeholder="Dev-Code" aria-invalid={!!error} aria-describedby={error ? 'code-error' : undefined}
          onChange={() => notify('')} />
        <button type="submit" className="primary">Freischalten <ArrowRight size={17} /></button>
      </form>
      {error && <p id="code-error" role="alert">{error}</p>}
    </article>
  )
}

function RunSettings({ data, update }) {
  const { level: _, ...rest } = data.runner
  const at = grades.find(([n]) => n === data.runner.level) || grades[0]
  const found = grades.find(([n]) => n === measured())
  return (
    <article className="box">
      <h3>Grafik in „Fino Run“</h3>
      <div className="goals grades" role="group" aria-label="Grafik in „Fino Run“">
        {grades.map(([n, name]) => (
          <button
            key={name}
            aria-pressed={at[0] === n}
            onClick={() => update({ runner: n === undefined ? rest : { ...rest, level: n } })}
          >
            {name}
          </button>
        ))}
      </div>
      <p>
        {at[2]}
        {at[0] === undefined && found?.[0] !== undefined && ' Zuletzt war das „' + found[1] + '“.'}
        {at[0] > 1 && ' Ruckelt es, stell auf „Auto“.'}
      </p>
    </article>
  )
}
export function SettingsPage({ account, data, update, replaceProfile, hasDamage, setModal, go, setLaunching, begin }) {
  return (
    <div className="stack">
      <Account {...{ account, data }} update={replaceProfile} />
      {!canRun(data, day().slice(0, 7)) && <RunCode begin={begin} />}
      <article className="box">
        <h3>Darstellung</h3>
        <div className="goals themes" role="group" aria-label="Farbschema">
          {[
            [Monitor, 'system', 'System'],
            [Sun, 'light', 'Hell'],
            [Moon, 'dark', 'Dunkel'],
          ].map(([Icon, value, name]) => (
            <button key={value} aria-pressed={data.theme === value} onClick={() => update({ theme: value })}>
              <Icon size={18} />
              {name}
            </button>
          ))}
        </div>
        <p>
          {data.theme === 'system'
            ? 'Bankly übernimmt automatisch das Farbschema deines Geräts.'
            : 'Mit „System“ wechselt die App automatisch zwischen Hell und Dunkel.'}
        </p>
      </article>
      <RunSettings {...{ data, update }} />
      <CompanionSettings {...{ data, update, go, setLaunching }} />
      <article className="box">
        <h3>Dein Lernprofil</h3>
        <button className="profile-link" onClick={() => go(8)}>
          <Profile data={data} />
          Zum Saisonpass <ChevronRight size={17} />
        </button>
        <p>Bankkaufleute · Baden-Württemberg</p>
        <label className="input">
          Dein nächster Prüfungstermin
          <input
            type="date"
            max="2099-12-31"
            value={data.date}
            onChange={(e) => {
              if (!e.target.value || isDay(e.target.value)) update({ date: e.target.value })
            }}
          />
        </label>
        <p>Der Countdown erscheint in deiner Statistik.</p>
      </article>
      <article className="box">
        <h3>Tagesziel</h3>
        <p>
          Eine richtige Quizantwort zählt 5 XP. Dein Ziel entspricht {data.goal / 5} richtigen Antworten pro
          Tag.
        </p>
        <Goals {...{ data, update }} />
      </article>
      <article className="box">
        <h3 className="withicon">
          <img src="/apple-touch-icon.png" width="56" height="56" className="app-icon" alt="" />
          Bankly auf dem Startbildschirm
        </h3>
        <p>
          Auf dem iPhone öffnest du Bankly in Safari und wählst über „Teilen“ den Eintrag „Zum
          Home-Bildschirm“. In Chrome auf Android findest du „Zum Startbildschirm hinzufügen“ im Menü.
        </p>
        <p>
          Fehlt der Fuchs bei einer älteren Verknüpfung? Sichere zuerst unten deinen Lernstand und füge die
          Seite erneut hinzu. In der installierten App kannst du die Sicherung bei Bedarf laden.
        </p>
      </article>
      <article className="box">
        <h3>Lokaler Speicher</h3>
        <p>
          {hasDamage
            ? '„Lernstand sichern“ speichert deine aktuelle Sitzung als Datei. Durch das Übernehmen einer Sicherung oder das Zurücksetzen ersetzt du die beschädigten Daten.'
            : 'Bankly speichert deinen Lernstand in diesem Browser. Du kannst zusätzlich eine Datei herunterladen und später wieder einlesen.'}
        </p>
        <Backup data={data} update={replaceProfile} synced={account.sync?.mode === 'on'} />
        <button className="secondary" onClick={() => setModal('reset')}>
          Lernstand zurücksetzen
        </button>
      </article>
    </div>
  )
}
const sources = [
  [
    'Bildungsplan Baden-Württemberg · Bankkaufleute',
    'https://www.bildungsplaene-bw.de/site/bildungsplan-rebrush2024/get/documents_E-1823773991/lsbw/Bildungsplaene-BERS/MediaCenter/bs/bs_berufsbez/BS-Bankkaufleute-19-12-13.pdf',
  ],
  ['BankkflAusbV · §§ 7–16 und Ausbildungsrahmenplan', 'https://www.gesetze-im-internet.de/bankkflausbv/'],
  ['Blockunterricht · § 15 BBiG', 'https://www.gesetze-im-internet.de/bbig_2005/__15.html'],
  ['Mietkaution · § 551 BGB', 'https://www.gesetze-im-internet.de/bgb/__551.html'],
  ['Nicht autorisierte Zahlungen · § 675u BGB', 'https://www.gesetze-im-internet.de/bgb/__675u.html'],
  ['Haftung bei Kartenmissbrauch · § 675v BGB', 'https://www.gesetze-im-internet.de/bgb/__675v.html'],
  ['Nachweis der Authentifizierung · § 675w BGB', 'https://www.gesetze-im-internet.de/bgb/__675w.html'],
  ['Anschaffungskosten · § 255 HGB', 'https://www.gesetze-im-internet.de/hgb/__255.html'],
  ['Hausgeld und Wirtschaftsplan · § 28 WEG', 'https://www.gesetze-im-internet.de/woeigg/__28.html'],
  [
    'IHK Region Stuttgart · Prüfungsvorbereitung',
    'https://www.ihk.de/stuttgart/fuer-azubis/pruefungen/tipps-pruefungsvorbereitung2-1348454',
  ],
  [
    'GRIPS · Originalprüfungen BW (kostenpflichtig)',
    'https://www.grips-pruefungsaufgaben.de/web-shop/berufsschule/bankkauffrau-bankkaufmann/',
  ],
  [
    'GRIPS · Öffentliche Korrekturhinweise zu Teil 1',
    'https://www.grips-pruefungsaufgaben.de/sonstiges/inhaltsaktualisierungen/berufsschule/bankkauffrau-kaufmann-finanzassistentin-assistent-teil-1/',
  ],
  [
    'GRIPS · Öffentliche Korrekturhinweise zu Teil 2',
    'https://www.grips-pruefungsaufgaben.de/sonstiges/inhaltsaktualisierungen/berufsschule/bankkauffrau-kaufmann-teil-2/',
  ],
  [
    'U-Form · Leseprobe Prüfungstrainer Band 1',
    'https://www.u-form-shop.de/$WS/u-form/websale8_shop-u-form/produkte/medien/pdf/841NEU.pdf',
  ],
  [
    'U-Form · Leseprobe Prüfungstrainer Band 2',
    'https://www.u-form-shop.de/$WS/u-form/websale8_shop-u-form/produkte/medien/pdf/842.pdf',
  ],
]
function HelpTopic({ title, children }) {
  return (
    <details>
      <summary>{title}<ChevronDown size={18} aria-hidden="true" /></summary>
      <div>{children}</div>
    </details>
  )
}

export function Help({ showLanding, setModal }) {
  return (
    <div className="stack help-center">
      <section className="box help-topics">
        <h2>Im Lernalltag</h2>
        <HelpTopic title="Wie starte ich eine Lektion?">
          <p>
            Wähle auf „Start“ die nächste Lektion. Du beginnst mit dem Privatkonto in Lernfeld 2.
            Mit vier von fünf richtigen Antworten schließt du die Lektion ab. Über „Lernfelder“
            kannst du jederzeit zu einem anderen Thema springen.
          </p>
          <p>
            Auf „Start“ findest du außerdem ein passendes Lernvideo und je nach Lernstand eine
            Wiederholung oder ein Spiel. Die erste Seite mit dem Kassenbeispiel kannst du erneut öffnen.
          </p>
        </HelpTopic>
        <HelpTopic title="Wie übe ich für eine Klassenarbeit?">
          <p>
            Öffne „Klassenarbeit“ (auf dem Handy „Schule“). Suche zum Beispiel nach „Mietkaution“
            oder „LF 2“. Kombiniere einzelne Themen und ganze Lernfelder aus beiden Prüfungsteilen.
          </p>
          <p>
            Lies die Merksätze, übe einzelne Fragen und starte danach eine Probearbeit. Die Auswahl
            lässt deinen Lernpfad unverändert. Unter „Praxisfälle aus dem Bankalltag“ findest du
            Aufgaben, die mehrere Themen verbinden.
          </p>
        </HelpTopic>
        <HelpTopic title="Wie setze ich eine Runde fort?">
          <p>
            Wähle beim Schließen „Später fortsetzen“. Unter „Start“ geht es an derselben Stelle weiter.
            Bei einem Test läuft die Uhr auch in der Pause weiter.
          </p>
          <p>
            Bankly merkt sich eine Runde. Die erste Antwort oder Markierung in einer neuen Runde
            ersetzt den Zwischenstand. „Runde abbrechen“ löscht ihn.
          </p>
        </HelpTopic>
        <HelpTopic title="Wann kommt eine Frage wieder?">
          <p>
            Falsch beantwortete Fragen findest du unter „Üben“ im Fehlerheft. Wenn du sie richtig
            beantwortest und die Runde beendest, verschwinden sie aus dem Heft.
          </p>
          <p>
            Im Wiederholungsplan siehst du die nächsten Termine. Nach der ersten richtigen Antwort
            kommt eine neue Frage am nächsten Tag wieder. Weißt du die Antwort dann noch, folgen
            drei Tage Pause, danach sieben. Eine richtige Antwort vor dem Termin lässt ihn bestehen.
          </p>
        </HelpTopic>
        <HelpTopic title="Warum addiere ich bei „Karte gestohlen“?">
          <p>
            <strong>Zwei Abhebungen.</strong> Der Dieb hebt zuerst 300 € ab. Nachdem Mia die Karte
            als gestohlen gemeldet hat, hebt er weitere 170 € ab. Die Bank erstattet Mia zunächst
            beide Beträge.
            <strong className="help-sum">300 € + 170 € = 470 €</strong>
          </p>
          <p>
            <strong>Zwei Kontostände.</strong> Stehen vor einer einzigen Abhebung 300 € auf dem
            Konto und danach noch 170 €, rechnest du die Differenz aus.
            <strong className="help-sum">300 € − 170 € = 130 €</strong>
          </p>
          <button className="secondary" aria-haspopup="dialog" onClick={() => setModal({ coach: makeCase('karte', 17) })}>
            <Calculator size={18} /> Mias Fall nachrechnen
          </button>
        </HelpTopic>
        <HelpTopic title="Wie nehme ich meinen Lernstand mit?">
          <p>
            Öffne „Einstellungen“ und wähle unter „Lokaler Speicher“ die Option „Lernstand sichern“.
            Übertrage die Datei auf dein anderes Gerät und öffne dort „Sicherung laden“.
          </p>
          <p>
            Mit demselben Google-Konto gleicht Bankly deinen Fortschritt automatisch ab. Bei einer
            älteren Anmeldung aktiviere den Abgleich einmal unter „Einstellungen“. Als Gast kannst
            du dort nach der Anmeldung „Gastfortschritt übernehmen“ wählen.
          </p>
          <p>
            Eine manuelle Kopie legst du mit „Im Konto sichern“ an. „Vom Konto laden“ ersetzt
            den lokalen Stand und pausiert auf diesem Gerät den automatischen Abgleich.
          </p>
        </HelpTopic>
        <button className="help-start" onClick={() => {
          showLanding(true)
          window.scrollTo(0, 0)
        }}>
          Startseite ansehen <ChevronRight size={17} />
        </button>
      </section>
      <section className="box help-topics">
        <h2>XP, Spiele und Videos</h2>
        <HelpTopic title="Wann schalte ich Fino Run frei?">
          <p>
            Erreiche im Saisonpass Stufe 2 mit {runTarget} Saisonpunkten. Fino Run bleibt danach
            auch in den nächsten Monaten frei. Verpasste Tore kannst du unter „Üben“ noch einmal
            in Ruhe lösen.
          </p>
          <p>
            Der Monatsfall öffnet sich ebenfalls auf Stufe 2. Die erste vollständige Lösung
            jedes Falls bringt 15 XP.
          </p>
        </HelpTopic>
        <HelpTopic title="Was zählt für die Serie und den Saisonpass?">
          <p>
            Eine abgeschlossene Runde zählt für deine Serie. Jede richtige Quizantwort gibt
            5 XP. Für jeden weiteren Lerntag in Folge kommen 5 Saisonpunkte zu den XP des
            laufenden Monats hinzu. Der Bonus zählt nur im Saisonpass.
          </p>
          <p>
            Tippe oben auf die XP. Jeden Monat warten sechs Stufen und drei Missionen. Unter
            „Sammlung“ kannst du deine Extras anlegen. Finos Tipps und seine Einführung findest du
            in den Einstellungen.
          </p>
        </HelpTopic>
        <HelpTopic title="Wie werden die Lernspiele gewertet?">
          <p>
            <strong>Ablauf-Puzzle und Beleg-Detektiv.</strong> Jeder richtige Fall bringt 5 XP.
            Für die richtige Zeile mit falschem Betrag gibt es 2 XP. Nach drei Fällen bekommst
            du die Punkte.
          </p>
          <p>
            <strong>Finos Postfach.</strong> Ordne fünf Briefe zu. Jeder Treffer bringt 3 XP.
            <br /><strong>Am Schalter.</strong> Lenke das Gespräch mit drei Antworten.
            Jede passende Antwort bringt 5 XP.
          </p>
          <p>
            <strong>Tresor-Challenge.</strong> Finde zwölf Paare. Du erhältst 12 XP fürs Öffnen
            und bis zu 12 weitere XP. Jeder Fehlversuch kostet einen Bonuspunkt.
            Ein Profi-Fall bringt beim ersten Lösen 15 XP. Beides zählt für dein Tagesziel.
          </p>
        </HelpTopic>
        <HelpTopic title="Wie buche ich in der Buchungswerkstatt?">
          <p>
            Bearbeite fünf Belege aus Sicht der Bank. Wähle zuerst ein Sollkonto und dann ein
            Habenkonto. Mit dem Doppelpfeil kannst du sie tauschen. Ein richtiger Buchungssatz
            im ersten Versuch bringt 3 XP, eine Korrektur nach einem Hinweis 1 XP.
            Die Kontenhilfe kannst du immer nutzen.
          </p>
        </HelpTopic>
        <HelpTopic title="Wann bekomme ich XP für ein Video?">
          <p>
            Du erhältst 10 XP, wenn du die Aufgabe zum ersten Mal selbstständig löst.
            „Lösung anzeigen“ zeigt dir den Rechenweg ohne XP. Du kannst danach weiterüben.
          </p>
          <p>
            Bankly verwendet eigene Animationen und eine lokal erzeugte KI-Stimme mit dem
            deutschen Sprachmodell{' '}
            <a href="https://huggingface.co/rhasspy/piper-voices/tree/main/de/de_DE/thorsten/medium"
              target="_blank" rel="noopener noreferrer">Thorsten (Piper)</a>.
          </p>
        </HelpTopic>
      </section>
      <section className="box help-topics">
        <h2>Prüfung in Baden-Württemberg</h2>
        <HelpTopic title="Welche Themen kommen dran?">
          <p>
            Laut Bildungsplan BW werden die Lernfelder 1 bis 5 vor Teil 1 unterrichtet.
            Die Lernfelder 6 bis 13 findest du bei GAP 2. Die Zuordnung hilft beim Lernen.
            Prüfungsinhalte können sich überschneiden.
          </p>
          <p>
            Die ergänzenden WiSo-Kompetenzbereiche I bis III findest du bei GAP 2. Deutsch und
            Gemeinschaftskunde der schulischen Abschlussprüfung gehören nicht zu den fünf
            Prüfungsbereichen der BankkflAusbV.
          </p>
        </HelpTopic>
        <HelpTopic title="Wann ist die Abschlussprüfung bestanden?">
          <p>
            Du brauchst mindestens „ausreichend“ im Gesamtergebnis, im Ergebnis von Teil 2 und in
            mindestens drei der vier Bereiche von Teil 2. Kein Bereich von Teil 2 darf „ungenügend“ sein.
            Für die mündliche Ergänzungsprüfung gilt § 16 BankkflAusbV.
          </p>
        </HelpTopic>
      </section>
      <article className="box">
        <h2>Alte Prüfungen & Quellen</h2>
        <p>
          Bankly ist ein unabhängiges Lernangebot mit selbst erstellten Aufgaben. Die Kurztests sind keine
          offiziellen Prüfungen und bilden deren Dauer und Aufgabenmix nur ausschnittsweise ab.
        </p>
        <p>
          Für die BW-Fälle dienten öffentliche Hinweise von GRIPS als Themenvorlage, etwa zu Einzelunternehmen
          im Sommer 2023, US-Dollar im Sommer 2025 und Wertstellung im Winter 2024/25. Die vollständigen
          Originale sind kostenpflichtig. Die U-Form-Leseproben dienen dem fachlichen Vergleich. Die dort
          angebotenen bundesweiten Originalprüfungen gelten nicht für BW.
        </p>
        <p>
          Prüfe für deinen Termin aktuelle Rechtsstände, Zahlenwerte und Vorgaben deiner IHK und Berufsschule.
        </p>
        {sources.map(([t, url]) => (
          <a className="line" key={t} href={url} target="_blank" rel="noopener noreferrer">
            {t}
            <ExternalLink />
          </a>
        ))}
      </article>
      <article className="box">
        <h2>Lizenzen</h2>
        <a className="line" href="/DM-Sans-LICENSE.txt" target="_blank" rel="noopener noreferrer">
          Schriftart DM Sans
          <ExternalLink />
        </a>
        <a className="line" href="/Nunito-LICENSE.txt" target="_blank" rel="noopener noreferrer">
          Schriftart Nunito
          <ExternalLink />
        </a>
        <a className="line" href="/THIRD-PARTY-NOTICES.txt" target="_blank" rel="noopener noreferrer">
          React, Scheduler und Lucide
          <ExternalLink />
        </a>
      </article>
    </div>
  )
}
function CalculationInput({ task, flip }) {
  const [value, setValue] = useState('')
  const [message, setMessage] = useState('')
  const hint = React.useRef(null)
  React.useLayoutEffect(() => {
    if (message) hint.current.scrollIntoView({ block: 'center' })
  }, [message])
  function check(e) {
    e.preventDefault()
    const n = parseInput(value.trim().replace(/Euro$/i, '€'), '€')
    if (n === null) return setMessage('Gib einen Eurobetrag ein, zum Beispiel 15,50.')
    if (n === task.answer) return flip('correct')
    setMessage((n < task.answer ? 'Zu niedrig. ' : 'Zu hoch. ') + task.hint)
  }
  return (
    <form className="calculation" onSubmit={check}>
      <label className="num-input">
        Dein Ergebnis
        <span>
          <input
            inputMode="decimal"
            aria-label="Dein Ergebnis in Euro"
            autoComplete="off"
            placeholder="0,00"
            aria-invalid={!!message}
            aria-describedby="card-hint"
            value={value}
            onChange={(e) => {
              setMessage('')
              setValue(e.target.value)
            }}
          />
          {!/€|Euro/i.test(value) && '€'}
        </span>
      </label>
      <div id="card-hint" ref={hint} role="status">
        {message && <p className="bad"><AmountText text={message} /></p>}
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

function Cards({ deck, close }) {
  const [queue, next] = useState(deck.cards)
  const [back, flip] = useState(null)
  const [title, answer, task] = queue[0] || []
  const heading = React.useRef(null)
  const result = React.useRef(null)
  React.useLayoutEffect(() => {
    if (!back) heading.current.closest('dialog').scrollTop = 0
    else if (task) result.current.scrollIntoView({ block: 'center' })
  }, [queue, back, task])
  const proceed = (again) => {
    next(again ? [...queue.slice(1), queue[0]] : queue.slice(1))
    flip(null)
  }
  return (
    <Dialog close={close}>
      <small className="eyebrow">
        {deck.title} · {queue.length} offen
      </small>
      <h2 id="dialogtitle" ref={heading} aria-live="polite">
        {title || 'Alle Karten geschafft!'}
      </h2>
      {task && <p><AmountText text={task.prompt} /></p>}
      {!queue.length ? (
        <button className="primary wide" onClick={close}>
          Fertig
        </button>
      ) : back ? (
        <>
          <div className="tip" ref={result} role="status">
            {task && (
              <strong>
                {back === 'correct' ? 'Richtig!' : 'Rechenweg'} ·{' '}
                {task.answer.toLocaleString('de-DE', { style: 'currency', currency: 'EUR' })}
              </strong>
            )}
            <p><AmountText text={answer} /></p>
          </div>
          <div className="actions">
            <button className="secondary" onClick={() => proceed(true)}>
              Noch mal
            </button>
            <button className="primary" onClick={() => proceed(false)}>
              {back === 'solution' ? 'Verstanden' : back === 'correct' ? 'Weiter' : 'Gewusst'}
              <Check size={18} />
            </button>
          </div>
        </>
      ) : task ? (
        <CalculationInput task={task} flip={flip} />
      ) : (
        <button className="primary wide" onClick={() => flip('concept')}>
          Antwort zeigen
        </button>
      )}
    </Dialog>
  )
}
export function Modal(ctx) {
  const { modal: m, setModal, data, f, update, begin, show, go } = ctx
  const close = () => setModal(m.returnTo ?? null)
  if (m.gateReview) return <GateReview {...ctx} close={close} />
  if (m.calculator) return <ExamCalculator close={close} />
  if (m.worksheet) return <Worksheet {...m.worksheet} close={close} />
  if (m.schedule) return <Schedule {...ctx} close={close} />
  if (m.book) return <ErrorBook {...ctx} close={close} />
  if (m.coach) return <Coach exercise={m.coach} close={close} />
  if (m.guide) {
    const g = guides[m.guide]
    return (
      <Dialog key="guide" close={close}>
        <small className="eyebrow">{label(m.guide)} · Lernzettel</small>
        <h2 id="dialogtitle">{g.title}</h2>
        <p>{glue(g.intro)}</p>
        <div className="tip">{glue(g.rule)}</div>
        <h3 className="example">Beispiel</h3>
        <p>{glue(g.example)}</p>
        <ol className="steps">
          {g.steps.map((step) => (
            <li key={step}>{glue(step)}</li>
          ))}
        </ol>
        <p className="trap">
          <strong>Häufiger Fehler</strong>
          <br />
          {glue(g.trap)}
        </p>
        <details className="selfcheck">
          <summary>{g.check}</summary>
          <p>{glue(g.answer)}</p>
        </details>
        {m.returnTo && (
          <button className="primary wide" onClick={close}>
            Zurück zur Lektion
          </button>
        )}
        <button
          className={m.returnTo ? 'secondary wide' : 'primary wide'}
          onClick={() => setModal({ challenge: guideChallenge(m.guide), returnTo: m.returnTo })}
        >
          Profi-Fall ausprobieren <ArrowRight size={17} />
        </button>
      </Dialog>
    )
  }
  if (m.cards) return <Cards deck={m} close={close} />
  if (m.challenge) return <Advanced go={go} id={m.challenge} data={data} update={update} close={close} />
  if (m.item) return <CaseDialog modal={m} close={close} />
  let content
  if (m === 'fields')
    content = (
      <>
        <h2 id="dialogtitle">Lernfeld wählen</h2>
        {paths[data.gap].map((n) => (
          <Field key={n} {...ctx} f={findField(n)} />
        ))}
      </>
    )
  else if (m === 'goal')
    content = (
      <>
        <h2 id="dialogtitle">Dein Tagesziel</h2>
        <p>
          Mit {data.goal / 5} richtigen Antworten erreichst du {data.goal} XP.
        </p>
        <Goals {...{ data, update }} />
        <button className="primary wide" onClick={close}>
          Fertig
        </button>
      </>
    )
  else if (m === 'reset')
    content = (
      <>
        <h2 id="dialogtitle">Lernstand löschen?</h2>
        <p>
          Du löschst die Ergebnisse, XP, Serie und Einstellungen des aktuellen Profils in diesem Browser.
          Andere Profile und eine vorhandene Online-Sicherung bleiben erhalten. Das Löschen lässt sich nicht
          rückgängig machen.
          {ctx.account.sync?.mode === 'on' && ' Der automatische Abgleich pausiert danach auf diesem Gerät.'}
        </p>
        <button className="secondary wide" onClick={close}>
          Abbrechen
        </button>
        <button
          className="primary wide danger"
          onClick={() => {
            ctx.replaceProfile(defaults)
            go(0)
          }}
        >
          Endgültig löschen
        </button>
      </>
    )
  else if (m === 'trophy')
    content = (
      <>
        <h2 id="dialogtitle">Dein Lernfeldziel</h2>
        <p>
          Schließe alle {f.lessons.length} Lektionen ab, um den Pokal zu erhalten. Noch{' '}
          {plural(f.lessons.length - score(f, data), 'Lektion', 'Lektionen')} bis zum Ziel.
        </p>
        <button className="primary wide" onClick={close}>
          Verstanden
        </button>
      </>
    )
  else {
    const guide = guideForLesson(m.id)
    const material = guide ?? m.lf
    const exercise = guide ? guideChallenge(guide) : m.lf
    const field = findField(m.lf),
      first = field.lessons.find((l) => !data.done[l.id]),
      preview = first && first !== m && !data.done[m.id]
    content = (
      <>
        <small className="eyebrow">
          {label(m.lf)} · GAP {field.gap} · {m.advanced ? 'Vertiefung · ' : ''}5 Fragen
        </small>
        <h2 id="dialogtitle">{m.title}</h2>
        <div className="tip">
          <h3 className="withicon">
            <Lightbulb size={21} />
            Merke dir
          </h3>
          <p>{glue(m.note)}</p>
        </div>
        {preview && (
          <p>Im Lernpfad ist „{first.title}“ als Nächstes dran. Du kannst diese Lektion auch direkt üben.</p>
        )}
        <button
          className="primary wide"
          onClick={() => begin({ title: m.title, lesson: m, qs: sample(m.qs) })}
        >
          {data.done[m.id] ? 'Wiederholen' : preview ? 'Direkt üben' : 'Lektion starten'}{' '}
          <ArrowRight size={19} />
        </button>
        <LessonFilms lesson={m} begin={begin} />
        {['7-0', '7-1', '7-4', '7-7'].includes(m.id) && (
          <button className="secondary wide" onClick={() => begin({ game: 'ledger', returnPanel: m })}>
            <BookOpen size={19} />
            Spiel · Buchungswerkstatt
          </button>
        )}
        {guides[material] && (
          <button className="secondary wide" onClick={() => setModal({ guide: material, returnTo: m })}>
            <BookOpen size={18} />
            Lernzettel lesen
          </button>
        )}
        {challenges[exercise] && (
          <button className="secondary wide" onClick={() => setModal({ challenge: exercise, returnTo: m })}>
            <Calculator size={19} />
            Profi-Fall · {challenges[exercise].title}
          </button>
        )}
        {preview && (
          <button className="secondary wide" onClick={() => setModal(first)}>
            Zur nächsten offenen Lektion
          </button>
        )}
      </>
    )
  }
  return <Dialog close={close}>{content}</Dialog>
}
