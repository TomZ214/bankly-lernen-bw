import { getUser } from '@netlify/identity'
import { getStore } from '@netlify/blobs'
import { handle } from '../lib/backup.mjs'

// A separate snapshot lets a learner keep a manual restore point, even when sync is on.
export default async function (request) {
  return handle(request, getUser, () =>
    getStore({
      name: Netlify.env.get('CONTEXT') === 'production' ? 'bankly-progress' : 'bankly-progress-preview',
      consistency: 'strong',
    }), true)
}
