import assert from 'node:assert/strict'
import { performance } from 'node:perf_hooks'
import { chromium } from 'playwright-core'
import { endpoint, mockStore } from './test-cloud-store.js'
import { progressOf } from './src/progress.js'
import { readFileSync } from 'node:fs'

// This exercise never contacts Netlify. It is intentionally bounded, reproducible
// and runs only against the local build and a separate, disposable in-memory store.
const base = new URL(process.env.LOCAL_APP_URL || 'http://127.0.0.1:3000')
assert(['localhost', '127.0.0.1'].includes(base.hostname) && base.protocol === 'http:')
const whole = (n) => Math.round(n * 10) / 10
function summary(values) {
  const sorted = values.slice().sort((x, y) => x - y)
  const at = (p) => whole(sorted[Math.ceil(sorted.length * p) - 1])
  return { p50: at(0.5), p95: at(0.95), max: at(1) }
}
const initial = {
  started: true, startAnimation: false, introduced: true, hints: false, theme: 'system',
  gap: 1, view: { 1: 2, 2: 8 }, subjects: [], study: false, goal: 30, date: '', days: {},
  total: 0, correct: 0, done: {}, results: [], mistakes: [], memo: {}, clips: {}, solved: {},
  cases: {}, worn: {}, vault: {}, arcade: {}, flash: {}, runner: {},
}
const fixture = JSON.parse(readFileSync('src/early.json')).flatMap((f) => f.lessons)
const day = '2025-08-03'
const history = {
  ...progressOf(initial), total: 200, correct: 160,
  done: Object.fromEntries(fixture.slice(0, 40).map((l) => [l.id, 4])),
  results: fixture.slice(0, 40).map(({ title }) => ({ title, day, total: 5, correct: 4, exam: false })),
  memo: Object.fromEntries(fixture.flatMap((l) => l.q.map((_, n) => [l.id + '-' + n, [2, day]]))),
}
async function cloudLoad(count) {
  const store = mockStore()
  const times = []
  const start = performance.now()
  await Promise.all(Array.from({ length: count }, async (_, i) => {
    const id = 'test-' + i
    const device = crypto.randomUUID()
    const file = (xp) => ({
      version: 2, receipts: { [device]: crypto.randomUUID() }, profile: { ...history, days: { [day]: xp } },
    })
    const api = endpoint(store, id, base.origin)
    const request = async (...args) => {
      const t = performance.now()
      const answer = await api(...args)
      times.push(performance.now() - t)
      return answer
    }
    const xp = 800 + i
    const empty = await request('GET')
    assert.equal(empty.revision, null)
    const first = await request('PUT', null, file(xp))
    const cached = await request('GET', first.revision)
    assert.equal(cached.unchanged, true)
    const other = await request('GET')
    assert.equal(other.backup.profile.days[day], xp)
    await request('PUT', other.revision, file(xp + 5))
    const update = await request('GET', first.revision)
    assert.equal(update.backup.profile.days[day], xp + 5)
    assert.deepEqual(Object.keys(update.backup.receipts), [device])
  }))
  assert.equal(store.files.size, count)
  assert.equal(times.length, count * 6)
  return { accounts: count, requests: times.length, totalMs: whole(performance.now() - start), handlerMs: summary(times) }
}
async function learners(browser, count) {
  const errors = []
  const contexts = await Promise.all(Array.from({ length: count }, () => browser.newContext({
    viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, serviceWorkers: 'block',
  })))
  try {
    const tabs = await Promise.all(contexts.map(async (context, index) => {
      await context.route('**/*', (route) =>
        new URL(route.request().url()).origin === base.origin ? route.continue() : route.abort(),
      )
      const page = await context.newPage()
      page.setDefaultTimeout(25000)
      page.on('pageerror', (err) => errors.push(err.message))
      page.on('response', (res) => { if (res.status() >= 400) errors.push(res.url()) })
      await page.addInitScript((profile) => {
        localStorage.setItem('bankly.de.v1', JSON.stringify(profile))
        const watch = new MutationObserver(() => {
          if (!document.querySelector('.home .activity-pick.learn')) return
          watch.disconnect()
          requestAnimationFrame(() => { window.homeAt = performance.now() })
          document.fonts.ready.then(() => { window.fontsAt = performance.now() })
        })
        watch.observe(document, { childList: true, subtree: true })
      }, { ...initial, days: { [day]: index + 10 } })
      return page
    }))
    const results = await Promise.all(tabs.map(async (p, index) => {
      await p.goto(new URL('/?lernen', base).href, { waitUntil: 'domcontentloaded' })
      await p.locator('.activity-pick.learn').click()
      await p.locator('dialog .primary').click()
      await p.locator('.choice').first().click()
      await p.locator('.next').click()
      await p.locator('.feedback').waitFor()
      const row = await p.evaluate((day) => ({
        homeAt: window.homeAt,
        fontsAt: window.fontsAt,
        fonts: performance.getEntriesByType('resource').filter((e) => e.name.endsWith('.woff2'))
          .map((e) => ({ url: e.name, from: e.initiatorType })),
        feedbackAt: performance.now(),
        xp: JSON.parse(localStorage.getItem('bankly.de.v1')).days[day],
        jsBytes: performance.getEntriesByType('resource').filter((e) => e.name.endsWith('.js')).reduce((n, e) => n + e.decodedBodySize, 0)
      }), day)
      assert.equal(row.xp, index + 10)
      assert.equal(new Set(row.fonts.map((f) => f.url)).size, 2)
      assert.deepEqual(row.fonts.map((f) => f.from), ['link', 'link'])
      assert(Number.isFinite(row.fontsAt) && row.fontsAt > 0)
      assert(Number.isFinite(row.homeAt) && row.homeAt > 0)
      return row
    }))
    assert.deepEqual(errors, [])
    return {
      learners: count, homeMs: summary(results.map((r) => r.homeAt)),
      fontsMs: summary(results.map((r) => r.fontsAt)),
      firstFeedbackMs: summary(results.map((r) => r.feedbackAt)), jsBytes: results[0].jsBytes,
    }
  } finally {
    await Promise.all(contexts.map((c) => c.close()))
  }
}
await cloudLoad(2)
for (const n of [1, 10, 25, 50]) console.log('Function (Speicher simuliert)', JSON.stringify(await cloudLoad(n)))
const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM || '/usr/bin/chromium', args: ['--no-sandbox', '--disable-dev-shm-usage'],
})
try {
  for (const n of [1, 4, 8]) console.log('Chromium (lokal)', JSON.stringify(await learners(browser, n)))
} finally {
  await browser.close()
}
