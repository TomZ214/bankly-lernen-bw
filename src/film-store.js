// Public learning material is local to this browser, independent of any learning profile.
// Keep the small covers separate so opening the library never reads all the movies.
const files = __FILM_REVISIONS__
const suffixes = ['.mp4', '.vtt', '.jpg', '-klein.webp']

export function filmSize(id) {
  return (files[id].bytes / 1e6).toLocaleString('de-DE', { maximumFractionDigits: 1 }) + ' MB'
}

export function canDownload() {
  try {
    return !!(Object.keys(files).length && indexedDB && navigator.serviceWorker && window.caches && crypto.subtle)
  } catch {
    return false
  }
}

function database(write, operation) {
  return new Promise((resolve, reject) => {
    const open = indexedDB.open('bankly-filme', 1)
    let expired = false
    const timeout = setTimeout(() => {
      expired = true
      reject(Error('Speicher nicht verfügbar'))
    }, 3500)
    open.onupgradeneeded = () => {
      open.result.createObjectStore('filme')
      open.result.createObjectStore('vorschaubilder')
    }
    open.onerror = () => {
      clearTimeout(timeout)
      reject(open.error)
    }
    open.onsuccess = () => {
      clearTimeout(timeout)
      const db = open.result
      let tx
      try {
        if (expired) return
        tx = db.transaction(['filme', 'vorschaubilder'], write ? 'readwrite' : 'readonly')
        const request = operation(tx.objectStore('filme'), tx.objectStore('vorschaubilder'))
        tx.oncomplete = () => resolve(request?.result)
        tx.onabort = () => reject(tx.error || Error('Speichern fehlgeschlagen'))
      } catch (error) {
        // A synchronous error on the second put must not commit an orphaned video.
        tx?.abort()
        reject(error)
      } finally {
        db.close()
      }
    }
  })
}

export const getFilm = (id) => database(false, (films) => films.get(id))
export const currentFilm = (id, film) => film && film.version === files[id]?.version

export async function savedCovers() {
  const covers = await database(false, (_, images) => images.getAll())
  return covers.filter((item) => currentFilm(item.id, item))
}

export const removeFilm = (id) => database(true, (films, images) => {
  films.delete(id)
  images.delete(id)
})

async function prepareApp() {
  let timer
  const timeout = new Promise((_, reject) => {
    timer = setTimeout(() => reject(Error('App noch nicht bereit')), 10000)
  })
  try {
    await Promise.race([checkCache(), timeout])
  } finally {
    clearTimeout(timer)
  }
}

async function checkCache() {
  // A download can start before the idle callback that normally installs the worker.
  if (!navigator.serviceWorker.controller) {
    await navigator.serviceWorker.register('/sw.js', { updateViaCache: 'none' })
    await navigator.serviceWorker.ready
  }
  // A previous page may still be cached if the new worker couldn't finish.
  const page = await caches.match('/')
  const entry = document.querySelector('script[type="module"][src^="/assets/"]')?.getAttribute('src')
  if (!entry || !page || !(await page.text()).includes(entry) ||
      !await caches.match(entry, { ignoreVary: true })) throw Error('App noch nicht bereit')
}

export async function saveFilm(id, signal) {
  const { bytes, version } = files[id]
  const parts = await Promise.all(suffixes.map(async (suffix) => {
    const response = await fetch('/filme/' + id + suffix, { signal, credentials: 'omit', cache: 'no-cache' })
    if (response.status !== 200 || response.redirected) throw Error('Download unvollständig')
    // IndexedDB in private WebKit sessions rejects Blob values. Structured
    // cloning of ArrayBuffers works there too. Make typed Blobs at playback.
    return response.arrayBuffer()
  }))
  if (parts.reduce((sum, part) => sum + part.byteLength, 0) !== bytes) throw Error('Größe abweichend')
  const all = new Uint8Array(bytes)
  let offset = 0
  for (const part of parts) {
    all.set(new Uint8Array(part), offset)
    offset += part.byteLength
  }
  const hash = new Uint8Array(await crypto.subtle.digest('SHA-256', all))
  if (Array.from(hash, (n) => n.toString(16).padStart(2, '0')).join('') !== version) throw Error('Version abweichend')
  await prepareApp()
  if (signal.aborted) throw Error('Download abgebrochen')
  const [video, track, poster, image] = parts
  // Only surface the badge once the entire transaction, including captions, is durable.
  const movie = { video, track, poster, version }
  await database(true, (films, images) => {
    films.put(movie, id)
    images.put({ id, image, version }, id)
  })
  return movie
}
