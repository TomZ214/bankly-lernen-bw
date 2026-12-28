import { sample } from './random.js'

// Every case can be opened from practice. Match an error only when the actual
// question uses this calculation, not just because it comes from the same field.
export const cases = {
  karte: {
    title: 'Karte gestohlen',
    fields: [2],
    questions: ['2-12-0'],
    generate: card,
  },
  import: {
    title: 'Devisen abrechnen',
    fields: [3],
    questions: ['3-3-0', '3-3-1', '3-9-1', '3-13-0', '3-13-1', '3-13-2', '3-13-3', 'A-0-0'],
    generate: exchange,
  },
  zins: {
    title: 'Zinsen für einen Zeitraum',
    fields: [4],
    questions: ['4-2-0', '4-2-1'],
    generate: interest,
  },
  rate: {
    title: 'Zinsen im zweiten Monat',
    fields: [5, 9],
    questions: ['5-8-3', '9-3-1'],
    generate: instalment,
  },
  kupon: {
    title: 'Kupon und Kurswert',
    fields: [8],
    questions: ['8-0-0', '8-0-1'],
    generate: bond,
  },
  kredit: {
    title: 'Kredit in US-Dollar',
    fields: [10],
    questions: ['10-10-0', '10-10-1', '10-10-2'],
    generate: dollarLoan,
  },
  skonto: {
    title: 'Vorteil durch Skonto',
    fields: [13],
    questions: ['B-3-0'],
    generate: discount,
  },
}
export const coachFor = Object.fromEntries(
  Object.entries(cases).flatMap(([key, item]) => item.questions.map((id) => [id, key])),
)

// Six scenarios with eight different sets of amounts each. Keep a shuffled
// bag per topic, also across opening and closing the dialog, for this visit.
export const variations = 48
const bags = new Map()
export function drawCase(kind) {
  let bag = bags.get(kind)
  if (!bag?.numbers.length) {
    const numbers = sample(Array.from({ length: variations }, (_, i) => i))
    if (numbers.at(-1) === bag?.last) numbers.reverse()
    bag = { numbers }
    bags.set(kind, bag)
  }
  bag.last = bag.numbers.pop()
  return makeCase(kind, bag.last)
}

export function makeCase(kind, number) {
  const item = cases[kind]
  const exercise = item.generate(number % 6, Math.floor(number / 6))
  return { kind, number, title: item.title, ...exercise }
}

const money = new Intl.NumberFormat('de-DE', { minimumFractionDigits: 2, maximumFractionDigits: 2 })
const decimal = new Intl.NumberFormat('de-DE', { maximumFractionDigits: 2 })
export const amount = (n, unit = '€') => (unit === '%' ? decimal : money).format(n) + '\u00a0' + unit
const usd = (n) => amount(n, 'USD')
const percent = (bps) => amount(bps / 100, '%')
const quote = (points) => (points / 10000).toFixed(4).replace('.', ',')
// Positive integer inputs. Round once, to the nearest cent, even for half cents.
const ratio = (num, den) => Math.round((num * 100) / den) / 100
const step = (title, question, answer, calculation, hint, errors = [], unit = '€') => ({
  title, question, answer, calculation, hint, unit,
  errors: errors.filter(([n]) => n !== answer),
})

export function guidance(task, value) {
  const match = task.errors.find(([n]) => n === value)
  if (match) return match[1]
  if (Math.abs(value - task.answer) < 0.02) return 'Fast. Runde erst das Ergebnis dieses Schritts auf Cent.'
  return task.hint
}

