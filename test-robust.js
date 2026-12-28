import { chromium } from 'playwright-core'
import assert from 'node:assert/strict'
import fs from 'node:fs'

const url = process.env.APP_URL || 'http://127.0.0.1:3000/?lernen'
const key = 'bankly.de.v1'
const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM || '/usr/bin/chromium',
  args: ['--no-sandbox'],
})
const context = async (saved) => {
  const c = await browser.newContext({ viewport: { width: 390, height: 844 }, locale: 'de-DE' })
  c.setDefaultTimeout(5000)
  if (saved)
    await c.addInitScript(
      ([k, v]) => {
        if (!sessionStorage.seeded) localStorage.setItem(k, v)
        sessionStorage.seeded = 1
      },
      [key, JSON.stringify(saved)],
    )
  return c
}
const open = async (c, before) => {
  const page = await c.newPage()
  page.errors = []
  page.on('pageerror', (e) => page.errors.push(e.message))
  if (before) await page.goto(before)
  await page.goto(url)
  await page.locator('.skip-launch').click()
  return page
}
const state = (page) => page.evaluate((k) => JSON.parse(localStorage.getItem(k)), key)
async function nav(page, name) {
  const tab = page.locator('.mobileNav button', { hasText: name })
  if (await tab.count()) return tab.click()
  await page.locator('.hamburger').click()
  await page.locator('aside nav button', { hasText: name }).click()
}

async function tabs() {
  const c = await context()
  const a = await open(c),
    b = await open(c)
  await b.evaluate(() => scrollTo(0, 0))
  await b.locator('.home-links button', { hasText: 'Schnellübung' }).click()
  for (let i = 0; i < 5; i++) {
    await b.locator('.choice').first().click()
    await b.locator('.next').click()
    await b.locator('.next').click()
  }
  await b.locator('.results').waitFor()
  await a.locator('.switch button', { hasText: 'GAP 2' }).click()
  await a.waitForTimeout(200)
  const saved = await state(a)
  assert.equal(saved.total, 5, 'Older tab overwrote newer progress')
  assert.equal(saved.gap, 2)
  await c.close()
}

async function back() {
  const c = await context()
  const page = await open(c, 'about:blank')
  await nav(page, 'Prüfung')
  await page.getByText('Kurztest starten').first().click()
  await page.locator('.choice').first().click()
  await page.goBack()
  await page.getByText('Runde verlassen?').waitFor()
  assert.equal(await page.locator('.choice.picked').count(), 1, 'Round was lost')
  await page.goBack()
  await page.locator('dialog').waitFor({ state: 'detached' })
  await page.goBack()
  await page.getByRole('button', { name: 'Runde abbrechen' }).click()
  await page.getByText('Kurztest starten').first().waitFor()
  await page.goBack()
  await page.locator('.activity-pick.learn').click()
  await page.locator('dialog').waitFor()
  await page.goBack()
  await page.locator('dialog').waitFor({ state: 'detached' })
  assert.equal(new URL(page.url()).origin, new URL(url).origin)
  await page.goBack().catch(() => {})
  await page.waitForURL('about:blank')
  assert.deepEqual(page.errors, [])
  await c.close()
}

async function notes() {
  const c = await context({ gap: 2 })
  const page = await open(c)
  await nav(page, 'Prüfung')
  const start = () => page.locator('main button', { hasText: 'Vermögen aufbauen' }).last().click()
  const dialog = page.locator('dialog')
  const text = dialog.locator('textarea')
  await start()
  await page.mouse.click(195, 8)
  await dialog.waitFor({ state: 'detached' })
  await start()
  await page.getByText('Vorbereitung starten').click()
  await text.fill('Meine Notizen')
  await page.mouse.click(195, 8)
  await page.getByText('Deine Notizen verwerfen?').waitFor()
  await page.getByRole('button', { name: 'Weitermachen' }).click()
  assert.equal(await text.inputValue(), 'Meine Notizen')
  assert.equal(await page.locator('.timer').count(), 1)
  const box = await text.boundingBox()
  await page.mouse.move(box.x + 60, box.y + 20)
  await page.mouse.down()
  await page.mouse.move(3, box.y + 20, { steps: 5 })
  await page.mouse.up()
  await page.waitForTimeout(150)
  assert.equal(await page.locator('.discard').count(), 0, 'Selecting text asked for closing')
  assert.equal(await dialog.count(), 1)
  await page.goBack()
  await page.getByText('Deine Notizen verwerfen?').waitFor()
  await page.getByRole('button', { name: 'Verwerfen' }).click()
  await dialog.waitFor({ state: 'detached' })
  // Repeated Escape is not cancelable in Chromium. The case must open again afterwards.
  await start()
  await text.fill('x')
  for (let i = 0; i < 3; i++) await page.keyboard.press('Escape')
  await page.waitForTimeout(150)
  if (await dialog.count()) await page.getByRole('button', { name: 'Verwerfen' }).click()
  await start()
  assert.equal(await text.inputValue(), '')
  assert.deepEqual(page.errors, [])
  await c.close()
}

