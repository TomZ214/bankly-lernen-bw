import React, { useEffect, useRef, useState } from 'react'
import { Captions, RotateCcw } from 'lucide-react'
import './film-player.css'

const speeds = [0.75, 1, 1.25, 1.5, 2]

// A separate caption area keeps the calculation legible above the native controls.
// The browser still renders the same WebVTT track in fullscreen or picture-in-picture.
export function FilmPlayer({ local, ...props }) {
  const video = useRef(null)
  const [copy, setCopy] = useState(local)
  useEffect(() => {
    if (!local || copy) return
    const player = video.current
    // A stream can run out of data while the browser still reports a connection.
    // Check once at download completion too, in case "waiting" has already fired.
    const buffering = () => player.readyState < player.HAVE_FUTURE_DATA
    let seekTimer
    const switchToCopy = () => {
      // WebKit can fire pause on the outgoing video before React runs cleanup.
      detach()
      setCopy({
        ...local,
        resume: {
          time: player.currentTime, play: !player.paused, muted: player.muted, rate: player.playbackRate,
          volume: player.volume, captions: player.textTracks[0]?.mode !== 'disabled', focused: document.activeElement === player,
        },
      })
    }
    const waiting = () => { if (buffering()) switchToCopy() }
    // WebKit can stay in "seeking" without emitting "waiting" when a
    // requested byte range never arrives. Let a normal buffered seek finish.
    const watchSeek = () => {
      clearTimeout(seekTimer)
      seekTimer = setTimeout(() => { if (player.seeking) switchToCopy() }, 450)
    }
    function detach() {
      clearTimeout(seekTimer)
      player.removeEventListener('seeking', watchSeek)
      player.removeEventListener('waiting', waiting)
      player.removeEventListener('pause', switchToCopy)
      player.removeEventListener('error', switchToCopy)
      window.removeEventListener('offline', switchToCopy)
    }
    if (player.paused || player.error || !navigator.onLine || buffering()) return switchToCopy()
    if (player.seeking) watchSeek()
    player.addEventListener('seeking', watchSeek)
    player.addEventListener('waiting', waiting)
    player.addEventListener('pause', switchToCopy)
    player.addEventListener('error', switchToCopy)
    window.addEventListener('offline', switchToCopy)
    return detach
  }, [local, copy])

  return <Playback {...props} video={video} local={copy} />
}

function Playback({ src, title, covered, local, video }) {
  const resume = local?.resume
  const [mode, change] = useState(resume?.captions === false ? 'disabled' : 'hidden')
  const [line, speak] = useState('')
  const [lines, prepare] = useState([])
  const [rate, speed] = useState(resume?.rate ?? 1)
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
    if (resume?.focused && document.activeElement === document.body) player.focus({ preventScroll: true })
    fail(!!player.error)
    missing(!track || file.readyState === 3)
    if (!track) return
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
    track.mode = resume?.captions === false ? 'disabled' : 'hidden'
    if (file.readyState === 2) ready()
    return () => {
      for (const [node, event, fn] of listeners) node.removeEventListener(event, fn)
    }
  }, [local, src])

  const toggle = () => {
    const track = video.current.textTracks[0]
    track.mode = track.mode === 'disabled' ? 'hidden' : 'disabled'
    change(track.mode)
  }
  return (
    <div className="learning-player">
      <div className="clip-frame">
        <video
          key={local?.mp4 ?? src}
          ref={video}
          aria-label={title}
          controls
          playsInline
          preload="metadata"
          poster={local?.jpg ?? src + '.jpg'}
          src={local?.mp4 ?? src + '.mp4'}
          onLoadedMetadata={({ currentTarget: player }) => {
            if (!resume) return
            if (player.volume !== resume.volume) player.volume = resume.volume
            player.muted = resume.muted
            player.playbackRate = resume.rate
            if (resume.time) {
              // WebKit can acknowledge a seek on a new blob at zero while
              // decoding the first frame. Retry only that first seek.
              player.addEventListener('seeked', () => {
                if (resume.time > .15 && player.currentTime < .05) player.currentTime = resume.time
              }, { once: true })
              player.currentTime = resume.time
            }
            if (resume.play && !covered) player.play().then(() => {
              // WebKit can reset mute while starting the replacement video.
              if (resume.muted && !player.muted) player.muted = true
            }).catch(() => {})
          }}
          onRateChange={(e) => speed(e.currentTarget.playbackRate)}
          onError={(e) => { if (e.target === e.currentTarget) fail(true) }}
        >
          {/* Avoid a late native track selection overriding an explicit opt-out on source change. */}
          <track kind="captions" label="Deutsch" srcLang="de" src={local?.vtt ?? src + '.vtt'}
            default={resume?.captions !== false} />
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