function interest(i, j) {
  const principal = 1200 * (2 + j)
  const bps = [150, 200, 225, 250, 300, 375][i]
  const days = [90, 150, 60, 180, 120, 210][i]
  const year = ratio(principal * bps, 10000)
  const month = year / 12
  const total = ratio(year * days, 360)
  return {
    story: 'Das Guthaben bleibt unverändert. Rechne vor Steuern mit 360 Tagen im Jahr.',
    facts: [['Guthaben', amount(principal)], ['Zinssatz pro Jahr', percent(bps)], ['Laufzeit', days + ' Tage']],
    steps: [
      step('Jahreszinsen', 'Wie viel Zinsen gäbe es für ein ganzes Jahr?', year,
        `${amount(principal)} × ${percent(bps)}`,
        'Multipliziere das Guthaben mit dem Jahreszinssatz. Teile die Prozentzahl dafür durch 100.',
        [[total, 'Das ist schon der Zins für die Laufzeit. Gesucht ist zunächst ein ganzes Jahr.']]),
      step('30 Tage', 'Wie viel Zinsen entfallen auf 30 Tage?', month,
        `${amount(year)} ÷ 12`, '30 von 360 Tagen sind ein Zwölftel des Jahres.',
        [[year, 'Das ist noch der Jahresbetrag. Wie oft passen 30 Tage in 360 Tage?']]),
      step('Laufzeitzinsen', `Wie viel Zinsen gibt es für ${days} Tage?`, total,
        `${amount(month)} × ${days / 30}`, 'Teile die Jahreszinsen durch 360 und multipliziere mit den Zinstagen.',
        [[year, 'Das stimmt für 360 Tage. Rechne nur den Anteil für die Laufzeit.'],
         [month, 'Das sind die Zinsen für 30 Tage. Wie viele dieser Zeiträume sind es insgesamt?'],
         [ratio(year * days, 365), 'Hier gilt ein Zinsjahr mit 360 Tagen. Passe den Nenner an.']]),
    ],
  }
}

function instalment(i, j) {
  const principal = 12000 * (j + 2)
  const bps = [250, 300, 360, 400, 450, 500][i]
  const first = ratio(principal * bps, 120000)
  const repaid = 175 + 50 * j + 25 * i
  const rate = first + repaid
  const rest = principal - repaid
  const next = ratio(rest * bps, 120000)
  return {
    story: 'Die Rate wird am Monatsende gezahlt. Jeder Monat zählt als ein Zwölftel des Jahres.',
    facts: [['Darlehen', amount(principal)], ['Sollzins pro Jahr', percent(bps)], ['Monatsrate', amount(rate)]],
    steps: [
      step('Zinsen in Monat 1', 'Welcher Teil der ersten Rate sind Zinsen?', first,
        `${amount(principal)} × ${percent(bps)} ÷ 12`, 'Berechne die Zinsen auf das volle Darlehen für einen Monat.',
        [[rate, 'Die Rate enthält auch die Tilgung. Gesucht ist nur der Zinsanteil.'],
         [first * 12, 'Du hast die Jahreszinsen. Teile sie noch durch zwölf.']]),
      step('Restschuld', 'Wie viel schuldet der Kunde nach der ersten Rate?', rest,
        `${amount(principal)} − (${amount(rate)} − ${amount(first)})`,
        'Nur die Tilgung mindert die Schuld. Ziehe die Zinsen von der Rate ab und dann die Tilgung vom Darlehen.',
        [[principal - rate, 'Du hast die ganze Rate abgezogen. Nur der Teil nach Abzug der Zinsen tilgt die Schuld.'],
         [repaid, 'Die Tilgung stimmt. Ziehe sie noch vom Darlehen ab.']]),
      step('Zinsen in Monat 2', 'Wie hoch ist der Zinsanteil der zweiten Rate? Runde auf Cent.', next,
        `${amount(rest)} × ${percent(bps)} ÷ 12`, 'Berechne den Monatszins auf die Restschuld nach der ersten Tilgung.',
        [[first, 'Das sind die Zinsen für Monat 1. Die erste Tilgung hat die Schuld bereits gesenkt.'],
         [rest, 'Die Restschuld stimmt. Berechne darauf jetzt die Zinsen für einen Monat.'],
         [rate, 'Die Rate bleibt gleich. Der Zinsanteil wird kleiner, weil die Restschuld sinkt.'],
         [ratio(rest * bps, 10000), 'Das sind die Jahreszinsen auf die Restschuld. Teile sie durch zwölf.']]),
    ],
  }
}

