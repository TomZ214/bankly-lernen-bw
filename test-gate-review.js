import assert from 'node:assert/strict'
import fs from 'node:fs'
import { chromium, webkit } from 'playwright-core'

const wk = process.argv.includes('--webkit')
const url = process.env.APP_URL || 'http://127.0.0.1:3000/?lernen'
const browser = wk ? await webkit.launch({ executablePath: webkit.executablePath() }) :
  await chromium.launch({ executablePath: process.env.CHROMIUM || '/usr/bin/chromium', args: ['--no-sandbox'] })
const errors = []
const bank = JSON.parse(fs.readFileSync('src/blitz.json', 'utf8'))
const plain = text => text.replace(/[\s\u00ad]+/g, '')
const old = ['b1-1', 'b2-1', 'b3-1', 'b7-1', 'b9-1']
const fresh = 'bW-1'
const secure = 'b10-1'
const flash = Object.fromEntries([...old, fresh].map(id => [id, 0]))
flash[secure] = 3

async function games(p) {
  for (const name of ['Üben', 'Spiele'])
    await p.getByText(name, { exact: true }).filter({ visible: true }).first().click()
  await p.locator('.run-promo').waitFor()
}
async function open(width, saved = flash) {
  const page = await browser.newPage({
    viewport: { width, height: width === 320 ? 568 : 812 },
    isMobile: width < 800, hasTouch: width < 800, locale: 'de-DE',
    colorScheme: width === 375 ? 'dark' : 'light', reducedMotion: 'reduce', serviceWorkers: 'block',
  })
  page.on('pageerror', e => errors.push(e.message))
  page.setDefaultTimeout(9500)
  page.game = []
  page.on('request', request => {
    const path = new URL(request.url()).pathname
    if (/\/assets\/run-|\/lauf\/.*\.glb/.test(path)) page.game.push(path)
  })
  await page.addInitScript(({ saved, fresh }) => {
    if (!localStorage.getItem('bankly.de.v1')) localStorage.setItem('bankly.de.v1', JSON.stringify({
      started: true, introduced: true, startAnimation: false, gap: 2, flash: saved,
      runner: { coins: 135, best: 525, recent: [fresh] },
      arcade: { 'run-2': { count: 4, best: 9 } }, days: { '2026-01-03': 120 }, total: 14, correct: 12,
    }))
  }, { saved, fresh })
  await page.goto(url)
  await games(page)
  assert.deepEqual(page.game, [])
  page.state = () => page.evaluate(() => JSON.parse(localStorage.getItem('bankly.de.v1')))
  return page
}

async function answer(p, ok, keyboard = false) {
  const d = p.locator('dialog')
  await d.locator('.gate-options button:enabled').first().waitFor()
  const prompt = await d.locator('.gate-review #dialogtitle').textContent()
  const card = bank.find(q => plain(q.q[0]) === plain(prompt))
  assert(card, prompt)
  const buttons = d.locator('.gate-options button')
  const texts = (await buttons.locator('span').allTextContents()).map(plain)
  assert.deepEqual([...texts].sort(), card.q.slice(1, 4).map(plain).sort())
  const i = texts.indexOf(plain(card.q[ok ? 1 : 2]))
  if (keyboard) await buttons.nth(i).press('Enter')
  else await buttons.nth(i).click()
  const feedback = d.locator('.gate-feedback.' + (ok ? 'hit' : 'miss'))
  assert.equal(plain(await feedback.locator('p').textContent()), plain(card.q[4]))
  assert.equal(await d.locator('.gate-options button:enabled').count(), 0)
  assert.equal(plain(await d.locator('.gate-options .hit').innerText()), plain(card.q[1]))
  assert.equal(await d.locator('.gate-options .miss').count(), ok ? 0 : 1)
  assert(await d.evaluate(el => el.scrollWidth <= el.clientWidth + 1))
  assert(await d.locator('.gate-bottom .primary').evaluate(el =>
    el.getBoundingClientRect().bottom <= el.closest('dialog').getBoundingClientRect().bottom + 1))
  return card.id
}

