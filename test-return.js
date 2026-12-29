import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { chromium, webkit } from 'playwright-core'

// Ways back, taps and search, each with a profile of its own
const url = process.env.APP_URL || 'http://127.0.0.1:3000/?lernen'
const key = 'bankly.de.v1'
const wk = process.argv.includes('--webkit')
const browser = wk
  ? await webkit.launch({ executablePath: webkit.executablePath() })
  : await chromium.launch({ executablePath: process.env.CHROMIUM || '/usr/bin/chromium', args: ['--no-sandbox'] })
const errors = []
async function open(profile = {}, now) {
  const context = await browser.newContext({ viewport: { width: 402, height: 874 }, hasTouch: true, isMobile: true })
  if (now) await context.clock.install({ time: new Date(now) })
  await context.addInitScript(
    ([k, v]) => localStorage.getItem(k) || localStorage.setItem(k, v),
    [key, JSON.stringify({ gap: 1, started: true, introduced: true, startAnimation: false, ...profile })],
  )
  const page = await context.newPage()
  page.on('pageerror', (e) => errors.push(e.message))
  await page.goto(url)
  await page.locator('.home').waitFor()
  return page
}
const nav = (page, name) => page.locator('.mobileNav button', { hasText: name }).tap()
const menu = async (page, name) => {
  await page.locator('.hamburger').tap()
  await page.locator('aside button', { hasText: name }).first().tap()
}
const top = (page) => page.evaluate(() => window.scrollY)

