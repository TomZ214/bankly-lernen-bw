import { renewLogin } from './keep-login'

export async function accountRequest(user, method, revision, file, options = {}) {
  const { auto = false, signal } = options
  const loggedIn = await renewLogin()
  if (loggedIn === undefined) throw Error('Offline')
  if (!loggedIn || loggedIn.id !== user.id) throw 401
  const headers = { 'X-Bankly-Account': user.id }
  if (revision) headers['X-Bankly-Revision'] = revision
  const body = file && JSON.stringify(file)
  if (body) headers['Content-Type'] = 'application/json'
  const res = await fetch('/.netlify/functions/' + (auto ? 'abgleich' : 'lernstand'), {
    method,
    headers,
    cache: 'no-store',
    credentials: 'same-origin',
    signal,
    body,
    keepalive: !!body && new Blob([body]).size < 60000,
  })
  if (!res.ok) throw res.status
  return res.json()
}
