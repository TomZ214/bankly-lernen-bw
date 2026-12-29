import assert from 'node:assert/strict'

const chartPts=[[160,27],[200,25],[240,23],[280,21],[320,19],[360,17]]
const rows = chartPts.map(([units,price],i)=>{const rev=units*price, cost=1800+units*10;return {plan:'ABCDEF'[i],units,price,rev,cost,profit:rev-cost}})
assert.deepEqual(rows.map(x=>x.profit),[920,1200,1320,1280,1080,720])
assert.deepEqual(rows.map(x=>x.rev),[4320,5000,5520,5880,6080,6120])
assert.equal(1800-138*13,6)
assert.equal(139*13-1800,7)
const currency=v=>v.toLocaleString('de-DE')+' €'

const src='https://www.grips-pruefungsaufgaben.de/sonstiges/inhaltsaktualisierungen/berufsschule/wiso-kb-i-iii/#:~:text=Pr%C3%BCfung%20Sommer%202023'
const draw=`<svg viewBox="0 0 170 128" style="width:146px;flex-shrink:0" aria-label="Fahrradtasche am Gepäckträger" role="img">
  <circle cx="89" cy="63" r="61" fill="#e1f6ee"/><path d="M7 116H161" stroke="#799897" stroke-width="2.1" stroke-linecap="round"/>
  <circle cx="102" cy="71" r="45" fill="white" stroke="#223b52" stroke-width="6"/>
  <g stroke="#92abb7" stroke-width="1.7"><path d="M102 27V115 M58 71H145 M71 40L133 102 M71 102L133 40 M86 30L118 112 M86 112L118 30 M62 54L142 88 M62 88L142 54"/></g>
  <g stroke="#223b52" fill="none" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"><path d="M39 17H143l10 5 M47 18L102 71L139 18"/><circle cx="102" cy="71" r="4" fill="white"/></g>
  <g stroke="#075855" stroke-width="2.6" stroke-linejoin="round"><path d="M26 32H99L89 96Q88 102 81 102H41Q33 102 32 96Z" fill="#24c69e"/>
  <path d="M34 31H95L84 83Q83 90 76 90H31Z" fill="#7cede0" opacity=".58" stroke="none"/>
  <rect x="22" y="23" width="81" height="22" rx="8" fill="#00a885"/><path d="M52 15V11Q52 7 56 7H70Q75 7 75 12V15" fill="none"/>
  <path d="M40 17H49V52H40ZM76 17H85V52H76Z" fill="#ffdb7c"/>
  <path d="M42 75H83L80 90H45Z" fill="#058a70"/><path d="M45 75L47 69H78L80 75" fill="none"/></g>
  <circle cx="144" cy="26" r="5.2" fill="#e98934" stroke="#223b52" stroke-width="2.2"/>
  </svg>`

const table=filled=>`<table class="${filled?'filled':'blank'}"><thead><tr><th>Plan</th><th>Taschen</th><th>Stückpreis</th><th>Erlös</th><th>Kosten</th><th>Gewinn</th></tr></thead><tbody>${rows.map((r,i)=>`<tr><th scope="row">${r.plan}</th><td>${r.units}</td><td>${currency(r.price)}</td><td class="${filled&&i===5?'bestrev':''}">${filled?currency(r.rev):''}</td><td>${currency(r.cost)}</td><td class="${filled&&i===2?'bestprofit':''}">${filled?currency(r.profit):''}</td></tr>`).join('')}</tbody></table>`

const x=i=>70+i*90,y=value=>165-(value-3000)*.0405
const line=(key,color)=>`<polyline stroke="${color}" stroke-width="3.3" stroke-linecap="round" stroke-linejoin="round" fill="none" points="${rows.map((r,i)=>x(i)+','+y(r[key])).join(' ')}"/>${rows.map((r,i)=>`<circle cx="${x(i)}" cy="${y(r[key])}" r="4.3" stroke="${color}" stroke-width="2.8" fill="#fff"/>`).join('')}`
const graph=`<svg viewBox="0 0 630 202" class="chart" role="img" aria-label="Erlös- und Kostenvergleich. In Plan C liegt der Erlös um 1.320 Euro über den Kosten, in Plan F nur um 720 Euro.">
 ${[3000,4000,5000,6000].map(v=>`<line x1="61" x2="540" y1="${y(v)}" y2="${y(v)}" stroke="#ccd8df" stroke-dasharray="4 3"/><text x="50" y="${y(v)+4}" text-anchor="end">${currency(v)}</text>`).join('')}
 ${rows.map((r,i)=>`<text x="${x(i)}" y="190" font-weight="850" text-anchor="middle">${r.plan}</text>`).join('')}
 <line x1="${x(2)}" y1="${y(5520)}" x2="${x(2)}" y2="${y(4200)}" stroke="#00ab84" stroke-width="3.4"/>
 <rect x="257" y="76" width="63" height="22" rx="4" fill="#ccf3e7"/><text x="288" y="91.7" fill="#075a41" font-weight="900" text-anchor="middle">1.320 €</text>
 <line x1="${x(5)}" y1="${y(6120)}" x2="${x(5)}" y2="${y(5400)}" stroke="#00ab84" stroke-width="3.4"/>
 <text x="532" y="41" font-weight="800" fill="#2848a1">Erlös</text>
 <text x="532" y="71" font-weight="800" fill="#935209">Kosten</text>
 ${line('rev','#3558bb')}${line('cost','#b6640b')}
</svg>`

