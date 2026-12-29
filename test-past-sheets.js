import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { chromium, webkit } from 'playwright-core'

const wk = process.argv.includes('--webkit')
const url = new URL('/?pruefung=bw&auszug=s2024', process.env.APP_URL || 'http://127.0.0.1:3000')
const browser = wk
  ? await webkit.launch({ executablePath: webkit.executablePath() })
  : await chromium.launch({ executablePath: process.env.CHROMIUM || '/usr/bin/chromium', args: ['--no-sandbox'] })

const cases = [
  ['usd', 'Der Audioguide aus Tübingen', '7.680 USD', [3, 4, 5]],
  ['valuta', 'Aktienkauf in Ulm', '19. November 2024', [4, 4, 4]],
  ['wiso', 'Welcher Plan lohnt sich?', '139 Taschen', [6, 3, 3]],
]

// Compare the entire question with page 1, including text on a second line or
// in a second paragraph. PDF text runs can introduce different whitespace.
const compact = value => value.replace(/\s+/g, '')
const spoilers = {
  usd: ['5.120', '5.760', '1.920', '7.680'],
  valuta: ['3.645', '21,87', '3.674,40', '25,60', '19.11.2024'],
  wiso: ['1.320', '6.120', '138,46', 'Plan C liefert den höchsten Gewinn'],
}

async function checkReading(form, id, first, solution, state, prior) {
  const file = new URL('./src/boegen/' + id + '.json', import.meta.url)
  const { questions, context, facts, rows } = JSON.parse(await readFile(file, 'utf8'))
  assert.equal(questions.length, 3)
  assert(context.length > 0)
  assert(facts.length || rows.length)
  const prompt = form.locator('.paper-prompt'), details = form.locator('details.paper-facts')
  const summary = details.locator('summary'), pick = form.getByLabel('Antwort auswählen')
  const progress = form.locator('.paper-sheet-progress')
  assert.equal((await summary.innerText()).trim(), 'Angaben zum Fall')
  assert.equal(await details.evaluate(el => el.open), false)
  assert(await form.evaluate(el => el.querySelector('.paper-prompt')
    .compareDocumentPosition(el.querySelector('details.paper-facts')) & Node.DOCUMENT_POSITION_FOLLOWING))
  for (const [i, { prompt: question }] of questions.entries()) {
    await pick.selectOption(String(i))
    const label = id + ' · Aufgabe ' + (i + 1)
    assert.equal(await prompt.count(), 1, label)
    assert(await prompt.isVisible(), label)
    assert.equal(await form.locator('textarea').getAttribute('aria-describedby'), await prompt.getAttribute('id'))
    assert(question.trim(), label)
    assert(compact(first).includes(compact(question)), label + ' im PDF')
    assert(compact(await prompt.innerText()).includes(compact(question)), label + ' im Antwortbereich')
    await summary.click()
    assert(await details.evaluate(el => el.open), label)
    const data = compact(await details.innerText())
    for (const fact of [...context, ...facts.flat()]) {
      assert(data.includes(compact(fact)), label + ' · Angabe ' + fact)
    }
    const visible = compact(await form.innerText())
    for (const word of [solution, ...spoilers[id]]) assert(!visible.includes(compact(word)), label + ' verrät ' + word)
    if (id === 'wiso') {
      const table = details.locator('table')
      assert(await table.isVisible())
      const headers = await table.locator('thead th').allTextContents()
      assert.deepEqual(headers.map(compact), ['Plan', 'Taschen', 'Stückpreis', 'Kosten'])
      const values = await table.locator('tbody tr').evaluateAll(nodes => nodes.map(row =>
        Array.from(row.cells, cell => cell.innerText)))
      assert.equal(values.length, 6)
      assert(values.every(cells => cells.length === 4))
      assert.deepEqual(values.map(cells => cells.map(compact)), rows.map(cells => cells.map(compact)))
      if (i === 0) {
        // At double text size a price must not split in the middle of a number.
        const figures = details.locator('.paper-figures')
        await figures.evaluate(el => {
          const sizes = [el, ...el.querySelectorAll('*')].map(n => [n, parseFloat(getComputedStyle(n).fontSize)])
          for (const [node, size] of sizes) node.style.fontSize = size * 2 + 'px'
        })
        assert(!await table.isVisible())
        const plans = figures.locator('dl')
        const large = await plans.evaluateAll(items => items.map(dl =>
          Array.from(dl.querySelectorAll('dd'), value => value.innerText)))
        assert.deepEqual(large.map(cells => cells.map(compact)), rows.map(cells => cells.map(compact)))
        assert(await figures.evaluate(el => el.scrollWidth <= el.clientWidth && [...el.querySelectorAll('dd')].every(
          n => n.clientHeight > 0 && n.clientHeight <= Math.ceil(parseFloat(getComputedStyle(n).lineHeight)) + 1,
        )))
        await figures.evaluate(el => {
          for (const node of [el, ...el.querySelectorAll('*')]) node.style.removeProperty('font-size')
        })
        assert(await table.isVisible())
      }
    }
    assert.equal(await progress.innerText(), '0 von 3 Aufgaben bewertet')
    assert.equal(await form.locator('.paper-answer-total, .paper-answer-review[open]').count(), 0)
    assert(await form.getByRole('button', { name: 'Als TXT sichern' }).isDisabled())
    assert.equal(await state(), prior)
    await summary.click()
    assert.equal(await details.evaluate(el => el.open), false)
  }
  await pick.selectOption('0')
}

