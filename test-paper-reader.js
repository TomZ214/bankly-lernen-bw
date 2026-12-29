import assert from 'node:assert/strict'
import { chromium, webkit } from 'playwright-core'

// Two searchable pages, one image-only scan and a marker for /OpenAction.
// Everything is ASCII, so string offsets are also the byte offsets for xref.
function makePdf() {
  const page = id => `<< /Type /Page /Parent 2 0 R /Contents ${id} 0 R >>`
  const stream = (data, attrs = '') => `<< ${attrs} /Length ${data.length} >>\nstream\n${data}endstream`
  const paint = (rgb, text) => stream(`${rgb} rg 0 0 200 300 re f\n0 g BT /F1 12 Tf 12 275 Td (${text}) Tj ET\n`)
  const objects = [
    '<< /Type /Catalog /Pages 2 0 R /OpenAction 9 0 R >>',
    '<< /Type /Pages /Kids [3 0 R 4 0 R 5 0 R] /Count 3 /MediaBox [0 0 200 300] ' +
      '/Resources << /Font << /F1 10 0 R >> /XObject << /Scan 11 0 R >> >> >>',
    page(6), page(7), page(8),
    paint('1 0 0', 'Aufgabe 1: Sparen'), paint('0 1 0', 'Aufgabe 2: Zinsen'),
    stream('q 200 0 0 300 0 0 cm /Scan Do Q\n'),
    '<< /Type /Action /S /JavaScript /JS (globalThis.paperAction=true;app.alert\\(123\\)) >>',
    '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>',
    stream('0000FF>\n', '/Type /XObject /Subtype /Image /Width 1 /Height 1 /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /ASCIIHexDecode'),
  ]
  let pdf = '%PDF-1.6\n'
  const offsets = ['0000000000 65535 f ']
  for (const object of objects) {
    const id = offsets.length
    offsets.push(String(pdf.length).padStart(10, '0') + ' 00000 n ')
    pdf += `${id} 0 obj\n${object}\nendobj\n`
  }
  const xref = pdf.length
  pdf += `xref\n0 ${offsets.length}\n${offsets.join('\n')}\ntrailer\n<< /Size ${offsets.length} /Root 1 0 R >>\nstartxref\n${xref}\n%%EOF\n`
  return { name: 'privat-4711.pdf', mimeType: 'application/pdf', buffer: Buffer.from(pdf) }
}

const wk = process.argv.includes('--webkit')
const url = process.env.APP_URL || 'http://127.0.0.1:3000/?lernen'
const browser = wk ? await webkit.launch({ executablePath: webkit.executablePath() }) :
  await chromium.launch({ executablePath: process.env.CHROMIUM || '/usr/bin/chromium', args: ['--no-sandbox'] })
