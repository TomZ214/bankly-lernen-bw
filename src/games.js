import { sample } from './random.js'
export const flows = {
  1: [
    [
      'Auslandszahlung',
      'Eine Rechnung in US-Dollar wird mit Skonto bezahlt. Die Bank berechnet eine Provision auf den Eurobetrag.',
      [
        'Skonto vom Dollarbetrag abziehen',
        'Restbetrag zum vereinbarten Kurs in Euro umrechnen',
        'Provision aus diesem Eurobetrag berechnen',
        'Provision und Eurobetrag zur Kontobelastung addieren',
      ],
      'Die Provision bezieht sich auf den tatsächlich überwiesenen Gegenwert, also auf den Betrag nach Skonto.',
    ],
    [
      'Kontoauszug',
      'Eine neue Kartenzahlung wird direkt nach dem Gehalt gebucht. Bring die Salden in zeitliche Reihenfolge.',
      [
        'Anfangssaldo am Morgen übernehmen',
        'Gehalt als Gutschrift addieren',
        'Kartenzahlung vom neuen Saldo abziehen',
        'Abends den Endsaldo mit dem Auszug abgleichen',
      ],
      'Eine Gutschrift erhöht den Kontostand, die spätere Belastung reduziert ihn. Ein Konto kann dadurch auch ins Soll rutschen.',
    ],
    [
      'Zinsgutschrift',
      'Ein Festgeld wird fällig. Rechne vereinfacht ohne Kirchensteuer und Solidaritätszuschlag.',
      [
        'Bruttozinsen für die Laufzeit ermitteln',
        'Noch freien Pauschbetrag bis zur Höhe der Zinsen abziehen',
        'Auf den steuerpflichtigen Rest 25 % Steuer berechnen',
        'Steuer von den Bruttozinsen abziehen',
      ],
      'Der freie Pauschbetrag senkt die Bemessungsgrundlage. Von der Gutschrift wird nur die tatsächlich anfallende Steuer einbehalten.',
    ],
    [
      'Ratenkredit',
      'Ermittle die neue Restschuld nach der ersten Monatsrate. Es gibt keine weiteren Kosten.',
      [
        'Jahreszinssatz durch zwölf teilen',
        'Monatszins auf die Anfangsschuld berechnen',
        'Monatszins von der Rate abziehen',
        'Tilgungsbetrag von der Anfangsschuld abziehen',
      ],
      'Nur der Teil der Rate, der nach den Zinsen übrig bleibt, tilgt die Schuld.',
    ],
    [
      'Haushaltsrechnung',
      'Entwickle aus den regelmäßigen Monatseinnahmen eine tragbare Kreditrate. Der Puffer soll vom Überschuss abhängen.',
      [
        'Alle regelmäßigen Nettoeinnahmen addieren',
        'Laufende Ausgaben von der Summe abziehen',
        '20 % dieses Überschusses als Puffer berechnen',
        'Den Puffer abziehen und die mögliche Rate ablesen',
      ],
      'Hier sind 20 % als Annahme vorgegeben. Ein passender Puffer hängt im Einzelfall vom Haushalt ab.',
    ],
    [
      'Geschäftskonto',
      'Ein Händler erhält seine Kartenerlöse abzüglich eines prozentualen Entgelts. Die Abrechnung enthält eine Retoure.',
      [
        'Kartenzahlungen des Tages zusammenzählen',
        'Erstattete Retoure von der Tagessumme abziehen',
        'Entgelt auf den verbleibenden Umsatz berechnen',
        'Nettoauszahlung nach Abzug des Entgelts prüfen',
      ],
      'Entscheidend ist der Vertrag. Hier fällt das Entgelt nur auf die nach der Erstattung verbleibenden Umsätze an.',
    ],
  ],
  2: [
    [
      'Anleihekauf',
      'Die Bank berechnet ihre Provision auf den Kurswert. Stückzinsen sind separat ausgewiesen.',
      [
        'Nominalbetrag mit dem Kurs in Prozent multiplizieren',
        'Provision aus dem Kurswert errechnen',
        'Kurswert und Provision zur Zwischensumme addieren',
        'Ausgewiesene Stückzinsen zur Zwischensumme addieren',
      ],
      'Der Kurswert ist die Basis der Provision. Stückzinsen vergüten die Zeit seit dem letzten Zinstermin.',
    ],
    [
      'Baufinanzierung',
      'Wie hoch ist die anfängliche Monatsrate? Nebenkosten und einsetzbares Eigenkapital sind bekannt.',
      [
        'Kaufpreis und Nebenkosten addieren',
        'Einsetzbares Eigenkapital vom Gesamtbedarf abziehen',
        'Darlehenssumme mit der Summe aus Zins- und Tilgungssatz multiplizieren',
        'Jährliche Annuität auf zwölf Monate verteilen',
      ],
      'Die Annuität wird auf das Darlehen berechnet, während der Gesamtbedarf auch den selbst finanzierten Anteil enthält.',
    ],
    [
      'Fondsbewertung',
      'Ermittle den Ausgabepreis mit einem prozentualen Aufschlag auf den Anteilswert.',
      [
        'Marktwerte und Bankguthaben des Fonds addieren',
        'Verbindlichkeiten von der Summe abziehen',
        'Nettofondsvermögen durch die Zahl der Anteile teilen',
        'Aufschlag zum Anteilswert addieren',
      ],
      'Die Verbindlichkeiten werden schon bei der Ermittlung des Nettofondsvermögens berücksichtigt.',
    ],
    [
      'Kaufkraft',
      'Wie stark ist die Kaufkraft eines gestiegenen Gehalts bei Inflation gewachsen? Die Preisindizes liegen vor.',
      [
        'Neues Gehalt durch altes Gehalt teilen',
        'Diesen Faktor durch den Preisfaktor teilen',
        'Vom realen Faktor eins abziehen',
        'Dezimalzahl mit 100 multiplizieren und als Prozent angeben',
      ],
      'Der Quotient der Faktoren liefert die exakte reale Veränderung. Einfaches Subtrahieren der Prozentwerte ist nur eine Näherung.',
    ],
    [
      'Betriebsergebnis',
      'Ein Betrieb verkauft genau ein Produkt. Berechne das Ergebnis über den Stückdeckungsbeitrag und prüfe das Vorzeichen.',
      [
        'Variable Stückkosten vom Stückpreis abziehen',
        'Stückdeckungsbeitrag mit der Absatzmenge multiplizieren',
        'Fixkosten vom gesamten Deckungsbeitrag abziehen',
        'Das Ergebnis als Gewinn, Verlust oder Kostendeckung einordnen',
      ],
      'Erst die Summe der Stückdeckungsbeiträge zeigt, ob die gesamten Fixkosten gedeckt sind.',
    ],
    [
      'Kreditrisiko',
      'Eine Einzelwertberichtigung soll angepasst werden. Der erwartete Ausfall bezieht sich auf den ungesicherten Teil.',
      [
        'Verwertungskosten vom erwarteten Verkaufserlös abziehen',
        'Nettoerlös von der ausstehenden Forderung abziehen',
        'Ungesicherten Teil mit der Ausfallquote multiplizieren',
        'Erforderliche Wertberichtigung mit dem bisherigen Bestand vergleichen',
      ],
      'Eine bestehende Wertberichtigung verringert die nötige Zuführung. Übersteigt der Bestand den neuen Bedarf, ist eine Auflösung zu prüfen.',
    ],
  ],
}
const euros = new Intl.NumberFormat('de-DE', { style: 'currency', currency: 'EUR' })
const fmt = (n) => euros.format(n)
const pick = (a) => sample(a, 1)[0]
const number = (min, max) => min + Math.floor(Math.random() * (max - min + 1))
// Each receipt has four independent amounts, so one bad line never changes a later line.
export function receipt(gap, kind) {
  const k = number(12, 48) * 100,
    rate = pick([2, 3, 4, 5]),
    n = number(2, 7)
  let title, rule, rows
  if (kind === 0) {
    const credit = gap === 2
    title = credit ? 'Darlehensangebote' : 'Festgeldangebote'
    const cap = credit ? k * 40 : k
    rule = credit
      ? 'Anfängliche Monatsrate bei ' +
        fmt(cap) +
        ' Darlehen und 2 % Anfangstilgung. Welches Angebot ist falsch berechnet?'
      : 'Bruttozinsen auf ' +
        fmt(cap) +
        ' bei ' +
        rate +
        ' % pro Jahr und 360 Zinstagen. Wo stimmt der Betrag nicht?'
    rows = (credit ? [2, 3, 4, 5] : [30, 90, 180, 270]).map((v) =>
      credit
        ? [v + ' % Sollzins', (cap * (v + 2)) / 1200, fmt(cap) + ' × ' + (v + 2) + ' % ÷ 12']
        : [v + ' Tage', (cap * rate * v) / 36000, fmt(cap) + ' × ' + rate + ' % × ' + v + ' ÷ 360'],
    )
  } else if (kind === 1) {
    const stock = gap === 2
    title = stock ? 'Depotabrechnung' : 'Kontogebühren'
    const price = number(18, 88)
    rule = stock
      ? 'Ein Anteil kostet ' +
        fmt(price) +
        '. Je Kauf kommen 5 € Orderentgelt hinzu. In welcher Abrechnung liegt ein Fehler?'
      : 'Pro Monat ' +
        fmt(n) +
        ' Grundpreis. Die ersten zehn Buchungen sind inklusive, danach je 0,30 €. Welcher Monat wurde falsch abgerechnet?'
    rows = [n + 1, n + 10, n + 18, n + 24].map((v) =>
      stock
        ? [v + ' Anteile', v * price + 5, v + ' × ' + fmt(price) + ' + 5 €']
        : [v + ' Buchungen', n + Math.max(0, v - 10) * 0.3, n + ' € + ' + Math.max(0, v - 10) + ' × 0,30 €'],
    )
  } else if (kind === 2) {
    const equity = gap === 2
    title = equity ? 'Bilanzvergleich' : 'Zahlung mit Skonto'
    rule = equity
      ? 'Vier Firmen mit gleicher Bilanzsumme von ' +
        fmt(k * 100) +
        '. Wo passt das Eigenkapital nicht zur angegebenen Quote?'
      : 'Der Lieferant gewährt ' +
        rate +
        ' % Skonto auf jede Rechnung. Welcher Überweisungsbetrag ist falsch?'
    rows = [n + 10, n + 15, n + 25, n + 40].map((v) =>
      equity
        ? [v + ' % Eigenkapital', k * v, fmt(k * 100) + ' × ' + v + ' %']
        : [fmt(v * 50) + ' brutto', v * 50 * (1 - rate / 100), fmt(v * 50) + ' × ' + (100 - rate) + ' %'],
    )
  } else {
    const bond = gap === 2
    title = bond ? 'Kurswerte' : 'Geldwechsel'
    const fx = pick([1.05, 1.1, 1.15, 1.2])
    rule = bond
      ? 'Nennwert je Anleihe ' + fmt(k * 10) + '. Welcher Kurswert vor Kosten und Stückzinsen ist falsch?'
      : 'Für 1 € gibt es ' +
        fx.toFixed(2).replace('.', ',') +
        ' USD. Welcher Eurobetrag vor Gebühren stimmt nicht?'
    rows = (bond ? [95, 98, 101, 103] : [2, 4, 7, 9]).map((v) =>
      bond
        ? [v + ' % Kurs', (k * v) / 10, fmt(k * 10) + ' × ' + v + ' %']
        : [
            Math.round(v * 100 * fx) + ' USD',
            v * 100,
            Math.round(v * 100 * fx) + ' USD ÷ ' + fx.toFixed(2).replace('.', ','),
          ],
    )
  }
  const bad = number(0, 3)
  const change = pick([1, -1]) * pick([0.05, 0.1, 0.15])
  const wrong = rows[bad]
  const diff = Math.max(0.3, Math.round(wrong[1] * Math.abs(change) * 100) / 100)
  return {
    title,
    rule,
    rows: rows.map(([label, amount], i) => [label, fmt(amount + (i === bad ? Math.sign(change) * diff : 0))]),
    bad,
    answer: Math.round(wrong[1] * 100) / 100,
    why: 'Für die Zeile „' + wrong[0] + '“ gilt ' + wrong[2] + ' = ' + fmt(wrong[1]) + '.',
  }
}
export function gameRounds(gap, game) {
  if (game === 'check') return sample([0, 1, 2, 3], 3).map((kind) => receipt(gap, kind))
  return sample(flows[gap], 3).map(([title, rule, steps, why]) => {
    const order = sample([0, 1, 2, 3])
    if (order.every((x, i) => x === i)) order.reverse()
    return { title, rule, steps, why, order }
  })
}
