import React, { useState } from 'react'
import { CirclePlay, ArrowRight, Check, X } from 'lucide-react'
import { day } from './model'
import { Earned } from './pass'
import { parseInput } from './advanced'
const films = {
  zins: {
    title: 'Zinsen für 90 Tage',
    duration: '0:43',
    topic: 'Anlage',
    lf: 4,
    lessons: ['4-2', '4-5', '4-8', '4-9'],
    question:
      'Wie viele Euro Zinsen bringen 4.800 € bei 3 % pro Jahr in 180 Tagen? Rechne vor Steuern mit 360 Tagen.',
    answer: 72,
    hint: '180 Tage sind genau die Hälfte des Modelljahres. Wie hoch sind die Zinsen für ein ganzes Jahr?',
    why: '4.800 € × 0,03 × 180 / 360 = 72 €. Die Laufzeit hat sich verdoppelt, also verdoppeln sich auch die Zinsen.',
    transcript:
      'Bei 3 % pro Jahr bringen 4.800 € in einem Jahr 144 € Zinsen. Hier hat ein Zinsjahr 360 Tage. 90 von 360 Tagen entsprechen einem Viertel. Darum fallen nur 144 € × 0,25 = 36 € vor Steuern an.',
  },
  rate: {
    title: 'Was tilgt die Rate?',
    duration: '0:40',
    topic: 'Finanzierung',
    lf: 9,
    lessons: ['5-8', '9-3', '9-5', '9-7'],
    question:
      'Wie hoch ist der Zinsanteil im zweiten Monat bei 59.600 € Restschuld und 4 % Sollzins pro Jahr? Runde auf Cent.',
    answer: 198.67,
    hint: 'Rechne mit der Restschuld zu Beginn des zweiten Monats. Teile den Jahreszins durch zwölf.',
    why: '59.600 € × 0,04 / 12 = 198,67 €. Bei unveränderter Rate steigt der Tilgungsanteil auf 401,33 €.',
    transcript:
      'Bei 60.000 € Restschuld und jährlich 4 % Sollzins beträgt der Zinsanteil der ersten Monatsrate 60.000 € × 0,04 / 12 = 200 €. Von 600 € bleiben 400 € für die Tilgung. Die neue Restschuld beträgt 59.600 €.',
  },
}
export function FilmList({ data, begin, topics }) {
  const entries = Object.entries(films).filter(
    ([, film]) => !topics || film.lessons.some((id) => topics.includes(id)),
  )
  if (!entries.length) return null
  return (
    <section className="videos">
      <h3 className="withicon">
        <CirclePlay size={22} />
        Lernvideos
      </h3>
      <div className="film-grid">
        {entries.map(([key, f]) => (
          <button key={key} onClick={() => begin({ film: key })}>
            <span className="poster">
              <img src={'/filme/' + key + '.jpg'} alt="" loading="lazy" />
              <span>
                <CirclePlay size={18} />
                {f.duration}
              </span>
            </span>
            <strong>
              {f.title}
              {data.clips[key] && <Check size={18} />}
            </strong>
            <small>LF {f.lf} · Mit Rechenaufgabe</small>
          </button>
        ))}
      </div>
    </section>
  )
}

export function Film({ session, data, update, exit, go }) {
  const key = session.film,
    f = films[key],
    src = '/filme/' + key
  const [value, setValue] = useState(''),
    [msg, tell] = useState(''),
    [solved, finish] = useState(null)
  const check = (e) => {
    e.preventDefault()
    if (solved !== null) return
    const n = parseInput(value, '€')
    if (n === null) return tell('Bitte gib einen Eurobetrag ein.')
    if (n !== f.answer) return tell(f.hint)
    const xp = data.clips[key] ? 0 : 10
    if (xp)
      update({
        clips: { ...data.clips, [key]: true },
        days: { ...data.days, [day()]: (data.days[day()] || 0) + xp },
      })
    finish(xp)
  }
  return (
    <main className="session film">
      <div className="sessionbar">
        <button className="iconbtn" aria-label="Video schließen" onClick={exit}>
          <X />
        </button>
        <small>
          Lernfeld {f.lf} · {f.topic}
        </small>
      </div>
      <h1>{f.title}</h1>
      <video controls playsInline preload="metadata" poster={src + '.jpg'} src={src + '.mp4'}>
        <track kind="captions" label="Deutsch" srcLang="de" src={src + '.vtt'} default />
      </video>
      <details className="film-notes">
        <summary>Zum Nachlesen · KI-Stimme</summary>
        <p>{f.transcript}</p>
      </details>
      <form onSubmit={check} className="box">
        <h3>Jetzt bist du dran</h3>
        <p>{f.question}</p>
        <label className="num-input">
          Dein Ergebnis
          <span>
            <input
              inputMode="decimal"
              placeholder="0,00"
              disabled={solved !== null}
              value={value}
              onChange={(e) => {
                setValue(e.target.value)
                tell('')
              }}
            />
            €
          </span>
        </label>
        {solved !== null ? (
          <div role="status">
            <h3 className="good">Richtig!{solved ? ' +10 XP' : ''}</h3>
            <p>{f.why}</p>
            {solved > 0 && <Earned {...{ data, go, xp: solved }} />}
            <button type="button" className="primary wide" onClick={exit}>
              Fertig <ArrowRight size={16} />
            </button>
          </div>
        ) : (
          <>
            {msg && (
              <p role="status" className="bad">
                {msg}
              </p>
            )}
            <button className="primary wide" disabled={!value.trim()}>
              Antwort prüfen
            </button>
            <small>{data.clips[key] ? 'Schon gelöst · Wiederholung' : '10 XP beim ersten Lösen'}</small>
          </>
        )}
      </form>
    </main>
  )
}
