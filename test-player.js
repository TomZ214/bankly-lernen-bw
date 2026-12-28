import assert from 'node:assert/strict'
import { chromium, webkit } from 'playwright-core'

const url = process.env.APP_URL || 'http://127.0.0.1:3000/?lernen'
const wk = process.argv.includes('--webkit')
const browser = wk
  ? await webkit.launch({ executablePath: webkit.executablePath() })
  : await chromium.launch({ executablePath: process.env.CHROMIUM || '/usr/bin/chromium', args: ['--no-sandbox'] })
const errors = []

async function open(fail) {
  const page = await browser.newPage({
    viewport: { width: 320, height: 690 },
    isMobile: true,
    hasTouch: true,
    locale: 'de-DE',
    colorScheme: wk ? 'light' : 'dark',
    reducedMotion: 'reduce',
    serviceWorkers: 'block',
  })
  page.on('pageerror', (error) => errors.push(error.message))
  page.setDefaultTimeout(9500)
  await page.addInitScript(() => {
    localStorage.setItem('bankly.de.v1', JSON.stringify({ started: true, introduced: true, startAnimation: false }))
  })
  if (fail) await page.route('**/filme/karte.' + fail, (route) => route.abort())
  await page.goto(url)
  await page.locator('.mobileNav').getByText('Lernpfad').tap()
  await page.locator('[data-clip=karte]').tap()
  await page.locator('video').waitFor()
  return page
}

async function player() {
  const page = await open()
  const video = page.locator('video')
  const timed = page.locator('.clip-caption')
  const toggle = page.getByRole('button', { name: 'Untertitel', exact: true })
  const slower = page.getByLabel('Wiedergabegeschwindigkeit')
  const rewind = page.getByRole('button', { name: '5 Sekunden zurück' })
  await page.waitForFunction(() => document.querySelector('video').textTracks[0].cues?.length === 18)
  await video.evaluate(async (v) => {
    v.muted = true
    await v.play()
    v.pause()
    v.currentTime = 27.8
  })
  await timed.getByText(/fünf Minuten vor/).waitFor()
  const bounds = await timed.boundingBox()
  const area = await video.boundingBox()
  assert(bounds.y >= area.y + area.height - 1, 'Captions may not obscure the calculation')
  await slower.selectOption('0.75')
  assert.equal(await video.evaluate((v) => v.playbackRate), 0.75)
  await rewind.tap()
  await page.waitForFunction(() => !document.querySelector('video').seeking)
  assert(Math.abs((await video.evaluate((v) => v.currentTime)) - 22.8) < 0.1)
  await timed.getByText(/vollen/).waitFor()
  assert.equal((await timed.boundingBox()).height, bounds.height, 'Stable caption size between cues')
  await toggle.tap()
  await timed.waitFor({ state: 'detached' })
  assert.equal(await toggle.getAttribute('aria-pressed'), 'false')
  await toggle.tap()
  await timed.getByText(/vollen/).waitFor()
  await video.evaluate((v) => { v.currentTime = 2 })
  await timed.getByText(/Mara fehlen/).waitFor()
  await rewind.tap()
  assert((await video.evaluate((v) => v.currentTime)) < 0.1)
  await slower.selectOption('1.25')
  assert.equal(await video.evaluate((v) => v.playbackRate), 1.25)
  await video.evaluate((v) => { v.playbackRate = 1.5 })
  await page.waitForFunction(() => document.querySelector('.clip-tools select').value === '1.5')
  if (!wk) {
    await video.evaluate((v) => v.requestFullscreen())
    await page.waitForFunction(() => document.querySelector('video').textTracks[0].mode === 'showing')
    await page.evaluate(() => document.exitFullscreen())
    await timed.waitFor()
  }
  for (const width of [320, 375, 430, 740, 1280]) {
    await page.setViewportSize({ width, height: 750 })
    assert(await page.evaluate(() => {
      const tools = [...document.querySelectorAll('.clip-tools > *')]
      // WebKit counts part of the select border in scrollWidth. Check the real
      // space for its longest value after reserving the dropdown arrow.
      const select = document.querySelector('.clip-tools select')
      const css = getComputedStyle(select)
      const room = select.clientWidth - parseFloat(css.paddingLeft) - parseFloat(css.paddingRight)
      const ctx = document.createElement('canvas').getContext('2d')
      ctx.font = css.fontWeight + ' ' + css.fontSize + ' ' + css.fontFamily
      return document.documentElement.scrollWidth <= innerWidth &&
        [...select.options].every((o) => ctx.measureText(o.textContent).width <= room) &&
        tools.every((e) => e.offsetHeight >= 44 && e.scrollWidth <= e.offsetWidth)
    }), 'Video controls at ' + width)
  }
  const input = page.locator('.film input')
  await input.fill('510')
  await input.press('Enter')
  assert.match(await page.locator('#film-feedback').textContent(), /volle Erstattung stimmt/)
  await rewind.tap()
  assert.equal(await input.inputValue(), '510')
  await input.fill('460')
  await input.press('Enter')
  assert.match(await page.locator('#film-feedback').textContent(), /Richtig!.*\+10 XP/)
  await page.getByText('Noch einmal üben').tap()
  await input.fill('460')
  await input.press('Enter')
  assert.match(await page.locator('#film-feedback').textContent(), /Ohne XP/)
  await page.getByText('Zur Lektion').tap()
  await page.locator('dialog').getByText('Kartenmissbrauch & Phishing', { exact: true }).waitFor()
  await page.close()
}

try {
  await player()
  for (const failed of ['vtt', 'mp4']) {
    const page = await open(failed)
    const status = page.locator('.learning-player [role=status]')
    assert.match(await status.innerText(), failed === 'vtt' ? /Untertitel konnten nicht/ : /Video ist gerade nicht/)
    assert.equal(await page.locator('.clip-tools').count(), failed === 'vtt' ? 1 : 0)
    await page.locator('.film-notes summary').tap()
    await page.locator('.film-notes').getByText(/§ 675u BGB/).waitFor()
    await page.locator('.film input').fill('460')
    await page.getByText('Antwort prüfen').tap()
    await page.getByText('Richtig!', { exact: true }).waitFor()
    await page.close()
  }
  assert.deepEqual(errors, [])
  console.log((wk ? 'WebKit' : 'Chromium') + ' OK · Untertitel, Sprung, Tempo, 5 Breiten, Transfer, Ausfall von VTT oder MP4')
} finally {
  await browser.close()
}
