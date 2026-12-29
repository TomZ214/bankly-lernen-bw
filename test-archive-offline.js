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
const types = { html: 'text/html', js: 'text/javascript', mjs: 'text/javascript', css: 'text/css',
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
const pdf = /\/assets\/(?:paper-pdf-|pdf\.worker\.|pdfjs-)/
try {
  for (const phase of ['archive', 'after', 'before']) {
    const withScan = phase !== 'archive'
    const url = withScan ? archive : archive + '&auszug=s2024'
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
      if (!withScan) assert.equal(await page.locator('.past-sample a').count(), 1)
      assert.equal(await page.locator('.past-open').count(), 1, await page.locator('.exam').innerText())
      await page.locator('.past-open').click()
      await page.locator('.paper-reader').waitFor()
      assert.equal(await page.locator('.paper-reader canvas').count(), 0)
    }
    const read = async () => {
      const before = await state()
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
    if (phase === 'before') await read()
    install.resolve()
    await page.waitForFunction(() => !!navigator.serviceWorker.controller)
    if (phase === 'after') await read()
    // The first worker cannot tell which decoder an already-running PDF
    // worker imported. Only this early PDF case needs both scan modules.
    const expected = assets.filter(path => /\/past-archive-/.test(path) ||
      (withScan && /\/(paper-pdf-|pdf\.worker\.|openjpeg_nowasm_fallback)/.test(path)) ||
      (phase === 'before' && path.endsWith('/jbig2_nowasm_fallback.js')))
    assert.equal(expected.length, { archive: 2, after: 5, before: 6 }[phase])
    let stored
    for (let i = 0; i < 80; i++) {
      stored = await page.evaluate(async () => (await (await caches.open('bankly-1')).keys()).map(r => r.url.replace(location.origin, '')))
      if (expected.every(path => stored.includes(path))) break
      await page.waitForTimeout(50)
    }
    assert.deepEqual(expected.filter(path => !stored.includes(path)), [], 'Missing offline assets (' + phase + ')')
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
    assert.deepEqual(pdfPaths(stored), pdfPaths(expected))
    assert.deepEqual(pdfPaths(requests.map(({ path }) => path)), pdfPaths(expected))
    assert(requests.every(({ method, path }) => method === 'GET' && !path.includes('privat-archiv-test')))
    offline = true
    await context.setOffline(true)
    await open()
    if (withScan) await read()
    await context.close()
    console.log('BW-Direktlink als neuer Gast offline OK', phase)
  }
} finally {
  install?.resolve()
  await browser.close()
  server.closeAllConnections()
  server.close()
}
