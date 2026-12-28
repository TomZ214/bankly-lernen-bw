import React, { lazy, Suspense, useEffect, useState } from 'react'
import { canRun, runTarget, season } from './season'
import { Check, ArrowRight, ChevronRight, RotateCcw, ReceiptText, X, Undo2 } from 'lucide-react'
import { Counter, CounterCard } from './counter.jsx'
import { Inbox, InboxCard } from './office'
import { Ledger, LedgerCard } from './ledger.jsx'
import { GateLink } from './gate-review'
import { gameRounds } from './games'
import { day, plural } from './model'
import { Dialog } from './session'
import { useBack } from './back'
import { parseInput } from './advanced'
import { Fino } from './fino'
import { Earned } from './pass'
import { Cheer, DayGoal } from './reward'
import { arrive } from './motion'

// If the code of the game cannot be loaded, only the game is missing and not the whole app.
const Run = lazy(() => import('./run.jsx').catch(() => ({ default: RunMissing })))
function RunWait({ exit, children }) {
  useBack(true, exit)
  useEffect(() => {
    const press = (e) => e.key === 'Escape' && exit()
    addEventListener('keydown', press)
    return () => removeEventListener('keydown', press)
  })
  return (
    <main className="run-wait">
      {children || <strong role="status">Fino schnürt die Schuhe …</strong>}
      <button className="secondary" onClick={() => exit()}>
        <X size={18} /> Zurück
      </button>
    </main>
  )
}
const RunMissing = ({ exit }) => (
  <RunWait exit={exit}>
    <strong role="alert">Das Spiel lädt nicht</strong>
    <p>Prüfe deine Internetverbindung und lade die Seite neu. Die übrigen Spiele laufen weiter.</p>
  </RunWait>
)
const names = { check: 'Beleg-Detektiv', order: 'Ablauf-Puzzle' }
function Art({ detect }) {
  return (
    <svg className="game-art" viewBox="0 0 124 105" aria-hidden="true">
      {detect ? (
        <g transform="rotate(-9 64 58)">
          <path
            d="M22 18Q22 9 31 9H91V92l-9-5-8 5-9-5-9 5-9-5-9 5-9-5-7 5Z"
            fill="#ecaa3b"
            stroke="#dc7c23"
            strokeWidth="4"
            strokeLinejoin="round"
          />
          <path d="M22 16Q22 7 31 7H91V86l-9-5-8 5-9-5-9 5-9-5-9 5-9-5-7 5Z" fill="#fffdf3" />
          <path
            d="M35 21h18m12 0h12M35 35h9m11 0h22M35 49h32M35 63h22"
            stroke="#ffad3d"
            strokeWidth="6"
            strokeLinecap="round"
          />
          <path d="M90 73l17 22" stroke="#233f70" strokeWidth="14" strokeLinecap="round" />
          <circle cx="79" cy="58" r="25" fill="#abf5ff" fillOpacity=".87" stroke="#3b629a" strokeWidth="8" />
          <path d="M65 55q2-9 11-11" stroke="#fff" strokeWidth="6" strokeLinecap="round" fill="none" />
          <path d="M76 55l9 9m-9 0 9-9" stroke="#c34a3d" strokeWidth="4" strokeLinecap="round" />
        </g>
      ) : (
        <g transform="rotate(8 60 50)">
          {[0, 1, 2].map((n) => (
            <g key={n} transform={'translate(' + (n === 1 ? 25 : 10) + ' ' + (5 + n * 32) + ')'}>
              <rect width="82" height="25" y="4" rx="8" fill="#4639a4" />
              <rect width="82" height="25" rx="8" fill={['#ae96ff', '#fff', '#8766e1'][n]} />
              <circle cx="14" cy="12.5" r="6" fill={n === 1 ? '#52dabb' : '#fff'} />
              <path
                d="M29 12h38"
                stroke={n === 1 ? '#4864c1' : '#fff'}
                strokeWidth="5"
                strokeLinecap="round"
              />
            </g>
          ))}
          <path
            d="M12 35v24m-7-8 7 8 7-8M102 32V9m-7 9 7-9 7 9"
            fill="none"
            stroke="#9070ec"
            strokeWidth="5"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </g>
      )}
    </svg>
  )
}

