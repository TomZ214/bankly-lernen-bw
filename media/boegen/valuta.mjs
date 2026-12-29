import assert from 'node:assert/strict'
import { pastExams } from '../../src/past-exams.js'

export function valuta({ heading, lines }) {
  // All amounts are integer cents. The commission rate is in basis points.
  const quantity = 75, price = 4860, balance = 370000
  const basisPoints = 60, minimum = 2400, venue = 540
  const value = quantity * price
  const calculated = Math.round(value * basisPoints / 10000)
  const commission = Math.max(calculated, minimum)
  const debit = value + commission + venue
  const left = balance - debit
  assert.deepEqual([value, calculated, commission, debit, left], [364500, 2187, 2400, 367440, 2560])
  assert.equal(left + debit, balance)
  const money = new Intl.NumberFormat('de-DE', { style: 'currency', currency: 'EUR' })
  const eur = cents => money.format(cents / 100)
  const rate = (basisPoints / 100).toFixed(2).replace('.', ',') + ' %'

  // These are the trading days specified in this individual T+2 example.
  const days = Array.from({ length: 5 }, (_, i) => new Date(Date.UTC(2024, 10, 15 + i)))
  const trading = days.filter(d => d.getUTCDay() > 0 && d.getUTCDay() < 6)
  assert.deepEqual(days.map(d => d.getUTCDay()), [5, 6, 0, 1, 2])
  assert.deepEqual(trading.map(d => d.toISOString().slice(0, 10)), ['2024-11-15', '2024-11-18', '2024-11-19'])
  const dayName = new Intl.DateTimeFormat('de-DE', { weekday: 'long', timeZone: 'UTC' })
  const calendar = days.map(date => {
    const index = trading.indexOf(date)
    const label = index < 0 ? 'Wochenende' : ['Handelstag T', 'T + 1', 'T + 2'][index]
    return `<li class="v-day v-${index < 0 ? 'off' : index}">
      <b>${dayName.format(date)}</b>
      <time datetime="${date.toISOString().slice(0, 10)}">${date.getUTCDate()}.11.</time>
      <span>${label}</span>
    </li>`
  }).join('')

  const winter = pastExams[2].find(term => term.id === 'w2024')
  const hint = winter.subjects.find(subject => subject.id === 'vermoegen').hints.find(item => item.ref === 'Aufgabe 1.5')
  const source = hint.url + '#:~:text=' + encodeURIComponent('Prüfung Winter 2024/2025')

  const draw = `<svg viewBox="0 0 174 134" style="width:146px;flex-shrink:0" role="img" aria-label="Kaufauftrag mit Kursverlauf und Euro-Münze">
    <circle cx="87" cy="68" r="63" fill="#def6ee"/>
    <path d="M12 122H163" stroke="#799897" stroke-width="2.2" stroke-linecap="round"/>
    <g fill="none" stroke="#203c52" stroke-width="2.7" stroke-linejoin="round" stroke-linecap="round">
      <rect x="28" y="13" width="93" height="103" rx="8" fill="#a2e8d4" transform="rotate(-9 75 65)"/>
      <rect x="38" y="12" width="96" height="110" rx="9" fill="#fff"/>
      <path d="M38 36V21a9 9 0 0 1 9-9h78a9 9 0 0 1 9 9v15Z" fill="#087965"/>
      <path d="M50 24h21" stroke="#fff" stroke-width="4"/>
      <circle cx="120" cy="24" r="3.3" stroke="none" fill="#ffdb7c"/>
      <path d="M51 46v42h70 M51 60h70 M51 74h70 M69 46v42 M87 46v42 M105 46v42" stroke="#d7e5e9" stroke-width="1.5"/>
      <path d="m52 79 15-12 11 4 16-17 10 5 15-12v40H52Z" fill="#a5efda" stroke="none"/>
      <path d="m52 79 15-12 11 4 16-17 10 5 15-12" stroke="#00745d" stroke-width="3.6"/>
      <circle cx="119" cy="47" r="4" fill="#ffdb7c" stroke="#075855" stroke-width="2.2"/>
      <path d="M52 99h37M52 109h25" stroke="#8da8b4" stroke-width="3.5"/>
      <circle cx="133" cy="98" r="24" fill="#e99c2d"/>
      <circle cx="129" cy="98" r="24" fill="#ffd675"/>
      <circle cx="129" cy="98" r="18.8" stroke="#e6a438" stroke-width="1.6"/>
      <path d="M138 89c-7-6-16-2-16 9s9 15 16 9 M118 95h15 M118 101h13" stroke-width="3.5"/>
    </g>
    <path d="M151 30q0 10 9 10-9 0-9 10 0-10-9-10 9 0 9-10Z" fill="#059678"/>
  </svg>`

  const css = `
    .v-order th,.v-order td,.v-calc th,.v-calc td{width:auto;text-align:left;padding:9px 13px}
    .v-order th:first-child,.v-order td:first-child{width:auto;text-align:left}
    .v-order td{font-weight:750;background:#f4f8fa;font-size:17px}
    .v-order th:last-child,.v-order td:last-child,.v-calc th:last-child,.v-calc td:last-child{text-align:right}
    .v-calc th:first-child{width:22%;text-align:left}
    .v-calc th:nth-child(3),.v-calc td:nth-child(3){width:22%;text-align:right}
    .v-calc td:nth-child(3){color:#005d49;background:#def6ee;font-weight:800}
    .v-calc td:nth-child(4),.v-calc th:nth-child(4){width:76px;text-align:center}
    .v-days{display:grid;grid-template-columns:repeat(5,1fr);gap:8px;margin:15px 0;padding:0;list-style:none}
    .v-day{border-radius:11px;overflow:hidden;text-align:center;background:#eaf1f6;color:#203c52;padding-bottom:10px}
    .v-day b{display:block;color:white;background:#203c52;font-size:14px;padding:6px 0}
    .v-day time{display:block;font:950 25px/1.1 N;margin:10px 0 4px;letter-spacing:-.3px}
    .v-day span{font-size:14px;font-weight:750}
    .v-off{background:#f1f4f5;color:#516678}
    .v-off b{background:#dce5e9;color:#39556a}
    .v-1{background:#e6f4f2;color:#075855}
    .v-1 b{background:#247e73}
    .v-2{background:#c9f4e3;color:#005542;box-shadow:inset 0 0 0 2px #00785f}
    .v-2 b{background:#00725e}
    .v-small{font-size:14px;font-weight:650;color:#486074;white-space:nowrap}
  `

  const task = `<div class="hero"><div><div class="kicker">Wertpapiergeschäft · 12 Minuten</div>
    <h1>Aktienkauf in Ulm</h1>
    <p>Frau Seidel kauft über ihre Bank in Ulm Aktien eines deutschen Unternehmens. Die Börse führt den Auftrag am <b>Freitag, 15. November 2024</b>, vollständig aus.</p>
  </div>${draw}</div>
  <table class="v-order"><thead><tr><th>Stückzahl</th><th>Kurs je Aktie</th><th>Guthaben vor dem Kauf</th></tr></thead>
  <tbody><tr><td>${quantity} Aktien</td><td>${eur(price)}</td><td>${eur(balance)}</td></tr></tbody></table>
  <div class="work">Die Bank berechnet <b>${rate} des Kurswerts</b> als Provision, mindestens <b>${eur(minimum)}</b>. Dazu kommt ein Handelsplatzentgelt von <b>${eur(venue)}</b>. Weitere Kosten oder Kontobewegungen fallen nicht an.</div>
  ${heading(1, 'Kurswert und Provision ermitteln', 4)}
  <p>Berechne den Kurswert aller Aktien. Wie hoch ist die Provision, die Frau Seidel tatsächlich zahlen muss? Begründe deine Antwort mit einer Rechnung.</p>
  ${lines(4)}
  ${heading(2, 'Das Verrechnungskonto prüfen', 4)}
  <p>Mit welchem Gesamtbetrag belastet die Bank das Verrechnungskonto von Frau Seidel? Berechne auch das verbleibende Guthaben.</p>
  ${lines(4)}
  ${heading(3, 'Den Tag der Wertstellung bestimmen', 4)}
  <p>Für diesen Kauf gilt <b>T + 2</b>. Die Abwicklung erfolgt zwei Börsentage nach dem Handelstag. Montag und Dienstag sind Börsentage. Samstag und Sonntag zählen nicht mit.</p>
  <p>Nenne beide Börsentage mit Datum. Wann wird die Belastung wertgestellt?</p>
  ${lines(4)}`

  const answer = `<div class="hero"><div><div class="kicker">Selbstkontrolle · Aktienkauf in Ulm</div>
    <h1>So prüfst du die Abrechnung</h1></div></div>
  ${heading(1, 'Die Mindestprovision entscheidet', 4)}
  <p>Berechne zuerst den Kurswert. Er ist die Grundlage für die prozentuale Provision.</p>
  <table class="v-calc"><thead><tr><th>Position</th><th>Rechnung</th><th>Betrag</th><th>Punkte</th></tr></thead><tbody>
    <tr><th scope="row">Kurswert</th><td>${quantity} × ${eur(price)}</td><td>${eur(value)}</td><td>2</td></tr>
    <tr><th scope="row">Provision</th><td>${eur(value)} × ${rate} = ${eur(calculated)}</td><td>${eur(commission)}</td><td>2</td></tr>
  </tbody></table>
  <p>Die errechneten ${eur(calculated)} liegen unter der Mindestprovision. Daher setzt die Bank <b class="solution">${eur(minimum)}</b> an.</p>
  ${heading(2, 'Vom Kaufpreis zum neuen Kontostand', 4)}
  <p>Addiere beim Kauf die Provision und das Handelsplatzentgelt zum Kurswert.</p>
  <table class="v-calc"><thead><tr><th>Position</th><th>Rechnung</th><th>Betrag</th><th>Punkte</th></tr></thead><tbody>
    <tr><th scope="row">Belastung</th><td>${eur(value)} + ${eur(commission)} + ${eur(venue)}</td><td>${eur(debit)}</td><td>2</td></tr>
    <tr><th scope="row">Restguthaben</th><td>${eur(balance)} − ${eur(debit)}</td><td>${eur(left)}</td><td>2</td></tr>
  </tbody></table>
  <div class="work"><b>Gegenprobe</b> &nbsp; ${eur(left)} + ${eur(debit)} = <b>${eur(balance)}</b>. Restguthaben und Belastung ergeben zusammen wieder das Guthaben vor dem Kauf.</div>
  ${heading(3, 'Zwei Börsentage bis zur Valuta', 4)}
  <p>Der Freitag ist der Handelstag T. Erst am nächsten Börsentag beginnt die Zählung. Das Wochenende zwischen Kauf und Abwicklung überspringst du.</p>
  <ol class="v-days" aria-label="Abwicklung im November 2024">${calendar}</ol>
  <p>Montag, 18. November, ist der erste Börsentag nach dem Kauf. Dienstag, 19. November, ist der zweite. <span class="v-small">(je 1 Punkt)</span></p>
  <p>Die Wertstellung erfolgt am <b class="solution">Dienstag, 19. November 2024</b>. <span class="v-small">(2 Punkte)</span></p>
  <div class="note"><b>Bezug zur GAP 2 in Baden-Württemberg</b><br>Die Übung zur Wertstellung greift den <a href="${source}">GRIPS-Hinweis zu Winter 2024/25, Aufgabe 1.5</a> auf. Fall, Zahlen und Termine stammen von Bankly.</div>`

  return { title: 'Aktienkauf in Ulm', area: 'GAP 2 · Wertpapiere BW', css, task, answer }
}
