import React, { useEffect, useId, useLayoutEffect, useRef, useState } from 'react'
import { ChevronDown, ChevronLeft, ChevronRight, Download, ListChecks, Plus, Trash2 } from 'lucide-react'
import { hasPaperAnswer, paperNotes, paperScore, pointLabel } from './paper-score'
import './paper-answers.css'

const blank = { number: '', text: '', earned: '', possible: '' }

function nextField(event, next) {
  if (event.key !== 'Enter' || event.nativeEvent.isComposing) return
  event.preventDefault()
  if (next) next.current.focus()
  else event.currentTarget.blur()
}

// Only our own sheets include an accessible, reflowable version of the
// printed questions. No user-supplied document is processed here.
function Task({ reading, index, id }) {
  const { questions, context, facts, columns, rows } = reading
  return (
    <>
      <p className="paper-prompt" id={id} aria-live="polite" aria-atomic="true">{questions[index].prompt}</p>
      <details className="paper-facts">
        <summary>Angaben zum Fall <ChevronDown size={17} aria-hidden="true" /></summary>
        {context.map(line => <p key={line}>{line}</p>)}
        {facts.length > 0 && (
          <dl>
            {facts.map(([label, value]) => <div key={label}><dt>{label}</dt><dd>{value}</dd></div>)}
          </dl>
        )}
        {rows.length > 0 && (
          <div className="paper-figures">
            <table aria-label="Pläne im Vergleich">
              <thead><tr>{columns.map(label => <th scope="col" key={label}>{label}</th>)}</tr></thead>
              <tbody>{rows.map(([name, ...values]) => (
                <tr key={name}>
                  <th scope="row">{name}</th>
                  {values.map((value, i) => <td key={columns[i + 1]}>{value}</td>)}
                </tr>
              ))}</tbody>
            </table>
            {/* At large text sizes, repeat the labels rather than breaking numbers in half. */}
            {rows.map(([name, ...values]) => (
              <dl key={name} aria-label={columns[0] + ' ' + name}>
                <div><dt>{columns[0]}</dt><dd>{name}</dd></div>
                {values.map((value, i) => <div key={columns[i + 1]}><dt>{columns[i + 1]}</dt><dd>{value}</dd></div>)}
              </dl>
            ))}
          </div>
        )}
      </details>
    </>
  )
}