export function Games({ begin, data, setModal }) {
  const month = day().slice(0, 7)
  const unlocked = canRun(data, month)
  const points = unlocked ? 0 : season(data.days, month).points
  return (
    <div className="game-grid">
      {unlocked && Object.values(data.flash).includes(0) && <GateLink setModal={setModal} />}
      <button className="run-promo" onClick={() => begin({ game: 'run' })}>
        <span>
          <small>{unlocked ? '3D-Laufspiel' : 'Saisonpass · Stufe 2'}</small>
          <strong>Fino Run</strong>
          <span>
            {unlocked
              ? 'Lauf durch Baden-Württemberg und nimm das Tor mit der richtigen Antwort.'
              : 'Noch ' + plural(runTarget - points, 'Saisonpunkt', 'Saisonpunkte') + ' und das Spiel gehört dir dauerhaft.'}
          </span>
          {!unlocked && <progress aria-label="Fino Run freischalten" max={runTarget} value={points} />}
          <b>
            {unlocked ? 'Loslaufen' : 'Zum Saisonpass'} <ArrowRight size={17} />
          </b>
          <em>
            {!unlocked
              ? points + ' / ' + runTarget + ' Saisonpunkte'
              : data.arcade['run-' + data.gap]
              ? 'Rekord ' + (data.runner.best || 0).toLocaleString('de-DE') + ' Münzen'
              : '12 Tore · bis 15 XP'}
          </em>
        </span>
        <img src="/lauf/karte.webp" alt="" />
      </button>
      <LedgerCard begin={begin} data={data} />
      {Object.entries(names).map(([id, name]) => {
        const record = data.arcade[id + '-' + data.gap]
        return (
          <button key={id} ref={arrive} className={'game-card ' + id} onClick={() => begin({ game: id })}>
            <Art detect={id === 'check'} />
            <strong>{name}</strong>
            <span>
              {id === 'check'
                ? 'Finde den Fehler und berichtige den Betrag.'
                : 'Bring vier Schritte in die richtige Reihenfolge.'}
            </span>
            <b>
              Spielen <ArrowRight size={17} />
            </b>
            <small>{record ? 'Rekord ' + record.best + ' / 15 XP' : '3 Runden · bis 15 XP'}</small>
          </button>
        )
      })}
      <InboxCard begin={begin} data={data} />
      <CounterCard begin={begin} data={data} />
    </div>
  )
}

export function Game(props) {
  if (props.session.game === 'ledger') return <Ledger {...props} />
  if (props.session.game === 'counter') return <Counter {...props} />
  if (props.session.game === 'inbox') return <Inbox {...props} />
  if (props.session.game === 'run')
    return (
      <Suspense fallback={<RunWait exit={props.exit} />}>
        <Run {...props} />
      </Suspense>
    )
  return <Puzzle {...props} />
}

