import React, { useCallback, useEffect, useState } from 'react'
import { Timer, ChevronDown, ExternalLink } from 'lucide-react'
import { Countdown } from './countdown'
import { Dialog } from './session'
import { PaperAnswers } from './paper-answers'
import { PaperReader } from './paper-reader'
import './paper-work.css'

export function PaperWork({ gap, term, subject, close, detached }) {
  // A file belongs to this one dialog. No file handles, names or notes are
  // part of the user's profile, the shared practice round or the synced data.
  const [files, setFiles] = useState([])
  const hasPaper = Boolean(subject.sheet || files.length)
  const [writing, setWriting] = useState(false)
  const [dirty, setDirty] = useState(false)
  const [end, setEnd] = useState(0)
  const [expired, setExpired] = useState(false)
  const finish = useCallback(() => setExpired(true), [])
  useEffect(() => {
    if (!dirty) return
    const warn = event => {
      event.preventDefault()
      event.returnValue = true
    }
    window.addEventListener('beforeunload', warn)
    return () => window.removeEventListener('beforeunload', warn)
  }, [dirty])
  const unsaved = dirty ? 'Deine Antworten und Punkte verwerfen?' : end && !expired ? 'Zeitlauf beenden?' : ''
  return (
    <Dialog close={close} unsaved={unsaved}>
      <div className={'paper-work' + (hasPaper ? ' with-paper' : '')}>
        {detached && (
          <p role="alert" className="paper-detached">
            Deine Anmeldung ist abgelaufen. Du kannst hier weiterschreiben und deine Antworten als TXT sichern.
          </p>
        )}
        <small className="eyebrow">{subject.minutes ? 'GAP ' + gap : 'Berufsschulabschluss'} · {term.label}</small>
        <h2 id="dialogtitle">{subject.title}</h2>
        <div className="paper-bar">
          {subject.minutes && (expired ? (
            <b className="paper-time-up" role="status">Die Zeit ist um. Deine Antworten bleiben offen.</b>
          ) : end ? (
            <b className="paper-clock" role="timer"><Timer size={18} /> Restzeit <Countdown end={end} expire={finish} /></b>
          ) : (
            <button type="button" className="paper-start" onClick={() => setEnd(Date.now() + subject.minutes * 60000)}>
              <Timer size={19} /> {subject.minutes} Min. starten
            </button>
          ))}
          {subject.hints.length > 0 && (
            <details className="paper-reminder">
              <summary>
                {subject.hints.some(hint => hint.revealsAnswer) ? 'Hinweise mit Lösung' : 'Korrektur'}
                <ChevronDown size={16} />
              </summary>
              {subject.hints.map(hint => <p key={hint.ref}><b>{hint.ref}</b> {hint.topic}</p>)}
            </details>
          )}
        </div>
        {hasPaper && (
          <div className="paper-tabs" role="group" aria-label="Ansicht wechseln">
            {['Bogen', 'Antworten'].map((name, i) => (
              <button key={name} type="button" aria-pressed={writing === !!i} onClick={e => {
                setWriting(!!i)
                e.currentTarget.closest('dialog').scrollTop = 0
              }}>{name}</button>
            ))}
          </div>
        )}
        <div
          className={'paper-columns' + (writing ? ' writing' : '')}
          onFocusCapture={e => {
            // Remember which pane the learner used in landscape before rotating back.
            if (hasPaper) setWriting(!!e.target.closest('.paper-answers'))
          }}
        >
          <div className="paper-original">
            {!hasPaper && (subject.sample ? (
              <p>
                <a className="past-link" href={subject.sample.url} target="_blank" rel="noopener noreferrer">
                  GRIPS-Auszug im Webarchiv · PDF-Seite {subject.sample.page} <ExternalLink size={16} aria-hidden="true" />
                </a>
                {subject.minutes ? 'Die Zeit gilt für den vollständigen Bogen.' : 'Nur zur Ansicht im neuen Tab.'}
              </p>
            ) : <p>Leg dein Heft bereit oder öffne den Bogen hier.</p>)}
            <PaperReader files={files} sheet={subject.sheet} onChange={next => { setFiles(next); setWriting(false) }} />
          </div>
          <PaperAnswers gap={gap} term={term} subject={subject} onDirty={setDirty} />
        </div>
      </div>
    </Dialog>
  )
}