async function exercise(width) {
  const mobile = width < 600
  const p = await browser.newPage({
    viewport: { width, height: mobile ? 690 : 890 },
    isMobile: mobile, hasTouch: mobile, locale: 'de-DE', colorScheme: mobile ? 'dark' : 'light',
    serviceWorkers: 'block', reducedMotion: 'reduce',
  })
  p.setDefaultTimeout(15500)
  const errors = [], downloads = []
  p.on('pageerror', e => errors.push(e.message))
  p.on('request', req => {
    const address = new URL(req.url())
    if (address.pathname.endsWith('.pdf')) downloads.push(address.pathname)
    if (address.protocol.startsWith('http') && (address.origin !== url.origin || req.method() !== 'GET')) errors.push(req.url())
  })
  const loc = selector => p.locator(selector)
  const state = () => p.evaluate(() => JSON.stringify({ ...localStorage }))
  const reader = loc('dialog .paper-reader'), form = loc('dialog .paper-answers')
  const tab = async name => {
    if (mobile) await loc('.paper-tabs').getByText(name, { exact: true }).click()
  }
  await p.goto(url.href)
  await loc('.past-sheets summary').click()
  await p.evaluate(() => document.fonts.ready)
  const prior = await state()
  const original = await loc('.past-sample a').getAttribute('href')
  assert.deepEqual(downloads, [])
  assert(await loc('.past-sheets').evaluate(el => el.scrollWidth <= el.clientWidth))
  assert.equal(await loc('.past-sheets img').evaluateAll(imgs => imgs.filter(i => i.naturalWidth > 0).length), 3)
  for (const [id, title, solution, marks] of cases) {
    const before = downloads.length
    await loc('[data-sheet="' + id + '"]').click()
    await reader.locator('canvas').waitFor()
    assert.equal(downloads.length, before + 1)
    assert(downloads.at(-1).split('/').pop().startsWith(id))
    assert.equal(await reader.locator('input[type=file]').count(), 0)
    assert.match(await loc('.paper-work .eyebrow').innerText(), /Bankly-Übung/i)
    assert.match(await loc('.paper-start').innerText(), /12 Min/)
    assert.equal(await reader.locator('a').getAttribute('download'), 'Bankly-' + id + '.pdf')
    const summary = reader.locator('.paper-reader-text summary'), text = reader.locator('.paper-reader-transcript')
    await summary.click()
    const first = (await text.innerText()).replace(/\s+/g, ' ')
    assert(first.includes(title), first.slice(0, 130))
    assert(!first.includes(solution))
    await reader.getByRole('button', { name: 'Nächste Seite' }).click()
    await reader.getByText('2 / 2', { exact: true }).waitFor()
    const second = (await text.innerText()).replace(/\s+/g, ' ')
    assert(second.includes(solution), second.slice(0, 115))
    assert(second.includes('Keine Originalprüfungsaufgabe'))
    await tab('Antworten')
    const input = form.getByLabel('Antwort und Lösungsweg')
    const earned = form.getByLabel('Erreicht'), possible = form.getByLabel('Möglich')
    const pick = form.getByLabel('Antwort auswählen')
    const save = form.getByRole('button', { name: 'Als TXT sichern' }), total = form.locator('.paper-answer-total')
    assert(await save.isDisabled())
    assert.equal(await pick.locator('option').count(), 3)
    await checkReading(form, id, first, solution, state, prior)
    await form.locator('.paper-answer-review summary').click()
    assert(await possible.evaluate(el => el.readOnly))
    await earned.fill('13')
    assert.equal(await earned.getAttribute('aria-invalid'), 'true')
    for (const [i, max] of marks.entries()) {
      await pick.selectOption(String(i))
      assert.equal(await possible.inputValue(), String(max))
      assert.equal(await total.count(), 0)
      await input.fill('Rechenweg ' + (i + 1))
      await earned.fill(i === 2 ? String(max - 0.5).replace('.', ',') : String(max))
    }
    assert.match(await total.innerText(), /11,5 von 12 Punkten\s*95,8 %/)
    const result = await total.innerText()
    await form.locator('.paper-facts summary').click()
    assert.equal(await total.innerText(), result)
    assert.equal(await state(), prior)
    await form.locator('.paper-facts summary').click()
    assert.equal((await pick.locator('option:checked').innerText()).trim(), '3 von 3')
    await pick.selectOption('0')
    assert.equal(await input.inputValue(), 'Rechenweg 1')
    assert(await form.evaluate(el => el.scrollWidth <= el.clientWidth))
    const [download] = await Promise.all([p.waitForEvent('download'), save.click()])
    const out = await readFile(await download.path(), 'utf8')
    for (const word of ['Bankly-Übung', 'Aufgabe 3\nRechenweg 3', '11,5 von 12 Punkten · 95,8 %']) assert(out.includes(word))
    assert(!out.includes('Sommer 2024'))
    await tab('Bogen')
    await reader.getByText('2 / 2', { exact: true }).waitFor()
    await loc('.dialogbody > .x').click()
    await p.getByRole('button', { name: 'Verwerfen', exact: true }).click()
    await loc('dialog .paper-work').waitFor({ state: 'detached' })
    assert.equal(await state(), prior)
    assert.equal(await loc('.past-sample a').getAttribute('href'), original)
  }
  assert.deepEqual(errors, [])
  await p.close()
  console.log(wk ? 'WebKit' : 'Chromium', width, 'Drei Bankly-Blätter, 6 PDF-Seiten, Punkte, Export und Rückkehr zum Original geprüft.')
}


