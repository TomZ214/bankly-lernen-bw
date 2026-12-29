import React, { useEffect, useRef, useState } from 'react'
import {
  CirclePlay,
  BookOpen,
  ArrowRight,
  Search,
  ChevronDown,
  X,
  CircleCheck,
  Lightbulb,
  CircleAlert,
} from 'lucide-react'
import { day, findField, label, lessons } from './model'
import { Earned } from './pass'
import { arrive } from './motion'
import { parseInput } from './advanced'
import { askedField, normal, searchKeys } from './search'
import films from './films.json'
import { useBack } from './back'
import { useKept } from './view'
import { FilmMedia, useOnline, useSavedCovers } from './film-download'
import { canDownload } from './film-store'
import { CoachLink } from './coach'

const entries = Object.entries(films)
const nameOf = (lf) =>
  typeof lf === 'number' ? 'LF ' + lf : lf === 'W' ? 'WiSo BW' : 'Praxis BW · GAP ' + findField(lf).gap
const searchText = Object.fromEntries(
  entries.map(([id, f]) => [
    id,
    normal(
      [
        nameOf(f.lf),
        label(f.lf),
        findField(f.lf).title,
        f.topic,
        f.title,
        f.transcript,
        ...lessons.filter((l) => f.lessons.includes(l.id)).map((l) => l.title),
      ].join(' '),
    ),
  ]),
)

export function LessonFilms({ lesson, begin }) {
  return entries
    .filter(([, f]) => f.lessons.includes(lesson.id))
    .map(([key, f]) => (
      <button className="secondary wide" key={key} onClick={() => begin({ film: key, returnPanel: lesson })}>
        <CirclePlay size={19} />
        Video · {f.title}
      </button>
    ))
}

function Cover({ src }) {
  const [failed, setFailed] = useState(null)
  if (!src || src === failed) return <b className="clip-reading"><BookOpen size={24} /> Text &amp; Aufgabe</b>
  return <img src={src} alt="" loading="lazy" onError={() => setFailed(src)} />
}

export function FilmList({ data, begin, topics, videoView, store }) {
  const section = useRef(null)
  const [view, setView] = useKept(store, 'film-list', videoView?.current || {
    query: '',
    mode: 'all',
    expanded: false,
  })
  const { query, mode, expanded } = view
  const covers = useSavedCovers()
  const online = useOnline()
  const asked = askedField(query)
  const words = query.trim() ? normal(query.trim()).split(/\s+/) : []
  const matching = entries.filter(([, f]) => !topics || f.lessons.some((id) => topics.includes(id)))
  const filtered = matching.filter(([key, f]) => {
    if (mode === 'open' && data.clips[key]) return false
    if (mode === 'saved' && !covers?.[key]) return false
    if (mode === 'bw' && typeof f.lf === 'number') return false
    if ((mode === '1' || mode === '2') && findField(f.lf).gap !== Number(mode)) return false
    if (asked) return f.lf === asked
    return words.every((word) => searchText[key].includes(word))
  })
  // Surface saved lessons first on a train while keeping all texts and exercises accessible.
  if (!online && covers) filtered.sort(([a], [b]) => Number(!!covers[b]) - Number(!!covers[a]))
  const limited = !topics && !query.trim() && mode === 'all' && !expanded
  const shown = limited ? filtered.slice(0, 4) : filtered
  const completed = matching.filter(([key]) => data.clips[key]).length
  useEffect(() => {
    if (!videoView?.current || (!covers && (!online || mode === 'saved'))) return
    const target =
      section.current?.querySelector('[data-film="' + videoView.current.key + '"]') || section.current
    videoView.current = null
    target?.focus({ preventScroll: true })
    target?.scrollIntoView({ block: 'center' })
  }, [videoView, covers, mode, online])
  if (!matching.length) return null
  return (
    <section className="videos" ref={section} tabIndex={-1} aria-label="Lernvideos">
      <div className="video-heading">
        <h3 className="withicon">
          <CirclePlay size={22} />
          Lernvideos
        </h3>
        <small>
          {completed} von {matching.length} gelöst
        </small>
      </div>
      {!topics && (
        <div className="film-filters">
          <label className="search">
            <Search size={18} />
            <input
              aria-label="Lernvideos durchsuchen"
              type="search"
              {...searchKeys}
              placeholder="Thema oder Lernfeld"
              value={query}
              onChange={(e) => setView({ ...view, query: e.target.value })}
            />
          </label>
          <select
            aria-label="Videos filtern"
            value={mode}
            onChange={(e) => setView({ ...view, mode: e.target.value })}
          >
            <option value="all">Alle</option>
            <option value="1">GAP 1</option>
            <option value="2">GAP 2</option>
            <option value="bw">BW</option>
            <option value="open">Offen</option>
            {canDownload() && <option value="saved">Offline</option>}
          </select>
        </div>
      )}
      <div className="film-grid">
        {shown.map(([key, f]) => (
          <button
            key={key}
            ref={arrive}
            data-film={key}
            onClick={() => {
              if (videoView) videoView.current = { ...view, key }
              begin({ film: key })
            }}
          >
            <span className="poster">
              <Cover key={String(online)} src={covers?.[key] || (online && '/filme/' + key + '-klein.webp')} />
              {covers?.[key] && <b className="clip-saved">Offline</b>}
              {(online || covers?.[key]) && <span>
                <CirclePlay size={18} />
                {f.duration}
              </span>}
            </span>
            <strong>
              {f.title}
              {data.clips[key] && <CircleCheck size={18} aria-label="Gelöst" />}
            </strong>
            <small>
              {nameOf(f.lf)} · {f.topic}
            </small>
          </button>
        ))}
      </div>
      {!shown.length && (
        <p role="status">
          {mode === 'saved' && !query.trim()
            ? covers ? 'Öffne ein Video und tippe auf „Offline speichern“. Dann findest du es hier.' : 'Offline-Videos werden gesucht …'
            : mode === 'open' && !query.trim() ? 'Alle Videoaufgaben gelöst!' : 'Kein passendes Video gefunden.'}
        </p>
      )}
      {!topics &&
        (mode !== 'all' || query.trim() ? (
          <button className="video-more" onClick={() => setView({ mode: 'all', query: '', expanded: false })}>
            Filter zurücksetzen
          </button>
        ) : (
          <button
            className="video-more"
            aria-expanded={expanded}
            onClick={() => {
              if (expanded) section.current?.scrollIntoView({ block: 'start' })
              setView({ ...view, expanded: !expanded })
            }}
          >
            {expanded ? 'Weniger anzeigen' : 'Alle ' + matching.length + ' Videos anzeigen'}
            <ChevronDown className={expanded ? 'rotate' : ''} size={18} />
          </button>
        ))}
    </section>
  )
}

