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
      'Das Mindestguthaben liegt bei 26.000 €. Nach den zwölf Einzahlungen sind 17.250 € + 12 × 260 € = 20.370 € angespart. Es fehlen 5.630 €. Für die Zuteilung können weitere Bedingungen gelten.',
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
  {
    lf: 1,
    title: 'Absagen beim Filialworkshop',
    prompt:
      'Für einen Workshop kosten Raum und Technik 340 €, die Referentin 420 €. Für alle 32 Angemeldeten sind je 15 € Verpflegung fest gebucht. Sechs sagen ab. Nur wer kommt, zahlt 20 € Teilnahmebeitrag. Wie viel muss die Filiale selbst tragen?',
    answer: 720,
    hint: 'Die Absagen ändern nur die Einnahmen. Wie viele Essen bezahlt die Filiale, wie viele Gäste zahlen einen Beitrag?',
    solution:
      'Die Kosten bleiben bei 340 € + 420 € + 32 × 15 € = 1.240 €. Von 26 Gästen kommen 26 × 20 € = 520 € herein. Die Filiale trägt 1.240 € − 520 € = 720 €.',
  },
  {
    lf: 2,
    title: 'Gehaltseingang und Freiposten',
    prompt:
      'Der Kontopreis von 6 € entfällt ab 1.000 € Gehalt im Monat. Jede ausgehende Überweisung nach der fünften im Monat kostet 0,35 €. Im Januar kommen 980 € Gehalt und 80 € vom eigenen Sparkonto, im Februar 1.020 € Gehalt. Was kosten beide Monate mit elf bzw. sieben ausgehenden Überweisungen?',
    answer: 8.8,
    hint: 'Für die Preisgrenze zählt nur das Gehalt. Ziehe die fünf freien Überweisungen in jedem Monat einzeln ab.',
    solution:
      'Die 80 € vom Sparkonto sind kein Gehalt. Januar kostet 6 € + 6 × 0,35 € = 8,10 €. Im Februar entfällt der Grundpreis. Zwei Überweisungen kosten 0,70 €. Zusammen sind es 8,80 €.',
  },
  {
    lf: 3,
    title: 'Teilretoure vor dem Skonto',
    prompt:
      'Ein Betrieb bestellt 80 Mappen zu je 6,50 € und gibt acht zurück. Auf die übrige Ware erhält er erst 10 % Rabatt und dann 2 % Skonto. Die 14 € Versand sind von beiden Abzügen ausgenommen. Wie viel überweist er bei Skontonutzung? Runde am Ende auf Cent.',
    answer: 426.78,
    hint: 'Berechne den Wert der behaltenen Mappen. Das Skonto gilt für den bereits rabattierten Betrag. Der Versand kommt zuletzt hinzu.',
    solution:
      '72 × 6,50 € = 468 € Warenwert. Nach Rabatt bleiben 468 € × 0,90 = 421,20 €. Mit Skonto und Versand sind es 421,20 € × 0,98 + 14 € = 426,776 €, gerundet 426,78 €.',
  },
  {
    lf: 3,
    title: 'Export mit zwei Wechselkursen',
    prompt:
      'Ein Exporteur erhält 88.000 USD. Für 55.000 USD gilt der vereinbarte Terminkurs von 1,10 USD je Euro, für den Rest der Tageskurs von 1,20 USD je Euro. Die Bank zieht 0,12 % vom gesamten Eurogegenwert ab. Wie viel schreibt sie gut?',
    answer: 77407,
    hint: 'Teile die beiden Dollarbeträge jeweils durch den passenden Kurs. Die Gebühr fällt auf die Summe in Euro an.',
    solution:
      '55.000 ÷ 1,10 ergibt 50.000 €. Die übrigen 33.000 USD bringen 33.000 ÷ 1,20 = 27.500 €. Von 77.500 € gehen 77.500 € × 0,0012 = 93 € ab. Die Gutschrift beträgt 77.407 €.',
  },
  {
    lf: 4,
    title: 'Zinsstaffel nach einer Auszahlung',
    prompt:
      'Auf dem Tagesgeld liegen 15.000 €. Die ersten 10.000 € bringen 2,4 % pro Jahr, nur der Teil darüber 1,2 %. Nach 120 von 360 Zinstagen hebt die Kundin 7.000 € ab. Wie hoch sind die Bruttozinsen für das ganze Jahr bei Zinsgutschrift am Jahresende?',
    answer: 228,
    hint: 'Teile zuerst das Guthaben auf die beiden Zinsstufen auf. Nach der Auszahlung liegt das gesamte Restguthaben in der ersten Stufe.',
    solution:
      'Die ersten 120 Tage bringen (10.000 € × 0,024 + 5.000 € × 0,012) × 120 ÷ 360 = 100 €. Danach bringen 8.000 € × 0,024 × 240 ÷ 360 = 128 €. Zusammen sind es 228 €.',
  },
  {
    lf: 5,
    title: 'Kreditrate vor der nächsten Jahresprämie',
    prompt:
      'Von 2.150 € Monatsnetto gehen 1.480 € für laufende Ausgaben ab. Für die Kfz-Prämie von 720 € liegen 420 € bereit. Der Rest wird in drei gleichen Monatsbeträgen angespart. Welche Kreditrate ist in diesen Monaten möglich, wenn nach Abzug der Rücklage 20 % des Restes frei bleiben sollen?',
    answer: 456,
    hint: 'Ziehe zuerst die monatliche Rücklage für die noch fehlende Prämie ab. Der Puffer bezieht sich auf den dann verbleibenden Betrag.',
    solution:
      'Für die Prämie fehlen 720 € − 420 € = 300 €, also 100 € pro Monat. Verfügbar sind 2.150 € − 1.480 € − 100 € = 570 €. Nach 20 % Puffer bleiben 570 € × 0,80 = 456 € für die Rate.',
  },
  {
    lf: 7,
    title: 'Zusätzliche Einzelwertberichtigung',
    prompt:
      'Für eine Forderung über 95.000 € bestehen bereits 14.000 € Einzelwertberichtigung. Die Bank erwartet noch 28.000 € vom Schuldner und 51.000 € aus dem Verkauf der Sicherheit. Der Verkauf kostet 4.500 €. Um wie viel muss die Bank die Wertberichtigung erhöhen?',
    answer: 6500,
    hint: 'Vom Verkaufserlös zählt nur der Nettobetrag. Vergleiche den erwarteten Ausfall mit der bereits gebildeten Wertberichtigung.',
    solution:
      'Die Sicherheit bringt netto 51.000 € − 4.500 € = 46.500 €. Der erwartete Ausfall beträgt 95.000 € − 28.000 € − 46.500 € = 20.500 €. Zusätzlich fehlen 20.500 € − 14.000 € = 6.500 €.',
  },
  {
    lf: 8,
    title: 'Restbetrag nach der Wiederanlage',
    prompt:
      'Ein Fonds schüttet 1,80 € je Anteil aus. Mit dem Geld aus 250 Anteilen kauft die Bank möglichst viele ganze Anteile. Auf den Rücknahmepreis von 49 € kommen 4 % Ausgabeaufschlag. Welcher Rest bleibt ohne Steuern und weitere Kosten auf dem Konto?',
    answer: 42.32,
    hint: 'Ermittle den Ausgabepreis mit Aufschlag. Runde die Zahl der neu gekauften Anteile auf ganze Stücke ab.',
    solution:
      '250 × 1,80 € ergeben 450 €. Ein Anteil kostet 49 € × 1,04 = 50,96 €. Neun würden 458,64 € kosten. Für acht sind es 407,68 €. Übrig bleiben 450 € − 407,68 € = 42,32 €.',
  },
  {
    lf: 11,
    title: 'Freie Zeit für Beratung',
    prompt:
      'Ein Modul spart bei 200 Kontoeröffnungen im Monat jeweils zwölf Minuten. Die Hälfte der freien Zeit nutzt die Filiale für zusätzliche Beratung mit 44 € Deckungsbeitrag je Stunde. Das Modul kostet monatlich 315 €. Um wie viel steigt das Monatsergebnis, wenn alle anderen Kosten gleich bleiben?',
    answer: 565,
    hint: 'Rechne die Minuten in Stunden um. Nur die für Beratung genutzten Stunden bringen zusätzlichen Deckungsbeitrag.',
    solution:
      '200 × 12 Minuten ergeben 2.400 Minuten oder 40 Stunden. Davon bringen 20 Stunden × 44 € = 880 € zusätzlichen Deckungsbeitrag. Nach den Modulkosten bleiben 880 € − 315 € = 565 €.',
  },
  {
    lf: 12,
    title: 'Gliedertaxe mit Progression',
    prompt:
      'Nach einem versicherten Unfall ist die Funktion eines Arms dauerhaft zur Hälfte verloren. Die Gliedertaxe setzt für den ganzen Arm 70 % an. Bei 160.000 € Grundsumme zählen die ersten 25 Prozentpunkte Invalidität einfach, alle weiteren doppelt. Wie hoch ist die Leistung?',
    answer: 72000,
    hint: 'Bestimme zuerst den Invaliditätsgrad aus Gliedertaxe und Funktionsverlust. Nur der Anteil oberhalb der Schwelle zählt doppelt.',
    solution:
      '70 % × 0,5 ergeben 35 % Invalidität. Davon zählen 25 Punkte einfach und zehn doppelt. Die Leistung beträgt somit 25 % + 2 × 10 % = 45 % der Grundsumme, also 160.000 € × 0,45 = 72.000 €.',
  },
  {
    lf: 'W',
    title: 'Tariferhöhung beim Wechsel in Teilzeit',
    prompt:
      'Ab Juli steigt das Vollzeitgehalt von 3.000 € monatlich um 4 %. Zugleich wechselt Jana auf 80 % der Vollzeit. Im Oktober zahlt der Betrieb einmalig 450 € für Vollzeitkräfte, für Teilzeitkräfte anteilig. Wie viel verdient Jana von Juli bis Dezember insgesamt brutto?',
    answer: 15336,
    hint: 'Die Arbeitszeitquote gilt für das erhöhte Monatsgehalt und die einmalige Sonderzahlung. Zähle die Sonderzahlung nur einmal.',
    solution:
      'Vollzeit wären es 3.000 € × 1,04 = 3.120 €. Jana erhält 3.120 € × 0,80 = 2.496 € monatlich und einmal 450 € × 0,80 = 360 €. Das ergibt 6 × 2.496 € + 360 € = 15.336 €.',
  },
  {
    lf: 'W',
    title: 'Reales BIP je Einwohner',
    prompt:
      'Im Basisjahr lebten in einer Modellregion 200.000 Menschen, heute sind es 4 % mehr. Das heutige nominale BIP beträgt 8.736 Millionen Euro. Der BIP-Deflator steht bei 105, im Basisjahr bei 100. Wie hoch ist das heutige BIP je Einwohner in Preisen des Basisjahres?',
    answer: 40000,
    hint: 'Bereinige zuerst das nominale BIP um die Preisentwicklung. Teile durch die heutige Bevölkerungszahl und achte auf die Einheit Millionen.',
    solution:
      'Real sind es 8.736 × 100 ÷ 105 = 8.320 Millionen Euro. Heute leben dort 200.000 × 1,04 = 208.000 Menschen. Pro Kopf ergeben sich 8.320.000.000 € ÷ 208.000 = 40.000 €.',
  },
  {
    lf: 3,
    title: 'Rücklastschriften beim Ruderverein',
    prompt:
      'Der Ruderverein zieht für zwei Geschwister je 68 € Jahresbeitrag ein. Beide Lastschriften gehen zurück. Ihr Vater überweist 110 €, davon laut Verwendungszweck 18,50 € für ein Trikot und den Rest für die Beiträge. Wie viel fehlt noch an Beiträgen?',
    answer: 44.5,
    hint: 'Beide Beiträge sind wieder offen. Welcher Teil der Überweisung bleibt nach Abzug des Trikotpreises für die Beiträge?',
    solution:
      'Nach den Rücklastschriften fehlen 2 × 68 € = 136 €. Auf die Beiträge entfallen 110 € − 18,50 € = 91,50 €. Offen bleiben 136 € − 91,50 € = 44,50 €.',
  },
  {
    lf: 8,
    title: 'Teilverkauf aus dem Fondssparplan',
    prompt:
      'Mara investiert zweimal je 90 € in denselben Fonds, erst zu 36 €, dann zu 45 € je Anteil. Sie verkauft die Hälfte dieser Anteile zu je 51,80 €. Bruchteile sind möglich. Die Käufe waren gebührenfrei. Beim Verkauf zieht die Bank 2,90 € vom Erlös ab. Wie viel erhält Mara vor Steuern?',
    answer: 113.65,
    hint: 'Teile jede Rate durch ihren Kaufkurs. Halbiere die Summe der Anteile und ziehe das Entgelt erst vom Verkaufserlös ab.',
    solution:
      'Die Käufe ergeben 90 € ÷ 36 € = 2,5 und 90 € ÷ 45 € = 2 Anteile. Mara verkauft 4,5 ÷ 2 = 2,25 Anteile. Sie erhält 2,25 × 51,80 € − 2,90 € = 113,65 €.',
  },
]
