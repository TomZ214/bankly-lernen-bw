import { chromium } from 'playwright-core'
import assert from 'node:assert/strict'
import fs from 'node:fs'

const url = process.env.APP_URL || 'http://127.0.0.1:3000/?lernen'
const films = JSON.parse(fs.readFileSync('src/films.json'))
const b = await chromium.launch({
  executablePath: process.env.CHROMIUM || '/usr/bin/chromium',
  args: ['--no-sandbox'],
})
try {
  const p = await b.newPage({ viewport: { width: 375, height: 835 }, reducedMotion: 'reduce' })
  p.setDefaultTimeout(7500)
  const errors = []
  p.on('pageerror', (e) => errors.push(e.message))
  const loc = (s) => p.locator(s)
  const text = (s) => p.getByText(s, { exact: true }).filter({ visible: true }).first().click()
  await p.goto(url)
  await text('Lernpfad')
  await loc('.clip-step').first().waitFor()
  if (process.env.GAME_SHOTS) await p.screenshot({ path: process.env.GAME_SHOTS + '/path.png' })
  const clip = loc('[data-clip=konto]')
  await clip.click()
  await loc('.film input').fill('8')
  await text('Antwort prüfen')
  await text('Zur Lektion')
  await loc('dialog').getByText('Bedarf & Kontomodelle').waitFor()
  await text('Lernzettel lesen')
  await loc('dialog .selfcheck').waitFor()
  await p.keyboard.press('Escape')
  await loc('dialog').getByText('Bedarf & Kontomodelle').waitFor()
  await loc('dialog').getByText('Lektion starten', { exact: true }).waitFor()
  await p.keyboard.press('Escape')
  await loc('dialog').waitFor({ state: 'detached' })
  assert.match(await clip.textContent(), /Gelöst/)
  assert.match(await loc('.step.now').textContent(), /Bedarf/)
  // Later lessons are available, even before unlocking Fino Run.
  const later = loc('.step.later').first()
  assert.match(await later.getAttribute('aria-label'), /direkt üben/i)
  const title = await later.locator('strong').textContent()
  await later.click()
  await text('Lernzettel lesen')
  await text('Zurück zur Lektion')
  assert.equal(await loc('dialog h2').textContent(), title)
  await text('Lernzettel lesen')
  await text('Profi-Fall ausprobieren')
  await loc('dialog input').waitFor()
  await p.goBack()
  await loc('dialog').getByText('Direkt üben', { exact: true }).waitFor()
  assert.equal(await loc('dialog h2').textContent(), title)
  await loc('dialog .x').click()
  await loc('dialog').waitFor({ state: 'detached' })
  await loc('.learn-link').first().click()
  await loc('dialog .selfcheck').waitFor()
  await p.keyboard.press('Escape')
  await loc('dialog').waitFor({ state: 'detached' })
  const cash = loc('[data-clip=kasse]')
  await p.emulateMedia({ colorScheme: 'dark' })
  await cash.click()
  await loc('.film input').fill('-11,50')
  await text('Antwort prüfen')
  assert.match(await loc('#film-feedback').textContent(), /ohne Minuszeichen/)
  await text('Eingabe ändern')
  await loc('.film input').fill('11,50 €')
  await text('Antwort prüfen')
  assert.match(await loc('#film-feedback').textContent(), /Richtig!.*\+10 XP/)
  await text('Noch einmal üben')
  await loc('.film input').fill('11.50')
  await text('Antwort prüfen')
  assert.match(await loc('#film-feedback').textContent(), /Wiederholung · Ohne XP/)
  await text('Zur Lektion')
  await loc('dialog').getByText('Kassensturz in der Filiale', { exact: true }).waitFor()
  await p.keyboard.press('Escape')
  await loc('dialog').waitFor({ state: 'detached' })
  assert.match(await cash.textContent(), /Gelöst/)
  assert.match(await clip.textContent(), /Gelöst/)
  const dispo = loc('[data-clip=dispo]')
  await dispo.click()
  const input = loc('.film input')
  await input.fill('24')
  await input.press('Enter')
  assert.match(await loc('#film-feedback').textContent(), /zu hoch.*doppelt verzinst/)
  await text('Eingabe ändern')
  await p.waitForFunction(() => document.activeElement === document.querySelector('.film input'))
  await p.keyboard.type('20,25')
  await input.press('Enter')
  assert.match(await loc('#film-feedback').textContent(), /Richtig!.*\+10 XP/)
  await text('Zur Lektion')
  await loc('dialog').getByText('Rechnungsabschluss mit Wertstellung', { exact: true }).waitFor()
  await p.keyboard.press('Escape')
  await loc('dialog').waitFor({ state: 'detached' })
  assert.match(await dispo.textContent(), /Gelöst/)
  await p.emulateMedia({ colorScheme: 'light' })
  const covered = new Set()
  for (const lf of [1, 2, 3, 4, 5, 'A', 6, 7, 8, 9, 10, 11, 12, 13, 'B', 'W']) {
    const gap = lf <= 5 || lf === 'A' ? 1 : 2
    await p.evaluate(
      ({ lf, gap }) => {
        const storage = 'bankly.de.v1'
        const d = JSON.parse(localStorage.getItem(storage))
        d.gap = gap
        d.view[gap] = lf
        d.introduced = true
        localStorage.setItem(storage, JSON.stringify(d))
      },
      { lf, gap },
    )
    await p.reload()
    await text('Lernpfad')
    await loc('.step.now').waitFor()
    const example = {
      2: ['karte', '510', /zu hoch.*Schadenersatz/, '460,00', 'Kartenmissbrauch & Phishing'],
      4: ['schutz', '200.000', /zu hoch.*Spielraum/, '188.000,00', 'Einlagensicherung im Ernstfall'],
      7: ['miete', '5.130', /zu hoch.*Kaution/, '4.410,00', 'Periodengerechte Abgrenzung'],
      9: ['abruf', '525', /zu niedrig.*Juni stimmt/, '825,00', 'Baufortschritt und Abrufkosten'],
    }[lf]
    if (example) {
      await p.setViewportSize({ width: 320, height: 700 })
      await p.emulateMedia({ colorScheme: 'dark' })
      const [key, wrong, hint, right, lesson] = example
      const station = loc('[data-clip=' + key + ']')
      await station.click()
      await input.fill(wrong)
      await input.press('Enter')
      assert.match(await loc('#film-feedback').textContent(), hint)
      await text('Eingabe ändern')
      await p.waitForFunction(() => document.activeElement === document.querySelector('.film input'))
      await p.keyboard.type(right)
      await input.press('Enter')
      assert.match(await loc('#film-feedback').textContent(), /Richtig!.*\+10 XP/)
      await text('Zur Lektion')
      await loc('dialog').getByText(lesson, { exact: true }).waitFor()
      await p.keyboard.press('Escape')
      await loc('dialog').waitFor({ state: 'detached' })
      assert.match(await station.textContent(), /Gelöst/)
      await p.emulateMedia({ colorScheme: 'light' })
    }
    const ids = await loc('.clip-step').evaluateAll((nodes) => nodes.map((el) => el.dataset.clip))
    assert.equal(new Set(ids).size, ids.length)
    assert(ids.length > 0)
    for (const id of ids) {
      covered.add(id)
      assert(films[id].lessons.some((l) => l.startsWith(lf + '-')))
    }
    for (const width of [320, 390, 540, 810, 1440]) {
      await p.setViewportSize({ width, height: 800 })
      const overflow = await p.evaluate(() => {
        const path = document.querySelector('.path').getBoundingClientRect()
        return Array.from(document.querySelectorAll('.path .caption'))
          .filter((n) => {
            const r = n.getBoundingClientRect()
            return r.right > path.right + 10 || r.left < path.left - 10
          })
          .map((n) => n.textContent)
      })
      assert.deepEqual(overflow, [], lf + ' at ' + width + 'px ' + overflow.join(' | '))
    }
  }
  assert.equal(covered.size, Object.keys(films).length)
  await loc('.clip-step').last().click()
  await loc('[aria-label="Video schließen"]').click()
  await loc('.clip-step').last().waitFor()
  assert(
    await loc('.clip-step')
      .last()
      .evaluate((n) => n === document.activeElement && n.getBoundingClientRect().top < innerHeight),
  )
  // A learner returning to a later station can skip the completed stops.
  await p.evaluate(() => {
    const k = 'bankly.de.v1'
    const data = JSON.parse(localStorage.getItem(k))
    data.done = Object.fromEntries(Array.from({ length: 8 }, (_, i) => ['2-' + i, 4]))
    data.gap = 1
    data.view[1] = 2
    localStorage.setItem(k, JSON.stringify(data))
  })
  await p.setViewportSize({ width: 320, height: 568 })
  await p.reload()
  await text('Lernpfad')
  await loc('.step-jump').press('Enter')
  const target = loc('.path .step[aria-current=step]')
  assert.match(await target.getAttribute('aria-label'), /Rechnungsabschluss mit Wertstellung/)
  assert(await target.evaluate((button) => {
    const { top, bottom } = button.getBoundingClientRect()
    return button === document.activeElement && top >= 60 && bottom < innerHeight - 60
      && button.querySelector('.caption').offsetHeight < 128
  }))
  assert.equal(await loc('dialog').count(), 0)
  assert.deepEqual(errors, [])
  console.log(
    'Alle ' +
      covered.size +
      ' Videos auf den Lernpfaden, 16 Bereiche, 5 Breiten, Fortschritt und Rücksprung OK',
  )
} finally {
  await b.close()
}
