import React, { useEffect, useRef, useState, useSyncExternalStore } from 'react'
import {
  ArrowRight,
  BookOpen,
  Check,
  ChevronDown,
  CirclePlay,
  ClipboardCheck,
  CloudUpload,
  Gamepad2,
  GraduationCap,
  MapPin,
  PiggyBank,
  Trophy,
  X,
} from 'lucide-react'
import { Bolt, Target } from './art'
import { PadArt, Riverside, ScreenArt } from './home-art'
import { LiveFino } from './fino-live'
import { arrive, interactive, panorama, reducedMotion } from './motion'
import { GapSwitch, Pick, SeasonCard, Week } from './home'
import { fields, findField, lessons, day, isDay, pace, plural } from './model'
import { FinoVoice } from './fino'
import films from './films.json'
import './landing.css'

const START = 9

// Installed apps start at /?lernen and skip this page.
export function shouldWelcome(data, account) {
  return (
    !account.user &&
    !account.open &&
    !data.started &&
    !Object.keys(data.days).length &&
    !new URLSearchParams(location.search).has('lernen') &&
    !matchMedia('(display-mode: standalone)').matches
  )
}

const notes = {
  50: ['#f7a04b', '#d9762a', '#fff1df'],
  20: ['#68a6f3', '#3d78cf', '#e8f3ff'],
  5: ['#93b3a8', '#668a7e', '#effaf5'],
}
function Money({ value }) {
  if (value === 2)
    return (
      <svg viewBox="0 0 104 66" aria-hidden="true">
        {[0, 1, 2].map((i) => (
          <g key={i} transform={'translate(' + (30 + i * 22) + ' 34)'}>
            <ellipse cy="4" rx="24" ry="25" fill="#c57d0b" />
            <circle r="24" fill="#ffd447" />
            <circle r="16" fill="#e9eef3" stroke="#f1ab1d" strokeWidth="3" />
          </g>
        ))}
        <text x="74" y="42" textAnchor="middle" fontSize="22" fontWeight="1000" fill="#5d6f85">
          2
        </text>
      </svg>
    )
  const [face, edge, light] = notes[value]
  return (
    <svg viewBox="0 0 104 66" aria-hidden="true">
      {[2, 1, 0].map((i) => (
        <g key={i} transform={'translate(' + (6 + i * 3) + ' ' + (4 + i * 7) + ')'}>
          <rect y="4" width="86" height="42" rx="8" fill={edge} />
          <rect width="86" height="42" rx="8" fill={face} />
          <rect x="5" y="5" width="76" height="32" rx="5" fill="none" stroke={light} strokeWidth="2" opacity=".6" />
          <circle cx="43" cy="21" r="13" fill={light} />
          <text x="43" y="28.5" textAnchor="middle" fontSize="19" fontWeight="1000" fill={edge}>
            {value}
          </text>
        </g>
      ))}
    </svg>
  )
}

