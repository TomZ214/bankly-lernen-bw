import assert from 'node:assert/strict'
import fs from 'node:fs'
import { chromium, webkit } from 'playwright-core'
import { handle } from './netlify/lib/backup.mjs'
import { mockStore } from './test-cloud-store.js'
import { progressOf } from './src/progress.js'

// Exercise the built UI and the real Identity SDK with fake login responses on loopback only.
const local = new URL(process.env.LOCAL_APP_URL || 'http://127.0.0.1:3000').origin
assert(['localhost', '127.0.0.1'].includes(new URL(local).hostname))
const wk = process.argv.includes('--webkit')
const origin = wk ? local.replace('http:', 'https:') : local
const browser = wk ? await webkit.launch({ executablePath: webkit.executablePath() }) :
  await chromium.launch({ executablePath: process.env.CHROMIUM || '/usr/bin/chromium', args: ['--no-sandbox'] })
const id = 'google-fixture'
const user = {
  id, email: 'google@example.invalid', confirmed_at: '2025-01-05T00:00:00Z',
  app_metadata: { provider: 'google' }, user_metadata: {},
}
const claims = Buffer.from(JSON.stringify({ sub: id, exp: Math.floor(Date.now() / 1000) + 3600 })).toString('base64url')
const session = {
  access_token: 'test.' + claims + '.fixture', refresh_token: 'fixture', expires_in: 3600, token_type: 'bearer',
}
const profileKey = 'bankly.de.v1:account:' + id
const key = 'bankly.abgleich.v1:' + id
const errors = []
const cloud = mockStore()
const manual = mockStore()
const snapshot = () => cloud.files.get(id)?.data.backup
const answers = new Map(JSON.parse(fs.readFileSync('src/early.json')).flatMap((f) =>
  f.lessons.flatMap((l) => l.q.map(([q, a]) => [q, a]))))
