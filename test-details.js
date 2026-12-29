import { chromium } from 'playwright-core'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { monthlyCase } from './src/month-case.js'

const url = process.env.APP_URL || 'http://127.0.0.1:3000/?lernen'
const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM || '/usr/bin/chromium',
  args: ['--no-sandbox'],
})
const errors = []
const local = (offset = 0) => {
  const d = new Date()
  d.setDate(d.getDate() + offset)
  return d.toLocaleDateString('sv')
}
async function open(saved = {}, viewport = { width: 1280, height: 900 }) {
  const context = await browser.newContext({ viewport, locale: 'de-DE' })
  context.setDefaultTimeout(5000)
  await context.addInitScript(
    (v) => localStorage.getItem('bankly.de.v1') || localStorage.setItem('bankly.de.v1', v),
    JSON.stringify({ introduced: true, startAnimation: false, ...saved }),
  )
  const page = await context.newPage()
  page.on('pageerror', (e) => errors.push(e.message))
  await page.goto(url)
  return page
}
const nav = (page, name) =>
  page.locator('aside nav button:visible, .mobileNav button:visible', { hasText: name }).first().click()

async function search() {
  const page = await open()
  await nav(page, 'Üben')
  const count = async (selector, text) => {
    await page.getByRole('searchbox').fill(text)
    return page.locator(selector).count()
  }
  const films = JSON.parse(readFileSync(new URL('./src/films.json', import.meta.url), 'utf8'))
  const expected = Object.keys(films).filter((key) => films[key].lf === 4).sort()
  assert(expected.includes('zins') && expected.includes('schutz'))
  for (const text of ['LF 4', 'Lernfeld 4']) {
    await page.getByRole('searchbox').fill(text)
    const hits = await page.locator('.film-grid button').evaluateAll((buttons) => buttons.map((b) => b.dataset.film))
    assert.deepEqual(hits.sort(), expected, text)
  }
  assert.equal(await count('.film-grid button', 'LF1 Brutto'), 1)
  assert.equal(await count('.film-grid button', 'Lernfeld 1 Kaufkraft'), 0)
  await nav(page, 'Lernfelder')
  for (const text of ['LF 4', 'Lernfeld 1']) assert.equal(await count('main .fieldrow', text), 1, text)
  assert((await count('main .fieldrow', 'Ueberweisung')) > 0)
  await nav(page, 'Klassenarbeit')
  for (const text of ['LF 4', 'Lernfeld 1']) assert.equal(await count('main .field', text), 1, text)
}
async function schoolBW() {
  const page = await open({ subjects: ['2-14', '9-10'] }, { width: 320, height: 720 })
  await page.emulateMedia({ colorScheme: 'dark', reducedMotion: 'reduce' })
  await nav(page, 'Schule')
  const query = page.getByRole('searchbox')
  const selected = () => page.evaluate(() => JSON.parse(localStorage.getItem('bankly.de.v1')).subjects)
  await page.getByText('2 Themen', { exact: true }).waitFor()
  assert.equal(await page.getByRole('button', { name: /Heidelberg|Stuttgart/ }).count(), 0)
  assert.equal(await page.locator('.school-choose .fieldrow').count(), 15)
  await page.getByRole('button', { name: /Praxisfälle aus dem Bankalltag/ }).click()
  assert.equal(await page.getByRole('checkbox').count(), 8)
  await page.getByRole('button', { name: 'Alle Fälle wählen' }).click()
  assert.deepEqual(new Set(await selected()), new Set([
    '2-14', '9-10', 'A-0', 'A-1', 'A-2', 'A-3', 'B-0', 'B-1', 'B-2', 'B-3',
  ]))
  await page.getByRole('button', { name: 'Auswahl hier aufheben' }).click()
  assert.deepEqual(await selected(), ['2-14', '9-10'])
  await query.fill('LF 2')
  assert(await page.getByRole('checkbox', { name: /Mietkaution/ }).isChecked())
  await query.fill('Hausgeld')
  const home = page.getByRole('checkbox', { name: /Wohnungskauf & Hausgeld/ })
  assert(await home.isChecked())
  await home.uncheck()
  assert.deepEqual(await selected(), ['2-14'])
  await home.check()
  assert(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth))
  await page.getByRole('button', { name: 'Lernen', exact: true }).click()
  await page.getByText('2 Themen · 10 Fragen').waitFor()
  await page.getByText('Themen ändern').click()
  assert.equal(await page.getByRole('checkbox', { checked: true }).count(), 1)
  await query.fill('Mietkaution')
  assert(await page.getByRole('checkbox', { name: 'Mietkaution & Ratenzahlung' }).isChecked())
  assert.deepEqual(await selected(), ['2-14', '9-10'])
}
async function wording() {
  const page = await open({ date: local(1), days: { [local()]: 19 }, vault: { 1: { count: 1, best: 1 } } })
  await nav(page, 'Statistik')
  const text = await page.locator('main').innerText()
  assert.match(text, /1 Tag verbleibend/)
  assert.match(text, /1 Fehlversuch\b/)
  assert.match(text, /Tag in Folge/)
  await nav(page, 'Saisonpass')
  await page.getByText('Noch 1 Punkt bis Stufe 1').waitFor()
  await page.locator('.next-preview').click()
  assert.match(await page.locator('dialog h2').innerText(), /Fino/)
  await page.keyboard.press('Escape')
  await page.locator('dialog').waitFor({ state: 'detached' })
  await page.getByRole('button', { name: 'Missionen' }).click()
  const trail = await page.locator('.special-prize.stars').first().boundingBox()
  assert(trail.width > 20)
}
async function amounts() {
  const page = await open()
  await nav(page, 'Üben')
  await page.getByRole('button', { name: 'Profi-Fall starten' }).click()
  const input = page.locator('dialog .num-input input')
  for (const text of ['44 200', '€ 12,50', '12,50 EUR', '1.234,50 €', '12,50 Euro']) {
    await input.fill(text)
    await page.getByRole('button', { name: 'Ergebnis prüfen' }).click()
    assert.equal(await page.getByText('Gib eine Zahl').count(), 0, text)
  }
  for (const text of ['12,505', 'abc', '1 2']) {
    await input.fill(text)
    await page.getByRole('button', { name: 'Ergebnis prüfen' }).click()
    await page.getByText('Gib eine Zahl').waitFor()
  }
}
async function focus() {
  const page = await open()
  const goal = page.locator('.goal-today')
  await goal.focus()
  await page.keyboard.press('Enter')
  await page.locator('dialog').waitFor()
  await page.keyboard.press('Escape')
  await page.locator('dialog').waitFor({ state: 'detached' })
  assert.equal(await goal.evaluate((e) => e === document.activeElement), true)
  await page.setViewportSize({ width: 390, height: 800 })
  await page.locator('.hamburger').click()
  assert.equal(await page.evaluate(() => !!document.activeElement.closest('aside')), true)
  await page.keyboard.press('Escape')
  await page.locator('.hamburger').click()
  await page.locator('aside nav button', { hasText: 'Statistik' }).click()
  await page.getByRole('heading', { name: 'Statistik' }).waitFor()
}
async function small() {
  const page = await open({}, { width: 360, height: 640 })
  await nav(page, 'Üben')
  await page.getByRole('button', { name: /10 Fragen starten/ }).click()
  for (let i = 0; i < 10; i++) {
    await page.locator('.choice').first().click()
    await page.locator('.next').click()
    await page.waitForTimeout(60)
    const top = await page.locator('.feedback').evaluate((e) => e.getBoundingClientRect().top)
    assert(top >= -1 && top < 560, 'Explanation is not visible: ' + top)
    await page.locator('.next').click()
  }
}
async function doubleClick() {
  const page = await open({ days: { [local()]: 600 } })
  await nav(page, 'Saisonpass')
  await page.locator('.case-reward').click()
  for (const [, value] of monthlyCase(local().slice(0, 7)).steps) {
    await page.locator('dialog input').fill(String(value).replace('.', ','))
    await page.locator('dialog .primary').dblclick()
    assert.equal(await page.locator('dialog .bad').count(), 0)
  }
  await page.locator('dialog').getByText('+15 XP').waitFor()
  await page.getByRole('button', { name: 'Zurück zum Pass' }).click()
  await page.locator('dialog').waitFor({ state: 'detached' })
}
async function clockBack() {
  const page = await open()
  await page.clock.install()
  await nav(page, 'Prüfung')
  await page.getByText('Kurztest starten').first().click()
  await page.clock.runFor(60000)
  await page.clock.setSystemTime(Date.now() - 30 * 60000)
  await page.clock.runFor(1000)
  const [minutes] = (await page.locator('.sessionbar strong').innerText()).split(':')
  assert(Number(minutes) <= 11, 'Clock change added time')
}
async function decorations() {
  let hidden = 0
  await Promise.all(
    [700, 768, 1024, 1440].map(async (width) => {
      const page = await open({}, { width, height: 900 })
      for (const [gap, list] of [
        [1, [1, 2, 3, 4, 5, 'A']],
        [2, [6, 7, 8, 9, 10, 11, 12, 13, 'W', 'B']],
      ])
        for (const lf of list) {
          await page.locator('main.page-enter').waitFor()
          await page.evaluate(
            ([gap, lf]) => {
              const saved = JSON.parse(localStorage.getItem('bankly.de.v1'))
              localStorage.setItem(
                'bankly.de.v1',
                JSON.stringify({ ...saved, gap, view: { ...saved.view, [gap]: lf } }),
              )
            },
            [gap, lf],
          )
          await page.reload()
          await nav(page, 'Lernpfad')
          await page.locator('.step').first().waitFor()
          // Measure after fonts and the path's initial ResizeObserver callback.
          await page.evaluate(async () => {
            await document.fonts.ready
            await new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done)))
          })
          assert.equal(
            await page.evaluate(
              (gap) => JSON.parse(localStorage.getItem('bankly.de.v1')).view[gap],
              gap,
            ),
            lf,
          )
          const [gone, hits] = await page.evaluate(() => {
            const range = document.createRange()
            const lines = [...document.querySelectorAll('.path .caption strong')].flatMap((e) => {
              range.selectNodeContents(e)
              return [...range.getClientRects()]
            })
            const art = [...document.querySelectorAll('.path .bank, .path .coins')].filter(
              (e) => e.getBoundingClientRect().width,
            )
            const covered = art.filter((e) => {
              // Both pictures have a transparent edge.
              const a = e.getBoundingClientRect(),
                x = a.width * 0.07 + 1,
                y = a.height * 0.04 + 1
              return lines.some(
                (t) =>
                  t.left < a.right - x && t.right > a.left + x && t.top < a.bottom - y && t.bottom > a.top + y,
              )
            })
            return [art.filter((e) => getComputedStyle(e).visibility === 'hidden').length, covered.length]
          })
          hidden += gone
          assert.equal(hits, 0, 'Decoration covers a title: ' + lf + ' at ' + width)
        }
    }),
  )
  assert.equal(hidden, 0, 'Decorations are hidden')
}
try {
  const names = { search, schoolBW, wording, amounts, focus, small, doubleClick, clockBack, decorations }
  // Keep the four path viewports separate from the other browser contexts.
  const checks = Object.values(names)
  const done = []
  for (let i = 0; i < checks.length; i += 4) {
    done.push(...await Promise.allSettled(checks.slice(i, i + 4).map((run) => run())))
  }
  done.forEach((r, i) => r.status === 'rejected' && console.error(Object.keys(names)[i], r.reason))
  assert(done.every((r) => r.status === 'fulfilled'))
  assert.deepEqual(errors, [])
  console.log('Suche, gemeinsame BW-Auswahl, Einzahl, Beträge, Fokus, kleine Displays, Doppelklick, Uhrzeit und Bilder am Lernpfad OK')
} finally {
  await browser.close()
}
