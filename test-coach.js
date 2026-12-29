import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { chromium, webkit } from 'playwright-core'
import { amount, cases, coachFor, drawCase, guidance, makeCase, variations } from './src/coach-cases.js'

const lessons = ['early', 'late', 'bw', 'extra1', 'extra2', 'extraBW', 'praxis', 'mehr']
  .flatMap((f) => JSON.parse(readFileSync('src/' + f + '.json')))
  .flatMap((f) => f.lessons)
const ids = new Set(lessons.flatMap((l) => l.q.map((_, n) => l.id + '-' + n)))
for (const id of Object.keys(coachFor)) assert(ids.has(id), 'Missing question ' + id)

// Recalculate from the values actually printed on the slip, not the generator parameters.
const number = (v) => Number(v.replaceAll('.', '').replace(',', '.').match(/[\d,]+(?:\.\d+)?/)[0])
// Round in millionths first so e.g. 107425 × 3.6% / 12 = 322.275 rounds up.
const cents = (n) => Math.floor((Math.round(n * 1e6) + 5000) / 10000)
function expected({ kind, story, facts }) {
  const values = facts.map(([, v]) => number(v))
  const [a, b, c, d, e] = values
  switch (kind) {
    case 'karte': {
      const own = Math.min(50, a)
      return [a + b, own, a + b - own]
    }
    case 'zins':
      return [a * b / 100, a * b / 1200, a * b * c / 36000]
    case 'rate': {
      const first = a * b / 1200
      return [first, a + first - c, (a + first - c) * b / 1200]
    }
    case 'kupon':
      return [a * b / 100, a * c / 100, a * (100 + c - b) / 100]
    case 'skonto':
      return [a * b / 100, a * (100 - b) / 100, a * b / 100 - c]
    case 'import': {
      const outgoing = story.includes('zahlt')
      const euros = a / (outgoing ? b : c)
      const fee = Math.max(e, euros * d / 100)
      return [euros, fee, euros + (outgoing ? fee : -fee)]
    }
    case 'kredit': {
      const rate = number(facts[2][1].split('=')[1])
      const total = a * (100 + b) / 100
      return [a * b / 100, total, total / rate]
    }
  }
}

const pools = {}
const mia = makeCase('karte', 17)
assert.match(mia.story, /zweimal Geld ab/)
assert.match(mia.steps[0].question, /beide Abhebungen zusammen/)
assert.deepEqual(mia.facts, [
  ['1. Abhebung vor der Sperranzeige', '300,00\u00a0€'],
  ['2. Abhebung nach der Sperranzeige', '170,00\u00a0€'],
])
assert.deepEqual(mia.steps.map((s) => s.answer), [470, 50, 420])
assert.match(guidance(mia.steps[0], 130), /Kontoständen.*zwei Abhebungen\. Addiere die Beträge/)
assert.equal(amount(238.5), '238,50\u00a0€')
assert.equal(amount(550, 'USD'), '550,00\u00a0USD')
assert.equal(amount(2.5, '%'), '2,5\u00a0%')
for (const [kind, definition] of Object.entries(cases)) {
  const pool = Array.from({ length: variations }, (_, number) => makeCase(kind, number))
  assert.equal(new Set(pool.map((o) => JSON.stringify(o.facts))).size, variations)
  for (const exercise of pool) {
    const { steps } = exercise
    if (kind === 'karte') {
      const [a, b] = exercise.facts.map(([, v]) => number(v))
      assert.match(exercise.story, /zweimal/)
      assert.match(exercise.facts[0][0], /1\. Abhebung vor der Sperranzeige/)
      assert.match(exercise.facts[1][0], /2\. Abhebung nach der Sperranzeige/)
      assert.match(steps[0].question, /beide Abhebungen zusammen/)
      assert.match(guidance(steps[0], Math.abs(a - b)), /Kontoständen.*Addiere die Beträge/)
      assert.equal(new Set(steps[0].errors.map(([v]) => v)).size, steps[0].errors.length)
      assert(steps[2].explanation.includes(amount(Math.min(50, a))))
    }
    assert.deepEqual(steps.map((s) => cents(s.answer)), expected(exercise).map(cents), kind + ' ' + exercise.number)
    for (const task of steps) {
      assert(task.answer > 0 && cents(task.answer) / 100 === task.answer)
      assert(task.hint && task.calculation && task.question)
      for (const [value, hint] of task.errors) {
        assert.notEqual(value, task.answer)
        assert(hint && guidance(task, value))
      }
    }
  }
  for (const id of definition.questions) assert.equal(coachFor[id], kind)
  const deck = Array.from({ length: variations + 1 }, () => drawCase(kind).number)
  assert.equal(new Set(deck.slice(0, -1)).size, variations)
  assert.notEqual(deck.at(-1), deck.at(-2))
  pools[kind] = pool
}
console.log(Object.keys(cases).length * variations + ' Rechenfälle aus den angezeigten Daten nachgerechnet')