async function companion() {
  const page = await open({ mistakes: ['2-0-0'] })
  await nav(page, 'Lernpfad')
  await page.locator('.speech button[aria-label]').first().tap()
  const button = page.locator('.reopen-fino')
  const box = await button.boundingBox()
  await page.touchscreen.tap(box.x + box.width / 2, box.y + box.height / 2)
  await page.locator('.speech').waitFor()
}
async function search() {
  const page = await open()
  await nav(page, 'Lernfelder')
  const field = page.getByRole('searchbox')
  for (const term of ['Leitzins', 'IBAN', 'Pfändung', 'ETF', 'Vorfälligkeit']) {
    await field.fill(term)
    assert((await page.locator('.drawer .line').count()) > 0, term)
  }
  await field.fill('Leitzins')
  const count = await page.locator('.drawer .line').count()
  assert(count < 12, 'Only matching lessons')
  await page.locator('.drawer .line').first().tap()
  await page.locator('dialog .primary').tap()
  await page.locator('.sessionbar button').tap()
  await page.getByText('Runde abbrechen').tap()
  assert.equal(await field.inputValue(), 'Leitzins')
  assert.equal(await page.locator('.drawer .line').count(), count)
  await page.locator('main .fieldrow').first().tap()
  assert((await page.locator('.drawer .line').count()) < count)
  // Another page starts fresh.
  await nav(page, 'Üben')
  await nav(page, 'Lernfelder')
  assert.equal(await field.inputValue(), '')
}
async function place() {
  const page = await open({ done: Object.fromEntries([...Array(9).keys()].map((i) => ['2-' + i, 5])) })
  await nav(page, 'Üben')
  const start = page.getByText('Gemischte Runde').locator('xpath=ancestor::article').getByRole('button')
  await start.scrollIntoViewIfNeeded()
  const before = await top(page)
  assert(before > 500)
  await start.tap()
  assert.equal(await top(page), 0)
  await page.locator('.sessionbar button').tap()
  await page.getByText('Runde abbrechen').tap()
  await page.locator('.sessionbar').waitFor({ state: 'detached' })
  assert(Math.abs((await top(page)) - before) < 3)
  // "Zum Lernpfad" shows the current stop.
  await nav(page, 'Lernfelder')
  await page.getByRole('searchbox').fill('Bedarf & Kontomodelle')
  await page.locator('.drawer .line').first().tap()
  await page.locator('dialog .primary').tap()
  for (let i = 0; i < 5; i++) {
    await page.locator('.choice').first().click()
    await page.locator('.next').click()
    await page.locator('.next').click()
  }
  await page.getByText('Zum Lernpfad', { exact: true }).tap()
  const stop = await page.locator('.step.now').boundingBox()
  assert(stop.y > 100 && stop.y < 700, 'Stop at ' + stop.y)
}
async function doubleTap() {
  const now = new Date('2026-09-10T07:00:00')
  const page = await open({}, now)
  await page.locator('.home-links button', { hasText: 'Schnellübung' }).tap()
  await page.locator('.choice').first().tap()
  // Keep the first random choice, then make two correct choices and two errors.
  const profile = () => page.evaluate((k) => JSON.parse(localStorage.getItem(k)), key)
  await page.waitForFunction(() => JSON.parse(localStorage.getItem('bankly.runde:gast'))?.ids?.length === 5)
  const before = await profile()
  const { ids, order } = await page.evaluate(() => JSON.parse(localStorage.getItem('bankly.runde:gast')))
  const answers = new Map(
    ['early', 'late', 'bw', 'extra1', 'extra2', 'extraBW', 'praxis', 'mehr']
      .flatMap((file) => JSON.parse(readFileSync('src/' + file + '.json')))
      .flatMap((field) => field.lessons)
      .flatMap((lesson) => lesson.q.map((q, i) => [lesson.id + '-' + i, q[1]])),
  )
  assert(ids.every((id) => answers.has(id)))
  const right = [order[0][0] === answers.get(ids[0]), true, false, true, false]
  const correct = right.filter(Boolean).length
  // Browser automation can take longer than the 400 ms guard on a busy machine.
  // Hold the app's clock still between actions and advance it by the actual gap.
  await page.clock.pauseAt(new Date(+now + 60000))
  const next = page.locator('.next')
  const box = await next.boundingBox()
  const at = [box.x + box.width / 2, box.y + box.height / 2]
  await page.touchscreen.tap(...at)
  await page.clock.fastForward(110)
  await page.touchscreen.tap(...at)
  await page.locator('.feedback').waitFor()
  assert.match(await page.locator('.sessionbar b').innerText(), /1 \/ 5/)
  await page.clock.fastForward(350)
  await page.touchscreen.tap(...at)
  await page.locator('.feedback').waitFor({ state: 'detached' })
  assert.match(await page.locator('.sessionbar b').innerText(), /2 \/ 5/)
  for (let i = 1; i < 5; i++) {
    const choice = order[i].findIndex((option) => (option === answers.get(ids[i])) === right[i])
    assert(choice >= 0)
    await page.locator('.choice').nth(choice).click()
    await next.tap()
    if (i < 4) {
      // A deliberate switch to a keyboard or mouse is never a second touch.
      await page.clock.fastForward(100)
      if (i === 1) await next.press('Enter')
      else await next.click()
      await page.locator('.feedback').waitFor({ state: 'detached' })
      assert.equal((await page.locator('.sessionbar b').innerText()).trim(), (i + 2) + ' / 5')
    }
  }
  await page.clock.fastForward(450)
  await next.tap()
  const result = page.locator('.results')
  const actions = result.locator('.actions button')
  await actions.first().waitFor()
  await page.clock.fastForward(120)
  for (const button of await actions.all()) {
    await button.tap({ force: true })
    assert(await result.isVisible(), 'A second touch must not leave the results')
  }
  // The next contact starts at 290 ms, but its click arrives at 470 ms.
  const done = actions.first()
  const touch = { pointerType: 'touch', pointerId: 7, isPrimary: true }
  await page.clock.fastForward(170)
  await done.dispatchEvent('pointerdown', touch)
  await page.clock.fastForward(180)
  await done.dispatchEvent('pointerup', touch)
  await done.evaluate((el, props) => el.dispatchEvent(new PointerEvent('click',
    { ...props, bubbles: true, cancelable: true, detail: 1 })), touch)
  assert(await result.isVisible(), 'The touch began during the guard')
  await done.tap({ force: true })
  await result.waitFor({ state: 'detached' })
  await page.clock.resume()
  await page.waitForFunction((k) => JSON.parse(localStorage.getItem(k))?.results?.length > 0, key)
  const after = await profile()
  const xp = (p) => Object.values(p.days ?? {}).reduce((a, b) => a + b, 0)
  assert.deepEqual(after.results, [{ title: 'Schnellübung · GAP 1', day: '2026-09-10', correct, total: 5, exam: false }])
  assert.equal(after.total - (before.total ?? 0), 5)
  assert.equal(after.correct - (before.correct ?? 0), correct)
  assert.equal(xp(after) - xp(before), correct * 5)
  assert.deepEqual(after.mistakes, ids.filter((id, i) => !right[i]))
}
// The area around the middle of a control that reacts to a finger
async function reach(page, selector) {
  return page.locator(selector).first().evaluate((e) => {
    const box = e.getBoundingClientRect()
    const x = box.x + box.width / 2,
      y = box.y + box.height / 2
    const far = (dx, dy) => {
      let n = 0
      while (n < 80 && e.contains(document.elementFromPoint(x + dx * n, y + dy * n))) n++
      return n
    }
    return [far(1, 0) + far(-1, 0) - 1, far(0, 1) + far(0, -1) - 1]
  })
}
async function fingers() {
  const page = await open({ days: { '2026-12-01': 20 } })
  const wide = async (selector, width = 44, height = 44) => {
    const [w, h] = await reach(page, selector)
    assert(w >= width && h >= height, selector + ' reacts on ' + w + ' x ' + h)
  }
  for (const control of ['.hamburger', '.metrics', '.profile']) await wide(control)
  // The way to the voice is short, so it only grows to the other side.
  await wide('.home-voice .close-tip', 34)
  await page.locator('.home-links button', { hasText: 'Schnellübung' }).tap()
  await wide('.sessionbar button')
  await page.locator('.sessionbar button').tap()
  await page.getByText('Runde abbrechen').tap()
  await menu(page, 'Saisonpass')
  const small = await page.evaluate(() =>
    [...document.querySelectorAll('input, select, textarea')].filter((e) => parseFloat(getComputedStyle(e).fontSize) < 16).map((e) => e.outerHTML.slice(0, 80)),
  )
  assert.deepEqual(small, [], 'An iPhone zooms in')
  // The way out of a long dialog stays in sight.
  await nav(page, 'Lernpfad')
  await page.locator('.learn-link').tap()
  await page.locator('dialog').evaluate((e) => e.scrollTo(0, 9999))
  const close = await page.locator('dialog .x').boundingBox()
  assert(close.y > 40 && close.y < 200 && close.x > 300, 'Close button at ' + close.x + ', ' + close.y)
}
async function drawer() {
  const page = await open({ hints: false })
  await page.emulateMedia({ reducedMotion: 'reduce' })
  const hamburger = page.locator('.hamburger')
  await hamburger.tap()
  await page.waitForSelector('aside nav button[aria-current]:focus')
  assert.equal(await page.locator('.mobileNav[inert], .shell[inert]').count(), 2)
  await page.keyboard.press('Escape')
  await page.waitForSelector('.hamburger:focus')
  await hamburger.tap()
  await page.locator('.menu-close').tap()
  await page.waitForSelector('.hamburger:focus')
  await hamburger.tap()
  await page.setViewportSize({ width: 1280, height: 900 })
  await page.waitForSelector('.shell:not([inert])')
  await page.locator('.metrics').click()
  await page.locator('.season-banner').waitFor()
}
async function backButton() {
  const page = await open()
  await menu(page, 'Hilfe')
  const example = page.locator('.help-topics summary', { hasText: 'Karte gestohlen' })
  await example.tap()
  const sums = await page.locator('.help-sum').allTextContents()
  assert.deepEqual(sums.map((s) => s.replace(/\s/g, '')), ['300€+170€=470€', '300€−170€=130€'])
  await page.getByText('Mias Fall nachrechnen').tap()
  const receipt = page.locator('.coach-receipt dd')
  await receipt.first().waitFor()
  assert.deepEqual((await receipt.allTextContents()).map((value) => parseInt(value, 10)), [300, 170])
  const amount = page.locator('#coach-number')
  await amount.fill('130')
  await amount.press('Enter')
  assert.match(await page.locator('.coach-tip').innerText(), /Kontoständen.*Abhebungen/)
  await amount.fill('470')
  await amount.press('Enter')
  await page.locator('.coach-checked').waitFor()
  await page.goBack()
  await page.locator('dialog').waitFor({ state: 'detached' })
  assert.equal(await page.locator('.help-topics details[open]').count(), 1)
  await example.tap()
  await page.getByText('Startseite ansehen').tap()
  await page.locator('.landing').waitFor()
  await page.goBack()
  await page.locator('.landing').waitFor({ state: 'detached' })
  await page.getByText('Startseite ansehen').waitFor()
  // The question about unsaved notes closes with the same button.
  await nav(page, 'Prüfung')
  await page.getByText('Kontenvergleich & Jahreskosten').tap()
  await page.locator('textarea').fill('abc')
  await page.goBack()
  await page.locator('.discard').waitFor()
  await page.goBack()
  await page.locator('.discard').waitFor({ state: 'detached' })
  assert.equal(await page.locator('textarea').inputValue(), 'abc')
}
async function tabs() {
  const page = await open()
  await nav(page, 'Üben')
  await page.locator('.game-card.inbox').tap()
  const other = await page.context().newPage()
  await other.goto(url)
  await other.getByRole('button', { name: 'GAP 2' }).first().tap()
  await page.waitForFunction((k) => JSON.parse(localStorage.getItem(k)).gap === 2, key)
  await page.waitForTimeout(100)
  assert.match(await page.locator('.session').innerText(), /GAP 1/i)
}
async function numbers() {
  const pages = await Promise.all([
    open({ mistakes: ['2-0-0'], date: '2026-09-11' }, '2026-09-10T20:00:00'),
    open({ date: '2026-09-30' }, '2026-09-10T20:00:00'),
  ])
  await Promise.all(pages.map((page) => menu(page, 'Statistik')))
  assert.match(await pages[0].locator('.figures').innerText(), /1\s+Offener Fehler/)
  const gapOne = ['early', 'bw', 'extra1', 'extraBW', 'praxis', 'mehr']
    .flatMap((file) => JSON.parse(readFileSync('src/' + file + '.json')))
    .filter(({ lf }) => [1, 2, 3, 4, 5, 'A'].includes(lf))
    .flatMap(({ lessons }) => lessons).length
  assert((await pages[0].locator('.exam-date').innerText()).includes('sind noch ' + gapOne + ' Lektionen offen'))
  assert((await pages[1].locator('.exam-date').innerText()).includes(Math.ceil(gapOne * 7 / 20) + ' Lektionen pro Woche'))
  // Overnight in the background
  await nav(pages[1], 'Start')
  assert.match(await pages[1].locator('.home-date').innerText(), /10\. September/)
  await pages[1].clock.setSystemTime(new Date('2026-09-11T07:00:00'))
  await pages[1].evaluate(() => document.dispatchEvent(new Event('visibilitychange')))
  await pages[1].locator('.home-date', { hasText: '11. September' }).waitFor({ timeout: 2000 })
}
try {
  const parts = { companion, search, place, doubleTap, fingers, backButton, tabs, numbers, drawer }
  const names = process.argv.includes('--touch') ? ['doubleTap'] : Object.keys(parts)
  // Three at a time, so that slow computers keep up.
  while (names.length)
    await Promise.all(
      names.splice(0, 3).map((name) =>
        parts[name]().catch((e) => {
          console.error(name)
          throw e
        }),
      ),
    )
  assert.deepEqual(errors, [])
  console.log((wk ? 'WebKit' : 'Chromium') + ' OK · ' + (process.argv.includes('--touch')
    ? 'Doppeltipp, Auswertung, XP und Fehlerbuch'
    : 'Finos Tipp, Suche, Rückkehr an die Stelle, Doppeltipp, XP, Tippflächen, Zurück-Taste, zweiter Tab und Nachtwechsel'))
} finally {
  await browser.close()
}
