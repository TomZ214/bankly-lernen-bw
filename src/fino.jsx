import React, { useState } from 'react'
import { ArrowRight, ChevronRight, X, MessageCircle } from 'lucide-react'
import { day, streak } from './model'
import { season } from './season'

const tour = [
  [
    'Hi, ich bin Fino!',
    'Ich begleite dich durch die Bankausbildung. Tippe auf den Stern, um mit fünf Fragen zu starten.',
  ],
  [
    'Was steht bei dir an?',
    'Stell unter „Klassenarbeit“ deine Schulthemen zusammen. Am Handy heißt der Bereich „Schule“. Spiele und Videos findest du unter „Üben“.',
  ],
  [
    'So nutzt du deine XP.',
    'Tippe oben auf deine XP, um den Saisonpass zu öffnen. Schon mit 20 Punkten schaltest du mich als Profilbild frei.',
  ],
]

export function Fino({ data, children }) {
  if (!data.hints) return null
  return (
    <div className="fino-comment">
      <img src="/fox.webp" alt="Fino" />
      <div>
        <b>Fino</b>
        {children}
      </div>
    </div>
  )
}

export function Welcome({ data, update, go, field }) {
  const [step, advance] = useState(0)
  const [hidden, hide] = useState(false)
  const s = season(data.days, day().slice(0, 7))
  const intro = !data.introduced
  const at = field.lessons.findIndex((l) => !data.done[l.id])
  const chain = streak(data.days)
  const skip = () => {
    update({ introduced: true })
    hide(true)
  }
  let hint
  if (at === -1)
    hint = [
      'Lernfeld geschafft!',
      'Probier jetzt einen gemischten Fall. So erkennst du, welche Themen du schon verbinden kannst.',
      2,
      'Üben öffnen',
    ]
  else if (data.mistakes.some((id) => id.startsWith(field.lf + '-')))
    hint = [
      'Schauen wir noch mal hin?',
      'Bei diesem Lernfeld sind noch Fragen offen. Unter „Üben“ kannst du deine Fehler gezielt wiederholen.',
      2,
      'Zum Training',
    ]
  else if (data.days[day()] >= data.goal)
    hint = [
      'Tagesziel erreicht!',
      s.next
        ? 'Im Saisonpass fehlen dir noch ' +
          (s.next.target - s.points) +
          ' Punkte bis „' +
          s.next.title +
          '“.'
        : 'Alle sechs Stufen geschafft! Schau dir auch die Missionen an.',
      8,
      'Zum Pass',
    ]
  else if (at > 0) hint = ['Weiter mit „' + field.lessons[at].title + '“', field.lessons[at].note]
  else if (chain > 1)
    hint = [
      chain + ' Lerntage in Folge!',
      'Für jeden weiteren Tag in deiner Serie bekommst du fünf zusätzliche Saisonpunkte.',
      8,
      'Zum Pass',
    ]
  else if (field.lf === 2)
    hint = [
      'Finos Lerntipp',
      'Beim Kontovergleich lohnt sich ein Blick auf die Jahresgebühr der Karte. Verteile sie auf zwölf Monate.',
    ]
  else hint = ['Schon gewusst?', field.lessons[at].note]
  if (!data.hints) return null
  if (hidden)
    return (
      <button className="reopen-fino" onClick={() => hide(false)}>
        <MessageCircle size={15} />
        Finos Tipp
      </button>
    )
  const [title, copy, to, link] = intro ? tour[step] : hint
  return (
    <div className="speech">
      <button
        className="close-tip"
        aria-label={intro ? 'Einführung überspringen' : 'Tipp schließen'}
        onClick={skip}
      >
        <X size={18} />
      </button>
      <div aria-live="polite">
        <strong>{title}</strong>
        <p>
          {intro && step === 0 && data.total
            ? 'Schön, dass du weiterlernst! Ich habe Tipps zu deinem Lernfeld und zeige dir, was du mit deinen XP machen kannst.'
            : copy}
        </p>
      </div>
      {intro ? (
        <div className="tour-actions">
          <span aria-label={'Schritt ' + (step + 1) + ' von 3'}>
            {tour.map((_, n) => (
              <i key={n} className={n === step ? 'on' : ''} />
            ))}
          </span>
          {step < 2 ? (
            <button onClick={() => advance(step + 1)}>
              Weiter <ArrowRight size={16} />
            </button>
          ) : (
            <button onClick={skip}>
              Los geht’s <ArrowRight size={16} />
            </button>
          )}
        </div>
      ) : (
        link && (
          <button className="tip-link" onClick={() => go(to)}>
            {link}
            <ChevronRight size={16} />
          </button>
        )
      )}
    </div>
  )
}

export function CompanionSettings({ data, update, go }) {
  return (
    <article className="box companion">
      <h3 className="withicon">
        <MessageCircle size={22} />
        Finos Lerntipps
      </h3>
      <label className="topic-option">
        <input type="checkbox" checked={data.hints} onChange={(e) => update({ hints: e.target.checked })} />
        Sprechblasen anzeigen
      </label>
      <button
        className="secondary"
        onClick={() => {
          update({ introduced: false, hints: true })
          go(0)
        }}
      >
        Einführung wiederholen
      </button>
    </article>
  )
}
