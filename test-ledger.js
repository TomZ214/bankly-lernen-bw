import { chromium, webkit } from 'playwright-core'
import assert from 'node:assert/strict'
import { accounts, ledgerRound } from './src/ledger.js'

const url = process.env.APP_URL || 'http://127.0.0.1:3000/?lernen'
const key = 'bankly.de.v1'
const wk = process.argv.includes('--webkit')
// Soll, Haben, Belegbetrag. Independent of the options and their order in the browser.
const sheets = [
  [
    ['cash', 'deposits', 350],
    ['loans', 'deposits', 12000],
    ['central', 'deposits', 840],
    ['deposits', 'fees', 95],
    ['cost', 'deposits', 75],
  ],
  [
    ['deposits', 'cash', 120],
    ['deposits', 'loans', 1500],
    ['deposits', 'central', 265],
    ['cash', 'fees', 48],
    ['rent', 'central', 3200],
  ],
  [
    ['cash', 'central', 25000],
    ['cash', 'loans', 600],
    ['central', 'loans', 490],
    ['loans', 'interest', 32],
    ['write', 'equipment', 1250],
  ],
  [
    ['central', 'cash', 8000],
    ['loans', 'cash', 2000],
    ['loans', 'central', 180],
    ['central', 'interest', 210],
    ['equipment', 'central', 9900],
  ],
]
for (const gap of [1, 2]) {
  const cases = new Set()
  const postings = new Set()
  for (let i = 0; i < 4; i++) {
    const { items } = ledgerRound(gap, i)
    assert.deepEqual(items.map((item) => [item.debit, item.credit, item.amount]), sheets[i])
    for (const item of items) {
      assert.equal(new Set(item.options).size, 4)
      assert(item.options.every((id) => accounts[id]))
      assert(item.options.includes(item.debit) && item.options.includes(item.credit))
      cases.add(item.text)
      postings.add(item.debit + '/' + item.credit)
    }
  }
  assert.equal(cases.size, 20)
  assert.equal(postings.size, 20)
}
const errors = []
const browser = wk
  ? await webkit.launch({ executablePath: webkit.executablePath() })
  : await chromium.launch({ executablePath: process.env.CHROMIUM || '/usr/bin/chromium', args: ['--no-sandbox'] })
