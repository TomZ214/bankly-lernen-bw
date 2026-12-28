import { useState } from 'react'

// What somebody has typed or opened on a page is still there when a round started from it ends.
// The store belongs to the page and is emptied as soon as another one opens.
export function useKept(store, name, first) {
  const [value, set] = useState(() => store?.current[name] ?? first)
  const change = (next) => {
    if (store) store.current[name] = next
    set(next)
  }
  return [value, change]
}
