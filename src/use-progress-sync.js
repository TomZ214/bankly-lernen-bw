import { useEffect, useRef, useState } from 'react'
import { defaults, readProfile } from './model'
import { decode } from './backup'
import { progressOf, same, withProgress } from './progress'
import { exchange } from './sync'
import { accountRequest } from './account-request'

const empty = progressOf(defaults)
const validate = (backup) => {
  try {
    if (backup?.version !== 2 || !Object.keys(empty).every((key) => Object.hasOwn(backup.profile, key)))
      throw Error('Incomplete snapshot')
    // Validate the same IDs and limits as for file imports before applying or sending a profile.
    return progressOf(decode(JSON.stringify({ version: 2, profile: { ...defaults, ...backup.profile } })))
  } catch {
    throw new Error('Invalid snapshot', { cause: 'invalid' })
  }
}

const periodic = () => 120000 + Math.random() * 30000

// One queue per signed-in profile. The same normal profile and checkpoint are shared by tabs.
// The coordinator never runs for guests and the manual restore point has its own endpoint.
function connect({ user, oauth, key, profileKey, current, set, adopt }) {
  let timer, retry, active, stopped = false, queued = false, wantsRead = false, backoff = 0
  const get = () => JSON.parse(localStorage.getItem(key))
  const save = (value) => localStorage.setItem(key, JSON.stringify(value))
  const report = (status) => {
    if (stopped) return
    const saved = get()
    const next = { status, mode: saved?.mode || 'ask', time: saved?.savedAt, revision: saved?.revision }
    set((previous) => same(previous, next) ? previous : next)
  }
  const getProfile = () => {
    const saved = readProfile(profileKey)
    if (current.current.damaged || !saved || saved.damaged !== null) throw Error('Profile unavailable')
    return saved.data
  }
  const local = () => progressOf(getProfile())
  const unavailable = () => {
    if (!stopped) set({ mode: 'off', status: 'storage' })
  }
  const guard = (fn) => (...args) => {
    try {
      const result = fn(...args)
      return result instanceof Promise ? result.catch(unavailable) : result
    } catch {
      unavailable()
    }
  }
  const cancel = () => {
    clearTimeout(timer)
    clearTimeout(retry)
    queued = wantsRead = false
    active?.controller.abort()
  }
  async function run(read, removeRevision, manual = false) {
    if (stopped || get()?.mode !== 'on') return
    // A background read can be in flight while the confirmation dialog is open.
    // Deletion must not be coalesced with ordinary reads or uploads.
    const remove = !!removeRevision
    if (remove && active) cancel()
    if (active?.controller.signal.aborted) {
      await active.promise
      return run(read, removeRevision, manual)
    }
    if (active) {
      queued = true
      wantsRead ||= read
      return active.promise
    }
    clearTimeout(timer)
    clearTimeout(retry)
    if (navigator.onLine === false) return report(remove ? 'removeFailed' : 'offline')
    const controller = new AbortController()
    const { signal } = controller
    const timeout = setTimeout(() => controller.abort('timeout'), 18000)
    const perform = async () => {
      let expected = localStorage.getItem(key)
      const valid = () => {
        if (stopped || signal.aborted || current.current.damaged || localStorage.getItem(key) !== expected)
          throw Error('Stale sync')
      }
      valid()
      const state = JSON.parse(expected)
      if (state?.mode !== 'on') return 'paused'
      const request = (...args) => {
        valid()
        const [method, tag, body] = args
        return accountRequest(user, method, tag, body, { auto: true, signal })
      }
      if (remove) {
        // Only delete the revision that was shown when the user opened the dialog.
        await request('DELETE', removeRevision)
        valid()
        save({ mode: 'off', device: state.device })
        return 'deleted'
      }
      if (!read && !state.pending && same(state.base, local())) return 'current'
      return exchange({
        empty, validate, local, request, state: () => state,
        busy: () => current.current.busy,
        save(next) {
          valid()
          save(next)
          expected = JSON.stringify(next)
        },
        adopt(shared) {
          valid()
          const value = withProgress(getProfile(), shared)
          localStorage.setItem(profileKey, JSON.stringify(value))
          adopt(value)
        },
      }, read)
    }
    // A background check with an unchanged revision needs no animation or game re-render.
    if (remove || manual || !read) report(remove ? 'removing' : 'working')
    const work = navigator.locks
      ? navigator.locks.request(key, { signal }, perform)
      : perform()
    let retryUnsent = false
    const promise = work.then((result) => {
      if (signal.aborted || stopped) return
      backoff = 0
      if (result === 'again') queued = true
      report(result === 'again' ? 'working' : result)
    }).catch((error) => {
      if (stopped || (signal.aborted && signal.reason !== 'timeout')) return
      if (error?.cause === 'invalid') return report('invalid')
      if (error?.name === 'QuotaExceededError') return unavailable()
      if (remove) return report(error === 409 ? 'changed' : 'removeFailed')
      if (error === 401 || error === 403) return report('expired')
      report(navigator.onLine === false ? 'offline' : 'waiting')
      backoff = Math.min(120000, backoff ? backoff * 2 : 4000)
      retryUnsent = navigator.onLine !== false &&
        (typeof error !== 'number' || error >= 500 || error === 408 || error === 409 || error === 429)
    }).finally(() => {
      clearTimeout(timeout)
      active = null
      if (stopped || signal.aborted && signal.reason !== 'timeout') return
      if (queued) {
        const pull = wantsRead
        queued = wantsRead = false
        schedule(pull, 150)
      } else if (get()?.mode === 'on' && !document.hidden) {
        retry = setTimeout(wake, backoff || periodic())
      } else if (retryUnsent && backoff <= 16000 && hasChanges()) {
        // A network can come back before the server is reachable. Try only
        // unsent edits at 4, 8 and 16 seconds. Never poll a clean hidden tab.
        retry = setTimeout(reconnect, backoff)
      }
    })
    active = { controller, promise }
    return promise
  }

  function schedule(read, delay) {
    clearTimeout(timer)
    wantsRead ||= read
    timer = setTimeout(() => {
      const force = wantsRead
      wantsRead = false
      guard(run)(force)
    }, delay)
  }
  const hasChanges = () => {
    const state = get()
    return state?.mode === 'on' && !current.current.damaged && (state.pending || !same(local(), state.base))
  }
  const changed = guard(() => {
    if (!wantsRead && hasChanges()) schedule(false, document.hidden ? 0 : 350)
  })
  const wake = guard(() => {
    if (!document.hidden && get()?.mode === 'on') schedule(true, 80)
  })
  const flush = guard(() => {
    if (hasChanges()) return run(false)
  })
  const reconnect = guard(async () => {
    if (!document.hidden) return wake()
    // The in-flight request may still confirm the upload. Only unsent work
    // needs a revision check when the learner is already on another device.
    if (active) await active.promise
    if (!active && hasChanges()) return run(true)
  })
  const online = () => {
    backoff = 0
    return reconnect()
  }
  const visible = () => {
    if (document.hidden) {
      clearTimeout(retry)
      flush()
    } else wake()
  }
  const tab = guard((e) => {
    if (e.key !== key) return
    const state = get()
    if (state?.mode !== 'on') {
      cancel()
      report('paused')
    } else if (!active) {
      report(state.pending ? 'working' : 'current')
      if (!state.pending && !document.hidden) {
        clearTimeout(retry)
        retry = setTimeout(wake, periodic())
      }
    }
  })
  const start = guard(() => {
    const previous = get()
    const device = previous?.device || crypto.randomUUID()
    save({ ...previous, device, mode: 'on', restart: true, revision: undefined })
    report('working')
    schedule(true, 0)
  })
  const stop = guard((forget = false) => {
    cancel()
    const previous = get()
    save({ ...(forget ? { device: previous?.device } : previous), mode: 'off' })
    report('paused')
  })

  guard(() => {
    if (current.current.damaged) return report('storage')
    if (!get()) {
      // Existing sessions were promised manual uploads. Ask once before sending those local records.
      if (!oauth && !same(local(), empty)) return report('ask')
      save({ mode: 'on', device: crypto.randomUUID(), base: same(local(), empty) ? empty : null })
    }
    if (get().mode === 'on') {
      report('working')
      schedule(true, 0)
    } else report('paused')
  })()
  addEventListener('focus', wake)
  addEventListener('pageshow', wake)
  addEventListener('online', online)
  addEventListener('pagehide', flush)
  addEventListener('storage', tab)
  document.addEventListener('visibilitychange', visible)
  return {
    start, stop, changed, wake, flush,
    importGuest: guard(() => {
      cancel()
      save({ mode: 'on', device: get()?.device })
      schedule(true, 100)
    }),
    now: guard(() => run(true, false, true)),
    erase: guard((revision) => run(false, revision)),
    disconnect() {
      stopped = true
      cancel()
      removeEventListener('focus', wake)
      removeEventListener('pageshow', wake)
      removeEventListener('online', online)
      removeEventListener('pagehide', flush)
      removeEventListener('storage', tab)
      document.removeEventListener('visibilitychange', visible)
    },
  }
}

export function useProgressSync({ account, data, profileKey, busy, damaged, setProfile }) {
  const { user, callback } = account
  const id = user?.id
  const key = 'bankly.abgleich.v1:' + id
  const oauth = callback?.type === 'oauth'
  const [known] = useState(() => {
    try {
      return !!id && !!localStorage.getItem(key)
    } catch {
      return false
    }
  })
  const eligible = !!id && (user.provider === 'google' || oauth || known) && callback?.type !== 'recovery'
  const [state, set] = useState({})
  const service = useRef(null)
  const current = useRef({})
  current.current = { busy, damaged }
  useEffect(() => {
    if (!eligible || damaged) return
    const client = connect({
      user, key, profileKey, oauth, current, set,
      adopt(value) {
        setProfile((p) => p.damaged === null ? { ...p, data: value, prior: value.days } : p)
      },
    })
    service.current = client
    return () => {
      client.disconnect()
      service.current = null
    }
  }, [eligible, id, damaged])
  useEffect(() => {
    service.current?.changed()
  }, [data])
  useEffect(() => {
    if (!busy && state.status === 'deferred') service.current?.wake()
  }, [busy, state.status])
  return eligible && !damaged ? { ...state, ...service.current } : null
}