function exchange(i, j) {
  const pay = i % 2 === 0
  const euro = 4500 + 500 * i + 1500 * j
  const bid = 10600 + 200 * i
  const ask = bid + 100
  const rate = pay ? bid : ask
  const dollars = euro * rate / 10000
  const minimum = [20, 15, 20, 25, 18, 20][i]
  const calculated = ratio(euro * 15, 10000)
  const fee = Math.max(calculated, minimum)
  const total = pay ? euro + fee : euro - fee
  const side = pay ? 'Die Bank kauft Euro zum Geldkurs.' : 'Die Bank verkauft Euro zum Briefkurs.'
  return {
    story: pay
      ? 'Ein Betrieb zahlt eine US-Rechnung vom Eurokonto. Beide Kurse zeigen USD je Euro.'
      : 'Ein Betrieb erhält eine Zahlung in Dollar auf sein Eurokonto. Beide Kurse zeigen USD je Euro.',
    facts: [['Zahlung', usd(dollars)], ['Geldkurs', quote(bid)], ['Briefkurs', quote(ask)],
      ['Entgelt vom Eurobetrag', '0,15 %'], ['Mindestentgelt', amount(minimum)]],
    steps: [
      step('Eurogegenwert', 'Wie viel Euro sind es vor Entgelt?', euro,
        `${usd(dollars)} ÷ ${quote(rate)} USD je Euro`, side + ' Teile die Dollar durch diesen Kurs.',
        [[ratio(dollars * 10000, pay ? ask : bid), 'Die Division passt, aber du hast die Kursseiten vertauscht. ' + side],
         [ratio(dollars * rate, 10000), 'Beim Multiplizieren würdest du Euro in Dollar tauschen. Hier gehst du von Dollar aus.']]),
      step('Entgelt', 'Wie viel Entgelt berechnet die Bank?', fee,
        calculated < minimum ? `0,15 % von ${amount(euro)} sind ${amount(calculated)}. Daher gilt das Minimum von ${amount(minimum)}.`
          : `${amount(euro)} × 0,15 %`,
        'Berechne 0,15 % vom Eurogegenwert. Nimm den höheren Betrag aus Ergebnis und Minimum.',
        [[Math.min(calculated, minimum), 'Vergleiche das Mindestentgelt mit dem errechneten Betrag. Es gilt der höhere.'],
         [calculated + minimum, 'Der Mindestbetrag ist eine Untergrenze und wird nicht zusätzlich berechnet.']]),
      step(pay ? 'Belastung' : 'Gutschrift', pay ? 'Wie viel belastet die Bank dem Eurokonto insgesamt?'
        : 'Wie viel schreibt die Bank dem Eurokonto nach Abzug des Entgelts gut?', total,
        `${amount(euro)} ${pay ? '+' : '−'} ${amount(fee)}`,
        side + (pay ? ' Das Entgelt kommt zur Belastung hinzu.' : ' Das Entgelt geht von der Gutschrift ab.'),
        [[euro, 'Der Gegenwert stimmt. Berücksichtige jetzt das Entgelt und den Mindestbetrag.'],
         [2 * euro - total, pay ? 'Eine ausgehende Zahlung kostet das Entgelt zusätzlich.' : 'Bei einer eingehenden Zahlung verringert das Entgelt die Gutschrift.'],
         [euro + (pay ? calculated : -calculated), 'Das prozentuale Entgelt liegt unter dem Mindestbetrag.']]),
    ],
  }
}

function dollarLoan(i, j) {
  const principal = 6000 * (j + 3)
  const bps = [225, 300, 450, 375, 500, 350][i]
  const rate = [11000, 11500, 10600, 12500, 11700, 10800][i]
  const charge = ratio(principal * bps, 10000)
  const due = principal + charge
  const total = ratio(due * 10000, rate)
  return {
    story: 'Ein Betrieb zahlt nach einem Jahr das ganze Darlehen samt Zinsen zurück. Entgelte entfallen.',
    facts: [['Darlehen', usd(principal)], ['Jahreszins', percent(bps)], ['Kurs bei Fälligkeit', '1 € = ' + quote(rate) + ' USD']],
    steps: [
      step('Zinsen in Dollar', 'Wie viel Zinsen muss der Betrieb in US-Dollar zahlen?', charge,
        `${usd(principal)} × ${percent(bps)}`, 'Rechne in Dollar. Der Kurs spielt erst beim Umtausch eine Rolle.',
        [[due, 'Du hast die Tilgung schon addiert. Gesucht sind nur die Zinsen.']], 'USD'),
      step('Fälliger Betrag', 'Wie viele US-Dollar muss der Betrieb insgesamt zahlen?', due,
        `${usd(principal)} + ${usd(charge)}`, 'Am Ende sind der volle Kreditbetrag und die Zinsen fällig.',
        [[principal, 'Das ist die Tilgung. Die Zinsen kommen noch dazu.']], 'USD'),
      step('Eurobedarf', 'Wie viele Euro braucht der Betrieb für die Rückzahlung inklusive Zinsen? Runde auf Cent.', total,
        `${usd(due)} ÷ ${quote(rate)} USD je Euro`, 'Teile die gesamte fällige Dollarsumme durch die Zahl der Dollar je Euro.',
        [[ratio(principal * 10000, rate), 'Das reicht für die Tilgung. Es fehlen noch die Zinsen für ein Jahr.'],
         [due, 'Der fällige Dollarbetrag stimmt. Rechne ihn in Euro um.'],
         [ratio(due * rate, 10000), 'Ein Euro kauft mehr als einen Dollar. Du brauchst daher weniger Euro als Dollar.']]),
    ],
  }
}

