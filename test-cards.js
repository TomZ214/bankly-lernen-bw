import { chromium } from 'playwright-core'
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
])
assert.equal(answers.size, calculations.length)
assert.equal(Object.values(concepts).flat().length, 62)
assert.equal(
  new Set(
    Object.values(cards)
      .flat()
      .map((c) => c[0]),
  ).size,
  78,
)
assert.equal(new Set(calculations.map((t) => t.lf)).size, 13)
for (const task of calculations) {
  assert.equal(task.answer, answers.get(task.title), task.title)
  assert(cards[task.lf].some((pair) => pair[2] === task))
}
const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM || '/usr/bin/chromium',
  args: ['--no-sandbox'],
})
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
  await p.goto(process.env.APP_URL || 'http://127.0.0.1:3000')
  await text('Üben')
  for (const gap of [1, 2]) {
    await text('GAP ' + gap)
    await p.setViewportSize({ width: gap === 1 ? 320 : 1080, height: gap === 1 ? 640 : 800 })
    await p.emulateMedia({ colorScheme: gap === 1 ? 'dark' : 'light' })
    const before = await state()
    await text('8 Rechenkarten')
    const seen = new Set()
    const first = await loc('dialog h2').textContent()
    for (let i = 0; i < 9; i++) {
      await input.waitFor()
      await inDialog('dialog h2')
      const title = await loc('dialog h2').textContent()
      const task = calculations.find((t) => t.title === title)
      assert.equal(task.lf <= 5 ? 1 : 2, gap)
      if (i === 8) assert.equal(title, first)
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
    assert.equal(seen.size, 8)
    await p.getByText('Alle Karten geschafft!').waitFor()
    await text('Fertig')
    await text('8 Begriffskarten')
    await text('Antwort zeigen')
    await text('Gewusst')
    await p.keyboard.press('Escape')
    assert.deepEqual(await state(), before)
  }
  await text('Lernfelder')
  const search = loc('main input[type=search]')
  await search.fill('junge Aktie zu 32')
  await text('Fehlende Bezugsrechte zukaufen')
  await input.fill('609,20 Euro')
  await text('Ergebnis prüfen')
  assert.match(await loc('dialog .tip').textContent(), /Richtig!/)
  await text('Noch mal')
  assert.equal(await input.inputValue(), '')
  await text('Rechenweg anzeigen')
  await text('Verstanden')
  await text('Fertig')
  await search.fill('Meistausführungsprinzip')
  await loc('main .box:last-child .line').first().click()
  await text('Antwort zeigen')
  await text('Gewusst')
  await text('Fertig')
  assert.deepEqual(errors, [])
  console.log(
    'Alle 16 Rechenkarten in 13 Lernfeldern nachgerechnet und gelöst. Beide GAP, Eingabe, Hinweise, Wiederholung, Suche, Begriffskarten, 320 px dunkel und Desktop hell OK.',
  )
} finally {
  await browser.close()
}