try {
  const p = await browser.newPage({
    viewport: { width: 375, height: 812 }, hasTouch: true, isMobile: true, locale: 'de-DE',
    colorScheme: 'dark', reducedMotion: 'no-preference', serviceWorkers: 'block',
  })
  p.setDefaultTimeout(9500)
  p.on('pageerror', (e) => errors.push(e))
  await p.addInitScript((key) => localStorage.getItem(key) || localStorage.setItem(key, JSON.stringify({
    started: true, introduced: true, hints: false, startAnimation: false,
  })), key)
  const loc = (s) => p.locator(s)
  const state = () => p.evaluate((k) => JSON.parse(localStorage.getItem(k)), key)
  const text = (s) => p.getByText(s, { exact: true }).filter({ visible: true }).first().click()
  const fit = () => p.evaluate(async () => {
    const desk = document.querySelector('.ledger-desk')
    await Promise.all(desk.getAnimations({ subtree: true }).map((a) => a.finished.catch(() => {})))
    if (document.documentElement.scrollWidth > innerWidth + 1) throw Error('Horizontal scroll')
    // The global close icon intentionally extends its hit area by 6px.
    for (const el of document.querySelectorAll('.ledger-desk button,.ledger-slip,.ledger-rules table')) {
      if (el.scrollWidth > el.clientWidth + 1) throw Error([el.className, el.scrollWidth, el.clientWidth, el.textContent].join(' · '))
      if (el.matches('button') && el.getBoundingClientRect().height < 44) throw Error('Small target ' + el.className)
    }
  })
  const post = () => loc('.ledger-post').click()
  const option = (id) => accounts[id][0]
  const pick = async (id) => {
    const values = await loc('.ledger-options span').allTextContents()
    const n = values.findIndex((v) => v.replaceAll('\u00ad', '') === option(id))
    assert(n >= 0, 'Option missing ' + id)
    await loc('.ledger-options button').nth(n).tap()
  }
  await p.goto(url)
  await text('Lernfelder')
  await loc('.search input').fill('Soll, Haben und Erfolg')
  await loc('.drawer .line').filter({ hasText: 'Soll, Haben und Erfolg' }).click()
  await text('Spiel · Buchungswerkstatt')
  await loc('.ledger-slip').waitFor()
  await p.keyboard.press('Escape')
  await text('Weiterspielen')
  await loc('.ledger .iconbtn').click()
  await text('Spiel beenden')
  assert.equal(await loc('dialog h2').innerText(), 'Soll, Haben und Erfolg')
  await loc('dialog .x').click()
  assert.deepEqual((await state()).arcade, {})
  await text('Üben')
  await text('Spiele')
  await loc('.ledger-card').click()
  for (let r = 0; r < 4; r++) {
    const width = [375, 700, 320, 1200][r]
    await p.setViewportSize({ width, height: width === 320 ? 568 : 812 })
    await p.emulateMedia({ colorScheme: r % 2 ? 'dark' : 'light', reducedMotion: r ? 'reduce' : 'no-preference' })
    if (r) await text('Neue Runde')
    for (let i = 0; i < 5; i++) {
      const [debit, credit, value] = sheets[r][i]
      const amount = await loc('.ledger-slip strong').innerText()
      assert.equal(amount, value.toLocaleString('de-DE', { style: 'currency', currency: 'EUR' }))
      assert.equal(await loc('.ledger-imprint small').textContent(), 'Beleg 0' + (i + 1))
      assert(await loc('.ledger-post').isDisabled())
      await loc('.ledger-rules summary').click()
      await fit()
      await loc('.ledger-rules summary').click()
      if (r === 0 && i === 0) {
        await pick(credit)
        await pick(debit)
        await post()
        await loc('.ledger-tip').waitFor()
        assert.match(await loc('.ledger-tip').innerText(), /Tausche/)
        assert.equal(await loc('.ledger-pair .matched').count(), 0)
        assert.equal(await loc('.ledger-options [aria-pressed=true]').count(), 2)
        assert(await loc('.ledger-post').isDisabled())
        await loc('.ledger-swap').tap()
        await post()
        assert.match(await loc('.judgement strong').innerText(), /1 XP/)
        assert.equal(await loc('.ledger-pair .matched').count(), 2)
      } else if (r === 0 && i === 1) {
        await pick('central')
        await pick(credit)
        await post()
        assert.match(await loc('.ledger-tip').innerText(), /Haben stimmt/)
        await pick('cash')
        await post()
        await loc('.judgement .bad').waitFor()
        assert.equal(await loc('.ledger-pair .different').count(), 1)
        assert.equal(await loc('.ledger-stamp').count(), 0)
      } else {
        await loc('.ledger-pair button').nth(1).click()
        await pick(credit)
        if (!i) {
          await pick(credit)
          assert(await loc('.ledger-post').isDisabled())
          await pick(credit)
        }
        await pick(debit)
        await fit()
        assert(await loc('.ledger-post').evaluate((b) => b.getBoundingClientRect().bottom <= innerHeight))
        await post()
        await loc('.ledger-stamp').waitFor()
        assert.match(await loc('.judgement strong').innerText(), /3 XP/)
      }
      assert.equal((await state()).arcade['ledger-7']?.count ?? 0, r)
      assert((await loc('.judgement b').innerText()).startsWith(option(debit) + ' an ' + option(credit)))
      await fit()
      await loc('.judgement button').click()
    }
    await loc('.office-review').waitFor()
    assert.equal(await loc('.office-review details').count(), 5)
    assert.deepEqual((await state()).arcade['ledger-7'], { count: r + 1, best: r ? 15 : 10 })
    assert.equal(Object.values((await state()).days).reduce((a, b) => a + b, 0), 10 + r * 15)
  }
  await text('Fertig')
  await text('GAP 2')
  assert.match(await loc('.ledger-card').innerText(), /Rekord 15/)
  await p.reload()
  await p.setViewportSize({ width: 375, height: 812 })
  await loc('.hamburger').click()
  await p.locator('aside button', { hasText: 'Einstellungen' }).first().click()
  const profile = await state()
  const load = (data) => loc('input[type=file]').setInputFiles({
    name: 'meine-sicherung.json', mimeType: 'application/json',
    buffer: Buffer.from(JSON.stringify({ version: 2, profile: data })),
  })
  await load({ ...profile, arcade: { 'ledger-1': { count: 7, best: 15 } } })
  await p.getByText(/keine gültige/).waitFor()
  await load(profile)
  await text('Lernstand übernehmen')
  await p.getByText('Lernstand übernommen.').waitFor()
  assert.deepEqual((await state()).arcade, { 'ledger-7': { count: 4, best: 15 } })
  assert.deepEqual(errors, [])
  console.log(wk ? 'WebKit' : 'Chromium', 'Buchungswerkstatt OK · 20 Buchungssätze, beide GAP, 4 Breiten, Korrektur, Abbruch, 55 XP und Backup')
} finally {
  await browser.close()
}
