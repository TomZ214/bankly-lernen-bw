import React, { useEffect, useId, useState } from 'react'
import { ArrowRight, RotateCcw, Check, X, Sparkles, Trophy } from 'lucide-react'
import { Earned } from './pass'
import { DayGoal } from './reward'
import { day, plural } from './model'
import { makeVault } from './vault-data'
import { Dialog } from './session'
import { useBack } from './back'

function Safe({ open = false, turns = 0 }) {
  const unique = useId()
  const lid = unique + 'lid',
    body = unique + 'body'
  return (
    <svg className={'safe' + (open ? ' unlocked' : '')} viewBox="0 0 165 150" aria-hidden="true">
      <defs>
        <linearGradient id={body} x2=".6" y2="1">
          <stop stopColor="#92c8ff" />
          <stop offset="1" stopColor="#4667c7" />
        </linearGradient>
        <linearGradient id={lid} x2=".3" y2="1">
          <stop stopColor="#8edfff" />
          <stop offset="1" stopColor="#6098ee" />
        </linearGradient>
      </defs>
      <ellipse cx="79" cy="134" rx="63" ry="7" fill="#284696" opacity=".18" />
      <path d="M37 118h22v11q0 5-6 5H43q-6 0-6-5zm66 0h22v11q0 5-6 5h-10q-6 0-6-5z" fill="#2f498c" />
      <rect x="28" y="23" width="115" height="103" rx="17" fill={'url(#' + body + ')'} />
      <rect x="20" y="23" width="108" height="103" rx="17" fill="#4a73cd" stroke="#90cfff" strokeWidth="3" />
      <rect x="29" y="32" width="90" height="85" rx="12" fill="#203969" />
      {[0, 1, 2].map((n) => (
        <g key={n}>
          {Array.from({ length: 3 + n }, (_, i) => (
            <rect
              key={i}
              x={36 + n * 24}
              y={104 - i * 10}
              width="26"
              height="9"
              rx="4"
              fill="#ffb31e"
              stroke="#ffee81"
              strokeWidth="2"
            />
          ))}
        </g>
      ))}
      <g className="door">
        <rect x="32" y="35" width="84" height="79" rx="11" fill={'url(#' + lid + ')'} />
        <path
          d="M38 61V48Q38 41 45 41H88"
          stroke="#c4f6ff"
          strokeWidth="4"
          fill="none"
          strokeLinecap="round"
        />
        <circle cx="74" cy="78" r="27" fill="#436dbe" />
        <circle cx="74" cy="74" r="27" fill="#365497" stroke="#bcefff" strokeWidth="4" />
        <g className="dial" style={{ transform: 'rotate(' + turns * 65 + 'deg)' }}>
          {[0, 60, 120].map((a) => (
            <path
              key={a}
              d="M54 74h40"
              stroke="#ffc137"
              strokeWidth="7"
              strokeLinecap="round"
              transform={'rotate(' + a + ' 74 74)'}
            />
          ))}
          <circle cx="74" cy="74" r="11" fill="#ffb41e" stroke="#ffed99" strokeWidth="4" />
        </g>
      </g>
      <path stroke="#b1d6fe" strokeWidth="8" strokeLinecap="round" d="M30 50v13m0 23v13" />
      <path
        fill="#ffcb46"
        d="M135 1Q137 16 151 18Q137 20 135 35Q133 20 119 18Q133 16 135 1M13 80Q15 90 23 92Q15 94 13 104Q11 94 3 92Q11 90 13 80"
      />
    </svg>
  )
}

export function VaultTeaser({ begin, data, compact = false }) {
  return (
    <article className={'vault-teaser box ' + (compact ? 'mini' : '')}>
      <Safe />
      <h3>Tresor-Challenge</h3>
      <p>
        {compact
          ? '3 Runden · GAP ' + data.gap
          : 'Finde die passenden Paare. Jedes gelöste Rätsel öffnet ein Schloss.'}
      </p>
      <button onClick={() => begin({ vault: true })}>
        {compact ? 'Spielen' : 'Spiel starten'}
        <ArrowRight size={17} />
      </button>
    </article>
  )
}