const stacks = [
  [3, 50, 150],
  [7, 20, 140],
  [8, 5, 45],
  [6, 2, 12],
]
function CashCheck({ data, update, won, next }) {
  const [picked, pick] = useState(null)
  const [earned, earn] = useState(false)
  const note = useRef(null)
  useEffect(() => {
    if (picked !== null) {
      note.current.scrollIntoView({ block: 'nearest', behavior: reducedMotion.matches ? 'instant' : 'smooth' })
    }
  }, [picked])
  const [n, value, amount] = stacks[picked] || []
  const found = picked !== null && n * value !== amount
  const fresh = !Object.keys(data.days).length
  function choose(i) {
    pick(i)
    if (stacks[i][0] * stacks[i][1] === stacks[i][2]) return
    won()
    // The first find counts as the first learning day of a new profile.
    if (fresh) {
      update({ days: { [day()]: 5 } })
      earn(true)
    }
  }
  return (
    <section className="landing-try">
      <div className="home-title">
        <h2>Finde Finos Fehler</h2>
        {fresh && (
          <span className="landing-chip">
            <Bolt size={17} /> 5 XP
          </span>
        )}
      </div>
      <p>Fino hat die Kasse gezählt und sich bei einem Stapel verrechnet. Welcher ist es?</p>
      <div className={'cash' + (found ? ' solved' : '')}>
        {stacks.map(([n, value, amount], i) => {
          const wrong = n * value !== amount
          return (
            <button
              key={value}
              className={'cash-' + value + (picked === i ? (wrong ? ' right' : ' wrong') : '')}
              aria-pressed={picked === i}
              disabled={found}
              onClick={() => choose(i)}
            >
              <Money value={value} />
              <strong>
                {n} × {value} €
              </strong>
              <span>
                {found && wrong ? (
                  <>
                    <s>{amount} €</s> {n * value} €
                  </>
                ) : (
                  '= ' + amount + ' €'
                )}
              </span>
            </button>
          )
        })}
      </div>
      <div role="status" ref={note}>
        {picked !== null && (
          <div key={picked} className={'cash-note ' + (found ? 'good' : 'bad')}>
            <i>{found ? <Check size={24} strokeWidth={4} /> : <X size={24} strokeWidth={4} />}</i>
            <div>
              <strong>
                {found ? 'Richtig!' : 'Nicht ganz'}
                {earned && (
                  <span className="landing-chip">
                    <Bolt size={17} /> +5 XP
                  </span>
                )}
              </strong>
              <p>
                {found
                  ? n + ' × ' + value + ' € sind ' + n * value + ' €, nicht ' + amount + ' €.'
                  : n + ' × ' + value + ' € sind ' + amount + ' €. Der Stapel passt.'}
              </p>
            </div>
            {found && (
              <button className="primary" onClick={next}>
                Weiter
              </button>
            )}
          </div>
        )}
      </div>
    </section>
  )
}

function Plan({ data, start, enter }) {
  const [gap, setGap] = useState(data.gap)
  const [date, setDate] = useState(data.date > day() ? data.date : '')
  const plan = pace(gap, date, data)
  return (
    <section className="landing-plan">
      <div className="home-title">
        <h2>Dein Plan</h2>
        <GapSwitch gap={gap} change={setGap} />
      </div>
      <article className="box" ref={arrive}>
        <div className="planner">
          <div className="target">
            <Target />
            <div>
              <b>
                {plan ? plan.perWeek : '?'}{' '}
                <span>{plan?.perWeek === 1 ? 'Lektion pro Woche' : 'Lektionen pro Woche'}</span>
              </b>
              <small role="status">
                {!plan
                  ? 'Wann ist deine Prüfung?'
                  : 'Noch ' +
                    plural(plan.days, 'Tag', 'Tage') +
                    ' für ' +
                    plural(plan.open, 'Lektion', 'Lektionen') +
                    (plan.tight ? '. Das wird knapp, starte mit den Kurztests.' : '')}
              </small>
            </div>
          </div>
          <label className="input">
            <input
              type="date"
              aria-label="Prüfungstermin"
              min={day(1)}
              max="2099-12-31"
              value={date}
              onChange={(e) => {
                if (!e.target.value || isDay(e.target.value)) setDate(e.target.value)
              }}
            />
          </label>
          <button className="primary wide" disabled={!plan} onClick={() => start({ gap, date })}>
            Mit diesem Plan starten
          </button>
        </div>
        <Week data={data} go={enter} />
      </article>
      <SeasonCard data={data} go={enter} />
    </section>
  )
}

const media = ['(max-width: 600px)', '(max-width: 1000px)']
function useColumns() {
  return useSyncExternalStore(
    (changed) => {
      const lists = media.map((query) => matchMedia(query))
      lists.forEach((list) => list.addEventListener('change', changed))
      return () => lists.forEach((list) => list.removeEventListener('change', changed))
    },
    () => (matchMedia(media[0]).matches ? 5 : matchMedia(media[1]).matches ? 7 : 14),
  )
}

