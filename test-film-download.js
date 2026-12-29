import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { chromium, webkit } from 'playwright-core'

const url = process.env.APP_URL || 'http://127.0.0.1:3000/?lernen'
const wk = process.argv.includes('--webkit')
const browser = wk
  ? await webkit.launch({ executablePath: webkit.executablePath() })
  : await chromium.launch({ executablePath: process.env.CHROMIUM || '/usr/bin/chromium', args: ['--no-sandbox'] })

const errors = []
async function open() {
  const page = await browser.newPage({
    viewport: { width: 320, height: 690 }, hasTouch: true, isMobile: true,
    locale: 'de-DE', colorScheme: wk ? 'light' : 'dark', reducedMotion: 'reduce',
  })
  page.on('pageerror', (error) => errors.push(error.message))
  page.setDefaultTimeout(16000)
  await page.addInitScript(() => {
    if (!localStorage.getItem('bankly.de.v1')) localStorage.setItem('bankly.de.v1', JSON.stringify({
      started: true, introduced: true, hints: false, startAnimation: false, gap: 2, view: { 1: 2, 2: 9 }, days: {},
    }))
  })
  await page.goto(url)
  await page.locator('.mobileNav').getByText('Lernpfad').tap()
  await page.locator('[data-clip=abruf]').tap()
  await page.waitForFunction(() => document.querySelector('video')?.textTracks[0]?.cues?.length === 14)
  return page
}

async function buffering(beforeSave, missingRange = false) {
  const page = await open()
  const video = page.locator('video')
  await page.locator('.clip-tools [aria-pressed=true]').tap()
  await video.evaluate(async (v) => {
    v.muted = true
    v.playbackRate = 1.5
    v.currentTime = 18
    await v.play()
  })
  await page.waitForFunction(() => {
    const v = document.querySelector('video')
    return v.currentTime > 18 && v.readyState >= v.HAVE_FUTURE_DATA
  })
  // Simulate just the stream running out of data. The download and subsequent
  // local playback use the actual files without depending on browser buffering.
  const stall = () => video.evaluate((v, missingRange) => {
    if (!navigator.onLine || v.paused || v.error || v.currentSrc.startsWith('blob:')) throw Error('Expected a playing stream')
    v.muted = true
    v.focus()
    if (missingRange) {
      // WebKit can keep reporting enough data when a byte-range request hangs.
      Object.defineProperty(v, 'seeking', { value: true })
      v.dispatchEvent(new Event('seeking'))
    } else {
      Object.defineProperty(v, 'readyState', { value: v.HAVE_CURRENT_DATA })
      v.dispatchEvent(new Event('waiting'))
    }
    return v.currentTime
  }, missingRange)
  let position
  if (beforeSave) position = await stall()
  await page.locator('.clip-save').tap()
  await page.locator('.clip-available').waitFor()
  if (!beforeSave) {
    // Completing a download alone must leave an intact stream playing.
    const time = await video.evaluate((v) => v.currentTime)
    await page.waitForFunction((t) => document.querySelector('video').currentTime > t, time)
    position = await stall()
  }
  await page.waitForFunction((time) => {
    const v = document.querySelector('video')
    return v.currentSrc.startsWith('blob:') && !v.seeking && !v.paused && v.currentTime > time + .1 &&
      v.muted && v.playbackRate === 1.5 && v.textTracks[0]?.mode === 'disabled'
  }, position)
  if (!beforeSave) assert(await video.evaluate((v) => document.activeElement === v))
  await page.close()
}

try {
  await buffering(true)
  await buffering(false)
  await buffering(true, true)
  await buffering(false, true)
  const page = await open()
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

  // Simulate eviction of a required module while the page is already open.
  // An unrelated CacheStorage entry must not make Bankly appear offline-ready.
  const lesson = await page.evaluate(async () => {
    const name = document.querySelector('link[rel=modulepreload][href*="lessons-"]').href
    const store = await caches.open('bankly-1')
    const cached = await store.match(name, { ignoreVary: true })
    await (await caches.open('unrelated')).put(name, cached)
    if (!await store.delete(name, { ignoreVary: true })) throw Error('Expected cached lessons')
    return name
  })
  // Even when a worker replies, it may not have been able to refill the cache.
  await page.evaluate(() => {
    const post = ServiceWorker.prototype.postMessage
    ServiceWorker.prototype.postMessage = function (data, ports) {
      if (data === 'fill' && ports?.length) {
        ServiceWorker.prototype.postMessage = post
        return ports[0].postMessage('done')
      }
      return post.apply(this, arguments)
    }
  })
  await save.tap()
  await find('.clip-info small').filter({ hasText: 'App ist noch nicht offline verfügbar' }).waitFor()
  assert.deepEqual(await count(), [0, 0])

  await find('.clip-tools select').selectOption('1.5')
  await find('.clip-tools [aria-pressed=true]').tap()
  // Some decoders report a successful initial seek on a new blob but
  // immediately snap to zero. Reproduce this once, using real media events.
  await page.evaluate(() => {
    document.addEventListener('seeking', function rewind(event) {
      const player = event.target
      if (!player.currentSrc?.startsWith('blob:')) return
      document.removeEventListener('seeking', rewind, true)
      if (player.currentTime > 0) player.currentTime = 0
    }, true)
  })
  await find('video').evaluate((v) => { v.currentTime = 18 })
  await save.tap()
  await find('.clip-available').waitFor()
  await page.waitForFunction(() => {
    const v = document.querySelector('video')
    return v.currentSrc.startsWith('blob:') && v.paused && !v.seeking && Math.abs(v.currentTime - 18) < .15 &&
      v.playbackRate === 1.5 && v.textTracks[0]?.mode === 'disabled'
  })
  // Chromium may select a default track after React has restored "off".
  // Preserve that choice, but allow re-enabling the local subtitles.
  assert.equal(await find('video track').evaluate((track) => track.default), false)
  await find('.clip-tools [aria-pressed=false]').tap()
  await page.waitForFunction(() => {
    const track = document.querySelector('video').textTracks[0]
    return track.mode === 'hidden' && track.cues?.length === 14
  })
  await find('.clip-caption').waitFor()
  // Deliberately restarting the video after that must still work.
  await find('video').evaluate((v) => { v.currentTime = 0 })
  await page.waitForFunction(() => {
    const v = document.querySelector('video')
    return !v.seeking && v.currentTime < .1 && v.paused
  })
  assert.deepEqual(await count(), [1, 1])
  assert(await page.evaluate(async (name) =>
    !!await (await caches.open('bankly-1')).match(name, { ignoreVary: true }), lesson))
  await page.evaluate(() => caches.delete('unrelated'))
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
  await page.waitForFunction(() => {
    const v = document.querySelector('video')
    return !v.paused && !v.seeking && v.currentTime > 41.8
  })
  // The target cue ends at 42.281 s. Check it at an exact paused position
  // regardless of the delay between Playwright calls on a busy machine.
  await find('video').evaluate((v) => { v.pause(); v.currentTime = 41.7 })
  await page.waitForFunction(() => {
    const v = document.querySelector('video')
    return v.paused && !v.seeking && Math.abs(v.currentTime - 41.7) < .1 &&
      v.textTracks[0].activeCues?.[0]?.text === 'Der Zinssatz bleibt gleich.'
  })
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
  console.log((wk ? 'WebKit' : 'Chromium') + ' · Offline-Video OK · Pufferstopp vor/nach Download, falsche VTT, Speicher voll, Position, Tempo, Untertitel, Offline-Start, Aufgabe, Löschen ohne XP-Verlust')
} finally {
  await browser.close()
}
