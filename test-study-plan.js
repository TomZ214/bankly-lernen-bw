import assert from 'node:assert/strict'
import { chromium, webkit } from 'playwright-core'

const url = process.env.APP_URL || 'http://127.0.0.1:3000/?lernen'
const wk = process.argv.includes('--webkit')
const browser = wk
  ? await webkit.launch({ executablePath: webkit.executablePath() })
  : await chromium.launch({ executablePath: process.env.CHROMIUM || '/usr/bin/chromium', args: ['--no-sandbox'] })

try {
  const subjects = ['2-12', '4-2']
  const page = await browser.newPage({
    viewport: { width: 320, height: 630 },
    isMobile: true, hasTouch: true, reducedMotion: 'reduce', locale: 'de-DE', colorScheme: wk ? 'light' : 'dark',
  })
  const errors = []
  page.on('pageerror', (err) => errors.push(err.message))
  page.setDefaultTimeout(11000)
  const find = (selector) => page.locator(selector)
  const state = () => page.evaluate(() => JSON.parse(localStorage.getItem('bankly.de.v1')))
  await page.addInitScript((subjects) => {
    if (!localStorage.getItem('bankly.de.v1')) localStorage.setItem('bankly.de.v1', JSON.stringify({
      started: true, introduced: true, startAnimation: false, hints: false, subjects, study: true,
    }))
  }, subjects)
  await page.goto(url)
  await find('.mobileNav').getByText('Schule', { exact: true }).tap()
  await find('.study-progress').getByText('0 von 10 geübt').waitFor()
  const resources = find('.study-material')
  const before = await state()
  assert(!/Kontokosten vergleichen/.test(await resources.innerText()))
  const coach = resources.getByRole('button', { name: /Rechencoach.*Karte gestohlen/ })
  assert((await coach.boundingBox()).height < 110, 'Schmale Displays müssen die Beschriftung lesen können')
  await coach.tap()
  await find('dialog').getByText('Karte gestohlen', { exact: true }).waitFor()
  await page.keyboard.press('Escape')
  await find('dialog').waitFor({ state: 'detached' })
  await resources.getByRole('button', { name: /Rechenkarte.*Zinsstaffel/ }).tap()
  await find('dialog input').waitFor()
  await page.keyboard.press('Escape')
  await find('dialog').waitFor({ state: 'detached' })
  assert.deepEqual((await state()).memo, before.memo)
  assert.deepEqual((await state()).days, before.days)
  await find('.school-count').getByText('5', { exact: true }).tap()

  const seen = new Set()
  for (let round = 1; round <= 2; round++) {
    await find('.study-actions .primary').tap()
    for (let i = 0; i < 5; i++) {
      const prompt = await find('.session h2').innerText()
      assert(!seen.has(prompt), prompt)
      seen.add(prompt)
      await find('.choice').first().tap()
      await find('.next').tap()
      // The touch UI protects the explanation from an accidental second tap for 400 ms.
      await page.waitForTimeout(450)
      await find('.next').tap()
    }
    await page.waitForTimeout(450)
    await page.getByRole('button', { name: 'Zu meinen Themen' }).tap()
    await find('.study-progress').getByText(round === 1 ? '5 von 10 geübt' : 'Alle Fragen geübt').waitFor()
    const saved = await state()
    assert.equal(Object.keys(saved.memo).length, round * 5)
    assert.deepEqual(saved.subjects, subjects)
    assert(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth))
  }
  // Old saves keep their original field cases. Each new guided case earns XP once, independently.
  const offer = (profile) => find('input[type=file]').setInputFiles({
    name: 'schule.json', mimeType: 'application/json',
    buffer: Buffer.from(JSON.stringify({ version: 2, profile })),
  })
  const load = async (profile) => {
    await offer(profile)
    await page.getByText('Lernstand übernehmen', { exact: true }).tap()
    await page.getByText('Lernstand übernommen.').waitFor()
  }
  const school = async () => {
    await find('.mobileNav').getByText('Schule', { exact: true }).tap()
    await resources.waitFor()
  }
  const legacy = { ...await state(), subjects: ['1-0', '7-7', '12-0'], solved: { 1: true, 7: true, 12: true } }
  await find('.profile').first().tap()
  await load(legacy)
  await school()
  const xp = (data) => Object.values(data.days).reduce((a, b) => a + b, 0)
  const open = async (lf) => {
    await resources.getByRole('button', { name: new RegExp('^Lernfeld ' + lf + ' ·') }).tap()
    await page.getByText('Profi-Fall ausprobieren', { exact: true }).tap()
    await find('dialog .profi').waitFor()
    assert.equal(await find('dialog .eyebrow').innerText().then((s) => s.toLowerCase()), 'lernfeld ' + lf + ' · profi-fall')
  }
  const input = find('dialog .profi input')
  const check = () => page.getByText('Ergebnis prüfen', { exact: true }).tap()
  const finish = () => page.getByText('Fertig', { exact: true }).tap()
  for (const [lf, id, question, wrong, clue, answer] of [
    [1, '1-vertrag', /Taschengeld/, '18,50', /anderen Zweck/, '48,50 €'],
    [7, '7-buchung', /Girokonten/, '1.100', /Forderung/, '480'],
    [12, '12-rente', /Rentenbeginn/, '530', /zweiten Jahr/, '531,44'],
  ]) {
    await open(lf)
    assert.match(await find('dialog h2').innerText(), question)
    const previous = await state()
    await input.fill(wrong)
    await check()
    await find('.case-hint.bad').filter({ hasText: clue }).waitFor()
    await page.waitForFunction(() => document.activeElement === document.querySelector('.profi input'))
    assert.equal(await input.getAttribute('aria-invalid'), 'true')
    assert.deepEqual((await state()).days, previous.days)
    const y = (await input.boundingBox()).y
    await input.fill(answer)
    assert.equal(await input.getAttribute('aria-invalid'), 'false')
    assert.match(await find('.case-hint').textContent(), clue)
    assert(Math.abs((await input.boundingBox()).y - y) < 3, 'Hinweis darf das Eingabefeld nicht verschieben')
    await check()
    await find('#case-feedback').getByText(/15 XP/).waitFor()
    assert.equal(await find('.case-worked li').count(), 3)
    await find('.case-worked summary').tap()
    await find('.case-worked .case-prompt').waitFor()
    assert.deepEqual((await state()).solved, { ...previous.solved, [id]: true })
    assert.equal(xp(await state()), xp(previous) + 15)
    assert.match((await state()).awardDays['solved:' + id], /^\d{4}-\d\d-\d\d$/)
    assert(await find('dialog').evaluate((d) => d.scrollWidth <= d.clientWidth))
    await finish()
  }
  const done = await state()
  await find('.profile').first().tap()
  await offer({ ...done, solved: { '1-fremd': true } })
  await page.getByText(/keine gültige Bankly-Sicherung/).waitFor()
  assert.deepEqual((await state()).solved, done.solved)
  const older = { ...legacy }
  delete older.awardDays
  await load(older)
  assert.deepEqual((await state()).solved, legacy.solved)
  assert.deepEqual((await state()).awardDays, {})
  await load({ ...done, awardDays: {
    ...done.awardDays, 'solved:1-fremd': Object.keys(done.days)[0], 'solved:1': '2019-01-30', 'false:1': 'bad',
  } })
  assert.deepEqual((await state()).awardDays, done.awardDays)
  await school()
  await open(7)
  await input.fill('480')
  await check()
  await find('#case-feedback').getByText('Richtig!', { exact: true }).waitFor()
  await finish()
  assert.deepEqual((await state()).days, done.days)
  assert.deepEqual((await state()).awardDays, done.awardDays)
  assert.deepEqual((await state()).solved, done.solved)
  assert.deepEqual(errors, [])
  console.log((wk ? 'WebKit' : 'Chromium') + ' · Schule bei 320 px · passender Rechencoach, Rechenkarte und 2 × 5 Fragen ohne Dopplung, 3 Profi-Fälle mit Korrektur, Sicherung und XP')
} finally {
  await browser.close()
}