// All fields as one winding path. On small screens it turns around at the end of each row.
const stops = [...fields.filter((f) => typeof f.lf === 'number'), null]
function FieldMap({ open, test }) {
  const columns = useColumns()
  const [at, pick] = useState(0)
  const row = 88
  const height = Math.ceil(stops.length / columns) * row
  const points = stops.map((_, i) => {
    const line = Math.floor(i / columns),
      place = i % columns
    return [
      (((line % 2 ? columns - 1 - place : place) + 0.5) / columns) * 100,
      line * row + row / 2 - 3 + (place % 2 ? 13 : -13),
    ]
  })
  const trail = points
    .map(([x, y], i) => {
      if (!i) return `M${x} ${y}`
      const [a, b] = points[i - 1]
      const side = a > 50 ? 9 : -9
      const [c, d] = a === x ? [a + side, x + side] : [(a + x) / 2, (a + x) / 2]
      return `C${c} ${b} ${d} ${y} ${x} ${y}`
    })
    .join('')
  const f = stops[at]
  return (
    <section className="landing-fields">
      <div className="home-title">
        <h2>Alle 13 Lernfelder</h2>
        <span className="landing-legend" aria-hidden="true">
          <i /> GAP 1 <i /> GAP 2
        </span>
      </div>
      <article className="box">
        <div className="field-map" ref={arrive} style={{ height }}>
          <svg viewBox={'0 0 100 ' + height} preserveAspectRatio="none" aria-hidden="true">
            <path d={trail} />
          </svg>
          {stops.map((f, i) => (
            <button
              key={i}
              className={f ? 'gap-' + f.gap : 'goal'}
              style={{ left: points[i][0] + '%', top: points[i][1], '--stop': i }}
              aria-label={f ? 'Lernfeld ' + f.lf + ', ' + f.title : 'Kurztest'}
              aria-pressed={at === i}
              onClick={() => pick(i)}
            >
              <span className="disc">{f ? f.lf : <Trophy size={24} strokeWidth={2.6} />}</span>
            </button>
          ))}
        </div>
        <div className="field-info">
          <div role="status">
            <small>{f ? 'Lernfeld ' + f.lf + ' · GAP ' + f.gap : 'Vor der Prüfung'}</small>
            <strong>{f ? f.title : 'Kurztest auf Zeit'}</strong>
            <span>{f ? plural(f.lessons.length, 'Lektion', 'Lektionen') : '10 Fragen in 12 Minuten'}</span>
          </div>
          <button className="primary" onClick={() => (f ? open(f) : test())}>
            {f ? 'Im Lernpfad öffnen' : 'Zur Prüfung'} <ArrowRight size={18} strokeWidth={2.6} />
          </button>
        </div>
      </article>
    </section>
  )
}

const faq = [
  [
    PiggyBank,
    'amber',
    'Was kostet Bankly?',
    'Nichts. Es gibt keine Werbung und keine Käufe. Ohne Konto bleibt dein Lernstand in diesem Browser gespeichert.',
  ],
  [
    CloudUpload,
    'teal',
    'Wofür brauche ich ein Konto?',
    'Nur, wenn du deinen Lernstand online sichern und auf einem anderen Gerät laden willst.',
  ],
  [
    ClipboardCheck,
    'violet',
    'Sind das echte Prüfungsaufgaben?',
    'Nein, die Aufgaben sind für Bankly geschrieben und folgen den Lernfeldern im Bildungsplan Baden-Württemberg. Bankly gehört nicht zur IHK, und eine Prüfungskommission hat die Inhalte nicht abgenommen.',
  ],
  [
    MapPin,
    'blue',
    'Lohnt sich Bankly auch außerhalb von Baden-Württemberg?',
    'Ja, die 13 Lernfelder gelten bundesweit. Nur „Praxis BW“ und „WiSo BW“ sind auf Baden-Württemberg zugeschnitten.',
  ],
]

