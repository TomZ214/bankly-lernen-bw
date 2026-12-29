import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { chromium, webkit } from 'playwright-core'
import { drawPractice } from './src/random.js'

const fields = ['early', 'late', 'bw', 'extra1', 'extra2', 'extraBW', 'praxis', 'mehr']
  .flatMap((file) => JSON.parse(readFileSync('src/' + file + '.json')))
const questions = fields.flatMap((f) =>
  f.lessons.flatMap((l) => l.q.map(([prompt, answer], i) => ({ lf: f.lf, id: l.id + '-' + i, prompt, answer }))),
)
const one = questions.filter((q) => q.lf === 3)
const key = (q) => q.id.slice(0, q.id.lastIndexOf('-'))
const subjects = [...new Set(one.map(key))]
const count = subjects.length
const seen = new Set(one.slice(4).map((q) => q.id))
for (let i = 0; i < 50; i++) {
  assert.equal(new Set(drawPractice(questions, 16).map((q) => q.lf)).size, 16)
  assert.equal(new Set(drawPractice(one, count).map(key)).size, count)
  const mix = drawPractice(one, 20, seen)
  assert.equal(new Set(mix).size, 20)
  assert(mix.every((q, idx) => seen.has(q.id) === (idx >= 4)))
}
assert.deepEqual(drawPractice([], 10), [])
assert.equal(drawPractice(one, one.length + 1).length, one.length)

const url = process.env.APP_URL || 'http://127.0.0.1:3000/?lernen'
const wk = process.argv.includes('--webkit')
const browser = wk
  ? await webkit.launch({ executablePath: webkit.executablePath() })
  : await chromium.launch({ executablePath: process.env.CHROMIUM || '/usr/bin/chromium', args: ['--no-sandbox'] })
const errors = []
const sizes = [[320, 568], [375, 812], [414, 896], [820, 1024], [1280, 800]]

// A card which moves away from the pointer will repeatedly lose and regain hover.
async function desktop() {
  const p = await browser.newPage({ viewport: { width: 1300, height: 810 }, reducedMotion: 'reduce' })
  p.on('pageerror', (e) => errors.push(e.message))
  const edge = async (selector) => {
    const card = p.locator(selector).first()
    await p.mouse.move(0, 0)
    await card.evaluate((node) => node.scrollIntoView({ block: 'center' }))
    const box = await card.boundingBox()
    await p.mouse.move(box.x + box.width / 2, Math.floor(box.y + box.height) - 1)
    const steady = await card.evaluate(async (node) => {
      for (let frame = 0; frame < 5; frame++) {
        await new Promise(requestAnimationFrame)
        if (!node.matches(':hover')) return false
      }
      return true
    })
    assert(steady, 'Stabile Klickfläche am unteren Rand von ' + selector)
  }
  await p.addInitScript(() => {
    localStorage.setItem('bankly.de.v1', JSON.stringify({ startAnimation: false, introduced: true }))
  })
  await p.goto(new URL(url).origin)
  await edge('.cash button')
  await p.goto(url)
  for (const selector of ['.activity-pick.watch', '.home-links button', '.home-pass']) await edge(selector)
  await p.locator('aside nav').getByText('Üben', { exact: true }).click()
  for (const selector of ['.pass-small', '.game-card', '.run-promo', '[data-film="rate"]']) await edge(selector)
  await p.close()
}

