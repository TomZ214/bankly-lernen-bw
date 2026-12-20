import { chromium } from 'playwright-core'
import assert from 'node:assert/strict'
import { mailboxes, mailRound } from './src/inbox.js'

const url = process.env.APP_URL || 'http://127.0.0.1:3000'
for (const gap of [1, 2])
  for (const [i, [name, folders, items]] of mailboxes[gap].entries()) {
    assert.equal(new Set(items.map((item) => item[1])).size, items.length)
    assert(items.every(([n, msg, why]) => folders[n] && msg && why))
    const round = mailRound(gap, i)
    assert.equal(round.title, name)
    assert.equal(new Set(round.items.map((row) => row[0])).size, 3)
  }
const b = await chromium.launch({
  executablePath: process.env.CHROMIUM || '/usr/bin/chromium',
  args: ['--no-sandbox'],
})
try {
  const p = await b.newPage({ viewport: { width: 375, height: 790 }, reducedMotion: 'reduce' })
  p.setDefaultTimeout(7500)
  const errors = []
  p.on('pageerror', (e) => errors.push(e.message))
  const loc = (s) => p.locator(s)
  const text = (s) => p.getByText(s, { exact: true }).filter({ visible: true }).first().click()
  const state = () => p.evaluate(() => JSON.parse(localStorage.getItem('bankly.de.v1')))
  const fit = async () => assert(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth))
  const shot = async (n) => {
    if (process.env.GAME_SHOTS) await p.screenshot({ path: process.env.GAME_SHOTS + '/' + n + '.png' })
  }
  await p.goto(url)
  await text('Üben')
  await loc('.game-card.inbox').click()
  await p.keyboard.press('Escape')
  await text('Spiel beenden')
  assert.deepEqual((await state()).arcade, {})
  for (const gap of [1, 2]) {
    await text('GAP ' + gap)
    await p.setViewportSize({ width: gap === 1 ? 320 : 1080, height: 810 })
    await p.emulateMedia({ colorScheme: gap === 1 ? 'light' : 'dark' })
    await loc('.game-card.inbox').click()
    for (let n = 0; n < 3; n++) {
      const [title, folders, items] = mailboxes[gap][n]
      await loc('.office h1').waitFor()
      assert.equal(await loc('.office h1').innerText(), title)
      for (let i = 0; i < 5; i++) {
        const letter = loc('.letter strong')
        const message = await letter.textContent()
        const [answer, , why] = items.find((row) => row[1] === message)
        await fit()
        if (i === 0 && n === 0) await shot('mail' + gap)
        const wrong = i === 2 && n === 1
        const dest = loc('[data-bin]').nth(wrong ? (answer + 1) % 3 : answer)
        if (i === 0) await loc('.letter').dragTo(dest)
        else await dest.click()
        await loc('.judgement').waitFor()
        assert.equal(await loc('.judgement p').textContent(), why)
        assert.equal(await loc('.judgement .good').count(), wrong ? 0 : 1)
        await text(i === 4 ? 'Auswertung' : 'Weiter')
      }
      await loc('.office-review').waitFor()
      assert.deepEqual((await state()).arcade['inbox-' + gap], { best: 15, count: n + 1 })
      assert.equal(await loc('.office .xp').innerText(), n === 1 ? '+12 XP' : '+15 XP')
      await text(n === 2 ? 'Fertig' : 'Neue Runde')
    }
  }
  assert.equal(
    Object.values((await state()).days).reduce((a, b) => a + b, 0),
    84,
  )
  const data = await state()
  await loc('.profile').first().click()
  await loc('input[type=file]').setInputFiles({
    name: 'spiel.json',
    mimeType: 'application/json',
    buffer: Buffer.from(JSON.stringify({ version: 2, profile: data })),
  })
  await text('Lernstand übernehmen')
  await p.getByText('Lernstand übernommen.').waitFor()
  assert.deepEqual((await state()).arcade, data.arcade)
  assert.deepEqual(errors, [])
  console.log('Finos Postfach: beide GAP, sechs Themen, Ziehen, Tippen, Abbruch, XP und Import OK')
} finally {
  await b.close()
}
