import { chromium } from 'playwright-core'
import assert from 'node:assert/strict'
import fs from 'node:fs'
const fields = ['early', 'late', 'bw'].flatMap((n) => JSON.parse(fs.readFileSync('src/' + n + '.json')))
const prompts = new Map()
assert.deepEqual(
  fields.slice(0, 13).map((f) => f.lf),
  Array.from({ length: 13 }, (_, i) => i + 1),
)
for (const field of fields) {
  for (const l of field.lessons) {
    assert(l.note && l.title)
    assert.equal(l.q.length, 5)
    for (const [q, a, b, c, ex] of l.q) {
      assert(q && ex && a && b && c)
      assert.equal(new Set([a, b, c]).size, 3)
      assert(!prompts.has(q), q)
      prompts.set(q, a)
    }
  }
}
console.log(prompts.size + ' eindeutige Fragen')
const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM || '/usr/bin/chromium',
  args: ['--no-sandbox'],
})
try {
  const p = await browser.newPage()
  const errors = []
  p.on('pageerror', (err) => errors.push(err))
  p.setDefaultTimeout(4500)
  await p.goto(process.env.APP_URL || 'http://127.0.0.1:3000')
  const click = (s) => p.locator(s).first().click()
  const text = (name) => p.getByText(name, { exact: true }).filter({ visible: true }).first().click()
  const state = () => p.evaluate(() => JSON.parse(localStorage.getItem('bankly.de.v1')))
  async function answer(wrong = false, exam = false) {
    const prompt = await p.locator('.session h2').innerText()
    const correct = prompts.get(prompt)
    assert(correct, prompt)
    const options = await p.locator('.choice').allTextContents()
    const index = options.findIndex((opt) => (opt.slice(1) === correct) !== wrong)
    assert(index >= 0)
    await p.locator('.choice').nth(index).click()
    await click('.next')
    if (!exam) {
      await p.locator(wrong ? '.feedback.wrong' : '.feedback.right').waitFor()
      await click('.next')
    }
  }
  const fit = async () =>
    assert(
      await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth),
      'Überlauf bei ' + p.viewportSize().width + ' px',
    )
  await click('.now')
  await click('dialog .primary')
  for (let i = 0; i < 5; i++) await answer(i === 0)
  await text('Zum Lernpfad')
  await p.reload()
  assert.equal((await state()).done['2-0'], 4)
  assert.equal((await state()).mistakes.length, 1)
  assert.equal(
    await p
      .locator('.metrics')
      .innerText()
      .then((s) => s.includes('20 XP')),
    true,
  )
  await text('Üben')
  await text('1 Frage starten')
  await answer()
  await text('Fertig')
  assert.equal((await state()).mistakes.length, 0)
  await text('Prüfung')
  await text('Kurztest starten')
  for (let i = 0; i < 10; i++) await answer(false, true)
  await text('Fertig')
  assert.equal((await state()).results[0].correct, 10)
  await text('GAP 2')
  await text('Konten führen')
  await text('Vorbereitung starten')
  await text('Gespräch starten')
  await text('Leitfaden einblenden')
  await text('Fertig')
  await text('WiSo · Neckar-Alb')
  await text('Lösung vergleichen')
  await text('Fertig')
  await text('Lernfelder')
  await p.locator('input').fill('Meistausführungsprinzip')
  await click('main .line')
  await text('Antwort zeigen')
  await text('Noch mal')
  await text('Antwort zeigen')
  await text('Gewusst')
  await text('Fertig')
  await p.locator('input').fill('WiSo')
  await click('.fieldrow')
  await click('.drawer .line')
  await click('dialog .primary')
  await click('.sessionbar button')
  await text('Runde abbrechen')
  await text('Lernpfad')
  await click('.fieldselect')
  await click('dialog .fieldrow')
  await click('.rail .iconbtn')
  await text('50 XP')
  await text('Fertig')
  assert.equal((await state()).goal, 50)
  await text('Jetzt üben')
  for (let i = 0; i < 5; i++) await answer()
  await text('Fertig')
  await text('Einstellungen')
  await text('Lernstand zurücksetzen')
  await text('Endgültig löschen')
  assert.equal((await state()).total, 0)
  console.log(
    'Lektion, Speicherung, Fehlertraining, Kurztest, Gespräch, Suche, Einstellungen, Schnellübung OK',
  )
  for (const width of [320, 375, 390, 500, 680, 820, 881, 1024, 1131, 1180, 1280, 1366, 1440]) {
    await p.setViewportSize({ width, height: 860 })
    for (const name of ['Lernfelder', 'Üben', 'Prüfung', 'Statistik', 'Lernpfad']) {
      await text(name)
      await fit()
    }
  }
  await p.clock.install()
  await text('Prüfung')
  await text('Kurztest starten')
  await p.clock.fastForward(725000)
  await p.getByText('Zeit abgelaufen').waitFor()
  assert.equal((await state()).mistakes.length, 10)
  await text('Fertig')
  assert.deepEqual(errors, [])
  console.log('13 Bildschirmbreiten geprüft. Keine JS-Fehler.')
} finally {
  await browser.close()
}