const wk = process.argv.includes('--webkit')
const url = process.env.APP_URL || 'http://127.0.0.1:3000/?lernen'
const browser = wk
  ? await webkit.launch({ executablePath: webkit.executablePath() })
  : await chromium.launch({ executablePath: process.env.CHROMIUM || '/usr/bin/chromium', args: ['--no-sandbox'] })
const errors = []
const page = await browser.newPage({
  viewport: { width: 375, height: 812 }, hasTouch: true, isMobile: true,
  locale: 'de-DE', colorScheme: 'dark', reducedMotion: 'reduce', serviceWorkers: 'block',
})
page.on('pageerror', (e) => errors.push(e.message))
page.setDefaultTimeout(9500)
const state = () => page.evaluate(() => JSON.parse(localStorage.getItem('bankly.de.v1')))
const loc = (s) => page.locator(s)
const text = (s) => page.getByText(s, { exact: true }).filter({ visible: true }).first().click()
const input = loc('#coach-number')
const next = loc('.coach-end .primary')
const dialog = loc('dialog:has(.coach)')
const done = () => dialog.waitFor({ state: 'detached' })
const fit = async () => {
  assert(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth))
  assert(await dialog.evaluate((d) => d.scrollWidth <= d.clientWidth + 1))
}
async function expectVisibleHint() {
  const tip = loc('.coach-tip')
  await tip.waitFor()
  assert(await tip.evaluate((el) => {
    const r = el.getBoundingClientRect()
    return [r.top + 1, r.bottom - 1].every((y) => el.contains(document.elementFromPoint(r.x + r.width / 2, y)))
  }), 'The full hint must be visible without scrolling the dialog')
}
async function match(kind) {
  await input.waitFor()
  const details = await loc('.coach-receipt dd').allTextContents()
  const current = pools[kind].find((o) => o.facts.every(([, value], i) => value === details[i]))
  assert(current, JSON.stringify(details))
  return current
}

