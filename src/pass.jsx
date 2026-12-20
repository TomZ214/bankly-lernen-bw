import React, { useState, useId } from 'react'
import { Check, ChevronRight, LockKeyhole, Star, Medal, Flame, Trophy } from 'lucide-react'
import { day } from './model'
import { season, equipment, targets } from './season'
import { Avatar } from './art'

export function Crest({ color }) {
  const gold = useId(),
    fill = useId()
  return (
    <svg className="crest" viewBox="0 0 128 122" aria-hidden="true">
      <defs>
        <linearGradient id={gold} x2=".28" y2="1">
          <stop stopColor="#fff8b6" />
          <stop offset=".48" stopColor="#ffc942" />
          <stop offset="1" stopColor="#fc9416" />
        </linearGradient>
        <linearGradient id={fill} x2=".4" y2="1">
          <stop stopColor="#fcfcff" />
          <stop offset=".25" stopColor={color} />
          <stop offset="1" stopColor="#161f5b" />
        </linearGradient>
      </defs>
      <g fill={'url(#' + gold + ')'} stroke="#a75419" strokeWidth="1.5" strokeLinejoin="round">
        <path d="M37 39 3 28q-1 13 14 21l-10-1q2 12 16 17l-9-1q6 13 28 16M91 39l34-11q1 13-14 21l10-1q-2 12-16 17l9-1q-6 13-28 16" />
        <path d="M64 6Q81 18 105 22V60Q105 94 64 115Q23 94 23 60V22Q47 18 64 6Z" strokeWidth="3" />
      </g>
      <path
        d="M64 16Q81 27 97 29V60Q97 89 64 105Q31 89 31 60V29Q47 27 64 16Z"
        fill={'url(#' + fill + ')'}
        stroke="#fff5a9"
        strokeWidth="2.8"
      />
      <path d="M64 17Q48 27 32 30v31q0 26 32 43" fill="#ffffff1f" />
      <path
        d="M64 32l9 17 20 3-14 14 3 19-18-9-18 9 3-19-14-14 20-3z"
        fill="#914520"
        stroke="#914520"
        strokeWidth="4"
        strokeLinejoin="round"
      />
      <path
        d="M64 29l9 17 20 3-14 14 3 19-18-9-18 9 3-19-14-14 20-3z"
        fill={'url(#' + gold + ')'}
        stroke="#fff1a7"
        strokeWidth="3"
        strokeLinejoin="round"
      />
      <path d="M64 32v24l-15 6-10-11 17-3z" fill="#fff6bb" />
      <path
        d="M101 1q2 12 12 13-10 2-12 13-1-11-12-13 11-2 12-13M25 79q1 10 10 11-9 1-10 11-2-10-10-11 9-1 10-11"
        fill="white"
      />
    </svg>
  )
}
function Prize({ r }) {
  if (r.style === 'shield') return <Crest color={r.color} />
  if (r.style === 'fino')
    return (
      <span className="framed" style={{ '--badge': r.color }}>
        <img src="/fox.webp" alt="" />
      </span>
    )
  if (r.kind === 'scene')
    return (
      <span style={{ '--badge': r.color }} className={'sky ' + r.style}>
        <i />
        <b />
      </span>
    )
  return (
    <span className="ribbon" style={{ '--badge': r.style === 'name' ? r.color : '#cc7907' }}>
      {r.style === 'master' ? <Trophy /> : <Star fill="currentColor" />}
    </span>
  )
}
export function Profile({ data }) {
  const { avatar, title } = equipment(data)
  return (
    <>
      <span className="identity">{avatar ? <Prize r={avatar} /> : <Avatar />}</span>
      {title && <span className={'honor ' + title.style}>{title.title}</span>}
    </>
  )
}
export function PassLink({ go, data }) {
  const s = season(data.days, day().slice(0, 7))
  return (
    <button className="pass-small" onClick={() => go(8)}>
      <Crest color={s.color} />
      <span>
        <b>Saisonpass · Stufe {s.level}</b>
        <progress value={s.points} max={s.next?.target ?? targets.at(-1)} />
        <small>
          {s.next ? s.points + ' / ' + s.next.target + ' Saisonpunkte' : 'Alle sechs Extras verdient'}
        </small>
      </span>
      <ChevronRight size={18} />
    </button>
  )
}
export function Earned({ data, xp, go }) {
  const s = season(data.days, day().slice(0, 7))
  const today = day()
  const first = data.days[today] === xp && day(-1) in data.days
  const unlocked = s.prizes.filter((r) => r.open && r.target > s.points - xp - (first ? 5 : 0))
  if (!unlocked.length) return null
  return (
    <button className="unlocked-prize" onClick={() => go(8)}>
      <Prize r={unlocked.at(-1)} />
      <span>
        <small>Saisonpass · Freigeschaltet</small>
        {unlocked.map((r) => r.title).join(' und ')}
      </span>
      <ChevronRight />
    </button>
  )
}
export function Pass({ data, go, update }) {
  const current = day().slice(0, 7)
  const [choice, choose] = useState(null)
  const months = [
    ...new Set([
      current,
      ...Object.keys(data.days)
        .map((d) => d.slice(0, 7))
        .filter((m) => m < current)
        .sort()
        .reverse(),
    ]),
  ]
  const month = months.includes(choice) ? choice : current
  const s = season(data.days, month),
    now = month === current,
    worn = equipment(data)
  return (
    <div className="stack pass">
      {months.length > 1 && (
        <select value={month} onChange={(e) => choose(e.target.value)} aria-label="Saison wählen">
          {months.map((m) => (
            <option key={m} value={m}>
              {season(data.days, m).label}
              {m === current ? ' · Aktuell' : ''}
            </option>
          ))}
        </select>
      )}
      <div className="season-banner" style={{ '--season': s.color }}>
        <div>
          <small>{s.label}</small>
          <h2>{s.name}</h2>
          <strong>Stufe {s.level} von 6</strong>
        </div>
        <Crest color={s.color} />
        <progress max={targets.at(-1)} value={s.points} />
        <div className="points">
          {s.xp} XP + {s.bonus} Serienbonus = {s.points} Saisonpunkte
        </div>
      </div>
      {Object.keys(worn).length > 0 && (
        <div className="worn-items">
          <Profile data={data} />
          <span>{worn.scene?.title || 'Standard-Lernpfad'}</span>
          <button onClick={() => go(0)}>
            Lernpfad ansehen <ChevronRight size={16} />
          </button>
        </div>
      )}
      <article className="box">
        <h3 className="withicon">
          <Medal />
          Deine Belohnungen
        </h3>
        <p>
          {!s.next
            ? 'Alle sechs Extras gehören dir. Du kannst sie jederzeit neu kombinieren.'
            : now
              ? 'Noch ' +
                (s.next.target - s.points) +
                ' Punkte bis „' +
                s.next.title +
                '“. Verdiente Extras bleiben in deiner Sammlung.'
              : 'Diese Saison ist abgeschlossen. Deine verdienten Extras kannst du weiterhin anlegen.'}
        </p>
        <ol className="prizes">
          {s.prizes.map((r) => {
            const active = worn[r.kind]?.id === r.id
            return (
              <li key={r.id} className={r.open ? 'obtained' : ''}>
                <div className="prize-art">
                  <Prize r={r} />
                </div>
                <div>
                  <small>
                    {r.target} Punkte · {r.type}
                  </small>
                  <strong>{r.title}</strong>
                </div>
                {r.open ? (
                  <button
                    aria-pressed={active}
                    className="wear"
                    aria-label={r.title + (active ? ' ablegen' : ' anlegen')}
                    onClick={() => update({ worn: { ...data.worn, [r.kind]: active ? null : r.id } })}
                  >
                    {active ? (
                      <>
                        <Check size={16} />
                        Ablegen
                      </>
                    ) : (
                      'Anlegen'
                    )}
                  </button>
                ) : (
                  <LockKeyhole size={19} aria-label="Gesperrt" />
                )}
              </li>
            )
          })}
        </ol>
        {now && (
          <button className="primary wide" onClick={() => go(2)}>
            Mit Spielen XP sammeln <ChevronRight size={17} />
          </button>
        )}
      </article>
      <div className="tip">
        <h3 className="withicon">
          <Flame size={20} />
          So zählt deine Serie
        </h3>
        <p>
          Deine XP zählen im Monat, in dem du sie verdienst. An jedem weiteren Lerntag direkt in Folge kommen
          5 Saisonpunkte dazu. Eine Pause kostet dich keine Punkte.
        </p>
        <p>
          Am Monatsersten startet ein neuer kostenloser Pass. Deine gesamten XP bleiben erhalten. Frühere
          Monate mit Lernaktivität kannst du oben auswählen.
        </p>
      </div>
    </div>
  )
}
