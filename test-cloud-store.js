// In-memory conditional writes with the same revision rules as the production Blobs store.
// Tests call the real Function handler. No accounts, login tokens or cloud storage are needed.
import { handle } from './netlify/lib/backup.mjs'

export function mockStore() {
  const files = new Map()
  let serial = 0
  return {
    files,
    async getWithMetadata(id, options) {
      const file = files.get(id)
      if (!file) return null
      if (options.etag === file.etag) return { data: null, etag: file.etag }
      return structuredClone(file)
    },
    async setJSON(id, data, options) {
      if (options.onlyIfNew ? files.has(id) : options.onlyIfMatch !== files.get(id)?.etag)
        return { modified: false }
      const etag = '"v' + ++serial + '"'
      files.set(id, { data: structuredClone(data), etag })
      return { modified: true, etag }
    },
  }
}

export function endpoint(store, id, origin = 'http://127.0.0.1:3000') {
  return async (method, revision, file) => {
    const headers = { origin, 'X-Bankly-Account': id, 'Content-Type': 'application/json' }
    if (revision) headers['X-Bankly-Revision'] = revision
    const req = new Request(origin + '/.netlify/functions/abgleich', {
      method, headers, body: JSON.stringify(file),
    })
    const response = await handle(req, async () => ({ id }), () => store, true)
    if (!response.ok) throw response.status
    return response.json()
  }
}
