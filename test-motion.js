import assert from 'node:assert/strict'
import fs from 'node:fs'
import { chromium, webkit } from 'playwright-core'

const url = process.env.APP_URL || 'http://127.0.0.1:3000/?lernen'
// Also runnable with an installed Playwright WebKit via node test-motion.js --webkit.
const browser = process.argv.includes('--webkit')
  ? await webkit.launch({ executablePath: webkit.executablePath() })
  : await chromium.launch({
      executablePath: process.env.CHROMIUM || '/usr/bin/chromium',
      args: ['--no-sandbox'],
    })
const errors = []
const answers = new Map(
  JSON.parse(fs.readFileSync('src/early.json'))
    .find((f) => f.lf === 2)
    .lessons[0].q.map(([q, a]) => [q, a]),
)
async function open(width, colorScheme, reducedMotion = 'no-preference') {
  const p = await browser.newPage({
    viewport: { width, height: width < 400 ? 724 : 850 },
    isMobile: width < 400,
    hasTouch: width < 400,
    colorScheme,
    reducedMotion,
  })
  p.setDefaultTimeout(9000)
  p.on('pageerror', (err) => errors.push(err.message))
  await p.addInitScript(() => {
    window.effects = []
    document.addEventListener('animationstart', (e) => window.effects.push(e.animationName))
    const today = new Date().toLocaleDateString('sv')
    localStorage.setItem(
      'bankly.de.v1',
      JSON.stringify({
        started: true,
        introduced: true,
        hints: false,
        startAnimation: false,
        days: { [today]: 5 },
      }),
    )
  })
  await p.goto(url)
  await p.locator('.home').waitFor()
  await p.evaluate(() => document.fonts.ready)
  return p
}
const seen = (p, name) => p.waitForFunction((name) => window.effects.includes(name), name)
const fit = async (p) => assert(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth))
const profile = (p) => p.evaluate(() => JSON.parse(localStorage.getItem('bankly.de.v1')))

async function explore(width, theme) {
  const p = await open(width, theme)
  const nav = p.locator(width < 400 ? '.mobileNav' : 'aside nav')
  const initial = await profile(p)
  await p.locator('.fino-whole').waitFor()
  assert.equal((await p.locator('.fino-whole').textContent()).trim(), '')
  const fox = await p.locator('.fino-live').boundingBox()
  const x = fox.x + fox.width / 2,
    y = fox.y + fox.height / 2
  if (width < 400) {
    await p.touchscreen.tap(x, y)
    await seen(p, 'fino-spark')
    await p.evaluate(() => scrollTo(0, 170))
    await p.waitForFunction(
      () => parseFloat(document.querySelector('.welcome-land').style.getPropertyValue('--pan')) > 0,
    )
    await p.evaluate(() => scrollTo(0, 9999))
    await seen(p, 'bankly-lift')
    await p.locator('.home-pass.arrived').waitFor()
    await p.locator('.home-pass').tap()
  } else {
    await p.mouse.move(x, y)
    await p.waitForFunction(
      () => getComputedStyle(document.querySelector('.fino-look')).transform !== 'matrix(1, 0, 0, 1, 0, 0)',
    )
    await p.locator('.metrics').click()
  }
  await p.locator('.season-banner .crest').waitFor()
  await seen(p, 'shield-sweep')
  await nav.getByText('Lernfelder').click()
  await p.locator('.library-art .reader.ready').waitFor()
  await p.locator('.library-art').click()
  await p.locator('.library-art .reader.glad').waitFor()
  const first = p.locator('.catalog .fieldrow').first()
  await first.click()
  await seen(p, 'subject-balance')
  await first.click()
  await p.locator('.field').last().scrollIntoViewIfNeeded()
  await p.locator('.field.arrived').first().waitFor()
  await p.locator('.fieldrow').last().click()
  await p.locator('.drawer').waitFor()
  await nav.getByText('Lernpfad').click()
  await p.locator('svg.trail').waitFor()
  await p.waitForFunction(() => !document.querySelector('main').getAnimations().length)
  // The light follows the curve in either direction and never covers a label.
  for (const step of [6, 3]) {
    const position = await p.evaluate(async (step) => {
      const trail = document.querySelector('svg.trail')
      const light = document.querySelector('.path-light')
      const stops = [...document.querySelectorAll('.step')]
      scrollBy(0, trail.getBoundingClientRect().top + (step + 0.5) * 128 - innerHeight * 0.48)
      // Measure the first lit frame, even when the browser draws at a low frame rate.
      const start = performance.now()
      while (!light.classList.contains('moving') && performance.now() - start < 3000) {
        await new Promise(requestAnimationFrame)
      }
      const r = light.firstElementChild.getBoundingClientRect()
      const mid = (el) => el.getBoundingClientRect().left + el.offsetWidth / 2
      return {
        lit: light.classList.contains('moving'),
        dx: Math.abs(r.x + r.width / 2 - (mid(stops[step]) + mid(stops[step + 1])) / 2),
        dy: Math.abs(r.y + r.height / 2 - innerHeight * 0.48),
        through: getComputedStyle(light).pointerEvents,
      }
    }, step)
    assert(position.lit && position.dy < 5 && position.dx < 20, JSON.stringify(position))
    assert.equal(position.through, 'none')
    await p.locator('.path-light:not(.moving)').waitFor({ state: 'attached' })
  }
  await fit(p)
  assert.deepEqual((await profile(p)).days, initial.days)
  await p.emulateMedia({ reducedMotion: 'reduce' })
  await p.evaluate(() => scrollTo(0, 0))
  await p.locator('.fino-whole').waitFor({ state: 'detached' })
  assert.equal(await p.evaluate(() => document.getAnimations().length), 0)
  await p.emulateMedia({ reducedMotion: 'no-preference' })
  await p.locator('.fino-whole').waitFor()
  assert.equal(await nav.locator('[aria-current]').evaluate((b) => b.style.getPropertyValue('--glide')), '')
  await p.close()
}

