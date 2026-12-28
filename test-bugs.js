import { chromium } from 'playwright-core'
import assert from 'node:assert/strict'
import fs from 'node:fs'

const url = process.env.APP_URL || 'http://127.0.0.1:3000/?lernen'
const lesson = JSON.parse(fs.readFileSync('src/late.json')).find((f) => f.lf === 8).lessons[0]
const answers = new Map(lesson.q.map(([q, a]) => [q, a]))
const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM || '/usr/bin/chromium',
  args: ['--no-sandbox'],
})
try {
  const page = await browser.newPage({ timezoneId: 'Europe/Berlin' })
  page.setDefaultTimeout(5500)
  const click = (name) => page.getByText(name, { exact: true }).filter({ visible: true }).first().click()
  const state = () => page.evaluate(() => JSON.parse(localStorage.getItem('bankly.de.v1')))
  await page.clock.install({ time: new Date('2026-03-08T10:00Z') })
  await page.clock.pauseAt(new Date('2026-03-08T10:01Z'))
  await page.goto(url)
  await page.locator('.skip-launch').click()
  await click('Prüfung')
  await click('Kurztest starten')
  const options = page.locator('.choice')
  await options.first().click()
  const before = (await options.first().textContent()).slice(1)

  // Simulate resuming a suspended tab after the deadline, before timers catch up.
  await page.clock.setSystemTime(new Date('2026-03-08T10:14Z'))
  await options.nth(1).click()
  await page.clock.fastForward(1000)
  await page.getByText('Zeit abgelaufen').waitFor()
  const saved = await page.locator('.review').first().locator('.bad, .good').first().textContent()
  assert.equal(saved.split(' · ').slice(1).join(' · '), before, 'Late change affected an expired test')
  assert.equal((await state()).results.length, 1)
  await page.clock.resume()
  await page.locator('.review-jump').click()
  const unanswered = page.locator('.review .bad').filter({ hasText: 'Keine Antwort' })
  assert.equal(await unanswered.count(), 9)
  assert.match(await page.locator('.review strong').last().textContent(), /^10\. /)
  assert.equal(await page.locator('.review').count(), (await state()).mistakes.length)
  await page.evaluate(() =>
    localStorage.setItem('bankly.de.v1', JSON.stringify({ gap: 1, days: { '2026-03-07': 15 } })),
  )
  await page.reload()
  async function answer(correct) {
    const prompt = await page.locator('.session h2').innerText()
    assert(answers.has(prompt))
    const labels = await options.allTextContents()
    const index = labels.findIndex((s) => (s.slice(1) === answers.get(prompt)) === correct)
    await options.nth(index).click()
    await click('Prüfen')
    await page.locator('.next').click()
    return prompt
  }

  // Open a GAP 2 unit while GAP 1 is active. The first 0-XP session earns a streak bonus.
  await click('Lernfelder')
  await page.getByRole('searchbox').fill(lesson.title)
  // The search opens the field with the matching lessons.
  await page.getByRole('button', { name: '1 ' + lesson.title, exact: true }).click()
  await page.locator('dialog .primary').click()
  for (let i = 0; i < 5; i++) await answer(false)
  await page.locator('.unlocked-prize').waitFor()
  assert.equal((await state()).mistakes.length, 5)

  // The same bonus must not be announced again, even if today's balance is still zero.
  await click('Fehler üben')
  const units = new Set()
  for (let i = 0; i < 5; i++) units.add(await answer(false))
  assert.equal(units.size, 5)
  await page.locator('.results').waitFor()
  assert.equal(await page.locator('.unlocked-prize').count(), 0)
  await click('Fehler üben')
  for (let i = 0; i < 5; i++) await answer(true)
  await page.locator('.results').waitFor()
  assert.equal(await page.locator('.unlocked-prize').count(), 0)
  assert.deepEqual((await state()).mistakes, [])
  assert.equal((await state()).days['2026-03-08'], 25)
  console.log('Frist, prüfungsteilübergreifendes Fehlertraining und einmalige Saisonmeldung OK')
} finally {
  await browser.close()
}
