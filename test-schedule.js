import { chromium, webkit } from 'playwright-core'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'

const url = process.env.APP_URL || 'http://127.0.0.1:3000/?lernen'
const key = 'bankly.de.v1'
const wk = process.argv.includes('--webkit')
const topics = ['early', 'late', 'bw', 'extra1', 'extra2', 'extraBW', 'praxis', 'mehr']
  .flatMap((f) => JSON.parse(readFileSync('src/' + f + '.json')))
  .flatMap((f) => f.lessons)
const correct = new Map(topics.flatMap((l) => l.q.map(([q, a]) => [q, a])))
const memo = {
  '2-0-0': [1, '2027-03-26'], // overdue
  '3-13-1': [2, '2027-03-27'],
  '3-13-2': [1, '2027-03-28'],
  '7-1-0': [0, '2027-03-28'],
  '7-1-1': [2, '2027-03-29'], // mistake, never count it twice
  '7-7-2': [3, '2027-04-04'],
  '10-10-2': [0, '2027-04-20'], // clock correction, cannot be 24 days away at step 0
  '2-12-0': [9, '2027-03-27'], // unusable
  missing: [3, '2027-03-28'],
}
const browser = wk
  ? await webkit.launch({ executablePath: webkit.executablePath() })
  : await chromium.launch({ executablePath: process.env.CHROMIUM || '/usr/bin/chromium', args: ['--no-sandbox'] })
const errors = []

try {
  for (const width of [320, 375, 1200]) {
    const p = await browser.newPage({
      viewport: { width, height: width === 320 ? 568 : 812 }, hasTouch: width < 800, isMobile: width < 800,
      colorScheme: width === 320 ? 'light' : 'dark', reducedMotion: width === 375 ? 'no-preference' : 'reduce',
      locale: 'de-DE', timezoneId: 'Europe/Berlin', serviceWorkers: 'block',
    })
    p.on('pageerror', (err) => errors.push(err))
    p.setDefaultTimeout(9500)
    await p.clock.install({ time: new Date('2027-03-27T23:30:00+01:00') })
    await p.addInitScript(([k, memo]) => localStorage.getItem(k) || localStorage.setItem(k, JSON.stringify({
      started: true, introduced: true, hints: false, startAnimation: false,
      memo, subjects: ['3-13'], mistakes: ['7-1-1'], study: true,
    })), [key, memo])
    const loc = (s) => p.locator(s)
    const text = (s) => p.getByText(s, { exact: true }).filter({ visible: true }).first().click()
    const state = () => p.evaluate((k) => JSON.parse(localStorage.getItem(k)), key)
    const chart = () => loc('.plan-chart b').allTextContents().then((items) => items.map(Number))
    const tabs = loc('.recall-plan .book-scope button')
    const answer = async (good) => {
      const expected = correct.get(await loc('.session h2').innerText())
      assert(expected)
      const labels = await loc('.choice').allTextContents()
      const index = labels.findIndex((s) => (s.slice(1) === expected) === good)
      assert(index >= 0)
      await loc('.choice').nth(index).click()
      await loc('.next').click()
      await loc('.next').click()
      await text('Zum Wiederholungsplan')
      await loc('.plan-chart').waitFor()
    }
    await p.goto(url)
    await loc('.week .plan-link').click()
    assert.deepEqual(await chart(), [3, 2, 0, 0, 0, 0, 0])
    // The future date from a clock correction is due today, but was never overdue.
    assert.match(await loc('.recall-plan').innerText(), /Davon ist eine Frage überfällig/)
    assert.equal(await loc('.plan-topics button').count(), 3)
    assert(await loc('dialog').evaluate((d) => d.scrollWidth === d.clientWidth && document.body.scrollWidth <= innerWidth))
    await loc('[aria-label="Spätere Termine"]').click()
    assert.deepEqual(await chart(), [0, 1, 0, 0, 0, 0, 0])
    assert.match(await loc('.plan-day').innerText(), /4\. April/)
    assert.doesNotMatch(await loc('.recall-plan').innerText(), /überfällig/)
    await loc('[aria-label="Frühere Termine"]').click()
    await text('Zurück zu heute')
    await tabs.nth(1).click()
    assert.deepEqual(await chart(), [2, 1, 0, 0, 0, 0, 0])
    await tabs.nth(2).click()
    assert.deepEqual(await chart(), [1, 1, 0, 0, 0, 0, 0])
    await loc('.plan-action').filter({ hasText: 'Fehlerheft' }).click()
    assert.equal(await loc('.book-subtotal').innerText(), '1 offene Frage · 1 Thema')
    await loc('dialog .x').click()
    assert.equal(await loc('.book-scope [aria-pressed=true]').innerText(), 'GAP 2')
    await tabs.last().click()
    assert.deepEqual(await chart(), [1, 1, 0, 0, 0, 0, 0])
    assert.equal((await state()).total, 0)
    await loc('.plan-chart button').nth(1).click()
    await loc('.schedule-start').click()
    await answer(true)
    assert.deepEqual((await state()).memo['3-13-2'], memo['3-13-2'])
    assert.equal(await loc('.plan-day h3').innerText(), 'Morgen')
    await text('Zurück zu heute')
    await loc('.schedule-start').click()
    await answer(true)
    assert.deepEqual((await state()).memo['3-13-1'], [3, '2027-04-10'])
    assert.deepEqual(await chart(), [0, 1, 0, 0, 0, 0, 0])
    await loc('.plan-free').waitFor()
    await loc('dialog .x').click()
    await text(width < 1131 ? 'Schule' : 'Klassenarbeit')
    await loc('.school-plan .plan-link').click()
    assert.equal(await loc('.book-scope [aria-pressed=true]').innerText(), 'Schule')
    await loc('.plan-action').filter({ hasText: 'Nächster Termin' }).click()
    await loc('.schedule-start').click()
    await answer(false)
    assert.deepEqual(await chart(), [0, 0, 0, 0, 0, 0, 0])
    const after = await state()
    assert.deepEqual(after.mistakes, ['7-1-1', '3-13-2'])
    assert.deepEqual(after.memo['3-13-2'], [0, '2027-03-28'])
    assert.equal(after.total, 3)
    assert.equal(after.correct, 2)
    assert.deepEqual(after.days, { '2027-03-27': 10 })
    await loc('dialog .x').click()
    // 23 hours later is the following evening in Berlin (start of daylight saving time).
    await p.clock.fastForward(23 * 60 * 60 * 1000)
    await p.reload()
    if (width < 1131) await loc('.hamburger').click()
    await p.locator('aside button', { hasText: 'Statistik' }).first().click()
    await loc('.memory .plan-link').click()
    assert.deepEqual(await chart(), [3, 0, 0, 0, 0, 0, 0])
    await loc('.plan-topics button').filter({ hasText: 'Soll, Haben und Erfolg' }).click()
    await answer(true)
    assert.deepEqual((await state()).memo['7-1-0'], [1, '2027-03-31'])
    assert.deepEqual(await chart(), [2, 0, 0, 1, 0, 0, 0])
    await p.close()
  }
  assert.deepEqual(errors, [])
  console.log(wk ? 'WebKit' : 'Chromium', 'Wiederholungsplan OK · 320/375/1200 · Schule, Vorabübung, Fehler, Fälligkeit, Sommerzeit und Rückkehr')
} finally {
  await browser.close()
}
