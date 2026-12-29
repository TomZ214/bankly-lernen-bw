import { chromium, webkit } from 'playwright-core'
import assert from 'node:assert/strict'

const url = process.env.APP_URL || 'http://127.0.0.1:3000/?lernen'
const wk = process.argv.includes('--webkit')
const browser = wk
  ? await webkit.launch({ executablePath: webkit.executablePath() })
  : await chromium.launch({
      executablePath: process.env.CHROMIUM || '/usr/bin/chromium',
      args: ['--no-sandbox'],
    })
const errors = []
try {
  for (const width of [320, 390, 1366]) {
    const mobile = width < 1131
    const page = await browser.newPage({
      viewport: { width, height: width === 320 ? 568 : 844 },
      hasTouch: mobile,
      isMobile: mobile,
      colorScheme: width === 320 ? 'dark' : 'light',
      locale: 'de-DE',
      serviceWorkers: 'block',
      reducedMotion: 'reduce',
    })
    page.setDefaultTimeout(7500)
    page.on('pageerror', (err) => errors.push(err))
    await page.addInitScript(() =>
      localStorage.setItem(
        'bankly.de.v1',
        JSON.stringify({
          started: true,
          introduced: true,
          hints: false,
          startAnimation: false,
          done: { '2-0': 5 },
        }),
      ),
    )
    await page.goto(url)
    const loc = (selector) => page.locator(selector)
    const nav = (name) =>
      loc(mobile ? '.mobileNav' : 'aside nav')
        .getByText(name, { exact: true })
        .click()
    const button = (name) => page.getByRole('button', { name, exact: true })
    const search = page.getByRole('searchbox')
    const visible = async (target) =>
      assert(
        await target.evaluate((el) => {
          const r = el.getBoundingClientRect()
          return (
            r.top >= 0 &&
            r.bottom <= innerHeight &&
            el.contains(document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2))
          )
        }),
        await target.textContent(),
      )
    const fit = async () =>
      assert(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth))

    await nav('Lernfelder')
    assert.equal(await loc('.catalog-title p').textContent(), '1 Lektion geschafft')
    const rows = loc('.catalog .fieldrow')
    const pictures = loc('.catalog .subject-art[aria-hidden="true"]')
    assert.equal(await rows.count(), 16)
    assert.equal(await pictures.count(), 16)
    assert.equal(new Set(await pictures.evaluateAll((items) => items.map((el) => el.innerHTML))).size, 16)
    assert.equal(await loc('.library-art .fino-head').count(), 1)
    assert.equal(await loc('.library-art .fino-arm').count(), 0)
    assert.equal(await rows.first().locator('.field-count').textContent(), '12 Lektionen')
    assert.equal(await rows.first().locator('progress').count(), 0)
    assert.equal(await rows.nth(1).locator('.field-count').textContent(), '1 von 15')
    assert.notEqual(await rows.nth(13).locator('strong').textContent(), await rows.nth(15).locator('strong').textContent())
    await rows.first().click()
    assert.equal(await rows.first().getAttribute('aria-expanded'), 'true')
    assert.equal(await rows.first().locator('.detail').evaluate((el) => getComputedStyle(el).animationName), 'none')
    await rows.first().click()
    await fit()
    const phishing = 'Kartenmissbrauch & Phishing'
    for (const text of ['LF 2 Phishing', 'Kartenmissbrauch Phishing', 'Phishing Kartenmissbrauch']) {
      await search.fill(text)
      assert.equal(await rows.count(), 1, text)
      assert.equal(await loc('.drawer .line').count(), 1, text)
      assert((await loc('.drawer .line').textContent()).includes(phishing), text)
    }
    await search.fill('LF3 Devisen')
    assert.equal(await rows.count(), 1)
    assert.equal(await loc('.drawer .line').count(), 2)
    assert.equal(await button('Sorten, Devisen oder Bankenorderscheck?').count(), 1)
    await loc('.filters').getByText('Neu').click()
    assert.deepEqual(await loc('.fresh .line strong').allTextContents(), ['Geldkurs, Briefkurs & Mindestentgelt'])
    await loc('.filters').getByText('Alle', { exact: true }).click()
    await search.fill('Lastschrift  Lernfeld 2:  Ueberweisung')
    assert.equal(await button('Welche Fristen unterscheiden Überweisung und Lastschrift?').count(), 1)
    await search.fill('LF 3 AG')
    assert.deepEqual(await loc('.catalog .box .line').allTextContents(), ['Wer vertritt die Gesellschaft?'])
    await search.fill('WiSo BIP')
    assert.equal(await rows.count(), 1)
    assert.equal(await button('Reales BIP je Einwohner').count(), 1)
    for (const text of ['LF 1 Vorsorge', 'LF 1 LF 2', 'LF 2 Mietkaution Phishing']) {
      await search.fill(text)
      assert.equal(await loc('.catalog-empty').count(), 1, text)
    }
    await search.fill('LF 2')
    assert.equal(await loc('main .fieldrow').count(), 1)
    assert.equal(await loc('main .fieldrow progress').getAttribute('value'), '1')
    await loc('.filters').getByText('GAP 2').click()
    await button('Alle Lernfelder durchsuchen').click()
    await button('Suche löschen').click()
    assert(await search.evaluate((el) => el === document.activeElement))
    await loc('.fieldrow').last().scrollIntoViewIfNeeded()
    await visible(search)
    await search.fill('Leitzins')
    assert.match(await rows.first().locator('.field-count').textContent(), /Treffer/)
    await visible(loc('.drawer .line').first())
    await fit()

    await nav(mobile ? 'Schule' : 'Klassenarbeit')
    const top = await search.evaluate((el) => el.getBoundingClientRect().top)
    await loc('.fieldrow').first().click()
    await button('Ganzes Lernfeld wählen').click()
    const summary = loc('.school-summary')
    assert.equal(await loc('.topic-option input:checked').count(), 12)
    assert.equal(await summary.getAttribute('aria-expanded'), 'false')
    assert(Math.abs((await search.evaluate((el) => el.getBoundingClientRect().top)) - top) < 2)
    await visible(search)
    await summary.press('Enter')
    assert.equal(await loc('.chips button').count(), 12)
    await visible(search)
    await loc('.chips button').last().press('Escape')
    assert(await summary.evaluate((el) => el === document.activeElement))
    for (const text of ['LF2 Phishing', 'Phishing Kartenmissbrauch', 'Kartenmissbrauch Phishing']) {
      await search.fill(text)
      assert.equal(await loc('.topic-option').count(), 1, text)
      assert.equal(await page.getByRole('checkbox', { name: phishing }).count(), 1, text)
    }
    await search.fill('Devisen Lernfeld 3')
    assert.equal(await loc('.fieldrow').count(), 1)
    assert.equal(await loc('.topic-option').count(), 2)
    await search.fill('LF 2 Devisen')
    assert.equal(await loc('.topic-option').count(), 0)
    await search.fill('Hausgeld')
    await page.getByRole('checkbox', { name: /Wohnungskauf/ }).check()
    await button('Lernen').click()
    await button('Gewählte Themen anzeigen').click()
    assert.equal(await loc('.study-summary li').count(), 13)
    await button('Themen ändern').click()
    assert.equal(await search.inputValue(), 'Hausgeld')
    await button('Suche löschen').click()
    assert.equal(await loc('.fieldrow').first().getAttribute('aria-expanded'), 'true')
    await summary.click()
    await button('Rechte & Verträge entfernen').click()
    assert.equal(await loc('.chips button').count(), 12)
    await button('Auswahl leeren').click()
    assert(await button('Lernen').isDisabled())
    assert(await search.evaluate((el) => el === document.activeElement))
    await fit()
    await page.close()
  }
  assert.deepEqual(errors, [])
  console.log(
    wk ? 'WebKit' : 'Chromium',
    '16 Motive, reduzierte Bewegung, Fortschritt, Mehrfachauswahl, Suche, Rückkehr und Tastatur bei 320/390/1366 px OK',
  )
} finally {
  await browser.close()
}
