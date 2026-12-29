import { chromium } from 'playwright-core'
import assert from 'node:assert/strict'
import { handle } from './netlify/lib/backup.mjs'
import { monthlyCase } from './src/month-case.js'
import { season, equipment } from './src/season.js'

// The browser uses the real SDK against isolated fixtures. No emails or production accounts.
const user = {
  id: 'bankly-fixture',
  email: 'demo@example.invalid',
  confirmed_at: '2025-01-05T00:00:00Z',
  app_metadata: {},
  user_metadata: {},
}
const payload = Buffer.from(
  JSON.stringify({ sub: user.id, exp: Math.floor(Date.now() / 1000) + 3600 }),
).toString('base64url')
const session = {
  access_token: 'test.' + payload + '.fixture',
  refresh_token: 'fixture',
  expires_in: 3600,
  token_type: 'bearer',
}
let file,
  version = 0
const store = {
  async getWithMetadata(id) {
    assert.equal(id, user.id)
    return file || null
  },
  async setJSON(id, data, options) {
    assert.equal(id, user.id)
    if (options.onlyIfNew ? !!file : options.onlyIfMatch !== file?.etag) return { modified: false }
    file = { data, etag: String(++version) }
    return { modified: true, etag: file.etag }
  },
}
const url = process.env.LOCAL_APP_URL || 'http://127.0.0.1:3000'
const origin = new URL(url).origin
assert(['localhost', '127.0.0.1'].includes(new URL(origin).hostname))
const endpoint = origin + '/.netlify/functions/lernstand'
const api = (method, headers, identity = user, body) =>
  handle(
    new Request(endpoint, { method, headers, body }),
    async () => identity,
    () => store,
  )
