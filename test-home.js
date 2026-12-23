import { chromium } from 'playwright-core'
import assert from 'node:assert/strict'
import fs from 'node:fs'

const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM || '/usr/bin/chromium',
  args: ['--no-sandbox'],
})
try {
  const p = await browser.newPage({
    viewport: { width: 375, height: 812 },
    timezoneId: 'Europe/Berlin',
    reducedMotion: 'reduce',
  })
  const errors = []
  p.on('pageerror', (e) => errors.push(e.message))
  p.setDefaultTimeout(7500)
  const loc = (s) => p.locator(s)
  const click = (name) => p.getByText(name, { exact: true }).filter({ visible: true }).first().click()
  const profile = () => p.evaluate(() => JSON.parse(localStorage.getItem('bankly.de.v1')))
  async function restore(changes) {
    await p.evaluate((changes) => {
      const key = 'bankly.de.v1'
      const data = JSON.parse(localStorage.getItem(key))
      localStorage.setItem(key, JSON.stringify({ ...data, ...changes }))
    }, changes)
    await p.reload()
    await loc('.home').waitFor()
  }
  async function fit(width) {
    await p.setViewportSize({ width, height: 812 })
    await p.evaluate(() => document.fonts.ready)
    const out = await p.evaluate(() => {
      const all = [...document.querySelectorAll('.activity-pick')].map((e) => {
        const box = e.getBoundingClientRect()
        const image = e.querySelector('.pick-art > *').getBoundingClientRect()
        return (
          box.width > 120 &&
          box.height > 60 &&
          image.width > 35 &&
          image.height > 35 &&
          image.left >= box.left - 1 &&
          image.right <= box.right + 1 &&
          e.scrollWidth <= e.clientWidth + 1 &&
          e.scrollHeight <= e.clientHeight + 1
        )
      })
      const date = document.querySelector('.home-date span:not([hidden])')
      const bounds = date.getBoundingClientRect().width
        ? date.getBoundingClientRect()
        : date.nextElementSibling.getBoundingClientRect()
      const voice = document.querySelector('.home-voice')?.getBoundingClientRect()
      return [
        document.documentElement.scrollWidth <= innerWidth,
        all.length === 3 && all.every(Boolean),
        !voice || voice.left > bounds.right,
      ]
    })
    assert.deepEqual(out, [true, true, true], 'layout at ' + width + 'px ' + out)
  }
  await p.clock.setFixedTime(new Date('2026-09-10T07:30:00Z'))
  await p.goto(process.env.APP_URL || 'http://127.0.0.1:3000/?lernen')
  await loc('.home').waitFor()
  assert.match(await loc('.hello h1').innerText(), /Guten Morgen/)
  assert.equal(await loc('.mobileNav [aria-current]').textContent(), 'Start')
  assert.equal(await loc('.path').count(), 0)
  assert.match(await loc('.activity-pick.learn').textContent(), /Bedarf & Kontomodelle/)
  assert.match(await loc('.activity-pick.watch').textContent(), /Was kostet das Konto wirklich/)
  const widths = [320, 360, 375, 390, 430, 540, 578, 660, 700, 810, 881, 1024, 1131, 1280, 1440]
  for (const w of widths) await fit(w)
  await loc('.hello button').click()
  await loc('.path').waitFor()
  await loc('aside .brand').click()
  await loc('.goal-today').click()
  await click('15 XP')
  await click('Fertig')
  await loc('.activity-pick.watch').click()
  await loc('.film input').fill('8,00')
  await click('Antwort prüfen')
  await click('Fertig')
  assert.equal((await profile()).clips.konto, true)
  assert.match(await loc('.goal-today').textContent(), /10.*15 XP/)
  assert.match(await loc('.hello p').textContent(), /Noch 5 XP/)
  assert.doesNotMatch(await loc('.activity-pick.watch').textContent(), /Was kostet das Konto wirklich/)
  await loc('.activity-pick.learn').click()
  await loc('dialog').getByText('Bedarf & Kontomodelle', { exact: true }).waitFor()
  await p.keyboard.press('Escape')
  await loc('.activity-pick.game').click()
  await loc('.session, .lauf.menu').waitFor({ timeout: 30000 })
  await p.keyboard.press('Escape')
  if (await loc('.session').count()) await click('Spiel beenden')
  await click('GAP 2')
  await loc('.activity-pick.learn').click()
  assert.match(await loc('dialog .eyebrow').first().textContent(), /Lernfeld 8 · GAP 2/)
  await p.keyboard.press('Escape')
  await loc('.home-links button').first().click()
  assert.equal(await loc('.session progress').getAttribute('max'), '5')
  await loc('.sessionbar button').click()
  await click('Runde abbrechen')
  await loc('.home-links button').nth(1).click()
  await loc('.school-choose').waitFor()
  await click('Start')
  await loc('.home-links button').last().click()
  await p.getByText('Kurztest starten').first().waitFor()
  await click('Start')
  await loc('.home-pass').click()
  await loc('.season-banner').waitFor()
  await click('Start')
  await p.emulateMedia({ colorScheme: 'dark' })
  const days = { '2026-06-22': 530, '2026-09-10': 25, '2026-09-09': 10, '2026-09-08': 18 }
  const worn = { scene: '2026-06-4', avatar: '2026-06-3', title: '2026-06-1', trail: '2026-09-7' }
  await restore({
    days,
    worn,
    date: '2026-09-12',
    done: { '8-0': 4 },
    mistakes: ['8-0-0', '2-0-1'],
    subjects: ['2-2', '3-0'],
  })
  await loc('.welcome-land.landscape-night').waitFor()
  assert.equal(await loc('.welcome-stars svg').count(), 6)
  assert.match(await loc('.home-links').textContent(), /2 Themen gewählt.*Noch 2 Tage/)
  assert.match(await loc('.home-pass').textContent(), /Stufe 2.*63 \/ 120/)
  assert.match(await loc('.goal-today').textContent(), /Tagesziel erreicht/)
  assert.match(await loc('.week').textContent(), /3 Tage in Folge/)
  assert.match(await loc('.activity-pick.learn').textContent(), /Aktien und Kennzahlen/)
  assert.match(await loc('.activity-pick.review').textContent(), /1 offene Frage/)
  for (const w of widths) await fit(w)
  await loc('.activity-pick.review').click()
  const [prompt, answer] = JSON.parse(fs.readFileSync('src/late.json')).find((f) => f.lf === 8).lessons[0]
    .q[0]
  assert.equal(await loc('.session h2').textContent(), prompt)
  await loc('.choice').filter({ hasText: answer }).click()
  await click('Prüfen')
  await loc('.next').click()
  await click('Fertig')
  assert.deepEqual((await profile()).mistakes, ['2-0-1'])
  await loc('.activity-pick.game').waitFor()
  await click('GAP 1')
  await loc('.activity-pick.review').waitFor()
  await fit(375)
  await loc('.week .iconbtn').click()
  await p.getByText('Lernfortschritt', { exact: true }).waitFor()
  await loc('.brand.compact').click()
  await loc('.home').waitFor()
  await restore({ hints: false, worn: { ...worn, scene: '2026-06-2' } })
  await loc('.landscape-day').waitFor()
  assert.equal(await loc('.home-voice').count(), 0)
  assert.deepEqual(errors, [])
  console.log(
    'Startseite OK: 15 Breiten, hell/dunkel, Tagesziel, GAP-Wechsel, Video, Lernspiel, Lektion, Schnellzugriffe, Fehlerkorrektur, Saisonpass, Tag/Nacht und Sternenspur',
  )
} finally {
  await browser.close()
}
