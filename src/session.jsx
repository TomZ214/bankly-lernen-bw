import React, { useEffect, useRef, useState } from 'react'
import { Check, X, Clock3, ArrowRight, Trophy, Lightbulb, RotateCcw } from 'lucide-react'
import { sample, day, pct, label, findField } from './model'
import { Fino } from './fino'
import { Earned } from './pass'
import { Bolt } from './art'
import { useBack } from './back'

// Pass a question as "unsaved" while the dialog holds input that would be lost on closing.
export function Dialog({ children, close, unsaved }) {
  const ref = useRef(null),
    pressed = useRef(false),
    mounted = useRef(false)
  const [asking, ask] = useState(false)
  const confirming = asking && !!unsaved
  useEffect(() => {
    const dialog = ref.current,
      opener = document.activeElement
    mounted.current = true
    dialog.showModal()
    return () => {
      mounted.current = false
      dialog.close()
      // React has already removed the dialog, so the browser cannot return the focus itself.
      if (opener?.isConnected && document.activeElement === document.body) opener.focus({ preventScroll: true })
    }
  }, [])
  const leave = () => (unsaved ? ask(true) : close())
  useBack(true, leave)
  return (
    <dialog
      ref={ref}
      aria-labelledby="dialogtitle"
      onCancel={(e) => {
        if (e.target !== ref.current) return
        if (unsaved) e.preventDefault()
        leave()
      }}
      onClose={(e) => {
        // Browsers may close a dialog on repeated Escape without asking.
        if (e.target === ref.current && mounted.current) close()
      }}
      onPointerDown={(e) => {
        pressed.current = e.target === ref.current
      }}
      onClick={(e) => {
        // Neither selecting text beyond the edge nor the second click of a double click closes the dialog.
        if (e.target === ref.current && pressed.current && e.detail < 2) leave()
      }}
    >
      <div className="dialogbody">
        <button className="x iconbtn" aria-label="Schließen" onClick={leave}>
          <X size={21} />
        </button>
        {children}
        {confirming && (
          <div className="discard" role="alertdialog" aria-label={unsaved}>
            <strong>{unsaved}</strong>
            <div>
              <button className="primary" autoFocus onClick={() => ask(false)}>
                Weitermachen
              </button>
              <button className="secondary" onClick={close}>
                Verwerfen
              </button>
            </div>
          </div>
        )}
      </div>
    </dialog>
  )
}
function Review({ qs, answers }) {
  return (
    <div className="stack">
      {qs.map((q, i) => (
        <div className="box review" key={q.id}>
          <strong>
            {i + 1}. {q.prompt}
          </strong>
          {q.answer !== answers[i] && <p className="bad">Deine Antwort · {answers[i] || 'Keine Antwort'}</p>}
          <p className="good">Richtig · {q.answer}</p>
          <p>{q.explanation}</p>
        </div>
      ))}
    </div>
  )
}
export const clock = (t) => Math.floor(t / 60) + ':' + String(t % 60).padStart(2, '0')
export function Session({ data, update, session, exit, go, show, begin }) {
  const { title, qs, lesson, minutes } = session
  const [shuffled] = useState(() => qs.map((q) => sample(q.options)))
  const [idx, at] = useState(0),
    [answers, save] = useState([]),
    [checked, check] = useState(false),
    [quit, ask] = useState(false)
  const [end] = useState(() => Date.now() + minutes * 60000),
    [time, tick] = useState(minutes * 60)
  const [result, display] = useState(null)
  const sent = useRef(false)
  const feedback = useRef(null),
    proceed = useRef(null)
  useEffect(() => {
    if (!checked) return
    // Keep the explanation and the button visible on small screens. A long text wins over the button.
    proceed.current.scrollIntoView({ block: 'nearest' })
    if (feedback.current.getBoundingClientRect().top < 0) feedback.current.scrollIntoView({ block: 'start' })
  }, [checked])
  const q = qs[idx],
    answer = answers[idx],
    right = answer === q.answer,
    last = idx === qs.length - 1
  const finish = () => {
    if (sent.current) return
    sent.current = true
    const wrong = new Set(data.mistakes)
    let correct = 0
    qs.forEach((question, i) => {
      if (question.answer === answers[i]) {
        correct++
        wrong.delete(question.id)
      } else wrong.add(question.id)
    })
    const xp = correct * 5,
      now = day(),
      pass = correct >= qs.length * 0.8
    const done = { ...data.done }
    if (lesson && pass) done[lesson.id] = Math.max(done[lesson.id] || 0, correct)
    const results = [{ title, day: now, correct, total: qs.length, exam: !!minutes }, ...data.results].slice(
      0,
      40,
    )
    update({
      days: { ...data.days, [now]: (data.days[now] || 0) + xp },
      correct: data.correct + correct,
      total: data.total + qs.length,
      mistakes: [...wrong],
      done,
      results,
    })
    display({ correct, xp, pass })
    window.scrollTo(0, 0)
  }
  useEffect(() => {
    if (!minutes || result) return
    const timer = setInterval(
      // Never add time back if the device clock is set back.
      () => tick((left) => Math.min(left, Math.max(0, Math.ceil((end - Date.now()) / 1000)))),
      250,
    )
    return () => clearInterval(timer)
  }, [minutes, result, end])
  useEffect(() => {
    if (minutes && time === 0 && !result) finish()
  }, [time])
  function advance() {
    if (minutes && Date.now() >= end) return tick(0)
    if (!answer || result) return
    if (!minutes && !checked) {
      check(true)
      return
    }
    if (last) return finish()
    check(false)
    at(idx + 1)
    window.scrollTo(0, 0)
  }
  const select = (opt) => {
    if (minutes && Date.now() >= end) return tick(0)
    if (!checked) save([...answers.slice(0, idx), opt])
  }
  useBack(true, () => (result ? exit() : ask(true)))
  useEffect(() => {
    const keydown = (e) => {
      if (quit || result) return
      if (['1', '2', '3'].includes(e.key)) select(shuffled[idx][Number(e.key) - 1])
      if (e.key === 'Escape') {
        e.preventDefault()
        ask(true)
      }
      if (e.key === 'Enter' && e.target === document.body) advance()
    }
    window.addEventListener('keydown', keydown)
    return () => window.removeEventListener('keydown', keydown)
  })
  if (result) {
    const { correct, xp, pass } = result
    const breakdown = {}
    if (session.school)
      qs.forEach((question, i) => {
        const unit = (breakdown[question.title] ??= { right: 0, total: 0 })
        unit.total++
        if (answers[i] === question.answer) unit.right++
      })
    return (
      <main className="session results">
        <div className="center">
          <Trophy size={58} color="#f0aa00" />
          <small>{title}</small>
          <h1>
            {time === 0
              ? 'Zeit abgelaufen'
              : lesson && pass
                ? 'Lektion geschafft!'
                : correct === qs.length
                  ? 'Alles richtig!'
                  : lesson
                    ? 'Bleib dran!'
                    : 'Runde beendet'}
          </h1>
          <h2>
            {correct} von {qs.length} richtig · {pct(correct, qs.length)} %
          </h2>
          <b className="xp">
            <Bolt />+{xp} XP
          </b>
          <Earned {...{ data, xp, go }} />
          <Fino data={data}>
            {correct === qs.length
              ? lesson
                ? 'Alle fünf richtig. Wie würdest du die wichtigste Regel in einem Satz zusammenfassen?'
                : 'Alle Antworten richtig. Versuch jetzt, eine davon ohne die Auswahlmöglichkeiten zu erklären.'
              : session.school
                ? 'Schau dir unten das Ergebnis je Thema an. Du kannst gezielt die offenen Fragen wiederholen.'
                : correct === 0
                  ? 'Lies dir den ersten Lösungsweg durch und probiere es danach noch einmal.'
                  : 'Schau dir „' +
                    qs.find((q, i) => answers[i] !== q.answer).title +
                    '“ noch mal an. Unten findest du die Erklärung.'}
          </Fino>
          {lesson && !pass && <p>Ab 4 richtigen Antworten schließt du die Lektion ab.</p>}
          {correct < qs.length && (
            <p>Deine offenen Fragen findest du unter {session.school ? '„Klassenarbeit“.' : '„Üben“.'}</p>
          )}
          <div className="actions">
            <button className="primary" onClick={() => (lesson ? show(findField(lesson.lf)) : exit())}>
              {lesson ? 'Zum Lernpfad' : session.school ? 'Zu meinen Themen' : 'Fertig'}
              <ArrowRight size={19} />
            </button>
            {!session.school && correct < qs.length && (
              <button
                className="secondary"
                onClick={() =>
                  begin({
                    title: 'Fehler wiederholen',
                    qs: sample(qs.filter((item, i) => answers[i] !== item.answer)),
                  })
                }
              >
                <RotateCcw size={18} />
                Fehler üben
              </button>
            )}
          </div>
        </div>
        {session.school && (
          <article className="box">
            <h3>Ergebnis nach Thema</h3>
            {Object.entries(breakdown).map(([name, value]) => (
              <div className="log between" key={name}>
                <span>{name}</span>
                <b>
                  {value.right} / {value.total}
                </b>
              </div>
            ))}
          </article>
        )}
        <h2>Deine Auswertung</h2>
        <Review qs={qs} answers={answers} />
        <button className="secondary wide" onClick={exit}>
          Schließen
        </button>
      </main>
    )
  }
  return (
    <main className="session">
      <div className="sessionbar">
        <button aria-label="Runde verlassen" className="iconbtn" onClick={() => ask(true)}>
          <X />
        </button>
        <progress max={qs.length} value={idx + (checked ? 1 : 0)} />
        <b>
          {idx + 1} / {qs.length}
        </b>
        {minutes && (
          <strong>
            <Clock3 size={18} /> {clock(time)}
          </strong>
        )}
      </div>
      <small className="eyebrow">{minutes ? title : label(q.lf) + ' · ' + q.title}</small>
      <h2>{q.prompt}</h2>
      <div className="stack">
        {shuffled[idx].map((opt, i) => (
          <button
            key={q.id + i}
            disabled={checked}
            className={
              'choice ' +
              (checked
                ? opt === q.answer
                  ? 'right'
                  : opt === answer
                    ? 'wrong'
                    : ''
                : opt === answer
                  ? 'picked'
                  : '')
            }
            aria-pressed={opt === answer}
            onClick={() => select(opt)}
          >
            <span>{i + 1}</span>
            {opt}
            {checked && (opt === q.answer ? <Check /> : opt === answer ? <X /> : null)}
          </button>
        ))}
      </div>
      {checked && (
        <div ref={feedback} role="status" className={'feedback ' + (right ? 'right' : 'wrong')}>
          <h3>
            {right ? <Check /> : <Lightbulb />}
            {right ? 'Richtig! +5 XP' : 'Fast! So geht’s'}
          </h3>
          <p>{q.explanation}</p>
        </div>
      )}
      <button ref={proceed} className="primary wide next" onClick={advance} disabled={!answer}>
        {checked || minutes ? (last ? 'Auswerten' : 'Weiter') : 'Prüfen'}
        <ArrowRight size={20} />
      </button>
      {quit && (
        <Dialog close={() => ask(false)}>
          <h2 id="dialogtitle">Runde verlassen?</h2>
          <p>
            Die laufende Runde wird erst beim Abschluss gespeichert.{minutes ? ' Die Zeit läuft weiter.' : ''}
          </p>
          <button className="primary wide" onClick={() => ask(false)}>
            Weiterlernen
          </button>
          <button className="secondary wide" onClick={exit}>
            Runde abbrechen
          </button>
        </Dialog>
      )}
    </main>
  )
}
