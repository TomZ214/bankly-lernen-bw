import React from 'react'
import { ArrowRight, BookOpen, Calculator, Layers, Shuffle } from 'lucide-react'
import { findField, label, paths, plural, questionsByGap } from './model'
import { drawPractice, sample } from './random'
import { useKept } from './view'
import { useBack } from './back'
import { Review } from './home'
import { ErrorBookLink } from './error-book'
import { AdvancedPicker } from './advanced'
import { Games } from './games.jsx'
import { GateLink } from './gate-review'
import { VaultTeaser } from './vault'
import { FilmList } from './films'
import { cards, concepts } from './cards'
import { ModeIcon } from './practice-art'
import { Arithmetic } from './coach'
import './practice.css'

const modes = [
  ['all', 'Alle'],
  ['games', 'Spiele'],
  ['films', 'Videos'],
  ['cases', 'Fälle'],
  ['topic', 'Themen'],
  ['cards', 'Karten'],
  ['calc', 'Rechnen'],
  ['mix', 'Mix'],
]

function Cards({ data, setModal, pick }) {
  const mathCards = pick.flatMap((m) => cards[m.lf] || []).filter((pair) => pair[2])
  return (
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
  )
}

const practice = {
  topic: [BookOpen, 'Ein Thema üben', 5],
  calc: [Calculator, 'Rechentraining', 5],
  mix: [Shuffle, 'Gemischte Runde', 10],
}

function Round({ kind, data, view, begin, pick, focused }) {
  const [Icon, title, size] = practice[kind]
  const { gap } = data
  const [focus, select] = useKept(view, kind + '-' + gap, kind === 'topic' ? data.view[gap] : '')
  const [length, change] = useKept(view, kind + '-length-' + gap, size)
  const [prefer, toggle] = useKept(view, 'prefer-new', true)
  const calc = kind === 'calc'
  const topic = kind === 'topic'
  const pool = calc ? questionsByGap[gap].filter((q) => q.calc) : questionsByGap[gap]
  const options = calc ? pick.filter((f) => pool.some((q) => q.lf === f.lf)) : pick
  const field = topic || focused ? findField(focus) : null
  const qs = field ? pool.filter((q) => q.lf === focus) : pool
  const seen = new Set([...Object.keys(data.memo), ...data.mistakes])
  const fresh = qs.filter((q) => !seen.has(q.id)).length
  const lengths = [5, 10, 15, 20].filter((v) => v < qs.length)
  if (qs.length <= 20) lengths.push(qs.length)
  const n = lengths.find((v) => v >= (focused ? length : size)) ?? lengths.at(-1)
  const name = topic ? field.title : field ? title + ' · ' + label(focus) : title
  return (
    <article className={'box practice-round tone-' + (kind === 'mix' ? 'amber' : 'blue')}>
      <h3 className="withicon">
        <Icon />
        {title}
      </h3>
      {(topic || (calc && focused)) ? (
        <select
          aria-label={topic ? 'Thema wählen' : 'Lernfeld zum Rechnen wählen'}
          value={focus}
          onChange={(e) => select(options.find((f) => String(f.lf) === e.target.value)?.lf ?? '')}
        >
          {calc && <option value="">Alle aus GAP {gap}</option>}
          {options.map((m) => (
            <option key={m.lf} value={m.lf}>
              {label(m.lf)} · {m.title}
            </option>
          ))}
        </select>
      ) : (
        <p>{calc ? 'Übe mit Zahlen und Rechenwegen.' : 'Themenmix aus GAP ' + gap}</p>
      )}
      {focused && (
        <div className="round-settings">
          <div className="round-count">
            <strong>{lengths.length > 1 ? 'Fragen pro Runde' : plural(n, 'Frage', 'Fragen')}</strong>
            <small aria-live="polite">{fresh} von {qs.length} neu</small>
          </div>
          {lengths.length > 1 && (
            <div className="round-lengths" role="group" aria-label="Fragen pro Runde">
              {lengths.map((v) => (
                <button key={v} aria-pressed={v === n} onClick={() => change(v)}>
                  {v}
                </button>
              ))}
            </div>
          )}
          {fresh > 0 && fresh < qs.length && (
            <label>
              <input type="checkbox" checked={prefer} onChange={(e) => toggle(e.target.checked)} />
              Neue Fragen bevorzugen
            </label>
          )}
        </div>
      )}
      <button
        className={focused || topic ? 'primary' : 'secondary'}
        onClick={() => begin({ title: name, qs: drawPractice(qs, n, prefer ? seen : null) })}
      >
        {plural(n, 'Frage', 'Fragen')} starten <ArrowRight size={18} />
      </button>
    </article>
  )
}

export function Practice({ data, begin, setModal, videoView, view }) {
  const [mode, select] = useKept(view, 'practice-mode', 'all')
  const focused = mode !== 'all'
  const show = (key) => !focused || mode === key
  const pick = paths[data.gap].map(findField)
  const round = { data, begin, view, focused, pick }
  useBack(focused, () => {
    select('all')
    window.scrollTo(0, 0)
  })
  return (
    <div className="stack practice">
      <div className="practice-modes" role="group" aria-label="Übungsart">
        {modes.map(([key, text]) => (
          <button
            key={key}
            aria-pressed={mode === key}
            aria-controls="practice-content"
            onClick={(event) => {
              select(key)
              if (key === 'all') window.scrollTo(0, 0)
              else if (window.innerHeight < 700) event.currentTarget.parentElement.scrollIntoView()
            }}
          >
            <ModeIcon mode={key} />
            {text}
          </button>
        ))}
      </div>
      <div className="stack" id="practice-content" key={mode}>
        {show('games') && (
          <>
            <div className="practice-desk">
              {!focused && <Review {...{ data, begin }} wide />}
              {!focused && <ErrorBookLink {...{ data, setModal }} />}
              <GateLink data={data} setModal={setModal} />
            </div>
            <Games data={data} begin={begin} />
            <VaultTeaser data={data} begin={begin} />
          </>
        )}
        {show('films') && <FilmList {...{ data, begin, videoView }} store={view} />}
        {show('cases') && <AdvancedPicker {...{ data, setModal, view }} />}
        {show('topic') && <Round {...round} kind="topic" />}
        {show('cards') && <Cards {...{ data, pick, setModal }} />}
        {mode === 'calc' ? (
          <Arithmetic gap={data.gap} {...{ setModal, view }}>
            <Round {...round} kind="calc" />
          </Arithmetic>
        ) : !focused && <Round {...round} kind="calc" />}
        {show('mix') && <Round {...round} kind="mix" />}
        {!focused && (
          <p>
            Richtig gelöste Fragen verschwinden aus deinem Fehlerheft. Bankly schlägt sie dir später zum Wiederholen vor.
            Lektionen schließt du im Lernpfad oder unter „Lernfelder“ ab.
          </p>
        )}
      </div>
    </div>
  )
}
