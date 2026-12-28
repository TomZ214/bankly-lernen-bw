import React, { useEffect, useRef, useState } from 'react'
import { ArrowRight, BookOpenCheck, CalendarDays, Check, ChevronLeft, ChevronRight, RotateCw } from 'lucide-react'
import { day, findField, label, lessons, plural, questions, questionsByGap } from './model'
import { schedule } from './memory'
import { drawPractice } from './random'
import { Dialog } from './session'
import './schedule.css'

const weekday = new Intl.DateTimeFormat('de-DE', { weekday: 'short' })
const full = new Intl.DateTimeFormat('de-DE', { weekday: 'long', day: 'numeric', month: 'long' })
const short = new Intl.DateTimeFormat('de-DE', { day: 'numeric', month: 'short' })
const format = (date, style) => style.format(new Date(date + 'T12:00:00'))
const count = (n) => plural(n, 'Frage', 'Fragen')

export const reviewLimit = 10
export const reviewCount = (n) => (n > reviewLimit ? reviewLimit + ' von ' : '') + count(n)

export function ReviewScope({ data, scope, title, select }) {
  return (
    <div className="book-scope" role="group" aria-label={title}>
      {[['all', 'Alle'], [1, 'GAP 1'], [2, 'GAP 2'], ['school', 'Schule']].map(([value, name]) =>
        (value !== 'school' || data.subjects.length > 0) && (
          <button key={value} aria-pressed={scope === value} onClick={() => select(value)}>{name}</button>
        )
      )}
    </div>
  )
}

export function ScheduleLink({ data, setModal, school = false }) {
  if (!Object.keys(data.memo).length) return null
  return (
    <button className="plan-link" onClick={() => setModal({ schedule: { scope: school ? 'school' : 'all' } })}>
      <CalendarDays size={18} />
      {school ? 'Wiederholung für die Schule' : 'Wiederholungsplan'}
      <ChevronRight size={17} />
    </button>
  )
}

function questionsFor(data, scope) {
  if (scope === 'school') {
    const ids = new Set(data.subjects)
    return lessons.filter((l) => ids.has(l.id)).flatMap((l) => l.qs)
  }
  return questionsByGap[scope] ?? questions
}

function WeekChart({ selected, byDay, select, dates }) {
  const today = day()
  // Calendar days, not local midnight timestamps (a DST day may have 23 or 25 hours).
  const start = 7 * Math.floor((Date.parse(selected) - Date.parse(today)) / (7 * 86400000))
  const week = Array.from({ length: 7 }, (_, i) => day(start + i))
  const prev = start ? dates.filter((d) => d < week[0]).pop() || today : null
  const next = dates.find((d) => d > week[6])
  const max = Math.max(1, ...week.map((d) => byDay.get(d)?.length ?? 0))
  return (
    <>
      <div className="plan-week">
        <button aria-label="Frühere Termine" disabled={!prev} onClick={() => select(prev)}>
          <ChevronLeft size={18} />
        </button>
        <span>{format(week[0], short)} – {format(week[6], short)}</span>
        <button aria-label="Spätere Termine" disabled={!next} onClick={() => select(next)}>
          <ChevronRight size={18} />
        </button>
      </div>
      <div className="plan-chart" role="group" aria-label="Wiederholungen nach Tag">
        {week.map((d) => {
          const n = byDay.get(d)?.length ?? 0
          const current = d === today
          return (
            <button key={d} aria-current={current ? 'date' : undefined} aria-pressed={d === selected}
              aria-label={format(d, full) + ', ' + count(n)} onClick={() => select(d)}>
              <b>{n}</b>
              <span><i style={{ height: Math.max(n ? 10 : 0, (n / max) * 100) + '%' }} /></span>
              <small>{current ? 'Heute' : format(d, weekday).replace('.', '')}</small>
            </button>
          )
        })}
      </div>
    </>
  )
}

