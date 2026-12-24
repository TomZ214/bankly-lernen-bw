import { chromium } from 'playwright-core'
import assert from 'node:assert/strict'

const url = process.env.APP_URL || 'http://127.0.0.1:3000/?lernen'
const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM || '/usr/bin/chromium',
  args: ['--no-sandbox'],
})
try {
  const page = await browser.newPage({
    viewport: { width: 375, height: 812 },
    reducedMotion: 'no-preference',
    colorScheme: 'light',
  })
  const errors = []
  page.on('pageerror', (error) => errors.push(error.message))
  page.setDefaultTimeout(7500)
  await page.addInitScript(() => {
    window.transitions = []
    document.addEventListener('animationstart', (e) => window.transitions.push(e.animationName))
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
  assert(await page.evaluate(() => window.transitions.includes('brand-fade')))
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
  await page.setViewportSize({ width: 1366, height: 840 })
  await page.emulateMedia({ reducedMotion: 'no-preference', colorScheme: 'dark' })
  await page.reload({ waitUntil: 'domcontentloaded' })
  await dialog.waitFor()
  await dialog.locator('.skip-launch').click()
  await dialog.waitFor({ state: 'detached' })
  assert.equal(await theme(), '#0f1929')
  assert.deepEqual(errors, [])
  console.log(
    'Startanimation, umgekehrte Welle, Seitenwechsel, Finos Stimme, Einstellungen und reduzierte Bewegung OK',
  )
} finally {
  await browser.close()
}
