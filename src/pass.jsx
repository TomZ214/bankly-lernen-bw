import React, { useState, useId } from 'react'
import {
  Check,
  ChevronRight,
  LockKeyhole,
  Star,
  Flame,
  Trophy,
  Eye,
  Sparkles,
  PartyPopper,
  ChevronDown,
  Gamepad2,
  Coins,
} from 'lucide-react'
import { day, plural } from './model'
import { canRun, runTarget, season, equipment, targets, bonusAmount, claimBonus } from './season'
import { Avatar, Scenery, RewardSky } from './art'
import { CaseReward } from './month-case.jsx'
import { Dialog } from './session'
import { FinoPortrait } from './outfits'
import { Cheer } from './reward'
import { arrive, interactive, panorama, reducedMotion } from './motion'

const shieldShape = 'M64 6Q81 18 105 22V60Q105 94 64 115Q23 94 23 60V22Q47 18 64 6Z'
export function Crest({ color }) {
  const gold = useId(),
    fill = useId(),
    shield = useId()
  return (
    <svg className="crest" viewBox="0 0 128 122" aria-hidden="true">
      <defs>
        <clipPath id={shield}>
          <path d={shieldShape} />
        </clipPath>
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
        <path d={shieldShape} strokeWidth="3" />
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
      <g clipPath={'url(#' + shield + ')'}>
        <path
          className="crest-sheen"
          d="M-59 0h18l-44 122h-18zm23 0h6l-44 122h-6z"
          fill="#fff"
          opacity=".58"
        />
      </g>
      <path
        className="crest-glints"
        d="M101 1q2 12 12 13-10 2-12 13-1-11-12-13 11-2 12-13M25 79q1 10 10 11-9 1-10 11-2-10-10-11 9-1 10-11"
        fill="white"
      />
    </svg>
  )
}
function Prize({ r }) {
  if (r.style === 'space')
    return (
      <span className="space-fox" style={{ '--badge': r.color }}>
        <FinoPortrait avatar={r} />
        <Sparkles size={16} />
      </span>
    )
  if (r.style === 'burst' || r.style === 'trail')
    return (
      <span
        className={'special-prize ' + (r.style === 'burst' ? 'burst' : 'stars')}
        style={{ '--badge': r.color }}
      >
        {r.style === 'burst' ? <PartyPopper /> : <Sparkles />}
      </span>
    )
  if (r.style === 'shield') return <Crest color={r.color} />
  if (r.style === 'fino')
    return (
      <span className="framed" style={{ '--badge': r.color }}>
        <FinoPortrait avatar={r} />
      </span>
    )
  if (r.kind === 'scene')
    return (
      <span style={{ '--badge': r.color }} className={'sky ' + r.style}>
        <RewardSky scene={r} thumbnail />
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
// Keep the scale identical on Start, the sidebar and the pass, even just after a level-up.
export function SeasonProgress({ points, next }) {
  const max = next?.target ?? targets.at(-1)
  return (
    <progress
      aria-label="Saisonfortschritt"
      aria-valuetext={next ? points + ' von ' + max + ' Saisonpunkten' : 'Alle sechs Stufen geschafft'}
      value={Math.min(points, max)}
      max={max}
    />
  )
}

export function PassLink({ go, data }) {
  const s = season(data.days, day().slice(0, 7))
  return (
    <button className="pass-small" onClick={() => go(8)}>
      <Crest color={s.color} />
      <span>
        <b>Saisonpass · Stufe {s.level}</b>
        <SeasonProgress points={s.points} next={s.next} />
        <small>
          {s.next ? s.points + ' / ' + s.next.target + ' Saisonpunkte' : 'Alle sechs Stufen geschafft'}
        </small>
      </span>
      <ChevronRight size={18} />
    </button>
  )
}
export const RewardContext = React.createContext({ prior: {} })
function StarShower({ reward, preview = false }) {
  return (
    <div aria-hidden="true" className={'star-shower' + (preview ? ' sample-shower' : '')}>
      {Array.from({ length: 26 }, (_, i) => (
        <Star
          key={i}
          size={10 + (i % 4) * 4}
          color={['#ffc337', reward.color, '#47dfc6', '#ffa56e'][i % 4]}
          fill="currentColor"
          style={{
            left: ((i * 37) % 98) + '%',
            top: ((i * 23) % 80) + '%',
            animationDelay: (i % 7) * 0.085 + 's',
          }}
        />
      ))}
    </div>
  )
}
function useUnlocks(data) {
  const { prior, update } = React.useContext(RewardContext)
  const month = day().slice(0, 7)
  const previous = season(prior, month)
  const unlocked = season(data.days, month).rewards.filter((r, i) => r.open && !previous.rewards[i].open)
  const firstRun = unlocked.some((r) => r.target === runTarget) && !canRun({ ...data, days: prior }, month)
  return { unlocked, firstRun, update }
}

export function SeasonCheer({ data, win }) {
  const { unlocked, firstRun } = useUnlocks(data)
  const outfit = unlocked.find((r) => r.kind === 'avatar')
  const master = unlocked.find((r) => r.style === 'master')
  const art = firstRun ? (
    <img className="run-unlocked" src="/fino-run.svg" alt="" />
  ) : (
    (outfit || master) && (
      <span className="prize-display" style={{ '--badge': (master || outfit).color }}>
        <FinoPortrait avatar={outfit || equipment(data).avatar} title={master} />
      </span>
    )
  )
  return <Cheer win={win} prize={art} />
}

function toggleReward(data, r, update) {
  if (!r.open) return
  const worn = data.worn[r.kind] === r.id
  update({ worn: { ...data.worn, [r.kind]: worn ? null : r.id } })
}

export function Earned({ data, xp, go }) {
  const { unlocked, firstRun, update } = useUnlocks(data)
  const { celebration } = equipment(data)
  return (
    <>
      {xp > 0 && celebration && <StarShower reward={celebration} />}
      {unlocked.length > 0 && (
        <div className="prize-unlock">
          <button
            className="unlocked-prize"
            onClick={() => go(8, !firstRun && unlocked.every((r) => r.task) ? 1 : 0)}
          >
            {firstRun ? <Gamepad2 /> : <Prize r={unlocked.at(-1)} />}
            <span>
              <small>Saisonpass · Freigeschaltet</small>
              {firstRun && <strong>Fino Run dauerhaft freigeschaltet! </strong>}
              {unlocked.map((r) => r.title + (r.target === runTarget ? ' + Monatsfall' : '')).join(' und ')}
            </span>
            <ChevronRight />
          </button>
          {unlocked.map((r) => {
            const on = data.worn[r.kind] === r.id
            return (
              <div className="unlock-actions" key={r.id}>
                <button
                  aria-pressed={on}
                  aria-label={r.title + (on ? ' ablegen' : ' anlegen')}
                  onClick={() => toggleReward(data, r, update)}
                >
                  {on ? (
                    <>
                      <Check size={17} /> Angelegt
                    </>
                  ) : (
                    <>
                      <Sparkles size={16} /> Anlegen
                    </>
                  )}
                  {unlocked.length > 1 && <span> · {r.title}</span>}
                </button>
                <RewardActions r={r} data={data} update={update} />
              </div>
            )
          })}
        </div>
      )}
    </>
  )
}

export function SeasonArt({ color }) {
  return (
    <div className="season-art" aria-hidden="true">
      <svg viewBox="0 0 640 240" preserveAspectRatio="xMaxYMid slice">
        <path
          className="aurora"
          d="M75 143Q338 62 418 72T676 -35L663 76Q484 75 440 97T75 143"
          fill="#6ffffd"
          opacity=".14"
        />
        <path
          className="aurora"
          d="M178 108Q386 132 470 89T703 8L698 52Q517 62 483 100T178 108"
          fill="#cefff4"
          opacity=".18"
        />
        <path
          d="M-20 177 92 141 146 159 257 104 304 136 334 120 430 171 488 152 589 101 670 135V254H-5"
          fill="#182652"
          opacity=".5"
        />
        <path d="m0 188 214-45 67 18 98-30 71 33 70-32 25 8 68-22 40 8v126H0" fill="#15234a" opacity=".83" />
        <g stroke="white" strokeWidth="1.25" fill="none" opacity=".65">
          <path d="M375 24l23 24 30-10 14 26M530 69l32-32 38 16 22-21" />
          <path d="m263 79 74-46m113 69 36-25m66-50 24-16" strokeLinecap="round" />
        </g>
        {[
          [375, 24],
          [398, 48],
          [428, 38],
          [442, 64],
          [530, 69],
          [562, 37],
          [600, 53],
          [622, 32],
          [349, 80],
          [225, 36],
          [480, 25],
          [195, 87],
          [306, 19],
          [576, 93],
          [251, 57],
          [449, 114],
          [326, 111],
          [419, 91],
          [375, 103],
          [253, 90],
        ].map(([x, y], i) => (
          <path
            key={i}
            transform={'translate(' + x + ' ' + y + ') scale(' + (i % 3 === 0 ? 1 : 0.5) + ')'}
            d="M0-7Q.9-.9 6 0Q.9.9 0 7Q-.9.9-6 0Q-.9-.9 0-7"
            fill={i % 3 ? '#fff' : '#ffe587'}
          />
        ))}
      </svg>
      <Crest color={color} />
    </div>
  )
}
function Sample({ r, data }) {
  const title = r.kind === 'title' ? r : equipment(data).title
  const avatar = r.kind === 'avatar' ? r : equipment(data).avatar
  if (r.kind === 'scene')
    return (
      <div className={'hero prize-scene ' + r.style} style={{ '--badge': r.color }}>
        <Scenery scene={r} />
        <span className="fox">
          <FinoPortrait avatar={avatar} title={title} />
        </span>
        <h2>Dein Lernpfad</h2>
      </div>
    )
  if (r.kind === 'trail')
    return (
      <div className="showcase">
        <svg viewBox="0 0 300 130" width="100%" height="140" aria-hidden="true">
          <path
            d="M54 90C102 -7 193 142 246 39"
            stroke={r.color}
            strokeWidth="7"
            strokeDasharray="3 13"
            strokeLinecap="round"
            fill="none"
          />
          {[
            [54, 90],
            [246, 39],
          ].map(([x, y]) => (
            <g key={x}>
              <circle cx={x} cy={y + 4} r="29" fill="#008b73" />
              <circle cx={x} cy={y} r="29" fill="#00b892" />
              <Check x={x - 14} y={y - 14} width={28} height={28} color="white" strokeWidth={4} />
            </g>
          ))}
          <Star x="137" y="52" width="26" height="26" color={r.color} fill="#ffda54" />
        </svg>
      </div>
    )
  return (
    <div className="showcase">
      {r.kind === 'celebration' ? (
        <>
          <StarShower reward={r} preview />
          <Trophy size={64} color="#f4a91d" fill="#ffdf72" />
          <strong>Runde geschafft!</strong>
        </>
      ) : (
        <>
          <FinoPortrait avatar={avatar} title={title} />
          {title && <strong className={'honor ' + title.style}>{title.title}</strong>}
        </>
      )}
    </div>
  )
}
function condition(r, s) {
  return r.task
    ? r.task + ' (' + r.amount + '/' + r.goal + ' ' + r.unit + ')'
    : 'Noch ' + plural(r.target - s.points, 'Saisonpunkt', 'Saisonpunkte') + ' bis zur Freischaltung.'
}
function TierRail({ levels, active }) {
  const jump = (i) => {
    const item = document.getElementById('tier-' + i)
    if (!item) return
    item.focus({ preventScroll: true })
    item.scrollIntoView({ block: 'center', behavior: reducedMotion.matches ? 'instant' : 'smooth' })
  }
  return (
    <ol className="tier-rail" aria-label="Zu einer Stufe springen">
      {levels.map((level, i) => (
        <li className={i < active ? 'rail-earned' : i === active ? 'rail-next' : ''} key={level.id}>
          <button
            type="button"
            aria-label={`Stufe ${i + 1}, ${level.target} Punkte, ${level.title}${i < active ? ', erreicht' : ''}`}
            aria-current={i === active ? 'step' : undefined}
            onClick={() => jump(i)}
          >
            <span>{i < active ? <Check strokeWidth={3} size={17} /> : i + 1}</span>
            <small>{level.target}</small>
          </button>
        </li>
      ))}
    </ol>
  )
}

function RewardActions({ data, r, update }) {
  const amount = bonusAmount(r.id)
  if (!amount) return null
  const received = data.runner?.bonuses?.includes(r.id)
  return (
    <div className="tier-bonus" aria-live="polite">
      {received ? (
        <span>
          <Check size={16} /> {amount.toLocaleString('de-DE')} Münzen erhalten
        </span>
      ) : (
        <button type="button" onClick={() => update({ runner: claimBonus(data, r.id) })}>
          <Coins size={18} />
          {amount.toLocaleString('de-DE')} Münzen abholen
        </button>
      )}
    </div>
  )
}

function Wallet({ collection, data, update, begin }) {
  const claimed = new Set(data.runner.bonuses)
  const pending = collection.filter((r) => bonusAmount(r.id) && !claimed.has(r.id))
  const total = pending.reduce((sum, r) => sum + bonusAmount(r.id), 0)
  return (
    <div className="season-wallet">
      <span aria-live="polite">
        <Coins size={19} />
        {data.runner.coins === 1 ? '1 Münze' : (data.runner.coins || 0).toLocaleString('de-DE') + ' Münzen'}
      </span>
      <button onClick={() => begin({ game: 'run', wardrobe: true })}>
        Kleiderschrank <ChevronRight size={17} />
      </button>
      {total > 0 && (
        <button
          className="collect-all"
          onClick={() =>
            update({
              runner: pending.reduce(
                (runner, r) => claimBonus({ days: data.days, runner }, r.id),
                data.runner,
              ),
            })
          }
        >
          {total.toLocaleString('de-DE')} Münzen abholen
        </button>
      )}
    </div>
  )
}

function RunTicket({ points, unlocked, begin, quick }) {
  return (
    <button className="run-ticket" onClick={unlocked ? () => begin({ game: 'run' }) : quick}>
      <img src="/fino-run.svg" alt="" />
      <span>
        <small>
          <Gamepad2 size={17} /> {unlocked ? 'Dauerhaft freigeschaltet' : 'Fino Run · Stufe 2'}
        </small>
        <strong>
          {unlocked ? 'Fino Run starten' : 'Noch ' + plural(runTarget - points, 'Punkt', 'Punkte')}
        </strong>
        {!unlocked && <span>5 Fragen üben · bis 25 XP</span>}
      </span>
      <ChevronRight size={20} />
    </button>
  )
}

function benefit(r) {
  switch (r.style) {
    case 'fino': {
      const m = Number(r.month.slice(5, 7))
      const hat = m < 3 || m === 12 ? 'Wintermütze' : m < 6 ? 'Cap' : m < 9 ? 'Sonnenblende' : 'Entdeckerhut'
      return hat + ' und Halstuch für Fino auf der Startseite und im Lernpfad.'
    }
    case 'shield':
      return 'Fino trägt eine Fliegerbrille. Dein Profil bekommt das Wappen.'
    case 'space':
      return 'Fino trägt einen Weltraumhelm auf der Startseite und im Lernpfad.'
    case 'name':
      return 'Dein Profiltitel. Dazu kommen Fino Run und der Monatsfall.'
    case 'day':
      return 'Heißluftballons über Startseite und Lernpfad.'
    case 'night':
      return 'Polarlichter über Startseite und Lernpfad.'
    case 'master':
      return 'Goldtitel im Profil, Krone und goldene Bankkarte für Fino.'
    case 'trail':
      return 'Folg der Sternenspur von Lektion zu Lektion.'
    case 'burst':
      return 'Ein Sternenregen feiert deine verdienten XP.'
  }
}

function TierArt({ r }) {
  if (r.style === 'name') return <img className="ticket-picture" src="/fino-run.svg" alt="" />
  if (r.kind === 'avatar' || r.style === 'master')
    return (
      <>
        <FinoPortrait
          avatar={r.kind === 'avatar' ? r : undefined}
          title={r.style === 'master' ? r : undefined}
        />
        {r.style === 'shield' && <Crest color={r.color} />}
      </>
    )
  return <Prize r={r} />
}

function PrizeCard({ r, i, panel, selected, next, peek, equip, data, update }) {
  const coins = bonusAmount(r.id)
  return (
    <li
      ref={arrive}
      id={panel === 0 ? 'tier-' + i : undefined}
      tabIndex={panel === 0 ? -1 : undefined}
      className={r.open ? 'obtained' : next ? 'up-next' : ''}
      style={{ '--badge': r.color }}
    >
      <div className="tier-header">
        <span>
          {panel === 2
            ? season(data.days, r.month).label
            : r.target
              ? 'Stufe ' + (i + 1) + ' · ' + r.target + ' Punkte'
              : 'Mission ' + (i + 1)}
        </span>
        {selected ? (
          <b>
            <Check />
            Angelegt
          </b>
        ) : r.open ? (
          <b>
            <Check />
            Verdient
          </b>
        ) : next ? (
          <b>Als Nächstes</b>
        ) : (
          <LockKeyhole size={15} aria-label="Gesperrt" />
        )}
      </div>
      <button className="try-prize" aria-label={r.title + ' ansehen'} onClick={() => peek(r)}>
        <span className={'prize-art art-' + r.style} aria-hidden="true">
          <TierArt r={r} />
        </span>
        <span className="prize-label">
          <strong>{r.title}</strong>
          <small>{benefit(r)}</small>
          <span>
            <Eye size={14} />
            Vorschau
          </span>
        </span>
      </button>
      {panel === 1 && (
        <div className="mission">
          <span>{r.task}</span>
          <b>
            {r.amount}/{r.goal} {r.unit}
          </b>
          <progress aria-label={r.task} max={r.goal} value={r.amount} />
        </div>
      )}
      {r.open ? (
        <div className="tier-actions">
          <button
            aria-pressed={selected}
            className="wear"
            aria-label={r.title + (selected ? ' ablegen' : ' anlegen')}
            onClick={() => equip(r)}
          >
            {selected ? 'Ablegen' : 'Anlegen'}
          </button>
          <RewardActions r={r} data={data} update={update} />
        </div>
      ) : (
        coins > 0 && (
          <span className="coin-preview">
            <Coins size={18} />+ {coins.toLocaleString('de-DE')} Münzen für Fino Run
          </span>
        )
      )}
    </li>
  )
}

export function Pass({ data, go, update, passPanel, begin, quick }) {
  const current = day().slice(0, 7)
  const [choice, choose] = useState(null),
    [panel, switchTo] = useState(passPanel),
    [preview, peek] = useState(null)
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
  const collection = months.flatMap((m) => season(data.days, m).rewards.filter((r) => r.open))
  const items = [s.prizes, s.missions, collection][panel]
  const active = (r) => worn[r.kind]?.id === r.id
  const equip = (r) => {
    toggleReward(data, r, update)
    peek(null)
  }
  const next = s.next
  const remaining =
    new Date(new Date().getFullYear(), new Date().getMonth() + 1, 0).getDate() - new Date().getDate()
  const missionCount = s.missions.filter((r) => r.open).length
  const unlocked = canRun(data, current)
  return (
    <div className="stack pass" style={{ '--season': s.color }}>
      <div className="season-banner" ref={panorama} {...interactive}>
        <SeasonArt color={s.color} />
        <div className="season-model">
          <FinoPortrait
            avatar={panel === 2 ? worn.avatar : worn.avatar?.month === month ? worn.avatar : s.prizes[0]}
            title={
              panel === 2 || worn.title?.month === month ? worn.title : s.level === 6 ? s.prizes[5] : null
            }
          />
        </div>
        <div className="season-intro">
          <small>{panel === 2 ? 'Deine Sammlung' : s.label}</small>
          <h2>{panel === 2 ? 'Dein Fino' : s.name}</h2>
          {panel === 2 ? (
            <span className="level-chip">{worn.title?.title || 'Fino · Bankly'}</span>
          ) : (
            <span className="level-chip">
              <Star size={15} fill="currentColor" />
              Stufe {s.level} von 6
            </span>
          )}
        </div>
        <div className="season-score">
          {panel === 2 ? (
            unlocked ? (
              <Wallet {...{ collection, data, update, begin }} />
            ) : (
              <strong>Fino Run und Kleiderschrank ab Stufe 2</strong>
            )
          ) : (
            <>
              <div className="between">
                <strong>{s.points}{next && ' / ' + next.target} Saisonpunkte</strong>
                <span>
                  {!now
                    ? 'Beendet'
                    : remaining === 0
                      ? 'Letzter Tag'
                      : 'Noch ' + remaining + (remaining === 1 ? ' Tag' : ' Tage')}
                </span>
              </div>
              <SeasonProgress points={s.points} next={next} />
              {s.bonus > 0 && (
                <div className="points">
                  {s.xp} XP + {s.bonus} Serienbonus
                </div>
              )}
              {panel === 0 && <TierRail active={s.level} levels={s.prizes} />}
            </>
          )}
        </div>
      </div>
      {now && panel === 0 && <RunTicket points={s.points} {...{ unlocked, begin, quick }} />}
      {months.length > 1 && panel !== 2 && (
        <label className="season-choice">
          Saison
          <select value={month} onChange={(e) => choose(e.target.value)} aria-label="Saison wählen">
            {months.map((m) => (
              <option key={m} value={m}>
                {season(data.days, m).label}
                {m === current ? ' · Aktuell' : ''}
              </option>
            ))}
          </select>
          <ChevronDown size={17} />
        </label>
      )}
      <div className="season-tabs" role="group" aria-label="Saisonpass anzeigen">
        {['Stufen', 'Missionen', 'Sammlung'].map((name, i) => (
          <button key={i} onClick={() => switchTo(i)} aria-pressed={i === panel}>
            {name}
          </button>
        ))}
      </div>
      <article className="box reward-box">
        {panel === 0 && (
          <>
            <h3>
              {!now
                ? 'Saison beendet'
                : next
                  ? 'Noch ' +
                    plural(next.target - s.points, 'Punkt', 'Punkte') +
                    ' bis Stufe ' +
                    (s.level + 1)
                  : 'Alle sechs Stufen geschafft!'}
            </h3>
            {now && next ? (
              <button className="next-preview" aria-haspopup="dialog" onClick={() => peek(next)}>
                <Eye size={16} aria-hidden="true" />
                <span>Vorschau · {next.title}</span>
                <ChevronRight size={17} aria-hidden="true" />
              </button>
            ) : (
              <p>{!now
                ? 'Deine verdienten Extras bleiben in der Sammlung.'
                : missionCount < 3
                  ? 'Sieh bei den Missionen nach, welche Extras dich noch erwarten.'
                  : 'Auch alle drei Missionen sind geschafft. Am Monatsersten startet der nächste Pass.'}
              </p>
            )}
          </>
        )}
        {panel === 1 && (
          <>
            <h3>{missionCount} von 3 Missionen geschafft</h3>
            <p>
              Jede Mission schaltet ein eigenes Extra frei. Die Lerntage müssen nicht direkt
              aufeinanderfolgen.
            </p>
          </>
        )}
        {panel === 2 && (
          <>
            <h3>Deine Sammlung · {items.length}</h3>
            <p>
              {items.length
                ? 'Kombiniere Outfits, Titel und Landschaften aus allen Monaten. Deinen Look siehst du auf der Startseite und im Lernpfad.'
                : 'Hier landen deine verdienten Extras aus allen Monaten. Für die erste Stufe brauchst du 20 Saisonpunkte.'}
            </p>
          </>
        )}
        <ol className="prizes">
          {items.map((r, i) => (
            <PrizeCard
              key={r.id}
              {...{ r, i, panel, data, update, equip, peek }}
              selected={active(r)}
              next={panel === 0 && r === next && now}
            />
          ))}
        </ol>
        {panel === 0 && <CaseReward key={month} month={month} season={s} {...{ data, update, go }} />}
        {now && panel !== 2 ? (
          <button className="primary wide" onClick={() => go(2, 'games')}>
            Mit Spielen XP sammeln <ChevronRight size={17} />
          </button>
        ) : (
          <button className="secondary wide" onClick={() => go(0)}>
            Lernpfad ansehen <ChevronRight size={17} />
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
          Am Monatsersten startet ein neuer kostenloser Pass. Deine gesamten XP und verdienten Extras bleiben
          erhalten.
        </p>
      </div>
      {preview && (
        <Dialog close={() => peek(null)}>
          <h2 id="dialogtitle">{preview.title}</h2>
          <p>
            {preview.type} · {season(data.days, preview.month).label}
          </p>
          <Sample r={preview} data={data} />
          {preview.kind !== 'celebration' && <p>{benefit(preview)}</p>}
          {bonusAmount(preview.id) > 0 && (
            <p>
              Zusätzlich erhältst du {bonusAmount(preview.id).toLocaleString('de-DE')} Münzen für den
              Kleiderschrank in Fino Run.
            </p>
          )}
          {preview.kind === 'celebration' && (
            <p>
              Sterne nach einer Runde mit XP. Bei reduzierter Bewegung bleiben sie in der Vorschau stehen und
              erscheinen im Spiel nicht.
            </p>
          )}
          {preview.open ? (
            <button className="primary wide" onClick={() => equip(preview)}>
              {active(preview) ? 'Ablegen' : 'Anlegen'}
            </button>
          ) : (
            <p>{now ? condition(preview, s) : 'Die Saison ist beendet.'}</p>
          )}
          <button className="secondary wide" onClick={() => peek(null)}>
            Zurück
          </button>
        </Dialog>
      )}
    </div>
  )
}