export function Vault({ data, update, exit, go }) {
  // Another tab may switch it in the meantime.
  const [gap] = useState(data.gap)
  const [rounds, setRounds] = useState(() => makeVault(gap))
  const [index, at] = useState(0),
    [selected, select] = useState(null),
    [hits, hit] = useState([]),
    [errors, miss] = useState(0),
    [combo, chain] = useState(0)
  const [feedback, tell] = useState(null),
    [quit, ask] = useState(false),
    [result, display] = useState(null)
  const round = rounds[index],
    complete = hits.length === 4
  const progress = index * 4 + hits.length
  useBack(true, () => (result ? exit() : ask(true)))
  useEffect(() => {
    function key(e) {
      if (e.key === 'Escape' && !quit && !result) {
        e.preventDefault()
        ask(true)
      }
    }
    window.addEventListener('keydown', key)
    return () => window.removeEventListener('keydown', key)
  }, [quit, result])
  function choose(side, id) {
    if (hits.includes(id)) return
    if (!selected || side === selected.side) {
      select(selected?.id === id ? null : { side, id })
      tell(null)
      return
    }
    const matched = id === selected.id
    select(null)
    tell({ matched, left: side === 0 ? id : selected.id, right: side === 1 ? id : selected.id })
    if (!matched) {
      chain(0)
      miss(errors + 1)
      return
    }
    chain(combo + 1)
    hit([...hits, id])
    if (progress === 11) {
      const xp = 12 + Math.max(0, 12 - errors)
      const now = day()
      const record = data.vault[gap]
      update({
        days: { ...data.days, [now]: (data.days[now] || 0) + xp },
        vault: {
          ...data.vault,
          [gap]: { count: (record?.count || 0) + 1, best: Math.min(record?.best ?? Infinity, errors) },
        },
      })
      display({ xp, best: !record || errors < record.best })
      window.scrollTo(0, 0)
    }
  }
  function advance() {
    if (result) {
      setRounds(makeVault(gap))
      miss(0)
      chain(0)
      display(null)
      at(0)
    } else at(index + 1)
    hit([])
    tell(null)
    select(null)
    window.scrollTo(0, 0)
  }
  if (result)
    return (
      <main className="session vault">
        <div className="center finish">
          <Safe open />
          <h1>Tresor geöffnet!</h1>
          <h3>12 Paare · {errors === 0 ? 'Fehlerfrei' : plural(errors, 'Fehlversuch', 'Fehlversuche')}</h3>
          {result.best && (
            <b className="newbest">
              <Trophy size={18} />
              Persönlicher Rekord in GAP {gap}
            </b>
          )}
          <b className="xp">
            <Sparkles size={20} />+{result.xp} XP
          </b>
          <DayGoal data={data} xp={result.xp} />
          <Earned {...{ data, xp: result.xp, go }} />
          <div className="actions">
            <button className="primary" onClick={exit}>
              Fertig <ArrowRight size={18} />
            </button>
            <button className="secondary" onClick={advance}>
              <RotateCcw size={17} />
              Neue Runde
            </button>
          </div>
        </div>
        <h2>Deine Rechenwege</h2>
        <div className="stack">
          {round.chosen.map(([q, a, reason]) => (
            <article className="box" key={q}>
              <strong>{q}</strong>
              <p>{reason}</p>
            </article>
          ))}
        </div>
      </main>
    )
  function tile(side, id) {
    const active = selected?.side === side && selected.id === id
    const correct = hits.includes(id)
    const error = feedback && !feedback.matched && id === (side ? feedback.right : feedback.left)
    return (
      <button
        key={side + '-' + id}
        aria-pressed={active}
        disabled={correct}
        className={'tile ' + (correct ? 'paired' : active ? 'chosen' : error ? 'unpaired' : '')}
        onClick={() => choose(side, id)}
      >
        {correct && <Check size={18} />}
        {round.chosen[id][side]}
      </button>
    )
  }
  return (
    <main className="session vault">
      <div className="sessionbar">
        <button className="iconbtn" aria-label="Spiel verlassen" onClick={() => ask(true)}>
          <X />
        </button>
        <progress value={progress} max={12} />
        <b>{progress} / 12</b>
      </div>
      <div className="vault-header">
        <Safe turns={progress} open={complete} />
        <div>
          <small className="eyebrow">
            GAP {gap} · Schloss {index + 1} von 3
          </small>
          <h2>{round.title}</h2>
          <p>Wähle je eine passende Karte links und rechts.</p>
        </div>
      </div>
      <div className={'match-msg ' + (feedback && !feedback.matched ? 'bad' : '')} role="status">
        {complete
          ? 'Schloss offen!'
          : feedback
            ? feedback.matched
              ? combo > 1
                ? combo + ' Treffer in Folge!'
                : 'Richtig kombiniert!'
              : 'Das passt noch nicht. Versuch es erneut.'
            : selected
              ? 'Jetzt die andere Seite wählen.'
              : '12 Paare für bis zu 24 XP · ohne Zeitdruck'}
      </div>
      <div className="board">
        {round.order.map((id, i) => (
          <React.Fragment key={i}>
            {tile(0, i)}
            {tile(1, id)}
          </React.Fragment>
        ))}
      </div>
      {complete && (
        <button className="primary wide" onClick={advance}>
          Zum nächsten Schloss
          <ArrowRight size={18} />
        </button>
      )}
      {quit && (
        <Dialog close={() => ask(false)}>
          <h2 id="dialogtitle">Spiel verlassen?</h2>
          <p>Du erhältst deine XP, sobald alle drei Schlösser offen sind.</p>
          <button className="primary wide" onClick={() => ask(false)}>
            Weiterspielen
          </button>
          <button className="secondary wide" onClick={exit}>
            Spiel beenden
          </button>
        </Dialog>
      )}
    </main>
  )
}
