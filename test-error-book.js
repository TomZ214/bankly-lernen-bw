import assert from 'node:assert/strict'
import { chromium, webkit } from 'playwright-core'

const url = process.env.APP_URL || 'http://127.0.0.1:3000/?lernen'
const key = 'bankly.de.v1'
const wk = process.argv.includes('--webkit')
const browser = wk
  ? await webkit.launch({ executablePath: webkit.executablePath() })
  : await chromium.launch({ executablePath: process.env.CHROMIUM || '/usr/bin/chromium', args: ['--no-sandbox'] })
const errors = []
const mistakes = [
  '2-12-0', '3-13-1', '3-13-3', '10-10-1', '4-2-1', '9-3-0',
  '8-0-1', '5-8-3', '12-8-0', '12-8-1', 'B-3-0', 'A-0-0',
]

async function start(width, ids) {
  const page = await browser.newPage({
    viewport: { width, height: width === 320 ? 568 : 812 },
    locale: 'de-DE', timezoneId: 'Europe/Berlin', isMobile: width < 800, hasTouch: width < 800,
    colorScheme: width === 320 ? 'light' : 'dark', reducedMotion: 'reduce', serviceWorkers: 'block',
  })
  page.on('pageerror', (err) => errors.push(err))
  page.setDefaultTimeout(9000)
  await page.addInitScript(([k, mistakes]) => {
    localStorage.getItem(k) || localStorage.setItem(k, JSON.stringify({
      started: true, introduced: true, startAnimation: false, hints: false, study: true,
      subjects: ['3-13', '10-10'], mistakes, days: {},
    }))
  }, [key, ids])
  await page.goto(url)
  const loc = (s) => page.locator(s)
  const text = (s) => page.getByText(s, { exact: true }).filter({ visible: true }).first().click()
  const profile = () => page.evaluate((k) => JSON.parse(localStorage.getItem(k)), key)
  const expectFit = () => loc('dialog').evaluate((d) => {
    if (d.scrollWidth > d.clientWidth + 1 || document.body.scrollWidth > innerWidth + 1) throw Error('Overflow')
  })
  return { page, loc, text, profile, expectFit }
}

try {
  for (const width of [320, 375, 1200]) {
    const { page, loc, text, profile, expectFit } = await start(width, mistakes)
    await text('Üben')
    await loc('.book-link').click()
    await expectFit()
    assert.equal(await loc('.book-list button').count(), 6)
    await text('Weitere Themen')
    assert.equal(await loc('.book-list button').count(), 10)
    assert.equal(await loc('.book-run').innerText(), '10 von 12 Fragen wiederholen')
    await loc('.book-scope button').nth(2).click()
    assert((await loc('.book-list small').allTextContents()).every((t) => t.startsWith('GAP 2')))
    await loc('.book-scope button').last().click()
    assert.equal(await loc('.book-subtotal').innerText(), '3 offene Fragen · 2 Themen')
    const search = loc('.error-book input')
    await search.fill('fremdwaehrung')
    assert.equal(await loc('.book-list button').count(), 1)
    await search.fill('LF10 Fremdwährung')
    assert.equal(await loc('.book-list button').count(), 1)
    await search.fill('Fremdwährung LF3')
    assert.equal(await loc('.book-list button').count(), 0)
    await search.fill('LF 3')
    assert.equal(await loc('.book-subtotal').innerText(), '2 offene Fragen · 1 Thema')
    await loc('.book-list button').click()
    const first = loc('.book-question').first()
    await first.locator('summary').click()
    await expectFit()
    assert.match(await first.locator('.book-answer').innerText(), /11\.040\s*€/)
    await first.locator('.coach-link').click()
    await loc('.coach').waitFor()
    await loc('dialog .x').click()
    await first.locator('.book-answer').waitFor()
    assert.deepEqual((await profile()).mistakes, mistakes)
    await first.locator('.book-single').click()
    await loc('.choice').filter({ hasText: '11.040' }).click()
    await loc('.next').click()
    assert.deepEqual((await profile()).mistakes, mistakes)
    await loc('.next').click()
    await text('Zum Fehlerheft')
    await loc('.book-question').waitFor()
    assert.deepEqual((await profile()).mistakes, mistakes.filter((q) => q !== '3-13-1'))
    assert.equal(Object.values((await profile()).days).reduce((a, b) => a + b, 0), 5)
    await loc('.book-back').click()
    assert.equal(await search.inputValue(), 'LF 3')
    assert.equal(await loc('.book-list button:focus').count(), 1)
    await search.fill('ZZZZ')
    await text('Alle Fehler anzeigen')
    await loc('.book-list button').filter({ hasText: 'Kartenmissbrauch' }).click()
    await loc('.error-book .secondary').filter({ hasText: 'Video' }).click()
    await loc('video').waitFor({ state: 'attached' })
    await loc('button[aria-label="Video schließen"]').click()
    await loc('.book-question').waitFor()
    assert.match(await loc('.error-book h2').innerText(), /Kartenmissbrauch/)
    assert.equal((await profile()).total, 1)
    await page.keyboard.press('Escape')
    await loc('.book-list').waitFor()
    await loc('.book-run').click()
    await loc('.choice').first().click()
    await page.waitForFunction(() => localStorage.getItem('bankly.runde:gast'))
    const ids = await page.evaluate(() => JSON.parse(localStorage.getItem('bankly.runde:gast')).ids)
    assert.equal(new Set(ids).size, 10)
    assert(ids.every((id) => mistakes.includes(id) && id !== '3-13-1'))
    await page.close()
  }
  {
    const { page, loc, text, profile } = await start(375, ['3-13-1'])
    await text('Schule')
    await loc('.book-link').click()
    assert.equal(await loc('.book-scope [aria-pressed=true]').innerText(), 'Schule')
    await loc('dialog .x').click()
    await loc('.hamburger').click()
    await page.locator('aside button', { hasText: 'Statistik' }).first().click()
    await loc('.book-link').click()
    await loc('.book-run').click()
    await loc('.choice').filter({ hasText: '11.040' }).click()
    await loc('.next').click()
    await loc('.next').click()
    await text('Zum Fehlerheft')
    await loc('.book-clear').waitFor()
    await text('Fertig')
    assert.deepEqual((await profile()).mistakes, [])
    assert.equal(await loc('.book-link').count(), 0)
    await page.close()
  }
  assert.deepEqual(errors, [])
  console.log(wk ? 'WebKit' : 'Chromium', 'Fehlerheft OK · 320/375/1200 · Suche, Schule, Statistik, Coach, Video, gezielte Korrektur, Mix und XP')
} finally {
  await browser.close()
}
