import { chromium, webkit } from 'playwright-core'
import assert from 'node:assert/strict'

const url = process.env.APP_URL || 'http://127.0.0.1:3000/?lernen'
const browser = process.argv.includes('--webkit')
  ? await webkit.launch({ executablePath: webkit.executablePath() })
  : await chromium.launch({
      executablePath: process.env.CHROMIUM || '/usr/bin/chromium',
      args: ['--no-sandbox'],
    })
const errors = []

// Before there is a worker or a cached release, the entry or one of its
// imported modules can fail. The HTML must still offer a usable way back.
async function firstVisit(offline) {
  const page = await browser.newPage({
    viewport: { width: 320, height: 568 }, isMobile: true, hasTouch: true,
    serviceWorkers: 'block', reducedMotion: 'reduce', colorScheme: offline ? 'dark' : 'light',
  })
  page.setDefaultTimeout(9500)
  await page.addInitScript(() => {
    const key = 'bankly.de.v1'
    if (!localStorage.getItem(key)) localStorage.setItem(key, JSON.stringify({
      started: true, introduced: true, startAnimation: false, days: { '2026-03-07': 65 },
    }))
  })
  const held = Promise.withResolvers()
  await page.clock.install()
  const asset = offline ? '**/assets/lessons-*.js' : '**/assets/index-*.js'
  await page.route(asset, async (route) => {
    if (offline) return route.abort('failed')
    await held.promise
    return route.continue()
  })
  await page.goto(url, { waitUntil: 'commit' })
  const start = page.locator('#bankly-start')
  const retry = start.getByRole('button', { name: 'Neu laden' })
  if (offline) {
    await start.getByText('Bankly konnte nicht starten.', { exact: false }).waitFor()
    assert.equal((await retry.boundingBox()).height >= 44, true)
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true)
    await page.unroute(asset)
    await retry.focus()
    await page.keyboard.press('Enter')
  } else {
    await start.getByText('Bankly lädt …').waitFor()
    assert.equal(await retry.count(), 0)
    await page.clock.fastForward(11000)
    await retry.waitFor()
    held.resolve()
  }
  await page.locator('.home').waitFor()
  assert.equal(await start.count(), 0)
  assert.equal(await page.evaluate(() => JSON.parse(localStorage.getItem('bankly.de.v1')).days['2026-03-07']), 65)
  await page.close()
}

