import React, { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { ChevronDown, ChevronLeft, ChevronRight, Download, Files, FolderOpen, LockKeyhole, Minus, Plus, Trash2 } from 'lucide-react'
import { keepEarlyModules, keepEarlySheet } from './offline'
import './paper-reader.css'

const accept = '.pdf,application/pdf,image/jpeg,image/png,image/webp,image/avif,image/heic,image/heif'
const isPdf = file => file.type === 'application/pdf' || /\.pdf$/i.test(file.name)
const isPhoto = file => file.type && file.type !== 'application/octet-stream'
  ? /^image\/(jpe?g|png|webp|avif|heic|heif)$/i.test(file.type)
  : /\.(jpe?g|png|webp|avif|heic|heif)$/i.test(file.name)

// Keep a single sharp canvas, even when zooming. A phone photo can be much
// larger than the usable canvas area on iOS.
function fit(canvas, { width, height }, maxScale = Infinity) {
  const scale = Math.min(maxScale, 1800 / width, 4096 / height, Math.sqrt(4000000 / (width * height)))
  if (!Number.isFinite(scale) || scale <= 0) throw new Error('Invalid page size')
  canvas.width = Math.ceil(width * scale)
  canvas.height = Math.ceil(height * scale)
  return scale
}

function Page({ pdf, image, number, zoom }) {
  const target = useRef(null)
  const [ratio, setRatio] = useState(null)
  useEffect(() => {
    let closed = false, drawing, page
    const canvas = target.current
    async function paint() {
      if (pdf) {
        page = await pdf.getPage(number)
        if (closed) return
        const scale = fit(canvas, page.getViewport({ scale: 1 }))
        drawing = page.render({ canvas, viewport: page.getViewport({ scale }) })
        await drawing.promise
      } else {
        const bitmap = await createImageBitmap(image)
        try {
          if (closed) return
          fit(canvas, bitmap, 1)
          const ctx = canvas.getContext('2d')
          ctx.fillStyle = '#fff'
          ctx.fillRect(0, 0, canvas.width, canvas.height)
          ctx.drawImage(bitmap, 0, 0, canvas.width, canvas.height)
        } finally {
          bitmap.close()
        }
      }
      if (!closed) setRatio(canvas.width / canvas.height)
    }
    paint().catch(() => {
      if (!closed) setRatio(0)
    }).finally(() => {
      drawing = null
      page?.cleanup()
    })
    return () => {
      closed = true
      drawing?.cancel()
      canvas.width = canvas.height = 0
    }
  }, [pdf, image, number])

  const previous = useRef(zoom)
  useLayoutEffect(() => {
    const view = target.current.parentElement
    const factor = zoom / previous.current
    view.scrollLeft = (view.scrollLeft + view.clientWidth / 2) * factor - view.clientWidth / 2
    view.scrollTop = (view.scrollTop + view.clientHeight / 2) * factor - view.clientHeight / 2
    previous.current = zoom
  }, [zoom])

  return (
    <>
      {ratio === null && <div className="paper-reader-wait" role="status">Seite wird geladen …</div>}
      {ratio === 0 && (
        <div className="paper-reader-issue" role="alert">
          Seite {number} lässt sich nicht anzeigen. {pdf ? 'Versuche es mit einem Bild der Seite.' : 'Versuche es mit einem JPG oder PNG.'}
        </div>
      )}
      <div className="paper-reader-view" hidden={!ratio} style={{ aspectRatio: ratio || undefined }}
        tabIndex={0} role="region" aria-label={'Seite ' + number + ', ' + zoom + ' Prozent'}>
        <canvas ref={target} style={{ width: zoom + '%' }} role="img" aria-label={'Prüfungsbogen, Seite ' + number} />
      </div>
    </>
  )
}

// Read the local text layer only while expanded. Its stream is independent
// of the canvas and its render resources, which may already be cleaned up.
function PageText({ pdf, number }) {
  const [text, setText] = useState(null)
  const [failed, setFailed] = useState(false)
  useEffect(() => {
    let closed = false, reader, page
    async function read() {
      page = await pdf.getPage(number)
      if (closed) return
      reader = page.streamTextContent().getReader()
      const parts = []
      while (!closed) {
        const { value, done } = await reader.read()
        if (closed) return
        if (done) break
        // A word can span several runs. PDF.js supplies spaces and line ends.
        for (const item of value.items) {
          if (item.str) parts.push(item.str)
          if (item.hasEOL) parts.push('\n')
        }
      }
      setText(parts.join('').trim())
    }
    read().catch(() => {
      if (!closed) setFailed(true)
    }).finally(() => {
      reader = null
      page?.cleanup()
    })
    return () => {
      closed = true
      reader?.cancel(new Error('Seitentext geschlossen')).catch(() => {})
    }
  }, [pdf, number])

  return (
    <>
      <div role="status">
        {failed ? 'Der Text dieser Seite lässt sich nicht auslesen.'
          : text === null ? 'Seitentext wird geladen …'
          : !text ? 'Diese Seite enthält keinen auslesbaren Text. Für Scans brauchst du eine PDF mit Texterkennung.'
          : 'Bei Tabellen und Spalten kann die Reihenfolge im Text abweichen.'}
      </div>
      {text && (
        <div className="paper-reader-transcript" tabIndex={0} role="region" aria-label={'Text von Seite ' + number}>
          {text}
        </div>
      )}
    </>
  )
}

// Like the worksheet, preserve keyboard focus at the first and last page.
function Tool({ label, disabled, onClick, children }) {
  return (
    <button type="button" aria-label={label} title={label} aria-disabled={disabled}
      tabIndex={disabled ? -1 : undefined} onClick={disabled ? undefined : onClick}>
      {children}
    </button>
  )
}

function Book({ files, pdf }) {
  const [number, setNumber] = useState(1)
  const [zoom, setZoom] = useState(100)
  const [showText, setShowText] = useState(false)
  const count = pdf?.numPages ?? files.length
  return (
    <>
      <div className="paper-reader-tools">
        <div>
          <Tool label="Vorige Seite" disabled={number === 1} onClick={() => setNumber(number - 1)}>
            <ChevronLeft size={19} />
          </Tool>
          <span role="status" aria-label="Seite" aria-atomic="true">{number} / {count}</span>
          <Tool label="Nächste Seite" disabled={number === count} onClick={() => setNumber(number + 1)}>
            <ChevronRight size={19} />
          </Tool>
        </div>
        <div>
          <Tool label="Verkleinern" disabled={zoom === 100} onClick={() => setZoom(zoom - 50)}>
            <Minus size={17} />
          </Tool>
          <Tool label="Auf Seitenbreite zurücksetzen" disabled={zoom === 100} onClick={() => setZoom(100)}>
            {zoom} %
          </Tool>
          <Tool label="Vergrößern" disabled={zoom === 300} onClick={() => setZoom(zoom + 50)}>
            <Plus size={17} />
          </Tool>
        </div>
      </div>
      <Page key={number} pdf={pdf} image={files[number - 1]} number={number} zoom={zoom} />
      {pdf ? (
        <details className="paper-reader-text" onToggle={event => setShowText(event.currentTarget.open)}>
          <summary>Seitentext <ChevronDown size={17} /></summary>
          {showText && <PageText key={number} pdf={pdf} number={number} />}
        </details>
      ) : (
        <div className="paper-reader-text">Für die Textansicht brauchst du eine durchsuchbare PDF. Bilder haben keine Textebene.</div>
      )}
    </>
  )
}

// Only built-in sheets have a URL. Never submit the user's files or their names.
async function sheetBytes(url, signal) {
  const response = await keepEarlySheet(fetch(url, { signal }))
  if (!response.ok || response.redirected || !/^application\/pdf\b/i.test(response.headers.get('content-type')))
    throw new Error('Sheet unavailable')
  return response.arrayBuffer()
}

function Document({ files, sheet }) {
  const [attempt, retry] = useState(0)
  const [book, setBook] = useState(null)
  useEffect(() => {
    let closed = false, task
    const controller = new AbortController()
    function release() {
      controller.abort()
      task?.destroy().catch(() => {})
      task = null
    }
    async function read() {
      if (!sheet && !isPdf(files[0])) return null
      const [{ openPaperPdf }, bytes] = await Promise.all([
        import('./paper-pdf'),
        sheet ? sheetBytes(sheet.url, controller.signal) : files[0].arrayBuffer(),
      ])
      if (closed) return
      task = openPaperPdf(bytes)
      return task.promise
    }
    keepEarlyModules(read(), true).then(pdf => {
      if (!closed) setBook({ files, pdf })
    }).catch(error => {
      if (closed) return
      release()
      if (sheet) {
        setBook({ files, message: 'Das Übungsblatt konnte nicht geladen werden. Unter „Antworten“ kannst du die Aufgaben trotzdem lesen und bearbeiten.' })
        return
      }
      let message = 'Die PDF konnte nicht geöffnet werden. Prüfe deine Verbindung oder wähle Bilder der Seiten.'
      if (error.name === 'PasswordException')
        message = 'Diese PDF ist passwortgeschützt. Wähle eine PDF ohne Passwort oder Bilder der Seiten.'
      else if (error.name === 'InvalidPDFException')
        message = 'Diese PDF ist beschädigt oder ungültig. Wähle eine andere Datei.'
      else if (['RangeError', 'NotReadableError'].includes(error.name))
        message = 'Dein Gerät konnte die Datei nicht lesen. Versuche eine kleinere PDF oder einzelne Bilder.'
      setBook({ files, message })
    })
    return () => {
      closed = true
      release()
    }
  }, [files, sheet, attempt])
  if (book?.files !== files) return <div className="paper-reader-wait" role="status">Bogen wird geöffnet …</div>
  if (book.message) return (
    <div className="paper-reader-issue" role="alert">
      {book.message}
      {sheet && <button type="button" onClick={() => { setBook(null); retry(n => n + 1) }}>Erneut versuchen</button>}
    </div>
  )
  return <Book files={files} pdf={book.pdf} />
}

export function PaperReader({ files, sheet, onChange }) {
  if (sheet) return (
    <section className="paper-reader" aria-label="Bankly-Übungsblatt">
      <div className="paper-reader-files">
        <span>Lösung auf Seite 2</span>
        <a className="past-link" href={sheet.url} download={sheet.filename}>
          <Download size={16} aria-hidden="true" /> PDF sichern
        </a>
      </div>
      <Document files={files} sheet={sheet} />
    </section>
  )
  return <PrivateReader files={files} onChange={onChange} />
}

function PrivateReader({ files, onChange }) {
  const input = useRef(null)
  const choose = useRef(null)
  const [issue, setIssue] = useState('')
  const loaded = files.length > 0
  function change(next) {
    setIssue('')
    if (next.some(isPdf) && next.length > 1) {
      setIssue('Wähle eine einzelne PDF oder mehrere Bilder derselben Prüfung.')
      return
    }
    if (next.some(file => !isPdf(file) && !isPhoto(file))) {
      setIssue('Wähle eine PDF oder Bilder im Format JPG, PNG, WebP, AVIF oder HEIC.')
      return
    }
    if (next.some(file => !file.size)) {
      setIssue('Eine der Dateien ist leer. Wähle den Bogen erneut aus.')
      return
    }
    onChange(next)
    choose.current.focus({ preventScroll: true })
  }
  return (
    <section className="paper-reader" aria-label="Prüfungsbogen">
      <input type="file" ref={input} hidden multiple accept={accept} autoComplete="off"
        aria-label="Prüfungsbogen auswählen" onChange={event => {
          const next = Array.from(event.target.files)
          event.target.value = ''
          if (next.length) change(next)
        }} />
      <div className={loaded ? 'paper-reader-files' : 'paper-reader-empty'}>
        <button type="button" ref={choose} onClick={() => input.current.click()}>
          {loaded ? <><FolderOpen size={17} /> Austauschen</> : <><Files size={21} /> PDF oder Bilder wählen</>}
        </button>
        {loaded && (
          <button type="button" onClick={() => change([])}><Trash2 size={16} /> Entfernen</button>
        )}
      </div>
      {issue && <div className="paper-reader-issue" role="alert">{issue}</div>}
      {loaded && <Document files={files} />}
      <div className="paper-reader-private">
        <LockKeyhole size={14} />
        <span>Dein Bogen bleibt auf diesem Gerät. Bankly speichert keine Kopie.</span>
      </div>
    </section>
  )
}
