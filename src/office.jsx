import React, { useEffect, useRef, useState } from 'react'
import { ArrowRight, Check, Folder, Mail, RotateCcw, X } from 'lucide-react'
import { day } from './model'
import { Earned } from './pass'
import { Cheer, DayGoal } from './reward'
import { arrive } from './motion'
import { Dialog } from './session'
import { useBack } from './back'
import { mailRound } from './inbox'
import './office.css'

function InboxArt() {
  return (
    <svg className="game-art" viewBox="0 0 124 105" aria-hidden="true">
      <path fill="#10777a" d="M11 41Q11 32 19 32H56L64 42H111V86Q111 96 101 96H21Q11 96 11 86Z" />
      <g transform="rotate(-11 60 51)">
        <rect x="22" y="12" width="79" height="57" rx="8" fill="#ecfdfd" />
        <path
          d="M26 18L59 42Q62 44 66 41L97 18"
          fill="none"
          stroke="#52b7c5"
          strokeWidth="5"
          strokeLinecap="round"
        />
      </g>
      <path fill="#1bc59f" d="M4 57Q3 51 9 51H114Q121 51 120 57L111 89Q110 95 102 95H21Q14 95 12 89Z" />
      <rect x="43" y="66" width="37" height="9" rx="4" fill="white" />
      <circle cx="100" cy="21" r="18" fill="#f3a322" stroke="#ffdc7f" strokeWidth="4" />
      <path
        d="M92 21l6 6 10-12"
        fill="none"
        stroke="white"
        strokeWidth="5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  )
}

export function InboxCard({ begin, data }) {
  const record = data.arcade['inbox-' + data.gap]
  return (
    <button className="game-card inbox" ref={arrive} onClick={() => begin({ game: 'inbox' })}>
      <InboxArt />
      <strong>Finos Postfach</strong>
      <span>Sortiere fünf Nachrichten ins richtige Fach.</span>
      <b>
        Spielen <ArrowRight size={17} />
      </b>
      <small>{record ? 'Rekord ' + record.best + ' / 15 XP' : '5 Briefe · bis 15 XP'}</small>
    </button>
  )
}

export function OfficeRound({ session, data, update, exit, go, build, name, field, children }) {
  // Another tab may switch it in the meantime.
  const [gap] = useState(data.gap)
  const id = session.game + '-' + (field ?? gap)
  const area = field ? 'LF ' + field : 'GAP ' + gap
  const record = data.arcade[id]
  const [round, change] = useState(() => build(gap, record?.count || 0))
  const [history, save] = useState([])
  const [result, mark] = useState(null)
  const [quit, ask] = useState(false)
  const feedback = useRef(null)
  const idx = history.length,
    finished = idx === round.items.length
  const total = history.reduce((s, r) => s + r.points, 0)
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
  }, [quit, finished])
  useEffect(() => {
    if (!result) return
    feedback.current.focus({ preventScroll: true })
    feedback.current.scrollIntoView({ block: 'nearest' })
  }, [result])
  function advance() {
    if (!result || finished) return
    if (idx + 1 === round.items.length) {
      const score = total + result.points
      const key = day()
      update({
        arcade: {
          ...data.arcade,
          [id]: { count: (record?.count || 0) + 1, best: Math.max(score, record?.best || 0) },
        },
        days: { ...data.days, [key]: (data.days[key] || 0) + score },
      })
    }
    save([...history, result])
    mark(null)
    window.scrollTo(0, 0)
  }
  if (finished)
    return (
      <main className="session arcade office">
        <div className="center finish">
          <Cheer win={total >= 10} />
          <small>
            {name} · {area}
          </small>
          <h1>{total === 15 ? 'Alles geschafft!' : 'Runde beendet'}</h1>
          <b className="xp">+{total} XP</b>
          <DayGoal data={data} xp={total} />
          <Earned {...{ data, go, xp: total }} />
          <div className="office-review">
            {history.map((item, i) => (
              <details key={i}>
                <summary>
                  {item.points ? '✓' : '↻'} {item.title}
                </summary>
                <p>{item.note}</p>
              </details>
            ))}
          </div>
          <div className="actions">
            <button className="primary" onClick={exit}>
              Fertig <ArrowRight size={18} />
            </button>
            <button
              className="secondary"
              onClick={() => {
                change(build(gap, record.count))
                save([])
                window.scrollTo(0, 0)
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
    <main className={'session arcade office ' + session.game}>
      <div className="sessionbar">
        <button className="iconbtn" aria-label="Spiel verlassen" onClick={() => ask(true)}>
          <X />
        </button>
        <progress value={idx + Number(!!result)} max={round.items.length} aria-label="Fortschritt" />
        <b>
          {idx + 1} / {round.items.length}
        </b>
      </div>
      <div className="office-heading">
        <span>
          {name} · {area}
        </span>
        <b>{total + (result?.points || 0)} XP</b>
      </div>
      <h1>{round.title}</h1>
      {children({ round, history, idx, result, mark, quit })}
      {result && (
        <div className="judgement" role="status" tabIndex={-1} ref={feedback}>
          <strong className={result.points ? 'good' : 'bad'}>
            {result.points ? 'Richtig! +' + result.points + ' XP' : result.correction}
          </strong>
          <p>{result.why}</p>
          <button type="button" onClick={advance} className="primary wide">
            {idx === round.items.length - 1 ? 'Auswertung' : 'Weiter'} <ArrowRight size={17} />
          </button>
        </div>
      )}
      {quit && (
        <Dialog close={() => ask(false)}>
          <h2 id="dialogtitle">Spiel verlassen?</h2>
          <p>Die XP werden erst in der Auswertung gespeichert.</p>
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

function Letter({ round, idx, result, mark, quit }) {
  const [correct, message, why] = round.items[idx]
  const [over, setOver] = useState(-1)
  function choose(i) {
    if (result || quit) return
    mark({
      points: i === correct ? 3 : 0,
      chosen: i,
      correction: 'Richtig ist „' + round.folders[correct] + '“',
      why,
      title: round.folders[correct],
      note: message + ' ' + why,
    })
  }
  function move(e) {
    if (!e.currentTarget.hasPointerCapture(e.pointerId)) return
    const target = document.elementFromPoint(e.clientX, e.clientY)?.closest('[data-bin]')
    setOver(target ? Number(target.dataset.bin) : -1)
    const card = e.currentTarget
    card.style.translate =
      e.clientX - Number(card.dataset.x) + 'px ' + (e.clientY - Number(card.dataset.y)) + 'px'
  }
  function end(e) {
    const el = e.currentTarget
    el.style.translate = ''
    el.classList.remove('dragging')
    const target = document.elementFromPoint(e.clientX, e.clientY)?.closest('[data-bin]')
    setOver(-1)
    if (e.type === 'pointerup' && target) choose(Number(target.dataset.bin))
  }
  return (
    <>
      <p className="post-help">Ziehe den Brief auf ein Fach oder tippe das Fach an.</p>
      <div className="post-stack">
        <div
          className="letter"
          onPointerDown={(e) => {
            if (result || quit || e.button !== 0 || !e.isPrimary) return
            const el = e.currentTarget
            el.setPointerCapture(e.pointerId)
            el.dataset.x = e.clientX
            el.dataset.y = e.clientY
            el.classList.add('dragging')
          }}
          onPointerMove={move}
          onPointerUp={end}
          onPointerCancel={end}
        >
          <small>
            <Mail size={18} /> Nachricht {idx + 1}
          </small>
          <strong>{message}</strong>
        </div>
      </div>
      <div className="post-bins">
        {round.folders.map((label, i) => (
          <button
            key={i}
            data-bin={i}
            disabled={!!result}
            className={
              result
                ? correct === i
                  ? 'hit'
                  : result.chosen === i
                    ? 'miss'
                    : ''
                : over === i
                  ? 'hovered'
                  : ''
            }
            onClick={() => choose(i)}
          >
            {result && correct === i ? (
              <Check />
            ) : result && result.chosen === i ? (
              <X />
            ) : (
              <Folder fill="currentColor" />
            )}
            {label}
          </button>
        ))}
      </div>
    </>
  )
}
export function Inbox(props) {
  return (
    <OfficeRound {...props} name="Finos Postfach" build={mailRound}>
      {(state) => <Letter key={state.idx} {...state} />}
    </OfficeRound>
  )
}
