import { chromium } from 'playwright-core'
import assert from 'node:assert/strict'
import fs from 'node:fs'

const url = process.env.APP_URL || 'http://127.0.0.1:3000/?lernen'
const films = JSON.parse(fs.readFileSync('src/films.json'))
const solutions = {
  zins: (4800 * 0.03) / 2,
  rate: Math.round(((59600 * 0.04) / 12) * 100) / 100,
  gehalt: 1500 - 300 - 35,
  konto: 5 + 36 / 12,
  liquiditaet: 4200 - 3200 - 600,
  haushalt: 2400 - 1650 - 200,
  markt: (120 - 20) / (2 + 2),
  bilanz: 500 - 180,
  kupon: 3000 * 0.04,
  kaufkraft: 250 / 1.25,
  beitrag: 100 * (8 - 3) - 450,
  rente: 1900 - 1350 - 150 - 100,
  skonto: 10000 * 0.02 - 60,
  import: 6000 / 1.25,
  wohnung: 250000 + 25000 - 80000,
  wert: 1500 - 500 - 150,
  freistellung: (1400 - 600) / 4,
  fonds: 60 * 80 + 60 * 4 * 0.75,
  bezug: (76 - 53.5) / (4 + 1),
  kasse: 2000 + 820 - 690 + 200 - (2300 + 18.5),
  // Equivalent calculation: base rate on the whole balance plus the rate difference on the excess.
  dispo: ((3750 * 10 + (3750 - 3000) * (14 - 10)) * 18) / 36000,
  // Subtract the earned share of rent; the refundable deposit is a separate liability.
  miete: 7350 - (7350 * 4) / 10,
  schutz: [68000, 92000].reduce((sum, own) => sum + Math.min(100000, own + 40000 / 2), 0),
  // Both debits are reversed. Only the pre-notification loss gives rise to a claim here.
  karte: (420 - Math.min(420, 50)) + 90,
  abruf: (2 * (360000 - 150000) - 90000) / 400,
}
const lessonIds = new Set()
const fields = new Map()
for (const file of ['early', 'late', 'bw', 'extra1', 'extra2', 'extraBW', 'praxis', 'mehr']) {
  for (const { lf, lessons } of JSON.parse(fs.readFileSync('src/' + file + '.json'))) {
    fields.set(lf, (fields.get(lf) || 0) + lessons.length)
  }
}
for (const [lf, n] of fields) {
  assert(
    Object.values(films).some((f) => f.lf === lf),
    'Missing video for ' + lf,
  )
  for (let i = 0; i < n; i++) lessonIds.add(lf + '-' + i)
}
const all = Object.entries(films)
const covered = new Set()
for (const [key, f] of all) {
  assert.equal(f.answer, solutions[key], key + ' task')
  for (const id of f.lessons) {
    assert(lessonIds.has(id), 'Missing lesson ' + id)
    covered.add(id)
  }
  for (const ext of ['jpg', 'mp4', 'vtt']) assert(fs.statSync('public/filme/' + key + '.' + ext).size > 500)
}
console.log(
  all.length +
    ' Filme in ' +
    fields.size +
    ' Bereichen, ' +
    covered.size +
    '/' +
    lessonIds.size +
    ' Lektionen verknüpft',
)
const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM || '/usr/bin/chromium',
  args: ['--no-sandbox'],
})
try {
  const page = await browser.newPage({
    viewport: { width: 375, height: 740 },
    colorScheme: 'dark',
    reducedMotion: 'reduce',
  })
  const errors = []
  page.on('pageerror', (e) => errors.push(e.message))
  page.setDefaultTimeout(9000)
  const loc = (s) => page.locator(s)
  const text = async (name) => page.getByText(name, { exact: true }).filter({ visible: true }).first().click()
  const play = (key) => loc('[data-film="' + key + '"]').click()
  const state = () => page.evaluate(() => JSON.parse(localStorage.getItem('bankly.de.v1')))
  const fit = async () =>
    assert(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), 'Page overflow')
  const input = loc('.film input')
  const feedback = loc('#film-feedback')
  async function check(value, expect, retry) {
    if (retry) {
      // Observe the original click before a deferred focus can mask a missing phone keyboard.
      await input.evaluate((field) => {
        window.addEventListener('click', () => {
          field.readyOnClick = document.activeElement === field &&
            field.selectionStart === 0 && field.selectionEnd === field.value.length
        }, { once: true })
      })
      await text(retry)
      assert(await input.evaluate((field) => field.readyOnClick), retry)
      await page.keyboard.type(value)
      assert.equal(await input.inputValue(), value)
      await page.keyboard.press('Enter')
    } else {
      await input.fill(value)
      await text('Antwort prüfen')
    }
    await feedback.waitFor()
    assert.match(await feedback.textContent(), expect, value)
    assert(
      await feedback.evaluate(
        (e) =>
          document.activeElement === e &&
          e.getBoundingClientRect().top < innerHeight &&
          e.getBoundingClientRect().bottom > 0,
      ),
    )
  }
  const snap = async (name, selector) => {
    if (process.env.FILM_SHOTS)
      await loc(selector).screenshot({ path: process.env.FILM_SHOTS + '/' + name + '.png' })
  }
  await page.goto(url)
  await text('Üben')
  await loc('.videos').scrollIntoViewIfNeeded()
  await loc('.poster img')
    .first()
    .evaluate((img) => img.decode())
  await snap('film-list', '.videos')
  const filter = loc('.film-filters select')
  await filter.selectOption('bw')
  assert.equal(await loc('.film-grid button').count(), all.filter(([, f]) => typeof f.lf === 'string').length)
  await filter.selectOption('2')
  await loc('.film-filters input').fill('Tilgung')
  await play('rate')
  for (const [amount, expect, retry] of [
    ['abc', /Eurobetrag/],
    ['200', /ersten Monat/, 'Eingabe ändern'],
    ['401,33 €', /Tilgung im zweiten/],
    ['2.384', /Jahreszins/],
    ['198,66', /zu niedrig/],
    ['198,6666', /Runde auf Cent/],
    ['198.667', /Runde auf Cent/],
  ]) {
    await check(amount, expect, retry)
    if (amount === '200') await snap('film-wrong', '.film form')
  }
  await text('Lösung anzeigen · ohne XP')
  assert.match(await feedback.textContent(), /198,67.*Ohne XP/)
  await check('198.67 €', /Richtig!.*Ohne XP/, 'Noch einmal üben')
  await text('Fertig')
  assert.equal(await loc('.film-filters input').inputValue(), 'Tilgung')
  assert.equal((await state()).clips.rate, undefined)
  await text('Filter zurücksetzen')
  await loc('.video-more').click()
  assert.equal(await loc('.film-grid button').count(), all.length)
  for (const [i, [key, f]] of all.entries()) {
    await page.setViewportSize({ width: [320, 375, 390, 810, 1300][i % 5], height: 810 })
    await page.emulateMedia({ colorScheme: i % 2 ? 'light' : 'dark' })
    await fit()
    await play(key)
    await page.waitForFunction(() => document.querySelector('video')?.textTracks[0]?.cues?.length >= 7)
    const seconds = await loc('video').evaluate(async (v) => {
      v.muted = true
      await v.play()
      v.currentTime = v.duration / 2
      return v.duration
    })
    const [m, s] = f.duration.split(':').map(Number)
    assert(Math.abs(seconds - m * 60 - s) < 0.65, key + ' duration')
    await page.waitForFunction(() => {
      const v = document.querySelector('video')
      return !v.seeking && v.readyState >= 2 && v.currentTime > v.duration / 2 + 0.03
    })
    await loc('video').evaluate((v) => v.pause())
    if (key === 'import') await snap('film-import', '.film')
    await fit()
    const amount =
      key === 'wohnung'
        ? '195 000,00 Euro'
        : f.answer.toLocaleString('de-DE', { minimumFractionDigits: 2 }) + ' €'
    if (key === 'freistellung') await check('800', /Bemessungsgrundlage stimmt/)
    if (key === 'fonds') await check('83', /für einen Anteil stimmt/)
    if (key === 'kasse') {
      await check('2.330', /Sollbestand stimmt/)
      await check('2.318,50 €', /Istbestand stimmt/)
      await check('30', /auch die Münzen/)
      await check('188.50', /aus dem Tresor/)
      await check('−11,50 €', /Kassendifferenz stimmt.*ohne Minuszeichen/)
      await check('-11.50', /Kassendifferenz stimmt/)
      assert.equal((await state()).clips.kasse, undefined)
    }
    if (key === 'bezug') {
      await check('71,50 €', /Mischkurs stimmt/)
      await check('22,50', /vier alte und eine neue Aktie/)
      await check('5.63', /Prüfe den Teiler/)
      await check('18', /aller vier benötigten Rechte/)
      await check('357,50', /Wertsumme stimmt/)
      await check('6', /passen zum Video/)
      assert.equal((await state()).clips.bezug, undefined)
    }
    if (['dispo', 'miete', 'schutz', 'karte', 'abruf'].includes(key)) {
      await snap(key + '-caption', '.film video')
      const captions = await loc('video').evaluate((v) =>
        Array.from(v.textTracks[0].cues, (c) => [c.startTime, c.endTime, c.text]),
      )
      const chapter = JSON.parse(fs.readFileSync('media/chapters.json'))[key]
      assert.equal(
        captions.map((c) => c[2]).join(' ').replace(/\s+/g, ' '),
        chapter.scenes.map((s) => s[4]).join(' ').replace(/\s+/g, ' '),
      )
      for (const [j, [start, end, lines]] of captions.entries()) {
        assert(start >= (captions[j - 1]?.[1] || 0) && end > start && end <= seconds)
        assert(lines.split('\n').length <= 2)
      }
    }
    if (['schutz', 'karte', 'abruf'].includes(key)) {
      assert(await loc('video').evaluate((v) =>
        Array.from(v.textTracks[0].cues).every((cue) => !cue.snapToLines && cue.line === 66),
      ), 'Untertitel unter dem Diagramm')
    }
    if (key === 'abruf') {
      assert.deepEqual(f.lessons, ['9-6'])
      const { graph: [credit, first, second, rate], scenes } = JSON.parse(fs.readFileSync('media/chapters.json')).abruf
      const unused = [credit - first, credit - first - second]
      const [april, may] = unused.map((rest) => rest * rate)
      assert.deepEqual([april, may, april + may], [360, 240, 600])
      assert.deepEqual([3, 5, 6].map((i) => scenes[i][3]), ['= 360 €', '= 240 €', '= 600 €'])
      await check('525,00', /Juni stimmt/)
      await check('300', /Juli stimmt/)
      await check('1.050 €', /Juli sinkt/)
      await check('600', /Nora im Film/)
      await check('975', /ausgezahlten Beträgen/)
      await check('1 800 Euro', /schon ausgezahlt/)
      await check('68.75', /durch zwölf/)
      await check('8250', /Faktor 0,0025/)
      assert.equal((await state()).clips.abruf, undefined)
    }
    if (key === 'karte') {
      assert.deepEqual(f.lessons, ['2-12'])
      await check('510', /zu hoch.*volle Erstattung stimmt/)
      await check('370,00 €', /erste Abhebung.*90 € nach/)
      await check('410', /zweimal 50 €/)
      await check('50', /Schadenersatz stimmt/)
      await check('330', /Mara im Film.*zwei Abhebungen.*Addiere/)
      await check('90', /erste Abhebung und die Haftungsgrenze/)
      await check('0', /haftet Nina hier nicht/)
      assert.equal((await state()).clips.karte, undefined)
    }
    if (key === 'schutz') {
      await check('200.000,00 €', /zu hoch.*nicht übertragen/)
      await check('210000', /Fondsanteile/)
      await check('198 000 Euro', /Fondsanteile/)
      await check('160000', /Gemeinschaftskonto/)
      await check('88.000', /Miras Anteil stimmt/)
      await check('112000', /Bens Guthaben/)
      await check('100000', /je Person/)
      await check('12000', /über der Grenze/)
      assert.equal((await state()).clips.schutz, undefined)
    }
    if (key === 'miete') {
      await check('2.940,00 €', /zu niedrig.*Ertrag für September bis Dezember/)
      await check('5.130', /zu hoch.*Kaution/)
      await check('5610', /Kaution/)
      await check('8550', /Kaution/)
      await check('735', /Monatsmiete stimmt/)
      await check('7350', /schon verdient/)
      await check('3200', /passen zum Video/)
      assert.equal((await state()).clips.miete, undefined)
    }
    if (key === 'dispo') {
      await check('18,75', /10 % auf den gesamten Sollbetrag/)
      await check('26.25', /14 % auf den gesamten Sollbetrag/)
      await check('24', /doppelt verzinst/)
      await check('15', /bis zum Limit stimmen/)
      await check('5,25 €', /Zins für den Mehrbetrag stimmt/)
      await check('405', /ganzes Jahr/)
      await check('14', /passen zum Video/)
      assert.equal((await state()).clips.dispo, undefined)
    }
    await check(amount, /Richtig!.*\+10 XP/)
    if (key === 'rate') await snap('film-right', '.film form')
    assert((await feedback.textContent()).includes(f.why))
    await fit()
    await text('Fertig')
    assert.equal((await state()).clips[key], true)
    assert.match((await state()).awardDays['clips:' + key], /^\d{4}-\d\d-\d\d$/)
  }
  await filter.selectOption('open')
  await page.getByText('Alle Videoaufgaben gelöst!').waitFor()
  const data = await state()
  assert.equal(Object.keys(data.clips).length, all.length)
  assert.equal(
    Object.values(data.days).reduce((sum, n) => sum + n, 0),
    all.length * 10,
  )
  await loc('.profile').first().click()
  await loc('input[type=file]').setInputFiles({
    name: 'videos.json',
    mimeType: 'application/json',
    buffer: Buffer.from(JSON.stringify({ version: 2, profile: data })),
  })
  await text('Lernstand übernehmen')
  await page.getByText('Lernstand übernommen.').waitFor()
  assert.deepEqual((await state()).clips, data.clips)
  assert.deepEqual((await state()).awardDays, data.awardDays)
  await text('Lernfelder')
  await text('Privatkonten & Zahlungsverkehr')
  await loc('.drawer .line').filter({ hasText: 'Bedarf & Kontomodelle' }).click()
  await text('Video · Was kostet das Konto wirklich?')
  await loc('.film video').waitFor()
  await loc('button[aria-label="Video schließen"]').click()
  await loc('dialog').getByText('Bedarf & Kontomodelle').waitFor()
  await page.keyboard.press('Escape')
  await page.setViewportSize({ width: 320, height: 780 })
  await text('Schule')
  const school = page.getByLabel('Schulthema suchen')
  for (const topic of [
    'Bedarf & Kontomodelle',
    'Import aus den USA',
    'Bezugsrechte und Depotabrechnung',
    'Rechnungsabschluss mit Wertstellung',
    'Periodengerechte Abgrenzung',
    'Einlagensicherung im Ernstfall',
    'Kartenmissbrauch & Phishing',
    'Baufortschritt und Abrufkosten',
  ]) {
    await school.fill(topic)
    await page.getByLabel(topic, { exact: true }).check()
  }
  await text('Lernen')
  await loc('.videos').waitFor()
  assert.deepEqual(
    (await loc('[data-film]').evaluateAll((nodes) => nodes.map((n) => n.dataset.film))).sort(),
    ['abruf', 'bezug', 'dispo', 'import', 'karte', 'konto', 'miete', 'schutz'],
  )
  await play('abruf')
  await check('825,00 €', /Richtig!.*Wiederholung.*Ohne XP/)
  await fit()
  await text('Fertig')
  await play('karte')
  await check('460,00 Euro', /Richtig!.*Wiederholung.*Ohne XP/)
  await fit()
  await text('Fertig')
  await play('schutz')
  await check('188 000 Euro', /Richtig!.*Wiederholung.*Ohne XP/)
  await fit()
  await text('Fertig')
  await play('bezug')
  await check('4,50', /Richtig!.*Wiederholung.*Ohne XP/)
  await text('Fertig')
  await play('dispo')
  await check('20.25 Euro', /Richtig!.*Wiederholung.*Ohne XP/)
  await text('Fertig')
  await play('miete')
  await check('4 410 Euro', /Richtig!.*Wiederholung.*Ohne XP/)
  await fit()
  await text('Fertig')
  assert.deepEqual((await state()).days, data.days)
  await play('import')
  await loc('.film video').waitFor()
  await fit()
  await loc('button[aria-label="Video schließen"]').click()
  await loc('[data-film="import"]').waitFor()
  assert.deepEqual(errors, [])
  console.log(
    'Alle Clips, Untertitel, Transferaufgaben, Fehlerhinweise, XP, Wiederholung, Lernfeld und Sicherung OK',
  )
} finally {
  await browser.close()
}
