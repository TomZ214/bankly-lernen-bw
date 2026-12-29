// Only used to regenerate the three original Bankly practice sheets.
// Run with node media/boegen/create.mjs [usd|valuta|wiso] and a local Chromium.
import { chromium } from 'playwright-core'
import fs from 'node:fs'
import assert from 'node:assert/strict'

const root = new URL('../../', import.meta.url)
const logo = fs.readFileSync(new URL('public/mark.svg', root), 'utf8')
function font(name) {
  const file = 'node_modules/@fontsource-variable/' + name + '/files/' + name + '-latin-wght-normal.woff2'
  return 'data:font/woff2;base64,' + fs.readFileSync(new URL(file, root)).toString('base64')
}
const app = 'https://bankly-bw.netlify.app/?pruefung=bw'
const head=(area, right)=>`<header><a href="${app}" class="logo">${logo}Bankly</a><span>${area}</span><span class="reference">${right}</span></header>`
const foot=(n)=>`<footer><a href="${app}">Bankly öffnen ↗</a><span>Eigene Übung von Bankly · Keine Originalprüfungsaufgabe</span><b>${n} / 2</b></footer>`
const heading=(i,title,n)=>`<h2><i>${i}</i>${title}<b>${n} Punkte</b></h2>`
const lines=n=>'<div class="lines">'+('<div></div>'.repeat(n))+'</div>'

const style=`
@font-face{font-family:DM;src:url("${font('dm-sans')}") format("woff2");font-weight:100 1000}
@font-face{font-family:N;src:url("${font('nunito')}") format("woff2");font-weight:100 1000}
@page{size:A4;margin:0}
*{box-sizing:border-box}
body{margin:0;color:#142e44;font:500 15px/1.36 DM,sans-serif;-webkit-print-color-adjust:exact;print-color-adjust:exact;background:white}
article{width:210mm;height:297mm;position:relative;padding:13mm 16mm 13mm;break-after:page}
article:last-of-type{break-after:auto}
b,th,.reference{font-weight:800}
a{color:#006e5b;text-decoration:underline;text-underline-offset:2px}
header,footer,.hero,h2{display:flex;align-items:center}
header,footer{gap:20px;letter-spacing:.1px;font-size:14px;color:#496073}
header{border-bottom:1px solid #c9d6dd;padding-bottom:12px}
header .logo{display:flex;align-items:center;color:#142e44;gap:8px;font:1000 27px/1 N;letter-spacing:-.7px;text-decoration:none}
header svg{width:28px;height:28px}
header .reference{margin-left:auto;color:#006756}
footer{position:absolute;bottom:10mm;left:16mm;right:16mm;border-top:1px solid #bdcfd5;padding-top:12px;justify-content:space-between;font-size:12px}
footer a{text-decoration:none;font-weight:800}
.hero{margin:19px 0 12px;justify-content:space-between}
.hero>div{max-width:510px}
h1,h2{font-family:N;font-weight:950;line-height:1.13}
h1{font-size:35px;letter-spacing:-.8px;margin:6px 0 5px}
h2{font-size:21px;gap:10px;margin:19px 0 5px;letter-spacing:-.24px}
h2 i{font-size:15px;display:grid;place-items:center;min-width:28px;height:28px;border-radius:8px;color:#00624d;background:#d9f5eb;font-style:normal}
h2 b{margin-left:auto;font:750 14px DM;color:#486074;letter-spacing:0}
p{margin:4px 0}
.kicker{color:#00725e;font-size:13px;font-weight:850;letter-spacing:1.3px;text-transform:uppercase}
table{width:100%;margin-top:11px;font-size:15px;border-spacing:0;font-variant-numeric:tabular-nums}
td,th{padding:7px 12px;text-align:right;width:17%;border-bottom:1px solid #cddce2}
th:first-child{text-align:center;width:10%}
tr td:nth-child(4),tr td:nth-child(6){width:20%}
thead th{background:#203c52;color:white;font-size:14px}
thead th:first-child{border-top-left-radius:9px}
thead th:last-child{border-top-right-radius:9px}
tbody td{border-left:1px solid #dfe7ea}
tbody td:last-child{border-right:1px solid #dfe7ea}
tbody th{background:#f0f5f7}
.blank td{height:36px}
.lines div{border-bottom:1px solid #b3c5cd;height:26px}
.filled td,.filled tbody th{padding-block:4px}
.bestrev{background:#e2ebff;color:#203e8e;font-weight:850}
.bestprofit{background:#cbf4e3;color:#005542;font-weight:850}
.work{margin-top:9px;background:#eff6f8;border-radius:10px;padding:11px 15px;font-size:14px;color:#39556a}
.note{font-size:14px;color:#375469;border-left:3px solid #08ac89;padding-left:13px;margin-top:18px}
.answer .hero{margin:16px 0 6px}.answer .hero>div{max-width:none}
.answer h2{margin-top:14px}
.chart{width:94%;margin:auto;display:block;font:650 13px DM}
.answer table{margin-block:9px}
.answer .note{margin-top:11px}
.solution{color:#005d49;font-weight:800}
`

