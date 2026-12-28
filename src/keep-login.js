import { getUser, logout, refreshSession } from '@netlify/identity'

// Keeps people signed in. The SDK ties its session to a cookie that phones forget as soon as the app is closed, and it
// throws the session away after any failed request, even if only the network was missing. So a copy of the session stays
// here until somebody signs out or the server refuses it.
const LIVE = 'gotrue.user'
const COPY = 'bankly.sitzung'
const MARGIN = 60e3

const read = (name) => {
  try {
    const saved = JSON.parse(localStorage.getItem(name))
    return saved?.id && saved.token?.access_token && saved.token.refresh_token ? saved : null
  } catch {
    return null
  }
}
const expiry = (jwt) => {
  try {
    return JSON.parse(atob(jwt.split('.')[1].replace(/-/g, '+').replace(/_/g, '/'))).exp * 1000 || 0
  } catch {
    return 0
  }
}
const fresh = ({ token }) => expiry(token.access_token) - MARGIN > Date.now()
const cookie = (name, value) => {
  document.cookie = name + '=' + (value ? encodeURIComponent(value) : '; expires=Thu, 01 Jan 1970 00:00:00 GMT') + '; path=/; secure; samesite=lax'
}

// Call this whenever the SDK has a new session.
export function keepLogin() {
  try {
    if (read(LIVE)) localStorage.setItem(COPY, localStorage.getItem(LIVE))
  } catch {
    // Without storage the login ends with the visit.
  }
}
export const isKept = () => !!read(COPY)
function forget() {
  try {
    localStorage.removeItem(COPY)
    localStorage.removeItem(LIVE)
  } catch {
    // Nothing was saved then.
  }
  cookie('nf_jwt')
  cookie('nf_refresh')
}
// Hands a session back to the SDK.
function revive(saved) {
  const text = JSON.stringify(saved)
  localStorage.setItem(COPY, text)
  localStorage.setItem(LIVE, text)
  cookie('nf_jwt', saved.token.access_token)
  cookie('nf_refresh', saved.token.refresh_token)
  return getUser()
}

let running = null
let generation = 0
// Makes sure that the session is valid for the next request. Returns the user, null if the server ended the session, or
// undefined if it cannot be reached right now or the request is no longer relevant.
export function renewLogin() {
  if (running) return running
  const started = generation
  running = renew(started).finally(() => {
    if (started === generation) running = null
  })
  return running
}
async function renew(started) {
  let saved = read(COPY)
  if (!saved) return null
  if (read(LIVE)) {
    // Does nothing while the session is still valid.
    await refreshSession()
    const current = read(COPY)
    if (started !== generation || current?.id !== saved.id) return
    saved = current
    const live = read(LIVE)
    if (live && live.id !== saved.id) return
    if (live && fresh(live)) {
      keepLogin()
      return getUser()
    }
  }
  if (fresh(saved)) return revive(saved)
  let token
  try {
    const res = await fetch('/.netlify/identity/token', {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({ grant_type: 'refresh_token', refresh_token: saved.token.refresh_token }),
      signal: AbortSignal.timeout?.(15000),
    })
    if (res.ok) {
      token = await res.json()
      if (!token?.access_token || !token.refresh_token) return
    } else if (res.status !== 400 && res.status !== 401) return
  } catch {
    return undefined
  }
  // An old response must neither restore a signed-out user nor clear a newer session in another tab.
  const now = read(COPY)
  if (
    started !== generation ||
    now?.id !== saved.id ||
    now.token.refresh_token !== saved.token.refresh_token ||
    now.token.access_token !== saved.token.access_token
  ) return
  if (token) return revive({ ...saved, token: { ...token, expires_at: expiry(token.access_token) } })
  forget()
  return null
}

// The user of the last visit, without waiting for the network
export async function lastLogin() {
  keepLogin()
  const saved = read(COPY)
  if (!saved) return getUser()
  if (fresh(saved)) return revive(saved)
  return { id: saved.id, email: saved.email, provider: saved.app_metadata?.provider }
}
export async function endLogin() {
  const copy = localStorage.getItem(COPY)
  generation++
  running = null
  // Before the SDK reports the end, so that nobody mistakes it for a lost connection.
  localStorage.removeItem(COPY)
  try {
    await logout()
    forget()
  } catch (error) {
    if (copy && !isKept()) localStorage.setItem(COPY, copy)
    throw error
  }
}
