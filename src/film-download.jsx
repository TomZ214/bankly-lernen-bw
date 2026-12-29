import React, { useEffect, useRef, useState } from 'react'
import { CircleCheck, Download, LoaderCircle, Trash2 } from 'lucide-react'
import { FilmPlayer } from './film-player'
import { canDownload, currentFilm, filmSize, getFilm, OfflineStartError, removeFilm, saveFilm, savedCovers } from './film-store'

export function useOnline() {
  const [online, setOnline] = useState(() => navigator.onLine !== false)
  useEffect(() => {
    const update = () => setOnline(navigator.onLine !== false)
    window.addEventListener('online', update)
    window.addEventListener('offline', update)
    return () => {
      window.removeEventListener('online', update)
      window.removeEventListener('offline', update)
    }
  }, [])
  return online
}

export function useSavedCovers() {
  const [images, show] = useState(() => canDownload() ? null : {})
  useEffect(() => {
    if (!canDownload()) return
    let disposed = false
    let urls = []
    const refresh = async () => {
      if (document.hidden) return
      const covers = await savedCovers().catch(() => [])
      if (disposed) return
      const next = Object.fromEntries(covers.map(({ id, image }) => [id, URL.createObjectURL(new Blob([image], { type: 'image/webp' }))]))
      urls.forEach((url) => URL.revokeObjectURL(url))
      urls = Object.values(next)
      show(next)
    }
    refresh()
    document.addEventListener('visibilitychange', refresh)
    return () => {
      disposed = true
      document.removeEventListener('visibilitychange', refresh)
      urls.forEach((url) => URL.revokeObjectURL(url))
    }
  }, [])
  return images
}

// Read the local version before mounting the video. A saved clip must also work
// on a train where the browser reports a connection but requests never finish.
export function FilmMedia({ id, film, covered }) {
  const online = useOnline()
  // A train losing reception must not unmount a running, buffered player.
  const [streamed, allowStream] = useState(online)
  useEffect(() => { if (online) allowStream(true) }, [online])
  const [local, setLocal] = useState(() => canDownload() ? 'loading' : 'unsupported')
  const [source, play] = useState(null)
  const [busy, setBusy] = useState(false)
  const [notice, notify] = useState('')
  const work = useRef(null)
  const controls = useRef(null)
  const status = useRef(null)
  const urls = useRef([])
  const openMovie = (movie) => {
    const url = (bytes, type) => {
      const value = URL.createObjectURL(new Blob([bytes], { type }))
      urls.current.push(value)
      return value
    }
    play({ mp4: url(movie.video, 'video/mp4'), vtt: url(movie.track, 'text/vtt'), jpg: url(movie.poster, 'image/jpeg') })
  }
  const saved = local === 'saved'
  useEffect(() => {
    if (!canDownload()) return
    let disposed = false
    getFilm(id).then((movie) => {
      if (disposed) return
      if (currentFilm(id, movie)) {
        openMovie(movie)
        setLocal('saved')
      } else setLocal(movie ? 'stale' : 'online')
    }).catch(() => {
      if (!disposed) setLocal('unsupported')
    })
    return () => {
      disposed = true
      work.current?.abort()
      urls.current.forEach((url) => URL.revokeObjectURL(url))
      urls.current = []
    }
  }, [id])

  async function toggle(remove) {
    if (work.current) return
    const controller = new AbortController()
    work.current = controller
    setBusy(remove ? 'remove' : 'download')
    notify('')
    const timer = setTimeout(() => controller.abort(), 45000)
    try {
      if (remove) await removeFilm(id)
      else {
        const movie = await saveFilm(id, controller.signal)
        if (!source && !controller.signal.aborted) openMovie(movie)
      }
      if (remove) notify('KI-Stimme · Offline-Kopie entfernt')
      if (controls.current?.contains(document.activeElement)) status.current?.focus({ preventScroll: true })
      setLocal(remove ? 'online' : 'saved')
    } catch (reason) {
      controller.abort()
      notify(remove ? 'Die lokale Kopie ließ sich nicht entfernen.'
        : reason instanceof OfflineStartError ? 'Die App ist noch nicht offline verfügbar. Lade sie mit Internet neu und versuche es noch einmal.'
        : reason.name === 'QuotaExceededError' ? 'Zu wenig Speicher. Entferne zuerst ein anderes Offline-Video.'
        : 'Speichern fehlgeschlagen. Prüfe deine Verbindung und versuche es erneut.')
    } finally {
      clearTimeout(timer)
      work.current = null
      setBusy(false)
    }
  }

  return (
    <>
      {local === 'loading' ? <div className="clip-loading" aria-label="Video wird geladen" role="status" /> :
        !streamed && !source ? (
          <p role="status">Für das Video brauchst du Internet. Den Text und die Aufgabe kannst du auch offline nutzen.</p>
        ) : <FilmPlayer src={'/filme/' + id} title={film.title} covered={covered} local={source} />}
      <div className="clip-info">
        <details className="film-notes">
          <summary>Zum Nachlesen</summary>
          <p>{film.transcript}</p>
        </details>
        {local !== 'unsupported' && local !== 'loading' && (online || saved || local === 'stale' || busy) && (
          <div className="clip-actions" ref={controls}>
            {saved || busy === 'remove' ? (
              <span className="clip-available" role="status">
                {busy ? <LoaderCircle size={18} /> : <CircleCheck size={18} />}
                {busy ? 'Entferne …' : 'Offline bereit'}
              </span>
            ) : online || busy ? (
              <button type="button" className="clip-save" onClick={() => toggle(false)} aria-disabled={!!busy}>
                {busy ? <LoaderCircle size={18} /> : <Download size={18} />}
                {busy ? 'Speichere …' : local === 'stale' ? 'Aktualisieren' : 'Offline speichern'}
              </button>
            ) : null}
            {(saved || local === 'stale') && (
              <button type="button" className="clip-delete" onClick={() => toggle(true)}
                aria-disabled={!!busy} aria-label="Offline-Kopie entfernen" title="Offline-Kopie entfernen">
                <Trash2 size={17} />
              </button>
            )}
          </div>
        )}
        <small ref={status} role="status" tabIndex={-1}>
          {notice || (local === 'stale' ? 'Die gespeicherte Version ist veraltet.' :
            ['KI-Stimme', local !== 'unsupported' && local !== 'loading' &&
              filmSize(id) + (saved ? ' auf diesem Gerät' : ' mit Untertiteln')].filter(Boolean).join(' · '))}
        </small>
      </div>
    </>
  )
}
