import { sample } from './random.js'

// Every level draws four unambiguous pairs. The two sides are shuffled independently.
export const decks = {
  1: [
    [
      'Konten & Zahlungen',
      [
        ['Oder-Konto', 'Jeder Inhaber darf allein über das Guthaben verfügen.'],
        ['Und-Konto', 'Die Inhaber verfügen nur gemeinsam.'],
        ['P-Konto', 'Schützt Guthaben im gesetzlichen Rahmen vor Pfändung.'],
        ['Treuhandkonto', 'Im eigenen Namen für fremdes Vermögen geführt.'],
        ['Dauerauftrag', 'Regelmäßige Überweisung mit festem Betrag.'],
        ['SEPA-Lastschrift', 'Einzug auf Grundlage eines Mandats.'],
        ['Sorten', 'Ausländische Münzen und Banknoten.'],
        ['Chargekarte', 'Kartenumsatz wird gesammelt und monatlich komplett abgerechnet.'],
      ],
    ],
    [
      'Am Beratungstisch',
      [
        ['„Ich will sofort an meine Rücklage.“', 'Tagesgeld'],
        ['„Mein Geld kann zwölf Monate fest zu einem vereinbarten Zins liegen.“', 'Festgeld'],
        ['„Ich möchte einen Teil meines Sparer-Pauschbetrags hier nutzen.“', 'Freistellungsauftrag'],
        [
          '„Ich möchte heute schon den Wechselkurs für ein späteres Geschäft festlegen.“',
          'Devisentermingeschäft',
        ],
        [
          '„Ich möchte mein Gehaltskonto für ein paar Tage im vereinbarten Rahmen überziehen.“',
          'Dispositionskredit',
        ],
        ['„Ich will den Kaufbetrag in festen monatlichen Beträgen zurückzahlen.“', 'Ratenkredit'],
        ['„Ich stehe für die Schuld meiner Tochter gegenüber der Bank ein.“', 'Bürgschaft'],
        [
          '„Mein Auto soll der Bank als Sicherheit gehören. Ich möchte es weiterfahren.“',
          'Sicherungsübereignung',
        ],
      ],
    ],
    [
      'Rechnen in der Filiale',
      [
        ['750 USD bei 1 € = 1,25 USD', '600 €', '750 / 1,25 = 600 €.'],
        ['Zinsen auf 2.400 € zu 3 % p. a. für 90/360 Tage', '18 €', '2.400 × 0,03 × 90 / 360 = 18 €.'],
        ['Jahreskosten bei 3,50 € monatlich plus 12 € pro Jahr', '54 €', '3,50 × 12 + 12 = 54 €.'],
        ['Steuer auf 400 € Zinsen, 80 € frei, 25 % ohne Zuschläge', '80 €', '(400 − 80) × 0,25 = 80 €.'],
        ['Kosten für 5.000 € Kredit bei 24 Raten à 220 €', '280 €', '24 × 220 − 5.000 = 280 €.'],
        [
          'Verfügbar bei 2.100 € netto, 1.480 € Kosten, 250 € Rücklage',
          '370 €',
          '2.100 − 1.480 − 250 = 370 €.',
        ],
        ['Sollzinsen auf 800 € zu 12 % p. a. für 45/360 Tage', '12 €', '800 × 0,12 × 45 / 360 = 12 €.'],
        ['0,8 % Entgelt auf 5.000 €', '40 €', '5.000 × 0,008 = 40 €.'],
      ],
    ],
  ],
  2: [
    [
      'Kapitalmarkt',
      [
        ['Aktie', 'Anteil am Grundkapital einer AG.'],
        ['Anleihe', 'Verbriefte Forderung gegen den Emittenten.'],
        ['Kupon', 'Vereinbarte Verzinsung, bezogen auf den Nennwert.'],
        ['Stückzinsen', 'Aufgelaufene Zinsen seit dem letzten Zinstermin.'],
        ['Bezugsrecht', 'Vorrang für Altaktionäre bei der Ausgabe neuer Aktien.'],
        ['Verkaufsoption', 'Recht, einen Basiswert zum vereinbarten Preis zu verkaufen.'],
        ['Ausgabeaufschlag', 'Zusätzlicher Betrag beim Erwerb eines Fondsanteils.'],
        ['Thesaurierung', 'Erträge bleiben im Fonds und werden wieder angelegt.'],
      ],
    ],
    [
      'Finanzierung & Vorsorge',
      [
        ['„Ich möchte eine gleichbleibende Rate während der Zinsbindung.“', 'Annuitätendarlehen'],
        ['„Ich will jedes Jahr gleich viel tilgen, die Rate soll sinken.“', 'Tilgungsdarlehen'],
        ['„Ich zahle nur Zinsen und tilge am Ende alles auf einmal.“', 'Festdarlehen'],
        ['„Ich möchte offene Rechnungen an einen Finanzdienstleister verkaufen.“', 'Factoring'],
        ['„Die Bank soll für meine Mietkaution bürgen.“', 'Mietaval'],
        ['„Wenn ich sterbe, soll meine Familie eine feste Summe erhalten.“', 'Risikolebensversicherung'],
        [
          '„Ich will den Ausfall meiner Arbeitskraft im bisherigen Beruf absichern.“',
          'Berufsunfähigkeitsversicherung',
        ],
        ['„Ich möchte mein Haus gegen Feuer und Sturm versichern.“', 'Wohngebäudeversicherung'],
      ],
    ],
    [
      'Kennzahlen',
      [
        [
          'Dividendenrendite bei 40 € Kurs und 2 € Dividende',
          '5 %',
          'Dividendenrendite = 2 / 40 × 100 = 5 %.',
        ],
        ['KGV bei 80 € Kurs und 5 € Gewinn je Aktie', '16', 'Kurs-Gewinn-Verhältnis = 80 / 5 = 16.'],
        ['10.000 € Nennwert, Kurs 97 %', '9.700 €', 'Kurswert = 10.000 × 0,97 = 9.700 €.'],
        [
          '240.000 € Darlehen, 3 % Zins und 2 % Anfangstilgung p. a.',
          '1.000 € Monatsrate',
          '240.000 × 0,05 / 12 = 1.000 €.',
        ],
        ['Preisindex steigt von 125 auf 130', '4 %', '5 / 125 × 100 = 4 %.'],
        ['80.000 € Eigenkapital bei 320.000 € Bilanzsumme', '25 %', '80.000 / 320.000 × 100 = 25 %.'],
        ['1,5 % Marge auf 200.000 € für ein Jahr', '3.000 €', '200.000 × 0,015 = 3.000 €.'],
        [
          '50.000 € Forderungen, 600.000 € Zielumsatz, 360 Tage',
          '30 Tage',
          'Debitorenziel = 50.000 / 600.000 × 360 = 30 Tage.',
        ],
      ],
    ],
  ],
}
export function makeVault(gap) {
  return decks[gap].map(([title, pairs]) => {
    const chosen = sample(pairs, 4)
    const order = sample([0, 1, 2, 3])
    if (order.every((n, i) => n === i)) order.push(order.shift())
    return { title, chosen, order }
  })
}
