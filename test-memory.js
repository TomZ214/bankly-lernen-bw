import assert from 'node:assert/strict'
import { chromium } from 'playwright-core'
import fs from 'node:fs'

const url = process.env.APP_URL || 'http://127.0.0.1:3000/?lernen'
const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM || '/usr/bin/chromium',
  args: ['--no-sandbox'],
})
const key = 'bankly.de.v1'
const fields = ['early', 'late', 'bw', 'extra1', 'extra2', 'extraBW', 'praxis', 'mehr'].flatMap((name) =>
  JSON.parse(fs.readFileSync('src/' + name + '.json')),
)
try {
  const context = await browser.newContext({
    viewport: { width: 402, height: 874 },
    hasTouch: true,
    isMobile: true,
    timezoneId: 'Europe/Berlin',
  })
  await context.clock.install({ time: new Date('2026-09-10T10:00:00+02:00') })
  await context.addInitScript(
    // The empty page in between has no storage.
    ([k, v]) => location.protocol === 'about:' || localStorage.getItem(k) || localStorage.setItem(k, v),
    [key, JSON.stringify({ gap: 1, started: true, introduced: true, startAnimation: false })],
  )
  let page = await context.newPage()
  const errors = []
  const watch = (p) => p.on('pageerror', (e) => errors.push(e.message))
  watch(page)
  await page.goto(url)
  const state = () => page.evaluate((k) => JSON.parse(localStorage.getItem(k)), key)
  const round = () => page.evaluate(() => localStorage.getItem('bankly.runde:gast'))
  const answers = new Map(fields.flatMap((f) => f.lessons.flatMap((l) => l.q.map(([q, a]) => [q, a]))))
  const next = () => page.locator('.next').click()
  async function choose(right = true) {
    const correct = answers.get(await page.locator('.session h2').innerText())
    assert(correct)
    const labels = await page.locator('.choice').allTextContents()
    await page.locator('.choice').nth(labels.findIndex((s) => (s.slice(1) === correct) === right)).click()
  }
  async function answer(right) {
    await choose(right)
    await next()
    await next()
  }

  // A finished lesson fills the memory. Everything is due tomorrow.
  assert.equal(await page.locator('.activity-pick.review, .activity-pick.resume').count(), 0)
  await page.locator('.activity-pick.learn').click()
  await page.locator('dialog .primary').click()
  assert.equal(await round(), null)
  let split = 0
  for (let i = 0; i < 5; i++) {
    const prompt = await page.locator('.session h2').innerText()
    const facts = page.locator('.question-facts')
    if (await facts.count()) {
      assert(prompt.startsWith(await facts.textContent()))
      assert.equal(await facts.evaluate(e => e.getBoundingClientRect().width <= e.parentElement.clientWidth + 1), true)
      split++
    }
    await choose(i > 0)
    assert.equal(await page.locator('.choice.picked').count(), 1)
    assert.equal(await page.locator('.choice.right, .choice.wrong, .feedback').count(), 0)
    await next()
    if (i === 0) {
      const expected = answers.get(prompt).replaceAll(' ', '\u00a0')
      const solution = await page.locator('.feedback.wrong h3').textContent()
      assert(solution.replaceAll(' ', '\u00a0').endsWith(expected), 'Feedback muss die richtige Antwort nennen')
    }
    await next()
  }
  assert(split > 0, 'Der Fall steht über der Frage')
  await page.locator('.results').waitFor()
  assert.equal(await round(), null)
  const first = await state()
  assert.equal(Object.keys(first.memo).length, 5)
  assert.deepEqual(new Set(Object.values(first.memo).map(String)), new Set(['0,2026-09-11']))

  // The next lesson opens right from the result.
  await page.getByRole('button', { name: 'Nächste Lektion' }).click()
  const title = await page.locator('#dialogtitle').innerText()
  assert.equal(title, fields.find((f) => f.lf === 2).lessons[1].title)
  assert.equal(await page.locator('.step.now').count(), 1)
  await page.locator('dialog .primary').click()

  // The app is closed in the middle of a round, after the third answer has been checked.
  await answer(true)
  await answer(false)
  await choose(true)
  await next()
  const prompt = await page.locator('.session h2').innerText()
  const shown = await page.locator('.choice').allTextContents()
  // Without a chance to clean up, like on a phone
  const reopen = async () => {
    const kept = await round()
    await page.goto('about:blank')
    page = await context.newPage()
    watch(page)
    await page.goto(url)
    return kept
  }
  assert(await reopen())
  const card = page.locator('.activity-pick.resume')
  assert.match(await card.textContent(), new RegExp(title + '.*Weiter bei Frage 4 von 5'))
  // Looking into another round without answering leaves it alone.
  await page.locator('.home-links button', { hasText: 'Schnellübung' }).click()
  await page.locator('.sessionbar button').click()
  assert.match(await page.locator('[aria-modal], dialog, .modal').last().textContent(), /noch keine Frage beantwortet/)
  await page.getByRole('button', { name: 'Runde abbrechen' }).click()
  await card.click()
  assert.equal(await page.locator('.session h2').innerText(), prompt)
  assert.deepEqual(await page.locator('.choice').allTextContents(), shown)
  await page.locator('.feedback.right').waitFor()
  await next()
  await answer(true)
  await answer(true)
  await page.locator('.results').waitFor()
  assert.match(await page.locator('.tally').textContent(), /4 von 5 richtig/)
  let now = await state()
  assert.equal(now.total, 10)
  assert.equal(now.correct, 8)
  assert.equal(Object.keys(now.memo).length, 10)
  assert.equal(await round(), null)
  await page.reload()
  assert.equal(await page.locator('.activity-pick.resume').count(), 0)

  // Closing an old copy must not discard a newer answer, even with the same round ID.
  await page.locator('.activity-pick.learn').click()
  await page.locator('dialog .primary').click()
  await answer(true)
  const firstDraft = JSON.parse(await round())
  await page.locator('.sessionbar button').click()
  const resumeButton = page.getByRole('button', { name: 'Später fortsetzen' })
  await resumeButton.waitFor()
  const newer = await context.newPage()
  watch(newer)
  await newer.goto(url)
  await newer.locator('.activity-pick.resume').click()
  await newer.locator('.choice').first().click()
  await resumeButton.waitFor({ state: 'hidden' })
  const secondDraft = JSON.parse(await round())
  assert.equal(firstDraft.id, secondDraft.id)
  assert.equal(firstDraft.idx, secondDraft.idx)
  assert.notDeepEqual(firstDraft.answers, secondDraft.answers)
  assert.match(await page.locator('dialog').textContent(), /bleibt erhalten/)
  await page.getByRole('button', { name: 'Runde abbrechen' }).click()
  assert.deepEqual(JSON.parse(await round()), secondDraft)

  // Only deliberately abandoning the up-to-date copy removes the saved round.
  await newer.locator('.sessionbar button').click()
  await newer.getByRole('button', { name: 'Runde abbrechen' }).click()
  assert.equal(await round(), null)
  await newer.close()
  // Broken or outdated rounds are ignored.
  for (const value of ['{', '{"ids":["x"]}', 'null', JSON.stringify({ title: 'x', ids: ['2-0-0'], at: 0, order: [[]], idx: 0, answers: [] })]) {
    await page.evaluate((v) => localStorage.setItem('bankly.runde:gast', v), value)
    await page.reload()
    await page.locator('.activity-pick.learn').waitFor()
    assert.equal(await page.locator('.activity-pick.resume').count(), 0)
  }

  // A short test keeps its deadline.
  await page.locator('.mobileNav button').last().click()
  await page.getByText('Kurztest starten').first().click()
  await choose(true)
  await next()
  await reopen()
  assert.match(await page.locator('.activity-pick.resume').textContent(), /Weiter bei Frage 2 von 10 · Die Zeit läuft/)
  await page.clock.fastForward(300000)
  await page.locator('.activity-pick.resume').click()
  assert.match(await page.locator('.sessionbar strong').textContent(), /^ ?(7:0|6:[45])/)
  await page.locator('.sessionbar button').click()
  await page.getByRole('button', { name: 'Runde abbrechen' }).click()
  await page.goto(url)
  assert.equal(await page.locator('.activity-pick.resume').count(), 0)

  // Two mistakes are open today, the other questions follow tomorrow.
  now = await state()
  assert.equal(now.mistakes.length, 2)
  assert.match(await page.locator('.activity-pick.review').textContent(), /Fehler wiederholen2 offene Fragen/)
  await page.clock.setSystemTime(new Date('2026-09-11T09:00:00+02:00'))
  await page.reload()
  const again = page.locator('.activity-pick.review')
  assert.match(await again.textContent(), /Wissen auffrischen2 Fehler · 8 zum Auffrischen/)
  await page.locator('.mobileNav button', { hasText: 'Üben' }).click()
  assert.match(await again.textContent(), /Wissen auffrischen/)
  await again.click()
  const seen = new Set()
  for (let i = 0; i < 10; i++) {
    seen.add(await page.locator('.session h2').innerText())
    await answer(i !== 9)
  }
  assert.equal(seen.size, 10)
  now = await state()
  assert.equal(now.mistakes.length, 1)
  const steps = Object.values(now.memo).map(String).sort()
  // The one that was wrong starts again, the others wait three days.
  assert.deepEqual(steps, ['0,2026-09-12', ...Array(9).fill('1,2026-09-14')])
  await page.goto(url)
  assert.match(await again.textContent(), /Fehler wiederholen1 offene Frage/)

  // The long mock exam: thirty different questions, a mark, and the weakest field first
  await page.locator('.mobileNav button').last().click()
  await page.getByRole('button', { name: 'Probeprüfung' }).click()
  const asked = new Set()
  for (let i = 0; i < 30; i++) {
    asked.add(await page.locator('.session h2').innerText())
    await choose(i < 24)
    await next()
  }
  assert.equal(asked.size, 30)
  assert.equal(await page.locator('.mark').innerText(), 'Note 3 (befriedigend) nach dem IHK-Schlüssel')
  const rows = (await page.locator('.results .log b').allTextContents()).map((row) => row.split('/').map(Number))
  assert.deepEqual(rows.map(([, all]) => all), Array(5).fill(6))
  assert.equal(rows.reduce((n, [right]) => n + right, 0), 24)
  assert.deepEqual(rows.map(([right]) => right), rows.map(([right]) => right).sort((x, y) => x - y))
  now = await state()
  assert.equal(now.results[0].total, 30)
  await page.locator('.review-jump').click()
  assert.equal(await page.locator('.review').count(), 6)
  assert.match(await page.locator('.review strong').first().textContent(), /^25\. /)
  assert.match(await page.locator('.review strong').last().textContent(), /^30\. /)
  assert.deepEqual(await state(), now)
  await page.goto(url)

  // Statistics, backup and damaged notes
  const damaged = { ...now, mistakes: [], memo: { ...now.memo, '2-0-0': 'x', '2-0-1': [9, '2026-01-01'], weg: [1, '2026-01-01'] } }
  // The app saves once more right after its start.
  await page.locator('.activity-pick.review').waitFor()
  await page.waitForTimeout(150)
  await page.evaluate(([k, v]) => localStorage.setItem(k, v), [key, JSON.stringify(damaged)])
  await page.goto(url)
  assert.equal(await page.locator('.activity-pick.review').count(), 0)
  await page.locator('.hamburger').click()
  await page.getByRole('button', { name: 'Statistik' }).first().click()
  const strength = (await page.locator('.memory dd').allTextContents()).map(Number)
  assert.equal(strength.reduce((x, y) => x + y), Object.keys(now.memo).length - 2)
  assert.match(await page.locator('.stack').textContent(), /· Probeprüfung/)
  assert.equal(await page.locator('.rail').isVisible(), false)
  // A damaged note does not spoil the backup.
  await page.goto(url)
  await page.locator('.hamburger').click()
  await page.getByRole('button', { name: 'Einstellungen' }).first().click()
  const [file] = await Promise.all([
    page.waitForEvent('download'),
    page.getByRole('button', { name: 'Lernstand sichern' }).click(),
  ])
  await page.locator('input[type=file]').setInputFiles(await file.path())
  await page.getByText('Sicherung laden').first().waitFor()
  assert.equal(await page.getByText('keine gültige').count(), 0)

  // The time of a test runs out while the app is closed. The answers still count.
  await page.goto(url)
  await page.locator('.mobileNav button').last().click()
  await page.getByText('Kurztest starten').first().click()
  await choose(true)
  await next()
  await reopen()
  const before = await state()
  await page.clock.fastForward(900000)
  await page.goto(url)
  assert.match(await page.locator('.activity-pick.resume').textContent(), /Zeit abgelaufen · Auswertung ansehen/)
  await page.locator('.activity-pick.resume').click()
  await page.locator('.results h1', { hasText: 'Zeit abgelaufen' }).waitFor()
  now = await state()
  assert.equal(now.correct, before.correct + 1)
  assert.equal(now.results.length, before.results.length + 1)
  await page.goto(url)
  assert.equal(await page.locator('.activity-pick.resume').count(), 0)

  // The same round in two tabs counts once even after an intervening retry.
  await page.locator('.home-links button', { hasText: 'Schnellübung' }).click()
  await answer(true)
  const firstTab = page
  page = await context.newPage()
  watch(page)
  await page.goto(url)
  await page.locator('.activity-pick.resume').click()
  for (let i = 1; i < 5; i++) await answer(i !== 4)
  await page.locator('.results').waitFor()
  await page.locator('.review-jump').click()
  await page.getByRole('button', { name: '1 Frage wiederholen' }).click()
  await answer(true)
  await page.locator('.results').waitFor()
  const once = (await state()).total
  page = firstTab
  for (let i = 1; i < 5; i++) await answer(true)
  await page.locator('.results').waitFor()
  await page.getByText('Runde schon gewertet').waitFor()
  assert.equal((await state()).total, once)
  assert.equal(await round(), null)

  // Abandoning a different round in an older tab must keep the new save intact.
  await page.goto(url)
  await page.locator('.home-links button', { hasText: 'Schnellübung' }).click()
  await choose(true)
  const earlier = page
  await earlier.locator('.sessionbar button').click()
  page = await context.newPage()
  watch(page)
  await page.goto(url)
  await page.locator('.home-links button', { hasText: 'Schnellübung' }).click()
  await choose(true)
  const savedLater = await round()
  assert(savedLater)
  await earlier.getByRole('button', { name: 'Runde abbrechen' }).click()
  assert.equal(await round(), savedLater)
  await page.locator('.sessionbar button').click()
  await page.getByRole('button', { name: 'Runde abbrechen' }).click()
  assert.equal(await round(), null)

  // A date from a clock that ran years ahead does not lock a question away.
  await page.goto(url)
  await page.locator('.home').waitFor()
  await page.waitForTimeout(150)
  await page.evaluate(
    ([k, v]) => localStorage.setItem(k, v),
    [key, JSON.stringify({ ...now, mistakes: [], memo: { '2-0-0': [0, '2030-01-11'], '2-0-1': [1, '2026-09-13'] } })],
  )
  await page.goto(url)
  assert.match(await page.locator('.activity-pick.review').textContent(), /1 Frage/)

  // Home -> resume school -> repeat one error -> back to the same school plan.
  await page.evaluate((k) => {
    const saved = JSON.parse(localStorage.getItem(k))
    localStorage.setItem(k, JSON.stringify({ ...saved, subjects: ['2-0'], study: true }))
  }, key)
  await page.goto(url)
  await page.locator('.mobileNav button', { hasText: 'Schule' }).click()
  await page.locator('.study-actions .primary').click()
  await answer(false)
  await reopen()
  await page.locator('.activity-pick.resume').click()
  for (let i = 1; i < 5; i++) await answer(true)
  await page.locator('.review-jump').click()
  await page.getByRole('button', { name: '1 Frage wiederholen' }).click()
  await answer(true)
  await page.getByRole('button', { name: 'Zu meinen Themen' }).click()
  await page.locator('.school-plan').waitFor()
  assert.deepEqual((await state()).subjects, ['2-0'])
  assert.equal((await state()).results[0].total, 1)
  assert.deepEqual(errors, [])
  console.log('Auffrischen nach 1 und 3 Tagen, Fortsetzen nach dem Schließen, Kurztestfrist, Probeprüfung und nächste Lektion OK')
} finally {
  await browser.close()
}
