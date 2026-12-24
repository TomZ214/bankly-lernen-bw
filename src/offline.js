// Stores what Bankly needs to start without a connection (see public/sw.js). Waits until the start is over.
export function prepareOffline() {
  const { serviceWorker } = navigator
  if (!serviceWorker || location.protocol !== 'https:') return
  setTimeout(() => {
    serviceWorker.controller?.postMessage('fill')
    serviceWorker.register('/sw.js', { updateViaCache: 'none' }).catch(() => {})
  }, 8000)
}