function card(i, j) {
  const before = [20, 30, 40, 100, 180, 260][i] + (i < 3 ? 0 : j * 20)
  const after = 80 + j * 20 + i * 10
  const full = before + after
  const share = Math.min(before, 50)
  const total = full - share
  return {
    story: 'Mit Mias gestohlener Karte und der ausgespähten PIN hebt ein Dieb zweimal Geld ab. Mia hat keine der beiden Abhebungen erlaubt.',
    conditions: 'Die Bank prüft Karte und PIN (starke Kundenauthentifizierung). Mia hätte den Diebstahl vor der ersten Abhebung bemerken können. Sie handelte nur leicht fahrlässig und ohne Betrugsabsicht. Die Bank verlangt den höchstmöglichen Schadenersatz.',
    facts: [['1. Abhebung vor der Sperranzeige', amount(before)], ['2. Abhebung nach der Sperranzeige', amount(after)]],
    steps: [
      {
        ...step('Erstattung der Bank', 'Wie viel muss die Bank Mia für beide Abhebungen zusammen erstatten?', full,
          `${amount(before)} + ${amount(after)}`, 'Addiere beide Abhebungen. Ein möglicher Schadenersatz ist ein eigener Anspruch der Bank.',
          [[Math.abs(before - after), 'Das wäre der Unterschied zwischen zwei Kontoständen. Hier siehst du zwei Abhebungen. Addiere die Beträge.'],
           [total, 'Das bleibt Mia nach dem Schadenersatz. Hier geht es zuerst um die volle Erstattung beider Abhebungen.'],
           [before, 'Auch die zweite Abhebung war nicht autorisiert. Addiere sie zur ersten.']]),
        explanation: 'Die Bank erstattet beide nicht autorisierten Abhebungen vollständig (§ 675u BGB).',
        followup: 'Ob Mia etwas an die Bank zahlen muss, prüfen wir getrennt im nächsten Schritt.',
      },
      {
        ...step('Schadenersatz', 'Wie viel Schadenersatz darf die Bank von Mia verlangen?', share,
          `${amount(share)} vor der Sperranzeige + ${amount(0)} danach`,
          'Hier zählt nur der Schaden vor der Sperranzeige, begrenzt auf 50 € (§ 675v BGB).',
          [[50, '50 € sind die Obergrenze. Der Schaden vor der Sperranzeige ist hier kleiner.'],
           [before, 'Für den Verlust vor der Sperranzeige gilt hier eine Haftungsgrenze.'],
           [100, 'Für die zweite Abhebung nach der Sperranzeige haftet Mia hier nicht.']]),
        explanation: 'Vor der Sperranzeige haftet Mia hier mit höchstens 50 € (§ 675v BGB). ' +
          (before < 50 ? 'Der Schaden war geringer, daher zählt nur die erste Abhebung. ' : '') +
          'Für die Abhebung nach der Sperranzeige haftet sie nicht.',
      },
      {
        ...step('Davon bleibt Mia', 'Wie viel bleibt Mia von der Erstattung, wenn sie den Schadenersatz gezahlt hat?', total,
          `${amount(full)} − ${amount(share)}`, 'Ziehe Mias Schadenersatz für die erste Abhebung von der vollständigen Erstattung ab.',
          [[full, 'Die Erstattung stimmt. Jetzt fehlt der Schadenersatz für die erste Abhebung.'],
           [share, 'Das ist Mias eigener Anteil. Gefragt ist, wie viel von der Erstattung übrig bleibt.'],
           [full - 50, 'Der Schaden vor der Sperranzeige war kleiner als die Obergrenze.'],
           [full - share - 50, 'Nach der Sperranzeige haftet Mia hier für die zweite Abhebung nicht.']]),
        explanation: `Von der Erstattung bleiben Mia ${amount(total)}. Ihr tatsächlicher Verlust beträgt ${amount(share)}.`,
      },
    ],
  }
}

