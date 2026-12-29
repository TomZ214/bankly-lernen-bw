// A first visit can open a lazy module before the service worker takes
// control. Wait for both the import and activation, in either order.
function whenControlled(serviceWorker, run) {
  if (serviceWorker.controller) run()
  else serviceWorker.addEventListener('controllerchange', run, { once: true })
}

// Keep the original response instead of downloading the sheet a second
// time. Only these public Vite URLs qualify, never a local file or a query.
const sheet = /^\/assets\/(?:usd|valuta|wiso)-[\w-]{8}\.pdf$/
export async function keepEarlySheet(loading) {
  const { serviceWorker } = navigator
  if (!serviceWorker || serviceWorker.controller || location.protocol !== 'https:') return loading
  const response = await loading
  if (response.status !== 200 || response.redirected || !response.url.startsWith(location.origin + '/assets/')) return response
  const path = response.url.slice(location.origin.length)
  if (sheet.test(path) && /^application\/pdf\b/i.test(response.headers.get('content-type'))) {
    const copy = response.clone()
    whenControlled(serviceWorker, () => {
      caches.open('bankly-1').then(store => store.put(path, copy)).catch(() => {})
    })
  }
  return response
}

const archive = /^\/assets\/past-archive-[\w-]{8}\.(?:js|css)$/
const reader = /^\/assets\/(?:paper-pdf-[\w-]{8}\.js|pdf\.worker\.min-[\w-]{8}\.mjs)$/
export async function keepEarlyModules(loading, pdf = false) {
  const { serviceWorker } = navigator
  if (!serviceWorker || serviceWorker.controller || location.protocol !== 'https:') return loading
  const result = await loading
  if (!result) return result
  const files = new Set()
  for (const { name } of performance.getEntriesByType('resource')) {
    if (!name.startsWith(location.origin + '/assets/')) continue
    const path = name.slice(location.origin.length)
    if ((pdf ? reader : archive).test(path)) files.add(path)
  }
  // An already running PDF worker has a separate resource timeline. Only
  // this early PDF case needs both scan decoders, normally loaded on demand.
  if (pdf) for (const type of ['openjpeg', 'jbig2']) files.add(__PDF_ASSETS__ + type + '_nowasm_fallback.js')
  whenControlled(serviceWorker, () => {
    for (const path of files) fetch(path, { cache: 'force-cache' }).catch(() => {})
  })
  return result
}

// Stores what Bankly needs to start without a connection (see public/sw.js). Waits until the start is over.
export function prepareOffline() {
  const { serviceWorker } = navigator
  if (!serviceWorker || location.protocol !== 'https:') return
  const prepare = () => {
    serviceWorker.controller?.postMessage('fill')
    serviceWorker.register('/sw.js', { updateViaCache: 'none' }).catch(() => {})
  }
  if (window.requestIdleCallback) window.requestIdleCallback(prepare, { timeout: 3000 })
  else setTimeout(prepare, 2500)
}
