// Kleine Lerneinheiten mit Fall, Rechenweg und kurzer Transferfrage.
export const guides = {
  1: {
    title: 'Verträge mit Minderjährigen',
    intro:
      'Prüfe zuerst Alter und Geschäftsfähigkeit, dann die rechtlichen Folgen und zuletzt die Zustimmung. Für einen Minderjährigen ab sieben Jahren ist ein Vertrag ohne rechtlichen Nachteil grundsätzlich selbstständig möglich. Eine Zahlungspflicht ist ein rechtlicher Nachteil, auch wenn der Kauf günstig ist.',
    rule: 'Einwilligung vor dem Abschluss, Genehmigung nach dem Abschluss.',
    example:
      'Mila ist 16. Sie kauft Kopfhörer für 120 € und soll drei Monatsraten zu 40 € zahlen. Ihre Eltern haben noch nicht zugestimmt.',
    steps: [
      'Die Raten verpflichten Mila. Das Geschäft ist nicht lediglich rechtlich vorteilhaft (§ 107 BGB).',
      'Nach der ersten Rate ist ihre Leistung noch nicht vollständig bewirkt. § 110 BGB greift hier noch nicht.',
      'Ohne vorherige Einwilligung hängt die Wirksamkeit des Vertrags von der Genehmigung der gesetzlichen Vertreter ab (§ 108 BGB).',
    ],
    trap: 'Ein eigenes Gehaltskonto oder genügend Geld auf dem Konto macht Minderjährige nicht voll geschäftsfähig.',
    check: 'Was ändert sich, wenn sie sofort vollständig aus frei überlassenem Taschengeld bezahlt?',
    answer:
      'Dann kann der Vertrag nach § 110 BGB von Anfang an wirksam sein. Maßgeblich ist, wofür ihr das Geld überlassen wurde.',
  },
  2: {
    title: 'Kontokosten vergleichen',
    intro:
      'Stelle beide Angebote für denselben Zeitraum und dasselbe Nutzungsverhalten gegenüber. Trenne Grundpreis, Stückpreise, Freiposten und Kartenentgelte. Erkläre am Ende, für welche Nutzung deine Empfehlung gilt.',
    rule: 'Monatskosten = Grundpreis + kostenpflichtige Buchungen × Stückpreis + Jahresgebühr / 12.',
    example:
      'Konto A kostet 4 € monatlich und 0,25 € ab der elften Buchung. Die Karte kostet 12 € pro Jahr. Bei B sind alle Leistungen für 9 € monatlich enthalten. Es fallen 30 Buchungen im Monat an.',
    steps: [
      'Von 30 Buchungen sind 20 kostenpflichtig. Die Karte kostet rechnerisch 1 € pro Monat.',
      'A kostet 4 + 20 × 0,25 + 1 = 10 € im Monat. B spart im Jahr 12 × 1 € = 12 €.',
      'Für die Kostengleichheit bleiben bei A genau 9 − 4 − 1 = 4 € für Buchungen. Das sind 16 bezahlte und 10 freie Buchungen. Bei 26 sind beide gleich teuer.',
    ],
    trap: 'Freiposten pro Monat dürfen nur dann in andere Monate übertragen werden, wenn der Vertrag das erlaubt.',
    check: 'Welche Empfehlung gibst du bei 22 Buchungen im Monat?',
    answer:
      'A kostet 4 + 12 × 0,25 + 1 = 8 €. Bei unveränderter Nutzung spart die Kundin damit 12 € im Jahr.',
  },
  3: {
    title: 'Fremdwährungen abrechnen',
    intro:
      'Markiere zuerst, welche Währung der Kunde braucht und welche er abgibt. Bei einer Rechnung in Fremdwährung kann eine Kursänderung vor dem Zahlungstermin den Eurobetrag verändern. Verwende den Kurs für die vorgegebene Zahlungsrichtung.',
    rule: 'Bei einer Notierung in USD je EUR gilt Eurobetrag = USD-Betrag / Kurs.',
    example:
      'Ein Exporteur erhält 13.200 USD. Abrechnungskurs 1 EUR = 1,10 USD. Die Bank berechnet 0,15 % vom Eurogegenwert, mindestens 20 €.',
    steps: [
      '13.200 / 1,10 = 12.000 €. Probe durch Rückrechnung mit 1,10.',
      '12.000 × 0,0015 = 18 €. Das Mindestentgelt ist höher, deshalb fallen 20 € an.',
      'Die Bank zieht das Entgelt vom Eingang ab und schreibt 11.980 € gut.',
    ],
    trap: 'Ein steigender Kurs in USD je EUR bedeutet für einen Exporteur mit Dollarerlösen einen geringeren Gegenwert in Euro.',
    check: 'Welche Gutschrift ergibt sich beim Kurs 1,20 USD je EUR?',
    answer: '13.200 / 1,20 = 11.000 €. Auch hier greift das Mindestentgelt, also bleiben 10.980 €.',
  },
  4: {
    title: 'Zinsen mit wechselndem Kapital',
    intro:
      'Lege für jede Änderung von Kapital oder Zinssatz eine eigene Zeitspanne an. Rechne nach der genannten Zinsmethode. Bei der vereinfachten kaufmännischen Rechnung in diesem Beispiel zählt jeder volle Monat 30 Tage.',
    rule: 'Zinsen = Kapital × Jahreszinssatz als Dezimalzahl × Zinstage / 360.',
    example:
      'Ein Konto wird mit 3 % p. a. verzinst. Im ersten Quartal liegen 8.000 € darauf, danach sechs Monate 10.000 € und zum Schluss drei Monate 4.000 €. Die Zinsen werden am Jahresende gebucht.',
    steps: [
      '90 Tage mit 8.000 € ergeben 8.000 × 0,03 × 90 / 360 = 60 €.',
      '180 Tage mit 10.000 € ergeben 150 €. Die letzten 90 Tage mit 4.000 € bringen 30 €.',
      'Die Zeitabschnitte ergeben zusammen 360 Tage. Die Bruttozinsen betragen 60 + 150 + 30 = 240 €.',
    ],
    trap: 'Eine unterjährige Einzahlung ist keine Zinsgutschrift. Zinseszinsen entstehen erst, wenn gutgeschriebene Zinsen selbst mitverzinst werden.',
    check:
      'Wie hoch ist nur die Kapitalertragsteuer bei 160 € freiem Pauschbetrag, 25 % Steuersatz und ohne weitere Abzüge?',
    answer: 'Auf 240 − 160 = 80 € entfallen 20 € Kapitalertragsteuer.',
  },
  5: {
    title: 'Zins, Tilgung und Restschuld',
    intro:
      'Eine Rate enthält Zins und Tilgung. Nur der Tilgungsteil baut die Schuld ab. Bei gleichbleibender Rate und konstantem Zinssatz nimmt der Zinsanteil mit der Restschuld ab.',
    rule: 'Restschuld am Monatsende = Anfangsschuld + Monatszinsbetrag − Rate.',
    example:
      'Auszahlung 9.000 €, Sollzins 6 % p. a., Monatsrate 300 € nachschüssig. Die Bank rechnet mit einem Zwölftel des Jahreszinssatzes und rundet jeden Zinsbetrag auf Cent.',
    steps: [
      'Monatszinssatz 0,06 / 12 = 0,005. Die erste Zinsbelastung beträgt 45 €.',
      'Die erste Tilgung beträgt 300 − 45 = 255 €. Die Schuld sinkt auf 8.745 €.',
      'Zweiter Zinsbetrag 8.745 × 0,005 = 43,725 €, gerundet 43,73 €. Nach der zweiten Rate bleiben 8.488,73 €.',
    ],
    trap: 'Verwende für die laufenden Zinsen den vereinbarten Sollzins. Der effektive Jahreszins dient dem Kostenvergleich.',
    check: 'Wie viel der ersten beiden Raten entfällt zusammen auf die Tilgung?',
    answer: '9.000 − 8.488,73 = 511,27 €. Die übrigen 88,73 € waren Zinsen.',
  },
  6: {
    title: 'Preis, Absatz und Gewinn',
    intro:
      'Eine Preiserhöhung verändert oft gleichzeitig den Absatz. Erstelle für jeden Preis eine Zeile mit Menge, Erlös, variablen Kosten, Fixkosten und Gewinn. Vergleiche erst danach die Ergebnisse.',
    rule: 'Gewinn = (Preis − variable Stückkosten) × Absatz − Fixkosten.',
    example:
      'Ein Bankservice kostet bisher 10 € bei 500 Nutzungen. Bei 12 € erwartet die Filiale nur noch 425 Nutzungen. Pro Vorgang fallen 4 € an, monatlich außerdem 2.000 € Fixkosten.',
    steps: [
      'Bisheriger Gewinn (10 − 4) × 500 − 2.000 = 1.000 €.',
      'Neuer Gewinn (12 − 4) × 425 − 2.000 = 1.400 €. Trotz 75 entfallender Vorgänge steigt der Gewinn um 400 €.',
      'Für denselben Gewinn wie vorher braucht die Filiale zum neuen Preis (2.000 + 1.000) / 8 = 375 Vorgänge.',
    ],
    trap: 'Maximaler Absatz, maximaler Umsatz und maximaler Gewinn können bei verschiedenen Preisen liegen.',
    check: 'Wo liegt die Gewinnschwelle beim Preis von 12 €?',
    answer: '2.000 / (12 − 4) = 250 Nutzungen. Dort beträgt der Gewinn null.',
  },
  7: {
    title: 'Buchungen aus Banksicht',
    intro:
      'Prüfe für jede Kontoseite, ob sie einen Vermögenswert oder eine Finanzierungsquelle der Bank zeigt. Aktivkonten nehmen im Soll zu, Passivkonten im Haben. Ein Kundenguthaben ist eine Verbindlichkeit der Bank.',
    rule: 'Bei der Buchung wird zuerst das Sollkonto und danach das Habenkonto genannt.',
    example:
      'Eine Kundin zahlt 900 € bar auf ihr Girokonto ein. Vorher ist ihr Konto um 350 € überzogen. Wie verändert sich die Bankbilanz?',
    steps: [
      'Die Kasse steigt auf der Aktivseite um 900 €.',
      'Mit 350 € gleicht die Kundin ihre Schuld aus. Die Forderung der Bank nimmt auf der Aktivseite um 350 € ab.',
      'Es entsteht ein Guthaben von 550 €. Die Verbindlichkeiten steigen um 550 €. Beide Bilanzseiten wachsen netto um 550 €.',
    ],
    trap: 'Die Einzahlung ist kein Ertrag. Beim Wechsel von einer Überziehung ins Guthaben ändert sich die Zuordnung des Kundenkontos.',
    check: 'Wie wirkt eine weitere Einzahlung von 100 € bei bestehendem Guthaben?',
    answer:
      'Kasse an Verbindlichkeiten gegenüber Kunden, jeweils 100 €. Die Bilanz verlängert sich um 100 €.',
  },
  8: {
    title: 'Anleihen richtig abrechnen',
    intro:
      'Der Kurs einer Anleihe wird häufig in Prozent des Nennwerts angegeben. Der Käufer vergütet dem Verkäufer bei einer üblichen Abrechnung mit gesonderten Stückzinsen dessen aufgelaufenen Zinsanspruch.',
    rule: 'Stückzinsen = Nennwert × Kupon als Dezimalzahl × Anteil der Zinsperiode.',
    example:
      'Nennwert 12.000 €, Kurs 101,5 % zuzüglich Stückzinsen, Kupon 3 % p. a., 80 von 360 Zinstagen, 0,25 % Provision auf den Kurswert. Keine weiteren Kosten.',
    steps: [
      'Der Kurswert beträgt 12.000 × 1,015 = 12.180 €.',
      'Die Stückzinsen betragen 12.000 × 0,03 × 80 / 360 = 80 €. Die Provision beträgt 12.180 × 0,0025 = 30,45 €.',
      'Beim Kauf addierst du alle drei Posten. Belastung 12.290,45 €.',
    ],
    trap: 'Der Kupon bezieht sich auf den Nennwert. Die Rendite hängt unter anderem vom tatsächlichen Kaufpreis ab.',
    check: 'Was kostet derselbe Kauf ohne Stückzinsen direkt zum Zinsperiodenbeginn?',
    answer: 'Bei gleichem Kurs und gleicher Provision 12.210,45 €.',
  },
  9: {
    title: 'Eigenmittel und Monatsrate',
    intro:
      'Die Kaufnebenkosten zählen zum Kapitalbedarf. Prüfe getrennt, wie viel Eigenkapital wirklich eingesetzt werden kann. Bei der Tragfähigkeit gehören laufende Wohnkosten und eine Reserve für Reparaturen in die Haushaltsrechnung.',
    rule: 'Anfängliche Monatsrate = Darlehen × (Sollzins + anfänglicher Tilgungssatz) / 12. Beide Sätze als Dezimalzahl einsetzen.',
    example:
      'Ein Kauf in Baden-Württemberg kostet 350.000 €. Rechne mit 5 % Grunderwerbsteuer, 2 % Notar und Grundbuch, 74.500 € einsetzbarem Eigenkapital und ohne Makler.',
    steps: [
      'Die Nebenkosten betragen 350.000 × 0,07 = 24.500 €. Gesamtkosten 374.500 €.',
      'Nach Abzug der Eigenmittel sind 300.000 € zu finanzieren.',
      'Mit 3,8 % Sollzins und 2,2 % anfänglicher Tilgung ergibt sich 300.000 × 0,06 / 12 = 1.500 € pro Monat.',
    ],
    trap: 'Die Zinsbindung kann vor der vollständigen Tilgung enden. Prüfe die Restschuld und eine mögliche Anschlussrate.',
    check: 'Wie viel der ersten Monatsrate entfällt bei monatlicher Zwölftelrechnung auf Zinsen?',
    answer: '300.000 × 0,038 / 12 = 950 €. Die übrigen 550 € tilgen den Kredit.',
  },
  10: {
    title: 'Inflation und Kaufkraft',
    intro:
      'Ein Index misst die Veränderung gegenüber einem Basiszeitpunkt. Für die Rate zwischen zwei anderen Zeitpunkten brauchst du den früheren der beiden Indexstände als Bezugsgröße.',
    rule: 'Reale Änderung = (1 + nominale Änderung) / (1 + Preisänderung) − 1.',
    example:
      'Der Verbraucherpreisindex steigt von 112 auf 117,6. Der Nettolohn steigt gleichzeitig von 2.000 € auf 2.060 €.',
    steps: [
      'Der Index steigt um 5,6 Punkte. Bezogen auf 112 entspricht das 5 %.',
      'Das Einkommen steigt um 60 / 2.000 = 3 %.',
      'Real ergibt sich 1,03 / 1,05 − 1 ≈ −1,90 %. In Preisen des Ausgangsjahres sind die 2.060 € nur noch etwa 1.961,90 € wert.',
    ],
    trap: 'Die Differenz aus nominalem Wachstum und Inflation ist nur eine Näherung. Runde für das genaue Ergebnis erst am Schluss.',
    check: 'Wie hoch müsste der Lohn sein, damit die Kaufkraft gleich bleibt?',
    answer: '2.000 × 1,05 = 2.100 €.',
  },
  11: {
    title: 'Was bringt ein Kreditgeschäft?',
    intro:
      'Die Marktzinsmethode trennt die Leistung aus dem Kundengeschäft von der Fristentransformation. Vergleiche den Kundenzins eines Kredits mit der alternativen Marktanlage bei vergleichbarer Laufzeit und Zinsbindung.',
    rule: 'Konditionsbeitrag im Aktivgeschäft = (Kundenzins − Marktzins) × Volumen × Zeitanteil.',
    example:
      'Ein Geschäftskunde nimmt 100.000 € für sechs Monate auf. Sollzins 5,4 % p. a., Vergleichszins 3,2 % p. a. Das Kreditvolumen bleibt konstant. Risikokosten 0,6 % p. a., einmalig 140 € Bearbeitungskosten.',
    steps: [
      'Die aktive Konditionsmarge beträgt 5,4 − 3,2 = 2,2 Prozentpunkte.',
      'Der Konditionsbeitrag beträgt 100.000 × 0,022 × 6/12 = 1.100 €.',
      'Risikokosten 100.000 × 0,006 × 6/12 = 300 €. Nach Bearbeitung verbleiben 1.100 − 300 − 140 = 660 €.',
    ],
    trap: 'Jahreswerte zeitanteilig umrechnen. Die einmaligen Stückkosten fallen hier vollständig an.',
    check: 'Was bleibt bei einem um 0,2 Prozentpunkte höheren Vergleichszins?',
    answer: 'Der Beitrag sinkt um 100.000 × 0,002 × 6/12 = 100 €. Es bleiben 560 €.',
  },
  12: {
    title: 'Versorgungslücken abschätzen',
    intro:
      'Vergleiche Bedarf und erwartete Leistungen zum selben Zeitpunkt und auf derselben Preisbasis. Prüfe zunächst die Versorgung im Alter, danach getrennt Erwerbsminderung und Hinterbliebenenschutz.',
    rule: 'Monatliche Lücke = angestrebtes Nettoeinkommen − erwartete Nettoleistungen.',
    example:
      'Eine Kundin benötigt in heutiger Kaufkraft 2.100 € pro Monat. Sie erwartet 1.380 € gesetzliche und 310 € betriebliche Nettorente, ebenfalls in heutiger Kaufkraft. Rentenbeginn in zehn Jahren.',
    steps: [
      'Beide Renten ergeben zusammen 1.690 € monatlich.',
      'Die Lücke beträgt in heutiger Kaufkraft 410 €.',
      'Bei angenommener Inflation von 2 % jährlich entsprechen 410 € heutiger Kaufkraft in zehn Jahren 410 × 1,02¹⁰ ≈ 499,79 € monatlich.',
    ],
    trap: 'Eine Versorgungslücke ist keine monatliche Sparrate. Für die Sparrate fehlen unter anderem Ansparzeit, Rendite, Kosten und Auszahlungsdauer.',
    check:
      'Eine weitere garantierte Rente deckt 90 € in heutiger Kaufkraft. Wie groß ist die heutige Lücke dann?',
    answer: '410 − 90 = 320 € monatlich.',
  },
  13: {
    title: 'Betriebsmittelbedarf beurteilen',
    intro:
      'Lager und Zahlungsziele binden Geld. Lieferantenkredite entlasten den Betrieb. Nutze für alle Stromgrößen dieselbe Periodenlänge und eine einheitliche Umsatzsteuerbasis.',
    rule: 'Durchschnittliche Forderungen = jährlicher Zielumsatz × Debitorenziel / 360 bei einem 360-Tage-Jahr.',
    example:
      'Ein Händler verkauft für 720.000 € pro Jahr auf Ziel. Seine Kunden zahlen nach 45 Tagen. Lieferanten gewähren bei 480.000 € Zieleinkäufen 30 Tage. Der Lagerwert beträgt im Schnitt 85.000 €. Rechne ohne Umsatzsteuer.',
    steps: [
      'Forderungen 720.000 × 45 / 360 = 90.000 €.',
      'Lieferantenkredite 480.000 × 30 / 360 = 40.000 €.',
      'Lager und Forderungen abzüglich Lieferantenkrediten binden im Mittel 85.000 + 90.000 − 40.000 = 135.000 €.',
    ],
    trap: 'Maßgeblich ist der Zielumsatz. Barumsätze erzeugen hier keine Kundenforderungen. Für eine Kreditlinie können saisonale Spitzen zusätzlich relevant sein.',
    check: 'Was ändert sich, wenn die Kunden zehn Tage früher zahlen?',
    answer: 'Die Forderungen sinken um 720.000 × 10 / 360 = 20.000 €. Der mittlere Bedarf beträgt 115.000 €.',
  },
}
