import { chromium } from 'playwright-core'
import assert from 'node:assert/strict'
import { cases, customerRound, exchange } from './src/counter.js'
import { mailboxes, mailRound } from './src/inbox.js'

const url = process.env.APP_URL || 'http://127.0.0.1:3000/?lernen'
for (const gap of [1, 2]) {
  // The only cursor in old profiles is a count, including multiple passes through the original two stories.
  const titles = cases[gap].map((story) => story.title)
  assert.equal(new Set(titles).size, 4)
  for (const count of [0, 1, 2, 3, 37]) {
    const cycle = titles.map((_, i) => customerRound(gap, count + i).title)
    assert.deepEqual(new Set(cycle), new Set(titles))
    assert.equal(customerRound(gap, count + titles.length).title, cycle[0])
  }
  for (const story of cases[gap]) {
    assert.deepEqual(story.items.map((choices) => choices.length), [1, 2, 2])
    assert.equal(new Set(story.endings).size, 2)
    // Both earlier answers can lead to either third exchange. Only the last one decides.
    for (const first of [0, 5]) for (const second of [0, 5]) {
      const history = [{ points: first }, { points: second }]
      const turn = exchange(story, history)
      assert.equal(turn, story.items[2][second ? 0 : 1])
    }
  }
}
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
  // Two passes per story cover both responses at each fork and both endings.
  for (const gap of [1, 2]) {
    await text('GAP ' + gap)
    await p.setViewportSize({ width: gap === 1 ? 375 : 1080, height: 790 })
    await p.emulateMedia({ colorScheme: gap === 1 ? 'dark' : 'light' })
    await loc('.game-card.counter').click()
    const firstPass = [
      [true, true, true],
      [false, true, false],
      [false, false, true],
      [true, false, true],
    ]
    const plans = [...firstPass, ...firstPass.map((plan) => plan.map((ok) => !ok))]
    for (const [n, plan] of plans.entries()) {
      if (n === firstPass.length) await p.setViewportSize({ width: 320, height: 568 })
      const story = cases[gap][n % cases[gap].length]
      await loc('.office h1').waitFor()
      assert.equal(await loc('.office h1').innerText(), story.title)
      for (const [i, ok] of plan.entries()) {
        const [message, best, wrong, why] = story.items[i][i > 0 && !plan[i - 1] ? 1 : 0]
        assert.equal(await loc('.client-line').textContent(), message)
        await fit()
        if (i === 0) await shot('counter' + gap + (n ? '-' + n : ''))
        const amounts = loc('.talk > .client-line .question-amount, .reply .question-amount')
        assert.equal(await amounts.count(), [message, best, wrong].join(' ').match(/\d [€%]/g)?.length || 0)
        assert(await amounts.evaluateAll((els) => els.every((el) => el.getClientRects().length === 1)))
        if (i > 0) {
          await text('Gesprächsverlauf')
          assert.equal(await loc('.talk-log div').count(), i)
          await text('Gesprächsverlauf')
        }
        await p.getByRole('button', { name: ok ? best : wrong }).click()
        await loc('.judgement').waitFor()
        assert.equal(await loc('.my-line').textContent(), ok ? best : wrong)
        assert.equal(await loc('.judgement .good').count(), ok ? 1 : 0)
        const feedback = await loc('.judgement p').textContent()
        assert(feedback.includes(why))
        if (!ok) assert(feedback.includes(best))
        if (i === 2) assert.equal(await loc('.client-line').last().textContent(), story.endings[ok ? 0 : 1])
        await fit()
        await text(i === 2 ? 'Auswertung' : 'Weiter')
      }
      await loc('.office-review').waitFor()
      assert.equal(await loc('.office-review details').count(), 3)
      assert.deepEqual((await state()).arcade['counter-' + gap], { best: 15, count: n + 1 })
      assert.equal(await loc('.office .xp').innerText(), '+' + 5 * plan.filter(Boolean).length + ' XP')
      if (n === 1) {
        // Reopening after the original pair must pick up the first new story.
        await text('Fertig')
        await loc('.game-card.counter').click()
      } else await text(n === plans.length - 1 ? 'Fertig' : 'Neue Runde')
    }
  }
  const data = await state()
  assert.equal(
    Object.values(data.days).reduce((a, b) => a + b, 0),
    204,
  )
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
  console.log(
    'Finos Postfach und Am Schalter: beide GAP, sechs Themen, acht Dialoge, Verzweigungen, Ziehen, Tippen, Abbruch, XP und Import OK',
  )
} finally {
  await b.close()
}
