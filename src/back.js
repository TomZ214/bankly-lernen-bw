import { useEffect, useRef } from 'react'

// The browser's back button closes the topmost layer (dialog, round, page) before it leaves the app.
// A single history entry guards all open layers, so the history does not grow while learning.
const layers = []
let guarded = !!history.state?.bankly

function guard() {
  if (!layers.length || guarded) return
  history.pushState({ bankly: true }, '')
  guarded = true
}
window.addEventListener('popstate', (e) => {
  if (e.state?.bankly) {
    guarded = true
    return
  }
  if (!guarded) return
  guarded = false
  // The guard may outlive the last layer. In this case, leave the app with the same press.
  if (!layers.length) return history.back()
  layers.at(-1).current()
  guard()
})

export function useBack(active, handler, base = false) {
  const latest = useRef(handler)
  useEffect(() => {
    latest.current = handler
  })
  useEffect(() => {
    if (!active) return
    if (base) layers.unshift(latest)
    else layers.push(latest)
    guard()
    return () => {
      layers.splice(layers.indexOf(latest), 1)
    }
  }, [active, base])
}