try {
  for (const width of [320, 375, 1200]) {
    const p = await open(width)
    const start = await p.state()
    const launch = p.locator('.gate-launch')
    await launch.click()
    const d = p.locator('dialog')
    const copied = { ...flash }
    const seen = []
    for (let i = 0; i < 5; i++) {
      assert.equal(await d.locator('.gate-track span').textContent(), 'Tor ' + (i + 1) + ' von 5')
      const id = await answer(p, i !== 0, width === 1200)
      assert(old.includes(id) && !seen.includes(id))
      seen.push(id)
      if (i) copied[id] = 1
      const now = await p.state()
      assert.deepEqual(now.flash, copied)
      assert.deepEqual(now.runner.recent, [fresh, ...seen])
      await d.locator('.gate-bottom button').click()
    }
    assert.equal(await d.locator('#dialogtitle').textContent(), '4 von 5 korrigiert')
    assert.equal(await d.locator('.gate-recap details').count(), 1)
    const onlyMiss = bank.find(q => q.id === seen[0]).q
    const reveal = d.locator('.gate-recap summary')
    assert.equal(plain(await reveal.textContent()), plain(onlyMiss[0]))
    await reveal.press('Enter')
    assert.equal(plain(await d.locator('.gate-recap [open] strong').textContent()), plain(onlyMiss[1]))
    assert.equal(plain(await d.locator('.gate-recap [open] p').textContent()), plain(onlyMiss[4]))
    assert.deepEqual((await p.state()).flash, copied)
    await d.getByRole('button', { name: '1 Tor erneut üben' }).waitFor()
    await d.getByRole('button', { name: 'Fertig', exact: true }).click()
    await p.reload()
    await games(p)
    await launch.click()
    assert.equal(await d.locator('.gate-track span').textContent(), 'Tor 1 von 2')
    assert.equal(await answer(p, true), fresh)
    // An early exit must retain just the answered gate.
    await p.keyboard.press('Escape')
    await d.waitFor({ state: 'hidden' })
    assert.deepEqual((await p.state()).flash, { ...copied, [fresh]: 1 })
    await launch.click()
    assert.equal(await d.locator('.gate-track span').textContent(), 'Tor 1 von 1')
    assert.equal(await answer(p, true), seen[0])
    await d.locator('.gate-bottom button').click()
    await d.getByRole('button', { name: 'Fertig', exact: true }).click()
    await d.waitFor({ state: 'hidden' })
    assert.equal(await launch.count(), 0)
    const end = await p.state()
    for (const k of ['days', 'total', 'correct', 'arcade', 'mistakes', 'memo']) assert.deepEqual(end[k], start[k])
    assert.equal(end.runner.coins, start.runner.coins)
    assert.equal(end.runner.best, start.runner.best)
    assert.deepEqual(end.flash, { ...copied, [fresh]: 1, [seen[0]]: 1 })
    assert(p.game.length > 0 && p.game.every(path => path.startsWith('/assets/run-questions-')), p.game.join(', '))
    await p.close()
  }
  // Never replay a hit, even when the learner first misses both questions.
  const retry = await open(320, { [fresh]: 0, [old[0]]: 0, [secure]: 3 })
  const before = await retry.state()
  const modal = retry.locator('dialog')
  await retry.locator('.gate-launch').click()
  for (let i = 0; i < 2; i++) {
    await answer(retry, false)
    await modal.locator('.gate-bottom button').click()
  }
  assert.equal(await modal.locator('#dialogtitle').textContent(), '0 von 2 korrigiert')
  assert.equal(await modal.locator('.gate-finish .gate-art').count(), 0)
  assert.equal(await modal.locator('.gate-recap details').count(), 2)
  await modal.getByRole('button', { name: '2 Tore erneut üben' }).click()
  const hit = await answer(retry, true)
  await modal.locator('.gate-bottom button').click()
  const miss = await answer(retry, false)
  assert.notEqual(hit, miss)
  await modal.locator('.gate-bottom button').click()
  await modal.getByRole('button', { name: '1 Tor erneut üben' }).click()
  assert.equal(await modal.locator('.gate-track span').textContent(), 'Tor 1 von 1')
  assert.equal(await answer(retry, true, true), miss)
  await modal.locator('.gate-bottom button').click()
  await modal.locator('.gate-finish .gate-art').waitFor()
  assert.equal(await modal.getByText(/erneut üben/).count(), 0)
  await modal.getByRole('button', { name: 'Fertig' }).click()
  await modal.waitFor({ state: 'hidden' })
  await retry.locator('.run-promo:focus').waitFor()
  const after = await retry.state()
  assert.deepEqual(after.flash, { [hit]: 1, [miss]: 1, [secure]: 3 })
  for (const k of ['days', 'total', 'correct', 'arcade', 'mistakes', 'memo']) assert.deepEqual(after[k], before[k])
  assert.equal(after.runner.coins, before.runner.coins)
  assert.equal(after.runner.best, before.runner.best)
  assert(retry.game.every(path => path.startsWith('/assets/run-questions-')))
  await retry.close()
  const offline = await open(375)
  await offline.route('**/assets/run-questions-*.js', route => route.abort())
  await offline.locator('.gate-launch').click()
  await offline.locator('.gate-review [role=alert]').waitFor()
  assert.deepEqual((await offline.state()).flash, flash)
  await offline.close()
  assert.deepEqual(errors, [])
  console.log((wk ? 'WebKit' : 'Chromium') + ' Tortraining OK · 320/375/1200 · Reihenfolge, gezielter Zweitversuch, Lösungen, Korrektur, Abbruch, Neuaufruf, Offline-Hinweis, keine 3D-Downloads')
} finally {
  await browser.close()
}
