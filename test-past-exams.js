import assert from 'node:assert/strict'
import { chromium, webkit } from 'playwright-core'
import { pastSources } from './src/past-exams.js'

const wk = process.argv.includes('--webkit')
const url = process.env.APP_URL || 'http://127.0.0.1:3000/?lernen'
const browser = wk
  ? await webkit.launch({ executablePath: webkit.executablePath() })
  : await chromium.launch({ executablePath: process.env.CHROMIUM || '/usr/bin/chromium', args: ['--no-sandbox'] })

async function exercise(width, theme) {
  const page = await browser.newPage({
    viewport: { width, height: width < 600 ? 690 : 890 },
    isMobile: width < 600, hasTouch: width < 600, colorScheme: theme,
    reducedMotion: 'reduce', serviceWorkers: 'block', locale: 'de-DE',
  })
  page.setDefaultTimeout(10500)
  const errors = [], lazy = []
  page.on('pageerror', e => errors.push(e.message))
  page.on('request', req => {
    const path = new URL(req.url()).pathname
    if (/^\/assets\/(past-archive-|paper-pdf-|pdf[.\w-])/.test(path)) lazy.push(path)
  })
  const loc = selector => page.locator(selector)
  const click = text => page.getByText(text, { exact: true }).filter({ visible: true }).first().click()
  const profile = () => page.evaluate(() => JSON.parse(localStorage.getItem('bankly.de.v1')))
  await page.addInitScript(() => localStorage.setItem('bankly.de.v1', JSON.stringify({
    started: true, introduced: true, hints: false, startAnimation: false, gap: 1,
    done: { '2-0': 4 }, correct: 4, total: 5,
  })))
  await page.goto(url)
  await click('Prüfung')
  await loc('.exam-archive').waitFor()
  const prior = await profile()
  assert.deepEqual(lazy, [])
  await loc('.exam-archive').click()
  const term = loc('.past-pickers select').first()
  const subject = loc('.past-pickers select').last()
  const fitting = () => loc('.exam').evaluate(el => el.scrollWidth <= el.clientWidth)
  await loc('.past-corrections').waitFor()
  assert(await fitting())
  assert.equal(await term.locator('option').count(), 10)
  assert.equal(await term.inputValue(), 's2025')
  assert.equal(await loc('.past-term > a').getAttribute('href'), pastSources[1].url)
  assert.match(await loc('.past-corrections p').innerText(), /1\.2\.3.*US-Dollar/s)
  assert.equal(await loc('.past-results').count(), 0)
  await term.selectOption('w2021')
  assert.equal(await loc('.past-corrections').count(), 0)
  await loc('.past-more button').filter({ hasText: 'Sommer 2025' }).click()
  assert.equal(await term.inputValue(), 's2025')
  assert(await term.evaluate(el => document.activeElement === el))

  // Distinct Bankly practice. Only it can earn XP, and no whole lesson is awarded.
  async function practise(answers) {
    await loc('.past-practice').click()
    for (const amount of answers) {
      await loc('.choice').filter({ hasText: amount }).click()
      await click('Prüfen')
      await loc('.feedback.right').waitFor()
      await loc('.next').click()
    }
    await loc('.results').waitFor()
    await click('Fertig')
    await term.waitFor()
  }
  await practise(['7.600 USD', '5.000 €', '10.055 €'])
  assert.equal(await term.inputValue(), 's2025')
  const after = await profile()
  assert.equal(after.correct, prior.correct + 3)
  assert.deepEqual(after.done, prior.done)
  assert.equal(after.results[0].exam, false)

  await click('GAP 2')
  await loc('.past-results').waitFor()
  assert(await fitting())
  assert.equal(await term.locator('option').count(), 9)
  assert.equal(await loc('.past-term > a').getAttribute('href'), pastSources[2].url)
  await term.selectOption('s2026')
  assert.match(await loc('.past-results').innerText(), /897 von 922.*71 Punkte.*75 Punkte/s)
  await subject.selectOption('finanzierung')
  assert.match(await loc('.past-results').innerText(), /73 Punkte/)
  await subject.selectOption('gk')
  assert.equal(await loc('.past-results').count(), 0)
  assert.match(await loc('.past-subject').innerText(), /Berufsschulabschluss/)
  await loc('.past-open').click()
  await loc('.paper-work').waitFor()
  assert.equal(await loc('.paper-start').count(), 0)
  await page.keyboard.press('Escape')
  await loc('dialog').waitFor({ state: 'detached' })
  await loc('.past-jump').click()
  assert.equal(await term.inputValue(), 's2024')
  assert.equal(await subject.inputValue(), 'gk')
  for (const [id, number] of Object.entries({ deutsch: 1, gk: 2, wiso: 3, finanzierung: 4, vermoegen: 5 })) {
    await subject.selectOption(id)
    assert.equal(await loc('.past-sample a').getAttribute('href'), pastSources.sample + '#page=' + number)
    assert(await fitting())
  }
  await subject.selectOption('gk')
  await term.selectOption('s2022')
  assert.equal(await subject.locator('option').count(), 5)
  assert.equal(await subject.inputValue(), 'gk')
  assert.equal(await loc('.past-term > a').getAttribute('href'), pastSources.catalog2024)
  assert.equal(await loc('.past-sample').count(), 0)
  await term.selectOption('w2022')
  assert.equal(await loc('.past-term > a').getAttribute('href'), pastSources.catalog2025)
  await subject.selectOption('vermoegen')
  assert.equal(await loc('.past-term > a').getAttribute('href'), pastSources[2].url)
  // The corrected reference year also gives away the first practice answer.
  const hints = loc('.past-corrections .past-solution')
  assert.equal(await hints.count(), 2)
  assert.equal(await hints.locator('p:visible').count(), 0)
  await practise(['Rentenversicherungspflichtiges Vorjahreseinkommen', '185 €', '1.040 €'])
  assert.equal(await term.inputValue(), 'w2022')
  assert.equal(await subject.inputValue(), 'vermoegen')
  assert.equal(await hints.locator('p:visible').count(), 0)
  await hints.locator('summary').filter({ hasText: 'Anlage 10' }).click()
  assert.match(await hints.locator('p:visible').innerText(), /Vorjahres/)
  assert.doesNotMatch(await loc('.past-corrections').innerText(), /185 €/)
  await loc('.past-more button').filter({ hasText: 'Gewinnmaximum' }).click()
  assert.equal(await subject.inputValue(), 'wiso')
  assert.equal(await term.inputValue(), 's2023')
  assert(await loc('.past-solution p').isHidden())
  await loc('.past-solution summary').click()
  assert.match(await loc('.past-corrections').innerText(), /2\.000 t/)
  assert.equal(await loc('.past-term > a').getAttribute('href'), pastSources.catalog2025)
  await practise(['10 € mit 200 € Gewinn', '25 € mit 2.080 € Gewinn', '600'])
  assert.equal(await term.inputValue(), 's2023')
  assert.equal(await subject.inputValue(), 'wiso')
  assert(await loc('.past-solution p').isHidden())
  const completed = await profile()
  assert.equal(completed.correct, after.correct + 6)
  assert.deepEqual(completed.done, prior.done)
  await loc('.past-more button').filter({ hasText: 'Erreichbare Punkte' }).click()
  assert.equal(await term.inputValue(), 's2025')
  assert.equal(await subject.inputValue(), 'wiso')
  assert.equal(await loc('.past-practice').count(), 0)
  assert.match(await loc('.past-corrections').innerText(), /drei Punkte/)
  assert(await fitting())

  // Simulate returning to a timed paper after an hour in the background.
  const before = await profile()
  await loc('.past-open').click()
  await click('60 Min. starten')
  const notes = loc('.paper-answers textarea')
  await notes.fill('Aufgabe 2.1.2')
  await page.evaluate(() => {
    const now = Date.now
    Date.now = () => now() + 61 * 60_000
    window.dispatchEvent(new Event('pageshow'))
    Date.now = now
  })
  await loc('.paper-time-up').waitFor()
  assert.equal(await notes.inputValue(), 'Aufgabe 2.1.2')
  // An OS close event cannot be vetoed in some browsers. Preserve the draft.
  await loc('dialog').evaluate(el => el.close())
  await loc('dialog[open] .discard').waitFor()
  assert(await loc('.dialogbody').evaluate(el => el.inert))
  await click('Weitermachen')
  assert(await notes.evaluate(el => document.activeElement === el))
  assert.equal(await notes.inputValue(), 'Aufgabe 2.1.2')
  await page.goBack()
  await click('Verwerfen')
  await loc('.paper-work').waitFor({ state: 'detached' })
  assert.deepEqual(await profile(), before)
  assert(!lazy.some(path => !path.includes('/past-archive-')), 'Paper work must not load a PDF viewer')
  await page.goBack()
  await loc('.exam-archive').waitFor()
  assert.equal(await loc('.exam-actions').count(), 3)
  assert.deepEqual(errors, [])
  await page.close()
  console.log(wk ? 'WebKit' : 'Chromium', width, theme, 'BW-Archiv, Training, Berichte, Zeitablauf und Rückkehr OK')
}

