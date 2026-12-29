import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { chromium, webkit } from 'playwright-core'

const url = process.env.APP_URL || 'http://127.0.0.1:3000/?lernen'
const wk = process.argv.includes('--webkit')
const browser = wk
  ? await webkit.launch({ executablePath: webkit.executablePath() })
  : await chromium.launch({ executablePath: process.env.CHROMIUM || '/usr/bin/chromium', args: ['--no-sandbox'] })

try {
  const page = await browser.newPage({
    viewport: { width: 320, height: 690 }, hasTouch: true, isMobile: true,
    locale: 'de-DE', colorScheme: wk ? 'light' : 'dark', reducedMotion: 'reduce',
  })
  const errors = []
  page.on('pageerror', (error) => errors.push(error.message))
  page.setDefaultTimeout(16000)
  const find = (selector) => page.locator(selector)
  const profile = () => page.evaluate(() => JSON.parse(localStorage.getItem('bankly.de.v1')))
  const count = () => page.evaluate(() => new Promise((resolve, reject) => {
    const db = indexedDB.open('bankly-filme')
    db.onerror = () => reject(db.error)
    db.onsuccess = () => {
      const tx = db.result.transaction(['filme', 'vorschaubilder'])
      const films = tx.objectStore('filme').count()
      const covers = tx.objectStore('vorschaubilder').count()
      tx.oncomplete = () => resolve([films.result, covers.result])
      db.result.close()
    }
  }))
  const openShelf = async () => {
    await find('.home').waitFor()
    await find('.mobileNav').getByText('Üben', { exact: true }).tap()
    await find('.film-filters select').selectOption('saved')
  }
  await page.addInitScript(() => {
    if (!localStorage.getItem('bankly.de.v1')) localStorage.setItem('bankly.de.v1', JSON.stringify({
      started: true, introduced: true, hints: false, startAnimation: false, gap: 2, view: { 1: 2, 2: 9 }, days: {},
    }))
  })
  await page.goto(url)
  await find('.mobileNav').getByText('Lernpfad').tap()
  await find('[data-clip=abruf]').tap()
  await page.waitForFunction(() => document.querySelector('video')?.textTracks[0]?.cues?.length === 14)
  const save = find('.clip-save')
  // An HTTP 200 of the expected length with the wrong subtitles still has to fail.
  const path = '**/filme/abruf.vtt'
  const original = readFileSync('public/filme/abruf.vtt', 'utf8')
  const altered = original.replace('Nora', 'Mara')
  assert.notEqual(altered, original)
  await page.route(path, (route) => route.fulfill({ contentType: 'text/vtt', body: altered }))
  await save.tap()
  await find('.clip-info small').filter({ hasText: 'Speichern fehlgeschlagen' }).waitFor()
  assert.deepEqual(await count(), [0, 0])
  await page.unroute(path)

  // Simulate storage exhaustion on the second write. The video itself
  // must be rolled back, even for a synchronous exception.
  await page.evaluate(() => {
    const put = IDBObjectStore.prototype.put
    IDBObjectStore.prototype.put = function (...args) {
      if (this.name === 'vorschaubilder') {
        IDBObjectStore.prototype.put = put
        throw new DOMException('Speicher voll', 'QuotaExceededError')
      }
      return put.apply(this, args)
    }
  })
  await save.tap()
  await find('.clip-info small').filter({ hasText: 'Zu wenig Speicher' }).waitFor()
  assert.deepEqual(await count(), [0, 0])

  await find('.clip-tools select').selectOption('1.5')
  await find('.clip-tools [aria-pressed=true]').tap()
  await find('video').evaluate((v) => { v.currentTime = 18 })
  await save.tap()
  await find('.clip-available').waitFor()
  await page.waitForFunction(() => {
    const v = document.querySelector('video')
    return v.currentSrc.startsWith('blob:') && !v.seeking && Math.abs(v.currentTime - 18) < .15 &&
      v.playbackRate === 1.5 && v.textTracks[0]?.mode === 'disabled'
  })
  assert.deepEqual(await count(), [1, 1])
  assert(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth))
  await page.context().setOffline(true)
  await page.reload({ waitUntil: 'domcontentloaded' })
  await openShelf()
  await find('[data-film=abruf] .clip-saved').waitFor()
  assert.equal(await find('[data-film]').count(), 1)
  const search = find('.film-filters input')
  await search.fill('LF 3 Zinsen')
  assert.equal(await find('[data-film]').count(), 0)
  await search.fill('Zinsen LF 9')
  await find('[data-film=abruf]').tap()
  await page.waitForFunction(() => document.querySelector('video')?.textTracks[0]?.cues?.length === 14)
  await find('video').evaluate(async (video) => {
    video.muted = true
    video.currentTime = 41.7
    await video.play()
  })
  await page.waitForFunction(() => document.querySelector('video').currentTime > 41.8)
  await find('video').evaluate((v) => v.pause())
  assert.equal(await find('video').evaluate((v) => v.videoWidth), 1200)
  await find('.clip-caption').getByText(/Zinssatz bleibt/).waitFor()
  await find('.film input').fill('825')
  await page.getByText('Antwort prüfen', { exact: true }).tap()
  await find('#film-feedback').getByText(/10 XP/).waitFor()
  const solved = await profile()
  assert.equal(solved.clips.abruf, true)
  await page.getByRole('button', { name: 'Offline-Kopie entfernen' }).tap()
  await find('.clip-available').waitFor({ state: 'detached' })
  assert.deepEqual(await count(), [0, 0])
  await page.reload({ waitUntil: 'domcontentloaded' })
  await openShelf()
  await find('.videos [role=status]').filter({ hasText: 'Offline speichern' }).waitFor()
  assert.equal((await profile()).clips.abruf, true)
  assert.deepEqual((await profile()).days, solved.days)
  assert.deepEqual(errors, [])
  console.log((wk ? 'WebKit' : 'Chromium') + ' · Offline-Video OK · falsche VTT, Speicher voll, Position, Tempo, Untertitel, Offline-Start, Aufgabe, Löschen ohne XP-Verlust')
} finally {
  await browser.close()
}