try {
  await page.addInitScript(() => {
    localStorage.setItem('bankly.de.v1', JSON.stringify({
      started: true, introduced: true, startAnimation: false, hints: false, subjects: ['3-13'], study: true,
    }))
  })
  await page.goto(url)
  await text('Üben')
  await text('Rechnen')
  await text('Rechencoach')
  const baseline = await state()
  const sizes = [[320, 568], [375, 812], [414, 896], [820, 1024], [1350, 856]]
  for (const [i, kind] of Object.keys(cases).entries()) {
    if (kind === 'kupon') await loc('.switch').getByText('GAP 2').tap()
    const [width, height] = sizes[i % sizes.length]
    await page.setViewportSize({ width, height })
    await page.emulateMedia({ colorScheme: i % 2 ? 'dark' : 'light' })
    assert.equal(await loc('.coach-option').count(), 4)
    if (kind === 'karte') {
      // Draw the 300 + 170 example first from a fresh Fisher–Yates bag.
      await loc('.coach-option.case-karte').evaluate((button) => {
        const random = Math.random
        Math.random = () => 17.5 / 48
        try { button.click() } finally { Math.random = random }
      })
    } else await loc('.coach-option.case-' + kind).click()
    const first = await match(kind)
    await fit()
    if (kind === 'karte') {
      assert.equal(first.number, mia.number)
      assert.deepEqual(await loc('.coach-receipt dt').allTextContents(), mia.facts.map(([name]) => name))
      await text('Tipp')
      await expectVisibleHint()
      assert((await loc('.coach-tip').innerText()).includes(mia.steps[0].hint))
      await input.fill('130')
      await input.press('Enter')
      await expectVisibleHint()
      assert.match(await loc('.coach-tip').innerText(), /zwei Abhebungen\. Addiere die Beträge/)
      // Scroll back toward the amounts before entering a correction.
      await dialog.evaluate((d) => { d.scrollTop -= 32 })
      const before = await input.boundingBox()
      await input.fill('4')
      assert.equal(await input.getAttribute('aria-invalid'), 'false')
      assert.equal(await loc('.coach-tip.bad-input').count(), 0)
      assert.match(await loc('.coach-tip').innerText(), /Zum letzten Versuch[\s\S]+zwei Abhebungen\. Addiere die Beträge/)
      assert(Math.abs((await input.boundingBox()).y - before.y) < 2, 'The input moved while correcting an answer')
      assert.equal(await loc('.coach-end .secondary').innerText(), 'Schritt zeigen')
      await input.fill('80,40,4')
      await input.press('Enter')
      assert.match(await loc('.coach-tip').innerText(), /Eingabe prüfen/)
      assert.equal(await input.getAttribute('aria-invalid'), 'true')
      await page.goBack()
      await loc('.discard').waitFor()
      await loc('.discard .primary').tap()
      assert.equal(await input.inputValue(), '80,40,4')
      // Locator.fill or locator.press would silently put the focus back themselves.
      assert(await input.evaluate((field) => document.activeElement === field))
      await page.keyboard.type('5')
      assert.match(await input.inputValue(), /5$/)
      for (const back of [() => page.goBack(), () => page.keyboard.press('Escape')]) {
        await back()
        await loc('.discard').waitFor()
        await back()
        await loc('.discard').waitFor({ state: 'detached' })
        assert(await input.evaluate((field) => document.activeElement === field))
        assert.match(await input.inputValue(), /5$/)
      }
    }
    for (const [idx, step] of first.steps.entries()) {
      if (idx > 0) assert.equal(await loc('.coach-tip').count(), 0)
      if (idx === 1 && kind === 'rate') {
        const [value, message] = step.errors[0]
        await input.fill(String(value))
        await input.press('Enter')
        await loc('.coach-tip').waitFor()
        assert((await loc('.coach-tip').innerText()).includes(message))
        await input.fill('1')
        assert((await loc('.coach-tip').innerText()).includes(message))
        assert.equal(await input.getAttribute('aria-invalid'), 'false')
        assert.equal(await loc('.coach-end .secondary').innerText(), 'Schritt zeigen')
        await fit()
      }
      const exact = amount(step.answer, step.unit)
      if (idx === 2 && kind === 'rate') {
        await input.fill(step.answer.toFixed(3))
        await input.press('Enter')
        await loc('.coach-tip').waitFor()
        assert.match(await loc('.coach-tip').innerText(), /Runde auf Cent/)
      }
      if (idx === 0 && kind === 'karte') {
        await input.fill('130')
        await input.press('Enter')
        await text('Schritt zeigen')
      } else {
        await input.fill(idx === 1 ? exact : String(step.answer))
        await next.click()
      }
      await loc('.coach-checked').waitFor()
      assert.equal(await loc('.coach-line strong').last().textContent(), exact)
      if (kind === 'karte') {
        const result = await loc('.coach-checked').innerText()
        if (idx === 0) {
          assert.match(result, /vollständig \(§ 675u BGB\)/)
          assert.match(result, /getrennt im nächsten Schritt/)
        } else {
          assert.match(result, /§ 675v BGB/)
          assert.doesNotMatch(result, /nächsten Schritt/)
        }
        if (idx === 2) {
          assert.match(result, /420,00\s*€/)
          assert.match(result, /Verlust beträgt 50,00\s*€/)
          assert.equal(await loc('.coach-checked .shown').count(), 1)
          await loc('.coach-recap summary').click()
          assert(await dialog.evaluate((d) => {
            d.scrollTop = d.scrollHeight
            const close = d.querySelector('.x')
            const r = close.getBoundingClientRect()
            return close.contains(document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2))
          }), 'Close control must remain reachable at the end of the explanation')
        }
      }
      await fit()
      if (idx < 2) await next.click()
    }
    await text('Jetzt ohne Hilfe')
    const second = await match(kind)
    assert.notEqual(first.number, second.number)
    if (kind === 'karte') {
      assert.match(await dialog.innerText(), /starke Kundenauthentifizierung/)
      assert.deepEqual(await loc('.coach-receipt dt').allTextContents(), mia.facts.map(([name]) => name))
    }
    if (kind === 'zins') {
      await text('Schritt für Schritt')
      assert.equal((await match(kind)).number, second.number)
      await text('Tipp')
      await text('Schritt zeigen')
      await loc('.coach-checked .shown').waitFor()
      await page.goBack()
    } else {
      await input.fill(second.steps.at(-1).answer.toFixed(2).replace('.', ','))
      await next.click()
      await loc('.coach-checked.final .solved').waitFor()
      if (kind === 'karte') {
        const result = await loc('.coach-checked').innerText()
        assert.match(result, /§ 675u BGB/)
        assert.match(result, /§ 675v BGB/)
        assert.doesNotMatch(result, /nächsten Schritt/)
      }
      assert.equal(await loc('.coach-line').count(), 3)
      await text('Fertig')
    }
    await done()
  }
  assert.deepEqual((await state()).days, baseline.days)
  await loc('.switch').getByText('GAP 1').tap()
  await loc('.coach-option.case-karte').click()
  const card = await match('karte')
  await input.fill(String(card.steps[0].answer))
  await next.click()
  await loc('.coach-checked .solved').waitFor()
  assert.match(await loc('.coach-line').innerText(), /§ 675u BGB.*getrennt im nächsten Schritt/)
  await dialog.getByLabel('Schließen').click()
  await done()
  await loc('.coach-option.case-karte').tap()
  await input.tap()
  await page.keyboard.type('7')
  await dialog.getByLabel('Schließen').tap()
  await loc('.discard .secondary').tap()
  await done()
  await loc('.switch').getByText('GAP 2').tap()
  await page.setViewportSize({ width: 375, height: 812 })
  await text('Videos')
  await loc('.film-filters input').fill('Was tilgt die Rate')
  await loc('[data-film=rate]').click()
  await page.getByLabel('Dein Ergebnis in Euro').fill('198,67')
  await text('Antwort prüfen')
  await loc('.film-feedback.correct').waitFor()
  const afterFilm = await state()
  await loc('video').evaluate(async (v) => { v.muted = true; await v.play() })
  await loc('.coach-link').click()
  await match('rate')
  assert(await loc('video').evaluate((v) => v.paused))
  await page.goBack()
  await done()
  await loc('.film-feedback.correct').waitFor()
  assert.deepEqual(await state(), afterFilm)
  await text('Fertig')
  await text('Schule')
  await text('Probearbeit starten')
  const questions = lessons.find((l) => l.id === '3-13').q
  for (let i = 0; i < 5; i++) {
    const prompt = await loc('.session h2').innerText()
    const q = questions.find(([txt]) => txt === prompt)
    const choice = q === questions[1] ? q[3] : q[1]
    const options = await loc('.choice').allTextContents()
    const index = options.findIndex((s) => s.slice(1) === choice)
    assert(index >= 0)
    await loc('.choice').nth(index).click()
    await loc('.next').click()
  }
  await text('1 Fehler ansehen')
  const afterExam = await state()
  await loc('.review .coach-link').click()
  await match('import')
  await dialog.getByLabel('Schließen').click()
  await done()
  assert.equal(await loc('.review').count(), 1)
  assert.deepEqual(await state(), afterExam)
  assert.deepEqual(errors, [])
  console.log((wk ? 'WebKit' : 'Chromium') + ' OK · 7 Themen, 5 Breiten, Hilfe, neue Zahlen, Video, Fehlerliste und XP')
} finally {
  await browser.close()
}