function bond(i, j) {
  const nominal = 1000 * (j + 2)
  const price = [9500, 9800, 9750, 10200, 10100, 9650][i]
  const bps = [300, 250, 425, 350, 400, 225][i]
  const cost = ratio(nominal * price, 10000)
  const coupon = ratio(nominal * bps, 10000)
  const total = nominal + coupon - cost
  return {
    story: 'Kauf direkt nach dem Zinstermin. In einem Jahr gibt es den Jahreskupon und 100 % des Nennwerts zurück. Keine Kosten oder Steuern.',
    facts: [['Nennwert', amount(nominal)], ['Kaufkurs', percent(price)], ['Kupon pro Jahr', percent(bps)]],
    steps: [
      step('Kurswert', 'Wie viel kostet die Anleihe beim Kauf?', cost,
        `${amount(nominal)} × ${percent(price)}`, 'Der Kaufkurs ist in Prozent des Nennwerts angegeben.',
        [[nominal, 'Das ist der Nennwert. Berücksichtige noch den Kaufkurs.']]),
      step('Jahreskupon', 'Wie viel Euro Zinsen zahlt der Emittent für das Jahr?', coupon,
        `${amount(nominal)} × ${percent(bps)}`, 'Der Kupon bezieht sich auf den Nennwert.',
        [[ratio(cost * bps, 10000), 'Du hast den Kaufpreis verzinst. Für den Kupon zählt der Nennwert.']]),
      step('Ertrag', 'Wie viel Euro beträgt der gesamte Ertrag aus Zinsen und Kursveränderung?', total,
        `${amount(nominal)} + ${amount(coupon)} − ${amount(cost)}`,
        'Addiere den Jahreskupon zur Rückzahlung und ziehe den Kaufpreis ab.',
        [[coupon, cost > nominal ? 'Der Kupon stimmt. Beim Rückzahlen zu 100 % entsteht zusätzlich ein Kursverlust.'
          : 'Der Kupon stimmt. Denk auch an den Kursgewinn bei der Rückzahlung zu 100 %.'],
         [nominal + coupon, 'Das ist der gesamte Rückfluss. Ziehe noch den Kaufpreis ab.']]),
    ],
  }
}

function discount(i, j) {
  const invoice = 1500 * (j + 2)
  const bps = [150, 200, 300, 250, 175, 225][i]
  const savings = ratio(invoice * bps, 10000)
  const charge = 12 + i * 4 + j * 7
  const payment = invoice - savings
  const total = savings - charge
  return {
    story: 'Ein Betrieb nutzt die Skontofrist und finanziert die frühere Zahlung mit einem Kredit. Weitere Kosten fallen nicht an.',
    facts: [['Rechnung', amount(invoice)], ['Skonto', percent(bps)], ['Kreditzinsen gesamt', amount(charge)]],
    steps: [
      step('Skontoabzug', 'Wie viel darf der Betrieb von der Rechnung abziehen?', savings,
        `${amount(invoice)} × ${percent(bps)}`, 'Rechne den Skontosatz auf den vollen Rechnungsbetrag.',
        [[payment, 'Das ist schon der Überweisungsbetrag. Gefragt ist die Ersparnis vor den Kreditzinsen.']]),
      step('Überweisung', 'Wie viel erhält der Lieferant bei rechtzeitiger Zahlung?', payment,
        `${amount(invoice)} − ${amount(savings)}`, 'Ziehe den Skontoabzug von der Rechnung ab. Der Lieferant erhält keine Kreditzinsen.',
        [[payment + charge, 'Die Kreditzinsen gehen an die Bank und gehören nicht in die Überweisung.']]),
      step('Vorteil', 'Wie viel spart der Betrieb nach Abzug der Kreditzinsen?', total,
        `${amount(savings)} − ${amount(charge)}`, 'Vergleiche die Ersparnis durch Skonto mit den Kosten des Kredits.',
        [[savings, 'Der Skontoabzug stimmt. Ziehe jetzt die Kreditzinsen von der Ersparnis ab.'],
         [payment, 'Das ist der Betrag für den Lieferanten. Gefragt ist die Ersparnis nach Finanzierungskosten.'],
         [payment + charge, 'Das sind die Gesamtkosten. Wie viel niedriger sind sie als der volle Rechnungsbetrag?']]),
    ],
  }
}
