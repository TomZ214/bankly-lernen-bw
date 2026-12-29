import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { chromium, webkit } from 'playwright-core'

const wk = process.argv.includes('--webkit')
const url = process.env.APP_URL || 'http://127.0.0.1:3000/?lernen'
const browser = wk ? await webkit.launch({ executablePath: webkit.executablePath() }) :
  await chromium.launch({ executablePath: process.env.CHROMIUM || '/usr/bin/chromium', args: ['--no-sandbox'] })
try {
  const p = await browser.newPage({ viewport: { width: 320, height: 640 }, isMobile: true, hasTouch: true,
    locale: 'de-DE', reducedMotion: 'reduce', serviceWorkers: 'block', acceptDownloads: true })
  p.setDefaultTimeout(12000)
  const errors = []
  p.on('pageerror', e => errors.push(e.message))
  p.on('dialog', d => { errors.push(d.message()); return d.dismiss() })
  await p.addInitScript(() => localStorage.setItem('bankly.de.v1', JSON.stringify({
    started: true, introduced: true, startAnimation: false, gap: 1, days: { '2024-01-01': 35 },
  })))
  await p.goto(url)
  await p.locator('.mobileNav').getByText('Prüfung', { exact: true }).tap()
  await p.locator('.exam-archive').tap()
  const picker = p.locator('.past-pickers select')
  const term = await picker.inputValue()
  const label = await picker.locator('option:checked').innerText()
  const state = () => p.evaluate(async () => ({
    local: { ...localStorage }, session: { ...sessionStorage }, url: location.href,
    xp: document.querySelector('.metrics').getAttribute('aria-label'),
    caches: await globalThis.caches?.keys(), databases: await indexedDB.databases?.(),
  }))
  const before = await state()
  assert.match(before.xp, /35 XP$/)
  await p.context().route('**/*', route => {
    const req = route.request(), dest = new URL(req.url())
    if (dest.protocol === 'blob:' || (req.method() === 'GET' && dest.origin === new URL(before.url).origin &&
      /^\/(assets|src|node_modules|@id|@fs)\//.test(dest.pathname) && !dest.href.includes('Fiktiv-4711'))) return route.continue()
    errors.push(req.method() + ' ' + dest.href)
    return route.abort()
  })
  await p.locator('.past-open').tap()
  const form = p.locator('dialog .paper-answers')
  const button = name => form.getByRole('button', { name, exact: true })
  const focused = field => field.evaluate(el => document.activeElement === el)
  const number = form.getByLabel(/Aufgaben-Nr/), text = form.getByLabel('Antwort und Lösungsweg')
  const earned = form.getByLabel('Erreicht'), possible = form.getByLabel('Möglich')
  const review = form.locator('summary'), total = form.locator('.paper-answer-total')
  const save = button('Als TXT sichern')
  const first = 'Fiktiv-4711 · 20 € × 3\n= 60 €', second = 'Für die zweite Aufgabe'
  assert(await save.isDisabled())
  await number.fill('1.2.3')
  await number.press('Enter')
  assert(await focused(text))
  await text.fill(first)
  await review.tap()
  await earned.fill('4,5')
  await earned.press('Enter')
  assert(await focused(possible))
  await possible.fill('4')
  assert.equal(await earned.getAttribute('aria-invalid'), 'true')

  await button('Antwort hinzufügen').tap()
  assert(await focused(number))
  assert.equal(await text.inputValue(), '')
  await text.fill(second)
  await earned.fill('1.75')
  await possible.fill('6')
  assert.equal(await total.count(), 0)
  await review.tap()
  await button('Punkte bei Antwort 1 prüfen').tap()
  assert(await focused(earned))
  assert.equal(await number.inputValue(), '1.2.3')
  assert.equal(await text.inputValue(), first)
  await earned.fill('2,5')
  await possible.fill('')
  assert.equal(await total.count(), 0)
  await possible.fill('4')
  assert.match(await total.innerText(), /4,25 von 10 Punkten\s*42,5 %/)
  assert(await form.evaluate(el => el.scrollWidth <= el.clientWidth))
  await button('Nächste Antwort').tap()
  assert.equal(await text.inputValue(), second)
  assert.equal(await earned.inputValue(), '1.75')
  await form.getByLabel('Antwort auswählen').selectOption('0')
  assert.equal(await earned.inputValue(), '2,5')
  const [file] = await Promise.all([p.waitForEvent('download'), save.tap()])
  assert.equal(file.suggestedFilename(), `Bankly-GAP1-${term}-konten-Antworten.txt`)
  const notes = await readFile(await file.path(), 'utf8')
  for (const part of [`GAP 1 · ${label}`, 'Konten führen und Anschaffungen finanzieren',
    'Aufgabe 1.2.3\n' + first, '2,5 von 4 Punkten', second, '1,75 von 6 Punkten', '4,25 von 10 Punkten · 42,5 %'])
    assert(notes.includes(part), part)
  assert.deepEqual(await state(), before)

  // Downloading a copy must not turn off the discard prompt.
  const confirm = p.getByRole('alertdialog', { name: 'Deine Antworten und Punkte verwerfen?' })
  await text.focus()
  for (const back of [() => p.keyboard.press('Escape'), () => p.goBack()]) {
    await back()
    await confirm.waitFor()
    await back()
    await confirm.waitFor({ state: 'detached' })
    assert(await focused(text))
    assert.equal(await text.inputValue(), first)
  }
  await p.keyboard.press('Escape')
  await confirm.getByRole('button', { name: 'Verwerfen' }).tap()
  await form.waitFor({ state: 'detached' })
  await p.locator('.past-open').tap()
  assert.equal(await text.inputValue(), '')
  assert.equal(await number.inputValue(), '')
  assert(await save.isDisabled())
  assert.deepEqual(await state(), before)
  assert.deepEqual(errors, [])
  console.log(wk ? 'WebKit' : 'Chromium', 'Antworten OK · Teilpunkte, TXT, Schließschutz, kein Speichern oder Synchronisieren')
} finally {
  await browser.close()
}
