import { chromium, webkit } from 'playwright-core'
import assert from 'node:assert/strict'
import { areas, mark, readPoints, simulate } from './src/exam-score.js'

assert.deepEqual(areas.map(a => a.weight), [20, 20, 20, 30, 10])
assert.deepEqual(['', ' ', ' 0 ', '050', '100'].map(readPoints), [null, null, 0, 50, 100])
for (const s of ['-1', '101', '1e2', '50.0', '49,9', ' 5 0 ', 'x']) assert(Number.isNaN(readPoints(s)))
for (const value of [-1, 101, 2.4, Infinity, NaN, undefined]) assert.equal(simulate([value, 50, 50, 50, 50], 50), null)
for (const [i, min] of [92, 81, 67, 50, 30, 0].entries()) {
  assert.equal(Number(mark(min)[0]), i + 1)
  if (min) assert.equal(Number(mark(min - 0.1)[0]), i + 2)
}
const full = (points) => simulate(points, 50)
const oral = points => full(points).alternatives.map(a => [areas.indexOf(a.area), a.oral])
assert(full([0, 100, 100, 100, 100]).passed)
assert(!full([49, 50, 50, 50, 51]).passed) // 49.9 is below the unrounded threshold.
assert(!full([100, 49, 50, 50, 50]).passed) // GAP 2 = 49.75.
assert(!full([60, 65, 41, 49, 52]).passed) // Two areas below 50.
assert(full([60, 65, 41, 50, 52]).passed)
assert(!full([100, 100, 100, 29, 100]).passed)
assert(full([100, 100, 100, 30, 100]).passed)
assert.deepEqual(oral([100, 100, 100, 29, 100]), []) // Customer conversation excluded.
assert.deepEqual(oral([60, 65, 41, 49, 52]), [[2, 68]])
assert.deepEqual(oral([100, 49, 49, 100, 100]), [[1, 52], [2, 52]])
assert.deepEqual(oral([100, 100, 100, 100, 29]), [[4, 32]])
assert.deepEqual(oral([100, 30, 30, 30, 100]), [])
assert.deepEqual(oral([100, 30, 100, 100, 100]), [])
assert.equal(simulate([0, 100, 100, null, 100], 81).needed, null)
assert.equal(simulate([80, null, null, null, null], 81).needed, 82)
assert.equal(simulate([null, 100, 100, 100, 100], 50).needed, 0)

// Independent check in tenths of a point. Sort GAP 2 from lowest to highest to test the two area limits.
function qualifies([a, b, c, d, e], goal, scale = 1) {
  const part = b * 2 + c * 2 + d * 3 + e
  const sorted = [b, c, d, e].sort((x, y) => x - y)
  return part + a * 2 >= 10 * goal * scale && part >= 400 * scale && sorted[1] >= 50 * scale && sorted[0] >= 30 * scale
}
let seed = 261228
const roll = () => (seed = seed * 16807 % 2147483647) % 101
for (let i = 0; i < 1000; i++) {
  const values = areas.map(roll)
  const target = [50, 67, 81, 92][i % 4]
  const grade = full(values)
  assert.equal(grade.passed, qualifies(values, 50))
  const expected = []
  if (!grade.passed) for (const pos of [1, 2, 4]) {
    if (values[pos] >= 50) continue
    const tri = values.map(n => 3 * n)
    for (let k = 0; k <= 100; k++) {
      tri[pos] = values[pos] * 2 + k
      if (qualifies(tri, 50, 3)) {
        expected.push([pos, k])
        break
      }
    }
  }
  assert.deepEqual(oral(values), expected)
  const mask = i % 31 + 1
  const open = values.map((n, j) => mask & (1 << j) ? null : n)
  const { needed } = simulate(open, target)
  const sufficient = n => qualifies(open.map(p => p ?? n), target)
  if (needed === null) assert(!sufficient(100))
  else {
    assert(sufficient(needed))
    if (needed > 0) assert(!sufficient(needed - 1))
  }
}

const wk = process.argv.includes('--webkit')
const url = process.env.APP_URL || 'http://127.0.0.1:3000/?lernen'
const browser = wk ? await webkit.launch({ executablePath: webkit.executablePath() }) :
  await chromium.launch({ executablePath: process.env.CHROMIUM || '/usr/bin/chromium', args: ['--no-sandbox'] })