export function Film({ session, data, update, exit, go, setModal, modal }) {
  const key = session.film,
    f = films[key]
  const [value, setValue] = useState(''),
    [result, setResult] = useState(null),
    [revealed, setRevealed] = useState(false)
  useBack(true, () => exit())
  const input = useRef(null),
    feedback = useRef(null)
  const finished = result?.kind === 'correct' || result?.kind === 'solution'
  const practice = data.clips[key] || revealed
  const answer = f.answer.toLocaleString('de-DE', { style: 'currency', currency: 'EUR' })
  const Icon = result?.kind === 'correct' ? CircleCheck : finished ? Lightbulb : CircleAlert

  useEffect(() => {
    if (!result) return
    feedback.current.focus({ preventScroll: true })
    feedback.current.scrollIntoView({ block: 'center' })
  }, [result])

  function hint(n) {
    if (key === 'rate') {
      if (n === 200)
        return '200 € sind die Zinsen im ersten Monat. Nach 400 € Tilgung bleiben 59.600 € Restschuld. Berechne darauf die Zinsen für Monat 2.'
      if (n === 400 || n === 401.33)
        return `Das ist die Tilgung im ${n === 400 ? 'ersten' : 'zweiten'} Monat. Gesucht sind die Zinsen im zweiten Monat. Rechne 59.600 € × 0,04 ÷ 12.`
      if (n === 600)
        return 'Die Rate von 600 € enthält Zinsen und Tilgung. Gesucht ist nur der Zinsanteil für einen Monat auf 59.600 €.'
      if (n === 2384) return 'Du hast den Jahreszins berechnet. Teile ihn für einen Monat durch 12.'
      if (Math.abs(n - f.answer) < 0.02)
        return 'Runde erst nach der Division durch 12 auf Cent. Die dritte Nachkommastelle ist eine 6, also rundest du die zweite Stelle auf.'
    }
    if (key === 'zins' && n === 36)
      return '36 € sind die Zinsen für 90 Tage im Video. In der Aufgabe läuft die Anlage doppelt so lange.'
    if (key === 'freistellung') {
      if (n === 350)
        return 'Du hast 25 % auf alle Zinsen gerechnet. Ziehe zuerst die noch verfügbaren 600 € ab.'
      if (n === 800) return 'Die Bemessungsgrundlage stimmt. Gesucht ist die Steuer auf diesen Betrag.'
      if (n === 211)
        return 'Du hast den Solidaritätszuschlag einbezogen. Die Aufgabe fragt nur nach der Kapitalertragsteuer.'
    }
    if (key === 'fonds') {
      if (n === 83) return 'Der Preis für einen Anteil stimmt. Wie viel kosten alle 60 Anteile zusammen?'
      if (n === 5040) return 'Das ist der reguläre Preis. Auf den Aufschlag gibt die Bank hier 25 % Rabatt.'
      if (n === 180)
        return 'Der ermäßigte Aufschlag für 60 Anteile stimmt. Addiere noch den Wert der Anteile.'
    }
    if (key === 'kasse') {
      if (n === 2330)
        return 'Dein Sollbestand stimmt. Vergleiche ihn noch mit den gezählten Scheinen und Münzen.'
      if (n === 2318.5) return 'Dein Istbestand stimmt. Wie viel fehlt bis zum Sollbestand am Schalter?'
      if (n === 30)
        return 'Die Scheine allein liegen 30 € unter dem Sollbestand. Zähle auch die Münzen zum Istbestand.'
      if (n === 188.5) return 'Prüfe die 200 € aus dem Tresor. Am Schalter erhöhen sie den Sollbestand.'
    }
    if (key === 'bezug') {
      if (n === 71.5)
        return 'Dein Mischkurs stimmt. Ziehe ihn vom Kurs der alten Aktie vor Abtrennung des Rechts ab.'
      if (n === 22.5)
        return 'Du hast den Bezugspreis vom alten Kurs abgezogen. Diese Differenz verteilt sich auf vier alte und eine neue Aktie.'
      if (n === 18)
        return 'Das ist der Wert aller vier benötigten Rechte. Gesucht ist der Wert eines einzelnen Rechts.'
      if (n === 5.62 || n === 5.63 || n === 89.38 || n === 89.37)
        return 'Prüfe den Teiler. Vier alte Aktien und eine neue sind zusammen fünf Aktien.'
      if (n === 357.5)
        return 'Die Wertsumme stimmt. Teile sie durch fünf und vergleiche den Mischkurs mit 76 €.'
      if (n === 6)
        return '6 € passen zum Video. Hier gilt ein anderes Bezugsverhältnis und auch die Preise haben sich geändert.'
    }
    if (key === 'dispo') {
      if (n === 18.75)
        return 'Das wären 10 % auf den gesamten Sollbetrag. Für die 750 € über dem Limit gelten 14 %.'
      if (n === 26.25)
        return 'Das wären 14 % auf den gesamten Sollbetrag. Für die ersten 3.000 € gelten nur 10 %.'
      if (n === 24)
        return 'Prüfe, ob du die 750 € doppelt verzinst hast. Auf diesen Teil entfallen insgesamt 14 %.'
      if (n === 15) return 'Die Zinsen bis zum Limit stimmen. Addiere die Zinsen für die restlichen 750 €.'
      if (n === 5.25) return 'Der Zins für den Mehrbetrag stimmt. Was kosten die 3.000 € innerhalb des Dispos?'
      if (n === 405) return 'Das sind die Zinsen für ein ganzes Jahr. Hier zählen nur 18 von 360 Tagen.'
      if (n === 14) return '14 € passen zum Video. Rechne hier mit dem neuen Limit und 18 Zinstagen.'
    }
    if (key === 'miete') {
      if (n === 2940)
        return 'Das ist der Ertrag für September bis Dezember. Gesucht ist der Anteil für die Monate im Folgejahr.'
      if (n === 5130 || n === 5610 || n === 8550)
        return 'Prüfe die Kaution. Die Bank muss sie zurückzahlen. Verteile nur die 7.350 € Miete auf die Monate.'
      if (n === 735) return 'Die Monatsmiete stimmt. Zähle jetzt die Monate von Januar bis einschließlich Juni.'
      if (n === 7350) return 'Die Miete für September bis Dezember hat die Bank am Stichtag schon verdient. Ziehe sie ab.'
      if (n === 3200) return '3.200 € passen zum Video. Hier beginnt der Vertrag im September und läuft bis Ende Juni.'
    }
    if (key === 'schutz') {
      if (n === 200000)
        return 'Die Summe der Einlagen stimmt. Prüfe die Grenze für Ben separat. Miras freier Spielraum lässt sich nicht übertragen.'
      if (n === 198000 || n === 210000)
        return 'Die Fondsanteile im Depot sind keine Einlagen. Rechne nur mit den Kontoguthaben und prüfe die Grenze pro Person.'
      if (n === 160000)
        return 'Das sind hier die beiden Einzelkonten. Rechne Mira und Ben noch je die Hälfte des Gemeinschaftskontos zu.'
      if (n === 88000) return 'Miras Anteil stimmt. Wie viel von Bens Guthaben ist gesetzlich gedeckt?'
      if (n === 112000) return 'Das ist Bens Guthaben. Wende die Grenze an und addiere Miras gedeckten Betrag.'
      if (n === 100000) return 'Diese Grenze gilt je Person. Addiere noch den gedeckten Betrag von Mira.'
      if (n === 12000) return 'So viel liegt bei Ben über der Grenze. Ziehe den Betrag von der Summe aller Einlagen ab.'
    }
    if (key === 'abruf') {
      if (n === 525) return 'Der Juni stimmt. Wie viel liegt nach dem Abruf am 1. Juli noch bereit?'
      if (n === 300) return 'Der Juli stimmt. Im Juni lagen noch 90.000 € mehr bereit. Addiere die Zinsen für beide Monate.'
      if (n === 1050)
        return 'So viel kosten zwei Monate mit je 210.000 €. Im Juli sinkt der ungenutzte Betrag um 90.000 €.'
      if (n === 600)
        return '600 € passen zu Nora im Film. Bei Luis gelten 0,25 % und der zweite Abruf senkt erst im Juli die Zinsen.'
      if (n === 975)
        return 'Du hast mit den ausgezahlten Beträgen gerechnet. Bereitstellungszinsen fallen hier auf den ungenutzten Teil an.'
      if (n === 1800)
        return 'Ein Teil der 360.000 € ist schon ausgezahlt. Ziehe für jeden Monat die bisherigen Auszahlungen ab.'
      if (n === 68.75)
        return 'Die 0,25 % gelten schon für einen Monat. Du musst den Betrag nicht noch einmal durch zwölf teilen.'
      if (n === 8250 || n === 82.5) return 'Prüfe das Komma. 0,25 % entsprechen dem Faktor 0,0025.'
    }
    if (key === 'karte') {
      if (n === 510)
        return 'Die volle Erstattung stimmt. Jetzt fehlt der getrennte Schadenersatz für die Abhebung vor der Sperranzeige.'
      if (n === 370)
        return 'Für die erste Abhebung stimmt dein Ergebnis. Die Bank erstattet auch die 90 € nach der Sperranzeige.'
      if (n === 410)
        return 'Du hast zweimal 50 € abgezogen. Für die zweite Abhebung nach der Sperranzeige haftet Nina hier nicht.'
      if (n === 50)
        return 'Der Schadenersatz stimmt. Gesucht ist, was Nina von der gesamten Erstattung nach dieser Zahlung bleibt.'
      if (n === 330) return '330 € passen zu Mara im Film. Bei Nina sind 420 € und 90 € zwei Abhebungen. Addiere sie zuerst.'
      if (n === 0 || n === 90)
        return 'Für die 90 € nach der Anzeige haftet Nina hier nicht. Berücksichtige auch die erste Abhebung und die Haftungsgrenze.'
    }
    return f.hint
  }
  const check = (e) => {
    e.preventDefault()
    if (finished) return
    const amount = value
      .trim()
      .replace(/^€\s*|\s*(€|Euro)$/i, '')
      .replace(/(\d)\s(?=\d{3}(?:[.,\s]|$))/g, '$1.')
    const n = amount.includes('€') ? null : parseInput(amount, '€')
    if (key === 'kasse' && /^[-−]/.test(amount) && parseInput(amount.slice(1), '€') === f.answer)
      return setResult({
        kind: 'bad',
        title: 'Die Kassendifferenz stimmt',
        detail: 'Das Minus zeigt, dass Geld fehlt. Gib den gesuchten Fehlbetrag ohne Minuszeichen ein.',
      })
    // A decimal point followed by three digits can also look like a German thousands separator.
    const raw = Number(amount.replace(',', '.'))
    if (n !== f.answer && /^\d+[.,]\d{3,}$/.test(amount) && Math.abs(raw - f.answer) < 0.01)
      return setResult({
        kind: 'bad',
        title: 'Runde auf Cent',
        detail: key === 'rate' ? hint(raw) : 'Runde das Endergebnis auf zwei Nachkommastellen.',
      })
    if (!Number.isFinite(n))
      return setResult({
        kind: 'bad',
        title: 'Eurobetrag eingeben',
        detail:
          'Gib eine Zahl mit höchstens zwei Nachkommastellen ein, zum Beispiel 12,50 oder 12.50 €. Runde erst am Ende auf Cent.',
      })
    if (n !== f.answer)
      return setResult({
        kind: 'bad',
        title: n < f.answer ? 'Dein Ergebnis ist zu niedrig' : 'Dein Ergebnis ist zu hoch',
        detail: hint(n),
      })
    setValue(n.toLocaleString('de-DE', { minimumFractionDigits: 2 }))
    const xp = practice ? 0 : 10
    const today = day()
    if (xp)
      update({
        clips: { ...data.clips, [key]: true },
        days: { ...data.days, [today]: (data.days[today] || 0) + xp },
      })
    setResult({ kind: 'correct', title: 'Richtig!', detail: f.why, xp })
  }
  function retry() {
    if (finished) {
      setValue('')
      setResult(null)
    }
    requestAnimationFrame(() => {
      input.current?.focus()
      input.current?.select()
    })
  }
  return (
    <main className="session film">
      <div className="sessionbar">
        <button className="iconbtn" aria-label="Video schließen" onClick={exit}>
          <X />
        </button>
        <small>
          {label(f.lf)} · {f.topic}
        </small>
      </div>
      <h1>{f.title}</h1>
      <FilmMedia key={key} id={key} film={f} covered={!!modal?.coach} />
      <form onSubmit={check} className="box">
        <h3>Jetzt bist du dran</h3>
        <p>{f.question}</p>
        <label className="num-input">
          Dein Ergebnis
          <span>
            <input
              ref={input}
              inputMode="decimal"
              aria-label="Dein Ergebnis in Euro"
              autoComplete="off"
              placeholder="0,00"
              disabled={finished}
              aria-invalid={result?.kind === 'bad'}
              aria-describedby={result?.kind === 'bad' ? 'film-feedback' : undefined}
              value={value}
              onChange={(e) => {
                setValue(e.target.value)
                setResult(null)
              }}
            />
            {/[€]|Euro/i.test(value) ? null : '€'}
          </span>
        </label>
        <div role="status" aria-atomic="true">
          {result && (
            <div id="film-feedback" className={'film-feedback ' + result.kind} ref={feedback} tabIndex={-1}>
              <h3 className={result.kind === 'correct' ? 'good' : undefined} data-earned={result.xp > 0 || undefined}>
                <Icon size={22} aria-hidden="true" />
                {result.title}
              </h3>
              {finished && <strong>{answer}</strong>}
              <p>{result.detail}</p>
              {finished && (
                <b>
                  {result.xp
                    ? '+10 XP · Zum ersten Mal gelöst'
                    : result.kind === 'solution'
                      ? 'Lösung angesehen · Ohne XP'
                      : 'Wiederholung · Ohne XP'}
                </b>
              )}
            </div>
          )}
        </div>
        {result?.xp > 0 && <Earned {...{ data, go, xp: result.xp }} />}
        {finished && <CoachLink kind={key} setModal={setModal} />}
        <div className="film-actions">
          {finished ? (
            <>
              <button
                type="button"
                className="primary"
                onClick={() => exit(session.pathLesson ? 'lesson' : undefined)}
              >
                {session.pathLesson ? 'Zur Lektion' : 'Fertig'} <ArrowRight size={16} />
              </button>
              <button type="button" className="secondary" onClick={retry}>
                Noch einmal üben
              </button>
            </>
          ) : result ? (
            <>
              <button type="button" className="primary" onClick={retry}>
                Eingabe ändern
              </button>
              {value.trim() && (
                <button
                  type="button"
                  className="secondary"
                  onClick={() => {
                    setRevealed(true)
                    setResult({ kind: 'solution', title: 'Lösungsweg', detail: f.why })
                  }}
                >
                  Lösung anzeigen · ohne XP
                </button>
              )}
            </>
          ) : (
            <button type="submit" className="primary">
              Antwort prüfen
            </button>
          )}
        </div>
        {!finished && (
          <small>{practice ? 'Wiederholung · Ohne XP' : '10 XP beim ersten selbstständigen Lösen'}</small>
        )}
      </form>
    </main>
  )
}
