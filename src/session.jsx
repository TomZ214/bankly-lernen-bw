import React, { useEffect, useRef, useState } from 'react'
import { Check, X, Clock3, ArrowRight, Lightbulb, RotateCcw } from 'lucide-react'
import { sample, day, label, findField, glue, paths } from './model'
import { remember } from './memory'
import { bookRound, dropRound, keepRound } from './round'
import { Fino } from './fino'
import { Earned, SeasonCheer } from './pass'
import { DayGoal, Tally } from './reward'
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
  // Pressed again, it leads back like "Weitermachen".
  useBack(true, () => (confirming ? ask(false) : leave()))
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
          <p>{glue(q.explanation)}</p>
        </div>
      ))}
    </div>
  )
}
// The key used by the chambers of commerce, with whole points out of 100
const marks = [
  [92, 'sehr gut'],
  [81, 'gut'],
  [67, 'befriedigend'],
  [50, 'ausreichend'],
  [30, 'mangelhaft'],
  [0, 'ungenügend'],
]
export function mark(points) {
  const i = marks.findIndex(([from]) => points >= from)
  return i + 1 + ' (' + marks[i][1] + ')'
}
export const clock = (t) => Math.floor(t / 60) + ':' + String(t % 60).padStart(2, '0')
// The next open lesson of the field, then of the exam part.
function following(lesson, data) {
  const field = findField(lesson.lf)
  const from = field.lessons.findIndex((l) => l.id === lesson.id)
  const rest = [...field.lessons.slice(from + 1), ...field.lessons.slice(0, from)]
  const others = paths[field.gap].filter((lf) => lf !== field.lf).flatMap((lf) => findField(lf).lessons)
  return [...rest, ...others].find((l) => !data.done[l.id])
}
export function Session({ account, data, update, session, exit, go, show, begin, lesson: open }) {
  const { title, qs, lesson, minutes, resume } = session
  const [shuffled] = useState(() => resume?.order || qs.map((q) => sample(q.options)))
  const [idx, at] = useState(resume?.idx || 0),
    [answers, save] = useState(resume?.answers || []),
    [checked, check] = useState(resume?.checked || false),
    [quit, ask] = useState(false)
  const [end] = useState(() => resume?.end || Date.now() + minutes * 60000),
    [time, tick] = useState(() => (resume?.end ? Math.max(0, Math.ceil((end - Date.now()) / 1000)) : minutes * 60))
  const [result, display] = useState(null)
  const sent = useRef(false)
  const feedback = useRef(null)
  const heading = useRef(null)
  // A screen reader goes on with the new question instead of starting over.
  const shown = useRef(idx)
  useEffect(() => {
    if (shown.current !== idx) heading.current?.focus({ preventScroll: true })
    shown.current = idx
  }, [idx])
  useEffect(() => {
    if (!checked) return
    // The scroll margin of the explanation leaves room for the button below. A long text wins over the button.
    feedback.current.scrollIntoView({ block: 'nearest' })
    if (feedback.current.getBoundingClientRect().top < 0) feedback.current.scrollIntoView({ block: 'start' })
  }, [checked])
  const [id] = useState(() => resume?.id || String(Math.random()).slice(2))
  useEffect(() => {
    if (answers.length && !result)
      keepRound(account.user, session, { id, order: shuffled, idx, answers, checked, end: minutes ? end : undefined })
  }, [idx, answers, checked])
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
    // Another tab may have finished the same round.
    const first = bookRound(account.user, id)
    const xp = first ? correct * 5 : 0,
      now = day(),
      pass = correct >= qs.length * 0.8
    const done = { ...data.done }
    if (lesson && pass) done[lesson.id] = Math.max(done[lesson.id] || 0, correct)
    const results = [{ title, day: now, correct, total: qs.length, exam: !!minutes }, ...data.results].slice(
      0,
      40,
    )
    if (first)
      update({
        days: { ...data.days, [now]: (data.days[now] || 0) + xp },
        correct: data.correct + correct,
        total: data.total + qs.length,
        mistakes: [...wrong],
        memo: remember(data.memo, qs, (question, i) => question.answer === answers[i]),
        done,
        results,
      })
    tap.current.at = performance.now()
    const advanced =
      first && pass && lesson &&
      findField(lesson.lf).lessons.find((l) => !data.done[l.id])?.id === lesson.id
    display({ correct, xp, pass, advanced })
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
  // The buttons follow each other in the same place. A double tap must neither skip the explanation nor the result.
  const tap = useRef({ touch: false, at: 0 })
  const hasty = () => tap.current.touch && performance.now() - tap.current.at < 400
  function advance() {
    if (minutes && Date.now() >= end) return tick(0)
    if (!answer || result) return
    if (checked && hasty()) return
    if (!minutes && !checked) {
      tap.current.at = performance.now()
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
      if (e.key === 'Enter' && [document.body, heading.current].includes(e.target)) advance()
    }
    window.addEventListener('keydown', keydown)
    return () => window.removeEventListener('keydown', keydown)
  })
  if (result) {
    const { correct, xp, pass } = result
    const next = lesson && pass && following(lesson, data)
    const toPath = () => show(findField(lesson.lf), result.advanced ? lesson.id : undefined)
    const breakdown = {}
    if (session.school || minutes)
      qs.forEach((question, i) => {
        const unit = (breakdown[session.school ? question.title : label(question.lf) + ' · ' + findField(question.lf).title] ??= { right: 0, total: 0 })
        unit.total++
        if (answers[i] === question.answer) unit.right++
      })
    return (
      <main className="session results">
        <div className="center">
          <SeasonCheer win={pass} data={data} />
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
          {minutes && !session.school && (
            <p className="mark">
              Note <b>{mark(Math.round((correct / qs.length) * 100))}</b> nach dem IHK-Schlüssel
            </p>
          )}
          <Tally {...{ data, xp, correct }} total={qs.length} />
          <DayGoal {...{ data, xp }} />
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
          {lesson && !pass && (
            <p>
              {data.done[lesson.id]
                ? 'Die Lektion bleibt geschafft. Dein bestes Ergebnis zählt.'
                : 'Ab 4 richtigen Antworten schließt du die Lektion ab.'}
            </p>
          )}
          {correct < qs.length && (
            <p>
              Deine offenen Fragen findest du unter{' '}
              {session.school
                ? '„Klassenarbeit“.'
                : findField(qs[0].lf).gap === data.gap
                  ? '„Üben“.'
                  : '„Üben“, wenn du dort GAP ' + findField(qs[0].lf).gap + ' wählst.'}
            </p>
          )}
          <div className="actions" onClickCapture={(e) => hasty() && e.stopPropagation()}>
            {next ? (
              <button
                className="primary"
                onClick={() => {
                  show(findField(next.lf))
                  open(next)
                }}
              >
                Nächste Lektion
                <ArrowRight size={19} />
              </button>
            ) : lesson && !pass ? (
              <button className="primary" onClick={() => begin({ title, lesson, qs: sample(qs) })}>
                Lektion wiederholen
                <RotateCcw size={18} />
              </button>
            ) : (
              <button className="primary" onClick={() => (lesson ? toPath() : session.school && resume ? go(7) : exit())}>
                {lesson ? 'Zum Lernpfad' : session.school ? 'Zu meinen Themen' : 'Fertig'}
                <ArrowRight size={19} />
              </button>
            )}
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
            {lesson && (next || !pass) && (
              <button className="secondary" onClick={toPath}>
                Zum Lernpfad
              </button>
            )}
          </div>
        </div>
        {(session.school || minutes) && (
          <article className="box">
            <h3>Ergebnis nach {session.school ? 'Thema' : 'Lernfeld'}</h3>
            {/* The weakest first: that is where learning pays off most. */}
            {Object.entries(breakdown)
              .sort(([, a], [, b]) => a.right / a.total - b.right / b.total)
              .map(([name, value]) => (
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
      <h2 ref={heading} tabIndex={-1}>
        {q.prompt}
      </h2>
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
            {checked &&
              (opt === q.answer ? (
                <Check role="img" aria-label="Richtige Antwort" />
              ) : opt === answer ? (
                <X role="img" aria-label="Deine Antwort, falsch" />
              ) : null)}
          </button>
        ))}
      </div>
      {checked && (
        <div ref={feedback} role="status" className={'feedback ' + (right ? 'right' : 'wrong')}>
          <h3>
            {right ? <Check /> : <Lightbulb />}
            {right ? 'Richtig! +5 XP' : 'Fast! So geht’s'}
          </h3>
          <p>{glue(q.explanation)}</p>
        </div>
      )}
      <div className="dock">
        <button
          className="primary wide next"
          onPointerDown={(e) => (tap.current.touch = e.pointerType === 'touch')}
          onClick={advance}
          disabled={!answer}
        >
          {checked || minutes ? (last ? 'Auswerten' : 'Weiter') : 'Prüfen'}
          <ArrowRight size={20} />
        </button>
      </div>
      {quit && (
        <Dialog close={() => ask(false)}>
          <h2 id="dialogtitle">Runde verlassen?</h2>
          <p>
            {answers.length ? 'Die Antworten dieser Runde gehen dabei verloren.' : 'Du hast noch keine Frage beantwortet.'}
            {minutes ? ' Die Zeit läuft weiter.' : ''}
          </p>
          <button className="primary wide" onClick={() => ask(false)}>
            Weiterlernen
          </button>
          <button
            className="secondary wide"
            onClick={() => {
              // Without an answer, the place still belongs to an earlier round.
              if (answers.length) dropRound(account.user)
              exit()
            }}
          >
            Runde abbrechen
          </button>
        </Dialog>
      )}
    </main>
  )
}
