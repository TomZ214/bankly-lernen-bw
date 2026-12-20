import React, { useState } from 'react'
import {
  ArrowRight,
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
} from './model'
import { cards } from './cards'
import { Dialog } from './session'
import { CaseDialog } from './exam'
export { Exam } from './exam'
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
function Field({ f, data, show, details = false, lesson, setModal }) {
  const [expanded, toggle] = useState(false)
  return (
    <article className={details ? 'box field' : 'field'}>
      <button
        className="fieldrow"
        onClick={() => (details ? toggle(!expanded) : show(f))}
        aria-expanded={details ? expanded : undefined}
      >
        <span>
          <small className="eyebrow">
            {label(f.lf)} · GAP {f.gap}
          </small>
          <strong>{f.title}</strong>
        </span>
        <b>
          {score(f, data)}/{f.lessons.length}
        </b>
        {details ? <ChevronDown className={expanded ? 'rotate' : ''} /> : <ChevronRight />}
      </button>
      {expanded && (
        <div className="drawer">
          <p>{f.full}</p>
          {f.lessons.map((l, i) => (
            <button key={l.id} className="line" onClick={() => lesson(l)}>
              {data.done[l.id] ? <Check color="#00a383" /> : <span>{i + 1}</span>}
              {l.title}
              <ChevronRight />
            </button>
          ))}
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
  const [query, search] = useState(''),
    [filter, change] = useState(0)
  const term = query.trim().toLowerCase()
  const hits = fields.filter(
    (f) =>
      (!filter || f.gap === filter) &&
      [f.title, f.full, label(f.lf), ...f.lessons.map((l) => l.title)].join(' ').toLowerCase().includes(term),
  )
  const foundCards = term
    ? fields
        .filter((f) => (!filter || f.gap === filter) && cards[f.lf])
        .flatMap((f) =>
          cards[f.lf].filter((pair) => pair.join(' ').toLowerCase().includes(term)).map((pair) => [f, pair]),
        )
    : []
  return (
    <div className="stack">
      <label className="search">
        <Search size={20} />
        <input
          aria-label="Lernfelder und Lektionen suchen"
          type="search"
          placeholder="Thema suchen …"
          value={query}
          onChange={(e) => search(e.target.value)}
        />
      </label>
      <div className="filters">
        {['Alle', 'GAP 1', 'GAP 2'].map((t, i) => (
          <button key={t} aria-pressed={filter === i} onClick={() => change(i)}>
            {t}
          </button>
        ))}
      </div>
      {!foundCards.length && hits.length === 0 && <p>Kein Treffer. Versuche ein anderes Thema.</p>}
      {hits.map((f) => (
        <Field key={f.lf} {...ctx} f={f} details />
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
              <Layers />
              {pair[0]}
              <ChevronRight />
            </button>
          ))}
        </article>
      )}
    </div>
  )
}
export function Practice({ data, begin, setModal }) {
  const pool = questions.filter((q) => findField(q.lf).gap === data.gap)
  const errors = pool.filter((q) => data.mistakes.includes(q.id))
  const numbers = pool.filter((q) => /\d/.test(q.prompt) && /[0-9]/.test(q.answer))
  const [field, select] = useState(null)
  const f = field || findField(data.view[data.gap])
  const pick = paths[data.gap].map(findField)
  const modes = [
    [
      RotateCcw,
      'Fehler wiederholen',
      errors.length
        ? errors.length + ' offene Fragen in GAP ' + data.gap
        : 'Keine offenen Fehler in GAP ' + data.gap,
      errors,
      10,
    ],
    [Calculator, 'Rechentraining', 'Übe mit Zahlen und Rechenwegen.', numbers, 5],
    [Layers, 'Gemischte Runde', 'Themenmix aus GAP ' + data.gap, pool, 10],
  ]
  return (
    <div className="stack">
      <article className="box">
        <h3>Ein Thema üben</h3>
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
      <article className="box">
        <h3 className="withicon">
          <Layers />
          Karteikarten
        </h3>
        <p>
          Erkläre die Begriffe erst selbst und decke dann die Antwort auf. Unsichere Karten kommen noch einmal
          dran.
        </p>
        <button
          className="secondary"
          onClick={() =>
            setModal({
              cards: sample(
                pick.flatMap((m) => cards[m.lf] || []),
                8,
              ),
              title: 'GAP ' + data.gap,
            })
          }
        >
          8 Karten starten
          <ArrowRight size={18} />
        </button>
      </article>
      {modes.map(([Icon, title, sub, qs, n]) => (
        <article key={title} className="box">
          <h3 className="withicon">
            <Icon />
            {title}
          </h3>
          <p>{sub}</p>
          {qs.length > 0 && (
            <button className="secondary" onClick={() => begin({ title, qs: sample(qs, n) })}>
              {Math.min(qs.length, n)} {qs.length === 1 ? 'Frage' : 'Fragen'} starten <ArrowRight size={18} />
            </button>
          )}
        </article>
      ))}
      <p>
        Richtige Antworten entfernen Fragen aus deiner Fehlerliste. Lektionen schließt du über den Lernpfad
        oder die Lernfelder ab.
      </p>
    </div>
  )
}
export function Stats({ data, show, go }) {
  return (
    <div className="stack">
      <div className="figures">
        {[
          [sum(data.days), 'XP gesamt'],
          [streak(data.days), 'Tage in Folge'],
          [pct(data.correct, data.total) + ' %', 'Richtig'],
          [data.mistakes.length, 'Offene Fehler'],
        ].map(([n, t]) => (
          <div key={t}>
            <b>{n}</b>
            {t}
          </div>
        ))}
      </div>
      {data.date && (
        <article className="tip">
          <h3>Dein Prüfungstermin</h3>
          <p>
            {compactDate(data.date)} ·{' '}
            {data.date === day()
              ? 'Heute'
              : data.date < day()
                ? 'Vergangen'
                : Math.round((Date.parse(data.date) - Date.parse(day())) / 86400000) + ' Tage verbleibend'}
          </p>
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
      <article className="box">
        <h3>Letzte Runden</h3>
        {data.results.length ? (
          data.results.map((r, i) => (
            <div className="log between" key={i}>
              <span>
                {r.title}
                <small>
                  {compactDate(r.day)}
                  {r.exam ? ' · Kurztest' : ''}
                </small>
              </span>
              <b>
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
      </article>
    </div>
  )
}
export function SettingsPage({ data, update, setModal }) {
  return (
    <div className="stack">
      <article className="box">
        <h3>Dein Lernprofil</h3>
        <p>Bankkaufleute · Baden-Württemberg</p>
        <label className="input">
          Dein nächster Prüfungstermin
          <input type="date" value={data.date} onChange={(e) => update({ date: e.target.value })} />
        </label>
        <p>Der Countdown erscheint in deiner Statistik.</p>
      </article>
      <article className="box">
        <h3>Tagesziel</h3>
        <p>
          Eine richtige Antwort zählt 5 XP. Dein Ziel entspricht {data.goal / 5} richtigen Antworten pro Tag.
        </p>
        <Goals {...{ data, update }} />
      </article>
      <article className="box">
        <h3>Lokaler Speicher</h3>
        <p>
          Bankly speichert deinen Lernstand automatisch in diesem Browser. Andere Geräte, andere Webadressen
          und private Fenster haben einen eigenen Lernstand.
        </p>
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
export function Help() {
  return (
    <div className="stack">
      <article className="tip">
        <h3>So lernst du mit Bankly</h3>
        <p>
          Der Lernpfad beginnt mit dem Privatkonto in Lernfeld 2. Mit vier von fünf richtigen Antworten
          schaffst du eine Lektion. Über „Lernfelder“ kannst du jedes Thema direkt üben.
        </p>
        <p>
          Eine abgeschlossene Runde zählt für deine Serie. Jede richtige Antwort gibt 5 XP. Die Serie wächst,
          wenn du an aufeinanderfolgenden Tagen übst.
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
    </div>
  )
}
function Cards({ deck, close }) {
  const [queue, next] = useState(deck.cards)
  const [back, flip] = useState(false)
  const proceed = (again) => {
    next(again ? [...queue.slice(1), queue[0]] : queue.slice(1))
    flip(false)
  }
  return (
    <Dialog close={close}>
      <small className="eyebrow">
        {deck.title} · {queue.length} offen
      </small>
      <h2 id="dialogtitle">{queue.length ? queue[0][0] : 'Alle Karten geschafft!'}</h2>
      {!queue.length ? (
        <button className="primary wide" onClick={close}>
          Fertig
        </button>
      ) : back ? (
        <>
          <div className="tip">
            <p>{queue[0][1]}</p>
          </div>
          <div className="actions">
            <button className="secondary" onClick={() => proceed(true)}>
              Noch mal
            </button>
            <button className="primary" onClick={() => proceed(false)}>
              Gewusst
              <Check size={18} />
            </button>
          </div>
        </>
      ) : (
        <button className="primary wide" onClick={() => flip(true)}>
          Antwort zeigen
        </button>
      )}
    </Dialog>
  )
}
export function Modal(ctx) {
  const { modal: m, setModal, data, f, update, begin, show, go } = ctx
  const close = () => setModal(null)
  if (m.cards) return <Cards deck={m} close={close} />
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
          Alle Lektionsergebnisse, XP, deine Serie und Einstellungen werden auf diesem Gerät gelöscht. Das
          lässt sich nicht rückgängig machen.
        </p>
        <button className="secondary wide" onClick={close}>
          Abbrechen
        </button>
        <button
          className="primary wide danger"
          onClick={() => {
            update(defaults)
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
          {f.lessons.length - score(f, data)} Lektionen bis zum Ziel.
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
          {label(m.lf)} · GAP {field.gap} · 5 Fragen
        </small>
        <h2 id="dialogtitle">{m.title}</h2>
        <div className="tip">
          <h3 className="withicon">
            <Lightbulb size={21} />
            Merke dir
          </h3>
          <p>{m.note}</p>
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
