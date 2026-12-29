import { chromium } from 'playwright-core'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import { decks } from './src/vault-data.js'
import { challengeField, challenges } from './src/challenge.js'
const fields = ['early', 'late', 'bw'].flatMap((n) => JSON.parse(fs.readFileSync('src/' + n + '.json')))
for (const name of ['extra1', 'extra2', 'extraBW', 'praxis', 'mehr']) {
  for (const { lf, lessons } of JSON.parse(fs.readFileSync('src/' + name + '.json'))) {
    fields.find((f) => f.lf === lf).lessons.push(...lessons)
  }
}
const topics = fields.flatMap((f) => f.lessons)
assert.equal(topics.length, 169)
assert.equal(new Set(topics.map((lesson) => lesson.id)).size, topics.length)
assert(topics.every((lesson) => !('region' in lesson)))
for (const id of ['1-11', '2-14', '3-12', '5-13', '6-9', '7-9', '9-10', '10-9', '11-9', '13-10']) {
  const field = fields.find((f) => f.lf === Number(id.split('-')[0]))
  assert(field.lessons.some((l) => l.id === id), id)
}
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
assert.equal(prompts.size, 845)
const fromLesson = (id, index) => topics.find((l) => l.id === id).q[index][1]
assert.equal(fromLesson('3-14', 3), (1120 - 40).toLocaleString('de-DE') + ' €')
assert.equal(fromLesson('3-14', 4), 'Für Mai ' + (75 - 30) + ' €, für Juni 0 €')
const shares = (prices) => prices.reduce((n, price) => n + 120 / price, 0)
assert.equal(fromLesson('8-11', 1), 240 / shares([40, 24]) + ' €')
assert.equal(fromLesson('8-11', 2), 246 / shares([60, 30]) + ',00 €')
assert.equal(fromLesson('8-11', 3), (shares([60, 30, 60]) * 60 - 360) + ' € im Plus')
const rising = 360 / 20 - shares([20, 30, 40])
const falling = shares([40, 30, 20]) - 360 / 40
assert.equal(fromLesson('8-11', 4), 'Bei steigenden Kursen ' + rising + ' weniger, bei fallenden ' + falling + ' mehr')
const wiso = fields.find(f => f.lf === 'W')
const solution = (id, index) => wiso.lessons.find(l => l.id === id).q[index][1]
const amount = (n) => n.toLocaleString('de-DE', { minimumFractionDigits: 2, maximumFractionDigits: 2 })
assert.equal(solution('W-5', 4), amount(2900 * 1.04 * 1.025) + ' €')
assert.equal(solution('W-6', 0), (1200 - 864) * 100 / 1200 + ' %')
assert.equal(solution('W-6', 1), 'Um ' + Math.round((436.8 / 1.04 / 400 - 1) * 100) + ' %')
assert.equal(solution('W-6', 2), 'Es sinkt um ' + amount((1 - 1.01 / 1.02) * 100) + ' %.')
for (const top of [10000, 20000]) {
  const incomes = [2100, 2300, 2300, 2650, top]
  const median = incomes[Math.floor(incomes.length / 2)]
  assert.equal(solution('W-6', 4), 'Er bleibt bei ' + median.toLocaleString('de-DE') + ' €.')
}
assert.equal(solution('W-7', 0), 'In Werk A mit ' + (120 / 30) + ' Sensoren je Steuergerät')
assert(wiso.lessons.find(l => l.id === 'W-7').q[1].slice(1, 4)
  .every((option, i) => (parseInt(option) > 4 && parseInt(option) < 8) === (i === 0)))