export function wiso({ heading, lines }) {
  return {
    area: 'GAP 2 · WiSo BW',
    title: 'Welcher Plan lohnt sich?',
    task: `<div class="hero"><div><div class="kicker">Kreditgespräch · 12 Minuten</div><h1>Welcher Plan lohnt sich?</h1>
<p>Eine Werkstatt näht Fahrradtaschen. Für ihr Kreditgespräch vergleicht sie sechs Pläne für denselben Monat. In jedem Plan verkauft sie alle Taschen zum angegebenen Nettopreis.</p></div>${draw}</div>
<div class="work">Pro Monat fallen <b>1.800 € Fixkosten</b> an. Jede Tasche kostet zusätzlich <b>10 €</b> in der Herstellung. In der Tabelle stehen bereits die gesamten Kosten je Plan.</div>
${heading(1,'Erlös und Gewinn berechnen',6)}
<p>Berechne für jeden Plan Erlös und Gewinn. Jede richtige Zahl zählt einen halben Punkt.</p>
${table(false)}
${heading(2,'Eine Empfehlung begründen',3)}
<p>Welcher Plan bringt den höchsten Umsatz, welcher den höchsten Gewinn? Begründe den Unterschied. Auf wie viel Gewinn verzichtet die Werkstatt, wenn sie den Umsatz maximiert?</p>
${lines(3)}
${heading(3,'Die Gewinnschwelle bestimmen',3)}
<p>Jetzt gilt ein fester Nettopreis von 23 € je Tasche. Jede ganze Stückzahl ist möglich. Wie viele Taschen muss sie mindestens verkaufen, um keinen Verlust zu machen? Prüfe auch die nächstkleinere Menge.</p>
${lines(3)}`,
    answer: `<div class="hero"><div><div class="kicker">Selbstkontrolle</div><h1>Plan C liefert den höchsten Gewinn</h1></div></div>
${heading(1,'So rechnest du für jeden Plan',6)}
<p>Erlös = Stückzahl × Stückpreis. Gewinn = Erlös − Gesamtkosten.<br>Plan C ergibt 240 × 23 € = 5.520 € Erlös und 5.520 € − 4.200 € = <b class="solution">1.320 € Gewinn</b>.</p>
${table(true)}
${heading(2,'Wo liegt der größte Abstand?',3)}
<p><b>F</b> erzielt den höchsten Umsatz, <b>C</b> den höchsten Gewinn. Bei F sind die Kosten 1.200 € höher als bei C, der Erlös steigt nur um 600 €. Die Werkstatt verzichtet mit F auf <b class="solution">600&nbsp;€ Gewinn</b>.</p>
${graph}
<p style="font-size:13px;color:#415c71">Je 1 Punkt für die beiden Pläne und 1 Punkt für den begründeten Gewinnunterschied.</p>
${heading(3,'Eine ganze Tasche entscheidet',3)}
<p>Pro Tasche tragen 23 € − 10 € = <b>13 €</b> zur Deckung der Fixkosten bei. 1.800 € ÷ 13 € ≈ 138,46. Erst <b class="solution">139 Taschen</b> decken alle Kosten. Bei 138 Taschen fehlen noch 6 €, bei 139 bleiben 7 € übrig.</p>
<div class="work">Vergib je 1 Punkt für den Deckungsbeitrag, die Mindestmenge und die Gegenprobe. In Bankly kannst du die Punkte unter „Selbstkontrolle“ eintragen.</div>
<div class="note"><b>Bezug zur WiSo-Prüfung in Baden-Württemberg</b><br>Das Blatt übt die Unterscheidung aus dem <a href="${src}">GRIPS-Hinweis zu Sommer 2023, Aufgabe 2.1.2</a>. Fall, Zahlen und Aufgaben stammen von Bankly.</div>`,
  }
}
