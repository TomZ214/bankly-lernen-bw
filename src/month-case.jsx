import React, { useEffect, useRef, useState } from 'react'
import { CheckCircle, FolderOpen, LockKeyhole, ChevronRight } from 'lucide-react'
import { Dialog } from './session'
import { parseInput } from './advanced'
import { day } from './model'
import { Earned } from './pass'
import { monthlyCase } from './month-case.js'

export function CaseReward({ month, season, data, update, go }) {
  const [opened, open] = useState(false)
  const file = monthlyCase(month)
  const locked = season.level < 2
  return (
    <>
      <button className="case-reward" disabled={locked} onClick={() => open(true)}>
        <FolderOpen size={29} />
        <span>
          <small>Finos Monatsfall · {data.cases[month] ? 'Gelöst' : locked ? 'Ab Stufe 2' : '+15 XP'}</small>
          <strong>{file.title}</strong>
        </span>
        {locked ? <LockKeyhole size={18} /> : <ChevronRight size={20} />}
      </button>
      {opened && <CaseFile {...{ month, file, data, update, go }} close={() => open(false)} />}
    </>
  )
}
function CaseFile({ month, file, data, update, go, close }) {
  const [step, advance] = useState(0),
    [raw, enter] = useState(''),
    [hint, show] = useState(''),
    [first, award] = useState(false),
    [ready, settle] = useState(false)
  const advanced = useRef(0)
  const question = file.steps[step]
  useEffect(() => {
    if (question) return
    // A double click on the last check must not close the result right away.
    const timer = setTimeout(() => settle(true), 400)
    return () => clearTimeout(timer)
  }, [question])
  function check(e) {
    e.preventDefault()
    // The second click of a double click hits the next, still empty step.
    if (!question || (!raw && Date.now() - advanced.current < 500)) return
    const value = parseInput(raw, '€')
    if (value === null) return show('Bitte gib einen Betrag in Euro mit höchstens zwei Nachkommastellen ein.')
    if (value !== question[1]) return show(question[2])
    if (step === file.steps.length - 1 && !data.cases[month]) {
      const today = day()
      update({
        cases: { ...data.cases, [month]: true },
        days: { ...data.days, [today]: (data.days[today] || 0) + 15 },
      })
      award(true)
    }
    show('')
    enter('')
    advanced.current = Date.now()
    advance(step + 1)
  }
  return (
    <Dialog close={close} unsaved={question && (step > 0 || raw.trim()) ? 'Monatsfall abbrechen?' : ''}>
      <small className="eyebrow">
        Finos Monatsfall · {month.slice(5)}/{month.slice(0, 4)}
      </small>
      <h2 id="dialogtitle">{file.title}</h2>
      {question && <p>{file.context}</p>}
      <div className="case-record">
        {file.rows.map(([key, value]) => (
          <div className="between" key={key}>
            <span>{key}</span>
            <b>{value}</b>
          </div>
        ))}
        {file.steps.slice(0, step).map(([, value, , formula], i) => (
          <div key={i} className="case-line">
            <CheckCircle size={16} />
            <span>
              {formula} ={' '}
              <b>{value.toLocaleString('de-DE', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} €</b>
            </span>
          </div>
        ))}
      </div>
      {question ? (
        <form onSubmit={check}>
          <label className="num-input">
            {step + 1}/3 · {question[0]}
            <span>
              <input
                value={raw}
                inputMode="decimal"
                autoComplete="off"
                placeholder="0,00"
                onChange={(e) => {
                  enter(e.target.value)
                  show('')
                }}
              />
              €
            </span>
          </label>
          {hint && (
            <p className="bad" role="status">
              {hint}
            </p>
          )}
          <button type="submit" className="primary wide">
            Ergebnis prüfen
          </button>
        </form>
      ) : (
        <>
          <h3 role="status">{first ? 'Fall gelöst · +15 XP' : 'Fall erneut gelöst'}</h3>
          {first ? (
            <Earned
              data={data}
              xp={15}
              go={(...args) => {
                close()
                go(...args)
              }}
            />
          ) : (
            <p>Die 15 XP hast du schon beim ersten Mal erhalten.</p>
          )}
          <button
            className="primary wide"
            disabled={!ready}
            onClick={close}
          >
            Zurück zum Pass
          </button>
        </>
      )}
    </Dialog>
  )
}
