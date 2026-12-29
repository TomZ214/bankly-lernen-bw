import { chromium, webkit } from 'playwright-core'
import assert from 'node:assert/strict'
import { cards, concepts } from './src/cards.js'
import { calculations } from './src/calculations.js'

// Recompute all model amounts independently, including minimum fees and periods.
const answers = new Map([
  ['Auszahlung nach einem Vorschuss', (139250 - 5410 - 28470 - 2000 - 10000) / 100],
  ['Dispozinsen nach einer Gutschrift', ((1800 * 20 - 1200 * 12) * 12) / 36000],
  ['Geldautomat in Prag', 4800 / 25 + Math.max(5.5, (4800 / 25) * 0.0175)],
  ['Kartenzahlungen im Café', (344000 - 3440 * 0.75 - 86 * 8) / 100],
  ['Vorschusszinsen beim Sparbuch', ((1450 + 3350 - 2000) * 6) / 4000],
  ['Lücke beim Bausparen', (65000 * 2) / 5 - 17250 - 12 * 260],
  ['Leasing mit Sonderzahlung', 36 * (318 - 248) + 400 - 750 - 1950],
  ['Was spart die Umschuldung?', 18 * 285 - 24 * 202 - 75],
  ['Mindestpreis und Angebotsüberhang', (1260 - 980) * 14],
  ['Versicherung zum Bilanzstichtag', 3600 - (2 * 3600) / 12],
  ['Fehlende Bezugsrechte zukaufen', (18 * 3200 + (18 * 5 - 81) * 280 + 800) / 100],
  ['Bereitstellungszinsen beim Hausbau', (3 * 200000 - 80000) / 400],
  ['Zwei Jahre Preissteigerung', (1000 * 102 * 103) / 10000],
  ['Konditionsbeitrag einer Einlage', ((320000 * 27) / 1000 - (320000 * 21) / 1000) / 2],
  ['Selbstbehalt vor der Erstattung', ((4000 - 300) * 4) / 5],
  ['Erste Auszahlung beim Factoring', (40000 * (90 - 2)) / 100 - (36000 * 6) / 1200],
  ['Absagen beim Filialworkshop', 340 + 420 + 6 * 15 - 26 * (20 - 15)],
  ['Gehaltseingang und Freiposten', (600 + (11 + 7 - 2 * 5) * 35) / 100],
  ['Teilretoure vor dem Skonto', (1400 + Math.round(((80 - 8) * 650 * 90 * 98) / 10000)) / 100],
  ['Export mit zwei Wechselkursen', Math.round((55000 / 1.10 + 33000 / 1.20) * (100 - 0.12)) / 100],
  ['Zinsstaffel nach einer Auszahlung', (10000 * 0.024 + 5000 * 0.012 + 2 * 8000 * 0.024) / 3],
  ['Kreditrate vor der nächsten Jahresprämie', (2150 - 1480 - (720 - 420) / 3) * 0.8],
  ['Zusätzliche Einzelwertberichtigung', 95000 - 14000 - 28000 - 51000 + 4500],
  ['Restbetrag nach der Wiederanlage', ((250 * 180) % (49 * 104)) / 100],
  ['Freie Zeit für Beratung', ((200 * 12) / 60 / 2) * 44 - 315],
  ['Gliedertaxe mit Progression', (160000 * (25 + 2 * (70 / 2 - 25))) / 100],
  ['Tariferhöhung beim Wechsel in Teilzeit', (6 * 3000 * 1.04 + 450) * 0.8],
  ['Reales BIP je Einwohner', 8_736_000_000 / (200000 * 1.04) / 1.05],
  ['Rücklastschriften beim Ruderverein', (2 * 6800 + 1850 - 11000) / 100],
  ['Teilverkauf aus dem Fondssparplan', (((90 / 36 + 90 / 45) * 5180) / 2 - 290) / 100],
])
assert.equal(answers.size, calculations.length)
assert.equal(Object.values(concepts).flat().length, 62)
assert.equal(
  new Set(
    Object.values(cards)
      .flat()
      .map((c) => c[0]),
  ).size,
  92,
)
assert.equal(new Set(calculations.map((t) => t.lf)).size, 14)
assert.equal(cards.W.length, 2)
for (const task of calculations) {
  assert.equal(task.answer, answers.get(task.title), task.title)
  const euros = task.answer.toLocaleString('de-DE', { minimumFractionDigits: Number.isInteger(task.answer) ? 0 : 2 }) + ' €'
  assert(task.hint && !task.hint.includes(euros), task.title)
  assert(task.solution.includes(euros), task.title)
  assert(cards[task.lf].some((pair) => pair[2] === task))
}
const wk = process.argv.includes('--webkit')
const browser = wk
  ? await webkit.launch({ executablePath: webkit.executablePath() })
  : await chromium.launch({ executablePath: process.env.CHROMIUM || '/usr/bin/chromium', args: ['--no-sandbox'] })
