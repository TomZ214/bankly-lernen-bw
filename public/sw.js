// Start with the latest working version of Bankly, even if an update stalls halfway.
// Saved movies live in IndexedDB. Never cache video streams or account requests.
const STORE = 'bankly-1'
const PAGE = '/'
const PICTURES = [
  '/mark.svg',
  '/fox.webp',
  '/fino-run.svg',
  '/app.webmanifest',
  '/icons/fox-32.png',
  ...['aermel', 'arm', 'kopf', 'ohrL', 'ohrR', 'rumpf', 'schweif'].map((part) => '/fino/' + part + '.webp'),
]
const SLOW = 1500
const linked = (text) => text.match(/\/assets\/[\w.-]+/g) || []
// These Vite data and runtime chunks cannot import app features. Cache them
// normally, and keep scanning unfamiliar chunk names or hash formats.
const STATIC_CHUNK = /^\/assets\/(?:lessons|react|rolldown-runtime)-[\w-]{8}\.js$/
const SHEET = /^\/assets\/(?:usd|valuta|wiso)-[\w-]{8}\.pdf$/

// Filters in company networks and hotels like to answer everything with a page of their own.
const good = (answer) => answer.status === 200 && !/html/.test(answer.headers.get('content-type'))
// A failure may come from the memory of the browser, so the second attempt goes past it.
async function load(what, signal) {
  const answer = await fetch(what, { signal })
  return good(answer) ? answer : fetch(what, { cache: 'reload', signal })
}
async function get(store, path, signal) {
  const saved = await store.match(path, { ignoreVary: path.startsWith('/assets/') })
  if (saved && good(saved)) return saved
  const answer = await load(path, signal)
  if (!good(answer)) throw new Error(path)
  await store.put(path, answer.clone())
  return answer
}
// An installing worker and the active one share this cache. Serialize the
// entire refresh so neither can prune the other's files before publication.
let pending = Promise.resolve()
function fill(prune = true) {
  const run = () => refresh(prune)
  if (self.navigator?.locks) return self.navigator.locks.request(STORE, run)
  const next = pending.then(run)
  pending = next.catch(() => {})
  return next
}
async function refresh(prune) {
  // A stalled connection must not keep subsequent updates waiting indefinitely.
  const signal = self.AbortSignal?.timeout?.(15000)
  const store = await caches.open(STORE)
  const page = await fetch(PAGE, { cache: 'no-cache', signal })
  if (page.status !== 200 || page.redirected) return
  const html = await page.clone().text()
  const entry = new Set(linked(html))
  if (!entry.size) return
  const files = new Set(entry)
  // Reviewing a missed gate alone should never trigger a 3D download.
  const cached = (await store.keys()).map(request => [new URL(request.url).pathname, request])
  const played = cached.some(([path]) => /^\/assets\/run-(?!questions-)/.test(path))
  const reviewed = cached.some(([path]) => path.startsWith('/assets/run-questions-'))
  // Only follow optional imports already in this snapshot. Vite references
  // chunks by filename and PDF.js decoders by their versioned directory.
  const optional = new Map()
  const used = new Set()
  if (prune) for (const [path] of cached) {
    if (entry.has(path) || STATIC_CHUNK.test(path)) continue
    if (SHEET.test(path)) optional.set(path, path.slice('/assets/'.length))
    const name = path.match(/^\/assets\/(?!index-|run-)([\w.-]+(?:\/|\.(?:m?js|css)$))/)
    if (name) optional.set(path, name[1])
  }
  function remember(source) {
    for (const [path, name] of optional) {
      if (!source.includes(name)) continue
      used.add(path)
      optional.delete(path)
    }
  }
  await Promise.all([...entry].map(async (path) => {
    const asset = await get(store, path, signal)
    if (path.endsWith('.css')) {
      for (const link of linked(await asset.text())) files.add(link)
    } else if ((played || reviewed || optional.size) && path.endsWith('.js') && !STATIC_CHUNK.test(path)) {
      const source = await asset.text()
      remember(source)
      if (!played && !reviewed) return
      const game = source.match(/\brun-[\w-]+\.(js|css)/g) || []
      for (const name of game) {
        if (played || name.startsWith('run-questions-')) files.add('/assets/' + name)
      }
    }
  }))
  const extra = [...files].filter((path) => !entry.has(path))
  await Promise.all([...extra, ...PICTURES].map((path) => get(store, path, signal)))
  await store.put(PAGE, page)
  // A slow navigation may already be starting the previous version. Let the
  // idle refresh after startup remove its files, and leave newer requests alone.
  if (!prune) return
  // Iterating the Set also visits newly discovered imports, once each.
  // Neither missing modules nor a new hash should cause a download here.
  for (const path of used) {
    files.add(path)
    if (!optional.size || !/^\/assets\/[\w.-]+\.js$/.test(path)) continue
    const script = await store.match(path, { ignoreVary: true })
    if (!script) return // Cache changed under us. Defer cleanup until the next fill.
    remember(await script.text())
  }
  for (const [path, request] of cached) {
    if (path.startsWith('/assets/') && !files.has(path)) await store.delete(request)
  }
}