async function retry() {
  const page = await browser.newPage({ viewport: { width: 390, height: 844 }, isMobile: true,
    hasTouch: true, serviceWorkers: 'block', reducedMotion: 'reduce' })
  page.setDefaultTimeout(15000)
  const errors = []
  page.on('pageerror', e => errors.push(e.message))
  await page.route(/\/usd[-.][^/]*pdf$/, route => route.abort('internetdisconnected'), { times: 1 })
  await page.goto(url.href)
  await page.locator('.past-sheets summary').click()
  await page.locator('[data-sheet=usd]').click()
  const reader = page.locator('.paper-reader')
  await reader.locator('[role=alert]').waitFor()
  const tab = name => page.locator('.paper-tabs').getByText(name, { exact: true }).click()
  await tab('Antworten')
  const field = page.getByLabel('Antwort und Lösungsweg')
  await field.fill('Notiz bis der Bogen geladen hat')
  await tab('Bogen')
  await reader.getByRole('button', { name: 'Erneut versuchen' }).click()
  await reader.locator('canvas').waitFor()
  assert.equal(await reader.locator('[role=alert]').count(), 0)
  await tab('Antworten')
  assert.equal(await field.inputValue(), 'Notiz bis der Bogen geladen hat')
  assert.deepEqual(errors, [])
  await page.close()
  console.log(wk ? 'WebKit' : 'Chromium', 'Unterbrochener Abruf und erneuter Versuch mit erhaltener Antwort OK.')
}

try {
  await retry()
  await exercise(320)
  await exercise(1190)
} finally {
  await browser.close()
}
