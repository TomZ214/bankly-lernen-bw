import { chromium } from 'playwright-core'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { season, equipment } from './src/season.js'
import { receipt, flows } from './src/games.js'

const ledger = { '2025-12-31': 455, '2026-01-01': 15, '2026-01-02': 35, '2026-01-05': 5 }
const jan = season(ledger, '2026-01')
assert.equal(jan.xp, 55)
assert.equal(jan.bonus, 10)
assert.equal(jan.level, 2)
assert.equal(season(ledger, '2026-02').level, 0)
assert.equal(season({ '2024-02-29': 10, '2024-03-01': 15 }, '2024-03').level, 1)
assert.equal(equipment({ days: ledger, worn: { avatar: '2025-12-3' } }).avatar.style, 'shield')
assert.equal(equipment({ days: ledger, worn: { scene: '2026-01-2' } }).scene, undefined)

// Recompute the amounts from the displayed conditions, independently of the game's generator.
function anomalies({ title, rule, rows }) {
  const num = (s) => Number(s.replaceAll('.', '').replace(',', '.'))
  const values = (s) => s.match(/[0-9.,]+(?<![.,])/g).map(num)
  const [a, b] = values(rule)
  return rows.flatMap(([label, amount], i) => {
    const [n] = values(label)
    const right = {
      Darlehensangebote: (a * (n + b)) / 1200,
      Festgeldangebote: (a * b * n) / 36000,
      Depotabrechnung: a * n + b,
      Kontogebühren: a + Math.max(n - 10, 0) * b,
      Bilanzvergleich: (a * n) / 100,
      'Zahlung mit Skonto': (n * (100 - a)) / 100,
      Kurswerte: (a * n) / 100,
      Geldwechsel: n / b,
    }[title]
    assert(Number.isFinite(right), rule)
    const cents = Math.round(right * 100)
    return cents === Math.round(values(amount)[0] * 100) ? [] : [[i, cents / 100]]
  })
}
for (const gap of [1, 2]) {
  for (let kind = 0; kind < 4; kind++)
    for (let i = 0; i < 100; i++) {
      const r = receipt(gap, kind)
      assert.deepEqual(anomalies(r), [[r.bad, r.answer]])
    }
  for (const [, , steps] of flows[gap]) assert.equal(new Set(steps).size, 4)
}
console.log('Monatswechsel, Serienpunkte, rückwirkende Extras und 800 Abrechnungen OK')
const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM || '/usr/bin/chromium',
  args: ['--no-sandbox'],
})
try {
  const p = await browser.newPage({ viewport: { width: 390, height: 850 } })
  p.setDefaultTimeout(7500)
  const errors = []
  p.on('pageerror', (err) => errors.push(err))
  const hit = (s) => p.locator(s).first().click()
  const text = (name) => p.getByText(name, { exact: true }).filter({ visible: true }).first().click()
  const state = () => p.evaluate(() => JSON.parse(localStorage.getItem('bankly.de.v1')))
  const fit = async () => assert(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth))
  await p.goto(process.env.APP_URL || 'http://127.0.0.1:3000/?lernen')
  await p.locator('.speech').waitFor()
  await text('Lernpfad')
  await text('Weiter')
  await text('Weiter')
  await text('Los geht’s')
  await p.reload()
  await p.locator('.speech').waitFor()
  assert.equal(await p.locator('.tour-actions').count(), 0)
  await hit('.profile')
  await hit('.companion input')
  await text('Lernpfad')
  assert.equal(await p.locator('.speech').count(), 0)
  await hit('.profile')
  await text('Einführung wiederholen')
  await hit('.close-tip')
  await text('Lernfelder')
  await text('Neu')
  const recent = JSON.parse(readFileSync('src/mehr.json')).flatMap((f) => f.lessons.map((l) => l.title))
  assert(recent.length >= 47)
  assert.deepEqual((await p.locator('.fresh .line strong').allTextContents()).sort(), recent.sort())
  await text('Kartenmissbrauch & Phishing')
  await p.locator('dialog').waitFor()
  await hit('dialog .x')
  await text('Üben')
  for (const [index, answer] of [
    [0, '72'],
    [1, '198,67'],
    [0, '72,00'],
  ]) {
    await p.locator('.film-grid button').nth(index).click()
    await p.waitForFunction(() => {
      const v = document.querySelector('video')
      return v?.duration > 35 && v.textTracks[0]?.cues?.length === 7
    })
    await p.locator('video').evaluate(async (v) => {
      v.muted = true
      await v.play()
      v.currentTime = 20
    })
    await p.waitForFunction(() => document.querySelector('video').currentTime > 20.04)
    const input = p.locator('.num-input input')
    await input.fill('17')
    await text('Antwort prüfen')
    await p.locator('.film .bad').waitFor()
    await input.fill(answer)
    await text('Antwort prüfen')
    if (index === 1) await p.locator('.unlocked-prize').waitFor()
    await text('Fertig')
  }
  assert.equal(Object.values((await state()).days)[0], 20)
  await hit('.metrics')
  assert.equal(await p.locator('.wear').count(), 1)
  await hit('.wear')
  await p.reload()
  await p.locator('.profile .framed').waitFor()
  await text('Üben')
  for (const gap of [1, 2]) {
    await text('GAP ' + gap)
    await p.setViewportSize({ width: 320, height: 764 })
    await p.emulateMedia({ colorScheme: gap === 2 ? 'dark' : 'light' })
    await fit()
    await hit('.game-card.check')
    await p.locator('.receipt').waitFor()
    await p.keyboard.press('Escape')
    await text('Weiterspielen')
    for (let round = 0; round < 3; round++) {
      const title = await p.locator('.game-title h2').innerText()
      const rule = await p.locator('.arcade>p').innerText()
      const rows = await p
        .locator('.entry')
        .evaluateAll((nodes) =>
          nodes.map((node) => [node.children[0].textContent, node.children[1].textContent]),
        )
      const [[bad, answer]] = anomalies({ title, rule, rows })
      await fit()
      await p.locator('.entry').nth(bad).click()
      await p.locator('.num-input input').fill(String(answer).replace('.', ','))
      await text('Korrektur prüfen')
      await p.locator('.judgement .good').waitFor()
      await text(round === 2 ? 'Auswertung' : 'Weiter')
    }
    await text('Fertig')
    await hit('.game-card.order')
    for (let round = 0; round < 3; round++) {
      const title = await p.locator('.game-title h2').innerText()
      const steps = flows[gap].find((x) => x[0] === title)[2]
      await hit('.piece')
      await hit('.puzzle .between button')
      for (const step of steps) await text(step)
      await fit()
      await text('Reihenfolge prüfen')
      await p.locator('.judgement .good').waitFor()
      await text(round === 2 ? 'Auswertung' : 'Weiter')
    }
    await text('Fertig')
    for (const id of ['check', 'order'])
      assert.deepEqual((await state()).arcade[id + '-' + gap], { best: 15, count: 1 })
  }
  assert.equal(Object.values((await state()).days)[0], 80)
  await hit('.metrics')
  await fit()
  await p.locator('.wear').nth(1).click()
  await p.locator('.profile .honor').waitFor({ state: 'attached' })
  await p.evaluate(() => {
    const k = 'bankly.de.v1',
      d = JSON.parse(localStorage.getItem(k))
    d.days['2020-06-30'] = 500
    localStorage.setItem(k, JSON.stringify(d))
  })
  await p.reload()
  await hit('.metrics')
  await p.locator('select').selectOption('2020-06')
  assert.equal(await p.locator('.wear').count(), 6)
  for (const i of [3, 4, 5]) await p.locator('.wear').nth(i).click()
  await p.reload()
  await p.locator('.welcome-land.landscape-night').waitFor()
  await text('Lernpfad')
  await p.locator('.hero.prize-scene.night').waitFor()
  await p.locator('.profile .crest').waitFor()
  for (const width of [320, 375, 390, 500, 680, 820, 881, 1024, 1131, 1180, 1280, 1366, 1440]) {
    await p.setViewportSize({ width, height: 800 })
    await fit()
    await hit('.metrics')
    await fit()
    await text('Üben')
    await fit()
    await text('Lernpfad')
  }
  await hit('.profile')
  const old = await state()
  for (const k of ['hints', 'startAnimation', 'worn', 'introduced', 'arcade', 'clips']) delete old[k]
  await p
    .locator('input[type=file]')
    .setInputFiles({
      name: 'alt.json',
      mimeType: 'application/json',
      buffer: Buffer.from(JSON.stringify({ version: 1, profile: old })),
    })
  await text('Lernstand übernehmen')
  await p.getByText('Lernstand übernommen.').waitFor()
  assert.deepEqual((await state()).days, old.days)
  assert.deepEqual((await state()).worn, {})
  assert.equal((await state()).startAnimation, true)
  assert.deepEqual(errors, [])
  console.log(
    'Fino, beide Filme mit Untertiteln, Spielrunden, Belohnungen, alte Backups und 13 Bildschirmbreiten OK',
  )
} finally {
  await browser.close()
}