const initial = 5
export function Schedule({ data, modal, begin, close, setModal }) {
  const [view, update] = useState(modal.schedule)
  const { scope, limit = initial } = view
  const today = day()
  const selected = view.date && view.date >= today ? view.date : today
  const now = selected === today
  const { byDay, errors, overdue } = schedule(data, questionsFor(data, scope))
  const dates = [...byDay.keys()].sort()
  const next = dates.find((d) => d > selected)
  const pool = byDay.get(selected) || []
  const panel = useRef(null)
  const jump = useRef(false)
  const active = new Set(pool.map((q) => q.id))
  const groups = lessons
    .map((l) => ({ lesson: l, qs: l.qs.filter((q) => active.has(q.id)) }))
    .filter((g) => g.qs.length)
    .sort((a, b) => b.qs.length - a.qs.length)
  const select = (date) => {
    jump.current = true
    update({ scope, date })
  }
  useEffect(() => {
    if (!jump.current) return
    jump.current = false
    const dialog = panel.current.closest('dialog')
    if (dialog.scrollTop > 0) {
      dialog.scrollTop = 0
      panel.current.querySelector('.plan-chart [aria-pressed=true]')?.focus({ preventScroll: true })
    }
  }, [selected])
  const returnPanel = { schedule: { ...view, date: selected } }
  const run = (qs) => begin({
    title: now ? 'Wissen auffrischen' : 'Vorab üben',
    qs: drawPractice(qs, reviewLimit),
    returnPanel,
  })
  return (
    <Dialog close={close}>
      <div className="recall-plan" ref={panel}>
        <div className="review-heading">
          <small className="eyebrow">Wiederholen</small>
          <h2 id="dialogtitle">Wiederholungsplan</h2>
        </div>
        <ReviewScope data={data} scope={scope} title="Wiederholungen filtern" select={(scope) => update({ scope })} />
        <WeekChart {...{ byDay, selected, dates, select }} />
        <div className="plan-day" role="status">
          <h3>{now ? 'Heute' : selected === day(1) ? 'Morgen' : format(selected, full)}</h3>
          <strong>{count(pool.length)}</strong>
        </div>
        {pool.length > 0 ? (
          <>
            {!now && <p>Antwortest du vorab richtig, bleibt der Termin bestehen.</p>}
            {now && overdue > 0 && (
              <p>Davon {overdue === 1 ? 'ist eine Frage' : 'sind ' + overdue} überfällig.</p>
            )}
            {groups.length === 1 && <strong className="plan-only">{label(groups[0].lesson.lf)} · {groups[0].lesson.title}</strong>}
            <button className="primary wide schedule-start" onClick={() => run(pool)}>
              {reviewCount(pool.length)} {now ? 'auffrischen' : 'vorab üben'} <ArrowRight size={17} />
            </button>
            {groups.length > 1 && <div className="book-list plan-topics">
              <h3>Einzelnes Thema üben</h3>
              {groups.slice(0, limit).map(({ lesson, qs }) => (
                <button key={lesson.id} onClick={() => run(qs)}>
                  <span>
                    <small>GAP {findField(lesson.lf).gap} · {label(lesson.lf)}</small>
                    {lesson.title}
                  </span>
                  <b aria-label={count(qs.length)}>{qs.length}</b>
                  <ChevronRight size={17} />
                </button>
              ))}
            </div>}
            {groups.length > limit && (
              <button className="plan-action" onClick={() => update({ ...view, limit: limit + 10 })}>
                Weitere Themen <ChevronRight size={18} />
              </button>
            )}
          </>
        ) : (
          <div className="plan-free">
            <Check size={18} />
            <p>{!dates.length
              ? 'Noch keine Termine. Richtig gelöste Quizfragen kommen nach und nach hierher.'
              : now ? 'Für heute ist keine Wiederholung mehr fällig.' : 'An diesem Tag ist noch keine Frage eingeplant.'}</p>
          </div>
        )}
        {next && (
          <button className="plan-action" onClick={() => select(next)}>
            Nächster Termin am {format(next, short)}
            <ChevronRight size={18} />
          </button>
        )}
        {!now && (
          <button className="plan-action" onClick={() => select(today)}><RotateCw size={17} /> Zurück zu heute</button>
        )}
        {errors > 0 && (
          <button className="plan-action" onClick={() => setModal({ book: { scope }, returnTo: returnPanel })}>
            <BookOpenCheck size={17} /> {count(errors)} im Fehlerheft <ChevronRight size={17} />
          </button>
        )}
        <p className="plan-info">Wenn du fällige Fragen richtig beantwortest, wiederholst du sie in größeren Abständen. Der längste Abstand beträgt 120 Tage.</p>
        <button className="wide book-footer" onClick={close}>Plan schließen</button>
      </div>
    </Dialog>
  )
}
