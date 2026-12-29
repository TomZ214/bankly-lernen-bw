import assert from 'node:assert/strict'

const source = 'https://www.grips-pruefungsaufgaben.de/sonstiges/inhaltsaktualisierungen/berufsschule/' +
  'bankkauffrau-kaufmann-finanzassistentin-assistent-teil-1/#:~:text=' + encodeURIComponent('Prüfung Sommer 2025')

// The bank quotes USD per EUR. Check both the calculation and its inverse.
const credit = 5102, fee = 18, bid = 1.1210, ask = 1.1250, depositRate = 0.25
const gross = credit + fee
const balance = gross * ask
const invoice = balance / (1 - depositRate)
const deposit = invoice * depositRate
assert.ok(bid < ask)
assert.deepEqual([gross, balance, invoice, deposit], [5120, 5760, 7680, 1920])
assert.equal((invoice - deposit) / ask - fee, credit)

const amount = (n, unit) => n.toLocaleString('de-DE') + ' ' + unit
const eur = n => amount(n, 'EUR')
const usdAmount = n => amount(n, 'USD')
const rate = n => n.toFixed(4).replace('.', ',')
const part = n => amount(n * 100, '%')
const advance = part(depositRate)
const remainder = part(1 - depositRate)

const player = `<svg viewBox="0 0 174 145" width="156" role="img" aria-label="Kopfhörer und Audioguide mit einer Tonspur">
  <circle cx="87" cy="73" r="68" fill="#e1f6ee"/>
  <ellipse cx="87" cy="134" rx="66" ry="5" fill="#c7e8e1"/>
  <g fill="none" stroke="#203c52" stroke-linecap="round" stroke-linejoin="round">
    <path d="M37 78V67a50 50 0 0 1 100 0v11" stroke-width="8"/>
    <path d="M40 46a51 51 0 0 1 94 0" stroke-width="13"/>
    <path d="M41 45a50 50 0 0 1 92 0" stroke="#53778a" stroke-width="5"/>
    <path d="M36 58v10m102-10v10" stroke="#8faeb8" stroke-width="3"/>
    <g stroke-width="2.7">
      <g transform="rotate(-10 35 89)">
        <rect x="21" y="69" width="27" height="43" rx="12" fill="#13b28e"/>
        <rect x="38" y="65" width="14" height="50" rx="7" fill="#25475a"/>
        <path d="M28 82v12" stroke="#96f4d8"/>
      </g>
      <g transform="rotate(10 139 89)">
        <rect x="126" y="69" width="27" height="43" rx="12" fill="#13b28e"/>
        <rect x="122" y="65" width="14" height="50" rx="7" fill="#25475a"/>
        <path d="M146 82v12" stroke="#96f4d8"/>
      </g>
      <path d="M41 112q4 17 20 12m72-12q-4 17-20 12"/>
      <rect x="59" y="43" width="56" height="92" rx="11" fill="#21caa1"/>
      <path d="M63 68V55q0-8 9-8h17" stroke="#a2f6da"/>
      <rect x="65" y="52" width="44" height="37" rx="5" fill="#fff"/>
      <path d="M71 69v4m5-9v12m5-17v22m6-17v12m6-17v22m5-16v10m5-6v4" stroke="#007b65" stroke-width="2.5"/>
      <circle cx="87" cy="111" r="14" fill="#ffdb7c"/>
      <path d="M84 105.5l8 5.5-8 5.5z" fill="#203c52" stroke-width="2"/>
    </g>
  </g>
  <g fill="none" stroke="#00775f" stroke-linecap="round" stroke-width="2.5">
    <path d="M16 43v14m-7-7h14m133-29v10m-5-5h10"/>
  </g>
  <circle cx="161" cy="52" r="4" fill="#e98934"/>
</svg>`

const split = `<svg class="usd-split" viewBox="0 0 640 95" role="img" aria-label="Die Anzahlung von ${usdAmount(deposit)} und die Restzahlung von ${usdAmount(balance)} ergeben zusammen ${usdAmount(invoice)}.">
  <rect x="0" y="0" width="160" height="54" rx="9" fill="#ffebbc"/>
  <rect x="160" y="0" width="480" height="54" rx="9" fill="#cff5e9"/>
  <path d="M160 4v46" stroke="white" stroke-width="4"/>
  <g text-anchor="middle" font-weight="750">
    <text x="80" y="20" fill="#714504">Anzahlung · ${advance}</text>
    <text x="80" y="42" font-size="17" fill="#513307">${usdAmount(deposit)}</text>
    <text x="400" y="20" fill="#00624d">Restzahlung · ${remainder}</text>
    <text x="400" y="42" font-size="17" fill="#004e3e">${usdAmount(balance)}</text>
    <path d="M1 62v14h193m252 0h193V62" fill="none" stroke="#7d97a6" stroke-width="1.6"/>
    <text x="320" y="81" font-size="15" fill="#203c52">Rechnung · ${usdAmount(invoice)}</text>
  </g>
</svg>`

const css = `
.usd-hero svg{flex-shrink:0}
.usd-account{display:flex;align-items:center;justify-content:space-between;margin:12px 0;padding:10px 20px;border-radius:10px;background:#eff6f8;color:#39556a;font-size:14px}
.usd-account b{display:block;color:#17364c;font-size:18px;margin-top:3px}
.usd-account>div+div{padding-left:26px;border-left:1px solid #c1d5dd}
.usd-rates thead th,.usd-rates tbody td{width:50%;text-align:left;padding:9px 16px}
.usd-rates tbody td{font-weight:750}
.usd-steps{font-variant-numeric:tabular-nums;margin:10px 0;border-top:1px solid #cadbe1}
.usd-step{display:flex;align-items:center;gap:14px;justify-content:space-between;padding:8px 0;border-bottom:1px solid #cadbe1}
.usd-step small{white-space:nowrap;font-size:13px;font-weight:750;color:#486074}
.usd-split{display:block;width:96%;margin:16px auto 5px;font:650 14px DM,sans-serif}
`

