import React from 'react'
import { RUN, RUN_XP } from './run-route'
import {
  ArrowRight,
  BookOpen,
  CalendarDays,
  Check,
  ChevronRight,
  CirclePlay,
  ClipboardCheck,
  Gamepad2,
  GraduationCap,
  ListRestart,
  Pencil,
  RotateCcw,
  Star,
  Zap,
} from 'lucide-react'
import { day, findField, label, paths, questionsByGap, streak } from './model'
import { review } from './memory'
import { ScheduleLink } from './schedule'
import { canRun, equipment, season, runTarget, unclaimedCoins } from './season'
import { bannerSky, Bolt, Flame, Weights } from './art'
import { Crest, SeasonProgress } from './pass'
import { HomeGreeting } from './fino'
import { LiveFino } from './fino-live'
import { arrive, interactive, panorama } from './motion'
import { BranchArt, PadArt, Riverside, ScreenArt } from './home-art'
import films from './films.json'
import './home.css'

const dateLabel = new Intl.DateTimeFormat('de-DE', { weekday: 'long', day: 'numeric', month: 'long' })
const shortDate = new Intl.DateTimeFormat('de-DE', { day: 'numeric', month: 'long' })
const rotation = [
  ['run', 'Fino Run', RUN + ' Tore'],
  ['inbox', 'Finos Postfach', '5 Briefe'],
  ['order', 'Ablauf-Puzzle', '3 Runden'],
  ['counter', 'Am Schalter', '3 Antworten'],
  ['check', 'Beleg-Detektiv', '3 Runden'],
  ['vault', 'Tresor-Challenge', '3 Runden'],
  ['ledger', 'Buchungswerkstatt', 'LF 7 · 5 Belege'],
]

export function GapSwitch({ gap, change }) {
  return (
    <div className="switch" role="group" aria-label="Prüfungsteil">
      {[1, 2].map((n) => (
        <button key={n} aria-pressed={gap === n} onClick={() => change(n)}>
          GAP {n}
        </button>
      ))}
    </div>
  )
}

export function Week({ data, go, setModal }) {
  const today = (new Date().getDay() + 6) % 7,
    chain = streak(data.days)
  return (
    <article className="box week" ref={arrive}>
      <div className="between">
        <h3>Deine Woche</h3>
        <button className="iconbtn" onClick={() => go(4)} aria-label="Zur Statistik">
          <span>Statistik</span>
          <ChevronRight size={22} />
        </button>
      </div>
      <div className="calendar">
        {['Mo', 'Di', 'Mi', 'Do', 'Fr', 'Sa', 'So'].map((d, i) => {
          const active = day(i - today) in data.days
          return (
            <div
              key={i}
              className={i === today ? 'today' : ''}
              aria-current={i === today ? 'date' : undefined}
            >
              {d}
              <span className={active ? 'activeDay' : ''}>
                {active && <Check size={17} strokeWidth={4} aria-label="Gelernt" />}
              </span>
            </div>
          )
        })}
      </div>
      <div className="chain">
        <Flame size={21} />
        {chain ? chain + (chain === 1 ? ' Tag' : ' Tage') + ' in Folge' : 'Heute noch nicht geübt'}
      </div>
      {setModal && <ScheduleLink {...{ data, setModal }} />}
    </article>
  )
}

function Banner({ data, go, justOpened, f }) {
  const { scene, trail, avatar, title } = equipment(data)
  const now = new Date()
  const hour = now.getHours()
  const greeting = hour < 5 || hour >= 18 ? 'Guten Abend!' : hour < 12 ? 'Guten Morgen!' : 'Guten Tag!'
  const xp = data.days[day()] || 0
  const copy =
    xp >= data.goal
      ? 'Dein Tagesziel ist erreicht.'
      : xp
        ? 'Noch ' + (data.goal - xp) + ' XP bis zum Tagesziel.'
        : !data.total && !Object.keys(data.days).length
          ? 'Deine erste Lektion hat fünf Fragen.'
          : 'Weiter in ' + label(f.lf) + ' · GAP ' + data.gap
  return (
    <section
      ref={panorama}
      {...interactive}
      className={'welcome-land river-view' + (scene ? ' landscape-' + scene.style : '')}
      data-sky={bannerSky(scene, hour)}
      style={{ '--sky-tone': scene?.color, '--trail-tone': trail?.color }}
    >
      <Riverside scene={scene} />
      {trail && (
        <svg className="welcome-stars" viewBox="0 0 310 120" aria-hidden="true">
          <path
            d="M0 94Q44 112 90 65T205 35T310 4"
            stroke="white"
            opacity=".8"
            fill="none"
            strokeWidth="3"
            strokeDasharray="3 8"
          />
          {[
            [26, 97, 26],
            [72, 79, 22],
            [118, 45, 30],
            [171, 32, 19],
            [222, 35, 27],
            [275, 24, 20],
          ].map(([x, y, d]) => (
            <Star
              key={x}
              x={x - d / 2}
              y={y - d / 2}
              width={d}
              height={d}
              fill="#ffda54"
              stroke="#fff4bc"
              strokeWidth={1.3}
            />
          ))}
        </svg>
      )}
      <LiveFino className="welcome-fox" alt="Fino" avatar={avatar} title={title} />
      <div className="hello">
        <div className="home-date">
          <CalendarDays size={17} strokeWidth={2.5} />
          <span>{dateLabel.format(now)}</span>
          <span>{shortDate.format(now)}</span>
        </div>
        <h1>{greeting}</h1>
        <p>{copy}</p>
        <button className="primary" onClick={() => go(0)}>
          Zum Lernpfad <ArrowRight size={19} strokeWidth={2.6} />
        </button>
      </div>
      {justOpened && <HomeGreeting data={data} />}
    </section>
  )
}