try {
  const page = await browser.newPage({
    viewport: { width: 375, height: 812 },
    locale: 'de-DE',
    isMobile: true,
    hasTouch: true,
    reducedMotion: 'reduce',
  })
  page.on('pageerror', (e) => errors.push(e.message))
  page.setDefaultTimeout(9000)
  // Both exam mistakes stay in the error book. Only the wrong answer has a memory note.
  const skipped = one[0].id
  await page.addInitScript(
    ({ ids, skipped, subjects }) => {
      const memo = Object.fromEntries(ids.map((id, i) => [id, [i ? 1 : 0, '2026-10-10']]))
      const data = {
        mistakes: [skipped, ids[0]], memo, subjects, study: true,
        started: true, introduced: true, hints: false, startAnimation: false,
      }
      localStorage.setItem('bankly.de.v1', JSON.stringify(data))
    },
    { ids: [...seen], skipped, subjects },
  )
  const modes = page.getByRole('group', { name: 'Übungsart' })
  const choose = (name) => modes.getByRole('button', { name, exact: true }).tap()
  const selected = () => modes.locator('[aria-pressed=true]').innerText()
  const lengths = page.locator('.round-lengths')
  const start = page.locator('.practice-round .primary')
  const calc = page.getByLabel('Lernfeld zum Rechnen wählen')
  const launch = async (n) => {
    assert.equal((await start.innerText()).trim(), n + ' Fragen starten')
    await start.tap()
    await page.locator('.choice').first().tap()
    await page.waitForFunction(() => localStorage.getItem('bankly.runde:gast'))
    const saved = await page.evaluate(() => JSON.parse(localStorage.getItem('bankly.runde:gast')))
    assert.equal(new Set(saved.ids).size, n)
    await page.locator('.sessionbar button').tap()
    await page.getByRole('button', { name: 'Runde abbrechen', exact: true }).tap()
    await modes.waitFor()
    assert.equal(await page.evaluate(() => localStorage.getItem('bankly.runde:gast')), null)
    return saved.ids
  }
  await page.goto(url)
  await page.locator('.mobileNav').getByText('Schule', { exact: true }).tap()
  assert.equal(await page.locator('.study-progress strong').innerText(), seen.size + ' von ' + one.length + ' geübt')
  await page.getByText('2 Fehler aus diesen Themen wiederholen', { exact: true }).waitFor()
  await page.locator('.mobileNav').getByText('Üben', { exact: true }).tap()
  assert.equal(await selected(), 'Alle')
  for (const [width, height] of sizes) {
    await page.setViewportSize({ width, height })
    await page.emulateMedia({ colorScheme: width === 320 || width === 820 ? 'light' : 'dark' })
    await page.evaluate(() => document.fonts.ready)
    const buttons = await modes.locator('button').evaluateAll((buttons) =>
      buttons.map((b) => {
        const { top, bottom, left, right, width, height } = b.getBoundingClientRect()
        return width >= 44 && height >= 44 && top >= 0 && bottom < innerHeight - 65 &&
          left >= 0 && right <= innerWidth && b.scrollWidth <= b.clientWidth
      }),
    )
    assert.equal(buttons.length, 8)
    assert(buttons.every(Boolean), 'Mode out of bounds at ' + width)
    await choose('Mix')
    const box = await start.boundingBox()
    assert(box.y + box.height < height - 63, 'Start out of view at ' + width)
    assert.equal(await page.locator('.run-promo').count(), 0)
    assert(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth))
    await choose('Alle')
  }
  await page.setViewportSize({ width: 375, height: 812 })
  await choose('Videos')
  const search = page.getByLabel('Lernvideos durchsuchen')
  await search.fill('Zinsen')
  await choose('Fälle')
  const cases = page.getByLabel('Profi-Fall auswählen')
  await cases.selectOption({ index: 1 })
  const picked = await cases.inputValue()
  await choose('Karten')
  await page.getByText('8 Begriffskarten').waitFor()
  await choose('Fälle')
  assert.equal(await cases.inputValue(), picked)
  await choose('Videos')
  assert.equal(await search.inputValue(), 'Zinsen')
  await choose('Spiele')
  await page.locator('.run-promo').waitFor()
  await choose('Themen')
  await page.getByLabel('Thema wählen').selectOption('3')
  await lengths.getByText('15').tap()
  const fresh = page.getByRole('checkbox', { name: 'Neue Fragen bevorzugen' })
  assert(await fresh.isChecked())
  assert.equal(await page.locator('.round-count small').innerText(), '4 von ' + one.length + ' neu')
  const ids = await launch(15)
  assert(ids.every((id, idx) => id.startsWith('3-') && seen.has(id) === (idx >= 4)))
  assert(ids.slice(0, 4).includes(skipped))
  assert.equal(await selected(), 'Themen')
  assert.equal(await page.getByLabel('Thema wählen').inputValue(), '3')
  assert.equal(await lengths.locator('[aria-pressed=true]').innerText(), '15')
  await fresh.uncheck()
  await choose('Mix')
  assert.equal(await fresh.isChecked(), false)
  const mixed = await launch(10)
  assert.equal(new Set(mixed.slice(0, 6).map((id) => id.split('-')[0])).size, 6)
  await choose('Rechnen')
  await calc.selectOption('4')
  await lengths.getByText('20').tap()
  const math = await launch(20)
  for (const id of math) {
    const q = questions.find((q) => q.id === id)
    assert(q.lf === 4 && /\d/.test(q.prompt) && /\d/.test(q.answer))
  }
  await page.locator('.switch').getByText('GAP 2').tap()
  assert.equal(await calc.inputValue(), '')
  await calc.selectOption('W')
  const max = Number(await lengths.locator('button').last().innerText())
  assert(max > 5 && max < 20)
  await lengths.locator('button').last().tap()
  const short = await launch(max)
  assert(short.every((id) => id.startsWith('W-')))
  await page.locator('.switch').getByText('GAP 1').tap()
  assert.equal(await calc.inputValue(), '4')
  assert.equal(await lengths.locator('[aria-pressed=true]').innerText(), '20')
  await page.goBack()
  await modes.getByRole('button', { name: 'Alle', pressed: true }).waitFor()
  await page.goBack()
  await page.locator('.home').waitFor()
  await desktop()
  assert.deepEqual(errors, [])
  console.log((wk ? 'WebKit' : 'Chromium') + ' OK · 8 Übungsarten, 5 Breiten, beide GAP, Auswahl, neue Fragen, Längen, Rückkehr')
} finally {
  await browser.close()
}
