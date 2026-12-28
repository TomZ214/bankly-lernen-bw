import { verifyRequestOrigin } from '@netlify/identity'

function reply(status, body = {}) {
  return Response.json(body, {
    status,
    headers: { 'Cache-Control': 'private, no-store', 'X-Content-Type-Options': 'nosniff' },
  })
}

// The function selects the store, Identity selects the key. Neither comes from the request body.
export async function handle(request, getUser, connect, automatic = false) {
  const { method, headers } = request
  if (!['GET', 'PUT', 'DELETE'].includes(method)) return reply(405)
  if (method !== 'GET' || headers.has('origin')) {
    try {
      verifyRequestOrigin(request)
    } catch {
      return reply(403)
    }
  }
  try {
    const user = await getUser()
    if (!user?.id) return reply(401)
    // Refuse stale tabs after account changes, including reads.
    if (headers.get('X-Bankly-Account') !== user.id) return reply(403)
    const files = connect()
    const revision = headers.get('X-Bankly-Revision')
    if (method === 'GET') {
      const options = { type: 'json' }
      if (automatic && revision) options.etag = revision
      const file = await files.getWithMetadata(user.id, options)
      if (options.etag && file && (file.data === null || file.etag === revision))
        return reply(200, { unchanged: true, revision })
      return reply(200, file ? { ...file.data, revision: file.etag } : { revision: null })
    }
    if (method === 'DELETE') {
      if (!revision) return reply(428)
      // A conditional empty snapshot clears the contents without racing a newer upload.
      const result = await files.setJSON(user.id, { backup: null }, { onlyIfMatch: revision })
      return reply(result.modified ? 200 : 409, { revision: result.etag })
    }
    if (!/^application\/json(?:;|$)/i.test(headers.get('content-type') || '')) return reply(415)
    const limit = 1024 * 1024
    if (Number(headers.get('content-length')) > limit) return reply(413)
    const raw = await request.arrayBuffer()
    if (raw.byteLength > limit) return reply(413)
    let backup
    try {
      backup = JSON.parse(new TextDecoder().decode(raw))
    } catch {
      return reply(400)
    }
    if (
      backup?.version !== 2 ||
      !backup.profile?.days ||
      !backup.profile?.done ||
      !Array.isArray(backup.profile?.results) ||
      (automatic && !validReceipts(backup.receipts))
    )
      return reply(400)
    const savedAt = new Date().toISOString()
    const result = await files.setJSON(
      user.id,
      { backup, savedAt },
      revision ? { onlyIfMatch: revision } : { onlyIfNew: true },
    )
    return result.modified ? reply(200, { savedAt, revision: result.etag }) : reply(409)
  } catch {
    return reply(503)
  }
}

// A receipt is a random per-installation ID paired with the last acknowledged upload ID.
function validReceipts(receipts) {
  const valid = (s) => typeof s === 'string' && /^[a-f0-9-]{36}$/.test(s)
  return receipts && typeof receipts === 'object' && !Array.isArray(receipts) &&
    Object.entries(receipts).every(([device, upload]) => valid(device) && valid(upload))
}
