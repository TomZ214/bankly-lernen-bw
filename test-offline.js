import assert from 'node:assert/strict'
import fs from 'node:fs'
import { createHash } from 'node:crypto'
import http from 'node:http'
import path from 'node:path'
import { chromium } from 'playwright-core'

// Serves the finished build itself, because the connection has to break and a new version has to appear.
const types = { html: 'text/html', js: 'text/javascript', css: 'text/css', svg: 'image/svg+xml', webp: 'image/webp', png: 'image/png', woff2: 'font/woff2', webmanifest: 'application/manifest+json' }
let mode = 'on',
  version = 1,
  codes = 0,
  delay = 0
const main = fs.readdirSync('dist/assets').find((name) => /^index-.*\.js$/.test(name))
const lessons = fs.readdirSync('dist/assets').find((name) => /^lessons-.*\.js$/.test(name))
const second = 'index-NeueVer2.js'
const nextLessons = 'lessons-NeueVer2.js'
const assets = []
const server = http.createServer(async (req, res) => {
  const { pathname } = new URL(req.url, 'http://x')
  if (pathname.startsWith('/lauf/')) assets.push(req.url)
  if (delay && pathname === '/') await new Promise((done) => setTimeout(done, delay))
  if (mode === 'off') return req.socket.destroy()
  if (mode === 'stuck') return
  if (mode === 'broken') return res.writeHead(503).end('kaputt')
  // Signing in with Google comes back to such an address with a code that is valid once.
  if (pathname === '/.netlify/identity/callback') {
    codes++
    return res.writeHead(200, { 'Content-Type': 'text/html' }).end('zurück')
  }
  // A filter in between answers everything but the page with a page of its own.
  if (mode === 'filter' && pathname !== '/') return res.writeHead(200, { 'Content-Type': 'text/html' }).end('gesperrt')
  let file = pathname === '/' ? 'index.html' : pathname.slice(1)
  if (version === 2 && file === 'assets/' + main) return res.writeHead(404).end()
  if (version === 2 && file === 'assets/' + second) file = 'assets/' + main
  if (version === 2 && file === 'assets/' + nextLessons) {
    if (mode === 'missing') return res.writeHead(503).end('offline')
    file = 'assets/' + lessons
  }
  if (!fs.existsSync(path.join('dist', file))) return res.writeHead(404).end()
  let body = fs.readFileSync(path.join('dist', file))
  if (file === 'index.html' && version === 2) body = body.toString().replaceAll(main, second)
  if (version === 2 && (file === 'index.html' || file === 'assets/' + main))
    body = body.toString().replaceAll(lessons, nextLessons)
  // Vite includes Vary: Origin even on the immutable module and font files.
  if (file.startsWith('assets/')) res.setHeader('Vary', 'Origin')
  res.writeHead(200, { 'Content-Type': types[file.split('.').at(-1)] || 'application/octet-stream', 'Cache-Control': 'no-store' }).end(body)
})
await new Promise((done) => server.listen(0, '127.0.0.1', done))
const url = 'http://127.0.0.1:' + server.address().port + '/?lernen'
const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM || '/usr/bin/chromium',
  args: ['--no-sandbox'],
})
try {
  const context = await browser.newContext({ viewport: { width: 402, height: 874 } })
  await context.addInitScript(() => {
    if (location.protocol !== 'about:' && !localStorage.getItem('bankly.de.v1'))
      localStorage.setItem('bankly.de.v1', '{"started":true,"introduced":true,"startAnimation":false,"runner":{"coins":20},"flash":{"b1-1":0}}')
  })
  const page = await context.newPage()
  const errors = []
  page.on('pageerror', (e) => errors.push(e.message))
  await page.goto(url)
  await page.locator('.home').waitFor()
  await page.evaluate(async () => {
    await caches.open('unrelated')
    await navigator.serviceWorker.register('/sw.js')
    await navigator.serviceWorker.ready
    if (!navigator.serviceWorker.controller)
      await new Promise((done) => navigator.serviceWorker.addEventListener('controllerchange', done, { once: true }))
  })
  assert(await page.evaluate(() => caches.has('unrelated')))
  const stored = () =>
    page.evaluate(async () => {
      const store = await caches.open('bankly-1')
      return (await store.keys()).map((r) => new URL(r.url).pathname)
    })
  const storedPage = () => page.evaluate(async () => (await (await caches.open('bankly-1')).match('/')).text())
  const until = async (check, message) => {
    for (let i = 0; i < 80; i++) {
      if (await check()) return
      await page.waitForTimeout(100)
    }
    assert.fail(message)
  }
  const complete = async () => {
    await page.locator('.home').waitFor()
    await page.evaluate(() => document.fonts.ready)
    assert(await page.evaluate(() => [...document.fonts].some((font) => font.status === 'loaded')))
    const missing = await page.evaluate(() => [...document.images].filter((i) => i.complete && !i.naturalWidth).map((i) => i.src))
    assert.deepEqual(missing, [])
  }
  assert((await stored()).includes('/'))
  const game = fs.readdirSync('dist/assets').filter((name) => name.startsWith('run-')).map((name) => '/assets/' + name)
  assert(game.some((name) => name.startsWith('/assets/run-engine-')))
  assert(!(await stored()).some((name) => game.includes(name)), 'Game was downloaded before first use')

  // Requests must use the exact revision in the build. Returning to the
  // same game should not even contact the server for unchanged models.
  const source = fs.readFileSync('dist/assets/' + main, 'utf8')
  const files = ['fino.glb', 'himmel-berge.webp'].map((file) => {
    const bytes = fs.readFileSync('dist/lauf/' + file)
    const hash = createHash('sha256').update(bytes).digest('hex').slice(0, 16)
    assert(source.includes(hash))
    return { path: '/lauf/' + file + '?v=' + hash, size: bytes.length }
  })
  const fetchFile = ({ path }) => page.evaluate(async (url) => (await (await fetch(url)).arrayBuffer()).byteLength, path)
  const cached = (name) => page.evaluate(async (key) => !!(await caches.match(key)), name)
  assert.deepEqual(assets, [])
  for (const file of files) {
    assert.equal(await fetchFile(file), file.size)
    await until(() => cached(file.path), 'Game file missing in cache')
    assert.equal(await fetchFile(file), file.size)
  }
  assert.deepEqual(assets, files.map((item) => item.path))
  // A changed model gets its own request and replaces only the older revision.
  const revised = { ...files[0], path: '/lauf/fino.glb?v=0123456789abcdef' }
  assert.equal(await fetchFile(revised), revised.size)
  await until(async () => await cached(revised.path) && !(await cached(files[0].path)), 'Replaced model still in cache')
  assert.equal(assets.length, 3)

  // No connection: the page, the font and the pictures are there, and a whole lesson works.
  mode = 'off'
  await page.reload()
  await complete()
  for (const file of [revised, files[1]]) assert.equal(await fetchFile(file), file.size)
  assert.equal(assets.length, 3)
  await page.locator('.activity-pick.learn').click()
  await page.locator('dialog .primary').click()
  for (let i = 0; i < 5; i++) {
    await page.locator('.choice').first().click()
    await page.locator('.next').click()
    await page.locator('.next').click()
  }
  await page.locator('.results').waitFor()
  assert.equal(await page.evaluate(() => JSON.parse(localStorage.getItem('bankly.de.v1')).total), 5)
  // The server is down, or the connection never answers.
  mode = 'broken'
  await page.reload()
  await complete()
  mode = 'stuck'
  const from = Date.now()
  await page.reload({ waitUntil: 'commit' })
  const stalled = Date.now() - from
  assert(stalled < 3200, 'Cached page took ' + stalled + ' ms to open')
  await complete()

  // Every address of the account reaches the server exactly once.
  mode = 'on'
  server.closeAllConnections()
  await page.goto(url.replace('/?lernen', '/.netlify/identity/callback?code=1'))
  assert.equal(codes, 1)
  await page.goto(url)
  await complete()

  // A wrong answer for the new program must not stay.
  version = 2
  mode = 'filter'
  await page.reload()
  await complete()
  assert.equal(await page.locator('script[type=module]').getAttribute('src'), '/assets/' + main)
  await page.waitForTimeout(500)
  assert(!(await stored()).includes('/assets/' + second))
  // The new entry itself loads, but a required module fails. Stay on the
  // working version now and on a second start with no connection at all.
  mode = 'missing'
  await page.reload()
  await complete()
  assert.equal(await page.locator('script[type=module]').getAttribute('src'), '/assets/' + main)
  assert((await storedPage()).includes(main))
  assert(!(await stored()).includes('/assets/' + nextLessons))
  mode = 'off'
  await page.reload()
  await complete()
  assert.equal(await page.locator('script[type=module]').getAttribute('src'), '/assets/' + main)
  // Once the module is available, this very navigation should run version 2.
  mode = 'on'
  await page.reload()
  await complete()
  assert.equal(await page.locator('script[type=module]').getAttribute('src'), '/assets/' + second)
  assert((await storedPage()).includes(nextLessons))
  assert((await stored()).includes('/assets/' + nextLessons))
  version = 1
  mode = 'on'
  await page.goto(url)
  await complete()

  // Only training was used on this phone. A background update should keep
  // the question bank available without adding the full game.
  const bank = game.find((name) => name.startsWith('/assets/run-questions-'))
  assert(bank)
  async function train() {
    await page.getByText('Üben', { exact: true }).filter({ visible: true }).first().click()
    await page.locator('.gate-launch').click()
    await page.locator('.gate-options').waitFor()
  }
  await page.evaluate(async (path) => (await fetch(path)).text(), bank)
  await until(async () => (await stored()).includes(bank), 'The gate questions are not cached')

  // On a slow connection the stored page opens first, and the new one is there the next time.
  version = 2
  delay = 4600
  await page.reload({ waitUntil: 'commit' })
  await complete()
  assert.equal(await page.locator('script[type=module]').getAttribute('src'), '/assets/' + main)
  delay = 0
  await until(async () => (await storedPage()).includes(second), 'The slow version was not stored')
  await page.goto(url)
  await complete()

  // Online a new version shows up at once. The old program goes as soon as the new one is stored.
  mode = 'on'
  version = 2
  await page.reload()
  await complete()
  assert.equal(await page.locator('script[type=module]').getAttribute('src'), '/assets/' + second)
  await page.evaluate(() => navigator.serviceWorker.controller.postMessage('fill'))
  await until(async () => !(await stored()).includes('/assets/' + main), 'The old program is still there')
  const names = await stored()
  assert(names.includes('/assets/' + second))
  assert.equal(names.filter((name) => /^\/assets\/index-.*js$/.test(name)).length, 1)
  assert(!names.some((name) => name.startsWith('/.netlify') || name.startsWith('/filme')))
  assert.deepEqual(names.filter((name) => game.includes(name)), [bank])
  mode = 'off'
  await page.reload()
  await complete()
  await train()
  await page.locator('.gate-options').getByText('7 Jahre', { exact: true }).click()
  await page.locator('.gate-feedback.hit').waitFor()
  assert.deepEqual((await stored()).filter((name) => game.includes(name)), [bank])
  mode = 'on'
  // Loading one game asset marks the game as used. The next update needs
  // the full game and the stylesheet, even if the player went offline.
  const css = game.find((name) => name.endsWith('.css'))
  await page.evaluate(async (path) => (await fetch(path)).text(), css)
  await until(async () => (await stored()).includes(css), 'The game stylesheet is not cached')
  await page.evaluate(() => navigator.serviceWorker.controller.postMessage('fill'))
  await until(async () => {
    const files = await stored()
    return game.every((name) => files.includes(name))
  }, 'Offline update is missing a game file')
  mode = 'off'
  await page.reload()
  await complete()
  assert.equal(await page.locator('script[type=module]').getAttribute('src'), '/assets/' + second)
  const success = await page.evaluate((files) => Promise.all(files.map(async (path) => (await fetch(path)).ok)), game)
  assert(success.every(Boolean))
  // The coach must still work when the phone loses its connection after launch.
  for (const name of ['Üben', 'Rechnen', 'Rechencoach']) {
    await page.getByText(name, { exact: true }).filter({ visible: true }).first().click()
  }
  await page.locator('.coach-option.case-rate').click()
  await page.locator('#coach-number').fill('0')
  await page.locator('.coach-end .primary').click()
  await page.locator('.coach-tip').waitFor()
  await page.getByText('Schritt zeigen').click()
  await page.locator('.coach-checked .shown').waitFor()
  assert.deepEqual(errors, [])
  console.log('Start ohne Netz, bei Serverfehler und hängender Verbindung (' + stalled + ' ms) sowie neue Version OK')
} finally {
  await browser.close()
  server.closeAllConnections()
  server.close()
}
