// Eigene Rechenfälle mit aufgabenspezifischen Annahmen und einem positiven Endergebnis.
export const challenges = {
  1: {
    title: 'Was landet auf dem Gehaltskonto?',
    prompt:
      'Ein Bankazubi erhält 1.480 € Grundvergütung, 100 € Sonderzahlung und 20 € vom Arbeitgeber für vermögenswirksame Leistungen (VL). Alle drei Beträge zählen zum Brutto. Die Arbeitnehmerbeiträge betragen im Modell 21,3 % des Bruttos, die Steuern insgesamt 39 €. Die Bank überweist 40 € an den VL-Vertrag, einschließlich des Arbeitgeberanteils. Wie viel überweist sie auf das Gehaltskonto?',
    unit: '€',
    answer: 1180.2,
    solution:
      'Das Brutto beträgt 1.480 + 100 + 20 = 1.600 €. Davon gehen 1.600 × 0,213 = 340,80 € für die Sozialversicherung ab. Nach 39 € Steuern bleiben 1.220,20 €. Weil der Arbeitgeberanteil schon im Brutto enthalten ist, ziehst du die gesamte VL-Überweisung ab. 1.220,20 − 40 = 1.180,20 €.',
  },
  2: {
    title: 'Welches Girokonto rechnet sich?',
    prompt:
      'Eine Kundin in Freiburg hat in acht Monaten je 18 Buchungen und in den übrigen vier Monaten je 44. Beim Kontomodell Flex kosten die ersten 15 Buchungen jedes Monats nichts, jede weitere 0,30 €. Hinzu kommen 4,90 € pro Monat und 12 € pro Jahr für die Karte. Beim Modell Komplett sind für 8,60 € im Monat alle Buchungen und die Karte enthalten. Wie viel spart sie pro Jahr mit dem günstigeren Modell?',
    unit: '€',
    answer: 9.6,
    solution:
      'Bei Flex sind 8 × (18 − 15) + 4 × (44 − 15) = 140 Buchungen kostenpflichtig. Flex kostet 12 × 4,90 + 140 × 0,30 + 12 = 112,80 € im Jahr. Komplett kostet 12 × 8,60 = 103,20 €. Mit Komplett spart die Kundin 112,80 − 103,20 = 9,60 €.',
  },
  3: {
    title: 'Skonto in US-Dollar',
    prompt:
      'Ein Betrieb aus Ulm darf bei sofortiger Zahlung 2 % Skonto von einer Rechnung über 19.800 USD abziehen. Die Bank rechnet mit 1 EUR = 1,10 USD. Sie berechnet 0,12 % des überwiesenen Eurogegenwerts, mindestens 25 €. Weitere Kosten fallen nicht an. Wie hoch ist die gesamte Kontobelastung in Euro bei Nutzung des Skontos?',
    unit: '€',
    answer: 17665,
    solution:
      'Der Lieferant erhält 19.800 × 0,98 = 19.404 USD. Der Eurogegenwert ist 19.404 / 1,10 = 17.640 €. Das rechnerische Entgelt liegt mit 17.640 × 0,0012 ≈ 21,17 € unter dem Mindestbetrag. Die Bank belastet 17.640 + 25 = 17.665 €.',
  },
  4: {
    title: 'Zinsgutschrift nach einer Einzahlung',
    prompt:
      'Auf einem Sparkonto liegen drei volle Monate 18.000 €, nach einer Einzahlung neun volle Monate 22.000 €. Es gilt durchgehend ein Jahreszins von 3,2 %. Die Bank rechnet in Zwölfteln und schreibt die Zinsen am Jahresende gut. Noch 280 € sind freigestellt. Auf den Rest fallen 25 % Kapitalertragsteuer und darauf 5,5 % Solidaritätszuschlag an. Keine Kirchensteuer oder Verluste. Wie hoch ist die Nettozinsgutschrift?',
    unit: '€',
    answer: 568.61,
    solution:
      'Die Zinsen betragen 18.000 × 0,032 × 3/12 = 144 € und 22.000 × 0,032 × 9/12 = 528 €. Von 672 € sind 672 − 280 = 392 € steuerpflichtig. Die Steuer beträgt 98 €, der Zuschlag 98 × 0,055 = 5,39 €. Die Bank schreibt 672 − 98 − 5,39 = 568,61 € gut.',
  },
  5: {
    title: 'Restschuld nach der zweiten Rate',
    prompt:
      'Ein Auto kostet 12.800 €. Die Kundin zahlt 2.100 € an und finanziert den Rest ohne weitere Kosten. Der Sollzins beträgt 6 % pro Jahr. Jeden Monat werden zuerst Zinsen in Höhe eines Zwölftels des Jahreszinssatzes auf die Anfangsschuld des Monats berechnet und auf Cent gerundet. Am Monatsende zahlt sie 350 €. Wie hoch ist die Restschuld direkt nach der zweiten Rate?',
    unit: '€',
    answer: 10105.52,
    solution:
      'Der Kredit startet mit 12.800 − 2.100 = 10.700 €. Der Monatszins ist 0,5 %. Im ersten Monat entstehen 53,50 € Zinsen, die Restschuld fällt auf 10.700 + 53,50 − 350 = 10.403,50 €. Der zweite Zins beträgt gerundet 52,02 €. Es bleiben 10.403,50 + 52,02 − 350 = 10.105,52 €.',
  },
  6: {
    title: 'Preis und Nachfrage im Schließfachmarkt',
    prompt:
      'Bei 15 € Monatsmiete vermietet eine Bank 900 Schließfächer. Laut Marktmodell sinkt die Nachfrage je Euro Preiserhöhung um 50 Fächer. Jedes vermietete Fach verursacht monatlich 5 € variable Kosten. Die Fixkosten bleiben gleich. Um wie viel steigt der Monatsgewinn, wenn die Bank den Preis auf 17 € erhöht und die Nachfrage wie erwartet reagiert?',
    unit: '€',
    answer: 600,
    solution:
      'Bei 17 € bleiben 900 − 2 × 50 = 800 vermietete Fächer. Der Deckungsbeitrag steigt von (15 − 5) × 900 = 9.000 € auf (17 − 5) × 800 = 9.600 €. Weil die Fixkosten unverändert bleiben, wächst auch der Gewinn um 600 €.',
  },
  7: {
    title: 'Wertberichtigung zum Jahresabschluss',
    prompt:
      'Eine Bank hat eine Forderung über 162.000 €. Aus der Sicherheit erwartet sie netto 65.000 €. Vom verbleibenden ungesicherten Teil wird sie voraussichtlich 40 % zurückerhalten. Für die Forderung besteht bereits eine Einzelwertberichtigung von 14.000 €. Zeitwert und Zinsen bleiben außer Betracht. Um welchen Betrag muss die Bank die Einzelwertberichtigung erhöhen?',
    unit: '€',
    answer: 44200,
    solution:
      'Nach Verwertung bleiben 162.000 − 65.000 = 97.000 € ungesichert. Davon fallen voraussichtlich 60 % aus. Die erforderliche Wertberichtigung beträgt 97.000 × 0,60 = 58.200 €. Nach Abzug der vorhandenen 14.000 € fehlen noch 44.200 €.',
  },
  8: {
    title: 'Anleihekauf mit Stückzinsen',
    prompt:
      'Ein Kunde kauft 25.000 € Nennwert einer Anleihe zu 98,70 % ohne Stückzinsen. Der jährliche Kupon beträgt 3,6 %. Für die Abrechnung gelten 77 Zinstage bei einem Zinsjahr von 360 Tagen. Die Bank berechnet 0,4 % Provision vom Kurswert ohne Stückzinsen sowie 5 € Fremdspesen. Wie hoch ist die Belastung des Verrechnungskontos ohne Steuern?',
    unit: '€',
    answer: 24971.2,
    solution:
      'Kurswert = 25.000 × 0,987 = 24.675 €. Die Stückzinsen beziehen sich auf den Nennwert und betragen 25.000 × 0,036 × 77/360 = 192,50 €. Die Provision beträgt 24.675 × 0,004 = 98,70 €. Zusammen mit den Spesen ergeben sich 24.675 + 192,50 + 98,70 + 5 = 24.971,20 €.',
  },
  9: {
    title: 'Kauf mit Renovierung und Rücklage',
    prompt:
      'Ein Paar kauft in Esslingen eine Wohnung für 425.000 €. Rechne mit 5 % Grunderwerbsteuer und 2 % für Notar und Grundbuch, jeweils vom Kaufpreis. Die Renovierung kostet 24.750 €. Von 112.500 € Ersparnissen bleiben 13.000 € als Reserve unangetastet. Weitere Kosten gibt es nicht. Der Rest wird zu 3,6 % Sollzins und 2,5 % anfänglicher Tilgung pro Jahr finanziert. Welche anfängliche Monatsrate ergibt sich bei zwölf gleichen Raten? Runde auf Cent.',
    unit: '€',
    answer: 1931.67,
    solution:
      'Kauf und Renovierung kosten 425.000 × 1,07 + 24.750 = 479.500 €. Das Paar setzt 112.500 − 13.000 = 99.500 € ein und benötigt 380.000 € Kredit. Die jährliche Annuität beträgt 380.000 × 0,061 = 23.180 €. Geteilt durch zwölf ergibt das 1.931,67 € pro Monat.',
  },
  10: {
    title: 'Wie viel Kaufkraft bleibt?',
    prompt:
      'Im Basisjahr entfallen bei einem privaten Warenkorb 40 % der Ausgaben auf Wohnen und 60 % auf alle übrigen Güter. Die Mengen bleiben unverändert. Wohnen wird 10 % teurer, die übrigen Güter 2 %. Das Nettoeinkommen steigt um 5,5 %. Um wie viel Prozent steigt die Kaufkraft gemessen an diesem Warenkorb? Rechne mit dem exakten Verhältnis der Änderungsfaktoren und runde erst das Ergebnis auf zwei Nachkommastellen.',
    unit: '%',
    answer: 0.29,
    solution:
      'Der Kostenfaktor ist 0,40 × 1,10 + 0,60 × 1,02 = 1,052. Der Einkommensfaktor beträgt 1,055. Der reale Zuwachs ist (1,055 / 1,052 − 1) × 100 = 0,28517… %. Gerundet steigt die Kaufkraft um 0,29 %.',
  },
  11: {
    title: 'Ergebnis eines Firmenkredits',
    prompt:
      'Eine Bank vergibt für neun Monate 160.000 € zu 5,1 % Sollzins pro Jahr. Die Summe bleibt bis zum Laufzeitende vollständig ausstehend. Die laufzeitgleiche Marktanlage bringt 3,0 % pro Jahr, die jährlichen Risikokosten betragen 0,8 % des Kreditbetrags. Die Bearbeitung dauert einmalig 42 Minuten zu 70 € je Stunde, hinzu kommen einmalig 44 € Sachkosten. Welcher Beitrag bleibt vor Gemeinkosten? Rechne in Zwölfteln.',
    unit: '€',
    answer: 1467,
    solution:
      'Nach Marktzins und Risikokosten verbleiben 5,1 − 3,0 − 0,8 = 1,3 Prozentpunkte pro Jahr. Für neun Monate sind das 160.000 × 0,013 × 9/12 = 1.560 €. Die Bearbeitung kostet 42/60 × 70 = 49 €. Übrig bleiben 1.560 − 49 − 44 = 1.467 €.',
  },
  12: {
    title: 'Unfallversicherung mit Progression',
    prompt:
      'Nach einem Unfall wird ein Invaliditätsgrad von 38 % anerkannt. Die Grundsumme beträgt 180.000 €. Laut Beispieltabelle zählt jeder Prozentpunkt bis einschließlich 25 % einfach und jeder weitere bis 50 % doppelt. Die Versicherung hat für diesen Fall bereits 10.000 € Vorschuss gezahlt. Weitere Zu- oder Abschläge gibt es nicht. Wie viel muss sie noch auszahlen?',
    unit: '€',
    answer: 81800,
    solution:
      'Nur die 38 − 25 = 13 zusätzlichen Prozentpunkte werden verdoppelt. Die Leistung beträgt also 25 + 2 × 13 = 51 % der Grundsumme. Von 180.000 × 0,51 = 91.800 € sind 10.000 € bereits ausgezahlt. Es fehlen 81.800 €.',
  },
  13: {
    title: 'Betriebsmittellinie für einen Händler',
    prompt:
      'Ein Händler hat 1.000.000 € Zielumsatz und 600.000 € Zieleinkäufe pro Jahr. Kunden zahlen nach durchschnittlich 45 Tagen. Der Händler begleicht seine Lieferantenrechnungen im Mittel nach 36 Tagen. Der durchschnittliche Lagerbestand beträgt 240.000 €. Für Forderungen und Lager stehen dauerhaft 190.000 € eigene Mittel zur Verfügung. Rechne mit 360 Tagen und gleichmäßig verteilten Geschäften ohne Umsatzsteuer. Wie hoch ist der zusätzliche Kreditbedarf nach Berücksichtigung der Lieferantenkredite?',
    unit: '€',
    answer: 115000,
    solution:
      'Kundenforderungen binden 1.000.000 × 45/360 = 125.000 €. Lieferanten finanzieren 600.000 × 36/360 = 60.000 €. Nach Verrechnung von Lager, Lieferantenkrediten und Eigenmitteln ergibt sich ein Kreditbedarf von 125.000 + 240.000 − 60.000 − 190.000 = 115.000 €.',
  },
}