try {
  await exercise(320, 'dark')
  await exercise(1230, 'light')

  // Direct archive links work for new visitors too, without a profile or onboarding step.
  const fresh = await browser.newPage({ reducedMotion: 'reduce', serviceWorkers: 'block' })
  await fresh.goto(new URL('/?pruefung=bw', url).href)
  await fresh.locator('.past-open').waitFor({ timeout: 10000 })
  assert.equal(await fresh.locator('.landing').count(), 0)
  assert.equal(await fresh.locator('.past-pickers select').inputValue(), 's2025')
  await fresh.locator('.exam-return').click()
  assert.equal(await fresh.locator('.exam-actions').count(), 1)
  const original = await fresh.evaluate(() => localStorage.getItem('bankly.de.v1'))
  const external = []
  fresh.on('request', request => {
    if (request.url().includes('archive.org') || request.url().includes('grips-pruefungsaufgaben')) external.push(request.url())
  })
  await fresh.goto(new URL('/?pruefung=bw&auszug=s2024', url).href)
  const sample = fresh.locator('.past-sample a')
  await sample.waitFor({ timeout: 10000 })
  assert.equal(await sample.getAttribute('href'), pastSources.sample + '#page=4')
  assert.equal(await fresh.locator('.heading .switch [aria-pressed=true]').innerText(), 'GAP 2')
  await fresh.locator('.past-open').click()
  const reference = fresh.locator('.paper-original a')
  assert.equal(await reference.getAttribute('href'), await sample.getAttribute('href'))
  assert.equal(await reference.getAttribute('rel'), 'noopener noreferrer')
  await fresh.keyboard.press('Escape')
  const parts = fresh.locator('.heading .switch button')
  await parts.first().click()
  assert.equal(await fresh.locator('.past-pickers select').inputValue(), 's2025')
  await parts.last().click()
  await sample.waitFor()
  assert.equal(await sample.getAttribute('href'), pastSources.sample + '#page=4')
  await fresh.locator('.exam-return').click()
  await fresh.locator('.exam-archive').waitFor()
  assert.equal(await fresh.locator('.exam-actions').count(), 1)
  assert.equal(await fresh.evaluate(() => localStorage.getItem('bankly.de.v1')), original)
  assert.deepEqual(external, [])
  await fresh.close()
} finally {
  await browser.close()
}
