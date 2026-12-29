import assert from 'node:assert/strict'
import { chromium, webkit } from 'playwright-core'

const url = process.env.APP_URL || 'http://127.0.0.1:3000/?lernen'
const wk = process.argv.includes('--webkit')
const browser = wk
  ? await webkit.launch({ executablePath: webkit.executablePath() })
  : await chromium.launch({ executablePath: process.env.CHROMIUM || '/usr/bin/chromium', args: ['--no-sandbox'] })

try {
  const subjects = ['2-12', '4-2']
  const page = await browser.newPage({
    viewport: { width: 320, height: 630 },
    isMobile: true, hasTouch: true, reducedMotion: 'reduce', locale: 'de-DE', colorScheme: wk ? 'light' : 'dark',
  })
  const errors = []
  page.on('pageerror', (err) => errors.push(err.message))
  page.setDefaultTimeout(11000)
  const find = (selector) => page.locator(selector)
  const state = () => page.evaluate(() => JSON.parse(localStorage.getItem('bankly.de.v1')))
  await page.addInitScript((subjects) => {
    if (!localStorage.getItem('bankly.de.v1')) localStorage.setItem('bankly.de.v1', JSON.stringify({
      started: true, introduced: true, startAnimation: false, hints: false, subjects, study: true,
    }))
  }, subjects)
  await page.goto(url)
  await find('.mobileNav').getByText('Schule', { exact: true }).tap()
  await find('.study-progress').getByText('0 von 10 geübt').waitFor()
  const resources = find('.study-material')
  const before = await state()
  assert(!/Kontokosten vergleichen/.test(await resources.innerText()))
  const coach = resources.getByRole('button', { name: /Rechencoach.*Karte gestohlen/ })
  assert((await coach.boundingBox()).height < 110, 'Schmale Displays müssen die Beschriftung lesen können')
  await coach.tap()
  await find('dialog').getByText('Karte gestohlen', { exact: true }).waitFor()
  await page.keyboard.press('Escape')
  await find('dialog').waitFor({ state: 'detached' })
  await resources.getByRole('button', { name: /Rechenkarte.*Zinsstaffel/ }).tap()
  await find('dialog input').waitFor()
  await page.keyboard.press('Escape')
  await find('dialog').waitFor({ state: 'detached' })
  assert.deepEqual((await state()).memo, before.memo)
  assert.deepEqual((await state()).days, before.days)
  await find('.school-count').getByText('5', { exact: true }).tap()

  const seen = new Set()
  for (let round = 1; round <= 2; round++) {
    await find('.study-actions .primary').tap()
    for (let i = 0; i < 5; i++) {
      const prompt = await find('.session h2').innerText()
      assert(!seen.has(prompt), prompt)
      seen.add(prompt)
      await find('.choice').first().tap()
      await find('.next').tap()
      // The touch UI protects the explanation from an accidental second tap for 400 ms.
      await page.waitForTimeout(450)
      await find('.next').tap()
    }
    await page.waitForTimeout(450)
    await page.getByRole('button', { name: 'Zu meinen Themen' }).tap()
    await find('.study-progress').getByText(round === 1 ? '5 von 10 geübt' : 'Alle Fragen geübt').waitFor()
    const saved = await state()
    assert.equal(Object.keys(saved.memo).length, round * 5)
    assert.deepEqual(saved.subjects, subjects)
    assert(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth))
  }
  assert.deepEqual(errors, [])
  console.log((wk ? 'WebKit' : 'Chromium') + ' · Schule bei 320 px · passender Rechencoach, Rechenkarte und 2 × 5 Fragen ohne Dopplung')
} finally {
  await browser.close()
}