function compose({ title, area, css = '', task, answer }) {
  return `<!DOCTYPE html><html lang="de"><head><meta charset="utf-8">
  <title>Bankly · ${area} · ${title}</title><style>${style}${css}</style></head>
  <body>
    <article>${head(area, 'Aufgaben · 12 Punkte')}${task}${foot(1)}</article>
    <article class="answer">${head(area, 'Lösungsweg · 12 Punkte')}${answer}${foot(2)}</article>
  </body></html>`
}

// Runs in the browser via locator.evaluate. Only read the assignment page.
function readingVersion(article) {
  if (article.matches('.answer')) throw new Error('Expected the task page')
  const text = node => node.textContent.replace(/\s+/g, ' ').trim()
  const context = [], facts = [], columns = [], rows = [], questions = []

  for (const node of article.querySelectorAll(':scope > .hero p, :scope > .work, :scope > p, :scope > h2')) {
    if (node.matches('h2')) {
      questions.push({ prompt: '', marks: parseInt(text(node.querySelector('b')), 10) })
    } else if (questions.length) {
      const current = questions.at(-1)
      current.prompt += (current.prompt ? '\n' : '') + text(node)
    } else context.push(text(node))
  }

  for (const item of article.querySelectorAll('.usd-account > div')) {
    const value = text(item.querySelector('b'))
    facts.push([text(item).slice(0, -value.length).trim(), value])
  }
  for (const table of article.querySelectorAll(':scope > table')) {
    const labels = Array.from(table.tHead.rows[0].cells, text)
    const data = Array.from(table.tBodies[0].rows, row => Array.from(row.cells, text))
    if (data.length === 1) {
      labels.forEach((label, i) => facts.push([label, data[0][i]]))
    } else {
      // Preserve row headers and omit the blank columns learners calculate.
      const keep = labels.map((_, i) => i).filter(i => data.every(row => row[i]))
      columns.push(...keep.map(i => labels[i]))
      for (const row of data) rows.push(keep.map(i => row[i]))
    }
  }
  return { context, facts, columns, rows, questions }
}

const all = ['usd', 'valuta', 'wiso']
const selected = process.argv.slice(2)
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM || '/usr/bin/chromium' })
try {
  for (const id of selected.length ? selected : all) {
    assert(all.includes(id))
    const page = await browser.newPage({ viewport: { width: 830, height: 1160 }, offline: true })
    const sheet = await import('./' + id + '.mjs')
    await page.emulateMedia({ media: 'print' })
    await page.setContent(compose(sheet[id]({ heading, lines })))
    await page.evaluate(() => document.fonts.ready)
    const margins = await page.locator('article').evaluateAll(nodes => nodes.map(el => {
      const footer = el.querySelector('footer')
      return {
        gap: footer.getBoundingClientRect().top - footer.previousElementSibling.getBoundingClientRect().bottom,
        spill: el.scrollWidth - el.clientWidth,
        marks: [...el.querySelectorAll('h2 b')].reduce((n, item) => n + parseInt(item.textContent, 10), 0),
      }
    }))
    assert.equal(margins.length, 2)
    for (const { gap, spill, marks } of margins) {
      assert(gap >= 12 && !spill, id + ' margins ' + JSON.stringify(margins))
      assert.equal(marks, 12)
    }
    // The answer pane uses the exact printed questions and their point values.
    const reading = await page.locator('article:first-child').evaluate(readingVersion)
    assert.equal(reading.questions.length, 3)
    assert(reading.questions.every(q => q.prompt && q.marks > 0))
    assert.equal(reading.context.length, 2)
    if (id === 'wiso') {
      assert.deepEqual(reading.columns, ['Plan', 'Taschen', 'Stückpreis', 'Kosten'])
      assert.equal(reading.rows.length, 6)
    } else assert.equal(reading.facts.length, id === 'usd' ? 5 : 3)
    fs.writeFileSync(new URL('src/boegen/' + id + '.json', root), JSON.stringify(reading, null, 2) + '\n')
    // The thumbnails use the same illustrations as the printed sheets.
    const picture = await page.locator('article:first-child .hero svg').evaluate(svg => {
      const copy = svg.cloneNode(true)
      copy.removeAttribute('style')
      copy.setAttribute('xmlns', 'http://www.w3.org/2000/svg')
      return copy.outerHTML
    })
    fs.writeFileSync(new URL('src/boegen/' + id + '.svg', root), picture + '\n')
    const pdf = await page.pdf({ printBackground: true, preferCSSPageSize: true, tagged: true, outline: true })
    fs.writeFileSync(new URL('src/boegen/' + id + '.pdf', root), pdf)
    console.log(id, pdf.length, 'bytes', margins)
    await page.close()
  }
} finally {
  await browser.close()
}
