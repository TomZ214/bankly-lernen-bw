import React, { useEffect, useRef, useState } from 'react'
import { Check, X, Clock3, ArrowRight, ArrowLeft, Lightbulb, RotateCcw, BookOpenCheck, Bookmark, ChevronDown } from 'lucide-react'
import { sample, day, label, findField, glue, paths, plural } from './model'
import { Solutions } from './solutions'
import { remember } from './memory'
import { bookRound, dropRound, keepRound, keptRound } from './round'
import { ExamTools, Overview } from './exam-navigation'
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
export function Session({ account, data, update, session, exit, go, show, begin, lesson: open, setModal }) {
  const { title, qs, lesson, minutes, resume } = session
  const [shuffled] = useState(() => resume?.order || qs.map((q) => sample(q.options)))
  const [idx, at] = useState(resume?.idx || 0),
    [answers, save] = useState(resume?.answers || []),
    [checked, check] = useState(resume?.checked || false),
    [quit, ask] = useState(false)
  const [end] = useState(() => resume?.end || Date.now() + minutes * 60000),
    [time, tick] = useState(() => (resume?.end ? Math.max(0, Math.ceil((end - Date.now()) / 1000)) : minutes * 60))
  const [result, display] = useState(null)
  const [filter, setFilter] = useState(null)
  const [flags, markForLater] = useState(resume?.flags || [])
  const [overview, list] = useState(false)
  const answered = answers.filter(Boolean).length
  const unanswered = qs.length - answered
  const started = answered > 0 || flags.length > 0
  const resultTitle = useRef(null)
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
    if (result) return
    if (started) {
      keepRound(account.user, session, {
        id, order: shuffled, idx, answers, checked,
        end: minutes ? end : undefined,
        flags: minutes ? flags : undefined,
      })
    } else if (minutes) {
      // The only mark was removed before the first answer.
      dropRound(account.user, id)
    }
  }, [idx, answers, checked, flags])
  const q = qs[idx],
    answer = answers[idx],
    right = answer === q.answer,
    last = idx === qs.length - 1,
    review = minutes && (last ? unanswered > 0 || flags.length > 0 : unanswered === 0)
  const finish = () => {
    if (sent.current) return
    if (minutes && time > 0 && Date.now() >= end) return tick(0)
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
    display({ correct, xp, pass, advanced, first })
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
  const tap = useRef({ touch: false, at: -Infinity })
  const hasty = () => tap.current.touch && performance.now() - tap.current.at < 400
  function move(index) {
    if (minutes && Date.now() >= end) return tick(0)
    list(false)
    check(false)
    at(index)
    window.scrollTo(0, 0)
  }
  function flag() {
    if (Date.now() >= end) return tick(0)
    markForLater((current) => current.includes(idx) ? current.filter((i) => i !== idx) : [...current, idx])
  }
  function advance() {
    if (minutes && Date.now() >= end) return tick(0)
    if ((!answer && !minutes) || result) return
    if ((checked || (minutes && !answer)) && hasty()) return
    if (!minutes && !checked) {
      tap.current.at = performance.now()
      check(true)
      return
    }
    if (review) return list(true)
    if (last) return finish()
    if (minutes) tap.current.at = performance.now()
    move(idx + 1)
  }
  const select = (opt) => {
    if (minutes && Date.now() >= end) return tick(0)
    if (checked) return
    // Editing an earlier question must preserve every later choice.
    const changed = answers.slice()
    while (changed.length < idx) changed.push(null)
    changed[idx] = opt
    save(changed)
  }
  useBack(true, () => (result ? exit() : ask(true)))
  useEffect(() => {
    const keydown = (e) => {
      if (quit || result || overview || e.altKey || e.ctrlKey || e.metaKey) return
      if (['1', '2', '3'].includes(e.key)) select(shuffled[idx][Number(e.key) - 1])
      if (e.key === 'Escape') {
        e.preventDefault()
        ask(true)
      }
      if (answer && e.key === 'Enter' && [document.body, heading.current].includes(e.target)) advance()
    }
    window.addEventListener('keydown', keydown)
    return () => window.removeEventListener('keydown', keydown)
  })
  if (result) {
    const { correct, xp, pass, first } = result
    const next = first && lesson && pass && following(lesson, data)
    const toPath = () => show(findField(lesson.lf), result.advanced ? lesson.id : undefined)
    const missed = qs.length - correct
    return (
      <main className="session results">
        <div className="center">
          {first && <SeasonCheer win={pass} data={data} />}
          <small>{title}</small>
          <h1 ref={resultTitle} tabIndex={-1}>
            {!first
              ? 'Runde schon gewertet'
              : time === 0
                ? 'Zeit abgelaufen'
                : lesson && pass
                  ? 'Lektion geschafft!'
                  : correct === qs.length
                    ? 'Alles richtig!'
                    : lesson
                      ? 'Bleib dran!'
                      : 'Runde beendet'}
          </h1>
          {!first && (
            <p role="status">
              Du hast diese Runde bereits in einem anderen Tab abgeschlossen. Hier kannst du die Lösungen
              nachlesen. Dein Lernstand bleibt unverändert.
            </p>
          )}
          {minutes && !session.school && (
            <p className="mark">
              Note <b>{mark(Math.round((correct / qs.length) * 100))}</b> nach dem IHK-Schlüssel
            </p>
          )}
          <Tally {...{ data, xp, correct }} total={qs.length} />
          {first && <DayGoal {...{ data, xp }} />}
          {missed > 0 && (
            <button
              className="review-jump"
              onClick={() => !hasty() && setFilter({ mode: 'errors', jump: true })}
              aria-controls="solutions"
            >
              <BookOpenCheck size={21} />
              <span>
                {missed} Fehler ansehen
                {unanswered > 0 && <small>Davon {unanswered} unbeantwortet</small>}
              </span>
              <ChevronDown size={20} />
            </button>
          )}
          {flags.length > 0 && (
            <button
              className="review-marked"
              onClick={() => !hasty() && setFilter({ mode: 'marked', jump: true })}
              aria-controls="solutions"
            >
              <Bookmark size={20} fill="currentColor" />
              <span>{plural(flags.length, 'Markierung', 'Markierungen')} ansehen</span>
              <ChevronDown size={20} />
            </button>
          )}
          {first && <Earned {...{ data, xp, go }} />}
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
          {first && correct < qs.length && (
            <p>
              Deine offenen Fragen findest du unter{' '}
              {session.school ? '„Klassenarbeit“.' : '„Üben“ im Fehlerheft.'}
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
              <button className="primary" onClick={() => (lesson ? toPath() : exit(session.school ? 'school' : undefined))}>
                {lesson ? 'Zum Lernpfad'
                  : session.returnPanel?.book ? 'Zum Fehlerheft'
                  : session.returnPanel?.schedule ? 'Zum Wiederholungsplan'
                  : session.school ? 'Zu meinen Themen' : 'Fertig'}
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
        <Solutions {...{ session, answers, flags, filter, setFilter, begin, resultTitle, setModal }} />
        <button className="secondary wide" onClick={exit}>
          Schließen
        </button>
      </main>
    )
  }
  const kept = quit && started && keptRound(account.user)?.resume
  const canResume = kept && kept.id === id && kept.idx === idx &&
    kept.checked === checked &&
    JSON.stringify(kept.answers) === JSON.stringify(answers) &&
    JSON.stringify(kept.flags) === JSON.stringify(flags)
  return (
    <main className={minutes ? 'session timed' : 'session'}>
      <div className="sessionbar">
        <button aria-label="Runde verlassen" className="iconbtn" onClick={() => ask(true)}>
          <X />
        </button>
        <progress max={qs.length} value={minutes ? answered : idx + (checked ? 1 : 0)}
          aria-label={minutes ? 'Beantwortete Fragen' : 'Bearbeitete Fragen'} />
        <b>
          {idx + 1} / {qs.length}
        </b>
        {minutes && (
          <strong>
            <Clock3 size={18} /> {clock(time)}
          </strong>
        )}
      </div>
      {minutes && <ExamTools flags={flags} index={idx} mark={flag} open={() => list(true)} />}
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
        {minutes && (
          <button className="secondary prev-question" disabled={!idx} aria-label="Vorige Frage"
            onClick={() => move(idx - 1)}>
            <ArrowLeft size={20} />
          </button>
        )}
        <button
          className={minutes && !answer ? 'secondary wide next' : 'primary wide next'}
          onPointerDown={(e) => (tap.current.touch = e.pointerType === 'touch')}
          onClick={advance}
          disabled={!answer && !minutes}
        >
          {review ? 'Zur Übersicht' : minutes && !answer ? 'Überspringen'
            : checked || minutes ? (last ? 'Auswerten' : 'Weiter') : 'Prüfen'}
          <ArrowRight size={20} />
        </button>
      </div>
      {overview && (
        <Dialog close={() => list(false)}>
          <Overview {...{ answers, flags, unanswered, move, finish }}
            total={qs.length} index={idx} remaining={clock(time)} />
        </Dialog>
      )}
      {quit && (
        <Dialog close={() => ask(false)}>
          <h2 id="dialogtitle">Runde verlassen?</h2>
          <p>
            {canResume
              ? 'Auf der Startseite kannst du diese Runde fortsetzen. Eine neue Runde ersetzt den Zwischenstand, sobald du dort eine Frage beantwortest oder markierst.'
              : started ? 'Beim Abbruch geht dein Zwischenstand verloren.' : 'Du hast noch keine Frage beantwortet.'}
            {minutes && canResume ? ' Die Zeit läuft weiter.' : ''}
          </p>
          <button className="primary wide" onClick={() => ask(false)}>
            Weiterlernen
          </button>
          {canResume && (
            <button className="secondary wide" onClick={() => exit('resume-later')}>Später fortsetzen</button>
          )}
          <button
            className="secondary wide"
            onClick={() => {
              // If nothing was answered or marked, an earlier round may still be there.
              if (minutes && Date.now() >= end) return tick(0)
              if (started) dropRound(account.user, id)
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