const url = origin + '/?lernen'
const day = '2025-08-03'
async function device(phone, seed) {
  const hardware = phone ? { level: 1, mute: true, calm: true } : { level: 3, mute: false }
  const theme = phone ? 'dark' : 'light'
  const context = await browser.newContext({
    viewport: phone ? { width: 360, height: 800 } : { width: 1280, height: 860 },
    isMobile: phone, hasTouch: phone, timezoneId: 'Europe/Berlin',
    reducedMotion: phone ? 'no-preference' : 'reduce', serviceWorkers: 'block',
  })
  const requests = []
  let interrupt
  let hold
  const page = await context.newPage()
  page.on('pageerror', (e) => errors.push(e.message))
  page.setDefaultTimeout(11000)
  // WebKit requires a secure origin to retain the SDK's Secure cookies. Serve the same
  // loopback build under HTTPS through Playwright, without relaxing any cookie checks.
  if (wk) await context.route(origin + '/**', async (route) => {
    const path = new URL(route.request().url())
    const file = await fetch(local + path.pathname + path.search)
    await route.fulfill({ status: file.status, contentType: file.headers.get('content-type'), body: Buffer.from(await file.arrayBuffer()) })
  })
  await context.route('**/.netlify/identity/**', (route) => {
    const target = new URL(route.request().url())
    const name = target.pathname.split('/').at(-1)
    if (name === 'authorize' && target.searchParams.get('provider') === 'google') {
      const location = url + '#' + new URLSearchParams(session)
      // WebKit's interception API cannot synthesize a 302.
      if (wk) return route.fulfill({ contentType: 'text/html', body: '<script>location.replace(' + JSON.stringify(location) + ')</script>' })
      return route.fulfill({ status: 302, headers: { location } })
    }
    if (name === 'settings') return route.fulfill({ json: { external: { google: true, email: true } } })
    if (name === 'user') return route.fulfill({ json: user })
    if (name === 'token') return route.fulfill({ json: session })
    if (name === 'logout') return route.fulfill({ json: {} })
    errors.push(name)
    return route.abort()
  })
  await context.route('**/.netlify/functions/**', async (route) => {
    const req = route.request()
    // WebKit's interception happens before cookies are attached to the request.
    const loggedIn = (await context.cookies(req.url())).some((c) => c.name === 'nf_jwt' && c.value === session.access_token)
    if (!loggedIn) errors.push('Missing login cookie')
    const auto = req.url().endsWith('/abgleich')
    if (auto) requests.push(req.method())
    if (auto && interrupt === req.method()) {
      interrupt = null
      return route.fulfill({ status: 503, json: {} })
    }
    if (auto && req.method() === 'GET') await hold
    const request = new Request(req.url(), { method: req.method(), headers: req.headers(), body: req.postData() || undefined })
    const response = await handle(request, async () => loggedIn ? user : null, () => auto ? cloud : manual, auto)
    await route.fulfill({ status: response.status, json: await response.json() })
  })
  await page.addInitScript(([k, data]) => {
    if (location.protocol === 'about:') return
    const base = { started: true, introduced: true, startAnimation: false }
    if (!localStorage.getItem('bankly.de.v1'))
      localStorage.setItem('bankly.de.v1', JSON.stringify({ ...base, days: { '2024-01-01': 666 } }))
    if (!localStorage.getItem(k)) localStorage.setItem(k, JSON.stringify({ ...base, ...data }))
  }, [profileKey, { theme, ...seed, runner: { ...hardware, ...seed?.runner } }])
  const text = (name) => page.getByText(name, { exact: true }).filter({ visible: true }).first().click()
  const status = (value) => page.locator('.sync-panel[data-sync="' + value + '"]').waitFor()
  const read = (k = profileKey) => page.evaluate((name) => JSON.parse(localStorage.getItem(name)), k)
  const focus = () => page.evaluate(() => dispatchEvent(new Event('focus')))
  // Headless pages do not reliably become hidden when another device is opened.
  const hidden = (value) => page.evaluate((hide) => {
    if (hide) Object.defineProperty(document, 'hidden', { configurable: true, value: true })
    else delete document.hidden
    document.dispatchEvent(new Event('visibilitychange'))
  }, value)
  const wait = (path, value) => page.waitForFunction(([k, path, value]) => {
    const obj = JSON.parse(localStorage.getItem(k))
    return path.reduce((v, field) => v?.[field], obj) === value
  }, [key, path, value])
  const edit = (values) => page.evaluate(([k, values]) => {
    localStorage.setItem(k, JSON.stringify({ ...JSON.parse(localStorage.getItem(k)), ...values }))
    dispatchEvent(new StorageEvent('storage', { key: k }))
  }, [profileKey, values])
  await page.goto(url)
  await page.locator('.profile').click()
  await page.getByText('Mit Google fortfahren').waitFor()
  assert.deepEqual(requests, [], 'No sync requests as guest')
  await text('Mit Google fortfahren')
  await status('current')
  assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), true)
  assert.equal((await read()).theme, theme)
  for (const [k, v] of Object.entries(hardware)) assert.equal((await read()).runner[k], v)
  return { context, page, text, read, edit, status, focus, hidden, wait, requests, interruptOnce: (method) => { interrupt = method }, delayChecks: (promise) => { hold = promise } }
}
try {
  const phone = await device(true, { days: { [day]: 45 }, runner: { coins: 230, best: 13, recent: ['b1-1'] } })
  assert.equal(snapshot().profile.days[day], 45)
  assert.deepEqual(snapshot().profile.runner, { coins: 230, best: 13, recent: ['b1-1'] })
  assert(!('theme' in snapshot().profile))
  assert(!JSON.stringify(snapshot()).includes('fixture'))
  assert(!('2024-01-01' in snapshot().profile.days))
  await phone.text('Im Konto sichern')
  await phone.page.getByText(/Im Konto gesichert/).waitFor()
  const backup = structuredClone(manual.files.get(id))
  const desk = await device(false)
  assert.deepEqual(progressOf(await desk.read()), snapshot().profile)
  assert.deepEqual(desk.requests, ['GET'])

  // One real lesson without a network connection. The other browser changes its goal in parallel.
  await phone.page.goto(url)
  await phone.page.locator('.activity-pick.learn').click()
  await phone.page.locator('dialog .primary').click()
  await phone.context.setOffline(true)
  for (let i = 0; i < 5; i++) {
    const question = await phone.page.locator('.session h2').innerText()
    const right = answers.get(question)
    assert(right, question)
    const labels = await phone.page.locator('.choice').allTextContents()
    const index = labels.findIndex((s) => (s.slice(1) === right) === (i > 0))
    assert(index >= 0)
    await phone.page.locator('.choice').nth(index).click()
    await phone.page.locator('.next').click()
    await phone.page.locator('.next').click()
  }
  await phone.page.locator('.results').waitFor()
  assert.equal((await phone.read()).total, 5)
  assert.equal((await phone.read()).mistakes.length, 1)
  await desk.edit({ goal: 50 })
  await desk.wait(['base', 'goal'], 50)
  assert.equal(snapshot().profile.total, 0)
  // The learner switches devices before the phone reconnects. Keep both changes
  // without reopening the phone or uploading its stale snapshot first.
  await phone.hidden(true)
  const beforeReconnect = phone.requests.length
  const check = Promise.withResolvers()
  phone.delayChecks(check.promise)
  const reconnect = phone.page.waitForRequest('**/.netlify/functions/abgleich')
  await phone.context.setOffline(false)
  assert.equal((await reconnect).method(), 'GET')
  await phone.page.evaluate(() => dispatchEvent(new Event('online')))
  check.resolve()
  await phone.wait(['base', 'total'], 5)
  assert.equal((await phone.read()).goal, 50)
  assert.equal(snapshot().profile.correct, 4)
  assert.equal(Object.values(snapshot().profile.days).reduce((a, b) => a + b, 0), 65)
  // Another online event while hidden and clean must not start a background poll.
  await phone.page.evaluate(() => dispatchEvent(new Event('online')))
  await desk.focus()
  await desk.wait(['base', 'total'], 5)
  assert.deepEqual(phone.requests.slice(beforeReconnect), ['GET', 'PUT'])
  assert.deepEqual(progressOf(await desk.read()), progressOf(await phone.read()))
  await phone.hidden(false)
  assert.equal((await desk.read()).runner.level, 3)
  assert.equal((await phone.read()).runner.level, 1)
  assert.deepEqual(manual.files.get(id), backup)

  // A legacy checkpoint has no awardDays field. Both devices now solve
  // the same case offline and one also practises on a later day.
  const before = (await phone.read()).days
  const d1 = '2026-03-30', d2 = '2026-04-04'
  const solved = { solved: { '7-buchung': true }, awardDays: { 'solved:7-buchung': d1 } }
  await phone.context.setOffline(true)
  await phone.edit({ ...solved, days: { ...before, [d1]: 15, [d2]: 25 } })
  await desk.edit({ ...solved, days: { ...before, [d1]: 15 } })
  await desk.wait(['base', 'awardDays', 'solved:7-buchung'], d1)
  await phone.context.setOffline(false)
  await phone.wait(['base', 'days', d2], 25)
  await desk.focus()
  await desk.wait(['base', 'days', d2], 25)
  assert.deepEqual(snapshot().profile.days, { ...before, [d1]: 15, [d2]: 25 })
  assert.deepEqual((await desk.read()).awardDays, solved.awardDays)
  assert.deepEqual(progressOf(await desk.read()), progressOf(await phone.read()))

  // A stale device edits its goal after the other device has moved a shared
  // award to the earlier day. Lose the first response as it comes back online.
  const credit = 'clips:zins', d3 = '2026-03-31'
  const video = (d) => ({
    clips: { zins: true }, days: { ...before, [d1]: 15, [d2]: 25, [d]: (d === d1 ? 15 : 0) + 10 },
    awardDays: { ...solved.awardDays, [credit]: d },
  })
  await phone.context.setOffline(true)
  await phone.edit(video(d1))
  await desk.edit(video(d3))
  await desk.wait(['base', 'awardDays', credit], d3)
  await desk.context.setOffline(true)
  await desk.edit({ goal: 30 })
  await desk.hidden(true)
  await phone.context.setOffline(false)
  await phone.wait(['base', 'awardDays', credit], d1)
  assert.deepEqual(snapshot().profile.days, video(d1).days)
  const hiddenStart = desk.requests.length
  desk.interruptOnce('GET')
  await desk.context.setOffline(false)
  await desk.wait(['base', 'awardDays', credit], d1)
  await desk.wait(['base', 'goal'], 30)
  assert.deepEqual(desk.requests.slice(hiddenStart), ['GET', 'GET', 'PUT'])
  assert.deepEqual(snapshot().profile.days, video(d1).days)
  assert.equal(snapshot().profile.goal, 30)
  assert.deepEqual((await desk.read()).awardDays, video(d1).awardDays)
  await desk.hidden(false)
  await desk.edit({ goal: 50 })
  await desk.wait(['base', 'goal'], 50)
  await phone.focus()
  await phone.wait(['base', 'awardDays', credit], d1)
  assert.deepEqual(progressOf(await desk.read()), progressOf(await phone.read()))

  await desk.text('Pausieren')
  await desk.status('paused')
  await desk.edit({ goal: 15 })
  await desk.page.reload()
  await desk.page.locator('.profile').click()
  await desk.status('paused')
  assert.equal(snapshot().profile.goal, 50)
  await desk.text('Abgleich aktivieren')
  await desk.wait(['base', 'goal'], 15)
  await desk.status('current')
  assert.equal(snapshot().profile.goal, 15)

  // Migration of a signed-in device that predates automatic sync.
  await phone.page.evaluate((k) => localStorage.removeItem(k), key)
  await phone.page.reload()
  await phone.page.locator('.sync-offer').waitFor()
  assert.equal((await phone.read()).goal, 50)
  assert.equal(await phone.read(key), null)
  await phone.text('Abgleich aktivieren')
  await phone.wait(['base', 'goal'], 15)
  assert.equal((await phone.read()).total, 5)
  await desk.page.locator('.sync-panel summary').click()

  // The dialog applies to the revision visible when it opened, even if a background
  // check picks up the other device's work before confirmation.
  await desk.text('Synchronisierten Lernstand löschen')
  await phone.edit({ goal: 100 })
  await phone.wait(['base', 'goal'], 100)
  await desk.focus()
  await desk.wait(['base', 'goal'], 100)
  await desk.page.locator('dialog .primary').click()
  await desk.status('changed')
  assert.equal(snapshot().profile.goal, 100)
  await desk.text('Jetzt abgleichen')
  await desk.status('current')

  // An offline deletion fails visibly and cannot be replayed automatically on reconnect.
  await desk.context.setOffline(true)
  await desk.text('Synchronisierten Lernstand löschen')
  await desk.page.locator('dialog .primary').click()
  await desk.status('removeFailed')
  await desk.context.setOffline(false)
  await desk.status('current')
  assert.equal(snapshot().profile.goal, 100)

  // An offline change on the hidden phone must not bring a deleted profile back.
  await phone.context.setOffline(true)
  await phone.edit({ goal: 30 })
  await phone.hidden(true)
  // A quiet background check may already be on the wire when deletion is confirmed.
  await desk.text('Synchronisierten Lernstand löschen')
  const release = Promise.withResolvers()
  desk.delayChecks(release.promise)
  const pending = desk.page.waitForRequest('**/.netlify/functions/abgleich')
  await desk.focus()
  assert.equal((await pending).method(), 'GET')
  await desk.page.locator('dialog .primary').click()
  release.resolve()
  await desk.status('deleted')
  const beforeDeletionCheck = phone.requests.length
  await phone.context.setOffline(false)
  await phone.wait(['mode'], 'off')
  assert.deepEqual(phone.requests.slice(beforeDeletionCheck), ['GET'])
  assert.equal(snapshot(), null)
  assert.equal((await phone.read()).goal, 30)
  assert.equal((await phone.read()).total, 5)
  assert.deepEqual(manual.files.get(id), backup)
  assert.deepEqual(errors, [])
  console.log((wk ? 'WebKit' : 'Chromium') + ' · Google-Testanmeldung, zwei Geräte, Offline-Lektion, XP, Fehlerheft, Pause, Altprofil, Sicherung und Löschen OK')
} finally {
  await browser.close()
}
