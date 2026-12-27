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
