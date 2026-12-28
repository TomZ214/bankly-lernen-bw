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
  Search,
} from 'lucide-react'
import { bannerSky, Bolt, Target } from './art'
import { BranchArt, PadArt, ScreenArt } from './home-art'
import { BankingHall, Money } from './landing-art'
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
      <p>Fino hat die Kasse gezählt. Welchen Betrag hat er falsch eingetragen?</p>
      <div className={'cash' + (found ? ' solved' : '')}>
        {stacks.map(([n, value, amount], i) => {
          const wrong = n * value !== amount
          return (
            <button
              key={value}
              className={'cash-' + value + (picked === i ? (wrong ? ' right' : ' counted') : '')}
              aria-pressed={picked === i}
              disabled={found}
              onClick={() => choose(i)}
            >
              <Money value={value} count={n} />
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
          <div key={picked} className={'cash-note ' + (found ? 'good' : 'hint')}>
            <i>{found ? <Check size={24} strokeWidth={4} /> : <Search size={23} strokeWidth={2.5} />}</i>
            <div>
              <strong>
                {found ? 'Richtig!' : 'Hier stimmt der Betrag.'}
                {earned && (
                  <span className="landing-chip">
                    <Bolt size={17} /> +5 XP
                  </span>
                )}
              </strong>
              <p>
                {found
                  ? n + ' × ' + value + '\u00a0€ ergeben ' + n * value + '\u00a0€. Fino hat ' + (amount - n * value) + '\u00a0€ zu viel eingetragen.'
                  : n + ' × ' + value + '\u00a0€ sind ' + amount + '\u00a0€. Prüfe die anderen Beträge.'}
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
      <article className={'box' + (Object.keys(data.days).length ? ' with-week' : '')} ref={arrive}>
        <div className="planner">
          <label className="input">
            <b>Wann schreibst du die GAP {gap}?</b>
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
          <div role="status">
            {plan ? (
              <div className="target">
                <Target />
                <div>
                  <b>
                    {plan.perWeek}{' '}
                    <span>{plan.perWeek === 1 ? 'Lektion pro Woche' : 'Lektionen pro Woche'}</span>
                  </b>
                  <small>
                    Noch {plural(plan.days, 'Tag', 'Tage')} für {plural(plan.open, 'Lektion', 'Lektionen')}.
                    {plan.tight && ' Wenig Zeit? Beginne mit einem Kurztest.'}
                  </small>
                </div>
              </div>
            ) : (
              <p>{date ? 'Wähle ein Datum ab morgen.' : 'Mit deinem Prüfungstermin berechnet Bankly, wie viele Lektionen du pro Woche brauchst.'}</p>
            )}
          </div>
          <button className="primary wide" disabled={!plan} onClick={() => start({ gap, date })}>
            Mit diesem Plan starten
          </button>
        </div>
        {Object.keys(data.days).length > 0 && <Week data={data} go={enter} />}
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
    'Die App ist kostenlos und werbefrei. Ohne Konto bleibt dein Lernstand in diesem Browser.',
  ],
  [
    CloudUpload,
    'teal',
    'Wofür brauche ich ein Konto?',
    'Mit Google lernst du auf mehreren Geräten mit demselben Fortschritt. Mit E-Mail und Passwort kannst du Sicherungen von Hand übertragen. Als Gast bleibst du auf diesem Gerät.',
  ],
  [
    ClipboardCheck,
    'violet',
    'Sind das echte Prüfungsaufgaben?',
    'Bankly nutzt eigene Übungsaufgaben zum Bildungsplan Baden-Württemberg. Die App ist unabhängig von der IHK. Zum Aufgabenformat findest du Hinweise unter „Hilfe & Quellen“.',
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
        <section className="welcome-land" data-sky={bannerSky()} ref={panorama} {...interactive}>
          <BankingHall />
          <LiveFino className={'welcome-fox' + (happy ? ' happy' : '')} />
          <div className="teller-counter" aria-hidden="true"><span>Fino</span></div>
          <div className="hello">
            <div className="home-date">
              <GraduationCap size={18} strokeWidth={2.5} />
              <span>Für GAP 1 und GAP 2</span>
              <span>GAP 1 und GAP 2</span>
            </div>
            <h1>Bankwissen für Schule und Prüfung.</h1>
            <p>Für Bankkaufleute in Baden-Württemberg. Kostenlos und ohne Anmeldung.</p>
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
              <h2>Womit möchtest du starten?</h2>
            </div>
            <div className="picks">
              <Pick
                kind="learn"
                Icon={BookOpen}
                type="Lektionen"
                title={first.title}
                info={'5 Fragen · ' + lessons.length + ' Lektionen insgesamt'}
                onClick={lesson}
              >
                <BranchArt />
              </Pick>
              <Pick
                kind="watch"
                Icon={CirclePlay}
                type="Lernvideos"
                title="Rechnen am Beispiel"
                info={Object.keys(films).length + ' Videos mit Aufgaben'}
                onClick={() => enter(2, 'films')}
              >
                <ScreenArt />
              </Pick>
              <Pick
                kind="game"
                Icon={Gamepad2}
                type="Lernspiele"
                title="Am Bankschalter"
                info="Buche, berate und prüfe Belege"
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
