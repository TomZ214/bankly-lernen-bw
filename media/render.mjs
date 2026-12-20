// Run from the repository root with the folder containing the WAVs and cue sheets.
import fs from 'node:fs'
import { spawn } from 'node:child_process'
import { once } from 'node:events'
import { chromium } from 'playwright-core'

function draw({ t, marks, name }) {
  const c = document.querySelector('canvas'),
    g = c.getContext('2d', { alpha: false })
  const phase = marks.findLastIndex((mark) => mark <= t),
    time = t - marks[phase]
  const z = name === 'zins',
    PI = Math.PI,
    accent = z ? '#5BF2CC' : '#bba2ff',
    amber = '#ffcb54',
    dim = '#abc1db'
  const ease = (a) => 1 - (1 - Math.max(0, Math.min(1, a))) ** 3
  const reveal = (delay = 0, duration = 0.72) => ease((time - delay) / duration)
  function rect(x, y, w, h, r, fill) {
    g.fillStyle = fill
    g.beginPath()
    g.roundRect(x, y, w, h, r)
    g.fill()
  }
  function text(str, x, y, size, fill = '#ffffff', align = 'center', weight = 890) {
    g.font = weight + ' ' + size + 'px Nunito'
    g.textAlign = align
    g.fillStyle = fill
    g.textBaseline = 'middle'
    g.fillText(str, x, y)
  }
  function arc(x, y, r, width, color, s = 0, e = 1) {
    if (e <= s) return
    g.strokeStyle = color
    g.lineWidth = width
    g.beginPath()
    g.arc(x, y, r, (s * 2 - 0.5) * PI, (e * 2 - 0.5) * PI)
    g.stroke()
  }
  function animate(d, fn) {
    const a = reveal(d)
    g.save()
    g.globalAlpha = a
    g.translate(0, 24 * (1 - a))
    fn()
    g.restore()
  }
  const bg = g.createRadialGradient(195, 230, 30, 320, 250, 1040)
  bg.addColorStop(0, z ? '#143d4d' : '#2e2c58')
  bg.addColorStop(1, '#0e1a31')
  rect(0, 0, 1200, 900, 0, bg)
  for (let i = 20; i < 1200; i += 40) for (let j = 20; j < 900; j += 40) rect(i, j, 3, 3, 2, '#ceddff15')
  rect(61, 56, 52, 52, 15, accent)
  text(z ? '%' : '€', 87, 85, 36, '#102842')
  text(z ? 'GAP 1    /    ZINSRECHNUNG' : 'GAP 2    /    BAUFINANZIERUNG', 132, 85, 27, accent, 'left')
  text('Bankly', 1138, 84, 38, '#fff', 'right', 1000)
  const title = (
    z
      ? [
          '90 Tage, 144 € Zinsen?',
          'Der Zinssatz gilt pro Jahr',
          'Zuerst die Jahreszinsen',
          'Wie lang liegt das Geld an?',
          'Ein Viertel des Jahres',
          'Nur ein Viertel der Zinsen',
          'Und bei 180 Tagen?',
        ]
      : [
          '600 € weniger Schulden?',
          'Der Kredit im ersten Monat',
          'Vom Jahr zum Monat',
          'Der Zinsanteil',
          'Die Tilgung',
          'Die neue Restschuld',
          'Was passiert im Monat 2?',
        ]
  )[phase]
  animate(0, () => text(title, 60, 195, 66, '#fff', 'left'))
  // Headline starts at the same left edge as the chapter label.
  function copy(i, arr) {
    const [label, formula, result, delay] = arr[i]
    animate(0.26, () => text(label, 565, 350, 34, dim, 'left', 750))
    animate(0.72, () => text(formula, 565, 432, 47, '#ffffff', 'left'))
    animate(delay, () => {
      rect(565, 497, 565, 118, 26, '#ffffff12')
      text(result, 598, 560, result.length > 15 ? 43 : 56, accent, 'left', 970)
    })
  }
  if (z) {
    const frac = [0.25, 1, 1, 0.25, 0.25, 0.25, 0.5]
    const from = frac[phase - 1] ?? 0,
      to = frac[phase],
      part = from + (to - from) * reveal(0.22, 1.35)
    const x = 281,
      y = 475
    for (let j = 0; j < 60; j++) arc(x, y, 202, j % 5 === 0 ? 16 : 6, '#a4ffe055', j / 60, j / 60 + 0.0016)
    for (let j = 0; j < 4; j++) {
      let start = j / 4 + 0.006,
        stop = (j + 1) / 4 - 0.006
      arc(x, y, 156, 56, '#446078', start, stop)
      arc(x, y, 156, 56, j === 0 ? amber : accent, start, Math.min(stop, part))
    }
    text(Math.round(part * 360), x, y - 13, 88)
    text('Zinstage', x, y + 53, 32, dim)
    copy(phase, [
      ['Anlagebetrag', '4.800 €', '144 € Zinsen?', 2.9],
      ['Zinssatz', '3 % pro Jahr', '360 Zinstage', 2.8],
      ['Jahreszinsen', '4.800 € × 0,03', '= 144 €', 4.2],
      ['Anlagedauer', '90 von 360 Tagen', 'Welcher Anteil?', 2.6],
      ['Zeitanteil', '90 ÷ 360', '= 0,25', 2.5],
      ['Zinsen vor Steuern', '144 € × 0,25', '= 36 €', 3.3],
      ['Jetzt bist du dran', '144 € × 180 ÷ 360', '= ? €', 1.8],
    ])
  } else {
    const ratio = (phase < 3 ? 0 : phase === 3 ? reveal(0.2, 1.05) : 1) / 3
    const x = 80,
      y = 370,
      k = 400
    text('Monatsrate', x + 200, y - 42, 33, dim)
    const w = Math.min(1, ease(t / 1.15))
    g.save()
    g.beginPath()
    g.roundRect(x, y, k * w, 140, 24)
    g.clip()
    rect(x, y, 400, 140, 0, phase < 4 ? '#6075ac' : accent)
    rect(x, y, ratio * k, 140, 0, amber)
    if (phase < 3) text('600 €', 280, 444, 62)
    else {
      text('200 €', x + 66, 444, 35, '#192943')
      text(phase < 4 ? '?' : '400 €', x + 267, 444, 47, phase < 4 ? '#fff' : '#192943')
    }
    g.restore()
    if (phase >= 3) {
      text('Zinsen', x + 66, 553, 30, amber)
      if (phase >= 4) text('Tilgung', x + 267, 553, 30, accent)
    } else text('Zinsen + Tilgung', x + 200, 560, 34, '#fff')
    if (phase >= 5) {
      rect(x, 595, 400, 4, 2, '#91a7fb55')
      const rest = 60000 - 400 * (phase === 5 ? reveal(0.4, 2) : 1)
      text(Math.round(rest).toLocaleString('de-DE') + ' € offen', x + 200, 640, 36, accent)
    }
    copy(phase, [
      ['Monatliche Rate', '600 €', 'Tilgung = ?', 1.6],
      ['Restschuld', '60.000 €', '4 % pro Jahr', 3.1],
      ['Zinsen im 1. Monat', '60.000 € × 0,04', '÷ 12 Monate', 3.7],
      ['Zinsen im 1. Monat', '2.400 € ÷ 12', '= 200 €', 0.85],
      ['Tilgung', '600 € − 200 €', '= 400 €', 1.15],
      ['Neue Restschuld', '60.000 € − 400 €', '= 59.600 €', 1.8],
      ['Zinsanteil im 2. Monat', '59.600 € × 0,04 ÷ 12', 'Mehr oder weniger?', 1.5],
    ])
  }
  for (let i = 0; i < 7; i++) {
    const x = 60 + i * 155
    rect(x, 726, 141, 7, 5, '#ffffff25')
    if (phase >= i) rect(x, 726, 141 * (phase > i ? 1 : time / (marks[i + 1] - marks[i])), 7, 5, accent)
  }
  return c.toDataURL('image/jpeg', 0.965).split(',')[1]
}