async function date() {
  const recent = JSON.parse(fs.readFileSync('src/blitz.json', 'utf8')).slice(0, 39).map((q) => q.id)
  const c = await context({ date: '20277-05-01', days: { '2026-03-01': 25 }, runner: { recent } })
  const page = await open(c)
  assert.equal((await state(page)).date, '')
  assert.deepEqual((await state(page)).runner.recent, recent)
  assert.equal((await state(page)).days['2026-03-01'], 25)
  await page.locator('button.profile').click()
  await page.locator('input[type=date]').focus()
  await page.keyboard.type('050120277', { delay: 15 })
  const { date: saved } = await state(page)
  assert.match(saved, /^(\d{4}-\d{2}-\d{2})?$/)
  const [download] = await Promise.all([
    page.waitForEvent('download'),
    page.getByRole('button', { name: 'Lernstand sichern' }).click(),
  ])
  await page.locator('input[type=file]').setInputFiles({
    name: 'b.json',
    mimeType: 'application/json',
    buffer: fs.readFileSync(await download.path()),
  })
  await page.getByText('Lernstand übernehmen?').waitFor()
  await c.close()
}

async function damaged() {
  for (const bad of [{ days: null }, { view: {} }, { results: null, days: { '2026-03-01': 25 } }, { mistakes: {} }]) {
    const c = await context(bad)
    const page = await open(c)
    await page.locator('.welcome-land').waitFor()
    await nav(page, 'Statistik')
    await page.getByRole('heading', { name: 'Statistik' }).waitFor()
    if (bad.days) assert.equal((await state(page)).days['2026-03-01'], 25)
    assert.deepEqual(page.errors, [])
    await c.close()
  }
}

async function unreadable() {
  const c = await context()
  const raw = '{"total":5,"correct":3,"days":{"2026-03-16":15}'
  await c.addInitScript(([k, broken]) => {
    if (localStorage.getItem(k) === null) localStorage.setItem(k, broken)
    localStorage.setItem(k + ':account:other', '{"total":42}')
  }, [key, raw])
  const page = await open(c)
  await page.setViewportSize({ width: 320, height: 640 })
  await page.emulateMedia({ colorScheme: 'dark' })
  const current = () => page.evaluate((k) => localStorage.getItem(k), key)
  const warning = page.getByText('Dein lokaler Lernstand ist beschädigt')
  await warning.waitFor()
  await page.locator('.switch button', { hasText: 'GAP 2' }).first().click()
  assert.equal(await current(), raw)
  await page.reload()
  await page.locator('.skip-launch').click()
  await warning.waitFor()
  assert(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth))
  const click = (name) => page.getByRole('button', { name, exact: true }).click()
  const [original] = await Promise.all([page.waitForEvent('download'), click('Rohdaten herunterladen')])
  assert.equal(fs.readFileSync(await original.path(), 'utf8'), raw)
  await click('Zu den Einstellungen')
  await click('Lernstand zurücksetzen')
  await page.getByRole('dialog').getByText('Abbrechen').click()
  assert.equal(await current(), raw)
  const [download] = await Promise.all([page.waitForEvent('download'), click('Lernstand sichern')])
  const file = JSON.parse(fs.readFileSync(await download.path(), 'utf8'))
  file.profile.days = { '2026-03-16': 15 }
  await page.locator('input[type=file]').setInputFiles({
    name: 'test.json', mimeType: 'application/json', buffer: Buffer.from(JSON.stringify(file)),
  })
  await page.getByText('Lernstand übernehmen?').waitFor()
  assert.equal(await current(), raw)
  await click('Lernstand übernehmen')
  await warning.waitFor({ state: 'detached' })
  await page.reload()
  await page.locator('.skip-launch').click()
  assert.deepEqual((await state(page)).days, file.profile.days)
  assert.equal(await page.evaluate((k) => localStorage.getItem(k + ':account:other'), key), '{"total":42}')
  assert.deepEqual(page.errors, [])
  await c.close()
}

function ids() {
  const read = (name) => JSON.parse(fs.readFileSync('src/' + name + '.json'))
  const all = ['early', 'late', 'bw', 'extra1', 'extra2', 'extraBW', 'praxis', 'mehr'].flatMap((n) =>
    read(n).flatMap((f) => f.lessons.map((l) => ({ ...l, lf: f.lf }))),
  )
  for (const l of all) assert.match(l.id || '', new RegExp('^' + l.lf + '-\\d+$'), 'Lesson needs an ID: ' + l.title)
  assert.equal(new Set(all.map((l) => l.id)).size, all.length, 'Lesson IDs must be unique')
  for (const film of Object.values(read('films')))
    for (const id of film.lessons) assert(all.some((l) => l.id === id), 'Unknown lesson ' + id)
}

try {
  ids()
  const names = { tabs, back, notes, date, damaged }
  const done = await Promise.allSettled(Object.values(names).map((run) => run()))
  done.forEach((r, i) => r.status === 'rejected' && console.error(Object.keys(names)[i], r.reason))
  assert(done.every((r) => r.status === 'fulfilled'))
  await unreadable()
  console.log('Unlesbares Profil, Rohdatenexport, Abbruch und Wiederherstellung OK')
  console.log('Mehrere Tabs, Zurück-Taste, Notizen, Prüfungsdatum, beschädigter Lernstand und Lektions-IDs OK')
} finally {
  await browser.close()
}
