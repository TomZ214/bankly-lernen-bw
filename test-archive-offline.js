import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { createHash, X509Certificate } from 'node:crypto'
import { existsSync, readFileSync, readdirSync } from 'node:fs'
import https from 'node:https'
import { chromium } from 'playwright-core'

// A synthetic red 40×40 JPEG 2000 tile exercises a decoder loaded by the PDF worker.
function scan() {
  const image = Buffer.from(`
    AAAADGpQICANCocKAAAAFGZ0eXBqcDIgAAAAAGpwMiAAAAAtanAyaAAAABZpaGRyAAAAKAAAACgAAwcHAAAA
    AAAPY29scgEAAAAAABAAAACyanAyY/9P/1EALwAAAAAAKAAAACgAAAAAAAAAAAAAACgAAAAoAAAAAAAAAAAA
    AwcBAQcBAQcBAf9SAAwAAAABAQUEBAAB/1wAE0BASEhQSEhQSEhQSEhQSEhQ/2QAJQABQ3JlYXRlZCBieSBP
    cGVuSlBFRyB2ZXJzaW9uIDIuNS4z/5AACgAAAAAAKwAB/5PPtBAIkIpvgN+AGAHKv4CAgICAgICAgICAgICA
    gP/Z`, 'base64').toString('latin1')
  const stream = (data, attrs = '') => `<< ${attrs} /Length ${data.length} >>\nstream\n${data}\nendstream`
  const objects = [
    '<< /Type /Catalog /Pages 2 0 R >>',
    '<< /Type /Pages /Kids [3 0 R] /Count 1 >>',
    '<< /Type /Page /Parent 2 0 R /MediaBox [0 0 256 256] /Resources << /XObject << /Scan 4 0 R >> >> /Contents 5 0 R >>',
    stream(image, '/Type /XObject /Subtype /Image /Width 40 /Height 40 /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /JPXDecode'),
    stream('q 256 0 0 256 0 0 cm /Scan Do Q'),
  ]
  let pdf = '%PDF-1.6\n'
  const offsets = ['0000000000 65535 f ']
  for (const object of objects) {
    offsets.push(String(pdf.length).padStart(10, '0') + ' 00000 n ')
    pdf += `${offsets.length - 1} 0 obj\n${object}\nendobj\n`
  }
  pdf += `xref\n0 6\n${offsets.join('\n')}\ntrailer\n<< /Size 6 /Root 1 0 R >>\nstartxref\n${pdf.length}\n%%EOF\n`
  return { name: 'privat-archiv-test.pdf', mimeType: 'application/pdf', buffer: Buffer.from(pdf, 'latin1') }
}

// The app registers its own worker only over HTTPS. Trust this ephemeral key
// in this browser alone, and disable the HTTP cache to test Cache Storage.
const pem = execFileSync('openssl', ['req', '-x509', '-newkey', 'rsa:2048', '-nodes', '-days', '1',
  '-subj', '/CN=localhost', '-addext', 'subjectAltName=IP:127.0.0.1', '-keyout', '-', '-out', '-'],
  { stdio: ['ignore', 'pipe', 'ignore'] })
const key = new X509Certificate(pem).publicKey.export({ type: 'spki', format: 'der' })
const pin = createHash('sha256').update(key).digest('base64')
const types = { html: 'text/html', js: 'text/javascript', mjs: 'text/javascript', css: 'text/css', pdf: 'application/pdf',
  svg: 'image/svg+xml', webp: 'image/webp', png: 'image/png', woff2: 'font/woff2', webmanifest: 'application/manifest+json' }
const requests = []
let install, offline
const server = https.createServer({ key: pem, cert: pem }, async (req, res) => {
  if (offline) return req.socket.destroy()
  requests.push({ method: req.method, path: req.url })
  const { pathname } = new URL(req.url, 'https://localhost')
  if (pathname === '/sw.js') await install.promise
  const file = pathname === '/' ? 'dist/index.html' : 'dist' + pathname
  if (!existsSync(file)) return res.writeHead(404).end()
  if (pathname.startsWith('/assets/')) res.setHeader('Vary', 'Origin')
  const type = types[file.split('.').at(-1)] || 'application/octet-stream'
  res.writeHead(200, { 'Content-Type': type, 'Cache-Control': 'no-store' }).end(readFileSync(file))
})
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM || '/usr/bin/chromium',
  args: ['--no-sandbox', '--ignore-certificate-errors-spki-list=' + pin] })