const folder = process.argv[2],
  fps = 24
const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM || '/usr/bin/chromium',
  args: ['--no-sandbox'],
})
try {
  const page = await browser.newPage()
  const file = 'node_modules/@fontsource-variable/nunito/files/nunito-latin-wght-normal.woff2'
  await page.setContent(
    '<style>@font-face{font-family:Nunito;font-weight:200 1000;src:url(data:font/woff2;base64,' +
      fs.readFileSync(file).toString('base64') +
      ')}</style><canvas width="1200" height="900"></canvas>',
  )
  await page.evaluate(() => document.fonts.load('900 38px Nunito').then(() => true))
  for (const name of ['zins', 'rate']) {
    const marks = JSON.parse(fs.readFileSync(folder + '/' + name + '.json'))
    const still = async (t) => Buffer.from(await page.evaluate(draw, { name, t, marks }), 'base64')
    fs.writeFileSync('public/filme/' + name + '.jpg', await still(4.6))
    if (process.argv.includes('--preview')) continue
    const out = spawn(
      'ffmpeg',
      [
        '-hide_banner',
        '-loglevel',
        'error',
        '-y',
        '-f',
        'image2pipe',
        '-vcodec',
        'mjpeg',
        '-framerate',
        String(fps),
        '-i',
        '-',
        '-i',
        folder + '/' + name + '.wav',
        '-c:v',
        'libx264',
        '-threads',
        '3',
        '-preset',
        'veryfast',
        '-crf',
        '19',
        '-pix_fmt',
        'yuv420p',
        '-c:a',
        'aac',
        '-af',
        'loudnorm=I=-16:TP=-1.5:LRA=8',
        '-ar',
        '44100',
        '-b:a',
        '112k',
        '-movflags',
        '+faststart',
        'public/filme/' + name + '.mp4',
      ],
      { stdio: ['pipe', 'ignore', 'inherit'] },
    )
    for (let i = 0; i < marks.at(-1) * fps; i++) {
      if (!out.stdin.write(await still(i / fps))) await once(out.stdin, 'drain')
    }
    out.stdin.end()
    if ((await once(out, 'close'))[0] !== 0) throw new Error(name)
    console.log(name + ' ready')
  }
} finally {
  await browser.close()
}
