import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { chromium, webkit } from 'playwright-core'

const URL = process.env.APP_URL || 'http://127.0.0.1:3000/?lernen'
const wk = process.argv.includes('--webkit')
const topics = ['early', 'late', 'bw', 'extra1', 'extra2', 'extraBW', 'praxis', 'mehr']
  .flatMap(name => JSON.parse(readFileSync('src/' + name + '.json')))
  .flatMap(field => field.lessons)
const source = new Map(topics.flatMap(({ id, q }) => q.map(([prompt, answer, b, c, explanation]) =>
  [prompt, { id, answer, options: [answer, b, c], explanation }])))
const browser = wk
  ? await webkit.launch({ executablePath: webkit.executablePath() })
  : await chromium.launch({ executablePath: process.env.CHROMIUM || '/usr/bin/chromium', args: ['--no-sandbox'] })
try {
  const page = await browser.newPage({
    viewport: { width: 320, height: 640 }, colorScheme: wk ? 'light' : 'dark',
    isMobile: true, hasTouch: true, reducedMotion: 'reduce', locale: 'de-DE',
  })
  page.setDefaultTimeout(13000)
  const errors = []
  page.on('pageerror', (err) => errors.push(err.message))
  const subjects = ['2-12', '4-2', '9-6', 'W-5', 'A-0']
  await page.addInitScript((subjects) => {
    localStorage.setItem('bankly.de.v1', JSON.stringify({
      started: true, introduced: true, startAnimation: false, study: true, subjects, hints: false,
      mistakes: ['2-12-0'], clips: { abruf: true }, memo: { '4-2-2': [2, '2027-01-05'] },
    }))
    window.print = () => { window.invoked = true }
  }, subjects)
  const loc = (s) => page.locator(s)
  const btn = (name) => page.getByRole('button', { name, exact: true })
  const state = () => page.evaluate(() => JSON.parse(localStorage.getItem('bankly.de.v1')))
  await page.goto(URL)
  await loc('.mobileNav').getByText('Schule', { exact: true }).tap()
  await loc('.school-count').getByText('5', { exact: true }).tap()
  const before = await state()
  const open = btn('Arbeitsblatt erstellen')
  await open.tap()
  const preview = loc('.paper-preview .paper-exercise strong')
  const rows = loc('.paper-test .paper-exercise')
  const sheet = loc('.worksheet-paper')
  const first = await preview.innerText()
  // The same live region must update even when shuffling at position one.
  const live = loc('.paper-preview [aria-live]')
  assert.equal(await live.count(), 1)
  assert.equal(await live.getAttribute('aria-live'), 'polite')
  assert.equal(await live.getAttribute('aria-atomic'), 'true')
  const announcement = await live.elementHandle()
  const checkPreview = async (number) => {
    const prompt = await rows.nth(number - 1).locator('strong').textContent()
    assert.equal(await preview.innerText(), prompt)
    assert.equal(await announcement.textContent(), `Aufgabe ${number} von 5. ${prompt}`)
  }
  await checkPreview(1)
  await btn('Nächste Aufgabe').tap()
  await checkPreview(2)
  await btn('Vorige Aufgabe').tap()
  assert.equal(await preview.innerText(), first)
  const shuffle = btn('Neu mischen')
  await shuffle.press('Enter')
  assert.notEqual(await preview.innerText(), first)
  await checkPreview(1)
  assert(await shuffle.evaluate((button) => document.activeElement === button))
  for (const [label, end] of [['Nächste Aufgabe', 5], ['Vorige Aufgabe', 1]]) {
    const arrow = btn(label)
    await arrow.focus()
    for (let i = 0; i < 4; i++) await page.keyboard.press('Enter')
    await checkPreview(end)
    assert(await arrow.isDisabled())
    assert(await arrow.evaluate((button) => document.activeElement === button && button.tabIndex === -1))
    await page.keyboard.press('Space')
    await checkPreview(end)
  }
  assert.equal(await sheet.locator('[aria-live]').count(), 0)
  const solved = page.getByLabel('Lösungen auf eigenen Seiten')
  assert(await solved.isChecked())
  const same = await rows.allTextContents()
  await solved.uncheck()
  assert.equal(await loc('.paper-key').count(), 0)
  assert.deepEqual(await rows.allTextContents(), same)
  await solved.check()
  const ids = new Set()
  assert.equal(await rows.count(), 5)
  for (let i = 0; i < 5; i++) {
    const item = rows.nth(i)
    const q = source.get(await item.locator('strong').textContent())
    assert(q)
    ids.add(q.id)
    const options = await item.locator('.paper-options > div > span').allTextContents()
    assert.deepEqual(new Set(options), new Set(q.options))
    const result = loc('.paper-key .paper-exercise').nth(i)
    assert.equal(await result.locator('strong').textContent(), 'ABC'[options.indexOf(q.answer)] + ' · ' + q.answer)
    assert.equal(await result.locator('.paper-why').textContent(), q.explanation)
  }
  assert.deepEqual(ids, new Set(subjects))
  assert.equal(await loc('.paper-test header b').textContent(), await loc('.paper-key header b').textContent())
  assert(await page.evaluate(() => document.querySelector('.dialogbody').scrollWidth <= innerWidth))
  assert(await sheet.isHidden())
  await btn('Drucken').tap()
  assert(await page.evaluate(() => window.invoked))
  await page.emulateMedia({ media: 'print' })
  assert(await sheet.isVisible())
  assert(await loc('.worksheet').isHidden())
  assert(await loc('.mobileNav').isHidden())
  if (!wk) {
    const pdf = await page.pdf({ format: 'A4', preferCSSPageSize: true })
    assert.equal(pdf.toString('ascii', 0, 4), '%PDF')
    assert(pdf.length > 20000)
  }
  await page.emulateMedia({ media: 'screen' })
  await page.keyboard.press('Escape')
  await sheet.waitFor({ state: 'detached' })
  assert.deepEqual(await state(), before)
  assert.deepEqual(errors, [])
  console.log((wk ? 'WebKit' : 'Chromium') + ' · Arbeitsblatt OK · fünf Themen, Ansage, Tastaturfokus, Lösungszuordnung, Druckansicht, unveränderter Lernstand')
} finally {
  await browser.close()
}
