import { verifyRequestOrigin } from '@netlify/identity'

function reply(status, body = {}) {
  return Response.json(body, {
    status,
    headers: { 'Cache-Control': 'private, no-store', 'X-Content-Type-Options': 'nosniff' },
  })
}

// One explicit snapshot per authenticated account. The caller never chooses a storage key.
export async function handle(request, getUser, connect) {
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
    if (method === 'GET') {
      const file = await files.getWithMetadata(user.id, { type: 'json' })
      return reply(200, file ? { ...file.data, revision: file.etag } : { revision: null })
    }
    const revision = headers.get('X-Bankly-Revision')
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
      !Array.isArray(backup.profile?.results)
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
