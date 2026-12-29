import React, { useEffect, useRef, useState, useSyncExternalStore } from 'react'
import { Check, X, Clock3, ArrowRight, ArrowLeft, Lightbulb, RotateCcw, BookOpenCheck, Bookmark, ChevronDown, Trash2 } from 'lucide-react'
import { sample, day, label, findField, glue, paths, plural } from './model'
import { Solutions } from './solutions'
import { Countdown, Remaining } from './countdown'
import { AmountText, QuestionText } from './question'
import { remember } from './memory'
import { bookRound, dropRound, keepRound, keptRound } from './round'
import { ExamTools, Overview } from './exam-navigation'
import { mark } from './exam-score'
import { Fino } from './fino'
import { Earned, SeasonCheer } from './pass'
import { DayGoal, Tally } from './reward'
import { useBack } from './back'

// Pass a question as "unsaved" while the dialog holds input that would be lost on closing.
export function Dialog({ children, close, unsaved }) {
  const ref = useRef(null),
    editor = useRef(null),
    wasConfirming = useRef(false),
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
  const resume = () => ask(false)
  React.useLayoutEffect(() => {
    // Restore focus after React removes inert, still within the original tap.
    // The last editor may be empty, gone, or on another page of the paper.
    if (wasConfirming.current && !confirming) {
      const field = editor.current
      if (field?.getClientRects().length && !field.disabled) field.focus()
      else ref.current.querySelector('.x')?.focus()
    }
    wasConfirming.current = confirming
  }, [confirming])
  const back = () => (confirming ? resume() : leave())
  useBack(true, back)
  return (
    <dialog
      ref={ref}
      aria-labelledby="dialogtitle"
      onFocus={(e) => {
        if (e.target.matches('input, textarea')) editor.current = e.target
      }}
      onKeyDown={(e) => {
        // A second native Escape can close the dialog without a cancelable event.
        if (!unsaved || e.key !== 'Escape' || e.nativeEvent.isComposing) return
        e.preventDefault()
        if (!e.repeat) back()
      }}
      onCancel={(e) => {
        if (e.target !== ref.current) return
        if (unsaved) e.preventDefault()
        back()
      }}
      onClose={(e) => {
        // A non-cancelable platform close must not bypass the discard prompt.
        const dialog = ref.current
        if (e.target !== dialog || !mounted.current || dialog.open) return
        if (!unsaved) return close()
        dialog.showModal()
        ask(true)
      }}
      onPointerDown={(e) => {
        pressed.current = e.target === ref.current
      }}
      onClick={(e) => {
        // Neither selecting text beyond the edge nor the second click of a double click closes the dialog.
        if (e.target === ref.current && pressed.current && e.detail < 2) leave()
      }}
    >
      <div className="dialogbody" inert={confirming}>
        <button className="x iconbtn" aria-label="Schließen" onClick={leave}>
          <X size={21} />
        </button>
        {children}
      </div>
      {confirming && (
        <div className="discard" role="alertdialog" aria-modal="true" aria-label={unsaved}>
          <strong>{unsaved}</strong>
          <div>
            <button className="primary" autoFocus onClick={resume}>
              Weitermachen
            </button>
            <button className="secondary" onClick={close}>
              Verwerfen
            </button>
          </div>
        </div>
      )}
    </dialog>
  )
}
export { mark }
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
  const [end] = useState(() => minutes ? (resume?.end ?? Date.now() + minutes * 60000) : null)
  const [expired, setExpired] = useState(false)
  const expire = React.useCallback(() => setExpired(true), [])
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
  const finish = (event) => {
    if (sent.current) return
    if (minutes && !expired && Date.now() >= end) return expire()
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
    // Skips count against the exam score and stay in the error book. Only
    // actual answers create or change an appointment, even with gaps in a test.
    const attempted = unanswered ? qs.filter((_, i) => answers[i] != null) : qs
    if (first)
      update({
        days: { ...data.days, [now]: (data.days[now] || 0) + xp },
        correct: data.correct + correct,
        total: data.total + qs.length,
        mistakes: [...wrong],
        memo: remember(data.memo, attempted, (question) => !wrong.has(question.id)),
        done,
        results,
      })
    arm(event)
    const advanced =
      first && pass && lesson &&
      findField(lesson.lf).lessons.find((l) => !data.done[l.id])?.id === lesson.id
    display({ correct, xp, pass, advanced, first })
    window.scrollTo(0, 0)
  }
  useEffect(() => {
    if (expired && !result) finish()
  }, [expired])
  // The buttons follow each other in the same place. A double tap must neither skip the explanation nor the result.
  const tap = useRef({ started: null, at: -Infinity })
  function press(event) {
    // A finger can land in the guard interval and lift after it ends.
    tap.current.started = event.pointerType === 'touch' ? performance.now() : null
  }
  // WebKit can label the click following a touch as a mouse click. Trust
  // pointerdown for that distinction. Keyboard activation has no click count.
  const touch = (event) => tap.current.started !== null && event?.detail > 0
  function arm(event) {
    tap.current.at = touch(event) ? performance.now() : -Infinity
  }
  function hasty(event) {
    return touch(event) && tap.current.started - tap.current.at < 400
  }
  function guardResult(event) {
    if (!hasty(event)) return
    event.preventDefault()
    event.stopPropagation()
  }
  function move(index, event) {
    if (minutes && Date.now() >= end) return expire()
    arm(event)
    list(false)
    check(false)
    at(index)
    window.scrollTo(0, 0)
  }
  function flag() {
    if (Date.now() >= end) return expire()
    markForLater((current) => current.includes(idx) ? current.filter((i) => i !== idx) : [...current, idx])
  }
  function advance(event) {
    if (minutes && Date.now() >= end) return expire()
    if ((!answer && !minutes) || result) return
    if (hasty(event)) return
    if (!minutes && !checked) {
      arm(event)
      check(true)
      return
    }
    if (review) return list(true)
    if (last) return finish(event)
    move(idx + 1, event)
  }
  const select = (opt) => {
    if (minutes && Date.now() >= end) return expire()
    if (checked) return
    // Selecting an answer is a fresh action, even in a fast timed test.
    tap.current.at = -Infinity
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
      const digit = ['1', '2', '3'].includes(e.key)
      // Holding a key must not skip the explanation, answer the next question or click a button twice.
      if (e.repeat && (digit || e.key === 'Enter')) {
        e.preventDefault()
        return
      }
      if (digit && !checked) {
        select(shuffled[idx][Number(e.key) - 1])
        // Enter now confirms this answer, even if a navigation or mark button had focus.
        if (e.target.matches?.('button')) heading.current?.focus({ preventScroll: true })
      }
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
    const firstError = qs.findIndex((q, i) => answers[i] !== q.answer)
    const issue = qs[firstError]
    return (
      <main className="session results" onPointerDownCapture={press} onClickCapture={guardResult}>
        <div className="center">
          {first && <SeasonCheer win={pass} data={data} />}
          <small>{title}</small>
          <h1 ref={resultTitle} tabIndex={-1}>
            {!first
              ? 'Runde schon gewertet'
              : expired
                ? 'Zeit abgelaufen'
                : lesson && pass
                  ? 'Lektion geschafft!'
                  : correct === qs.length
                    ? 'Alles richtig!'
                    : lesson
                      ? data.done[lesson.id] ? 'Lektion wiederholt' : 'Lektion noch offen'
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
              onClick={() => setFilter({ mode: 'errors', jump: true })}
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
              onClick={() => setFilter({ mode: 'marked', jump: true })}
              aria-controls="solutions"
            >
              <Bookmark size={20} fill="currentColor" />
              <span>{plural(flags.length, 'Markierung', 'Markierungen')} ansehen</span>
              <ChevronDown size={20} />
            </button>
          )}
          {first && <Earned {...{ data, xp, go }} />}
          {lesson && !pass && (
            <p className="lesson-goal">
              {data.done[lesson.id]
                ? 'Dein bisheriges Ergebnis bleibt erhalten.'
                : 'Für den Abschluss brauchst du 4 von 5 richtigen Antworten in einer Runde.'}
            </p>
          )}
          <div className="actions">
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
          {first && (
            <Fino data={data}>
              {!issue
                ? 'Wie würdest du die letzte Antwort mit eigenen Worten begründen?'
                : session.school && missed > 1
                ? 'In der Auswertung kannst du ein Thema auswählen und nur die offenen Fragen dazu üben.'
                : 'Zu Frage ' + (firstError + 1) + ' · ' + glue(issue.explanation)}
            </Fino>
          )}
        </div>
        <Solutions {...{ session, answers, flags, filter, setFilter, begin, resultTitle, setModal }} />
        <button className="secondary wide" onClick={exit}>
          Schließen
        </button>
      </main>
    )
  }
  const quiz = (
    <main className={minutes ? 'session quiz timed' : 'session quiz'} onPointerDownCapture={press}>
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
            <Clock3 size={18} /> <Remaining />
          </strong>
        )}
      </div>
      {minutes && <ExamTools flags={flags} index={idx} mark={flag} open={() => list(true)} />}
      <small className="eyebrow">{minutes ? title : label(q.lf) + ' · ' + q.title}</small>
      <h2 ref={heading} tabIndex={-1}>
        <QuestionText prompt={q.prompt} />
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
            aria-keyshortcuts={String(i + 1)}
            onClick={() => select(opt)}
          >
            <span className="choice-key">{i + 1}</span>
            <span className="choice-text"><AmountText text={opt} /></span>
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
          {right ? (
            <h3><Check /> Richtig! <span>+5 XP</span></h3>
          ) : (
            <h3>
              <Lightbulb />
              <span>
                <small>Lösung · Antwort {shuffled[idx].indexOf(q.answer) + 1}</small>
                {glue(q.answer)}
              </span>
            </h3>
          )}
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
            total={qs.length} index={idx} remaining={<Remaining />} />
        </Dialog>
      )}
      {quit && (
        <LeaveRound user={account.user} total={qs.length} close={() => ask(false)}
          draft={{ id, idx, checked, answers, flags }} started={started} timed={!!minutes}
          leave={(action) => {
            if (minutes && Date.now() >= end) return expire()
            if (action === 'discard') dropRound(account.user, id)
            exit(action === 'resume-later' ? action : undefined)
          }} />
      )}
    </main>
  )
  return minutes ? <Countdown end={end} expire={expire}>{quiz}</Countdown> : quiz
}

