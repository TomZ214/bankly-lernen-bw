// A first visit can open a lazy module before the service worker takes
// control. Wait for both the import and activation, in either order. Replay
// only static application files, never a document URL, filename or query.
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
  const replay = () => {
    for (const path of files) fetch(path, { cache: 'force-cache' }).catch(() => {})
  }
  if (serviceWorker.controller) replay()
  else serviceWorker.addEventListener('controllerchange', replay, { once: true })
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