try {
  const p = await browser.newPage({ reducedMotion: 'reduce' })
  const errors = []
  p.on('pageerror', (e) => errors.push(e.message))
  p.setDefaultTimeout(7500)
  const loc = (s) => p.locator(s)
  const text = (name) => p.getByText(name, { exact: true }).filter({ visible: true }).first().click()
  const shot = async (label) => {
    if (process.env.CARD_SHOTS) await p.screenshot({ path: process.env.CARD_SHOTS + '/' + label + '.png' })
  }
  const input = loc('.calculation input')
  const state = () => p.evaluate(() => JSON.parse(localStorage.getItem('bankly.de.v1')))
  const inDialog = async (selector) =>
    assert(
      await loc(selector).evaluate((el) => {
        const box = el.getBoundingClientRect()
        const dialog = el.closest('dialog').getBoundingClientRect()
        return box.top >= dialog.top - 1 && box.bottom <= dialog.bottom + 1
      }),
      selector + ' muss vollständig sichtbar sein',
    )
  const fit = async () =>
    assert(
      await loc('dialog').evaluate(
        (d) => d.scrollWidth <= d.clientWidth + 1 && document.documentElement.scrollWidth <= innerWidth,
      ),
    )
  const retry = loc('dialog .deck-retry')
  const summary = async (count) => {
    await p.getByText('Alle Karten geschafft!').waitFor()
    await loc('dialog h2:focus').waitFor()
    assert.match(await loc('dialog .deck-summary').innerText(), /\d/)
    if (count) {
      const label = count === 1 ? '1 Karte wiederholen' : count + ' Karten wiederholen'
      assert.equal((await retry.innerText()).trim(), label)
    } else assert.equal(await retry.count(), 0)
    await fit()
  }
  await p.goto(process.env.APP_URL || 'http://127.0.0.1:3000')
  await text('Üben')
  for (const gap of [1, 2]) {
    await text('GAP ' + gap)
    await p.setViewportSize({ width: gap === 1 ? 320 : 1080, height: gap === 1 ? 640 : 800 })
    await p.emulateMedia({ colorScheme: gap === 1 ? 'dark' : 'light' })
    const before = await state()
    const size = 15
    await text(size + ' Rechenkarten')
    const seen = new Set()
    const first = await loc('dialog h2').textContent()
    for (let i = 0; i <= size; i++) {
      if (gap === 2 && i === 1) await p.setViewportSize({ width: 320, height: 640 })
      await input.waitFor()
      await inDialog('dialog h2')
      const title = await loc('dialog h2').textContent()
      const task = calculations.find((t) => t.title === title)
      assert.equal(task.lf === 'W' || task.lf > 5 ? 2 : 1, gap)
      if (i === size) assert.equal(title, first)
      else assert(!seen.has(title))
      seen.add(title)
      assert.equal(await input.inputValue(), '')
      await fit()
      if (i === 0) {
        await input.fill('abc')
        await input.press('Enter')
        assert.match(await loc('#card-hint').textContent(), /Eurobetrag/)
        await inDialog('#card-hint')
        await input.fill('0')
        await text('Ergebnis prüfen')
        assert.match(await loc('#card-hint').textContent(), /Zu niedrig/)
        assert((await loc('#card-hint').textContent()).includes(task.hint))
        await inDialog('#card-hint')
        await fit()
        await shot('card-wrong' + gap)
        await text('Rechenweg anzeigen')
        assert.match(await loc('dialog .tip').textContent(), /Rechenweg/)
        await inDialog('dialog .tip')
        await text('Noch mal')
        continue
      }
      await input.fill('99999')
      await input.press('Enter')
      assert.match(await loc('#card-hint').textContent(), /Zu hoch/)
      await inDialog('#card-hint')
      const expected = answers.get(title)
      await input.fill(
        i % 2 ? expected.toLocaleString('de-DE', { minimumFractionDigits: 2 }) + ' €' : expected.toFixed(2),
      )
      await input.press('Enter')
      assert.match(await loc('dialog .tip').textContent(), /Richtig!/)
      assert.equal(await loc('dialog .tip p').textContent(), task.solution)
      await inDialog('dialog .tip')
      await inDialog('dialog .actions')
      await fit()
      if (i === 2) await shot('card-right' + gap)
      await text('Weiter')
    }
    assert.equal(seen.size, size)
    // The first card had a wrong answer, a revealed solution and a second pass.
    await summary(size)
    await loc('.deck-review summary').click()
    assert.deepEqual(new Set(await loc('.deck-review li').allTextContents()), seen)
    await loc('.deck-review summary').click()
    await text('Fertig')
    await text('8 Begriffskarten')
    await text('Antwort zeigen')
    await text('Gewusst')
    await p.keyboard.press('Escape')
    assert.deepEqual(await state(), before)
  }
  await text('Lernfelder')
  await p.setViewportSize({ width: 320, height: 568 })
  const search = loc('main input[type=search]')
  await search.fill('BIP-Deflator')
  const wiso = p.getByRole('button', { name: 'Reales BIP je Einwohner' })
  await loc('.filters').getByText('GAP 1').click()
  assert.equal(await wiso.count(), 0)
  await loc('.filters').getByText('GAP 2').click()
  await wiso.click()
  assert.match(await loc('dialog .eyebrow').textContent(), /WiSo BW/)
  await p.keyboard.press('Escape')
  await search.fill('WiSo BW')
  await loc('.catalog .fieldrow').click()
  const beforeCards = await state()
  const missed = cards.W[1][2]
  await text('2 Karteikarten')
  for (const [title, , task] of cards.W) {
    assert.equal(await loc('dialog h2').textContent(), title)
    await input.focus()
    if (task === missed) {
      await p.keyboard.type('123')
      await text('Ergebnis prüfen')
      assert.equal(await input.getAttribute('aria-invalid'), 'true')
      assert(await input.evaluate((el) =>
        el === document.activeElement && el.selectionStart === 0 && el.selectionEnd === 3,
      ))
    } else {
      // A formatting error alone must not put this card in the retry deck.
      await p.keyboard.type('abc')
      await p.keyboard.press('Enter')
      assert.match(await loc('#card-hint').textContent(), /Eurobetrag/)
      await input.fill('')
    }
    const amount = task.answer.toLocaleString('de-DE', { minimumFractionDigits: 2 })
    await p.keyboard.type(amount[0])
    if (task === missed) {
      assert.equal(await input.getAttribute('aria-invalid'), 'false')
      assert((await loc('#card-hint').textContent()).includes(task.hint))
    }
    await p.keyboard.type(amount.slice(1))
    await p.keyboard.press('Enter')
    assert.match(await loc('dialog .tip').textContent(), /Richtig!/)
    await inDialog('dialog .tip')
    await inDialog('dialog .actions')
    await fit()
    const amounts = loc('dialog .tip .question-amount')
    assert(await amounts.evaluateAll((els) => els.length && els.every((el) => el.getClientRects().length === 1)))
    await text('Weiter')
  }
  await summary(1)
  assert((await loc('.deck-single').innerText()).includes(missed.title))
  await retry.click()
  assert.equal(await loc('dialog h2').textContent(), missed.title)
  assert.equal(await input.inputValue(), '')
  // Revealing the answer alone qualifies this card again. A clean attempt clears it.
  await text('Rechenweg anzeigen')
  await text('Verstanden')
  await summary(1)
  await retry.click()
  await input.fill(String(missed.answer))
  await input.press('Enter')
  await text('Weiter')
  await summary(0)
  await text('Fertig')
  await loc('.filters').getByText('Alle', { exact: true }).click()
  await p.setViewportSize({ width: 1080, height: 800 })
  await search.fill('junge Aktie zu 32')
  await text('Fehlende Bezugsrechte zukaufen')
  await input.fill('609,20 Euro')
  await text('Ergebnis prüfen')
  assert.match(await loc('dialog .tip').textContent(), /Richtig!/)
  await text('Noch mal')
  await loc('dialog h2:focus').waitFor()
  assert.equal(await input.inputValue(), '')
  await text('Rechenweg anzeigen')
  await text('Verstanden')
  await summary(1)
  await text('Fertig')
  await search.fill('Meistausführungsprinzip')
  await loc('main .box:last-child .line').first().click()
  await text('Antwort zeigen')
  await text('Noch mal')
  await loc('dialog h2:focus').waitFor()
  await text('Antwort zeigen')
  await text('Gewusst')
  await summary(1)
  await text('Fertig')
  assert.deepEqual(await state(), beforeCards)
  assert.deepEqual(errors, [])
  console.log(
    (wk ? 'WebKit' : 'Chromium') + ' · 30 Rechenkarten in 13 Lernfeldern und WiSo BW nachgerechnet und gelöst. Beide GAP, Eingabe, Hinweise, Wiederholung, Suche, Filter, Begriffskarten, 320 px und Desktop OK.',
  )
} finally {
  await browser.close()
}