// Inspect the actual CSS motion at fixed times, independent of the test
// machine's frame rate. The uninterrupted playback is checked separately.
async function checkDock(width, height, target, colorScheme, guest = false) {
  const resize = target.startsWith('aside')
  const viewport = resize ? { width: 375, height: 812 } : { width, height }
  const page = await browser.newPage({ viewport, reducedMotion: 'no-preference', colorScheme })
  page.on('pageerror', (error) => errors.push(error.message))
  page.setDefaultTimeout(7500)
  await page.clock.install({ time: new Date('2026-03-01T10:00:00Z') })
  await page.clock.pauseAt(new Date('2026-03-01T10:00:01Z'))
  await page.goto(guest ? new URL('/', url).href : url, { waitUntil: 'domcontentloaded' })
  const dialog = page.locator('.bankly-launch[open]')
  await dialog.waitFor()
  await page.evaluate(async () => {
    window.effects = document.getAnimations()
    for (const effect of window.effects) effect.pause()
    await document.fonts.ready
  })
  if (resize) {
    assert.equal(await dialog.getAttribute('data-dock'), 'word')
    await page.setViewportSize({ width, height })
    await page.locator('.bankly-launch[data-dock="mark"]').waitFor()
  }
  const frame = (ms) =>
    page.evaluate(({ ms, target }) => {
      for (const effect of window.effects) effect.currentTime = ms
      const rect = (selector) => document.querySelector(selector).getBoundingClientRect()
      const center = (r) => [r.x + r.width / 2, r.y + r.height / 2, r.width]
      const logo = document.querySelector('.brand-flight img')
      const face = rect('.brand-face')
      return {
        coverTop: rect('.brand-crest').top,
        skyTop: rect('.brand-sky').top,
        coin: center(face),
        rim: rect('.brand-edge').right - face.right,
        gap: rect('.brand-glyph span').left - logo.getBoundingClientRect().right,
        trail: rect('.brand-trail').top,
        logo: center(logo.getBoundingClientRect()),
        target: center(rect(target)),
        dock: document.querySelector('.bankly-launch').dataset.dock,
        markOpacity: Number(getComputedStyle(logo.parentElement).opacity),
        fox: getComputedStyle(document.querySelector('.welcome-fox')).transform,
        grid: getComputedStyle(document.querySelector('.home-grid, .landing-grid')).opacity,
      }
    }, { ms, target })
  assert((await frame(55)).rim > 1, 'The tilted coin must have a visible edge, including in WebKit')
  const handoff = await frame(420)
  // The bank relief occupies 110 of the 200 units in launch-coin.svg.
  const [x, y, diameter] = handoff.coin
  assert(diameter > 0 && [x, y, diameter * 0.55].every((v, i) => Math.abs(v - handoff.logo[i]) < 1),
    'The bank must leave the coin without a second outline')
  for (const ms of [620, 1200, 1740]) {
    assert((await frame(ms)).gap >= 0, 'The moving logo must keep clear of the B at ' + ms + 'ms')
  }
  const start = await frame(1890)
  assert.equal(start.skyTop, 0)
  assert(Math.abs(start.logo[0] - width / 2) < 1 && Math.abs(start.logo[1] - height / 2) < 1)
  const flight = await frame(2110)
  assert(Math.abs(flight.trail - flight.logo[1]) < 1, 'The light trail must follow the emblem')
  const reveal = await frame(2290)
  assert(reveal.coverTop > 0 && reveal.skyTop < height, 'The wave must expose part of the page during the flight')
  assert(reveal.logo[1] < start.logo[1] && reveal.logo[1] > reveal.target[1])
  assert.notEqual(reveal.fox, 'none')
  const end = await frame(2450)
  if (target.endsWith('img')) {
    assert.equal(end.dock, 'mark')
    assert(end.logo.every((value, i) => Math.abs(value - end.target[i]) < 1), 'Logo lands on the real icon')
  } else {
    assert.equal(end.dock, 'word')
    assert.equal(end.markOpacity, 0, 'No icon over the B on narrow phones')
  }
  const settled = await frame(2660)
  assert(settled.coverTop >= height - 1)
  assert.equal(settled.grid, '1')
  assert.equal(settled.fox, 'none')
  // Both a mid-play preference change and a lost animationend must release the page.
  if (resize) await page.emulateMedia({ reducedMotion: 'reduce' })
  else await page.clock.fastForward(3200)
  await dialog.waitFor({ state: 'detached' })
  assert.equal(await page.locator('html.launching').count(), 0)
  await page.close()
}
try {
  await firstVisit(true)
  await firstVisit(false)
  const page = await browser.newPage({
    viewport: { width: 375, height: 812 },
    reducedMotion: 'no-preference',
    colorScheme: 'light',
  })
  page.on('pageerror', (error) => errors.push(error.message))
  page.setDefaultTimeout(7500)
  await page.addInitScript(() => {
    window.transitions = []
    document.addEventListener('animationstart', (e) => {
      window.transitions.push(e.animationName)
      if (e.animationName === 'home-fox') {
        window.revealColor = document.querySelector('meta[name="theme-color"]').content
      }
    })
  })
  const dialog = page.locator('.bankly-launch[open]')
  const speaker = page.locator('.fino-voice')
  const theme = () => page.locator('meta[name="theme-color"]').getAttribute('content')
  const preference = page.getByLabel('Startanimation anzeigen')
  const replay = page.getByRole('button', { name: 'Startanimation ansehen' })
  const menu = page.locator('.mobileNav')
  const profile = page.locator('.profile').first()
  await page.goto(url, { waitUntil: 'domcontentloaded' })
  await dialog.waitFor()
  assert.equal(await theme(), '#081424')
  assert.equal(await dialog.locator('.brand-lockup').textContent(), 'Bankly')
  const timing = await dialog
    .locator('.brand-glyph')
    .evaluateAll((nodes) =>
      nodes.map((node) => node.getAnimations({ subtree: true }).map((anim) => anim.effect.getTiming().delay)),
    )
  assert.equal(timing.length, 6)
  for (let i = 1; i < timing.length; i++) {
    assert(timing[i][0] > timing[i - 1][0], 'Letters must enter left to right')
    assert(timing[i][1] < timing[i - 1][1], 'Letters must exit right to left')
  }
  // iPhones show only the last of several animations on one element. The word stood there from the start because of that.
  const doubled = await dialog.evaluate((node) => {
    const targets = node.getAnimations({ subtree: true }).map((anim) => anim.effect.target)
    return targets.filter((t, i) => targets.indexOf(t) !== i).map((t) => t.className || t.parentNode.className)
  })
  assert.deepEqual(doubled, [], 'Only one animation for each element of the launch')
  // Everything that moves behind the launch costs it pictures, and the letters would pop up all at once.
  assert.equal(
    await page.evaluate(() => document.querySelector('.riverside').getAnimations({ subtree: true }).length),
    0,
    'Nothing may move behind the launch',
  )
  assert.equal(await page.locator('.fino-whole').count(), 0, 'The parts of Fino load after the launch')
  await dialog.waitFor({ state: 'detached', timeout: 3650 })
  const played = await page.evaluate(() => window.transitions)
  assert.equal(await page.evaluate(() => window.revealColor), '#ffffff', 'The status bar follows the wave')
  for (const animation of ['brand-up', 'brand-uncover', 'brand-arrive', 'home-fox', 'home-hello', 'home-bar']) {
    assert(played.includes(animation), animation + ' missing')
  }
  await page.locator('.welcome-land .fino-whole').waitFor()
  assert(
    await page.evaluate(() => document.querySelector('.welcome-land').getAnimations({ subtree: true }).length > 10),
    'The banner moves after the launch',
  )
  assert.equal(await theme(), '#ffffff')
  assert.equal(await speaker.textContent(), 'Hi, ich bin Fino!')
  assert(await page.locator('.speech audio').evaluate((audio) => audio.paused && audio.currentTime === 0))
  await speaker.click()
  await page.waitForFunction(() => document.querySelector('.speech audio')?.currentTime > 0.05)
  assert.equal(await speaker.getAttribute('aria-pressed'), 'true')
  await speaker.click()
  assert(await page.locator('.speech audio').evaluate((audio) => audio.paused))
  await page.locator('.close-tip').click()
  await menu.getByText('Lernpfad').click()
  await page.getByLabel('Einführung überspringen').click()
  await page.evaluate(() => (window.transitions.length = 0))
  await menu.getByText('Lernfelder').click()
  await page.waitForFunction(() => window.transitions.includes('page-in'))
  assert.equal(await dialog.count(), 0)
  await profile.click()
  await preference.uncheck()
  await page.reload()
  await profile.waitFor()
  assert.equal(await dialog.count(), 0)
  assert.equal(await speaker.textContent(), 'Willkommen zurück!')
  await menu.getByText('Lernfelder').click()
  await menu.getByText('Lernpfad').click()
  await page.locator('.speech strong').waitFor()
  assert.equal(await speaker.count(), 0, 'Greetings only on launch after introduction')
  await profile.click()
  assert.equal(await preference.isChecked(), false)
  await replay.click()
  await dialog.waitFor()
  await page.keyboard.press('Escape')
  await dialog.waitFor({ state: 'detached' })
  assert.equal(await preference.isChecked(), false)
  await preference.check()
  await page.emulateMedia({ reducedMotion: 'reduce', colorScheme: 'dark' })
  await page.reload()
  await profile.waitFor()
  assert.equal(await dialog.count(), 0)
  assert.equal(await theme(), '#0f1929')
  assert.equal(
    await page.locator('main.page-enter').evaluate((node) => getComputedStyle(node).animationName),
    'none',
  )
  await profile.click()
  await replay.click()
  await dialog.waitFor()
  assert.equal(await dialog.evaluate(el => el.getAnimations({ subtree: true }).length), 0)
  assert.equal(await dialog.locator('.brand-mint, .brand-trail, .brand-streak').evaluateAll(nodes =>
    nodes.every(el => getComputedStyle(el).display === 'none')), true, 'Reduced motion replay shows only the wordmark')
  await page.keyboard.press('Escape')
  await dialog.waitFor({ state: 'detached' })
  assert(await replay.evaluate(button => button === document.activeElement))
  await page.setViewportSize({ width: 1366, height: 840 })
  await page.emulateMedia({ reducedMotion: 'no-preference', colorScheme: 'dark' })
  await page.reload({ waitUntil: 'domcontentloaded' })
  await dialog.waitFor()
  await dialog.locator('.skip-launch').click()
  await dialog.waitFor({ state: 'detached' })
  assert.equal(await theme(), '#0f1929')
  await page.close()
  await checkDock(320, 650, 'header .brand', 'dark')
  await checkDock(390, 844, 'header .brand img', 'light')
  await checkDock(1366, 840, 'aside .brand img', 'dark')
  await checkDock(412, 915, '.landing-top .brand img', 'light', true)
  assert.deepEqual(errors, [])
  console.log(
    'Erststart mit Netzausfall, erneuter Versuch, langsamer Start, Startanimation, Logoübergang auf Handy, Desktop und Willkommensseite, Abbruch, Finos Stimme und reduzierte Bewegung OK',
  )
} finally {
  await browser.close()
}