self.addEventListener('install', (e) => {
  self.skipWaiting()
  e.waitUntil(fill())
})
self.addEventListener('activate', (e) => e.waitUntil(self.clients.claim()))
self.addEventListener('message', (e) => {
  if (e.data === 'fill') {
    // A pending video download needs to know when it can recheck the cache.
    e.waitUntil(fill().catch(() => {}).then(() => e.ports[0]?.postMessage('done')))
  }
})

async function open(e) {
  // Read the fallback when needed. Another tab can replace the cached
  // page and remove its old modules while this request is in flight.
  const store = caches.open(STORE).catch(() => {})
  const saved = async () => (await store)?.match(PAGE)
  const online = fetch(e.request).then(async (answer) => {
    const previous = await saved()
    if (answer.status >= 500) return previous || answer
    if (!previous || answer.redirected || answer.status !== 200) return answer
    const [before, after] = await Promise.all([previous.text(), answer.clone().text()])
    if (before === after) return answer
    // Never cache a navigation URL or its response. Stage the public page
    // with its new modules before handing it to the browser.
    await fill(false)
    return (await saved()) || answer
  }).catch(async () => (await saved()) || Response.error())
  e.waitUntil(online)
  let timer
  const late = new Promise((done) => { timer = setTimeout(() => done(saved()), SLOW) })
  try {
    return (await Promise.race([online, late])) || online
  } finally {
    clearTimeout(timer)
  }
}
// Only for same-origin, content-hashed public assets. A worker fetch may omit
// Origin while module and font requests include it. Vary: Origin must not turn
// this exact local copy into a cache miss on an offline launch.
async function fixed(event) {
  const { request } = event
  const store = await caches.open(STORE)
  const saved = await store.match(request, { ignoreVary: true })
  if (saved) return saved
  const answer = await load(request)
  if (good(answer)) event.waitUntil(store.put(request, answer.clone()).catch(() => {}))
  return answer
}
// Pictures are shown at once and renewed for the next time.
async function picture(e) {
  const store = await caches.open(STORE)
  const online = fetch(e.request).then((answer) => {
    if (good(answer)) store.put(e.request, answer.clone()).catch(() => {})
    return answer
  })
  const saved = await store.match(e.request)
  if (!saved) return online
  e.waitUntil(online.catch(() => {}))
  return saved
}
// Models and textures have a per-file revision. Unversioned requests
// from older tabs retain their network-first behaviour.
async function gameAsset(event) {
  const { request } = event
  const store = await caches.open(STORE)
  const versioned = /^\?v=[a-f0-9]{16}$/.test(new URL(request.url).search)
  const saved = await store.match(request)
  if (saved && versioned) return saved
  const answer = await load(request).catch((error) => {
    if (saved) return saved
    throw error
  })
  if (!good(answer)) return saved || answer
  if (answer !== saved) {
    const copy = answer.clone()
    event.waitUntil((async () => {
      const old = versioned ? await store.keys(request, { ignoreSearch: true }) : []
      await store.put(request, copy)
      for (const previous of old) if (previous.url !== request.url) await store.delete(previous)
    })().catch(() => {}))
  }
  return answer
}
self.addEventListener('fetch', (e) => {
  const { request } = e
  const { origin, pathname, search } = new URL(request.url)
  if (request.method !== 'GET' || origin !== location.origin || request.headers.has('range')) return
  if (pathname.startsWith('/.netlify') || pathname === '/sw.js') return
  if (/\.pdf$/i.test(pathname) && (search || !SHEET.test(pathname))) return
  // A saved movie needs today's cover, not the older one from the gallery cache.
  if (pathname.startsWith('/filme/') && request.cache === 'no-cache') return
  if (request.mode === 'navigate') {
    if (pathname === PAGE || pathname === '/index.html') e.respondWith(open(e))
  } else if (pathname.startsWith('/assets/')) e.respondWith(fixed(e))
  else if (pathname.startsWith('/lauf/')) e.respondWith(gameAsset(e))
  else if (/\.(webp|png|svg|ico|webmanifest)$/.test(pathname)) e.respondWith(picture(e))
})