await new Promise(resolve => server.listen(0, '127.0.0.1', resolve))
const archive = 'https://127.0.0.1:' + server.address().port + '/?pruefung=bw'
const assets = readdirSync('dist/assets', { recursive: true }).map(name => '/assets/' + name)
const pdf = /\/assets\/(?:paper-pdf-|pdf\.worker\.|pdfjs-|[\w-]+\.pdf\b)/
const sheet = assets.find(path => /^\/assets\/wiso-[\w-]{8}\.pdf$/.test(path))
try {
  for (const phase of ['archive', 'after', 'before', 'sheet-after', 'sheet-before']) {
    const withSheet = phase.startsWith('sheet-')
    const early = phase.endsWith('before')
    const withPdf = phase !== 'archive'
    const url = withPdf ? archive : archive + '&auszug=s2024'
    requests.length = 0
    offline = false
    install = Promise.withResolvers()
    const context = await browser.newContext({ viewport: { width: 402, height: 874 }, reducedMotion: 'reduce' })
    const page = await context.newPage()
    page.setDefaultTimeout(8000)
    const state = () => page.evaluate(async () => ({
      local: { ...localStorage }, session: { ...sessionStorage }, databases: await indexedDB.databases(), caches: await caches.keys(),
    }))
    const open = async () => {
      const response = await page.goto(url)
      assert.equal(page.url(), url)
      assert.equal(response.fromServiceWorker(), offline)
      await page.locator('.past-open, .home, .landing, .exam [role=alert]').first().waitFor()
      assert.equal(await page.locator('.home, .landing').count(), 0)
      if (!withPdf) assert.equal(await page.locator('.past-sample a').count(), 1)
      assert.equal(await page.locator('.past-open').count(), 1, await page.locator('.exam').innerText())
      if (withSheet) {
        await page.locator('.past-sheets summary').click()
        const ids = await page.locator('.past-sheets [data-sheet]').evaluateAll(nodes => nodes.map(n => n.dataset.sheet))
        assert.deepEqual(ids.sort(), ['usd', 'valuta', 'wiso'])
        return
      }
      await page.locator('.past-open').click()
      await page.locator('.paper-reader').waitFor()
      assert.equal(await page.locator('.paper-reader canvas').count(), 0)
    }
    const read = async () => {
      const before = await state()
      if (withSheet) {
        await page.locator('[data-sheet="wiso"]').click()
        const reader = page.locator('.paper-reader')
        await reader.getByText('1 / 2', { exact: true }).waitFor()
        await reader.locator('.paper-reader-view canvas').waitFor()
        await reader.locator('.paper-reader-text summary').click()
        const text = reader.locator('.paper-reader-transcript')
        await text.filter({ hasText: 'Welcher Plan lohnt sich?' }).waitFor()
        await reader.getByRole('button', { name: 'Nächste Seite' }).click()
        await reader.getByText('2 / 2', { exact: true }).waitFor()
        await reader.locator('.paper-reader-view canvas').waitFor()
        await text.filter({ hasText: 'Plan C liefert den höchsten Gewinn' }).waitFor()
        assert.deepEqual(await state(), before)
        return
      }
      const input = page.locator('.paper-reader input[type=file]')
      await input.setInputFiles(scan())
      const canvas = page.locator('.paper-reader-view canvas')
      await canvas.waitFor()
      const pixel = await canvas.evaluate(c => [...c.getContext('2d').getImageData(c.width / 2, c.height / 2, 1, 1).data])
      assert.deepEqual(pixel, [255, 0, 0, 255])
      assert.equal(await input.inputValue(), '')
      assert.deepEqual(await state(), before)
    }
    // Both archive files finish before the first worker takes control. No
    // manual registration, cache warmup or second online navigation.
    await open()
    assert(!requests.some(({ path }) => pdf.test(path)))
    if (early) await read()
    install.resolve()
    await page.waitForFunction(() => !!navigator.serviceWorker.controller)
    if (withPdf && !early) await read()
    // The first worker cannot tell which decoder an already-running PDF
    // worker imported. Only this early PDF case needs both scan modules.
    const expected = assets.filter(path => /\/past-archive-/.test(path) ||
      (withPdf && /\/(paper-pdf-|pdf\.worker\.)/.test(path)) ||
      ((early || phase === 'after') && path.endsWith('/openjpeg_nowasm_fallback.js')) ||
      (early && path.endsWith('/jbig2_nowasm_fallback.js')) || (withSheet && path === sheet))
    assert.equal(expected.length, { archive: 2, after: 5, before: 6, 'sheet-after': 5, 'sheet-before': 7 }[phase])
    let stored
    for (let i = 0; i < 80; i++) {
      stored = await page.evaluate(async () => (await (await caches.open('bankly-1')).keys()).map(r => r.url.replace(location.origin, '')))
      if (expected.every(path => stored.includes(path))) break
      await page.waitForTimeout(50)
    }
    assert.deepEqual(expected.filter(path => !stored.includes(path)), [], 'Missing offline assets (' + phase + ')')
    if (withSheet) {
      // Pruning may neither drop this sheet nor prefetch any of its siblings.
      await page.evaluate(() => new Promise(resolve => {
        const channel = new MessageChannel()
        channel.port1.onmessage = () => resolve()
        navigator.serviceWorker.controller.postMessage('fill', [channel.port2])
      }))
      assert.deepEqual(requests.filter(r => r.path.endsWith('.pdf')).map(r => r.path), [sheet])
    }
    // Every cached body must be byte-for-byte identical to a public build file.
    const hashes = await page.evaluate(async () => {
      const cache = await caches.open('bankly-1')
      return Promise.all((await cache.keys()).map(async request => {
        const bytes = await (await cache.match(request, { ignoreVary: true })).arrayBuffer()
        return [request.url.replace(location.origin, ''), [...new Uint8Array(await crypto.subtle.digest('SHA-256', bytes))]]
      }))
    })
    for (const [path, hash] of hashes) {
      const file = path === '/' ? 'dist/index.html' : 'dist' + path
      assert.deepEqual(hash, [...createHash('sha256').update(readFileSync(file)).digest()], file)
    }
    const pdfPaths = paths => new Set(paths.filter(path => pdf.test(path)))
    assert.deepEqual(pdfPaths(hashes.map(([path]) => path)), pdfPaths(expected))
    assert.deepEqual(pdfPaths(requests.map(({ path }) => path)), pdfPaths(expected))
    assert(requests.every(({ method, path }) => method === 'GET' && !path.includes('privat-archiv-test')))
    offline = true
    await context.setOffline(true)
    await open()
    if (withPdf) await read()
    // Neither visit fetched a Bankly sheet. Try once with no PDF modules
    // at all, then with the reader from the scan and a restored connection.
    if (phase === 'archive' || phase === 'after') {
      await page.locator('.dialogbody > .x').click()
      await page.locator('.past-sheets summary').click()
      const before = await state()
      await page.locator('[data-sheet="usd"]').click()
      const retry = page.locator('.paper-reader').getByRole('button', { name: 'Erneut versuchen' })
      const tab = name => page.locator('.paper-tabs').getByText(name, { exact: true }).click()
      await retry.waitFor()
      await tab('Antworten')
      await page.locator('.paper-prompt').filter({ hasText: /Kurs/i }).waitFor()
      const facts = page.locator('details.paper-facts')
      if (!await facts.evaluate(el => el.open)) await facts.locator('summary').click()
      await page.locator('details.paper-facts[open]').waitFor()
      assert.match(await facts.innerText(), /1,1210/)
      const answer = page.getByLabel('Antwort und Lösungsweg')
      await answer.fill('Mein Rechenweg ohne Netz')
      await tab('Bogen')
      if (phase === 'archive') {
        await retry.click()
        await retry.waitFor()
        await tab('Antworten')
        assert.equal(await answer.inputValue(), 'Mein Rechenweg ohne Netz')
        await tab('Bogen')
      }
      offline = false
      await context.setOffline(false)
      await retry.click()
      await page.locator('.paper-reader-view canvas').waitFor()
      await tab('Antworten')
      assert.equal(await answer.inputValue(), 'Mein Rechenweg ohne Netz')
      assert.deepEqual(await state(), before)
    }
    await context.close()
    console.log('BW-Direktlink als neuer Gast offline OK', phase)
  }
} finally {
  install?.resolve()
  await browser.close()
  server.closeAllConnections()
  server.close()
}