async function attempt(p, correct) {
  await p.locator('.activity-pick.learn').click()
  await p.locator('dialog .primary').click()
  for (let i = 0; i < 5; i++) {
    const answer = answers.get(await p.locator('.session h2').innerText())
    assert(answer)
    const choices = p.locator('.choice').filter(correct ? { hasText: answer } : { hasNotText: answer })
    await choices.first().click()
    await p.locator('.next').click()
    await p.locator(correct ? '.feedback.right' : '.feedback.wrong').waitFor()
    await p.locator('.next').click()
  }
}
async function noReward() {
  const p = await open(390, 'dark')
  await attempt(p, false)
  await p.locator('.day-goal').waitFor()
  assert.equal(await p.locator('.xp-flight, .unlocked-prize, .day-goal.gained').count(), 0)
  assert.equal(await p.locator('.day-goal small').textContent(), '5 / 30')
  assert.deepEqual(Object.values((await profile(p)).days), [5])
  await p.getByRole('button', { name: 'Zum Lernpfad' }).click()
  await p.locator('.step.now').waitFor()
  assert.equal(await p.locator('.step.new-stop, .step.done').count(), 0)
  const effects = await p.evaluate(() => window.effects)
  for (const effect of ['score-sparks', 'goal-count', 'new-stop']) assert(!effects.includes(effect), effect)
  await p.close()
}
async function lesson(reduce) {
  const p = await open(reduce ? 320 : 390, reduce ? 'dark' : 'light', reduce ? 'reduce' : 'no-preference')
  await attempt(p, true)
  await p.locator('.day-goal.reached').waitFor()
  await p.locator('.unlocked-prize').waitFor()
  await p.locator('.cheer .costumed').waitFor()
  assert.deepEqual(Object.values((await profile(p)).days), [30])
  if (reduce) {
    assert.equal(await p.locator('.icon-tile .goal-counting').isVisible(), false)
    assert.deepEqual(await p.evaluate(() => window.effects), [])
  } else {
    for (const effect of ['draw-check', 'score-sparks', 'collect-bolt', 'goal-count', 'counted-in', 'unlock-sheen']) {
      await seen(p, effect)
    }
  }
  await p.waitForFunction(() => !document.querySelector('.day-goal').getAnimations({ subtree: true }).length)
  const check = p.locator('.day-goal .icon-tile > svg')
  assert.equal(await check.evaluate((icon) => getComputedStyle(icon).opacity), '1')
  const score = p.locator('.day-goal small')
  assert.equal(await score.textContent(), '30 / 30')
  assert(
    await score.evaluate((s) => {
      const r = document.createRange()
      r.selectNodeContents(s.querySelector('.xp-reel > span').lastChild)
      const box = r.getBoundingClientRect()
      const dial = s.querySelector('.xp-reel').getBoundingClientRect()
      return Math.abs(box.top + box.height / 2 - dial.top - dial.height / 2) < 3
    }),
    'Final score must be visible',
  )
  await fit(p)
  await p.locator('.unlock-actions button').click()
  await p.locator('.unlock-actions button[aria-pressed=true]').waitFor()
  assert.match((await profile(p)).worn.avatar, /-0$/)
  assert.deepEqual(Object.values((await profile(p)).days), [30])
  if (reduce) {
    await p.locator('.unlocked-prize').click()
  } else {
    await p.getByRole('button', { name: 'Zum Lernpfad' }).click()
    await p.locator('.fino-nod .fino-gear').waitFor()
    await seen(p, 'new-stop')
    await p.locator('.step.now:not(.new-stop)').waitFor()
    assert(await p.locator('.step.now').evaluate((el) => el === document.activeElement))
    assert.equal(
      await p.locator('.path-light').evaluate((el) => el.getAnimations({ subtree: true }).length),
      0,
    )
    await p.locator('.metrics').click()
  }
  await p.locator('.prizes .obtained').first().waitFor()
  assert.equal(await p.locator('.prizes .wear[aria-pressed=true]').count(), 1)
  assert.deepEqual(Object.values((await profile(p)).days), [30])
  await p.close()
}
async function film() {
  const p = await open(390, 'dark')
  await p.locator('.activity-pick.watch').click()
  const input = p.locator('.film input')
  await input.fill('80')
  await input.press('Enter')
  await p.locator('#film-feedback.bad').waitFor()
  assert.equal(await p.locator('[data-earned]').count(), 0)
  await p.getByText('Eingabe ändern').click()
  await input.fill('8,00')
  await input.press('Enter')
  await seen(p, 'score-sparks')
  await p.getByText('Noch einmal üben').click()
  await input.fill('8')
  await input.press('Enter')
  await p.getByText('Wiederholung · Ohne XP').waitFor()
  assert.equal(await p.locator('[data-earned]').count(), 0)
  assert.deepEqual(Object.values((await profile(p)).days), [15])
  await p.close()
}
try {
  await explore(390, 'light')
  await explore(1300, 'dark')
  await lesson(false)
  await lesson(true)
  await noReward()
  await film()
  assert.deepEqual(errors, [])
  console.log(
    'Bewegung OK: Touch, Maus, Scrollen in beide Richtungen, Dunkelmodus, reduzierte Bewegung, XP und Freischaltung',
  )
} finally {
  await browser.close()
}
