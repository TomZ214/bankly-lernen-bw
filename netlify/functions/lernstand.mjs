import { getUser } from '@netlify/identity'
import { getStore } from '@netlify/blobs'
import { handle } from '../lib/backup.mjs'

export default async function (request) {
  return handle(request, getUser, () =>
    getStore({
      name: Netlify.env.get('CONTEXT') === 'production' ? 'bankly-backups' : 'bankly-backups-preview',
      consistency: 'strong',
    }),
  )
}
