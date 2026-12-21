// All terms and prices are supplied by the case. Each answer is an amount in euros.
export const calculations = [
  {
    lf: 1,
    title: 'Auszahlung nach einem Vorschuss',
    prompt:
      'Auf der Abrechnung stehen 1.392,50 € brutto, 54,10 € Steuern und 284,70 € Sozialabgaben des Azubis. Vom Netto gehen 20 € in den VL-Vertrag. 100 € wurden schon als Vorschuss gezahlt. Was landet jetzt auf dem Girokonto?',
    answer: 933.7,
    hint: 'Vom Netto gehen noch zwei Beträge ab. Die vermögenswirksamen Leistungen fließen in den Sparvertrag, den Vorschuss hat der Azubi bereits erhalten.',
    solution:
      '1.392,50 € − 54,10 € − 284,70 € = 1.053,70 € netto. Auf das Girokonto kommen davon 1.053,70 € − 20 € − 100 € = 933,70 €.',
  },
  {
    lf: 2,
    title: 'Dispozinsen nach einer Gutschrift',
    prompt:
      'Ein Girokonto ist acht Zinstage lang mit 1.800 € im Minus. Nach einer Gutschrift von 1.200 € bleibt es weitere zwölf Zinstage im Minus. Wie hoch sind die Sollzinsen für beide Zeiträume bei 12 % pro Jahr und 360 Zinstagen?',
    answer: 7.2,
    hint: 'Die Gutschrift senkt die Schuld. Berechne die Zinsen für acht und zwölf Tage getrennt.',
    solution:
      'Die ersten acht Tage kosten 1.800 € × 0,12 × 8 ÷ 360 = 4,80 €. Danach bleiben 600 € im Soll. Weitere 600 € × 0,12 × 12 ÷ 360 = 2,40 € ergeben insgesamt 7,20 €.',
  },
  {
    lf: 2,
    title: 'Geldautomat in Prag',
    prompt:
      'Eine Kundin hebt 4.800 tschechische Kronen ab. Die Bank rechnet 25 Kronen je Euro und berechnet 1,75 % vom Eurobetrag, mindestens 5,50 €. Weitere Kosten fallen nicht an. Wie hoch ist die Kontobelastung?',
    answer: 197.5,
    hint: 'Teile den Kronenbetrag durch 25. Vergleiche anschließend die prozentuale Gebühr mit dem Mindestentgelt.',
    solution:
      '4.800 ÷ 25 ergibt 192 €. Die errechnete Gebühr von 192 € × 0,0175 = 3,36 € liegt unter dem Minimum. Die Bank belastet 192 € + 5,50 € = 197,50 €.',
  },
  {
    lf: 3,
    title: 'Kartenzahlungen im Café',
    prompt:
      'Ein Café in Tübingen nimmt mit 86 Kartenzahlungen insgesamt 3.440 € ein. Der Zahlungsdienst behält 0,75 % vom Umsatz und 8 Cent je Zahlung ein. Wie viel überweist er dem Café?',
    answer: 3407.32,
    hint: 'Eine Gebühr hängt vom Umsatz ab, die andere von der Zahl der Zahlungen. Ziehe beide ab.',
    solution:
      '3.440 € × 0,0075 = 25,80 €. Pro Zahlung kommen 0,08 € hinzu, also 86 × 0,08 € = 6,88 €. Das Café erhält 3.440 € − 25,80 € − 6,88 € = 3.407,32 €.',
  },
  {
    lf: 4,
    title: 'Vorschusszinsen beim Sparbuch',
    prompt:
      'Pro Kalendermonat sind laut Vertrag 2.000 € ohne Kündigung frei. Davon wurden schon 1.450 € genutzt. Die Bank stimmt weiteren 3.350 € Auszahlung zu. Auf den Betrag über der Grenze fallen 0,6 % Vorschusszinsen pro Jahr für 90 von 360 Tagen an. Was kostet das?',
    answer: 4.2,
    hint: 'Wie viel ist diesen Monat noch frei? Ziehe nur diesen Rest von der neuen Auszahlung ab.',
    solution:
      '2.000 € − 1.450 € = 550 € sind noch frei. Für 3.350 € − 550 € = 2.800 € gilt der Vorschusszins. 2.800 € × 0,006 × 90 ÷ 360 = 4,20 €.',
  },
  {
    lf: 4,
    title: 'Lücke beim Bausparen',
    prompt:
      'Ein Tarif verlangt ein Mindestguthaben von 40 % der Bausparsumme von 65.000 €. Heute sind 17.250 € angespart. Wie viel fehlt nach zwölf weiteren Einzahlungen zu je 260 €? Lass Zinsen und Gebühren außer Betracht.',
    answer: 5630,
    hint: 'Ermittle zuerst den Zielbetrag. Ziehe dann das heutige Guthaben und alle zwölf Einzahlungen ab.',
    solution:
      'Das Mindestguthaben liegt bei 26.000 €. Nach zwölf Monaten sind 17.250 € + 12 × 260 € = 20.370 € angespart. Es fehlen 5.630 €. Für die Zuteilung können weitere Bedingungen gelten.',
  },
  {
    lf: 5,
    title: 'Leasing mit Sonderzahlung',
    prompt:
      'Zwei Angebote für dasselbe Auto mit gleicher Laufleistung und Rückgabe nach 36 Monaten. A verlangt 1.950 € vorab, 36 Raten zu 248 € und 750 € Überführung. B verlangt 36 Raten zu 318 € und 400 € Überführung. Um wie viel ist A insgesamt günstiger? Ignoriere Zinseffekte.',
    answer: 220,
    hint: 'Bei A kommen zwei einmalige Zahlungen hinzu. Vergleiche die Summen über alle 36 Monate.',
    solution:
      'A kostet 1.950 € + 36 × 248 € + 750 € = 11.628 €. B kostet 36 × 318 € + 400 € = 11.848 €. A spart insgesamt 220 €.',
  },
  {
    lf: 5,
    title: 'Was spart die Umschuldung?',
    prompt:
      'Der alte Kredit hat noch 18 Raten zu 285 €. Der neue Kredit löst ihn vollständig ab und kostet 24 Raten zu 202 €. Für die Ablösung sind zusätzlich 75 € fällig. Wie viel sinkt die Summe aller künftigen Zahlungen ohne Abzinsung?',
    answer: 207,
    hint: 'Die Monatsraten laufen unterschiedlich lange. Addiere die Ablösekosten einmal zum neuen Kredit.',
    solution:
      'Alt bleiben 18 × 285 € = 5.130 €. Neu fallen 24 × 202 € + 75 € = 4.923 € an. Die Ersparnis beträgt 207 € bei sechs zusätzlichen Monaten Laufzeit.',
  },
  {
    lf: 6,
    title: 'Mindestpreis und Angebotsüberhang',
    prompt:
      'Bei einem staatlichen Mindestpreis von 14 € bieten Betriebe 1.260 Stück an. Private Käufer fragen 980 Stück nach. Der Staat kauft die gesamte Restmenge zum Mindestpreis. Wie hoch sind seine Ausgaben?',
    answer: 3920,
    hint: 'Der Staat übernimmt nur den Teil des Angebots, den die privaten Käufer nicht nachfragen.',
    solution: '1.260 − 980 = 280 Stück bleiben übrig. Für den Ankauf zahlt der Staat 280 × 14 € = 3.920 €.',
  },
  {
    lf: 7,
    title: 'Versicherung zum Bilanzstichtag',
    prompt:
      'Eine Bank zahlt am 1. November 3.600 € im Voraus für den Versicherungsschutz bis zum 31. Oktober des Folgejahres. Die Prämie verteilt sich gleichmäßig auf zwölf Monate. Welcher Betrag gehört am 31. Dezember in die aktive Rechnungsabgrenzung?',
    answer: 3000,
    hint: 'Nur der Teil der Vorauszahlung, der auf Monate nach dem Stichtag entfällt, wird aktiv abgegrenzt.',
    solution:
      '3.600 € ÷ 12 = 300 € je Monat. November und Dezember sind laufender Aufwand. Januar bis Oktober liegen im Folgejahr. Der aktive Rechnungsabgrenzungsposten beträgt 10 × 300 € = 3.000 €.',
  },
  {
    lf: 8,
    title: 'Fehlende Bezugsrechte zukaufen',
    prompt:
      'Ein Depot enthält 81 Bezugsrechte. Für eine junge Aktie zu 32 € sind fünf Rechte nötig. Die Kundin bezieht 18 junge Aktien und kauft fehlende Rechte zu je 2,80 € hinzu. Die Bank berechnet insgesamt 8 € Spesen. Welcher Betrag wird dem Konto belastet?',
    answer: 609.2,
    hint: 'Die vorhandenen 81 Rechte kosten beim Bezug kein zusätzliches Geld. Ermittle zuerst die Zahl der fehlenden Rechte.',
    solution:
      '18 × 5 = 90 Rechte sind nötig. Es fehlen neun Rechte zu je 2,80 €, also 25,20 €. Hinzu kommen 18 × 32 € = 576 € und 8 € Spesen. Die Belastung beträgt 609,20 €.',
  },
  {
    lf: 9,
    title: 'Bereitstellungszinsen beim Hausbau',
    prompt:
      'Nach der bereitstellungsfreien Zeit sind von einem Baudarlehen noch 200.000 € nicht abgerufen. Nach zwei vollen Monaten werden 80.000 € abgerufen. Die Bank berechnet 0,25 % pro Monat auf den jeweils nicht abgerufenen Betrag. Wie viel fällt in den ersten drei vollen Monaten nach der Freistellung an?',
    answer: 1300,
    hint: 'Der Satz gilt je Monat. Im dritten Monat ist nur noch der verbleibende Rest zu berücksichtigen.',
    solution:
      'Für zwei Monate fallen 2 × 200.000 € × 0,0025 = 1.000 € an. Im dritten Monat kommen 120.000 € × 0,0025 = 300 € hinzu. Insgesamt sind es 1.300 €.',
  },
  {
    lf: 10,
    title: 'Zwei Jahre Preissteigerung',
    prompt:
      'Ein Warenkorb kostet heute 1.000 €. Sein Preis steigt im ersten Jahr um 2 % und im zweiten Jahr um 3 %. Wie viel Geld brauchst du nach beiden Jahren für denselben Warenkorb?',
    answer: 1050.6,
    hint: 'Für das zweite Jahr gilt der bereits gestiegene Preis als Ausgangswert.',
    solution:
      'Nach dem ersten Jahr kostet der Warenkorb 1.000 € × 1,02 = 1.020 €. Im zweiten Jahr steigt er um 30,60 € auf 1.050,60 €. Insgesamt beträgt die Steigerung 5,06 %.',
  },
  {
    lf: 11,
    title: 'Konditionsbeitrag einer Einlage',
    prompt:
      'Für ein Festgeld über 320.000 € zahlt die Bank 2,1 % pro Jahr. Eine laufzeitgleiche Refinanzierung am Markt kostet 2,7 % pro Jahr. Das Geld bleibt für 180 von 360 Tagen angelegt. Wie hoch ist der passive Konditionsbeitrag?',
    answer: 960,
    hint: 'Die Einlage spart der Bank Refinanzierungskosten. Ziehe den Kundenzins vom Marktzins ab und beachte die Laufzeit.',
    solution:
      '2,7 % − 2,1 % = 0,6 Prozentpunkte. Für ein halbes Jahr ergeben sich 320.000 € × 0,006 × 180 ÷ 360 = 960 €.',
  },
  {
    lf: 12,
    title: 'Selbstbehalt vor der Erstattung',
    prompt:
      'Ein Versicherungstarif zieht von den anerkannten Kosten zuerst 300 € Selbstbehalt ab. Vom Rest erstattet er 80 %. Bei einem Schaden erkennt die Versicherung 4.000 € an. Wie hoch ist die Auszahlung?',
    answer: 2960,
    hint: 'Beachte die Reihenfolge im Tarif. Der prozentuale Anteil bezieht sich auf die Kosten nach Abzug des Selbstbehalts.',
    solution:
      'Nach dem Selbstbehalt bleiben 4.000 € − 300 € = 3.700 €. Die Versicherung zahlt 3.700 € × 0,80 = 2.960 €. Der Eigenanteil beträgt damit 1.040 €.',
  },
  {
    lf: 13,
    title: 'Erste Auszahlung beim Factoring',
    prompt:
      'Ein Betrieb verkauft Forderungen über 40.000 €. Der Factor bevorschusst 90 %. Von diesem Vorschuss zieht er sofort 2 % Gebühr auf den gesamten Forderungsbetrag und 6 % Jahreszins auf den Vorschuss für 30 von 360 Tagen ab. Wie viel fließt sofort zu?',
    answer: 35020,
    hint: 'Gebühr und Zinsen haben verschiedene Bezugsgrößen. Für den Zins zählt der Vorschuss vor den Abzügen.',
    solution:
      'Der Vorschuss beträgt 36.000 €. Die Gebühr beträgt 40.000 € × 0,02 = 800 €. Zinsen von 36.000 € × 0,06 × 30 ÷ 360 = 180 € kommen hinzu. Sofort ausgezahlt werden 36.000 € − 800 € − 180 € = 35.020 €.',
  },
]