export function usd({ heading, lines }) {
  const title = 'Der Audioguide aus Tübingen'
  const step = (line, points) => `<div class="usd-step"><div>${line}</div><small>${points === 1 ? '1 Punkt' : points + ' Punkte'}</small></div>`
  const task = `
<div class="hero usd-hero"><div><div class="kicker">Auslandszahlung · 12 Minuten</div><h1>${title}</h1>
<p>Ein Tübinger Tonstudio hat für ein US-Museum einen Audioguide produziert. Das Museum hat bereits <b>${advance}</b> der Rechnung angezahlt. Jetzt überweist es den gesamten Restbetrag in USD.</p></div>${player}</div>
<p>Die Bank tauscht die USD in EUR und zieht ihr Entgelt ab. Weitere Kosten fallen nicht an.</p>
<div class="usd-account">
  <div>Gutschrift auf dem Eurokonto<b>${eur(credit)}</b></div>
  <div>Bankentgelt<b>${eur(fee)}</b></div>
  <div>Währung der Rechnung<b>US-Dollar (USD)</b></div>
</div>
<table class="usd-rates"><thead><tr><th>EUR-Ankauf der Bank · Geldkurs</th><th>EUR-Verkauf der Bank · Briefkurs</th></tr></thead>
<tbody><tr><td>${rate(bid)} USD je 1 EUR</td><td>${rate(ask)} USD je 1 EUR</td></tr></tbody></table>
${heading(1, 'Den Devisenkurs auswählen', 3)}
<p>Welchen Kurs verwendet die Bank? Begründe deine Wahl aus Sicht der Bank.</p>
${lines(3)}
${heading(2, 'Die Restzahlung ermitteln', 4)}
<p>Wie hoch war der Eurogegenwert vor dem Entgeltabzug? Berechne daraus, wie viele US-Dollar das Museum diesmal überwiesen hat. Notiere beide Rechenwege mit Einheiten.</p>
${lines(4)}
${heading(3, 'Die Rechnung rekonstruieren', 5)}
<p>Berechne den ursprünglichen Rechnungsbetrag und die Anzahlung in USD. Prüfe mit beiden Beträgen, ob die Gutschrift auf dem Eurokonto stimmt.</p>
${lines(5)}`

  const answer = `
<div class="hero"><div><div class="kicker">Selbstkontrolle · Auslandszahlung</div><h1>Wie hoch war die Rechnung?</h1></div></div>
${heading(1, 'Die Bank verkauft Euro', 3)}
<div class="usd-steps">
${step('Das Museum überweist USD. Die Bank kauft diese USD vom Tonstudio.', 1)}
${step('Im Gegenzug verkauft die Bank dem Studio EUR für die Kontogutschrift.', 1)}
${step(`Für den EUR-Verkauf gilt der <b class="solution">Briefkurs von ${rate(ask)} USD je 1 EUR</b>.`, 1)}
</div>
<div class="work"><b>Mengennotierung</b> &nbsp; Der Kurs gibt an, wie viele US-Dollar einem Euro entsprechen. Für den Weg von EUR zu USD multiplizierst du mit dem Kurs. In Gegenrichtung dividierst du.</div>
${heading(2, 'Vom Kontoauszug zur Restzahlung', 4)}
<p>Die Bank hat das Entgelt bereits abgezogen. Addiere es wieder zur Gutschrift, bevor du den Eurobetrag in US-Dollar zurückrechnest.</p>
<div class="usd-steps">
${step(`Eurogegenwert vor Abzug<br>${eur(credit)} + ${eur(fee)} = <b class="solution">${eur(gross)}</b>`, 2)}
${step(`Restzahlung des Museums<br>${eur(gross)} × ${rate(ask)} USD/EUR = <b class="solution">${usdAmount(balance)}</b>`, 2)}
</div>
${heading(3, 'Von der Restzahlung zum Rechnungsbetrag', 5)}
${split}
<div class="usd-steps">
${step(`Anteil der Restzahlung &nbsp; 100 % − ${advance} = <b>${remainder}</b>`, 1)}
${step(`Rechnungsbetrag &nbsp; ${usdAmount(balance)} ÷ 0,75 = <b class="solution">${usdAmount(invoice)}</b>`, 1)}
${step(`Anzahlung &nbsp; ${usdAmount(invoice)} × 0,25 = <b class="solution">${usdAmount(deposit)}</b>`, 1)}
${step(`<b>Gegenprobe</b> &nbsp; (${usdAmount(invoice)} − ${usdAmount(deposit)}) ÷ (${rate(ask)} USD/EUR) = ${eur(gross)}<br>${eur(gross)} − ${eur(fee)} = <b class="solution">${eur(credit)}</b>. Die Gutschrift stimmt.`, 2)}
</div>
<div class="note"><b>Bezug zur GAP 1 in Baden-Württemberg</b><br>Das Thema Rechnungsbetrag in USD greift den <a href="${source}">GRIPS-Hinweis zu Sommer 2025, Aufgabe 1.2.3</a> auf. Fall, Zahlen und Aufgaben stammen von Bankly.</div>`
  return { title, area: 'GAP 1 · Zahlungsverkehr BW', css, task, answer }
}
