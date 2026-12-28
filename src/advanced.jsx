import React, { useState } from 'react'
import { ArrowRight, CheckCircle, Lightbulb, Brain } from 'lucide-react'
import { day, label, paths } from './model'
import { challenges } from './challenge'
import { Earned } from './pass'
import { Dialog } from './session'
import { useKept } from './view'

export function AdvancedPicker({ data, setModal, view }) {
  const available = paths[data.gap].filter((n) => challenges[n])
  const active = data.view[data.gap]
  const [picked, pick] = useKept(view, 'case-' + data.gap, available.includes(active) ? active : available[0])
  return (
    <article className="box">
      <h3 className="withicon">
        <Brain />
        Profi-Fälle
      </h3>
      <p>
        Rechne in mehreren Schritten und gib dein Ergebnis selbst ein. Für jeden erstmals gelösten Fall
        bekommst du 15 XP.
      </p>
      <select aria-label="Profi-Fall auswählen" value={picked} onChange={(e) => pick(Number(e.target.value))}>
        {available.map((n) => (
          <option key={n} value={n}>
            {data.solved[n] ? '✓ ' : ''}LF {n} · {challenges[n].title}
          </option>
        ))}
      </select>
      <button className="primary" onClick={() => setModal({ challenge: picked })}>
        Profi-Fall starten
        <ArrowRight size={17} />
      </button>
    </article>
  )
}

// A comma or a point can be used as decimal separator. A group of three is a thousands group in German.
export function parseInput(value, unit) {
  const plain = value.trim()
  const t = (
    unit === '€' && plain.startsWith('€')
      ? plain.slice(1)
      : plain.replace(new RegExp('(?:' + unit + (unit === '€' ? '|euro?' : '') + ')$', 'i'), '')
  )
    .trim()
    .replace(/(\d)\s(?=\d{3}(?:[.,\s]|$))/g, '$1.')
  if (!/^(?:\d{1,3}(?:\.\d{3})+(?:,\d{1,2})?|\d+(?:[.,]\d{1,2})?)$/.test(t)) return null
  return Number(t.replace(/\.(?=\d{3}(?:\.|,|$))/g, '').replace(',', '.'))
}
export function Advanced({ lf, data, update, close, go }) {
  const [value, setValue] = useState(''),
    [status, setStatus] = useState(null)
  const task = challenges[lf],
    solved = status === 'success' || status === 'repeat',
    finished = solved || status === 'solution'
  function check(e) {
    e.preventDefault()
    if (finished) return
    const raw = parseInput(value, task.unit)
    if (raw === null) return setStatus('invalid')
    if (raw !== task.answer) return setStatus('wrong')
    if (data.solved[lf]) return setStatus('repeat')
    const today = day()
    update({
      solved: { ...data.solved, [lf]: true },
      days: { ...data.days, [today]: (data.days[today] || 0) + 15 },
    })
    setStatus('success')
  }
  return (
    <Dialog close={close}>
      <small className="eyebrow">{label(lf)} · Profi-Fall</small>
      <h2 id="dialogtitle">{task.title}</h2>
      <p>{task.prompt}</p>
      <form onSubmit={check}>
        <label className="num-input">
          Dein Ergebnis
          <span>
            <input
              type="text"
              inputMode="decimal"
              autoComplete="off"
              disabled={finished}
              placeholder="0,00"
              value={value}
              onChange={(e) => {
                setStatus(null)
                setValue(e.target.value)
              }}
            />
            {task.unit}
          </span>
        </label>
        <div aria-live="polite">
          {status === 'invalid' && (
            <p className="bad">Gib eine Zahl mit höchstens zwei Nachkommastellen ein.</p>
          )}
          {status === 'wrong' && (
            <p className="bad">
              Das Ergebnis stimmt noch nicht. Prüfe deinen Rechenweg oder vergleiche ihn mit der Lösung.
            </p>
          )}
          {finished && (
            <div className="tip">
              <h3 className="withicon">
                {solved ? <CheckCircle size={20} /> : <Lightbulb size={20} />}
                {solved ? 'Richtig!' + (status === 'success' ? ' +15 XP' : '') : 'Lösungsweg'}
              </h3>
              <p>{task.solution}</p>
            </div>
          )}
        </div>
        {!finished && (
          <button className="primary wide" disabled={!value.trim()} type="submit">
            Ergebnis prüfen
          </button>
        )}
      </form>
      {status === 'success' && <Earned {...{ data, xp: 15, go }} />}
      {finished ? (
        <button className="primary wide" onClick={close}>
          Fertig
        </button>
      ) : (
        <button className="secondary wide" onClick={() => setStatus('solution')}>
          Lösung anzeigen
        </button>
      )}
    </Dialog>
  )
}
