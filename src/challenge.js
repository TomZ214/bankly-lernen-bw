// Eigene Rechenfälle mit aufgabenspezifischen Annahmen und einem positiven Endergebnis.
export const challenges = {
  1: {
    title: 'Was landet auf dem Gehaltskonto?',
    prompt:
      'Ein Bankazubi erhält 1.480 € Grundvergütung, 100 € Sonderzahlung und 20 € vom Arbeitgeber für vermögenswirksame Leistungen (VL). Alle drei Beträge zählen zum Brutto. Die Arbeitnehmerbeiträge betragen im Modell 21,3 % des Bruttos, die Steuern insgesamt 39 €. Die Bank überweist 40 € an den VL-Vertrag, einschließlich des Arbeitgeberanteils. Wie viel überweist sie auf das Gehaltskonto?',
    unit: '€',
    answer: 1180.2,
    tip: 'Trenne die Abzüge vom Brutto und den Betrag, der anschließend direkt in den VL-Vertrag fließt.',
    hints: {
      1220.2: 'Das ist das Netto vor der Überweisung in den VL-Vertrag. Welcher Betrag geht direkt dorthin?',
      1200.2: 'Der Arbeitgeberanteil steckt bereits im Brutto. Die Bank überweist den vollen VL-Betrag an den Vertrag.',
    },
    steps: [
      ['Brutto bilden', '1.480 + 100 + 20 = 1.600 €. Der Arbeitgeberanteil für die VL zählt mit.'],
      ['Netto ermitteln', '1.600 × 0,213 = 340,80 € Sozialabgaben. Nach Steuern bleiben 1.600 − 340,80 − 39 = 1.220,20 €.'],
      ['Überweisung aufteilen', 'Die vollen 40 € gehen an den VL-Vertrag. Aufs Konto kommen 1.220,20 − 40 = 1.180,20 €.'],
    ],
  },
  2: {
    title: 'Welches Girokonto rechnet sich?',
    prompt:
      'Eine Kundin in Freiburg hat in acht Monaten je 18 Buchungen und in den übrigen vier Monaten je 44. Beim Kontomodell Flex kosten die ersten 15 Buchungen jedes Monats nichts, jede weitere 0,30 €. Hinzu kommen 4,90 € pro Monat und 12 € pro Jahr für die Karte. Beim Modell Komplett sind für 8,60 € im Monat alle Buchungen und die Karte enthalten. Wie viel spart sie pro Jahr mit dem günstigeren Modell?',
    unit: '€',
    answer: 9.6,
    tip: 'Ziehe die Freiposten in jedem Monat ab. Vergleiche danach die Jahreskosten beider Modelle.',
    hints: {
      112.8: 'Das sind die Jahreskosten für Flex. Um wie viel ist das andere Konto günstiger?',
      103.2: 'Das kostet Komplett im Jahr. Gesucht ist der Unterschied zwischen beiden Jahrespreisen.',
      2.4: 'Ist die jährliche Kartengebühr von Flex in deinem Vergleich enthalten?',
    },
    steps: [
      ['Buchungen über der Freigrenze', 'Je Monat sind 15 Buchungen frei. Die Bank berechnet 8 × 3 + 4 × 29 = 140 Buchungen.'],
      ['Jahreskosten vergleichen', 'Flex kostet 12 × 4,90 + 140 × 0,30 + 12 = 112,80 €. Komplett kostet 12 × 8,60 = 103,20 €.'],
      ['Ersparnis bestimmen', 'Mit Komplett spart die Kundin 112,80 − 103,20 = 9,60 € im Jahr.'],
    ],
  },
  3: {
    title: 'Skonto in US-Dollar',
    prompt:
      'Ein Betrieb aus Ulm darf bei sofortiger Zahlung 2 % Skonto von einer Rechnung über 19.800 USD abziehen. Die Bank rechnet mit 1 EUR = 1,10 USD. Sie berechnet 0,12 % des überwiesenen Eurogegenwerts, mindestens 25 €. Weitere Kosten fallen nicht an. Wie hoch ist die gesamte Kontobelastung in Euro bei Nutzung des Skontos?',
    unit: '€',
    answer: 17665,
    tip: 'Ziehe zuerst den Rabatt in Dollar ab. Rechne danach in Euro um und prüfe das Mindestentgelt.',
    hints: {
      17640: 'Das ist der Eurobetrag für die Rechnung. Das Entgelt der Bank kommt noch dazu.',
      17661.17: 'Vergleiche das prozentuale Entgelt mit dem Mindestbetrag. Welchen Betrag berechnet die Bank?',
    },
    steps: [
      ['Skonto abziehen', 'Der Lieferant erhält 19.800 × 0,98 = 19.404 USD.'],
      ['In Euro umrechnen', 'Ein Euro entspricht 1,10 USD. Daher teilst du 19.404 durch 1,10 und erhältst 17.640 €.'],
      ['Mindestentgelt prüfen', '17.640 × 0,0012 ≈ 21,17 €. Das liegt unter dem Mindestbetrag. Die Bank belastet 17.640 + 25 = 17.665 €.'],
    ],
  },
  4: {
    title: 'Zinsgutschrift nach einer Einzahlung',
    prompt:
      'Auf einem Sparkonto liegen drei volle Monate 18.000 €, nach einer Einzahlung neun volle Monate 22.000 €. Es gilt durchgehend ein Jahreszins von 3,2 %. Die Bank rechnet in Zwölfteln und schreibt die Zinsen am Jahresende gut. Noch 280 € sind freigestellt. Auf den Rest fallen 25 % Kapitalertragsteuer und darauf 5,5 % Solidaritätszuschlag an. Keine Kirchensteuer oder Verluste. Wie hoch ist die Nettozinsgutschrift?',
    unit: '€',
    answer: 568.61,
    tip: 'Berechne die Zinsen für beide Zeiträume getrennt. Nur der nicht freigestellte Anteil wird besteuert.',
    hints: {
      574: 'Die Kapitalertragsteuer ist abgezogen. Worauf werden die 5,5 % Solidaritätszuschlag berechnet?',
      672: 'Das ist der Bruttozins. Prüfe, wie viel davon noch freigestellt ist. Auf den übrigen Zins fallen Steuern an.',
    },
    steps: [
      ['Zinszeiträume trennen', '18.000 × 0,032 × 3/12 = 144 €. Nach der Einzahlung kommen 22.000 × 0,032 × 9/12 = 528 € hinzu.'],
      ['Steuerpflichtigen Anteil finden', 'Von 672 € sind 280 € freigestellt. Auf 392 € fallen 25 % Steuer an, also 98 €.'],
      ['Zuschlag und Steuer abziehen', 'Der Solidaritätszuschlag beträgt 98 × 0,055 = 5,39 €. Die Bank schreibt 672 − 98 − 5,39 = 568,61 € gut.'],
    ],
  },
  5: {
    title: 'Restschuld nach der zweiten Rate',
    prompt:
      'Ein Auto kostet 12.800 €. Die Kundin zahlt 2.100 € an und finanziert den Rest ohne weitere Kosten. Der Sollzins beträgt 6 % pro Jahr. Jeden Monat werden zuerst Zinsen in Höhe eines Zwölftels des Jahreszinssatzes auf die Anfangsschuld des Monats berechnet und auf Cent gerundet. Am Monatsende zahlt sie 350 €. Wie hoch ist die Restschuld direkt nach der zweiten Rate?',
    unit: '€',
    answer: 10105.52,
    tip: 'Berechne je Monat erst den Zins aus der aktuellen Schuld, dann ziehe die Rate ab.',
    hints: {
      10000: 'In jeder Rate stecken auch Zinsen. Wie viel der ersten Rate verringert tatsächlich die Schuld?',
      10107: 'Der zweite Monatszins fällt auf die Restschuld nach der ersten Zahlung an. Sie ist kleiner als am Anfang.',
    },
    steps: [
      ['Kreditsumme bestimmen', 'Nach der Anzahlung bleiben 12.800 − 2.100 = 10.700 €. Der Monatszins beträgt 6 % / 12 = 0,5 %.'],
      ['Erste Rate verrechnen', '10.700 × 0,005 = 53,50 € Zinsen. Die Restschuld sinkt auf 10.700 + 53,50 − 350 = 10.403,50 €.'],
      ['Zinsen neu berechnen', '10.403,50 × 0,005 ≈ 52,02 €. Nach der zweiten Rate bleiben 10.403,50 + 52,02 − 350 = 10.105,52 €.'],
    ],
  },
  6: {
    title: 'Preis und Nachfrage im Schließfachmarkt',
    prompt:
      'Bei 15 € Monatsmiete vermietet eine Bank 900 Schließfächer. Laut Marktmodell sinkt die Nachfrage je Euro Preiserhöhung um 50 Fächer. Jedes vermietete Fach verursacht monatlich 5 € variable Kosten. Die Fixkosten bleiben gleich. Um wie viel steigt der Monatsgewinn, wenn die Bank den Preis auf 17 € erhöht und die Nachfrage wie erwartet reagiert?',
    unit: '€',
    answer: 600,
    tip: 'Vergleiche für beide Preise die Miete abzüglich der Stückkosten. Multipliziere die Differenz jeweils mit der Zahl der vermieteten Fächer.',
    hints: {
      100: 'Das ist der Mehrumsatz. Die Bank spart zusätzlich variable Kosten für die weggefallenen Fächer.',
      9600: 'Das ist der neue Deckungsbeitrag. Wie viel hat die Bank vor der Preisänderung erwirtschaftet?',
    },
    steps: [
      ['Absatz anpassen', 'Der Preis steigt um 2 €. Die Nachfrage sinkt auf 900 − 2 × 50 = 800 Fächer.'],
      ['Deckungsbeiträge vergleichen', 'Bisher sind es (15 − 5) × 900 = 9.000 €. Nach der Erhöhung sind es (17 − 5) × 800 = 9.600 €.'],
      ['Gewinnänderung ablesen', 'Die Fixkosten bleiben gleich. Daher steigt der Gewinn um 9.600 − 9.000 = 600 € im Monat.'],
    ],
  },
  7: {
    title: 'Wertberichtigung zum Jahresabschluss',
    prompt:
      'Eine Bank hat eine Forderung über 162.000 €. Aus der Sicherheit erwartet sie netto 65.000 €. Vom verbleibenden ungesicherten Teil wird sie voraussichtlich 40 % zurückerhalten. Für die Forderung besteht bereits eine Einzelwertberichtigung von 14.000 €. Zeitwert und Zinsen bleiben außer Betracht. Um welchen Betrag muss die Bank die Einzelwertberichtigung erhöhen?',
    unit: '€',
    answer: 44200,
    tip: 'Gehe vom ungesicherten Teil aus. Unterscheide erwarteten Rückfluss, Ausfall und bereits gebuchte Vorsorge.',
    hints: {
      24800: 'Die 40 % sind der erwartete Rückfluss. Welcher Anteil der ungesicherten Forderung fällt aus?',
      58200: 'So hoch muss die Wertberichtigung insgesamt sein. Ein Teil davon ist schon gebucht.',
    },
    steps: [
      ['Sicherheit abziehen', '162.000 − 65.000 = 97.000 € bleiben ungesichert.'],
      ['Ausfall schätzen', 'Bei einem Rückfluss von 40 % fallen 60 % aus. Die Bank braucht 97.000 × 0,60 = 58.200 € Risikovorsorge.'],
      ['Bestand berücksichtigen', 'Die Bank hat bereits 14.000 € gebucht. Sie erhöht die Wertberichtigung um 58.200 − 14.000 = 44.200 €.'],
    ],
  },
  8: {
    title: 'Anleihekauf mit Stückzinsen',
    prompt:
      'Ein Kunde kauft eine Anleihe über 25.000 € Nennwert. Zum Kurs von 98,70 % zahlt er zusätzlich Stückzinsen. Der jährliche Kupon beträgt 3,6 %. Für die Abrechnung gelten 77 Zinstage bei einem Zinsjahr von 360 Tagen. Die Bank berechnet 0,4 % Provision vom Kurswert ohne Stückzinsen sowie 5 € Fremdspesen. Wie hoch ist die Belastung des Verrechnungskontos ohne Steuern?',
    unit: '€',
    answer: 24971.2,
    tip: 'Halte Nennwert und Kurswert auseinander. Die Stückzinsen und die Provision haben unterschiedliche Bezugsgrößen.',
    hints: {
      24778.7: 'Zum Kurswert mit Provision und Spesen kommen noch Zinsen für den Verkäufer. Nutze dafür den Nennwert.',
      24966.2: 'Kurswert, Stückzinsen und Provision passen. Welcher feste Betrag kommt noch dazu?',
    },
    steps: [
      ['Kurswert bestimmen', '25.000 × 0,987 = 24.675 €. Die Provision beträgt 24.675 × 0,004 = 98,70 €.'],
      ['Stückzinsen berechnen', 'Für die Zinsen zählt der Nennwert. 25.000 × 0,036 × 77/360 = 192,50 €.'],
      ['Belastung addieren', 'Zu Kurswert, Stückzinsen und Provision kommen die Fremdspesen. 24.675 + 192,50 + 98,70 + 5 = 24.971,20 €.'],
    ],
  },
  9: {
    title: 'Kauf mit Renovierung und Rücklage',
    prompt:
      'Ein Paar kauft in Esslingen eine Wohnung für 425.000 €. Die Grunderwerbsteuer beträgt 5 % des Kaufpreises. Für Notar und Grundbuch fallen zusammen 2 % des Kaufpreises an. Die Renovierung kostet 24.750 €. Von 112.500 € Ersparnissen bleiben 13.000 € als Reserve unangetastet. Weitere Kosten gibt es nicht. Der Rest wird zu 3,6 % Sollzins und 2,5 % anfänglicher Tilgung pro Jahr finanziert. Welche anfängliche Monatsrate ergibt sich bei zwölf gleichen Raten, gerundet auf Cent?',
    unit: '€',
    answer: 1931.67,
    tip: 'Ermittle die Gesamtkosten und ziehe nur das einsetzbare Eigenkapital ab. Aus dem Kredit folgt die Annuität.',
    hints: {
      23180: 'Das ist der Betrag für ein ganzes Jahr. Gefragt ist die Belastung in einem Monat.',
      1865.58: 'Die Rücklage bleibt auf dem Konto. Ziehst du sie von den Ersparnissen ab, bevor du den Kreditbedarf berechnest?',
    },
    steps: [
      ['Gesamtkosten ermitteln', 'Die 7 % Nebenkosten beziehen sich nur auf den Kaufpreis. Mit Renovierung sind es 425.000 × 1,07 + 24.750 = 479.500 €.'],
      ['Reserve schonen', 'Das Paar setzt 112.500 − 13.000 = 99.500 € ein und braucht 479.500 − 99.500 = 380.000 € Kredit.'],
      ['Monatsrate berechnen', 'Zins und anfängliche Tilgung ergeben zusammen 6,1 % im Jahr. 380.000 × 0,061 / 12 ≈ 1.931,67 €.'],
    ],
  },
  10: {
    title: 'Wie viel Kaufkraft bleibt?',
    prompt:
      'Im Basisjahr entfallen bei einem privaten Warenkorb 40 % der Ausgaben auf Wohnen und 60 % auf alle übrigen Güter. Die Mengen bleiben unverändert. Wohnen wird 10 % teurer, die übrigen Güter 2 %. Das Nettoeinkommen steigt um 5,5 %. Rechne mit dem exakten Verhältnis der Änderungsfaktoren und runde erst am Ende auf zwei Nachkommastellen. Um wie viel Prozent steigt die Kaufkraft gemessen an diesem Warenkorb?',
    unit: '%',
    answer: 0.29,
    tip: 'Gewichte die beiden Preisänderungen. Teile dann den Einkommensfaktor durch den Kostenfaktor und rechne die Änderung in Prozent um.',
    hints: {
      0.3: 'Die Differenz der Prozentsätze ist eine Näherung. Teile für die genaue Veränderung die beiden Wachstumsfaktoren.',
      5.2: 'Das ist der Preisanstieg des Warenkorbs. Wie verändert sich das Einkommen im Verhältnis zu diesen neuen Preisen?',
    },
    steps: [
      ['Preise gewichten', 'Die Preise für Wohnen zählen zu 40 %, die übrigen zu 60 %. Der neue Kostenfaktor ist 0,40 × 1,10 + 0,60 × 1,02 = 1,052.'],
      ['Kaufkraft vergleichen', 'Das Einkommen steigt um 5,5 %. Teile den Einkommensfaktor durch den Kostenfaktor. 1,055 / 1,052 ≈ 1,00285171.'],
      ['Änderung in Prozent angeben', 'Der Ausgangswert entspricht dem Faktor 1. Die Kaufkraft steigt um (1,055 / 1,052 − 1) × 100 ≈ 0,29 %.'],
    ],
  },
  11: {
    title: 'Ergebnis eines Firmenkredits',
    prompt:
      'Eine Bank vergibt für neun Monate 160.000 € zu 5,1 % Sollzins pro Jahr. Die Summe bleibt bis zum Laufzeitende vollständig ausstehend. Die laufzeitgleiche Marktanlage bringt 3,0 % pro Jahr, die jährlichen Risikokosten betragen 0,8 % des Kreditbetrags. Die Bearbeitung dauert einmalig 42 Minuten zu 70 € je Stunde, hinzu kommen einmalig 44 € Sachkosten. Rechne in Zwölfteln. Welcher Beitrag bleibt vor Gemeinkosten?',
    unit: '€',
    answer: 1467,
    tip: 'Ziehe vom Kundenzins zuerst den Marktzins und die Risikokosten ab. Die einmaligen Kosten fallen in voller Höhe an.',
    hints: {
      1516: 'Der Sachaufwand ist berücksichtigt. Rechne die Bearbeitungszeit in Stunden um und bewerte sie mit dem Stundensatz.',
      1560: 'Der zeitanteilige Beitrag vor Bearbeitungs- und Sachkosten stimmt. Beide Kosten fallen einmalig an.',
    },
    steps: [
      ['Spanne bestimmen', 'Vom Kundenzins gehen Marktzins und Risikokosten ab. 5,1 − 3,0 − 0,8 = 1,3 Prozentpunkte pro Jahr.'],
      ['Neun Monate ansetzen', '160.000 × 0,013 × 9/12 = 1.560 € vor einmaligen Kosten.'],
      ['Einmalige Kosten abziehen', 'Die Bearbeitung kostet 42/60 × 70 = 49 €. Nach den Sachkosten bleiben 1.560 − 49 − 44 = 1.467 €.'],
    ],
  },
  12: {
    title: 'Unfallversicherung mit Progression',
    prompt:
      'Nach einem Unfall wird ein Invaliditätsgrad von 38 % anerkannt. Die Grundsumme beträgt 180.000 €. Laut Beispieltabelle zählt jeder Prozentpunkt bis einschließlich 25 % einfach und jeder weitere bis 50 % doppelt. Die Versicherung hat für diesen Fall bereits 10.000 € Vorschuss gezahlt. Weitere Zu- oder Abschläge gibt es nicht. Wie viel muss sie noch auszahlen?',
    unit: '€',
    answer: 81800,
    tip: 'Teile den Invaliditätsgrad an der Grenze von 25 %. Nur der darüberliegende Anteil zählt doppelt.',
    hints: {
      58400: 'Mit der einfachen Quote fehlt die Progression. Wie viele Prozentpunkte zählen laut Tabelle doppelt?',
      91800: 'Das ist die gesamte Leistung. Welchen Teil davon hat die Versicherung bereits ausgezahlt?',
    },
    steps: [
      ['Progression aufteilen', 'Die ersten 25 Prozentpunkte zählen einfach. Nur die übrigen 38 − 25 = 13 Prozentpunkte zählen doppelt.'],
      ['Gesamtleistung ermitteln', '25 + 2 × 13 = 51. Die Versicherung leistet 51 % der Grundsumme, also 180.000 × 0,51 = 91.800 €.'],
      ['Vorschuss abziehen', 'Die Versicherung hat bereits 10.000 € gezahlt. Sie muss noch 91.800 − 10.000 = 81.800 € überweisen.'],
    ],
  },
  13: {
    title: 'Betriebsmittellinie für einen Händler',
    prompt:
      'Ein Händler hat 1.000.000 € Zielumsatz und 600.000 € Zieleinkäufe pro Jahr. Kunden zahlen nach durchschnittlich 45 Tagen. Der Händler begleicht seine Lieferantenrechnungen im Mittel nach 36 Tagen. Der durchschnittliche Lagerbestand beträgt 240.000 €. Für Forderungen und Lager stehen dauerhaft 190.000 € eigene Mittel zur Verfügung. Rechne mit 360 Tagen und gleichmäßig verteilten Geschäften ohne Umsatzsteuer. Wie hoch ist der zusätzliche Kreditbedarf nach Berücksichtigung der Lieferantenkredite?',
    unit: '€',
    answer: 115000,
    tip: 'Berechne Forderungen aus Zielumsatz und Lieferantenkredite aus Zieleinkäufen. Berücksichtige Lager und Eigenmittel.',
    hints: {
      175000: 'Die eigenen Mittel sind schon berücksichtigt. Wie viel des Bedarfs finanzieren die Lieferanten?',
      305000: 'Das ist der Bedarf nach Abzug der Lieferantenkredite. Welche eigenen Mittel stehen zusätzlich bereit?',
    },
    steps: [
      ['Forderungen berechnen', 'Kunden zahlen nach 45 Tagen. In Forderungen stecken im Mittel 1.000.000 × 45/360 = 125.000 €.'],
      ['Lieferantenziel berücksichtigen', 'Die Lieferanten finanzieren 600.000 × 36/360 = 60.000 €.'],
      ['Finanzierungslücke schließen', 'Addiere Lager und Forderungen. Ziehe Lieferantenkredite und eigene Mittel ab. 240.000 + 125.000 − 60.000 − 190.000 = 115.000 €.'],
    ],
  },
  '1-vertrag': {
    guide: 1,
    title: 'Reicht das Taschengeld an der Kasse?',
    prompt:
      'Jule (16) möchte einen Rucksack für 140 € und eine Trinkflasche für 16 € kaufen. Nur auf den Rucksack gibt es 15 % Rabatt. Ihre Eltern haben ihr 86,50 € zur freien Verfügung und 30 € ausschließlich zum Aufladen der Mensakarte gegeben. Über diesen Einkauf haben sie noch nicht gesprochen. Wie viel fehlt Jule, um beide Artikel sofort vollständig aus den frei verfügbaren Mitteln zu bezahlen?',
    unit: '€',
    answer: 48.5,
    tip: 'Prüfe zuerst den rabattierten Preis. Welches Geld darf Jule für den Einkauf nutzen?',
    steps: [
      ['Rabatt richtig zuordnen', 'Nur der Rucksack ist reduziert. Er kostet 140 × 0,85 = 119 €. Mit der Flasche sind es 135 €.'],
      ['Zweckbindung beachten', 'Für § 110 BGB muss Jule den Kaufpreis vollständig mit Geld bezahlen, das sie dafür oder zur freien Verfügung erhalten hat. Die 30 € für die Mensa scheiden aus.'],
      ['Fehlbetrag berechnen', 'Frei verfügbar sind 86,50 €. Es fehlen 135 − 86,50 = 48,50 €.'],
    ],
    hints: {
      18.5: 'Welchen Teil des Geldes haben die Eltern ausdrücklich für einen anderen Zweck bestimmt?',
      46.1: 'Prüfe, für welchen der beiden Artikel der Rabatt gilt.',
    },
  },
  '7-buchung': {
    guide: 7,
    title: 'Zwei Girokonten wechseln die Seite',
    prompt:
      'Tarek überweist Lina 1.480 € innerhalb derselben Bank. Vorher hat Tarek 380 € Guthaben und einen ausreichend hohen Dispo. Linas Konto ist um 620 € überzogen. Die Bank weist Forderungen und Verbindlichkeiten gegenüber Kunden getrennt aus. Es fallen keine Entgelte an. Um wie viel steigt die Bilanzsumme der Bank durch die Überweisung?',
    unit: '€',
    answer: 480,
    tip: 'Vergleiche die Forderungen der Bank vor und nach der Überweisung. Du kannst dieselbe Änderung auf der Passivseite nachrechnen.',
    steps: [
      ['Tareks Konto belasten', 'Sein Guthaben von 380 € entfällt. Die Bank bucht 1.480 − 380 = 1.100 € als neue Forderung im Soll.'],
      ['Linas Konto gutschreiben', 'Die 620 € Überziehung werden ausgeglichen. Die Bank bucht den Abgang der Forderung im Haben. Lina hat jetzt 1.480 − 620 = 860 € Guthaben.'],
      ['Bilanzseiten vergleichen', 'Die Forderungen steigen um 1.100 − 620 = 480 €. Auch die Verbindlichkeiten wachsen um 860 − 380 = 480 €. Die Bilanzsumme steigt also um 480 €.'],
    ],
    hints: {
      1100: 'Das ist Tareks neue Schuld. Welche Forderung der Bank nimmt durch die Gutschrift gleichzeitig ab?',
      860: 'Das ist Linas neues Guthaben. Welche Verbindlichkeit hatte die Bank vor der Überweisung gegenüber Tarek?',
    },
  },
  '12-rente': {
    guide: 12,
    title: 'Welche Lücke bleibt zum Rentenbeginn?',
    prompt:
      'In genau zwei Jahren möchte eine Kundin von ihrer Rente so viel kaufen können wie heute für 2.400 € im Monat. Die Preise steigen im ersten Jahr um 3 %, im zweiten um 2 %. Sie erwartet 1.560 € gesetzliche Rente im Monat und 5.160 € Betriebsrente im Jahr in zwölf gleichen Raten. Beide Renten sind als Nettobeträge zum Rentenbeginn angegeben. Wie viel fehlt ihr dann monatlich?',
    unit: '€',
    answer: 531.44,
    tip: 'Rechne den heutigen Bedarf bis zum Rentenbeginn hoch und vergleiche ihn mit beiden monatlichen Nettorenten.',
    steps: [
      ['Bedarf hochrechnen', 'Nach dem ersten Jahr sind es 2.400 × 1,03 = 2.472 €. Im zweiten Jahr steigt der Bedarf auf 2.472 × 1,02 = 2.521,44 €.'],
      ['Renten pro Monat addieren', 'Beide Beträge gelten schon für den Rentenbeginn. Pro Monat sind das 1.560 + 5.160 / 12 = 1.990 € netto.'],
      ['Versorgungslücke ermitteln', 'Vom künftigen Bedarf ziehst du beide Renten ab. Monatlich fehlen 2.521,44 − 1.990 = 531,44 €.'],
    ],
    hints: {
      530: 'Auf welchen Betrag beziehen sich die 2 % im zweiten Jahr? Berücksichtige zuerst den Preisanstieg im ersten Jahr.',
      430.75: 'Prüfe die Preisbasis. Welche Beträge sind schon für den Rentenbeginn angegeben, und welchen musst du noch hochrechnen?',
    },
  },
}

// Existing numeric keys remain the IDs of the original cases in backups.
// A guide may need a different skill than the field's original case.
export const challengeField = (id) => challenges[id].guide ?? Number(id)
export const fieldChallenges = (lf) => Object.keys(challenges).filter((id) => challengeField(id) === lf)
export const guideChallenge = (lf) => Object.keys(challenges).find((id) => challenges[id].guide === lf) ?? String(lf)
