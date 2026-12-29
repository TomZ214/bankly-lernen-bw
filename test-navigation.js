import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { chromium, webkit } from 'playwright-core'

const wk = process.argv.includes('--webkit')
const url = process.env.APP_URL || 'http://127.0.0.1:3000/?lernen'
const key = 'bankly.de.v1'
const pending = 'bankly.runde:gast'
const topics = ['early', 'late', 'bw', 'extra1', 'extra2', 'extraBW', 'praxis', 'mehr']
  .flatMap((f) => JSON.parse(readFileSync('src/' + f + '.json')))
  .flatMap((f) => f.lessons)
const correct = new Map(topics.flatMap((l) => l.q.map(([q, a]) => [q, a])))
const browser = wk
  ? await webkit.launch({ executablePath: webkit.executablePath() })
  : await chromium.launch({ executablePath: process.env.CHROMIUM || '/usr/bin/chromium', args: ['--no-sandbox'] })
const errors = []
async function start(width, extra = {}) {
  const page = await browser.newPage({
    viewport: { width, height: width === 320 ? 568 : 812 },
    locale: 'de-DE', timezoneId: 'Europe/Berlin', isMobile: true, hasTouch: true,
    colorScheme: width === 320 ? 'light' : 'dark', reducedMotion: 'reduce', serviceWorkers: 'block',
  })
  page.on('pageerror', (err) => errors.push(err))
  page.setDefaultTimeout(9500)
  await page.clock.install({ time: new Date('2026-10-12T10:00:00+02:00') })
  await page.addInitScript(
    ([key, data]) => localStorage.getItem(key) || localStorage.setItem(key, JSON.stringify(data)),
    [key, { started: true, introduced: true, startAnimation: false, hints: false, ...extra }],
  )
  await page.goto(url)
  const loc = (s) => page.locator(s)
  const text = (s) => page.getByText(s, { exact: true }).filter({ visible: true }).first().click()
  const profile = () => page.evaluate((k) => JSON.parse(localStorage.getItem(k)), key)
  const round = () => page.evaluate((k) => JSON.parse(localStorage.getItem(k)), pending)
  const overview = () => loc('.exam-tools button').first().click()
  const mark = () => loc('.exam-tools button').last().click()
  const grid = loc('.exam-grid button')
  const go = (n) => grid.nth(n - 1).click()
  const next = () => loc('.next').click()
  const pick = async (right = true) => {
    const ans = correct.get(await loc('.session h2').innerText())
    assert(ans)
    const choices = await loc('.choice').allTextContents()
    const n = choices.findIndex((s) => (s.slice(1) === ans) === right)
    assert(n >= 0)
    await loc('.choice').nth(n).click()
  }
  return { page, loc, text, profile, round, overview, mark, grid, go, next, pick }
}