const errors = []
try {
  for (const width of [320, 375, 390, 820, 1280]) {
    const gap = width === 375 || width === 1280 ? 2 : 1
    const p = await browser.newPage({ viewport: { width, height: width === 320 ? 568 : 840 },
      isMobile: width < 820, hasTouch: width < 820, locale: 'de-DE',
      colorScheme: gap === 1 ? 'light' : 'dark', reducedMotion: 'reduce', serviceWorkers: 'block' })
    p.on('pageerror', e => errors.push(e.message))
    p.setDefaultTimeout(11000)
    await p.addInitScript(gap => localStorage.setItem('bankly.de.v1', JSON.stringify({
      started: true, introduced: true, startAnimation: false, gap,
    })), gap)
    await p.goto(url)
    const click = label => p.getByText(label, { exact: true }).filter({ visible: true }).first().click()
    await click('Prüfung')
    const groups = p.locator('.exam-actions')
    assert.equal(await groups.count(), gap === 1 ? 1 : 3)
    for (const group of await groups.all()) {
      assert.deepEqual(await group.locator('button small').allTextContents(), ['10 Fragen · 12 Min.', '30 Fragen · 35 Min.'])
    }
    assert.equal(await p.getByRole('heading', { name: 'Mündliche Prüfung' }).count(), gap === 2 ? 1 : 0)
    assert(await p.locator('.exam').evaluate(el => el.scrollWidth <= el.clientWidth))
    const entry = p.locator('.score-link')
    const d = p.locator('dialog')
    const fields = d.locator('input')
    const text = sel => d.locator(sel).innerText()
    const saved = () => p.evaluate(() => localStorage.getItem('bankly.de.v1'))
    const before = await saved()
    await entry.click()
    assert.equal(await fields.count(), 5)
    assert.equal(await text('.score-ring b'), '50')
    await fields.first().fill('80')
    await fields.first().press('Enter')
    assert(await fields.nth(1).evaluate(el => el === document.activeElement))
    await d.locator('select').selectOption('81')
    assert.equal(await text('.score-ring b'), '82')
    await fields.first().fill('0')
    assert.match(await text('[role=status]'), /Ziel außer Reichweite/)
    assert.equal(await text('.score-ring b'), '80')
    for (const bad of ['101', '-1', '1e2', '55,4', 'x']) {
      await fields.first().fill(bad)
      assert.equal(await fields.first().getAttribute('aria-invalid'), 'true')
      assert.equal(await d.locator('.score-rules').count(), 0)
    }
    await click('Leeren')
    await d.locator('select').selectOption('50')
    await click('Beispiel')
    assert.equal(await text('.score-ring b'), '50')
    assert.match(await text('[role=status]'), /Kunden beraten/)
    await fields.nth(3).fill('49')
    assert.equal(await text('.score-ring b'), '53,1')
    assert.match(await text('[role=status]'), /2 von 4 Bereichen in GAP 2 erreichen 50 Punkte/)
    assert.equal(await d.locator('.score-rules .unmet').count(), 1)
    assert.match(await text('.score-supplement'), /68 Punkte/)
    if (width === 320) {
      // The verdict and its reason must stay visible while editing the last field.
      await fields.last().evaluate(el => el.scrollIntoView({ block: 'center' }))
      await fields.last().focus()
      assert(await d.evaluate(dialog => {
        const result = dialog.querySelector('.score-preview').getBoundingClientRect()
        const field = dialog.querySelector('input:focus').getBoundingClientRect()
        const box = dialog.getBoundingClientRect()
        return result.top >= box.top && result.bottom <= field.top && field.bottom <= box.bottom
      }))
    }
    assert(await d.evaluate(el => el.scrollWidth <= el.clientWidth))
    await fields.nth(3).fill('50')
    assert.equal(await d.locator('.score-supplement').count(), 0)
    assert.equal(await d.locator('.score-rules .met').count(), 4)
    assert.match(await text('[role=status]'), /Bestanden im Modell/)
    if (width === 1280) {
      await d.locator('select').selectOption('81')
      assert.match(await text('[role=status]'), /Bestanden im Modell[\s\S]*81 Punkten/)
      await d.locator('select').selectOption('50')
      for (const [points, detail] of [
        [[49, 50, 50, 50, 51], /insgesamt mindestens 50 Punkte/],
        [[100, 49, 50, 50, 50], /GAP 2 liegt mit 49,75 Punkten/],
        [[100, 100, 100, 29, 100], /Kunden beraten.*unter 30 Punkten/],
        [[100, 100, 100, 29, ''], /Ziel außer Reichweite[\s\S]*Kunden beraten.*unter 30 Punkten/],
      ]) {
        for (const [i, value] of points.entries()) await fields.nth(i).fill(String(value))
        assert.match(await text('[role=status]'), detail)
      }
    }
    await click('Wie wird gerechnet?')
    assert.equal(await d.locator('details[open] a').count(), 2)
    assert(await d.evaluate(el => el.scrollWidth <= el.clientWidth))
    await d.getByRole('button', { name: 'Fertig' }).click()
    await d.waitFor({ state: 'hidden' })
    await entry.click()
    assert.deepEqual(await fields.evaluateAll(nodes => nodes.map(n => n.value)), ['', '', '', '', ''])
    await p.keyboard.press('Escape')
    await d.waitFor({ state: 'hidden' })
    assert.equal(await saved(), before)
    await p.close()
  }
  assert.deepEqual(errors, [])
  console.log(wk ? 'WebKit' : 'Chromium', 'GAP-Rechner OK · 1.000 Punktesätze mit Lücken und Ergänzung, Grenzwerte, 5 Breiten, beide GAP, keine Speicherung')
} finally {
  await browser.close()
}
