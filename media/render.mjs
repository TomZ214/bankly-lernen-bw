// Run from the repository root with the folder containing the WAVs and cue sheets.
import fs from 'node:fs'
import { spawn } from 'node:child_process'
import { once } from 'node:events'
import { chromium } from 'playwright-core'

function draw({ t, marks, name, chapter }) {
  const c = document.querySelector('canvas'),
    g = c.getContext('2d', { alpha: false })
  const phase = marks.findLastIndex((mark) => mark <= t),
    time = t - marks[phase]
  const z = name === 'zins',
    PI = Math.PI,
    accent = chapter
      ? {
          tax: '#7eedc4',
          cash: '#71f3d0',
          rights: '#8eeaff',
          overdraft: '#71e9d6',
          rent: '#99eaff',
          deposits: '#78f0ce',
          card: '#72efd6',
          drawdown: '#81efe0',
          discount: '#d3b3ff',
          ticket: '#ffe092',
          compare: '#6ee4ff',
          stack: '#8bf6c9',
          market: '#82eff7',
          flow: '#c2afff',
          duo: '#8bd7ff',
          ring: '#63f2cf',
          line: '#ffca85',
        }[chapter.kind]
      : z
        ? '#5BF2CC'
        : '#bba2ff',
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
  bg.addColorStop(
    0,
    chapter
      ? {
          tax: '#154458',
          cash: '#164359',
          rights: '#323663',
          overdraft: '#164963',
          rent: '#323962',
          deposits: '#15425e',
          card: '#224269',
          drawdown: '#184c62',
          discount: '#3e2956',
          ticket: '#22415c',
          compare: '#153f57',
          stack: '#114846',
          market: '#283864',
          flow: '#342c60',
          duo: '#1e4270',
          ring: '#0e4450',
          line: '#412d51',
        }[chapter.kind]
      : z
        ? '#143d4d'
        : '#2e2c58',
  )
  bg.addColorStop(1, '#0e1a31')
  rect(0, 0, 1200, 900, 0, bg)
  for (let i = 20; i < 1200; i += 40) for (let j = 20; j < 900; j += 40) rect(i, j, 3, 3, 2, '#ceddff15')
  rect(61, 56, 52, 52, 15, accent)
  text(chapter ? chapter.symbol : z ? '%' : '€', 87, 85, 36, '#102842')
  text(
    chapter ? chapter.chapter : z ? 'GAP 1    /    ZINSRECHNUNG' : 'GAP 2    /    BAUFINANZIERUNG',
    132,
    85,
    27,
    accent,
    'left',
  )
  text('Bankly', 1138, 84, 38, '#fff', 'right', 1000)
  function fit(str, x, y, size, color = '#fff', align = 'center', max = 440, weight = 900) {
    g.font = weight + ' ' + size + 'px Nunito'
    const width = g.measureText(str).width
    text(str, x, y, Math.min(size, (size * max) / Math.max(1, width)), color, align, weight)
  }
  const euro = (n) => new Intl.NumberFormat('de-DE', { maximumFractionDigits: 2 }).format(n) + ' €'
  function chapterDiagram() {
    const { graph, kind } = chapter
    const navy = '#102842',
      soft = '#ffffff16',
      pen = '#7696bb'
    const left = 64,
      mid = 280
    const [heading, label, formula, outcome] = chapter.scenes[phase]
    // Keep the calculation above the two caption lines, even with mobile controls open.
    const lift = chapter.captionLine === 66 ? 70 : 0
    animate(0, () => fit(heading, 60, 195 - lift / 2, 66, '#fff', 'left', 1080))
    animate(0.26, () => fit(label, 565, 348 - lift, 34, dim, 'left', 560, 760))
    animate(0.7, () => fit(formula, 565, 432 - lift, 47, '#ffffff', 'left', 566))
    const wait =
      chapter.revealAt?.[phase] ??
      (kind === 'cash'
        ? [2.35, 6.4, 3.6, 4.8, 2.35, 2.1, 2.35][phase]
        : Math.min(2.35, (marks[phase + 1] - marks[phase]) * 0.43))
    animate(wait, () => {
      rect(565, 497 - lift, 565, 118, 26, '#ffffff12')
      const tone = kind === 'card' && phase === 0 ? '#ffb49d' : accent
      fit(outcome, 594, 560 - lift, 54, tone, 'left', 507, 970)
    })
    function meter(y, n, max, title, value, color, part) {
      fit(title, left, y, 33, dim, 'left', 260, 780)
      fit(value, 496, y, 34, color, 'right', 165)
      rect(left, y + 29, 432, 36, 14, soft)
      if (part > 0) rect(left, y + 29, ((432 * n) / max) * part, 36, 14, color)
    }
    const intro = ease(t / 1.05)
    if (kind === 'drawdown') {
      const [limit, first, next, rate] = graph
      const blue = '#92b8ff'
      const april = limit - first
      const may = april - next
      if (phase === 0) {
        // A little building site. The crane lowers the roof onto the new house.
        const path = (points, color, width = 0) => {
          g.beginPath()
          for (const [x, y] of points) g.lineTo(x, y)
          if (width) {
            g.lineWidth = width
            g.strokeStyle = color
            g.stroke()
          } else {
            g.fillStyle = color
            g.fill()
          }
        }
        const landed = reveal(1.35, 3.45)
        const raised = reveal(5, 1.65)
        const x = 278 - 76 * (1 - intro) + 82 * raised
        const y = 362 - 62 * (1 - landed)
        const cable = y - 32 - 60 * raised
        rect(64, 534, 432, 20, 10, '#0f2a45')
        for (const [cx, h] of [[121, 106], [82, 73], [375, 94]]) {
          rect(cx - 5, 490, 10, 46, 3, '#699cb2')
          for (const v of [0, 29]) path([[cx, 492 - h + v], [cx - 44, 475 + v], [cx + 44, 475 + v]], '#32899a')
        }
        // Lattice mast and jib.
        for (let i = 0; i < 7; i++) {
          const a = 261 + i * 39
          path([[413, a], [447, a + 39], [413, a + 39], [447, a]], '#e99d45', 5)
        }
        for (const a of [406, 445]) rect(a, 247, 10, 287, 3, amber)
        for (let i = 0; i < 7; i++) {
          const a = 181 + i * 44
          path([[a, 250], [a + 22, 227], [a + 44, 250]], '#eeaa51', 5)
        }
        rect(175, 222, 321, 8, 4, '#ffe49a')
        rect(175, 247, 321, 10, 5, amber)
        rect(386, 258, 69, 54, 7, amber)
        rect(393, 265, 36, 30, 4, navy)
        rect(435, 265, 12, 30, 3, navy)
        rect(393, 516, 75, 20, 5, pen)
        rect(x - 3, 252, 6, cable - 252, 3, '#c6e7fa')
        rect(x - 17, 243, 34, 20, 5, '#d78a3b')
        rect(x - 12, cable - 7, 24, 21, 6, amber)
        if (raised < 1)
          path([[x - 81, y + 53], [x, cable + 8], [x + 81, y + 53]], '#d8edff', 5 * (1 - raised))
        animate(0, () => {
          rect(190, 424, 175, 109, 3, '#ffefce')
          rect(190, 424, 175, 16, 2, '#c1d6de')
          rect(255, 462, 46, 71, 5, '#285573')
          rect(285, 494, 8, 8, 4, amber)
          for (const a of [202, 313]) {
            rect(a, 458, 40, 43, 4, '#287091')
            rect(a + 5, 464, 13, 30, 2, '#84e1ed')
            rect(a + 22, 464, 13, 30, 2, '#84e1ed')
          }
          rect(169, 529, 215, 10, 4, pen)
        })
        const center = 278 - 76 * (1 - intro)
        path([[center - 109, y + 63], [center, y - 13], [center + 109, y + 63]], '#1eaeab')
        path([[center - 109, y + 63], [center, y - 13], [center + 109, y + 63]], accent, 12)
        rect(center - 16, y + 16, 32, 32, 16, '#175b75')
      } else if (phase === 1) {
        // The end of the free period is fixed between March and April.
        for (const [i, month] of ['Jan', 'Feb', 'Mär', 'Apr', 'Mai'].entries()) {
          const x = left + i * 88
          const color = i < 3 ? blue : accent
          animate(i < 3 ? i * 0.38 : 3.42 + (i - 3) * 0.6, () => {
            rect(x, 310, 78, 93, 12, '#edf6ff')
            rect(x, 310, 78, 29, 9, color)
            for (const offset of [16, 53]) rect(x + offset, 299, 9, 24, 3, '#7697b0')
            text(month, x + 39, 373, 30, navy)
          })
        }
        animate(1.34, () => {
          rect(left, 424, 254, 5, 3, blue)
          text('0 €', 191, 473, 40, blue)
        })
        animate(wait, () => {
          rect(328, 424, 166, 5, 3, accent)
          text('0,2 %', 411, 473, 40, accent)
        })
      } else if (phase < 6) {
        // Each tile represents €60,000. The third one switches sides on 1 May.
        const paid = phase === 2 ? first * reveal(0.7, 1.65)
          : phase === 3 ? first : phase === 4 ? first + next * reveal(1.1, 1.95) : first + next
        const share = (paid / limit) * 5
        rect(left, 234, 428, 68, 18, soft)
        text('Zusage', 86, 270, 37, '#fff', 'left')
        text(euro(limit), 473, 270, 36, '#fff', 'right')
        for (let i = 0; i < 5; i++) {
          const x = left + i * 87
          const used = Math.max(0, Math.min(1, share - i))
          rect(x, 328, 78, 71, 12, accent)
          if (used > 0) rect(x, 328 - 10 * Math.sin(PI * used), 78, used * 71, 12, blue)
          // Mark money already used with a tick as well as a separate colour.
          if (used === 1) {
            g.beginPath()
            g.moveTo(x + 21, 365)
            g.lineTo(x + 34, 377)
            g.lineTo(x + 58, 350)
            g.strokeStyle = navy
            g.lineWidth = 8
            g.stroke()
          }
        }
        const row = (y, title, amount, color) => {
          rect(left, y - 12, 24, 24, 7, color)
          text(title, 104, y + 2, 33, color, 'left')
          if (paid === 0 || paid === first || paid === first + next)
            text(euro(amount), 492, y + 2, 37, color, 'right')
        }
        row(457, 'Abgerufen', paid, blue)
        row(523, 'Noch bereit', limit - paid, accent)
      } else {
        const max = april * rate
        meter(274, max, max, 'April', euro(max), blue, reveal(0.08))
        meter(434, may * rate, max, 'Mai', euro(may * rate), accent, reveal(0.65))
      }
    } else if (kind === 'card') {
      const [amount, claim] = graph
      const coral = '#ffab92'
      const dot = (x, y, r, color) => rect(x - r, y - r, r * 2, r * 2, r, color)
      const row = (y, label, value, color, delay) => animate(delay, () => {
        rect(left, y - 45, 432, 90, 21, soft)
        fit(label, 87, y + 2, 34, '#fff', 'left', 205)
        fit(value, 472, y + 2, 42, color, 'right', 168)
      })
      if (phase === 0) {
        // A fictional card. The warning appears as the narration reaches the theft.
        g.save()
        g.translate(266, 389 + 60 * (1 - intro) + 6 * Math.sin(time * 1.7))
        g.rotate(-0.09 + 0.26 * (1 - intro) + 0.024 * Math.sin(time * 1.25))
        const face = g.createLinearGradient(-192, -117, 180, 118)
        face.addColorStop(0, '#aaffea')
        face.addColorStop(1, '#16c9b0')
        rect(-193, -108, 386, 242, 30, '#07182e80')
        rect(-193, -119, 386, 242, 30, '#16899a')
        rect(-193, -122, 386, 238, 30, face)
        g.save()
        g.clip()
        for (let i = 0; i < 6; i++) arc(195, -4, 66 + i * 19, 9, '#ffffff38')
        rect(-392 + 794 * reveal(0.25, 2.8), -175, 75, 350, 8, '#ffffff40')
        g.restore()
        rect(-153, -43, 76, 57, 11, '#b57528')
        rect(-153, -46, 76, 57, 11, '#ffde8a')
        rect(-153, -20, 76, 5, 2, '#c58632')
        rect(-131, -46, 32, 57, 7, '#c58632')
        rect(-126, -46, 22, 57, 6, '#ffe8ad')
        for (let i = 0; i < 4; i++) dot(-145 + 27 * i, 69, 8, navy)
        text('MARA', 151, 70, 32, navy, 'right')
        g.restore()
        const alert = reveal(3.35)
        if (alert) {
          dot(432, 273, 61 * alert, navy)
          dot(432, 273, 53 * alert, amber)
          text('!', 432, 279, 76 * alert, navy)
        }
      } else if (phase === 1) {
        animate(0.15, () => {
          rect(left, 241, 432, 128, 24, soft)
          text('PIN', 100, 308, 44, '#fff', 'left')
          for (let i = 0; i < 4; i++) {
            const x = 238 + 64 * i
            dot(x, 305, 23, navy)
            dot(x, 305, 16 * reveal(0.45 + i * 0.29, 0.38), accent)
          }
        })
        row(466, 'Zustimmung', 'Nein', coral, wait)
      } else if (phase === 2) {
        row(279, 'Abhebung', '−' + euro(amount), coral, 0)
        row(391, 'Erstattung', '+' + euro(amount), accent, 2.2)
        animate(wait, () => {
          rect(left, 471, 432 * reveal(wait), 5, 2, pen)
          text('Differenz', 87, 521, 34, dim, 'left')
          text(euro(0), 472, 521, 42, '#fff', 'right')
        })
      } else if (phase === 3 || phase === 6) {
        // Use the same point on the time line for the report in both scenes.
        const after = phase === 6
        const first = after ? 383 : 258
        const last = first + 125
        const color = after ? accent : amber
        const part = reveal(after ? 0.3 : 1.65, 1.65)
        rect(104, 255, 9, 258, 5, soft)
        rect(104, first, 9, part * 125, 5, color)
        for (const [y, time, label] of [[258, '10:10', 'Abhebung'], [383, '10:15', 'Sperranzeige'], [508, '10:20', 'Neue Nutzung']]) {
          const active = y >= first && y <= last
          const tone = active ? color : pen
          animate(y === last ? (after ? 1.2 : 2.6) : 0, () => {
            dot(109, y, 23, navy)
            dot(109, y, 16, tone)
            fit(time, 145, y + 1, 38, tone, 'left', 100)
            fit(label, 260, y + 1, 34, active ? '#fff' : dim, 'left', 239)
          })
        }
      } else if (phase === 4) {
        for (const [i, label] of ['Karte und PIN', 'Verlust erkennbar', 'Nur leicht fahrlässig'].entries()) {
          animate([0.15, 1.8, 3.75][i], () => {
            const y = 273 + 112 * i
            rect(left, y - 45, 432, 90, 21, soft)
            dot(111, y, 27, accent)
            text(String(i + 1), 111, y + 2, 35, navy)
            fit(label, 160, y + 1, 33, '#fff', 'left', 319)
          })
        }
      } else {
        // The golden part is a separate claim, on the same scale as the refund.
        const scale = 432 / amount
        const split = reveal(1.05, 1.45)
        const cut = claim * scale
        row(273, 'Erstattung', '+' + euro(amount), accent, 0)
        rect(left, 356, 432 - cut, 72, [14, 0, 0, 14], accent)
        rect(496 - cut, 356 + 104 * split, cut, 72, [0, 14, 14, 0], amber)
        animate(2.35, () => fit('Schadenersatz  −' + euro(claim), left, 497, 35, amber, 'left', 352))
        animate(wait, () => text(euro(amount - claim), left + (432 - cut) / 2, 393, 44, navy))
      }
    } else if (kind === 'deposits') {
      g.save()
      g.translate(0, -lift)
      const [lea, tim, joint, limit] = graph
      const blue = '#96d5ff'
      const people = [['Lea', lea, accent], ['Tim', tim, blue]]
      const person = (x, y, color) => {
        rect(x - 13, y - 27, 26, 26, 13, color)
        rect(x - 24, y + 4, 48, 22, [22, 22, 6, 6], color)
      }
      if (phase === 0) {
        const accounts = [...people, ['Beide', joint, '#fff']]
        accounts.forEach(([label, amount, color], i) => {
          animate(0.1 + i * 0.55, () => {
            const y = 331 + i * 119
            rect(left, y - 48, 432, 96, 21, soft)
            if (i < 2) person(119, y, color)
            else {
              person(105, y, accent)
              person(133, y, blue)
            }
            text(label, 166, y + 2, 35, color, 'left')
            text(euro(amount), 476, y + 2, 39, '#fff', 'right')
          })
        })
      } else if (phase === 1 || phase === 2) {
        const split = phase === 2
        text(split ? 'Gemeinsam' : 'Reguläre Grenze', mid, 304, 35, dim)
        text(euro(split ? joint : limit), mid, 368, 56)
        const move = split ? reveal(1.55, 1.7) : 1
        people.forEach(([label, , color], i) => {
          const x = mid + (i ? 1 : -1) * 114
          animate(split ? 0 : 0.8 + i * 0.4, () => {
            rect(x - 102, 487, 204, 151, 21, soft)
            person(x - 46, 594, color)
            text(label, x + 26, 596, 36, color)
          })
          if (split) {
            const px = mid + (i ? 1 : -1) * (80 + 34 * move)
            const y = 419 + 111 * move
            const w = 154 + 30 * move
            rect(px - w / 2, y - 10 - 21 * move, w, 20 + 42 * move, 10, color)
            if (move === 1) animate(3.25, () => text(euro(joint / 2), x, 532, 36, navy))
          } else animate(2 + i * 0.4, () => text(euro(limit), x, 531, 35, '#fff'))
        })
      } else if (phase < 6) {
        // Both balances use the same scale. Only the part above Lea's limit drops out of the total.
        const scale = 432 / (lea + joint / 2)
        const boundary = left + limit * scale
        const trim = phase === 5 ? reveal(0.3, 1.2) : 0
        text(euro(limit), boundary, 296, 33, '#fff')
        people.forEach(([label, own, color], i) => {
          const y = 358 + 165 * i
          const add = phase === 3 + i ? reveal(0.52, 1.75) : phase > 3 + i ? 1 : 0
          const total = own + (joint / 2) * add
          const excess = Math.max(0, total - limit) * (1 - trim)
          const covered = Math.min(total, limit)
          text(label, left, y, 38, color, 'left')
          text(euro(Math.round(covered + excess)), left + 110, y, 36, '#fff', 'left')
          rect(left, y + 30, limit * scale, 59, 12, soft)
          rect(left, y + 30, covered * scale, 59, 12, color)
          if (excess > 0) rect(boundary, y + 30, excess * scale, 59, [0, 12, 12, 0], amber)
          if (add > 0 && phase < 5) rect(left + own * scale - 2, y + 30, 5, 59, 2, navy)
        })
        for (let y = 326; y < 611; y += 21) rect(boundary - 2, y, 5, 13, 2, '#fff')
        const caption = ['Über der Grenze', 'Spielraum bei Tim', 'Gedeckt'][phase - 3]
        const value = [lea + joint / 2 - limit, limit - tim - joint / 2, limit + tim + joint / 2][phase - 3]
        animate(wait, () => {
          text(caption, left, 641, 30, dim, 'left')
          text(euro(value), 496, 641, 34, phase === 3 ? amber : '#fff', 'right')
        })
      } else {
        for (const [i, title] of ['Einlagen', 'Fondsanteile'].entries()) {
          animate(0.2 + i * 0.7, () => {
            const y = 377 + i * 166
            rect(left, y - 63, 432, 126, 23, soft)
            text(title, 91, y, 40, '#fff', 'left')
            rect(393, y - 40, 80, 80, 40, i ? blue : accent)
            text('?', 433, y + 3, 53, navy)
          })
        }
      }
      g.restore()
    } else if (kind === 'rent') {
      const [amount, current, next] = graph
      const monthly = amount / (current.length + next.length)
      if (phase === 0) {
        animate(0.1, () => {
          rect(left, 302, 432, 319, 27, '#ecf7ff')
          rect(left, 302, 432, 84, [27, 27, 0, 0], accent)
          text('Gutschrift', 95, 347, 35, navy, 'left')
          text('01.11.', 464, 347, 32, navy, 'right')
          text('Büromiete', mid, 558, 36, navy)
          for (let i = 0; i < 13; i++) rect(92 + i * 30, 511, 16, 4, 2, pen)
        })
        animate(0.95, () => text('+ ' + euro(amount), mid, 455, 64, '#007256'))
      } else if (phase === 6) {
        for (const [i, title] of ['Miete', 'Kaution'].entries()) {
          animate(0.2 + i * 0.85, () => {
            const y = 301 + 185 * i
            rect(left, y, 432, 153, 22, soft)
            rect(left, y + 12, 10, 129, 5, i ? amber : accent)
            text(title, left + 36, y + 47, 41, i ? amber : accent, 'left')
            text(i ? 'Rückzahlung' : 'Büronutzung', left + 36, y + 104, 34, '#fff', 'left')
          })
        }
      } else {
        const january = phase === 5
        const moved = january ? reveal(0.8, 1.7) : 0
        // Move the January rent from the deferred balance to earned income.
        function month(name, x, y, color, paid) {
          rect(x, y, 99, 112, 15, color)
          rect(x + 5, y + 43, 89, 64, 10, navy)
          text(name, x + 50, y + 24, 29, navy)
          fit(paid ? euro(monthly) : '?', x + 50, y + 77, 31, '#fff', 'center', 81)
        }
        const priced = phase > 2 || (phase === 2 && time >= wait)
        const top = january ? 'Ertrag im Januar' : 'Laufendes Jahr'
        text(top, left, 290, 32, accent, 'left')
        if (!january) current.forEach((name, i) => {
          animate(phase === 1 ? 0.3 + i * 0.27 : 0, () =>
            month(name, left + i * 111, 320, phase === 4 ? pen : accent, priced),
          )
        })
        if (phase === 3 || phase === 4)
          animate(phase === 3 ? wait : 0.4, () => text(euro(current.length * monthly), 494, 378, 43, accent, 'right'))
        if (january) animate(2.5, () => text('+ ' + euro(monthly), 494, 378, 43, accent, 'right'))
        const cut = phase === 1 ? reveal(3, 0.9) : 1
        if (cut > 0) {
          rect(left, 467, 432 * cut, 4, 2, dim)
          if (!january) {
            rect(215, 446, 130, 45, 12, '#172642')
            text('31.12.', mid, 470, 31)
          }
        }
        text(january ? 'Noch passiv abgegrenzt' : 'Folgejahr', left, 653, 31, amber, 'left')
        if (phase === 4) animate(wait, () => text(euro(next.length * monthly), 494, 653, 37, amber, 'right'))
        next.forEach((name, i) => {
          const part = i === 0 ? moved : 0
          const color = part === 1 ? accent : phase === 3 ? pen : amber
          animate(phase === 1 ? 0.9 + i * 0.32 : 0, () =>
            month(name, left + i * 111, 504 - 184 * part, color, priced),
          )
        })
      }
    } else if (phase === 6 && kind !== 'market' && kind !== 'overdraft') {
      const a = reveal(0, 1.3)
      arc(mid, 465, 157, 25, soft)
      arc(mid, 465, 157, 25, accent, 0, a * 0.75)
      arc(mid, 465, 157, 25, amber, 0.765, 0.765 + a * 0.225)
      animate(0.1, () => text('?', mid, 447, 159, '#fff'))
      animate(0.5, () => text('Dein Fall', mid, 551, 31, dim))
    } else if (kind === 'overdraft') {
      const [balance, limit, normal, higher, days, newBalance, newLimit] = graph
      const transfer = phase === 6
      const shift = transfer ? reveal(0, 1.1) : 0
      const cut = 432 * ((1 - shift) * (limit / balance) + shift * (newLimit / newBalance))
      const x = left + cut
      const split = phase === 0 ? reveal(0.85) : phase === 1 ? reveal(wait) : 1
      const w = 432 * intro
      rect(left, 365, 432, 76, 15, soft)
      rect(left, 365, w, 76, 15, accent)
      if (split > 0) {
        rect(x, 365, (432 - cut) * split, 76, 15, amber)
        rect(x - 4, 365, 8, 76, 4, navy)
        g.save()
        g.globalAlpha = split
        rect(x - 3, 330, 6, 128, 3, '#fff')
        text(phase && !transfer ? 'Limit ' + euro(limit) : 'Limit', x, 303, 33)
        text('Dispo', left + cut / 2, 405, 36, navy)
        const known = !transfer && (phase > 2 || (phase === 2 && time >= wait))
        text(known ? euro(balance - limit) : '?', x + (432 - cut) / 2, 405, 31, navy)
        g.restore()
      }
      if (transfer) {
        animate(0.7, () => text('Über dem Limit', mid, 534, 33, dim))
        animate(wait, () => text(euro(newBalance) + ' − ' + euro(newLimit), mid, 600, 43, amber))
      } else if (phase < 2) {
        animate(0.65, () => text('Sollsaldo', mid, 535, 34, dim))
        animate(1.05, () => text(euro(balance), mid, 604, 60))
      } else {
        // Keep each part of the balance paired with its own annual rate and interest.
        if (phase >= 3) text(days + ' Tage', left, 303, 33, dim, 'left')
        function part(i, amount, rate, color) {
          const y = 491 + i * 96
          const step = 3 + i
          const active = phase === step || phase === 5
          const interest = (amount * rate * days) / 36000
          rect(left, y, 432, 81, 17, active ? color : soft)
          rect(left, y + 12, 9, 57, 4, color)
          const ink = active ? navy : color
          text(euro(amount), left + 27, y + 42, 34, ink, 'left')
          if (phase >= step) {
            text(rate + ' % p. a.', 293, y + 42, 27, ink)
            const show = phase === step ? wait : 0
            animate(show, () => text('→ ' + euro(interest), 475, y + 42, 35, ink, 'right'))
          } else text(i ? 'über dem Limit' : 'im Dispo', 475, y + 42, 30, dim, 'right')
        }
        part(0, limit, normal, accent)
        if (phase === 2) animate(wait, () => part(1, balance - limit, higher, amber))
        else part(1, balance - limit, higher, amber)
      }
    } else if (kind === 'rights') {
      const [old, issue] = graph
      const prices = [old, old, old, issue]
      const mixed = (3 * old + issue) / prices.length
      const right = old - mixed
      function certificate(x, y, caption, value, color) {
        rect(x - 98, y - 96, 196, 192, 20, color)
        rect(x - 89, y - 87, 178, 174, 14, navy)
        fit(caption, x, y - 46, 29, color, 'center', 162)
        text(value, x, y + 9, 47)
        rect(x - 56, y + 49, 82, 6, 3, pen)
        rect(x - 56, y + 62, 58, 6, 3, pen)
        arc(x + 46, y + 55, 10, 7, color)
      }
      if (phase === 0) {
        animate(0.1, () => certificate(166, 446, 'Altkurs', euro(old), accent))
        animate(2.3, () => certificate(395, 446, 'Bezugspreis', euro(issue), amber))
        animate(4.8, () => text('Differenz ≠ Gewinn', mid, 613, 37, amber))
      } else if (phase === 1 || phase === 5) {
        const proof = phase === 5
        for (let i = 0; i < 3; i++) {
          const x = left + 148 * i
          animate(0.25 * i, () => {
            rect(x, 310, 136, 97, 15, proof ? amber : accent)
            text(proof ? 'Recht' : 'Altaktie', x + 68, 339, 27, navy)
            text(proof ? euro(right) : String(i + 1), x + 68, 377, 35, navy)
          })
          if (!proof)
            animate(1.05 + 0.32 * i, () => {
              rect(x + 7, 419, 122, 50, 12, amber)
              text('1 Recht', x + 68, 445, 27, navy)
            })
        }
        animate(2.4, () => {
          const y = proof ? 433 : 493
          g.strokeStyle = dim
          g.lineWidth = 4
          g.beginPath()
          g.moveTo(132, y)
          g.lineTo(mid, y + 36)
          g.lineTo(428, y)
          g.moveTo(mid, y)
          g.lineTo(mid, y + 49)
          g.stroke()
        })
        if (proof) {
          animate(2.7, () => text('Rechte im Wert von ' + euro(3 * right), mid, 519, 32, amber))
          animate(3.55, () => text('+ ' + euro(issue) + ' Bezugspreis', mid, 581, 33, accent))
          animate(wait, () => text('= ' + euro(mixed), mid, 649, 46))
        } else animate(3.1, () => certificateLabel('1 neue Aktie', accent))
      } else if (phase === 2 || phase === 3) {
        const blend = phase === 3 ? reveal(1.05, 2.1) : 0
        text(phase === 2 ? 'Vor der Verteilung' : 'Vier gleiche Anteile', mid, 303, 34, dim)
        prices.forEach((value, i) => {
          const x = left + i * 111
          const amount = value + (mixed - value) * blend
          const h = amount * 3.55 * (phase === 2 ? reveal(i === 3 ? 3.1 : 0.36 * i) : 1)
          const color = i === 3 && blend < 1 ? amber : accent
          if (h > 0) rect(x, 625 - h, 97, h, 12, color)
          if (h > 55 && (blend === 0 || blend === 1))
            fit(euro(Math.round(amount)), x + 48, 654 - h, 30, navy, 'center', 91)
          text(phase === 2 ? (i === 3 ? 'neu' : 'alt') : String(i + 1), x + 48, 661, 29, dim)
        })
      } else {
        const a = reveal(0.7, 1.3)
        certificate(168, 441, 'Aktie', euro(Math.round(old - a * right)), accent)
        animate(1.8, () => certificate(395, 441, 'Recht', euro(right), amber))
        animate(2.75, () => certificateLabel(euro(mixed) + ' + ' + euro(right) + ' = ' + euro(old), accent))
      }
      function certificateLabel(caption, color) {
        rect(left, 568, 432, 86, 17, soft)
        text(caption, mid, 613, 37, color)
      }
    } else if (kind === 'cash') {
      const [start, deposit, payout, transfer, notes, coins] = graph
      const subtotal = start + deposit - payout,
        expected = subtotal + transfer,
        counted = notes + coins
      const coral = '#ff9f91'
      function bill(x, y) {
        rect(x, y, 180, 86, 10, '#259d90')
        rect(x + 6, y + 6, 168, 74, 7, accent)
        arc(x + 90, y + 43, 29, 5, '#259d90')
        text('€', x + 90, y + 44, 38, navy)
        for (const dx of [18, 143]) rect(x + dx, y + 19, 19, 48, 6, '#259d90')
      }
      if (phase === 0 || phase === 3) {
        const counting = phase === 3
        rect(left, 336, 432, 253, 28, '#668baa')
        rect(left + 9, 345, 414, 225, 22, navy)
        rect(left + 236, 346, 8, 224, 3, '#668baa')
        for (let i = 0; i < 5; i++) {
          animate(0.18 * i, () => bill(96, 453 - i * 18))
          animate((counting ? 3.2 : 0.4) + 0.18 * i, () => {
            const y = 500 - i * 23
            rect(345, y, 105, 38, 19, '#ed9431')
            rect(345, y - 8, 105, 34, 18, amber)
          })
        }
        animate(counting ? 4.1 : 1.3, () => text('€', 398, 418, 29, navy))
        text('Scheine', 186, 304, 32, dim)
        text('Münzen', 398, 304, 32, dim)
        animate(1.4, () => text(counting ? euro(notes) : '?', 186, 641, 41, accent))
        animate(counting ? 4.2 : 1.4, () => text(counting ? euro(coins) : '?', 398, 641, 41, amber))
      } else if (phase === 2) {
        text('Tresor', mid, 298, 32, dim)
        rect(119, 332, 322, 120, 22, pen)
        rect(131, 344, 298, 96, 14, navy)
        rect(154, 382, 252, 19, 8, '#08192b')
        const travel = reveal(1.1, 1.6)
        rect(left, 542, 432, 105, 20, pen)
        rect(left + 10, 552, 412, 85, 13, navy)
        bill(mid - 90, 390 + 163 * travel)
        rect(left, 597, 432, 50, 15, pen)
        rect(224, 615, 112, 12, 6, navy)
        animate(1.7, () => text('+ ' + euro(transfer), mid, 492, 42, accent))
        text('Schalterkasse', mid, 682, 31, dim)
      } else {
        const movements = phase === 1,
          proof = phase === 5
        const rows = movements
          ? [
              ['Start', euro(start), '#fff', 0],
              ['Einzahlung', '+ ' + euro(deposit), accent, 3.2],
              ['Auszahlung', '− ' + euro(payout), coral, 5.6],
              ['Zwischenstand', euro(subtotal), amber, wait],
            ]
          : [
              ['Ist', euro(counted), '#fff', 0],
              proof
                ? ['Fehlbetrag', '+ ' + euro(expected - counted), amber, 0.65]
                : ['Soll', '− ' + euro(expected), dim, 0.65],
              proof
                ? ['Soll', euro(expected), accent, wait]
                : ['Differenz', '−' + euro(expected - counted), coral, wait],
            ]
        rect(left, 282, 432, 381, 24, soft)
        rows.forEach(([label, amount, color, delay], i) => {
          const y = 336 + i * (movements ? 89 : 132)
          animate(delay, () => {
            if (i === rows.length - 1) rect(87, y - 48, 385, 3, 1, pen)
            fit(label, 88, y, 33, dim, 'left', 210)
            fit(amount, 472, y, 40, color, 'right', 166)
          })
        })
      }
    } else if (kind === 'tax') {
      const [gross, free, pct] = graph
      const base = gross - free
      const tax = (base * pct) / 100
      const show = (step, lag = 0) => (phase > step ? 1 : phase === step ? reveal(lag) : 0)
      text('Zinsgutschrift', mid, 297, 32, dim)
      text(euro(gross), mid, 350, 55)
      for (let i = 0; i < gross / 100; i++) {
        const x = left + (i % 6) * 73,
          y = 400 + Math.floor(i / 6) * 55
        rect(x, y, 66, 48, 9, soft)
        const part = i < free / 100,
          a = show(part ? 1 : 2, 0.25 + 0.1 * (part ? i : i - free / 100))
        if (a > 0) rect(x, y + 48 * (1 - a), 66, 48 * a, 9, part ? accent : amber)
      }
      if (phase === 0) text('Ein Feld = 100 €', mid, 570, 32, dim)
      if (phase >= 1) {
        fit('Freigestellt', left, 547, 29, accent, 'left')
        text(euro(free), 492, 547, 34, accent, 'right')
      }
      if (phase >= 2) {
        fit('Steuerpflichtig', left, 598, 29, amber, 'left')
        text(euro(base), 492, 598, 34, amber, 'right')
      }
      if (phase >= 3) {
        const pctWidth = (432 * pct) / 100
        rect(left, 635, 432, 41, 12, soft)
        rect(left, 635, pctWidth * show(3, 0.3), 41, 12, amber)
        text(pct + ' %', left + pctWidth / 2, 658, 27, navy)
        if (phase >= 4) fit(euro(tax) + ' Steuer', 343, 658, 28)
      }
    } else if (kind === 'discount') {
      const [unit, fee, discount, count] = graph
      const base = (unit * fee) / 100
      const remaining = base * (1 - discount / 100)
      const move = phase === 2 ? reveal(0.3, 1.35) : phase > 2 ? 1 : 0
      const cut = (move * discount) / 100
      const y = 458
      for (let j = 0; j < 20; j++) {
        const a = j / 20 + 0.003,
          b = (j + 1) / 20 - 0.003
        const part = j < (20 * discount) / 100
        const r = 146 + (part ? move * 18 : 0)
        arc(mid, y, r, 36, soft, a, b)
        if (phase > 0)
          arc(
            mid,
            y,
            r,
            36,
            part && a < cut ? amber : accent,
            a,
            Math.min(b, phase === 1 ? reveal(0.1, 1.1) : 1),
          )
      }
      text(phase === 0 ? 'Anteilswert' : 'Aufschlag', mid, y - 32, 31, dim)
      const value =
        phase === 0 ? euro(unit) : phase < 3 ? euro(base) : remaining.toFixed(2).replace('.', ',') + ' €'
      fit(value, mid, y + 26, 53, '#fff', 'center', 224)
      if (phase < 2) text(phase === 0 ? 'Was wird billiger?' : '100 % des Aufschlags', mid, 673, 33, accent)
      else if (phase === 5)
        fit(
          count + ' × ' + (base - remaining).toFixed(2).replace('.', ',') + ' €' + ' gespart',
          mid,
          673,
          33,
          amber,
        )
      else {
        fit(discount + ' % Rabatt', left, 673, 30, amber, 'left', 210)
        fit(100 - discount + ' % bleiben', 499, 673, 30, accent, 'right', 211)
      }
    } else if (kind === 'ticket') {
      const cash = name === 'liquiditaet'
      const start = cash ? [0, 2, 3, 3] : [0, 2, 4, 4]
      const rows =
        cash && phase >= 4
          ? [
              ['Anfang', 3200],
              ['Eingang', 0],
              ['Zahlung', -4200],
              ['Fehlbetrag', 1000],
            ]
          : graph
      rect(62, 278, 438, 392, 25, '#ffffff0f')
      rect(62, 278, 438, 65, 21, accent)
      text(cash ? 'Firmenkonto' : 'Abrechnung', mid, 313, 32, navy)
      for (let i = 0; i < 4; i++) {
        const [title, n] = rows[i],
          hidden = phase < start[i] || (cash && phase === 4 && i === 3)
        const y = 390 + i * 71
        if (i === 3) for (let j = 87; j < 472; j += 21) rect(j, y - 38, 10, 3, 1, pen)
        fit(title, 86, y, 31, i === 3 ? accent : dim, 'left', 208)
        const delay = phase === start[i] || (cash && phase === 4) ? (i === 3 ? wait : 0.35) : 0
        const c = i === 3 ? accent : n < 0 ? amber : '#fff'
        if (hidden) text('?', 474, y, 33, dim, 'right')
        else
          animate(delay, () =>
            fit((n > 0 && i !== 0 && i !== 3 ? '+' : '') + euro(n), 474, y, 35, c, 'right', 173),
          )
      }
    } else if (kind === 'compare') {
      const a = phase < 3 ? 6 : 8
      const step = phase === 3 ? reveal(0.3, 1.25) : 1
      const annual = phase === 5
      const mul = annual ? 12 : 1
      text(annual ? 'Kosten im Jahr' : 'Kosten je Monat', mid, 320, 36)
      meter(406, 6, 8, 'Konto A', euro(a * mul), accent, intro)
      if (phase >= 3) rect(left + 324, 435, 108 * step, 36, 14, amber)
      meter(535, 7, 8, 'Konto B', euro(7 * mul), accent, intro)
      text(
        phase < 3 ? 'Karte fehlt bei A' : annual ? 'Karte A    + 24 €' : 'Karte A    + 2 €',
        mid,
        655,
        32,
        amber,
      )
    } else if (kind === 'stack') {
      const total = graph.reduce((sum, [, n]) => sum + n, 0)
      let x = left
      const colors = graph.length === 2 ? [amber, accent] : ['#7b95bc', amber, accent]
      text(
        name === 'rente'
          ? 'Bedarf'
          : name === 'wohnung'
            ? 'Gesamtkosten'
            : name === 'beitrag'
              ? 'Entgelt pro Stück'
              : 'Einkommen',
        mid,
        307,
        32,
        dim,
      )
      text(name === 'wohnung' && phase < 2 ? '?' : euro(total), mid, 367, 62)
      rect(left, 423, 432, 63, 18, soft)
      for (const [i, [legend, n]] of graph.entries()) {
        const w = (n / total) * 432
        const at = graph.length === 3 ? (name === 'rente' ? [2, 3, 4][i] : [2, 4, 4][i]) : [2, 3][i]
        const a = phase > at ? 1 : phase === at ? reveal(0.3 + i * 0.2) : 0
        if (a > 0) {
          rect(x, 423, Math.max(1, (w - 3) * a), 63, 10, colors[i])
          const y = 538 + i * 58
          rect(left, y - 12, 22, 22, 6, colors[i])
          fit(legend, left + 39, y, 30, dim, 'left', 218)
          fit(euro(n), 496, y, 34, '#fff', 'right', 173)
        }
        x += w
      }
    } else if (kind === 'market') {
      const x = (q) => 108 + q * 3.4,
        y = (p) => 640 - 8 * p
      const line = (q, p, q2, p2, c, w, part = 1) => {
        g.lineWidth = w
        g.strokeStyle = c
        g.beginPath()
        g.moveTo(x(q), y(p))
        g.lineTo(x(q + (q2 - q) * part), y(p + (p2 - p) * part))
        g.stroke()
      }
      for (let j = 10; j <= 40; j += 10) line(0, j, 110, j, soft, 3)
      text('Preis in €', 108, 281, 28, dim, 'left')
      text('Kisten', 475, 680, 27, dim, 'right')
      line(0, 0, 110, 0, pen, 4)
      line(0, 0, 0, 40, pen, 4)
      const draw = (p) => (phase === p ? reveal(0.2, 1.3) : 1)
      if (phase !== 1) line(20, 0, 100, 40, amber, 9, phase === 0 ? intro : draw(2))
      line(20, 40, 100, 0, '#62cdff', 9, phase === 0 ? intro : draw(1))
      if (phase >= 3 && phase < 6) {
        g.setLineDash([9, 7])
        line(60, 0, 60, 20, dim, 3)
        line(0, 20, 60, 20, dim, 3)
        g.setLineDash([])
        arc(x(60), y(20), 13, 10, '#fff')
        text(phase === 5 ? '20' : '?', 73, y(20), 30, '#fff')
        text(phase === 5 ? '60' : '?', x(60), 680, 30, '#fff')
      }
      if (phase === 6) line(40, 40, 120, 0, accent, 8, draw(6))
    } else if (kind === 'duo') {
      const bank = name === 'bilanz'
      const [one, two] = graph
      const a = phase >= 1 ? (phase === 1 ? reveal(0.3) : 1) : 0
      const b = phase >= (bank ? 2 : 3) ? (phase === (bank ? 2 : 3) ? reveal(0.3) : 1) : 0
      if (bank) {
        text('Bilanz der Bank', mid, 308, 36)
        rect(left, 348, 432, 4, 2, pen)
        rect(mid - 2, 348, 4, 263, 2, pen)
        for (const [i, tit] of ['Aktiva', 'Passiva'].entries()) {
          const x = left + 108 + i * 216
          text(tit, x, 390, 32, dim)
          const line = i ? two : one
          const part = i ? b : a
          if (part > 0) {
            rect(x - 96, 565 - 119 * part, 192, 119 * part, 15, i ? amber : accent)
            g.save()
            g.globalAlpha = part
            text(line[0], x, 484, 28, navy)
            text('+ ' + euro(line[1]), x, 530, 36, navy)
            g.restore()
          } else text('?', x, 511, 61, pen)
        }
        if (phase >= 3) text('Beide Seiten gleich', mid, 650, 34, accent)
      } else {
        const total = one[1] + two[1]
        text('Produktionswert', mid, 310, 36, dim)
        text(euro(total), mid, 382, 62)
        const cut = (432 * one[1]) / total
        rect(left, 442, 432 * intro, 70, 19, soft)
        if (phase >= 2) {
          rect(left, 442, cut * (phase === 2 ? reveal(0.2) : 1), 70, 17, amber)
          fit(one[0], left + cut / 2, 562, 28, amber, 'center', cut - 6)
          text(euro(one[1]), left + cut / 2, 610, 39)
        }
        if (b > 0) {
          rect(left + cut + 4, 442, (432 - cut - 4) * b, 70, 17, accent)
          text(two[0], (left + cut + 496) / 2, 562, 28, accent)
          text(euro(two[1]), (left + cut + 496) / 2, 610, 39)
        }
      }
    } else if (kind === 'ring') {
      const bond = name === 'kupon'
      const [base, next, part] = graph
      const p = phase < 2 ? 1 : bond ? next[1] / 100 : base[1] / next[1]
      const f = phase < 2 ? intro : phase === 2 ? 1 + (p - 1) * reveal(0.25, 1.3) : p
      const r = 146,
        cy = 466
      arc(mid, cy, r, 48, soft)
      arc(mid, cy, r, 48, accent, 0, f)
      if (!bond && phase >= 4) arc(mid, cy, r, 48, amber, 0.802, 0.998)
      if (bond && phase >= 3) arc(mid, cy, 187, 17, amber, 0, 0.03 * (phase === 3 ? reveal(0.2) : 1))
      const show = phase >= 3
      text(bond ? 'Nennwert' : show ? 'Kaufkraft' : 'Budget', mid, cy - 36, 31, dim)
      fit(bond ? euro(base[1]) : show ? '80 %' : euro(part[1]), mid, cy + 23, 53, '#fff', 'center', 220)
      const value = bond
        ? show
          ? 'Kupon 3 % von 2.000 €'
          : phase === 2
            ? 'Kurswert 96 %'
            : 'Nennwert entspricht 100 %'
        : phase >= 4
          ? 'Verlust 20 %'
          : 'Warenkorb ' + euro(phase >= 2 ? 125 : 100)
      fit(value, mid, 681, 32, show ? amber : dim)
    } else if (kind === 'line') {
      const [now, later] = graph
      text('Zahlungstermin', mid, 315, 38)
      const xx = (d) => left + d * 14
      rect(left, 439, 429, 8, 4, pen)
      const w = 280 * (phase === 1 ? reveal(0.3) : phase > 1 ? 1 : intro)
      rect(xx(10), 439, w, 8, 4, accent)
      for (let d = 0; d <= 30; d++) {
        const big = d % 10 === 0
        rect(xx(d), big ? 421 : 432, big ? 7 : 4, big ? 42 : 21, 3, big ? '#fff' : pen)
      }
      text(now[0], xx(10), 392, 30, amber)
      text(later[0], xx(30), 392, 30, dim)
      if (phase > 0) text('20 Tage', xx(20), 503, 34, accent)
      rect(left, 546, 432, 110, 23, soft)
      const leftText = phase < 3 ? 'Skonto' : phase < 5 ? 'Zahlbetrag' : 'Vorteil'
      const rightText = phase < 2 ? '2 %' : phase === 2 ? '200 €' : phase < 5 ? '9.800 €' : '151 €'
      text(leftText, 87, 602, 32, dim, 'left')
      fit(rightText, 475, 602, 44, amber, 'right', 189)
    } else if (kind === 'flow') {
      const reverse = phase === 3,
        late = phase >= 4
      const rows = reverse
        ? [
            ['Euro', '5.000 €'],
            ['mal Kurs', '× 1,20'],
            ['Dollar', '6.000 $'],
          ]
        : [
            ['Rechnung', '6.000 $'],
            ['durch Kurs', phase < 1 ? '?' : late ? '÷ 1,00' : '÷ 1,20'],
            ['Zahlung', phase < 2 ? '?' : late ? '6.000 €' : '5.000 €'],
          ]
      rows.forEach(([label, num], i) => {
        animate(0.13 * i, () => {
          const y = 276 + i * 145
          rect(left, y, 432, 100, 23, i === 2 ? accent : soft)
          fit(label, left + 22, y + 52, 30, i === 2 ? navy : dim, 'left', 183)
          fit(num, 470, y + 52, 41, i === 2 ? navy : '#fff', 'right', 191)
          if (i !== 2) {
            const dy = y + 104 + 8 * reveal(0.1, 0.7)
            g.beginPath()
            g.moveTo(mid - 14, dy)
            g.lineTo(mid + 14, dy)
            g.lineTo(mid, dy + 19)
            g.closePath()
            g.fillStyle = amber
            g.fill()
          }
        })
      })
    } else {
      throw new Error('Missing diagram for ' + name)
    }
  }

  if (chapter) chapterDiagram()
  else {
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
  const chapters = JSON.parse(fs.readFileSync('media/chapters.json'))
  const selected = process.argv.slice(3).filter((a) => !a.startsWith('--'))
  for (const name of selected.length ? selected : ['zins', 'rate', ...Object.keys(chapters)]) {
    const chapter = chapters[name] || null
    if (!chapter && !['zins', 'rate'].includes(name)) throw new Error(name)
    console.log(name, 'starting')
    const marks = JSON.parse(fs.readFileSync(folder + '/' + name + '.json'))
    const still = async (t) => Buffer.from(await page.evaluate(draw, { name, t, marks, chapter }), 'base64')
    fs.writeFileSync('public/filme/' + name + '.jpg', await still(Math.min(4.6, marks[1] - 0.2)))
    if (chapter) {
      for (let i = 0; i < 7; i++)
        fs.writeFileSync(folder + '/' + name + '-' + i + '.jpg', await still(marks[i + 1] - 0.18))
    }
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