assert.equal(solution('W-7', 2), 'Er ist ' + (8000 * 1.05 + 350 - 8650) + ' € teurer.')
assert.equal(solution('W-7', 3), (60 - 22 - 8) + ' %')
const theft = topics.find((l) => l.id === '2-12')
const fmtEuro = (amount) => amount.toLocaleString('de-DE') + ' €'
assert.match(theft.q[0][0], /Schadenersatz bezahlt/)
assert.equal(theft.q[0][1], fmtEuro(640 - Math.min(50, 640)))
assert.match(theft.q[0][4], /640 € vollständig erstatten/)
assert.equal(theft.q[1][1], fmtEuro(900))
assert.equal(theft.q[2][1], fmtEuro(0))
const fx = topics.find((l) => l.id === '3-13')
function settle(foreign, quote, direction) {
  const euros = foreign / quote
  const fee = Math.max(20, euros * 0.0015)
  return euros + direction * fee
}
const pay = settle(12122, 1.1, 1)
const receive = settle(12122, 1.102, -1)
assert.match(fx.q[0][1], /1,1000/)
assert.deepEqual(
  fx.q.slice(1).map((q) => q[1]),
  [pay, receive, settle(28800, 0.96, 1), pay - receive].map(fmtEuro),
)
const debt = topics.find((l) => l.id === '10-10')
assert(debt.q[0][1].includes(fmtEuro(86400 / 0.9 - 86400 / 0.96)))
assert.equal(debt.q[1][1], fmtEuro(72000 * 1.04 / 1.17))
assert(debt.q[2][1].includes(fmtEuro(100000 * 1.05 - 98000 * 1.02 / 0.96)))
assert.equal(debt.q[3][1], (57680 / 51500).toFixed(4).replace('.', ',') + ' USD je Euro')
const pension = topics.find((l) => l.id === '12-8')
assert.match(pension.note, /45 Jahren.*mit 65 ohne Abschlag/)
assert.equal(pension.q[2][1], fmtEuro(1500 * (1 - 24 * 0.003)))
assert.equal(pension.q[3][1], fmtEuro(4 * 0.5 * 42.52))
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
  await p.goto(process.env.APP_URL || 'http://127.0.0.1:3000/?lernen')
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
  await p.emulateMedia({ colorScheme: 'dark' })
  await p.locator('html[data-theme=dark]').waitFor()
  await p.emulateMedia({ colorScheme: 'light' })
  await p.locator('html[data-theme=light]').waitFor()
  await text('Einstellungen')
  await text('Dunkel')
  await p.reload()
  await p.locator('html[data-theme=dark]').waitFor()
  await text('Einstellungen')
  await text('System')
  await p.locator('html[data-theme=light]').waitFor()
  const icon = await p.locator('link[rel=apple-touch-icon]').getAttribute('href')
  const manifestUrl = await p.locator('link[rel=manifest]').getAttribute('href')
  const manifest = await p.evaluate(async (url) => (await fetch(url)).json(), manifestUrl)
  for (const image of [...manifest.icons, { src: icon, sizes: '180x180' }]) {
    const size = await p.evaluate(async (src) => {
      const img = new Image()
      img.src = src
      await img.decode()
      return img.naturalWidth + 'x' + img.naturalHeight
    }, image.src)
    assert.equal(size, image.sizes)
  }
  await text('Lernpfad')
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
  // A previous release stored no theme, game or school data.
  await p.evaluate(() => {
    const key = 'bankly.de.v1',
      old = JSON.parse(localStorage.getItem(key))
    for (const prop of [
      'theme',
      'vault',
      'subjects',
      'solved',
      'study',
      'worn',
      'hints',
      'introduced',
      'arcade',
      'clips',
    ])
      delete old[prop]
    localStorage.setItem(key, JSON.stringify(old))
  })
  await p.reload()
  assert.match(await p.locator('.activity-pick.learn').textContent(), /Kontoeröffnung/)
  await text('Lernpfad')
  assert.match(await p.locator('.step.now').textContent(), /Kontoeröffnung/)
  await text('Üben')
  await click('main .activity-pick.review')
  await answer()
  await text('Fertig')
  assert.equal((await state()).mistakes.length, 0)
  const xp = async () => Object.values((await state()).days).reduce((a, b) => a + b, 0)
  const before = await xp()
  for (const gap of [1, 2]) {
    await text('GAP ' + gap)
    const cases = Object.keys(challenges).filter((key) => (gap === 1 ? challengeField(key) <= 5 : challengeField(key) > 5))
    for (const id of cases) {
      await p.getByLabel('Profi-Fall auswählen').selectOption(id)
      await text('Profi-Fall starten')
      const input = p.locator('input[inputmode=decimal]')
      if (id === '2') {
        await input.fill('keine Zahl')
        await text('Ergebnis prüfen')
        await p.locator('dialog .bad').waitFor()
        await input.fill('1,21')
        await text('Ergebnis prüfen')
        await p.locator('dialog .bad').waitFor()
      }
      await input.fill(String(challenges[id].answer).replace('.', ','))
      await text('Ergebnis prüfen')
      await text('Fertig')
      assert.equal((await state()).solved[id], true)
    }
    await text('Spiel starten')
    await p.setViewportSize({ width: 320, height: 680 })
    for (const [index, [, pairs]] of decks[gap].entries()) {
      const match = new Map(pairs)
      const tiles = p.locator('.board .tile')
      await tiles.first().waitFor()
      await fit()
      assert.equal(match.size, 8)
      assert.equal(new Set(pairs.map((pair) => pair[1])).size, 8)
      for (let i = 0; i < 8; i += 2) {
        const labels = await tiles.allTextContents()
        const right = labels.indexOf(match.get(labels[i]))
        assert(right % 2 === 1, labels[i])
        await tiles.nth(i).click()
        await tiles.nth(right).click()
      }
      if (index !== 2) await text('Zum nächsten Schloss')
    }
    await p.getByText('Tresor geöffnet!').waitFor()
    assert.deepEqual((await state()).vault[gap], { count: 1, best: 0 })
    await text('Fertig')
    await p.setViewportSize({ width: 1280, height: 800 })
  }
  assert.equal(await xp(), before + Object.keys(challenges).length * 15 + 2 * 24)
  await text('GAP 1')
  await text('Klassenarbeit')
  for (const subject of ['Zinsen berechnen', 'Anleihen und Rendite']) {
    await p.locator('input[type=search]').fill(subject)
    await p.getByRole('checkbox', { name: subject, exact: true }).check()
  }
  await text('Lernen')
  await p.reload()
  await text('Klassenarbeit')
  assert.equal((await state()).subjects.length, 2)
  await click('.school-count button')
  await text('Probearbeit starten')
  for (let i = 0; i < 5; i++) await answer(i === 4, true)
  const rows = await p.locator('.results .log b').allTextContents()
  assert.deepEqual(rows.map((row) => Number(row.split('/')[1])).sort(), [2, 3])
  assert.equal((await state()).mistakes.length, 1)
  const beforeReview = await state()
  await click('.review-summary .log')
  assert.equal(await p.locator('.review').count(), Number(rows[0].split('/')[1]))
  await click('.review-scope')
  assert.equal(await p.locator('.review').count(), 5)
  await text('1 Fehler ansehen')
  assert.equal(await p.evaluate(() => document.activeElement.id), 'solutions-title')
  assert.match(await p.locator('.review strong').textContent(), /^5\. /)
  await click('.review summary')
  await p.locator('.review details[open] p').waitFor()
  await click('.review-filters button')
  assert.equal(await p.locator('.review').count(), 5)
  await text('Zum Ergebnis')
  assert.deepEqual(await state(), beforeReview)
  await text('Zu meinen Themen')
  await click('.line.study-sheet:last-child:has-text("Fehler")')
  await answer()
  await text('Zu meinen Themen')
  assert.equal((await state()).mistakes.length, 0)
  assert.deepEqual((await state()).done, { '2-0': 4 })
  console.log(
    'Gerätedesign, Icons, gespeicherter Lernstand, 16 Profi-Fälle, beide Tresore und Probearbeit OK',
  )
  await text('Prüfung')
  await text('Kurztest starten')
  for (let i = 0; i < 10; i++) await answer(false, true)
  assert.equal(await p.locator('.review-jump, .review-filters').count(), 0)
  await text('Fertig')
  assert.equal((await state()).results[0].correct, 10)
  await text('GAP 2')
  await text('Konten führen')
  await text('Vorbereitung starten')
  await text('Gespräch starten')
  await text('Leitfaden einblenden')
  await text('Fertig')
  await text('WiSo · Konjunktur')
  await text('Lösung vergleichen')
  await text('Fertig')
  await text('Lernfelder')
  await p.locator('input').fill('Meistausführungsprinzip')
  await click('main .box:last-child .line')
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
  const progress = p.getByRole('region', { name: 'Dein Fortschritt' })
  await progress.getByRole('button', { name: /Tagesziel/ }).click()
  const goal = p.getByRole('dialog', { name: 'Dein Tagesziel' })
  await goal.getByRole('button', { name: '50 XP', exact: true }).click()
  await goal.getByRole('button', { name: 'Fertig', exact: true }).click()
  assert.equal((await state()).goal, 50)
  await progress.getByRole('button', { name: /Schnellübung/ }).click()
  for (let i = 0; i < 5; i++) await answer()
  await text('Fertig')
  await text('Einstellungen')
  const saved = await state()
  const downloaded = p.waitForEvent('download')
  await text('Lernstand sichern')
  const download = await downloaded
  const path = await download.path()
  await text('Lernstand zurücksetzen')
  await text('Endgültig löschen')
  assert.equal((await state()).total, 0)
  await text('Einstellungen')
  const file = p.locator('input[type=file]')
  await file.setInputFiles({ name: 'invalid.json', mimeType: 'application/json', buffer: Buffer.from('{}') })
  await p.getByText(/keine gültige Bankly-Sicherung/).waitFor()
  assert.equal((await state()).total, 0)
  await file.setInputFiles(path)
  await text('Lernstand übernehmen')
  await p.getByText('Lernstand übernommen.').waitFor()
  assert.deepEqual(await state(), saved)
  await text('Lernstand zurücksetzen')
  await text('Endgültig löschen')
  assert.equal((await state()).total, 0)
  console.log('Sicherung, ungültige Datei und Wiederherstellung OK')
  console.log(
    'Lektion, Speicherung, Fehlertraining, Kurztest, Gespräch, Suche, Einstellungen, Schnellübung OK',
  )
  for (const width of [320, 375, 390, 500, 680, 820, 881, 1024, 1131, 1180, 1280, 1366, 1440]) {
    await p.setViewportSize({ width, height: 860 })
    await text(width <= 1130 ? 'Schule' : 'Klassenarbeit')
    await fit()
    for (const name of ['Lernfelder', 'Üben', 'Prüfung', 'Start', 'Statistik', 'Lernpfad']) {
      if (name === 'Statistik' && width <= 1130) await click('.hamburger')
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
