import React, { useRef, useState, useLayoutEffect } from 'react'
import { ArrowRight, ChevronRight, X, MessageCircle, Volume2, Play, Square } from 'lucide-react'
import { day, plural, streak } from './model'
import { season } from './season'

import greetings from './greetings.json'

function greetingFor(data) {
  const today = day()
  if (data.days[today] >= data.goal) return 'goal'
  if (streak(data.days) >= 2) return 'series'
  if (today in data.days) return 'again'
  return 'back'
}

export function FinoVoice({ line }) {
  const audio = useRef(null)
  const [sound, setSound] = useState('idle')
  const playing = sound === 'playing'
  useLayoutEffect(() => {
    const voice = audio.current
    return () => voice.pause()
  }, [])
  async function speak() {
    const voice = audio.current
    if (playing) {
      voice.pause()
      setSound('idle')
      return
    }
    setSound('playing')
    try {
      voice.currentTime = 0
      await voice.play()
    } catch (error) {
      if (error.name !== 'AbortError') setSound('error')
    }
  }
  return (
    <>
      <button
        className="fino-voice"
        onClick={speak}
        aria-pressed={playing}
        aria-label={greetings[line][0] + ' ' + (playing ? 'Finos Stimme stoppen' : 'Fino anhören')}
      >
        {greetings[line][0]}
        <span>{playing ? <Square size={12} fill="currentColor" /> : <Volume2 size={17} />}</span>
      </button>
      <audio ref={audio} preload="none" src={'/fino/' + line + '.mp3'} onEnded={() => setSound('idle')} />
      {sound === 'error' && (
        <small role="status" className="voice-error">
          Die Stimme ist momentan nicht verfügbar.
        </small>
      )}
    </>
  )
}

export function HomeGreeting({ data }) {
  const [closed, close] = useState(false)
  if (closed || !data.hints) return null
  const line = data.introduced ? greetingFor(data) : 'hello'
  return (
    <div className="speech home-voice">
      <FinoVoice key={line} line={line} />
      <button className="close-tip" aria-label="Begrüßung schließen" onClick={() => close(true)}>
        <X size={15} />
      </button>
    </div>
  )
}

const tour = [
  [greetings.hello[0], 'Tippe auf ▶ für ein Lernvideo oder auf den Stern für fünf Fragen.'],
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

export function Welcome({ data, update, go, field, justOpened }) {
  const [greeting] = useState(() => (data.introduced ? greetingFor(data) : 'hello'))
  const [showGreeting, setShowGreeting] = useState(justOpened)
  const [step, advance] = useState(0)
  const [hidden, hide] = useState(false)
  const s = season(data.days, day().slice(0, 7))
  const intro = !data.introduced
  const at = field.lessons.findIndex((l) => !data.done[l.id])
  const chain = streak(data.days)
  const skip = () => {
    update({ introduced: true })
    setShowGreeting(false)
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
        ? (s.next.target - s.points === 1 ? 'Im Saisonpass fehlt dir noch ' : 'Im Saisonpass fehlen dir noch ') +
          plural(s.next.target - s.points, 'Punkt', 'Punkte') +
          ' bis „' +
          s.next.title +
          '“.'
        : s.missions.every((m) => m.open)
          ? 'Alle Stufen und Missionen geschafft! Am Monatsersten startet der nächste Pass.'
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
  const welcome = intro ? step === 0 : showGreeting && justOpened
  let message = copy
  if (welcome) {
    if (intro && data.total) message = 'Ich zeige dir, was du mit deinen XP machen kannst.'
    if (!intro && !link && at > 0) message = title + '.'
    message = greetings[greeting][1] + ' ' + message
  }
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
        {welcome ? <FinoVoice line={greeting} /> : <strong>{title}</strong>}
        <p>{message}</p>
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

export function CompanionSettings({ data, update, go, setLaunching }) {
  return (
    <article className="box companion">
      <h3 className="withicon">
        <MessageCircle size={22} />
        Fino
      </h3>
      <label className="topic-option">
        <input type="checkbox" checked={data.hints} onChange={(e) => update({ hints: e.target.checked })} />
        Sprechblasen anzeigen
      </label>
      <label className="topic-option">
        <input
          type="checkbox"
          checked={data.startAnimation}
          onChange={(e) => update({ startAnimation: e.target.checked })}
        />
        Startanimation anzeigen
      </label>
      <p>
        Tippe auf der Startseite auf den Lautsprecher, um Finos KI-Stimme zu hören. Bei reduzierter Bewegung
        überspringt Bankly die Startanimation.
      </p>
      <div className="companion-actions">
        <button className="secondary" onClick={() => setLaunching(true)}>
          <Play size={17} />
          Startanimation ansehen
        </button>
        <button
          className="secondary"
          onClick={() => {
            update({ introduced: false, hints: true })
            go(0)
          }}
        >
          Einführung wiederholen
        </button>
      </div>
    </article>
  )
}