try {
  // Enter confirms the number choice only once, even when held down.
  for (const timed of [false, true]) {
    const { page, loc, text, round } = await start(375, { subjects: ['2-12'], study: true })
    const holdEnter = async () => {
      await page.keyboard.down('Enter')
      await page.keyboard.down('Enter')
      await page.keyboard.up('Enter')
    }
    await text('Schule')
    await text(timed ? 'Probearbeit starten' : 'Jetzt üben')
    const choices = loc('.choice')
    await choices.first().press('Space')
    assert.equal(await choices.first().getAttribute('aria-pressed'), 'true')
    await choices.last().press('Enter')
    assert.equal(await choices.last().getAttribute('aria-pressed'), 'true')
    assert(await choices.last().evaluate((el) => el === document.activeElement))
    const second = choices.nth(1)
    const expected = await second.locator('.choice-text').textContent()
    await page.keyboard.press('2')
    assert.equal(await second.getAttribute('aria-pressed'), 'true')
    await holdEnter()
    if (timed) await loc('.sessionbar b').filter({ hasText: '2 / 5' }).waitFor()
    else await loc('.feedback').waitFor()
    const saved = await round()
    assert.deepEqual(saved.answers, [expected])
    assert.equal(saved.checked, !timed)
    assert.equal(saved.idx, timed ? 1 : 0)
    if (timed) {
      // Enter on the bookmark itself still marks the question. A digit then takes focus back.
      const mark = page.getByRole('button', { name: 'Frage markieren' })
      await mark.focus()
      await holdEnter()
      assert.equal(await mark.getAttribute('aria-pressed'), 'true')
      const third = await choices.last().locator('.choice-text').textContent()
      await page.keyboard.down('3')
      assert(await loc('.session h2').evaluate((el) => el === document.activeElement))
      await page.keyboard.press('Enter')
      await loc('.sessionbar b').filter({ hasText: '3 / 5' }).waitFor()
      // The still-held number must not fill in question 3.
      await page.keyboard.down('3')
      await page.keyboard.up('3')
      assert.equal(await loc('.choice.picked').count(), 0)
      const draft = await round()
      assert.deepEqual(draft.answers, [expected, third])
      assert.deepEqual(draft.flags, [1])
    }
    await page.close()
  }
  // Both questions already have an answer. One double tap should move only once.
  {
    const { page, loc, text, round } = await start(375, { subjects: ['2-12'], study: true })
    await text('Schule')
    await text('Probearbeit starten')
    const next = loc('.timed .next')
    const question = async (n) => assert.equal((await loc('.sessionbar b').innerText()).trim(), n + ' / 5')
    await loc('.choice').first().tap()
    await next.tap()
    await question(2)
    await loc('.choice').last().tap()
    const saved = await round()
    assert.equal(saved.answers.length, 2)
    await loc('.prev-question').tap()
    await question(1)
    await page.clock.pauseAt(new Date('2026-10-12T10:01:00+02:00'))
    await next.tap()
    await question(2)
    assert.equal((await next.innerText()).trim(), 'Weiter')
    const afterFirst = await round()
    assert.deepEqual(afterFirst.answers, saved.answers)
    await page.clock.fastForward(120)
    await next.tap()
    await question(2)
    assert.equal(await loc('.choice.picked .choice-text').textContent(), saved.answers[1])
    assert.deepEqual(await round(), afterFirst)
    await page.clock.fastForward(330)
    await next.tap()
    await question(3)
    assert.equal(await loc('.choice.picked').count(), 0)
    assert.deepEqual((await round()).answers, saved.answers)
    await page.close()
  }
  // A test with gaps. Changing the first answer must not erase the last.
  {
    const { page, loc, text, profile, round, overview, mark, grid, go, next, pick } = await start(320)
    await text('Prüfung')
    await text('Probeprüfung')
    await mark()
    assert.deepEqual((await round()).flags, [0])
    await mark()
    assert.equal(await round(), null)
    await pick(false)
    await mark()
    await next()
    await next()
    await pick()
    await overview()
    assert.equal(await grid.count(), 30)
    assert(await grid.evaluateAll((items) => items.every((b) => {
      const r = b.getBoundingClientRect()
      return r.width >= 44 && r.height >= 44 && r.left >= 0 && r.right <= innerWidth
    })))
    assert.equal(await loc('.exam-grid .filled').count(), 2)
    assert.equal(await loc('.exam-grid svg').count(), 1)
    assert.equal(await loc('.exam-grid [aria-current=step]').textContent(), '3')
    assert.equal(await loc('.feedback, .choice.right, .choice.wrong').count(), 0)
    await go(30)
    await pick()
    const last = await loc('.choice.picked').textContent()
    await next()
    await go(1)
    await pick()
    await mark()
    await overview()
    await go(30)
    assert.equal(await loc('.choice.picked').textContent(), last)
    await loc('.prev-question').click()
    await mark()
    await loc('.sessionbar button').click()
    const timer = page.getByRole('timer')
    assert.match(await loc('.leave-round .eyebrow').innerText(), /29 von 30/i)
    // Read both clocks in the same frame. Two browser round trips can
    // straddle a second boundary even though both use the same countdown.
    const [before, header] = await timer.evaluate(el =>
      [el.innerText, document.querySelector('.sessionbar strong').innerText.trim()])
    assert.equal(before, header)
    // Updating the two clocks cannot change a draft. Do not fetch and
    // validate all 30 questions for every second in the leave dialog.
    await page.evaluate((pending) => {
      const get = Storage.prototype.getItem
      let reads = 0
      Storage.prototype.getItem = function (key) {
        if (key === pending) reads++
        return get.call(this, key)
      }
      window.draftReads = () => {
        Storage.prototype.getItem = get
        return reads
      }
    }, pending)
    await page.clock.fastForward(2000)
    await page.waitForFunction((before) => {
      const current = document.querySelector('.leave-time b').textContent
      return current !== before && current === document.querySelector('.sessionbar strong').textContent.trim()
    }, before)
    assert.equal(await page.evaluate(() => window.draftReads()), 0)
    await text('Später fortsetzen')
    await loc('.activity-pick.resume').waitFor()
    const saved = await round()
    assert.equal(saved.answers.filter(Boolean).length, 3)
    assert.equal(saved.answers[1], null)
    assert.deepEqual(saved.flags, [28])
    await page.clock.fastForward(120000)
    await page.reload()
    await loc('.activity-pick.resume').click()
    assert.equal(await loc('.sessionbar b').innerText(), '29 / 30')
    assert.match(await loc('.sessionbar strong').innerText(), /3[23]:/)
    assert.equal(await loc('.sessionbar progress').getAttribute('value'), '3')
    assert.equal((await round()).end, saved.end)
    await overview()
    assert.equal(await loc('.exam-grid svg').count(), 1)
    await page.keyboard.press('1')
    assert.equal((await round()).answers[28], null)
    await text('Vorzeitig abgeben')
    await text('Weiter bearbeiten')
    assert.equal(await loc('.sessionbar b').innerText(), '2 / 30')
    await overview()
    await text('Vorzeitig abgeben')
    await text('Trotzdem abgeben')
    await loc('.results').waitFor()
    assert.match(await loc('.review-jump').innerText(), /27 unbeantwortet/)
    assert.equal((await profile()).correct, 3)
    assert.equal((await profile()).mistakes.length, 27)
    assert.equal((await profile()).total, 30)
    assert.equal(await round(), null)
    await text('1 Markierung ansehen')
    assert.equal(await loc('.review').count(), 1)
    assert.match(await loc('.review strong').innerText(), /^29\./)
    assert.match(await loc('.review .bad').innerText(), /Keine Antwort/)
    await text('Fehler (27)')
    assert.equal(await loc('.review').count(), 27)
    await text('Alle 30')
    assert.equal(await loc('.review-badge').count(), 1)
    assert(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth))
    await page.close()
  }
  // With every answer selected, marked items can be reviewed and corrected before submission.
  {
    const { page, text, loc, mark, next, pick, profile, round } = await start(375, { subjects: ['2-12'], study: true })
    await text('Schule')
    await text('Probearbeit starten')
    await mark()
    let unsure
    for (let i = 0; i < 5; i++) {
      if (i === 3) {
        unsure = await loc('.session h2').innerText()
        await mark()
      }
      await pick(i > 0)
      await next()
    }
    await text('Zur Markierung 1')
    await pick()
    await mark()
    await next()
    await text('Jetzt auswerten')
    await loc('.results').waitFor()
    assert.equal((await profile()).correct, 5)
    assert.equal((await profile()).total, 5)
    assert.equal(await round(), null)
    const scored = await profile()
    await text('1 Markierung ansehen')
    assert.equal(await loc('.review').count(), 1)
    assert.equal(await loc('.review strong').innerText(), '4. ' + unsure)
    assert.equal(await loc('.review .bad').count(), 0)
    await loc('.review summary').click()
    await loc('.review details[open]').waitFor()
    assert.deepEqual(await profile(), scored)
    await text('1 Frage wiederholen')
    assert.equal(await loc('.session h2').innerText(), unsure)
    await pick()
    await next()
    await loc('.feedback.right').waitFor()
    await next()
    await loc('.results').waitFor()
    assert.equal(await loc('.review-marked').count(), 0)
    assert.equal((await profile()).total, 6)
    await text('Zu meinen Themen')
    await loc('.school-plan').waitFor()
    await page.close()
  }
  // Only actual answers count as practice. Leave both a gap before an answer
  // and a blank tail, then correct just the marked mistake in a new round.
  {
    const subjects = ['2-12', '4-2']
    const { page, loc, text, profile, round, overview, mark, next, pick } = await start(375, { subjects, study: true })
    await text('Schule')
    await text('Probearbeit starten')
    await next()
    await mark()
    await pick(false)
    await next()
    await pick()
    const { ids } = await round()
    await overview()
    await text('Vorzeitig abgeben')
    await text('Trotzdem abgeben')
    await loc('.results').waitFor()
    const scored = await profile()
    assert.match(await loc('.review-jump').innerText(), /8 unbeantwortet/)
    assert.equal(scored.correct, 1)
    assert.equal(scored.total, 10)
    assert.deepEqual(scored.mistakes, ids.filter((id) => id !== ids[2]))
    assert.deepEqual(Object.keys(scored.memo), ids.slice(1, 3))
    await text('1 Markierung ansehen')
    await text('1 Frage wiederholen')
    await pick()
    await next()
    await next()
    await text('Zu meinen Themen')
    await page.reload()
    await text('Schule')
    assert.equal(await loc('.study-progress strong').innerText(), '2 von 10 geübt')
    const corrected = await profile()
    assert.deepEqual(corrected.results[1], scored.results[0])
    assert.deepEqual(corrected.days, { '2026-10-12': 10 })
    assert.deepEqual(corrected.memo, scored.memo)
    assert.deepEqual(corrected.mistakes, ids.filter((id) => !scored.memo[id]))
    await loc('.school-count').getByText('5', { exact: true }).click()
    await text('Jetzt üben')
    await pick()
    const fresh = (await round()).ids
    assert.equal(fresh.length, 5)
    assert(fresh.every((id) => corrected.mistakes.includes(id)))
    await page.close()
  }
  // A legacy save without flags still resumes. A deadline reached in the overview must score exactly once.
  {
    const { page, text, loc, mark, overview, go, pick, profile, round } = await start(390)
    await text('Prüfung')
    await text('Kurztest starten')
    await pick()
    const old = await round()
    delete old.flags
    await page.evaluate(([k, v]) => localStorage.setItem(k, JSON.stringify(v)), [pending, old])
    await page.reload()
    await loc('.activity-pick.resume').click()
    await overview()
    await go(10)
    await pick()
    await mark()
    await overview()
    await text('Vorzeitig abgeben')
    // Standby suspends display ticks, never the deadline. The overview
    // may still be open when the phone wakes up.
    await page.clock.pauseAt(new Date(old.end - 10000))
    const remaining = (time) => loc('.exam-overview .eyebrow').filter({ hasText: time }).waitFor()
    await remaining('0:10')
    await page.evaluate(() => {
      Object.defineProperty(document, 'hidden', { configurable: true, value: true })
      document.dispatchEvent(new Event('visibilitychange'))
    })
    await page.clock.runFor(4500)
    await remaining('0:10')
    await page.evaluate(() => {
      delete document.hidden
      document.dispatchEvent(new Event('visibilitychange'))
    })
    await remaining('0:06')
    await page.clock.runFor(5499)
    await remaining('0:01')
    await page.clock.runFor(1)
    await loc('.results').waitFor()
    assert.equal(await loc('dialog').count(), 0)
    assert.match(await loc('.results h1').innerText(), /Zeit abgelaufen/)
    assert.match(await loc('.review-jump').innerText(), /8 unbeantwortet/)
    assert.equal((await profile()).correct, 2)
    assert.equal((await profile()).results.length, 1)
    assert.equal(await round(), null)
    await page.close()
  }
  // A new oral phase starts a fresh clock without resetting notes.
  {
    const { page, text, loc } = await start(375, { gap: 2 })
    await text('Prüfung')
    await text('Vermögen aufbauen')
    await page.clock.pauseAt(new Date('2026-10-12T10:01:00+02:00'))
    await text('Vorbereitung starten')
    const timer = (text) => loc('dialog .timer').filter({ hasText: text }).waitFor()
    await timer('Vorbereitung · 15:00')
    await loc('dialog textarea').fill('Meine Rückfrage')
    await page.clock.fastForward(900000)
    await timer('Vorbereitung · 0:00')
    await text('Gespräch starten')
    await timer('Gespräch · 30:00')
    await page.clock.runFor(1000)
    await timer('Gespräch · 29:59')
    assert.equal(await loc('dialog textarea').inputValue(), 'Meine Rückfrage')
    await page.close()
  }
  assert.deepEqual(errors, [])
  console.log((wk ? 'WebKit' : 'Chromium') + ' OK · 30/10/5 Fragen, Doppeltipp, Sprünge, Markierungen, Korrektur, Abgabe, alte Spielstände, Frist und Gesprächsphasen')
} finally {
  await browser.close()
}
