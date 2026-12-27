import React, { useState } from 'react'
import { arrive } from './motion'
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
  Play,
  MapPin,
  Scale,
  Shuffle,
} from 'lucide-react'
import {
  fields,
  questions,
  questionsByGap,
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
import { askedField, normal, searchKeys, teaches } from './search'
import { useKept } from './view'
import { Bolt, Flame } from './art'
import { Account } from './account'
import { Games } from './games.jsx'
import { Review } from './home'
import { memoryStats } from './memory'
import { FilmList, LessonFilms } from './films'
import { PassLink, Profile } from './pass'
import { CompanionSettings } from './fino'
import { Backup } from './backup'
import { guides } from './guides'
import { cards, concepts } from './cards'
import { VaultTeaser } from './vault'
import { challenges } from './challenge'
import { AdvancedPicker, Advanced, parseInput } from './advanced'
import { Dialog } from './session'
import { CaseDialog } from './exam'
import { grades } from './run-grades'
import { measured } from './run-tune'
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
export function FieldTile({ lf }) {
  const Icon = lf === 'W' ? Scale : MapPin
  const at = typeof lf === 'number' ? lf - 1 : lf === 'A' ? 3 : lf === 'B' ? 4 : 2
  return (
    <i className={'icon-tile tone-' + tones[at % 5]} aria-hidden="true">
      {typeof lf === 'number' ? lf : <Icon size={22} strokeWidth={2.5} />}
    </i>
  )
}
// found: only these lessons match the search
function Field({ f, data, show, details = false, lesson, setModal, view, found, term }) {
  // What has been closed in one search is open again in the next.
  const [open, toggle] = useKept(view, 'field-' + f.lf + (found ? ':' + term : ''), null)
  const expanded = details && (open ?? !!found)
  return (
    <article className={details ? 'box field' : 'field'} ref={details ? arrive : undefined}>
      <button
        className="fieldrow"
        onClick={() => (details ? toggle(!expanded) : show(f))}
        aria-expanded={details ? expanded : undefined}
      >
        <FieldTile lf={f.lf} />
        <span>
          <small className="eyebrow">
            {label(f.lf)} · GAP {f.gap}
          </small>
          <strong>{f.title}</strong>
          <progress max={f.lessons.length} value={score(f, data)} aria-hidden="true" />
        </span>
        <b>
          {score(f, data)}/{f.lessons.length}
        </b>
        {details ? <ChevronDown className={expanded ? 'rotate' : ''} /> : <ChevronRight />}
      </button>
      {expanded && found && (
        <div className="drawer">
          {found.map((l) => (
            <button key={l.id} className="line" onClick={() => lesson(l)}>
              {data.done[l.id] ? <Check color="#00a383" /> : <span>{f.lessons.indexOf(l) + 1}</span>}
              {l.title}
              <ChevronRight />
            </button>
          ))}
        </div>
      )}
      {expanded && !found && (
        <div className="drawer">
          <p>{f.full}</p>
          {guides[f.lf] && (
            <button className="line" onClick={() => setModal({ guide: f.lf })}>
              <BookOpen />
              Lernzettel · {guides[f.lf].title}
              <ChevronRight />
            </button>
          )}
          {f.lessons.map((l, i) => (
            <button key={l.id} className="line" onClick={() => lesson(l)}>
              {data.done[l.id] ? <Check color="#00a383" /> : <span>{i + 1}</span>}
              {l.title}
              <ChevronRight />
            </button>
          ))}
          {challenges[f.lf] && (
            <button className="line" onClick={() => setModal({ challenge: f.lf })}>
              <Calculator />
              {data.solved[f.lf] ? 'Profi-Fall wiederholen' : 'Profi-Fall lösen'}
              <ChevronRight />
            </button>
          )}
          {cards[f.lf] && (
            <button className="line" onClick={() => setModal({ cards: cards[f.lf], title: label(f.lf) })}>
              <Layers />
              {cards[f.lf].length} Karteikarten
              <ChevronRight />
            </button>
          )}
          <button className="secondary wide" onClick={() => show(f)}>
            Im Lernpfad öffnen
            <ArrowRight size={17} />
          </button>
        </div>
      )}
    </article>
  )
}
export function Pages(ctx) {
  const [query, search] = useKept(ctx.view, 'query', ''),
    [filter, change] = useKept(ctx.view, 'filter', 0)
  const term = normal(query.trim()),
    asked = askedField(query)
  const named = (f) =>
    asked ? f.lf === asked : normal([label(f.lf), f.title, f.full].join(' ')).includes(term)
  // Two letters occur everywhere in the questions.
  const matches = (l) => !asked && (term.length > 2 ? teaches(l, term) : normal(l.title).includes(term))
  const fresh = filter === 3 ? lessons.filter((l) => l.recent && (named(findField(l.lf)) || matches(l))) : []
  const hits = fields
    .filter((f) => !filter || f.gap === filter)
    .map((f) => [f, named(f) ? null : f.lessons.filter(matches)])
    .filter(([, found]) => !found || found.length)
  const foundCards = term
    ? fields
        .filter((f) => (!filter || f.gap === filter) && cards[f.lf])
        .flatMap((f) =>
          cards[f.lf]
            .filter(([title, answer, task]) => normal([title, answer, task?.prompt].join(' ')).includes(term))
            .map((pair) => [f, pair]),
        )
    : []
  return (
    <div className="stack">
      <label className="search">
        <Search size={20} />
        <input
          aria-label="Lernfelder und Lektionen suchen"
          type="search"
          {...searchKeys}
          placeholder="Thema suchen …"
          value={query}
          onChange={(e) => search(e.target.value)}
        />
      </label>
      <div className="filters">
        {['Alle', 'GAP 1', 'GAP 2', 'Neu'].map((t, i) => (
          <button key={t} aria-pressed={filter === i} onClick={() => change(i)}>
            {t}
          </button>
        ))}
      </div>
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
        <p>Kein Treffer. Versuche ein anderes Thema.</p>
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
export function Practice({ data, begin, setModal, videoView, view }) {
  const pool = questionsByGap[data.gap]
  const numbers = pool.filter((q) => q.calc)
  const [field, select] = useKept(view, 'topic-' + data.gap, null)
  const f = field || findField(data.view[data.gap])
  const pick = paths[data.gap].map(findField)
  const mathCards = pick.flatMap((m) => cards[m.lf] || []).filter((pair) => pair[2])
  const modes = [
    [Calculator, 'Rechentraining', 'Übe mit Zahlen und Rechenwegen.', numbers, 5, 'blue'],
    [Shuffle, 'Gemischte Runde', 'Themenmix aus GAP ' + data.gap, pool, 10, 'amber'],
  ]
  return (
    <div className="stack">
      <Review {...{ data, begin }} wide />
      <Games {...{ data, begin }} />
      <VaultTeaser data={data} begin={begin} />
      <FilmList {...{ data, begin, videoView }} />
      <AdvancedPicker data={data} setModal={setModal} />
      <article className="box tone-blue">
        <h3 className="withicon">
          <BookOpen />
          Ein Thema üben
        </h3>
        <select
          aria-label="Thema wählen"
          value={f.lf}
          onChange={(e) => select(pick.find((item) => String(item.lf) === e.target.value))}
        >
          {pick.map((m) => (
            <option key={m.lf} value={m.lf}>
              {label(m.lf)} · {m.title}
            </option>
          ))}
        </select>
        <button
          className="primary"
          onClick={() =>
            begin({
              title: f.title,
              qs: sample(
                f.lessons.flatMap((l) => l.qs),
                5,
              ),
            })
          }
        >
          5 Fragen starten
          <Play size={16} />
        </button>
      </article>
      <article className="box tone-violet">
        <h3 className="withicon">
          <Layers />
          Karteikarten
        </h3>
        <p>
          Erkläre einen Begriff oder berechne einen Eurobetrag. Mit „Noch mal“ landet die Karte am Ende der
          Runde. Die Karten sind zum Selbsttesten und geben keine XP.
        </p>
        <div className="card-modes">
          <button
            className="primary"
            onClick={() => setModal({ cards: sample(mathCards), title: 'Rechenkarten · GAP ' + data.gap })}
          >
            <Calculator size={18} />
            {mathCards.length} Rechenkarten
          </button>
          <button
            className="secondary"
            onClick={() =>
              setModal({
                cards: sample(
                  pick.flatMap((m) => concepts[m.lf] || []),
                  8,
                ),
                title: 'GAP ' + data.gap,
              })
            }
          >
            <Layers size={18} />8 Begriffskarten
          </button>
        </div>
      </article>
      {modes.map(([Icon, title, sub, qs, n, tone]) => (
        <article key={title} className={'box tone-' + tone}>
          <h3 className="withicon">
            <Icon />
            {title}
          </h3>
          <p>{sub}</p>
          <button className="secondary" onClick={() => begin({ title, qs: sample(qs, n) })}>
            {n} Fragen starten <ArrowRight size={18} />
          </button>
        </article>
      ))}
      <p>
        Richtige Antworten entfernen Fragen aus deiner Fehlerliste. Was du gelernt hast, kommt nach 1, 3, 7 und
        mehr Tagen noch einmal zum Auffrischen. Lektionen schließt du über den Lernpfad oder die Lernfelder ab.
      </p>
    </div>
  )
}
function Memory({ data }) {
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
    </article>
  )
}
export function Stats({ data, show, go }) {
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
      <Memory data={data} />
      <article className="box">
        <h3>Profi-Fälle & Tresore</h3>
        <p>{Object.keys(data.solved).length} von 13 Profi-Fällen gelöst</p>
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
export function SettingsPage({ account, data, update, replaceProfile, hasDamage, setModal, go, setLaunching }) {
  return (
    <div className="stack">
      <Account {...{ account, data }} update={replaceProfile} />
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
            : 'Bankly speichert deinen Lernstand automatisch in diesem Browser. Andere Geräte, andere Webadressen und private Fenster haben einen eigenen Lernstand. Mit einer Sicherungsdatei kannst du deinen Stand übertragen.'}
        </p>
        <Backup data={data} update={replaceProfile} />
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
export function Help({ showLanding }) {
  return (
    <div className="stack">
      <article className="tip">
        <h3>So lernst du mit Bankly</h3>
        <p>
          Auf „Start“ findest du die nächste offene Lektion und ein Lernvideo für deinen Prüfungsteil. Hast du
          noch Fehler oder ist Gelerntes zum Auffrischen dran, kannst du es dort direkt üben. Sonst wartet ein
          täglich wechselndes Spiel. Eine abgebrochene Runde kannst du dort fortsetzen.
        </p>
        <p>
          Der Lernpfad beginnt mit dem Privatkonto in Lernfeld 2. Mit vier von fünf richtigen Antworten
          schaffst du eine Lektion. Über „Lernfelder“ kannst du jedes Thema direkt üben.
        </p>
        <p>
          Eine abgeschlossene Runde zählt für deine Serie. Jede richtige Quizantwort gibt 5 XP. Die Serie
          wächst, wenn du an aufeinanderfolgenden Tagen übst.
        </p>
        <button
          className="secondary"
          onClick={() => {
            showLanding(true)
            window.scrollTo(0, 0)
          }}
        >
          Startseite ansehen
        </button>
      </article>
      <article className="box">
        <h3>Fino und dein Saisonpass</h3>
        <p>
          Tippe oben auf die XP, um deine Sammlung zu öffnen. Jeder Monat bringt sechs Stufen und drei
          Missionen. Deine XP zählen als Saisonpunkte, und jeder weitere Lerntag in Folge bringt fünf
          Zusatzpunkte. Der Bonus erhöht nur deinen Saisonstand. Deine gewählte Szene und die Sternenspur
          siehst du auf der Startseite und im Lernpfad. Ab Stufe 2 öffnet sich Finos Monatsfall. Für die erste
          vollständige Lösung pro Fall bekommst du 15 XP. In den Einstellungen kannst du Finos Tipps
          ausblenden oder die Einführung wiederholen.
        </p>
      </article>
      <article className="box">
        <h3>Spiele und Lernvideos</h3>
        <p>
          Unter „Üben“ findest du für beide Prüfungsteile das Ablauf-Puzzle und den Beleg-Detektiv. Pro
          richtig gelöstem Fall bekommst du 5 XP. Für die richtige Zeile mit falschem Betrag gibt es 2 XP.
          Nach drei Fällen werden die Punkte gutgeschrieben. In Finos Postfach ordnest du fünf Briefe zu und
          erhältst je Treffer 3 XP. In „Am Schalter“ lenkst du mit drei Antworten das Gespräch und erhältst je
          passender Antwort 5 XP.
        </p>
        <p>
          Die Aufgabe zu jedem Video bringt beim ersten selbstständigen Lösen 10 XP. Mit „Lösung anzeigen“
          kannst du den Rechenweg ohne XP ansehen und anschließend weiterüben.
        </p>
        <p>
          Die Filme nutzen eigene Animationen und eine lokal erzeugte KI-Stimme mit dem deutschen Sprachmodell{' '}
          <a
            href="https://huggingface.co/rhasspy/piper-voices/tree/main/de/de_DE/thorsten/medium"
            target="_blank"
            rel="noopener noreferrer"
          >
            Thorsten (Piper)
          </a>
          .
        </p>
      </article>
      <article className="box">
        <h3>Tresor-Challenge &amp; Profi-Fälle</h3>
        <p>
          Unter „Üben“ öffnest du den Tresor mit zwölf passenden Paaren. Es gibt 12 XP fürs Öffnen und bis zu
          12 weitere XP, je einen weniger pro Fehlversuch. Die Profi-Fälle bringen je 15 XP beim ersten Lösen.
          Beide zählen für dein Tagesziel und haben eigene Statistiken.
        </p>
      </article>
      <article className="box">
        <h3>Für eine Klassenarbeit lernen</h3>
        <p>
          Wähle unter „Klassenarbeit“ (mobil „Schule“) einzelne Themen oder ganze Lernfelder. Deine Auswahl
          ist unabhängig von GAP 1 und GAP 2. Wiederhole die Merksätze, übe einzelne Fragen und teste dich mit
          einer Probearbeit. Der Lernpfad bleibt dabei unverändert.
        </p>
        <p>
          Für ganz Baden-Württemberg gilt derselbe Bildungsplan. Suche zum Beispiel nach „Mietkaution“
          oder „LF 2“. Unter „Praxisfälle aus dem Bankalltag“ findest du Aufgaben, die mehrere Themen verbinden.
        </p>
      </article>
      <article className="box">
        <h3>Welche Themen kommen dran?</h3>
        <p>
          Laut Bildungsplan BW werden die Lernfelder 1 bis 5 vor Teil 1 unterrichtet. Die App ordnet die
          Lernfelder 6 bis 13 dem weiteren Lernweg zu. Das ist eine Lernhilfe. Prüfungsinhalte können sich
          überschneiden.
        </p>
        <p>
          Die ergänzenden WiSo-Kompetenzbereiche I bis III findest du bei GAP 2. Deutsch und
          Gemeinschaftskunde der schulischen Abschlussprüfung gehören nicht zu den fünf Prüfungsbereichen der
          BankkflAusbV.
        </p>
        <p>
          Zum Bestehen brauchst du mindestens „ausreichend“ insgesamt, in Teil 2 und in mindestens drei der
          vier Bereiche von Teil 2. Kein Bereich von Teil 2 darf „ungenügend“ sein. Für Ergänzungsprüfungen
          siehe § 16.
        </p>
      </article>
      <article className="box">
        <h3>Alte Prüfungen & Quellen</h3>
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
        <h3>Lizenzen</h3>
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
        {message && <p className="bad">{message}</p>}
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
      {task && <p>{task.prompt}</p>}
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
            <p>{answer}</p>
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
          onClick={() => setModal({ challenge: m.guide, returnTo: m.returnTo })}
        >
          Profi-Fall ausprobieren <ArrowRight size={17} />
        </button>
      </Dialog>
    )
  }
  if (m.cards) return <Cards deck={m} close={close} />
  if (m.challenge) return <Advanced go={go} lf={m.challenge} data={data} update={update} close={close} />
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
        {guides[m.lf] && (
          <button className="secondary wide" onClick={() => setModal({ guide: m.lf, returnTo: m })}>
            <BookOpen size={18} />
            Lernzettel lesen
          </button>
        )}
        {challenges[m.lf] && (
          <button className="secondary wide" onClick={() => setModal({ challenge: m.lf, returnTo: m })}>
            <Calculator size={19} />
            Profi-Fall zum Lernfeld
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