try {
  const p = await browser.newPage({ viewport: { width: 320, height: 640 }, isMobile: true, hasTouch: true,
    locale: 'de-DE', reducedMotion: 'reduce', serviceWorkers: 'block' })
  p.setDefaultTimeout(12000)
  const errors = []
  p.on('pageerror', e => errors.push(e.message))
  p.on('dialog', d => { errors.push(d.message()); return d.dismiss() })
  await p.addInitScript(() => localStorage.setItem('bankly.de.v1', JSON.stringify({
    started: true, introduced: true, startAnimation: false, gap: 1,
  })))
  await p.goto(url)
  await p.locator('.mobileNav').getByText('Prüfung', { exact: true }).tap()
  await p.locator('.exam-archive').tap()
  await p.locator('.past-open').tap()
  const reader = p.locator('dialog .paper-reader')
  await reader.waitFor()
  const input = reader.locator('input[type=file]')
  const button = name => reader.getByRole('button', { name, exact: true })
  const state = () => p.evaluate(async () => ({
    local: { ...localStorage }, session: { ...sessionStorage }, url: location.href,
    caches: await globalThis.caches?.keys(), databases: await indexedDB.databases?.(),
  }))
  const before = await state()
  // Only local static assets may load. Block any unexpected request before it leaves the browser.
  await p.context().route('**/*', route => {
    const req = route.request()
    const dest = new URL(req.url())
    if (req.method() === 'GET' && dest.origin === new URL(before.url).origin &&
        /^\/(assets|src|node_modules|@id|@fs)\//.test(dest.pathname) && !dest.href.includes('privat-4711'))
      return route.continue()
    errors.push(req.method() + ' ' + dest.href)
    return route.abort()
  })
  const check = async (position, rgb) => {
    await reader.getByText(position, { exact: true }).waitFor()
    const canvas = reader.locator('canvas')
    await canvas.waitFor()
    const pixel = await canvas.evaluate(c => [...c.getContext('2d').getImageData(c.width / 2, c.height / 2, 1, 1).data])
    assert.deepEqual(pixel, [...rgb, 255])
    assert.equal(await input.inputValue(), '')
  }
  const png = await p.evaluate(() => {
    const c = document.createElement('canvas')
    const ctx = c.getContext('2d')
    ctx.fillStyle = 'blue'
    ctx.fillRect(0, 0, c.width, c.height)
    return c.toDataURL().split(',')[1]
  })
  const image = { name: 'privat-4711.png', mimeType: 'image/png', buffer: Buffer.from(png, 'base64') }
  const pdf = makePdf()
  await input.setInputFiles(image)
  await check('1 / 1', [0, 0, 255])
  await reader.getByText(/Bilder haben keine Textebene/).waitFor()
  await input.setInputFiles([pdf, image])
  await reader.getByRole('alert').waitFor()
  await check('1 / 1', [0, 0, 255])
  await input.setInputFiles(pdf)
  await check('1 / 3', [255, 0, 0])
  const text = n => reader.getByRole('region', { name: 'Text von Seite ' + n, exact: true })
  const summary = reader.locator('.paper-reader-text summary').filter({ hasText: 'Seitentext' })
  assert.equal(await text(1).count(), 0)
  await summary.tap()
  assert.equal(await text(1).innerText(), 'Aufgabe 1: Sparen')
  await button('Nächste Seite').tap()
  await check('2 / 3', [0, 255, 0])
  assert.equal(await text(2).innerText(), 'Aufgabe 2: Zinsen')
  assert.equal(await text(1).count(), 0)
  const view = reader.locator('.paper-reader-view')
  await button('Vergrößern').tap()
  assert(await view.evaluate(v => v.scrollWidth > v.clientWidth))
  const tabs = p.locator('dialog .paper-tabs')
  await tabs.getByText('Antworten', { exact: true }).tap()
  await p.locator('dialog .paper-answers').waitFor()
  assert(await reader.isHidden())
  await tabs.getByText('Bogen', { exact: true }).tap()
  await check('2 / 3', [0, 255, 0])
  assert.equal(await text(2).innerText(), 'Aufgabe 2: Zinsen')
  assert.equal(await button('Auf Seitenbreite zurücksetzen').innerText(), '150 %')
  await button('Auf Seitenbreite zurücksetzen').tap()
  assert(await view.evaluate(v => v.scrollWidth === v.clientWidth))
  await button('Nächste Seite').tap()
  await check('3 / 3', [0, 0, 255])
  assert(await button('Nächste Seite').isDisabled())
  await reader.getByText(/keinen auslesbaren Text/).waitFor()
  assert.equal(await reader.locator('.paper-reader-text [role=region]').count(), 0)
  await button('Vorige Seite').tap()
  await check('2 / 3', [0, 255, 0])
  assert.equal(await text(2).innerText(), 'Aufgabe 2: Zinsen')
  await summary.tap()
  await text(2).waitFor({ state: 'detached' })
  assert.equal(await p.evaluate(() => globalThis.paperAction), undefined)
  assert.deepEqual(await state(), before)
  await button('Entfernen').tap()
  await reader.locator('canvas').waitFor({ state: 'detached' })
  assert.deepEqual(await state(), before)
  assert.deepEqual(errors, [])
  console.log(wk ? 'WebKit' : 'Chromium', 'Prüfungsbogen OK · Bilder, PDF-Text, Scan, Seitenwechsel, mobiler Zoom, keine Übermittlung oder Speicherung')
} finally {
  await browser.close()
}
