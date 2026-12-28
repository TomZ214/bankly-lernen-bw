import { mergeProgress, same } from './progress.js'

// Each device remembers the last *shared* snapshot. Local changes remain in the normal profile.
// Write an upload receipt before sending, so even a lost response followed by a second device's
// upload cannot count the original offline work again.
export async function exchange(io, check = true) {
  let state = io.state()
  let pull = check || state.revision === undefined || !!state.pending
  for (let attempt = 0; attempt < 3; attempt++) {
    if (pull) {
      const file = await io.request('GET', state.revision)
      if (!file || (file.revision !== null && !file.revision)) throw Error('Missing revision')
      if (file.unchanged) {
        if (!state.revision || state.revision !== file.revision) throw Error('Unknown revision')
      } else {
        if (file.revision && file.backup === null && !state.restart) {
          // A deletion on another device must also stop old offline copies from reappearing.
          io.save({ mode: 'off', device: state.device })
          return 'deleted'
        }
        const remote = file.revision && file.backup !== null ? io.validate(file.backup) : null
        const local = io.local()
        const receipts = file.backup?.receipts || {}
        const delivered = state.pending && receipts[state.device] === state.pending.token
        const before = delivered ? state.pending.sent : state.base
        const merged = mergeProgress(before, local, remote, io.empty)
        if (!same(local, merged)) {
          // Never switch a course, lesson or active game out from under the learner.
          if (io.busy()) return 'deferred'
          io.adopt(io.validate({ version: 2, profile: merged }))
        }
        state = {
          mode: 'on', device: state.device, base: remote || io.empty, receipts,
          revision: file.revision, savedAt: file.savedAt,
        }
        io.save(state)
      }
    }

    const here = io.local()
    if (same(here, state.base)) {
      if (state.pending) io.save({ ...state, pending: undefined })
      return 'current'
    }
    io.validate({ version: 2, profile: here })
    const token = crypto.randomUUID()
    const receipts = { ...state.receipts, [state.device]: token }
    io.save({ ...state, pending: { token, sent: here } })
    try {
      const result = await io.request('PUT', state.revision, { version: 2, profile: here, receipts })
      if (!result?.revision) throw Error('Unconfirmed upload')
      // There may already be more answers on this device. Acknowledge only what was sent.
      io.save({ ...state, revision: result.revision, savedAt: result.savedAt, receipts, base: here, pending: undefined })
      return same(io.local(), here) ? 'current' : 'again'
    } catch (error) {
      if (error !== 409) throw error
      // An ETag mismatch is not a successful write. Fetch the winner and reconcile locally.
      pull = true
    }
  }
  throw 409
}
