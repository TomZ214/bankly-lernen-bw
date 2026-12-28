import React, { useEffect, useRef, useState } from 'react'
import { Captions, RotateCcw } from 'lucide-react'
import './film-player.css'

const speeds = [0.75, 1, 1.25, 1.5, 2]

// A separate caption area keeps the calculation legible above the native controls.
// The browser still renders the same WebVTT track in fullscreen or picture-in-picture.
export function FilmPlayer({ src, title, covered }) {
  const video = useRef(null)
  const [mode, change] = useState('hidden')
  const [line, speak] = useState('')
  const [lines, prepare] = useState([])
  const [rate, speed] = useState(1)
  const [problem, fail] = useState(false)
  const [noTrack, missing] = useState(false)
  useEffect(() => {
    if (covered) video.current?.pause()
  }, [covered])
  useEffect(() => {
    const player = video.current
    const tracks = player.textTracks
    const file = player.querySelector('track')
    const track = file.track
    if (player.error) fail(true)
    if (!track) return missing(true)
    const sync = () => {
      const current = track.activeCues?.[0] || (player.currentTime === 0 && track.cues?.[0])
      speak(current?.text || '')
      change(track.mode)
    }
    const ready = () => {
      prepare(Array.from(track.cues || [], (cue) => cue.text))
      sync()
    }
    const useNative = () => {
      if (track.mode === 'hidden') track.mode = 'showing'
      sync()
    }
    const inline = () => {
      if (track.mode === 'showing') track.mode = 'hidden'
      sync()
    }
    const fullscreen = () => document.fullscreenElement === player ? useNative() : inline()
    const listeners = [
      [file, 'load', ready],
      [file, 'error', () => missing(true)],
      [track, 'cuechange', sync],
      [tracks, 'change', sync],
      [player, 'seeked', sync],
      [player, 'webkitbeginfullscreen', useNative],
      [player, 'webkitendfullscreen', inline],
      [player, 'enterpictureinpicture', useNative],
      [player, 'leavepictureinpicture', inline],
      [document, 'fullscreenchange', fullscreen],
    ]
    for (const [node, event, fn] of listeners) node.addEventListener(event, fn)
    // WebKit can leave even a default track disabled until a language is selected.
    track.mode = 'hidden'
    if (file.readyState === 2) ready()
    if (file.readyState === 3) missing(true)
    return () => {
      for (const [node, event, fn] of listeners) node.removeEventListener(event, fn)
    }
  }, [])

  const toggle = () => {
    const track = video.current.textTracks[0]
    track.mode = track.mode === 'disabled' ? 'hidden' : 'disabled'
    change(track.mode)
  }
  return (
    <div className="learning-player">
      <div className="clip-frame">
        <video
          ref={video}
          aria-label={title}
          controls
          playsInline
          preload="metadata"
          poster={src + '.jpg'}
          src={src + '.mp4'}
          onRateChange={(e) => speed(e.currentTarget.playbackRate)}
          onError={(e) => { if (e.target === e.currentTarget) fail(true) }}
        >
          <track kind="captions" label="Deutsch" srcLang="de" src={src + '.vtt'} default />
        </video>
        {mode === 'hidden' && !problem && !noTrack && (
          <div className="clip-caption" aria-live="off">
            {/* Reserve space for the longest cue at the current width to avoid shifting the exercise. */}
            {lines.map((text, i) => <span key={i} aria-hidden="true" data-size={text} />)}
            <span>{line}</span>
          </div>
        )}
      </div>
      {(problem || noTrack) && (
        <p role="status">
          {problem ? 'Das Video ist gerade nicht verfügbar.' : 'Die Untertitel konnten nicht geladen werden.'}
          {' '}Die Erklärung findest du unter „Zum Nachlesen“.
        </p>
      )}
      {!problem && (
        <div className="clip-tools" role="group" aria-label="Wiedergabe">
          <button type="button" onClick={() => { video.current.currentTime = Math.max(0, video.current.currentTime - 5) }}
            aria-label="5 Sekunden zurück">
            <RotateCcw size={17} /> 5 s
          </button>
          {!noTrack && (
            <button type="button" onClick={toggle} aria-pressed={mode !== 'disabled'}>
              <Captions size={20} /> Untertitel
            </button>
          )}
          <select
            aria-label="Wiedergabegeschwindigkeit"
            value={rate}
            onChange={(e) => { video.current.playbackRate = Number(e.target.value) }}
          >
            {(speeds.includes(rate) ? speeds : [...speeds, rate]).map((v) => (
              <option key={v} value={v}>{v.toLocaleString('de-DE')} ×</option>
            ))}
          </select>
        </div>
      )}
    </div>
  )
}