function watchDraft(refresh) {
  window.addEventListener('storage', refresh)
  document.addEventListener('visibilitychange', refresh)
  return () => {
    window.removeEventListener('storage', refresh)
    document.removeEventListener('visibilitychange', refresh)
  }
}

function LeaveRound({ user, total, close, draft, started, timed, leave }) {
  function status() {
    if (!started) return 'empty'
    const saved = keptRound(user)?.resume
    if (!saved) return 'unsaved'
    // Two tabs can be working on different questions in the very same round.
    return saved.id === draft.id && saved.idx === draft.idx && saved.checked === draft.checked &&
      JSON.stringify(saved.answers) === JSON.stringify(draft.answers) &&
      JSON.stringify(saved.flags) === JSON.stringify(draft.flags) ? 'current' : 'different'
  }
  const state = useSyncExternalStore(watchDraft, status)
  const current = state === 'current'
  return (
    <Dialog close={close}>
      <div className="leave-round">
        <small className="eyebrow">Frage {draft.idx + 1} von {total}</small>
        <h2 id="dialogtitle">Runde verlassen?</h2>
        {timed && (
          <div className="leave-time">
            <Clock3 size={17} aria-hidden="true" /> Die Zeit läuft weiter
            <b role="timer"><Remaining /></b>
          </div>
        )}
        {!current && <p role="status">
          {state === 'empty' ? 'Du hast noch keine Frage beantwortet.'
            : state === 'different' ? 'Du hast in einem anderen Tab weitergelernt. Dein neuer Zwischenstand bleibt erhalten.'
            : 'Wenn du jetzt abbrichst, kannst du diese Runde später nicht fortsetzen.'}
        </p>}
        <button className="primary wide" onClick={close}>Weiterlernen</button>
        {current && (
          <button className="leave-option" aria-labelledby="keep-label" aria-describedby="keep-hint"
            onClick={() => leave('resume-later')}>
            <Bookmark size={20} aria-hidden="true" />
            <span><b id="keep-label">Später fortsetzen</b>
              <small id="keep-hint">Unter „Start“ wieder öffnen.</small></span>
          </button>
        )}
        <button className="leave-option discard-round" aria-labelledby="discard-label"
          aria-describedby={current ? 'discard-hint' : undefined}
          onClick={() => leave(current && status() === 'current' ? 'discard' : 'close')}>
          {current ? <Trash2 size={20} aria-hidden="true" /> : <X size={20} aria-hidden="true" />}
          <span><b id="discard-label">Runde abbrechen</b>
            {current && <small id="discard-hint">Löscht deinen Zwischenstand.</small>}</span>
        </button>
      </div>
    </Dialog>
  )
}
