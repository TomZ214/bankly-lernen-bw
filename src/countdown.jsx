import React, { createContext, useContext, useEffect, useState } from 'react'

const Time = createContext('')

// Only the clock text subscribes. The question, overview grid and saved
// round check stay untouched while the learner reads or types.
export function Remaining() {
  return useContext(Time)
}

// One absolute deadline for every clock in a test. Starting another phase
// of the oral exam mounts a new Countdown with its own deadline.
export function Countdown({ end, expire, children }) {
  const [seconds, setSeconds] = useState(() => Math.max(0, Math.ceil((end - Date.now()) / 1000)))
  useEffect(() => {
    let timer
    const stop = () => {
      clearTimeout(timer)
      window.removeEventListener('pageshow', refresh)
      document.removeEventListener('visibilitychange', refresh)
    }
    const refresh = () => {
      clearTimeout(timer)
      const ms = end - Date.now()
      const left = Math.max(0, Math.ceil(ms / 1000))
      // Never add time back if the device clock is set back.
      setSeconds((old) => Math.min(old, left))
      if (!left) {
        stop()
        expire?.()
        return
      }
      // Wake when the displayed second changes, or just at the deadline
      // while hidden. Recompute from the deadline after background throttling.
      timer = setTimeout(refresh, document.hidden ? Math.min(ms, 2_147_483_647) : ms % 1000 || 1000)
    }
    window.addEventListener('pageshow', refresh)
    document.addEventListener('visibilitychange', refresh)
    refresh()
    return stop
  }, [end, expire])
  const text = Math.floor(seconds / 60) + ':' + String(seconds % 60).padStart(2, '0')
  return children == null ? text : <Time.Provider value={text}>{children}</Time.Provider>
}