function Puzzle({ session, data, update, exit, go }) {
  const { game } = session,
    detect = game === 'check'
  // Another tab may switch it in the meantime.
  const [gap] = useState(data.gap)
  const [rounds, setRounds] = useState(() => gameRounds(gap, game))
  const [index, at] = useState(0),
    [chosen, pick] = useState([]),
    [input, enter] = useState('')
  const [quit, ask] = useState(false),
    [points, mark] = useState(null),
    [total, add] = useState(0)
  const r = rounds[index],
    checked = points !== null,
    finished = !r,
    record = game + '-' + gap
  const number = parseInput(input, '€')
  const ready = detect ? chosen.length === 1 && number !== null : chosen.length === 4
  useBack(true, () => (finished ? exit() : ask(true)))
  useEffect(() => {
    function escape(e) {
      if (e.key === 'Escape' && !finished && !quit) {
        e.preventDefault()
        ask(true)
      }
    }
    window.addEventListener('keydown', escape)
    return () => window.removeEventListener('keydown', escape)
  }, [finished, quit])
  function reset(i) {
    at(i)
    pick([])
    mark(null)
    enter('')
    window.scrollTo(0, 0)
  }
  function evaluate(e) {
    e.preventDefault()
    if (!ready || checked) return
    const earned = detect
      ? chosen[0] === r.bad
        ? number === r.answer
          ? 5
          : 2
        : 0
      : chosen.every((v, i) => v === i)
        ? 5
        : 0
    mark(earned)
    requestAnimationFrame(() => document.querySelector('.judgement')?.scrollIntoView({ block: 'nearest' }))
    add(total + earned)
  }
  function advance() {
    if (index === rounds.length - 1) {
      const key = day(),
        old = data.arcade[record]
      update({
        arcade: {
          ...data.arcade,
          [record]: { count: (old?.count || 0) + 1, best: Math.max(total, old?.best || 0) },
        },
        days: { ...data.days, [key]: (data.days[key] || 0) + total },
      })
    }
    reset(index + 1)
  }
  if (finished)
    return (
      <main className="session arcade">
        <div className="center finish">
          <Cheer win={total >= 10} />
          <small>
            {names[game]} · GAP {gap}
          </small>
          <h1>{total === 15 ? 'Alles gelöst!' : 'Spiel beendet'}</h1>
          <b className="xp">+{total} XP</b>
          <DayGoal data={data} xp={total} />
          <Earned {...{ data, go, xp: total }} />
          <Fino data={data}>
            {total === 15
              ? 'Drei Fälle, drei richtige Lösungen. Probier das Spiel auch im anderen Prüfungsteil.'
              : detect
                ? 'Prüfe jede Zeile mit denselben Konditionen. Runde erst das Ergebnis auf Cent.'
                : 'Frag dich bei jedem Schritt, welche Zahl du dafür schon kennen musst.'}
          </Fino>
          <div className="actions">
            <button className="primary" onClick={exit}>
              Fertig <ArrowRight size={18} />
            </button>
            <button
              className="secondary"
              onClick={() => {
                setRounds(gameRounds(gap, game))
                add(0)
                reset(0)
              }}
            >
              <RotateCcw size={17} />
              Neue Runde
            </button>
          </div>
        </div>
      </main>
    )
  return (
    <main className={'session arcade ' + game}>
      <div className="sessionbar">
        <button className="iconbtn" aria-label="Spiel verlassen" onClick={() => ask(true)}>
          <X />
        </button>
        <progress value={index + Number(checked)} max="3" />
        <b>{index + 1} / 3</b>
      </div>
      <div className="game-title">
        <Art detect={detect} />
        <div>
          <small>
            {names[game]} · GAP {gap}
          </small>
          <h2>{r.title}</h2>
        </div>
      </div>
      <p>{r.rule}</p>
      <form onSubmit={evaluate}>
        {detect ? (
          <div className="detect">
            <div className="receipt">
              <strong>
                <ReceiptText size={20} /> Wähle die fehlerhafte Zeile
              </strong>
              {r.rows.map(([label, amount], i) => (
                <button
                  type="button"
                  className={'entry ' + (checked && i === r.bad ? 'correct' : '')}
                  key={i}
                  aria-pressed={chosen[0] === i}
                  disabled={checked}
                  onClick={() => pick([i])}
                >
                  <span>{label}</span>
                  <b>{amount}</b>
                </button>
              ))}
            </div>
            <label className="num-input">
              Berichtigter Betrag
              <span>
                <input
                  inputMode="decimal"
                  value={input}
                  disabled={checked}
                  onChange={(e) => enter(e.target.value)}
                  placeholder="0,00"
                />
                €
              </span>
            </label>
            {input && number === null && (
              <small className="bad">Verwende höchstens zwei Nachkommastellen.</small>
            )}
          </div>
        ) : (
          <div className="puzzle">
            <div className="between">
              <strong>Tippe die Schritte der Reihe nach an.</strong>
              <button
                type="button"
                disabled={checked || !chosen.length}
                aria-label="Letzten Schritt zurücknehmen"
                onClick={() => pick(chosen.slice(0, -1))}
              >
                <Undo2 size={20} />
              </button>
            </div>
            {r.order.map((i) => {
              const pos = chosen.indexOf(i)
              return (
                <button
                  type="button"
                  className={'piece ' + (checked ? (pos === i ? 'correct' : 'missed') : '')}
                  key={i}
                  aria-pressed={pos >= 0}
                  disabled={checked}
                  onClick={() => pick(pos < 0 ? [...chosen, i] : chosen.filter((v) => v !== i))}
                >
                  <b>{pos < 0 ? '' : pos + 1}</b>
                  <span>{r.steps[i]}</span>
                </button>
              )
            })}
          </div>
        )}
        {checked ? (
          <div className="judgement" role="status">
            <strong className={points === 5 ? 'good' : ''}>
              {points === 5
                ? 'Richtig!'
                : points === 2
                  ? 'Zeile gefunden. Prüfe den Betrag.'
                  : detect
                    ? 'Hier steckt der Fehler'
                    : 'So ist die Reihenfolge'}{' '}
              · +{points} XP
            </strong>
            {!detect && points !== 5 && (
              <ol>
                {r.steps.map((s) => (
                  <li key={s}>{s}</li>
                ))}
              </ol>
            )}
            <p>{r.why}</p>
            <button type="button" className="primary wide" onClick={advance}>
              {index === 2 ? 'Auswertung' : 'Weiter'} <ChevronRight size={18} />
            </button>
          </div>
        ) : (
          <button className="primary wide" disabled={!ready}>
            {detect ? 'Korrektur prüfen' : 'Reihenfolge prüfen'}
          </button>
        )}
      </form>
      {quit && (
        <Dialog close={() => ask(false)}>
          <h2 id="dialogtitle">Spiel verlassen?</h2>
          <p>Die XP werden erst am Ende der drei Runden gespeichert.</p>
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
