import { chromium } from 'playwright-core'
import assert from 'node:assert/strict'

const url = new URL(process.env.APP_URL || 'http://127.0.0.1:3000').origin
const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM || '/usr/bin/chromium',
  args: ['--no-sandbox'],
})
const errors = []
const open = async (path = '/', width = 390) => {
  const context = await browser.newContext({ viewport: { width, height: 844 }, locale: 'de-DE' })
  context.setDefaultTimeout(5000)
  const page = await context.newPage()
  page.on('pageerror', (e) => errors.push(e.message))
  await page.goto(url + path)
  await page.locator('.skip-launch').click()
  return page
}
const state = (page) => page.evaluate(() => JSON.parse(localStorage.getItem('bankly.de.v1')))
const path = (page) => page.getByRole('heading', { name: 'Heute für dich' })

async function slip() {
  const page = await open()
  assert.deepEqual(await page.locator('.cash button').evaluateAll((buttons) =>
    buttons.map(b => b.querySelectorAll('svg > g').length)), [3, 7, 8, 6])
  await page.locator('.cash button').first().click()
  await page.getByText('3 × 50 € sind 150 €. Prüfe die anderen Beträge.').waitFor()
  await page.locator('.cash button').last().click()
  await page.getByText('6 × 2 € sind 12 €. Prüfe die anderen Beträge.').waitFor()
  assert.deepEqual((await state(page)).days, {})
  await page.locator('.cash button', { hasText: '8 × 5' }).click({ force: true })
  await page.getByText('+5 XP').waitFor()
  await page.locator('.cash button', { hasText: '8 × 5' }).click({ force: true })
  assert.deepEqual(Object.values((await state(page)).days), [5])
  await page.getByRole('button', { name: 'Jetzt loslernen' }).first().click()
  await path(page).waitFor()
  await page.reload()
  await page.locator('.skip-launch').click()
  await path(page).waitFor()
  await page.locator('.hamburger').click()
  await page.locator('aside nav button', { hasText: 'Hilfe' }).click()
  await page.getByRole('button', { name: 'Startseite ansehen' }).click()
  await page.locator('.cash button', { hasText: '8 × 5' }).click({ force: true })
  await page.getByText('Richtig!').waitFor()
  assert.deepEqual(Object.values((await state(page)).days), [5], 'XP must be granted once')
}
async function planner() {
  const page = await open()
  const date = await page.evaluate(() => {
    const d = new Date()
    d.setDate(d.getDate() + 70)
    return d.toLocaleDateString('sv')
  })
  assert.equal(await page.locator('.landing-plan .week, .planner .target').count(), 0)
  await page.locator('.landing-plan .switch button', { hasText: 'GAP 2' }).click()
  await page.getByLabel('Prüfungstermin').fill(date)
  const left = Number((await page.locator('.planner small').innerText()).match(/für (\d+)/)[1])
  assert.equal(parseInt(await page.locator('.planner .target b').innerText()), Math.ceil(left / 10))
  await page.getByRole('button', { name: 'Mit diesem Plan starten' }).click()
  await path(page).waitFor()
  const saved = await state(page)
  assert.equal(saved.date, date)
  assert.equal(saved.gap, 2)
  await page.locator('.hamburger').click()
  await page.locator('aside nav button', { hasText: 'Statistik' }).click()
  await page.getByText('pro Woche schaffst du').waitFor()
}
async function doors() {
  const lesson = await open()
  await lesson.locator('.cash button', { hasText: '8 × 5' }).click()
  await lesson.getByText('1 Tag in Folge').waitFor()
  await lesson.getByRole('button', { name: 'Weiter', exact: true }).click()
  assert.equal(await lesson.locator('.landing').count(), 0)
  await lesson.locator('dialog').getByRole('button', { name: 'Lektion starten' }).click()
  await lesson.locator('.choice').first().waitFor()
  for (const [name, title, mode] of [
    ['Lernvideos', 'Üben', 'Videos'],
    ['Lernspiele', 'Üben', 'Spiele'],
    ['Saisonpass', 'Saisonpass'],
    ['Anmelden', 'Einstellungen'],
    ['Hilfe & Quellen', 'Hilfe & Quellen'],
  ]) {
    const page = await open()
    await page.getByRole('button', { name }).click()
    await page.getByRole('heading', { name: title, exact: true }).first().waitFor()
    if (mode) await page.getByRole('button', { name: mode, exact: true, pressed: true }).waitFor()
    await page.context().close()
  }
  await path(await open('/?lernen')).waitFor()
}
async function map() {
  for (const width of [390, 820, 1280]) {
    const page = await open('/', width)
    const stops = page.locator('.field-map button')
    assert.equal(await stops.count(), 14)
    const boxes = await stops.evaluateAll((all) => all.map((e) => e.getBoundingClientRect().toJSON()))
    boxes.forEach((a, i) =>
      boxes.slice(i + 1).forEach((b) => {
        const apart = a.right <= b.left || b.right <= a.left || a.bottom <= b.top || b.bottom <= a.top
        assert(apart, 'Stops overlap at ' + width)
      }),
    )
    await page.getByRole('button', { name: /^Lernfeld 12,/ }).click()
    await page.locator('.field-info').getByText('Lernfeld 12 · GAP 2').waitFor()
    await page.getByRole('button', { name: 'Im Lernpfad öffnen' }).click()
    await page.getByRole('heading', { name: 'Dein Lernpfad' }).waitFor()
    const saved = await state(page)
    assert.deepEqual([saved.gap, saved.view[2], saved.started], [2, 12, true])
    await page.context().close()
  }
  const page = await open()
  await page.getByRole('button', { name: 'Kurztest', exact: true }).click()
  await page.getByRole('button', { name: 'Zur Prüfung' }).click()
  await page.getByRole('heading', { name: 'Prüfung', exact: true }).waitFor()
}
async function widths() {
  const page = await open()
  for (const width of [320, 360, 390, 521, 768, 861, 1024, 1440]) {
    await page.setViewportSize({ width, height: 844 })
    const over = await page.evaluate(() =>
      [...document.querySelectorAll('.landing *')]
        // The landscape is wider than its banner, which cuts it off.
        .filter((e) => !e.closest('svg, .riverside') && e.getBoundingClientRect().right > innerWidth + 1)
        .map((e) => e.className || e.tagName),
    )
    assert.deepEqual(over, [], 'Overflow at ' + width)
    assert(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), 'Scrolls sideways at ' + width)
  }
}
try {
  const done = await Promise.allSettled([slip(), planner(), doors(), map(), widths()])
  for (const r of done) if (r.status === 'rejected') console.error(r.reason)
  assert(done.every((r) => r.status === 'fulfilled'))
  assert.deepEqual(errors, [])
  console.log('Begrüßung: Kasse, einmalige XP, Prüfungsplan, Lektion, Lernfelder, Kurztest, Pass, Anmeldung, Direkteinstieg und 8 Breiten OK')
} finally {
  await browser.close()
}
