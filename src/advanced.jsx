import React, { useEffect, useRef, useState } from 'react'
import { ArrowRight, CheckCircle, Lightbulb, Brain } from 'lucide-react'
import { day, label, paths } from './model'
import { challenges, challengeField, fieldChallenges } from './challenge'
import { AmountText, QuestionText } from './question'
import { amount } from './coach-cases'
import { Earned } from './pass'
import { Dialog } from './session'
import { useKept } from './view'

export function AdvancedPicker({ data, setModal, view }) {
  const available = paths[data.gap].flatMap(fieldChallenges)
  const active = String(data.view[data.gap])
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
      <select aria-label="Profi-Fall auswählen" value={picked} onChange={(e) => pick(e.target.value)}>
        {available.map((n) => (
          <option key={n} value={n}>
            {data.solved[n] ? '✓ ' : ''}LF {challengeField(n)} · {challenges[n].title}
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
export function Advanced({ id, data, update, close, go }) {
  const [value, setValue] = useState('')
  const [result, mark] = useState(null)
  const field = useRef(null)
  const feedback = useRef(null)
  const task = challenges[id]
  const status = result?.status
  const solved = status === 'success' || status === 'repeat'
  const finished = solved || status === 'solution'
  const editing = result && result.attempt !== value

  useEffect(() => {
    if (!result) return
    if (finished) {
      feedback.current.closest('dialog').scrollTop = 0
      feedback.current.focus({ preventScroll: true })
      return
    }
    field.current.focus({ preventScroll: true })
    field.current.select()
    field.current.form.scrollIntoView({ block: 'nearest' })
    feedback.current.scrollIntoView({ block: 'nearest' })
  }, [result, finished])

  function check(e) {
    e.preventDefault()
    if (finished) return
    const raw = parseInput(value, task.unit)
    if (raw === null) return mark({
      status: 'invalid', attempt: value,
      message: 'Gib eine Zahl mit höchstens zwei Nachkommastellen ein.',
    })
    if (raw !== task.answer) return mark({
      status: 'wrong', attempt: value, message: task.hints[raw] ?? task.tip,
    })
    if (data.solved[id]) return mark({ status: 'repeat' })
    const today = day()
    update({
      solved: { ...data.solved, [id]: true },
      days: { ...data.days, [today]: (data.days[today] || 0) + 15 },
    })
    mark({ status: 'success' })
  }
  return (
    <Dialog close={close}>
      <small className="eyebrow">{label(challengeField(id))} · Profi-Fall</small>
      <h2 id="dialogtitle">{task.title}</h2>
      {finished ? (
        <>
          <div className="case-worked" ref={feedback} tabIndex={-1} aria-labelledby="case-feedback">
            <div className={'case-answer' + (solved ? ' correct' : '')} role="status" id="case-feedback">
              <strong className="withicon">
                {solved ? <CheckCircle size={20} /> : <Lightbulb size={20} />}
                {solved ? 'Richtig!' + (status === 'success' ? ' +15 XP' : '') : 'Lösungsweg'}
              </strong>
              <b>{amount(task.answer, task.unit)}</b>
            </div>
            <ol>
              {task.steps.map(([title, detail]) => (
                <li key={title}>
                  <strong>{title}</strong>
                  <AmountText text={detail} />
                </li>
              ))}
            </ol>
            <details>
              <summary>Aufgabe nachlesen</summary>
              <p className="case-prompt"><QuestionText prompt={task.prompt} /></p>
            </details>
          </div>
          {status === 'success' && <Earned {...{ data, xp: 15, go }} />}
          <button className="primary wide" onClick={close}>Fertig</button>
        </>
      ) : (
        <>
          <p className="case-prompt"><QuestionText prompt={task.prompt} /></p>
          <form className="profi" onSubmit={check}>
            <label className="num-input">
              Dein Ergebnis
              <span>
                <input
                  ref={field}
                  type="text"
                  inputMode="decimal"
                  autoComplete="off"
                  placeholder="0,00"
                  value={value}
                  aria-invalid={!!result && !editing}
                  aria-describedby="case-feedback"
                  onChange={(e) => setValue(e.target.value)}
                />
                {task.unit}
              </span>
            </label>
            <div id="case-feedback" ref={feedback} role="status" aria-atomic="true">
              {result && (
                <div className={'case-hint' + (editing ? '' : ' bad')}>
                  <strong>
                    <Lightbulb size={17} aria-hidden="true" />
                    {editing ? 'Zum letzten Versuch' : status === 'invalid' ? 'Eingabe prüfen' : 'Noch nicht ganz'}
                  </strong>
                  <AmountText text={result.message} />
                </div>
              )}
            </div>
            <button className="primary wide" disabled={!value.trim()} type="submit">
              Ergebnis prüfen
            </button>
          </form>
          <button className="secondary wide" onClick={() => mark({ status: 'solution' })}>
            Lösung anzeigen
          </button>
        </>
      )}
    </Dialog>
  )
}