export function Landing({ data, update, go, close, show, setModal }) {
  const known = Object.keys(data.done).length > 0
  const [happy, cheer] = useState(false)
  const first = findField(2).lessons[0]
  const enter = (page = START, panel = 0, values = {}) => {
    update({ ...values, started: true })
    close()
    go(page, panel)
  }
  const lesson = () => {
    enter()
    setModal(first)
  }
  return (
    <div className="landing">
      <header>
        <div className="landing-wrap landing-top">
          <span className="brand">
            <img src="/mark.svg" alt="" />
            Bankly
          </span>
          <span className="course">
            <GraduationCap size={24} />
            Bankkaufleute
            <span />
            <i /> Baden-Württemberg
          </span>
          <button className="secondary" onClick={() => enter(5)}>
            Anmelden
          </button>
        </div>
      </header>
      <main className="landing-wrap home">
        <section className="welcome-land" ref={panorama} {...interactive}>
          <Riverside />
          <LiveFino className={'welcome-fox' + (happy ? ' happy' : '')} />
          <div className="hello">
            <div className="home-date">
              <GraduationCap size={18} strokeWidth={2.5} />
              <span>Für GAP 1 und GAP 2</span>
              <span>GAP 1 und GAP 2</span>
            </div>
            <h1>Deine Bankprüfung, Frage für Frage.</h1>
            <p>Lerne mit Fino in kleinen Runden. Kostenlos und ohne Konto.</p>
            <button className="primary" onClick={() => enter()}>
              {known ? 'Weiterlernen' : 'Jetzt loslernen'} <ArrowRight size={19} strokeWidth={2.6} />
            </button>
          </div>
          <div className="speech home-voice">
            <FinoVoice line="hello" />
          </div>
        </section>
        <div className="landing-grid">
          <CashCheck data={data} update={update} won={() => cheer(true)} next={lesson} />
          <section className="landing-learn">
            <div className="home-title">
              <h2>So lernst du</h2>
            </div>
            <div className="picks">
              <Pick
                kind="learn"
                Icon={BookOpen}
                type="Lektionen"
                title="Fünf Fragen, alle erklärt"
                info={lessons.length + ' Lektionen'}
                onClick={lesson}
              >
                <img src="/bank.webp" alt="" />
              </Pick>
              <Pick
                kind="watch"
                Icon={CirclePlay}
                type="Lernvideos"
                title="Rechnen in einer Minute"
                info={Object.keys(films).length + ' Videos'}
                onClick={() => enter(2, 'films')}
              >
                <ScreenArt />
              </Pick>
              <Pick
                kind="game"
                Icon={Gamepad2}
                type="Lernspiele"
                title="Mit Fino zum Tresor rennen"
                info="6 Spiele, eins davon in 3D"
                onClick={() => enter(2, 'games')}
              >
                <PadArt />
              </Pick>
            </div>
          </section>
          <Plan data={data} enter={enter} start={(values) => enter(START, 0, values)} />
        </div>
        <FieldMap
          open={(f) => {
            enter()
            show(f)
          }}
          test={() => enter(3)}
        />
        <section className="landing-faq">
          <h2>Gut zu wissen</h2>
          <div>
            {faq.map(([Icon, tone, q, a]) => (
              <details key={q} ref={arrive}>
                <summary>
                  <span className={'link-symbol tone-' + tone}>
                    <Icon size={22} strokeWidth={2.5} />
                  </span>
                  <b>{q}</b>
                  <ChevronDown size={19} />
                </summary>
                <p>{a}</p>
              </details>
            ))}
          </div>
        </section>
      </main>
      <footer className="landing-wrap">
        <span>Bankly · Lernen für Bankkaufleute</span>
        <button onClick={() => enter(6)}>Hilfe & Quellen</button>
      </footer>
    </div>
  )
}