export function PaperAnswers({ gap, term, subject, onDirty }) {
  const marks = subject.sheet?.marks
  const [answers, setAnswers] = useState(() => marks ? marks.map(() => blank) : [blank])
  const [index, select] = useState(0)
  const [failed, setFailed] = useState(false)
  const number = useRef(null), text = useRef(null), earned = useRef(null), possible = useRef(null)
  const review = useRef(null), url = useRef(null)
  const pendingFocus = useRef(null)
  const issueId = useId()
  const promptId = useId()
  const answer = answers[index]
  const { rows, count, problem, total, progress } = paperScore(answers, marks)
  const score = rows[index]
  const dirty = count > 0

  useLayoutEffect(() => { onDirty(dirty) }, [dirty, onDirty])
  // The inputs are reused across answers. Wait for the new value and any
  // validation message before a screen reader announces the focused field.
  useLayoutEffect(() => {
    const field = pendingFocus.current
    pendingFocus.current = null
    field?.current.focus()
  }, [index, answers.length])
  useEffect(() => () => {
    if (url.current) URL.revokeObjectURL(url.current)
  }, [])

  function edit(field) {
    return event => {
      const next = { ...answer, [field]: event.target.value }
      setAnswers(answers.map((old, i) => i === index ? next : old))
    }
  }
  function add() {
    pendingFocus.current = number
    setAnswers([...answers, blank])
    select(answers.length)
  }
  function removeEmpty() {
    if (hasPaperAnswer(answer) || answers.length === 1) return
    pendingFocus.current = number
    setAnswers(answers.filter((_, i) => i !== index))
    select(Math.min(index, answers.length - 2))
  }
  function fixPoints() {
    review.current.open = true
    const target = rows[problem].field === 'earned' ? earned : possible
    if (problem === index) return target.current.focus()
    pendingFocus.current = target
    select(problem)
  }
  function download() {
    try {
      if (url.current) URL.revokeObjectURL(url.current)
      const file = new Blob([paperNotes(gap, term, subject, answers)], { type: 'text/plain;charset=utf-8' })
      url.current = URL.createObjectURL(file)
      const link = document.createElement('a')
      link.href = url.current
      const exam = subject.minutes === null ? 'Schule' : 'GAP' + gap
      link.download = `Bankly-${exam}-${term.id}-${subject.id}-Antworten.txt`
      link.click()
      setFailed(false)
    } catch {
      setFailed(true)
    }
  }
  function optionSummary(i) {
    // The active sheet's score is shown in full in Selbstkontrolle.
    // Keep its position readable at large type sizes on small screens.
    if (!rows[i] || (marks && i === index)) return ''
    return rows[i].issue ? ' · Punkte prüfen' : ' · ' + pointLabel(rows[i])
  }
  function move(target) {
    const disabled = target < 0 || target >= answers.length
    return {
      'aria-disabled': disabled,
      tabIndex: disabled ? -1 : 0,
      onClick: disabled ? undefined : () => select(target),
    }
  }

  return (
    <section className="paper-answers" aria-label="Meine Antworten">
      <div className="paper-answer-heading">
        <h3 aria-label="Meine Antworten"><span>Meine </span>Antworten</h3>
        {marks
          ? <span>Aufgabe {index + 1} · {marks[index]} Punkte</span>
          : <button type="button" onClick={add}><Plus size={17} /> Antwort hinzufügen</button>}
      </div>
      {answers.length > 1 && (
        <div className="paper-answer-nav">
          <button type="button" aria-label="Vorige Antwort" {...move(index - 1)}><ChevronLeft size={19} /></button>
          <select aria-label="Antwort auswählen" value={index} onChange={event => select(Number(event.target.value))}>
            {answers.map((item, i) => (
              <option key={i} value={i}>
                {i + 1} von {answers.length}{item.number.trim() && ' · Aufgabe ' + item.number.trim()}
                {optionSummary(i)}
              </option>
            ))}
          </select>
          <button type="button" aria-label="Nächste Antwort" {...move(index + 1)}><ChevronRight size={19} /></button>
          {!marks && !hasPaperAnswer(answer) && (
            <button type="button" aria-label="Leere Antwort entfernen" title="Leere Antwort entfernen"
              onClick={removeEmpty}><Trash2 size={16} /></button>
          )}
        </div>
      )}
      {marks && <Task reading={subject.sheet.reading} index={index} id={promptId} />}
      {!marks && <label className="paper-answer-number">
        <span>Aufgaben-Nr. <small>(optional)</small></span>
        <input ref={number} type="text" autoComplete="off" spellCheck={false} placeholder="z. B. 1.2.3"
          value={answer.number} onChange={edit('number')} enterKeyHint="next" onKeyDown={e => nextField(e, text)} />
      </label>}
      <label>Antwort und Lösungsweg
        <textarea key={index} ref={text} value={answer.text} onChange={edit('text')}
          aria-describedby={marks ? promptId : undefined}
          autoComplete="off" spellCheck={false} rows={6} placeholder="Hier schreiben …" />
      </label>
      <details className="paper-answer-review" ref={review}>
        <summary><ListChecks size={19} /> Selbstkontrolle <ChevronDown size={17} /></summary>
        <div>{marks
          ? 'Vergleiche deinen Rechenweg mit Seite 2 und trage deine Punkte ein.'
          : 'Vergleiche deine Antwort mit der Lösung aus deinem Heft.'}</div>
        <div className="paper-answer-points">
          <label>Erreicht
            <input ref={earned} type="text" inputMode="decimal" autoComplete="off" placeholder="–"
              value={answer.earned} onChange={edit('earned')} enterKeyHint={marks ? 'done' : 'next'} onKeyDown={e => nextField(e, marks ? null : possible)}
              aria-invalid={score?.field === 'earned'} aria-describedby={score?.field === 'earned' ? issueId : undefined} />
          </label>
          <label>Möglich
            <input ref={possible} type="text" inputMode="decimal" autoComplete="off" placeholder="–"
              value={marks ? marks[index] : answer.possible} readOnly={!!marks} onChange={edit('possible')} enterKeyHint="done" onKeyDown={e => nextField(e)}
              aria-invalid={score?.field === 'possible'} aria-describedby={score?.field === 'possible' ? issueId : undefined} />
          </label>
        </div>
        {score?.issue && <div className="paper-answer-issue" id={issueId} role="status">{score.issue}</div>}
      </details>
      {problem !== -1 && (
        <button type="button" className="paper-answer-fix" data-current={problem === index} onClick={fixPoints}>
          Punkte bei Antwort {problem + 1} prüfen <ChevronRight size={16} />
        </button>
      )}
      <div role="status" aria-atomic="true">
        {progress && <span className="paper-sheet-progress">{progress}</span>}
        {total && (
          <div className="paper-answer-total">
            <strong>{pointLabel(total)}</strong><b>{total.percent}</b>
            <span>{total.scope} · Kein offizielles Ergebnis.</span>
          </div>
        )}
      </div>
      <div className="paper-answer-save">
        <button type="button" disabled={!dirty} onClick={download}><Download size={16} /> Als TXT sichern</button>
        <span>Vor dem Schließen oder Neuladen sichern.</span>
      </div>
      {failed && <div className="paper-answer-issue" role="alert">Download fehlgeschlagen. Kopiere deine Antworten vor dem Schließen.</div>}
    </section>
  )
}