export function DailyGoal({ data, setModal }) {
  const xp = data.days[day()] || 0,
    pct = Math.min(100, (xp / data.goal) * 100)
  return (
    <button className={'goal-today' + (pct === 100 ? ' reached' : '')} onClick={() => setModal('goal')}>
      <span className="goal-circle">
        <svg viewBox="0 0 72 72" aria-hidden="true">
          <circle cx="36" cy="36" r="31" stroke="var(--soft)" />
          {pct > 0 && (
            <circle
              cx="36"
              cy="36"
              r="31"
              pathLength="100"
              strokeDasharray={pct + ' 100'}
              stroke="var(--strong)"
              strokeLinecap="round"
              transform="rotate(-90 36 36)"
            />
          )}
        </svg>
        {pct === 100 ? <Check size={32} color="var(--teal)" strokeWidth={4} /> : <Bolt size={32} />}
      </span>
      <span>
        <b>{pct === 100 ? 'Tagesziel erreicht' : 'Tagesziel'}</b>
        <strong>
          {xp} <small>/ {data.goal} XP</small>
        </strong>
      </span>
      <Pencil size={17} aria-label="Tagesziel anpassen" />
    </button>
  )
}

export function SeasonCard({ data, go }) {
  const month = day().slice(0, 7)
  const { name, level, next, points, color } = season(data.days, month)
  const due = unclaimedCoins(data, month)
  return (
    <button
      className="home-pass"
      ref={arrive}
      {...interactive}
      onClick={() => go(8, due ? 2 : 0)}
      style={{ '--season': color }}
    >
      <Crest color={color} />
      <span>
        <small>Saisonpass · {name}</small>
        <b>Stufe {level}</b>
        <SeasonProgress points={points} next={next} />
        <small>{next ? points + ' / ' + next.target + ' Saisonpunkte' : 'Alle Stufen geschafft'}</small>
        {due > 0 ? (
          <small className="next-prize">{due.toLocaleString('de-DE')} Münzen abholen</small>
        ) : (
          next && (
            <small className="next-prize">
              Nächstes Extra ·{' '}
              {next.target === runTarget && !canRun(data, next.month) ? 'Fino Run' : next.title}
            </small>
          )
        )}
      </span>
      <ChevronRight size={20} />
    </button>
  )
}

// Prefer the first open lesson in the selected field, just like the learning path.
// When all fields are finished, the current field is offered for revision.
function suggested(data, f) {
  const fields = [f, ...paths[data.gap].map(findField).filter((field) => field !== f)]
  const open = fields.flatMap((field) => field.lessons).find((l) => !data.done[l.id])
  const next = open || f.lessons[0]
  const ids = new Set(fields.flatMap((field) => field.lessons.map((l) => l.id)))
  const available = Object.entries(films).filter(([, film]) => film.lessons.some((id) => ids.has(id)))
  const choices = [
    ...available.filter(([, film]) => film.lessons.includes(next.id)),
    ...available.filter(([, film]) => film.lessons.some((id) => id.startsWith(next.lf + '-'))),
    ...available,
  ]
  const [clip, film] = choices.find(([id]) => !data.clips[id]) || choices[0]
  return { next, clip, film }
}

export function Pick({ kind, type, title, info, Icon, children, onClick }) {
  return (
    <button className={'activity-pick ' + kind} ref={arrive} {...interactive} onClick={onClick}>
      <span className="pick-art">{children}</span>
      <span className="pick-content">
        <small>
          <Icon size={16} strokeWidth={2.5} />
          {type}
        </small>
        <strong>{title}</strong>
        <span>{info}</span>
      </span>
      <span className="pick-next">
        <ArrowRight size={18} strokeWidth={2.7} />
      </span>
    </button>
  )
}