const headers = { origin, 'X-Bankly-Account': user.id, 'Content-Type': 'application/json' }
assert.equal((await api('GET', headers, null)).status, 401)
assert.equal((await api('GET', headers, { id: 'different' })).status, 403)
assert.equal((await api('PUT', { ...headers, origin: 'https://example.invalid' })).status, 403)
assert.equal((await api('PUT', headers, user, '{}')).status, 400)
assert.equal((await api('DELETE', headers)).status, 428)
assert.equal((await api('GET', headers)).headers.get('Cache-Control'), 'private, no-store')
const days = { '2024-02-01': 50, '2024-02-03': 30, '2024-02-04': 20, '2024-02-06': 25, '2024-02-29': 20 }
assert(season(days, '2024-02').missions.every((r) => r.open))
assert(!season(days, '2024-03').missions.some((r) => r.open))
assert(!equipment({ days, worn: { avatar: '2024-02-7' } }).avatar)
// Four case types, 17 input variations per type. Recompute the answers from the visible statement.
for (let i = 0; i < 204; i++) {
  const month = new Date(Date.UTC(2025, i, 1)).toISOString().slice(0, 7)
  const { rows, steps } = monthlyCase(month)
  const [a, b, c] = rows.map(([, value]) => parseFloat(value.replaceAll('.', '').replace(',', '.')))
  const interest = (a * 3) / 1000
  const due = (a * 98) / 100,
    cost = Math.floor((due + 1) / 2) / 100
  const free = a - b - c,
    first = (a * 15) / 1000,
    second = ((a + first) * 16) / 1000
  const expected = [
    [interest, c - interest, a - c + interest],
    [due, cost, a - due - cost],
    [free, free / 4, (free * 3) / 4],
    [first, second, a + first + second],
  ][i % 4]
  assert.deepEqual(
    steps.map((step) => step[1]),
    expected.map((n) => Number(n.toFixed(2))),
  )
}
const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM || '/usr/bin/chromium',
  args: ['--no-sandbox'],
})
try {
  const page = await browser.newPage({ viewport: { width: 375, height: 820 } })
  page.setDefaultTimeout(7500)
  const errors = []
  page.on('pageerror', (err) => errors.push(err))
  let tokens = 'ok'
  let enabled = false,
    changed = false
  await page.route('**/.netlify/identity/**', async (route) => {
    const req = route.request()
    const path = new URL(req.url()).pathname.split('/').at(-1)
    if (path === 'authorize' && new URL(req.url()).searchParams.get('provider') === 'google')
      return route.fulfill({
        status: 302,
        headers: { location: origin + '/#' + new URLSearchParams(session).toString() },
      })
    if (path === 'settings')
      return route.fulfill(
        enabled
          ? { json: { external: { google: true, email: true }, disable_signup: false } }
          : { status: 503, json: {} },
      )
    if (path === 'signup') return route.fulfill({ json: { ...user, confirmed_at: undefined } })
    if (path === 'user') {
      if (req.method() === 'PUT') changed = true
      return route.fulfill({ json: user })
    }
    if (path === 'token' && tokens === 'offline') return route.abort()
    if (path === 'token' && tokens === 'refused') return route.fulfill({ status: 400, json: { error: 'invalid_grant' } })
    if (path === 'token' || path === 'verify') return route.fulfill({ json: session })
    if (['recover', 'logout'].includes(path)) return route.fulfill({ json: {} })
    errors.push('Unexpected route ' + path)
    return route.abort()
  })
  // This suite exercises manual copies. Automatic uploads use a separate store (see test-sync.js).
  await page.route('**/.netlify/functions/abgleich', (route) =>
    route.fulfill({ json: { revision: route.request().method() === 'GET' ? null : 'auto-1' } }),
  )
  await page.route('**/.netlify/functions/lernstand', async (route) => {
    const req = route.request()
    const res = await api(req.method(), req.headers(), user, req.postData() || undefined)
    await route.fulfill({ status: res.status, json: await res.json() })
  })
  const hit = (s) => page.locator(s).first().click()
  const text = (name) => page.getByText(name, { exact: true }).filter({ visible: true }).first().click()
  const wait = (s) => page.locator(s).first().waitFor()
  const open = () => hit('.profile')
  const fill = () => page.locator('input[name=password]').fill('fixture-only-123')
  const guestKey = 'bankly.de.v1',
    accountKey = guestKey + ':account:' + user.id
  const read = (k) => page.evaluate((key) => JSON.parse(localStorage.getItem(key)), k)
  await page.goto(url + '/?lernen')
  await open()
  await page.getByText('Erneut versuchen').waitFor()
  enabled = true
  await text('Erneut versuchen')
  await page.getByText('Mit Google fortfahren').waitFor()
  await text('Registrieren')
  await page.locator('input[name=email]').fill(user.email)
  await fill()
  await hit('.account form .primary')
  await page.getByText(/Schau in dein Postfach/).waitFor()
  await text('Passwort vergessen?')
  await hit('.account form .primary')
  await page.getByText(/Falls ein Konto/).waitFor()
  await page.evaluate(
    ({ days, key }) =>
      localStorage.setItem(key, JSON.stringify({ ...JSON.parse(localStorage.getItem(key)), days })),
    { days, key: guestKey },
  )
  await page.reload()
  await hit('.metrics')
  await text('Missionen')
  await hit('.try-prize')
  await wait('dialog .showcase')
  await hit('dialog .secondary')
  await text('Sammlung')
  assert.equal(await page.locator('.wear').count(), 6)
  for (const i of [3, 4, 5]) await page.locator('.wear').nth(i).click()
  await page.reload()
  await wait('.profile .space-fox')
  await wait('.welcome-stars svg')
  await text('Lernpfad')
  await wait('.star-path .track-stars svg')
  assert.equal(await page.locator('.track-stars path').first().evaluate((e) => getComputedStyle(e).fill), 'rgb(255, 218, 84)')
  await open()
  await page.locator('input[name=email]').fill(user.email)
  await fill()
  await hit('.account form .primary')
  await wait('.cloud-section .primary')
  assert.deepEqual((await read(accountKey)).days, {})
  assert.equal(file, undefined)
  await hit('.account .secondary')
  await hit('dialog .primary')
  assert.deepEqual((await read(accountKey)).days, days)
  await hit('.cloud-section .primary')
  await page.getByText(/Im Konto gesichert/).waitFor()
  assert.deepEqual(file.data.backup.profile.days, days)
  assert.equal(file.data.backup.profile.worn.celebration, '2024-02-8')
  assert(!JSON.stringify(file.data).includes(user.email))
  const revision = file.etag
  assert.equal((await api('PUT', headers, user, JSON.stringify(file.data.backup))).status, 409)
  file.etag = String(++version)
  assert.equal((await api('DELETE', { ...headers, 'X-Bankly-Revision': revision })).status, 409)
  await hit('.cloud-section .primary')
  await hit('dialog .primary')
  await page.getByText(/anderen Gerät wurde/).waitFor()
  await text('Übersicht neu laden')
  await wait('.cloud-section .primary')
  await text('Abmelden')
  await wait('.login-tabs')
  assert.deepEqual((await read(guestKey)).days, days)
  await page.evaluate((k) => localStorage.removeItem(k), accountKey)
  await page.goto('about:blank')
  await page.goto(url + '/#confirmation_token=fixture')
  await wait('.cloud-section .secondary')
  assert.equal(new URL(page.url()).hash, '')
  assert.deepEqual((await read(accountKey)).days, {})
  await hit('.cloud-section .secondary')
  await hit('dialog .primary')
  assert.deepEqual((await read(accountKey)).days, days)
  await text('Online-Sicherung löschen')
  await hit('dialog .primary')
  await page.getByText(/Sicherung im Konto gelöscht/).waitFor()
  assert(!file.data.backup)
  assert.deepEqual((await read(accountKey)).days, days)
  await text('Abmelden')
  await wait('.login-tabs')
  await page.goto('about:blank')
  await page.goto(url + '/#recovery_token=fixture')
  await fill()
  await hit('.account form .primary')
  await wait('.cloud-section .primary')
  assert(changed)
  await hit('.metrics')
  await page.locator('.season-choice select').selectOption('2024-02')
  for (let round = 0; round < 2; round++) {
    await hit('.case-reward')
    await page.locator('dialog input').fill('0')
    await hit('dialog .primary')
    await wait('dialog .bad')
    for (const [, value] of monthlyCase('2024-02').steps) {
      await page.locator('dialog input').fill(String(value).replace('.', ','))
      await hit('dialog .primary')
    }
    await text('Zurück zum Pass')
  }
  const result = await read(accountKey)
  assert.equal(result.cases['2024-02'], true)
  assert.match(result.awardDays['cases:2024-02'], /^\d{4}-\d\d-\d\d$/)
  assert.equal(
    Object.values(result.days).reduce((a, b) => a + b),
    160,
  )
  // Closing the app on a phone deletes the cookies of the session. Nobody may have to sign in again because of that.
  const forgetful = () => page.context().clearCookies()
  const signedIn = async () => {
    await open()
    await page.getByText(user.email).waitFor()
    await wait('.cloud-section .primary')
  }
  const inHours = async (hours) => {
    // The session is older than the hour for which its token is valid.
    const old = Buffer.from(JSON.stringify({ sub: user.id, exp: Math.floor(Date.now() / 1000) - hours * 3600 })).toString('base64url')
    await page.evaluate((jwt) => {
      for (const name of ['gotrue.user', 'bankly.sitzung']) {
        const saved = JSON.parse(localStorage.getItem(name))
        if (saved) localStorage.setItem(name, JSON.stringify({ ...saved, token: { ...saved.token, access_token: jwt } }))
      }
    }, 'test.' + old + '.fixture')
  }
  await forgetful()
  await page.reload()
  await signedIn()
  await inHours(9)
  await forgetful()
  tokens = 'offline'
  await page.reload()
  await open()
  await page.getByText(user.email).waitFor()
  // The connection is back.
  tokens = 'ok'
  await page.evaluate(() => dispatchEvent(new Event('online')))
  await page.waitForFunction(() => document.cookie.includes('nf_jwt'))
  await page.reload()
  await signedIn()
  // Only the server can end the session.
  await inHours(9)
  await forgetful()
  tokens = 'refused'
  await page.reload()
  await open()
  await wait('.login-tabs')
  assert.equal(await page.evaluate(() => localStorage.getItem('bankly.sitzung')), null)
  tokens = 'ok'
  await page.locator('input[name=email]').fill(user.email)
  await fill()
  await hit('.account form .primary')
  await signedIn()
  await text('Abmelden')
  await wait('.login-tabs')
  await page.reload()
  await open()
  await wait('.login-tabs')
  assert.equal(await page.evaluate(() => localStorage.getItem('bankly.sitzung') || localStorage.getItem('gotrue.user')), null)
  await text('Mit Google fortfahren')
  await wait('.cloud-section .primary')
  assert.equal(new URL(page.url()).hash, '')
  assert.deepEqual((await read(accountKey)).days, result.days)

  const openOfflineProfile = async () => {
    await inHours(9)
    await forgetful()
    tokens = 'offline'
    await page.reload()
    await open()
    await page.getByText(user.email).waitFor()
    // No requests to the backup store with an expired identity, even when a test store is reachable.
    await page.getByText(/Die Sicherung ist gerade nicht verfügbar/).waitFor()
    assert.equal(await page.locator('.cloud-section .primary').count(), 0)
    assert.equal(await read('gotrue.user'), null)
  }

  // The server ends the session while the learner is writing a private paper.
  await openOfflineProfile()
  await text('Prüfung')
  await hit('.exam-archive')
  await hit('.past-open')
  await hit('.paper-start')
  const clock = page.locator('.paper-clock')
  const initialTime = await clock.textContent()
  const answer = page.locator('.paper-answers textarea')
  const privateNote = 'Privater Lösungsweg 4711'
  await answer.fill(privateNote)
  await text('Antwort hinzufügen')
  await answer.fill('Zweite Antwort')
  const waitForTick = (time) => page.waitForFunction(
    (previous) => document.querySelector('.paper-clock').textContent !== previous, time,
  )
  await waitForTick(initialTime)
  assert.equal(await page.locator('.paper-detached').count(), 0)
  tokens = 'refused'
  const refused = page.waitForResponse('**/.netlify/identity/token')
  await page.evaluate(() => dispatchEvent(new Event('online')))
  assert.equal((await refused).status(), 400)
  await wait('.paper-detached')
  assert.equal(await read('bankly.sitzung'), null)
  assert.equal(await page.locator('.profile').count(), 0)
  assert.equal(await answer.inputValue(), 'Zweite Antwort')
  await hit('[aria-label="Vorige Antwort"]')
  assert.equal(await answer.inputValue(), privateNote)
  const remainingTime = await clock.textContent()
  assert.notEqual(remainingTime, initialTime)
  await waitForTick(remainingTime)
  await hit('dialog .x')
  await page.getByRole('alertdialog', { name: /Antworten/ }).waitFor()
  await text('Verwerfen')
  await page.locator('.paper-work').waitFor({ state: 'detached' })
  await open()
  await wait('.login-tabs')
  for (const key of [guestKey, accountKey]) assert(!JSON.stringify(await read(key)).includes(privateNote))
  tokens = 'ok'
  await text('Mit Google fortfahren')
  await wait('.cloud-section .primary')

  // A phone reconnects while the profile is open. Hold the renewal until after logout.
  const other = { ...user, id: 'other-fixture', email: 'other@example.invalid' }
  for (const switchAccount of [false, true]) {
    await openOfflineProfile()
    const release = Promise.withResolvers()
    const tokenUrl = '**/.netlify/identity/token'
    await page.route(
      tokenUrl,
      async (route) => {
        await release.promise
        await route.fulfill({ json: session })
      },
      { times: 1 },
    )
    const pending = page.waitForRequest(tokenUrl)
    await page.evaluate(() => dispatchEvent(new Event('online')))
    const renewal = await pending
    await text('Abmelden')
    await wait('.login-tabs')
    tokens = 'ok'
    if (switchAccount) {
      const claims = Buffer.from(JSON.stringify({ sub: other.id, exp: Math.floor(Date.now() / 1000) + 3600 })).toString('base64url')
      const second = { ...session, access_token: 'test.' + claims + '.fixture', refresh_token: 'other' }
      await page.route(tokenUrl, (route) => route.fulfill({ json: second }))
      await page.route('**/.netlify/identity/user', (route) => route.fulfill({ json: other }))
      await page.route('**/.netlify/functions/lernstand', (route) =>
        route.fulfill({ json: { revision: null } }),
      )
      await page.locator('input[name=email]').fill(other.email)
      await fill()
      await hit('.account form .primary')
      await page.getByText(other.email).waitFor()
      await wait('.cloud-section .primary')
    }
    const response = page.waitForResponse((r) => r.request() === renewal)
    release.resolve()
    await (await response).finished()
    await page.evaluate(() => new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve))))
    for (const key of ['bankly.sitzung', 'gotrue.user'])
      assert.equal((await read(key))?.id, switchAccount ? other.id : undefined, key)
    const cookies = await page.context().cookies(origin)
    assert.equal(cookies.find((c) => c.name === 'nf_refresh')?.value, switchAccount ? 'other' : undefined)
    assert.equal(cookies.some((c) => c.name === 'nf_jwt'), switchAccount)
    await page.reload()
    await open()
    if (switchAccount) await page.getByText(other.email).waitFor()
    else {
      await wait('.login-tabs')
      await text('Mit Google fortfahren')
      await wait('.cloud-section .primary')
    }
    assert.deepEqual((await read(accountKey)).days, result.days)
  }
  assert.deepEqual(errors, [])
  console.log(
    'SDK mit Testantworten, Anmeldung, privater Bogen bei Sitzungsablauf, verspätete Erneuerung nach Abmeldung und Kontowechsel, Bestätigung, Passwort, Gastprofil, Missionen, Cloud-Kopie und Versionskonflikte OK, 204 Monatsfälle geprüft',
  )
} finally {
  await browser.close()
}
