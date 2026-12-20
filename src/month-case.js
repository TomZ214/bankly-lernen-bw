const euro = (n) => n.toLocaleString('de-DE', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) + ' €'
const cents = (n) => Math.round(n * 100) / 100

// Each edition has fixed inputs so the learner can resume the same case next month.
export function monthlyCase(month) {
  const [year, m] = month.split('-').map(Number)
  const v = (year * 12 + m) % 17
  if (m % 4 === 1) {
    const balance = 120000 + v * 5000,
      payment = 850 + v * 20
    const interest = cents((balance * 0.036) / 12),
      principal = payment - interest
    return {
      title: 'Die erste Kreditrate',
      context:
        'Eine Kundin möchte wissen, wie sich ihre erste Monatsrate aufteilt. Die Bank rechnet mit zwölf gleich langen Monaten.',
      rows: [
        ['Darlehen', euro(balance)],
        ['Sollzins p. a.', '3,60 %'],
        ['Monatsrate', euro(payment)],
      ],
      steps: [
        [
          'Wie hoch ist der Zinsanteil der ersten Rate?',
          interest,
          'Rechne mit einem Zwölftel des Jahreszinses.',
          euro(balance) + ' × 3,60 % ÷ 12',
        ],
        [
          'Wie viel tilgt die Kundin mit der ersten Rate?',
          principal,
          'Nur der Anteil nach Abzug der Zinsen senkt die Schuld.',
          euro(payment) + ' − ' + euro(interest),
        ],
        [
          'Welche Restschuld bleibt nach der ersten Rate?',
          balance - principal,
          'Verringere die ursprüngliche Schuld um die Tilgung.',
          euro(balance) + ' − ' + euro(principal),
        ],
      ],
    }
  }
  if (m % 4 === 2) {
    const bill = 6400 + v * 250,
      discount = bill * 0.02,
      due = bill - discount
    const cost = Math.round(due / 2) / 100 // 9 % × 20/360 = 0,5 %, in Cent gerundet
    return {
      title: 'Früher zahlen oder warten?',
      context:
        'Eine Werkstatt kann heute mit Skonto oder in 20 Tagen ohne Abzug zahlen. Für die frühe Zahlung müsste sie den gesamten reduzierten Betrag für 20 Tage finanzieren. Rechne mit 360 Tagen und ohne Gebühren.',
      rows: [
        ['Rechnung', euro(bill)],
        ['Skonto heute', '2 %'],
        ['Kreditzins p. a.', '9 %'],
      ],
      steps: [
        [
          'Welcher Betrag ist heute nach Skonto zu überweisen?',
          due,
          'Nach Abzug des Skontos bleiben 98 %.',
          euro(bill) + ' × 98 %',
        ],
        [
          'Was kostet die Finanzierung über 20 Tage?',
          cost,
          'Verzinse den reduzierten Betrag zeitanteilig.',
          euro(due) + ' × 9 % × 20 ÷ 360',
        ],
        [
          'Wie viel spart die Werkstatt nach Abzug der Kreditzinsen?',
          cents(discount - cost),
          'Ziehe die Finanzierungskosten vom Skonto ab.',
          euro(discount) + ' − ' + euro(cost),
        ],
      ],
    }
  }
  if (m % 4 === 3) {
    const income = 2600 + v * 75,
      fixed = 1080 + v * 30,
      variable = 620 + v * 15,
      free = income - fixed - variable
    return {
      title: 'Spielraum im Haushaltsplan',
      context:
        'Ein Paar plant eine neue Kreditrate. Vom monatlichen Überschuss sollen 25 % als Reserve bleiben. Die Kosten enthalten bereits alle laufenden Verpflichtungen.',
      rows: [
        ['Nettoeinnahmen', euro(income)],
        ['Fixkosten', euro(fixed)],
        ['Variable Ausgaben', euro(variable)],
      ],
      steps: [
        [
          'Wie hoch ist der monatliche Überschuss vor der neuen Rate?',
          free,
          'Ziehe beide Kostenblöcke von den Einnahmen ab.',
          euro(income) + ' − ' + euro(fixed) + ' − ' + euro(variable),
        ],
        [
          'Welcher Betrag bleibt als Reserve?',
          free / 4,
          'Die Reserve ist ein Viertel des Überschusses.',
          euro(free) + ' × 25 %',
        ],
        [
          'Welche Rate passt höchstens in dieses Budget?',
          free * 0.75,
          'Die Reserve darf nicht für die Rate verwendet werden.',
          euro(free) + ' − ' + euro(free / 4),
        ],
      ],
    }
  }
  const amount = 18000 + v * 1500,
    first = cents((amount * 0.03) / 2),
    second = cents(((amount + first) * 0.032) / 2)
  return {
    title: 'Die zweite Zinsgutschrift',
    context:
      'Ein Kunde legt sein Festgeld zweimal für je 180 Zinstage an. Nach der ersten Laufzeit legt er die Zinsen vollständig mit an. Rechne mit 360 Tagen pro Jahr, ohne Steuern und Gebühren. Runde jede Gutschrift auf Cent.',
    rows: [
      ['Anlagebetrag', euro(amount)],
      ['Erste Laufzeit p. a.', '3,00 %'],
      ['Zweite Laufzeit p. a.', '3,20 %'],
    ],
    steps: [
      [
        'Wie hoch ist die erste Gutschrift?',
        first,
        '180 Zinstage entsprechen hier einem halben Jahr.',
        euro(amount) + ' × 3 % ÷ 2',
      ],
      [
        'Wie hoch ist allein die zweite Gutschrift?',
        second,
        'Die erste Gutschrift wird jetzt mitverzinst.',
        euro(amount + first) + ' × 3,20 % ÷ 2',
      ],
      [
        'Welchen Gesamtbetrag erhält der Kunde am Schluss?',
        cents(amount + first + second),
        'Addiere das ursprüngliche Kapital und beide Gutschriften.',
        euro(amount + first) + ' + ' + euro(second),
      ],
    ],
  }
}