// Leads back into a round that was cut off when the app was closed.
function Resume({ kept, resume }) {
  const { idx, answers } = kept.resume
  const over = kept.minutes && kept.resume.end <= Date.now()
  const at = Math.min(idx + (kept.resume.checked ? 2 : 1), kept.qs.length)
  return (
    <Pick
      kind="resume wide"
      Icon={RotateCcw}
      type="Angefangene Runde"
      title={kept.title}
      info={
        over
          ? 'Zeit abgelaufen · Auswertung ansehen'
          : 'Weiter bei Frage ' + at + ' von ' + kept.qs.length + (kept.minutes ? ' · Die Zeit läuft' : '')
      }
      onClick={resume}
    >
      <svg viewBox="0 0 72 72" aria-hidden="true">
        <circle cx="36" cy="36" r="29" stroke="var(--edge)" strokeWidth="8" fill="none" />
        <circle
          cx="36"
          cy="36"
          r="29"
          pathLength="100"
          strokeDasharray={Math.max(4, (answers.filter(Boolean).length / kept.qs.length) * 100) + ' 100'}
          stroke="var(--accent)"
          strokeWidth="8"
          strokeLinecap="round"
          fill="none"
          transform="rotate(-90 36 36)"
        />
        <path
          d="M31 26.5 46 36 31 45.5Z"
          fill="var(--accent)"
          stroke="var(--accent)"
          strokeWidth="4"
          strokeLinejoin="round"
        />
      </svg>
    </Pick>
  )
}

export function Review({ data, begin, wide }) {
  const round = review(data, questionsByGap[data.gap])
  return (
    round && (
      <Pick
        kind={'review' + (wide ? ' wide' : '')}
        Icon={ListRestart}
        type="Wiederholen"
        title={round.title}
        info={round.info}
        onClick={() => begin({ title: round.title, qs: round.qs })}
      >
        <Weights />
      </Pick>
    )
  )
}

function Today({ data, f, update, begin, lesson, kept, resume }) {
  const { next, clip, film } = suggested(data, f)
  const field = findField(next.lf)
  const position = field.lessons.indexOf(next) + 1
  const games = canRun(data, day().slice(0, 7)) ? rotation : rotation.slice(1)
  const [game, title, meta] = games[Math.floor(Date.parse(day()) / 86400000) % games.length]
  const again = Review({ data, begin })
  return (
    <section className="home-today">
      <div className="home-title">
        <h2>Heute für dich</h2>
        <GapSwitch gap={data.gap} change={(gap) => update({ gap })} />
      </div>
      {kept && <Resume {...{ kept, resume }} />}
      <div className="picks">
        <Pick
          kind="learn"
          Icon={BookOpen}
          type={data.done[next.id] ? 'Wiederholung' : label(next.lf)}
          title={next.title}
          info={'Lektion ' + position + ' von ' + field.lessons.length + ' · ' + next.qs.length + ' Fragen'}
          onClick={() => lesson(next)}
        >
          <BranchArt />
        </Pick>
        <Pick
          kind="watch"
          Icon={CirclePlay}
          type="Lernvideo"
          title={film.title}
          info={(film.duration.startsWith('0:') ? Number(film.duration.slice(2)) + ' Sek.' : film.duration + ' Min.') +
            ' · ' + (data.clips[clip] ? 'Gelöst' : '10 XP')}
          onClick={() => begin({ film: clip })}
        >
          <ScreenArt />
        </Pick>
        {again || (
          <Pick
            kind="game"
            Icon={Gamepad2}
            type="Lernspiel"
            title={title}
            info={meta + ' · bis ' + (game === 'vault' ? 24 : game === 'run' ? RUN_XP : 15) + ' XP'}
            onClick={() => begin(game === 'vault' ? { vault: true } : { game })}
          >
            <PadArt />
          </Pick>
        )}
      </div>
    </section>
  )
}

function Shortcuts({ data, quick, go }) {
  const n = data.subjects.length
  const days = data.date && Math.round((Date.parse(data.date) - Date.parse(day())) / 86400000)
  const exam =
    days === 0
      ? 'Heute ist Prüfung'
      : days === 1
        ? 'Morgen ist Prüfung'
        : days > 1
          ? 'Noch ' + days + ' Tage'
          : 'Prüfung simulieren'
  const links = [
    [Zap, 'Schnellübung', '5 Fragen aus GAP ' + data.gap, quick, 'amber'],
    [
      GraduationCap,
      'Klassenarbeit',
      n ? n + (n === 1 ? ' Thema' : ' Themen') + ' gewählt' : 'Themen auswählen',
      () => go(7),
      'teal',
    ],
    [ClipboardCheck, 'Prüfung', exam, () => go(3), 'violet'],
  ]
  return (
    <section className="home-links">
      <h2>Schnellzugriff</h2>
      <div>
        {links.map(([Icon, title, detail, run, tone]) => (
          <button ref={arrive} onClick={run} key={title}>
            <span className={'link-symbol tone-' + tone}>
              <Icon size={23} strokeWidth={2.5} />
            </span>
            <span>
              <b>{title}</b>
              <small>{detail}</small>
            </span>
            <ChevronRight size={17} />
          </button>
        ))}
      </div>
    </section>
  )
}

export function Home(ctx) {
  return (
    <div className="home">
      <Banner {...ctx} />
      <div className="home-grid">
        <Today {...ctx} />
        <section className="home-progress">
          <div className="home-title">
            <h2>Dein Fortschritt</h2>
            <button onClick={() => ctx.go(4)}>
              Statistik <ChevronRight size={16} />
            </button>
          </div>
          <div className="box progress-box">
            <DailyGoal {...ctx} />
            <Week {...ctx} />
          </div>
          <SeasonCard {...ctx} />
        </section>
        <Shortcuts {...ctx} />
      </div>
    </div>
  )
}
