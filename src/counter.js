import { sample } from './random.js'

// Each exchange contains the client's message, the best reply, a distractor and the rationale.
// In exchanges 2 and 3 the first variant follows a good reply, the second addresses a mistake.
export const cases = {
  1: [
    {
      title: 'Die teure Karte',
      name: 'Mira',
      place: 'Mannheim',
      items: [
        [
          [
            'Ich brauche ein günstiges Konto. A kostet 5 €, B kostet 7 € im Monat. Welches passt?',
            'Nutzen Sie eine Karte? Welche Gebühren kommen bei beiden Modellen dazu?',
            'Bei zwölf Monaten sparen Sie mit A sicher 24 €. Wir nehmen A.',
            'Der Grundpreis reicht für den Vergleich nur, wenn die genutzten Leistungen gleich viel kosten.',
          ],
        ],
        [
          [
            'Ich brauche die Karte. Bei A kostet sie 36 € jährlich, bei B ist sie inklusive. Sonst zahle ich nichts.',
            'Dann kostet A im Schnitt 8 € monatlich und B nur 7 €.',
            'Für die Karte addieren wir 3 € bei beiden Konten. A bleibt günstiger.',
            'Bei B ist die Karte im Preis enthalten. Nur bei A kommen monatlich 36 € ÷ 12 hinzu.',
          ],
          [
            'Wirklich? Die Karte kostet bei A 36 € im Jahr. Bei B ist sie schon dabei. Ich brauche sie.',
            'Danke für den Hinweis. Mit der Karte kostet A jährlich 96 €, B nur 84 €.',
            'Die Karte buchen wir getrennt. Beim Kontovergleich bleiben wir bei den 24 € Ersparnis.',
            'Für Mira gehören die Kartenkosten zur tatsächlichen Nutzung. A kostet 60 € plus 36 €, B kostet 84 €.',
          ],
        ],
        [
          [
            'Dann spare ich mit B zwölf Euro im Jahr. Und wenn ich die Karte irgendwann abbestelle?',
            'Dann vergleichen wir neu. Ohne Karte kostet A 60 € und B 84 € im Jahr.',
            'B bleibt günstiger, weil der Grundpreis die Karte bereits abdeckt.',
            'Ohne Kartenbedarf entfällt der Aufpreis bei A. Der Vergleich hängt vom Nutzungsverhalten ab.',
          ],
          [
            'Ich komme auf 96 € für A und 84 € für B. Wo ist der Unterschied?',
            'Sie haben recht. Bei B kommt keine weitere Kartengebühr dazu. Sie sparen damit 12 € pro Jahr.',
            'Die Differenz müssen wir noch um die Kartengebühr bei B erhöhen.',
            'Die 84 € für B enthalten bereits die Karte. 96 € minus 84 € ergeben 12 € Ersparnis.',
          ],
        ],
      ],
      endings: [
        'Jetzt kann ich die beiden Preise selbst vergleichen. Danke!',
        'Ich möchte die Jahreskosten noch einmal schriftlich sehen.',
      ],
    },
    {
      title: 'Die doppelte Abbuchung',
      name: 'Ben',
      place: 'Ulm',
      items: [
        [
          [
            'Mein Fitnessstudio hat zweimal 39 € abgebucht. Können Sie mir helfen?',
            'Welche Zahlungsart steht im Kontoauszug und wann war die Belastung?',
            'Wenden Sie sich zuerst ans Studio. Eine Rückgabe ist nur mit dessen Zustimmung möglich.',
            'Rückgaberechte hängen von der Zahlungsart und dem Zeitpunkt ab. Kläre zuerst die Buchung.',
          ],
        ],
        [
          [
            'Beides sind SEPA-Basislastschriften von letzter Woche. Ein Mandat besteht. Das Studio bestätigt den zweiten Einzug als Fehler.',
            'Sie können die zweite Basislastschrift innerhalb von acht Wochen ab Belastung zurückgeben.',
            'Bei vorhandenem Mandat ist nach Ausführung keine Rückgabe mehr möglich.',
            'Auch bei gültigem Mandat gibt es für die SEPA-Basislastschrift ein achtwöchiges Erstattungsrecht.',
          ],
          [
            'Das Studio hat den Fehler bestätigt. Es waren zwei SEPA-Basislastschriften vor einer Woche. Ich habe ein Mandat erteilt.',
            'Gut, dann prüfen wir die doppelte Buchung. Sie sind noch in der Achtwochenfrist.',
            'Mit dem Mandat entfällt die Achtwochenfrist. Sie müssen die Erstattung direkt verlangen.',
            'Das Mandat verhindert die Rückgabe einer Basislastschrift innerhalb der acht Wochen nicht.',
          ],
        ],
        [
          [
            'Wenn ich die zweite zurückgebe, ist dann auch mein Vertrag gekündigt?',
            'Nein. Die Rückgabe betrifft nur diese Buchung. Der Vertrag läuft weiter.',
            'Ja. Durch die Rückgabe endet der Vertrag automatisch zum Monatsende.',
            'Zahlung und zugrunde liegender Vertrag sind getrennte Vorgänge.',
          ],
          [
            'In meiner App wird für beide Buchungen eine Rückgabe angeboten. Soll ich beide auswählen?',
            'Wir gleichen Datum und Referenz ab und wählen nur den fehlerhaften Einzug aus.',
            'Geben Sie beide zurück. Dann entfällt auch der richtige Monatsbeitrag.',
            'Ein berechtigter Beitrag bleibt geschuldet. Identifiziere die Doppelbuchung eindeutig.',
          ],
        ],
      ],
      endings: [
        'Gut, dann kläre ich nur die Doppelbuchung.',
        'Ich bin unsicher, was mit meinem Vertrag passiert.',
      ],
    },
    {
      title: 'Das Geld für die Meisterschule',
      name: 'Aylin',
      place: 'Karlsruhe',
      items: [
        [
          [
            'Ich hab 12.000 € gespart. Für ein Jahr Festgeld gäbe es mehr Zinsen, aber ich käme vorher nicht ans Geld. Wie viel kann ich festlegen?',
            'Welche Ausgaben stehen an und was wollen Sie für Notfälle griffbereit haben?',
            'Wie groß ist der Zinsvorsprung? Daran sehen wir, ob sich die Bindung lohnt.',
            'Kläre zuerst, wann Aylin welche Beträge braucht. Ein höherer Zins hilft ihr wenig, wenn sie eine Rechnung nicht rechtzeitig zahlen kann.',
          ],
        ],
        [
          [
            '3.000 € sind mein Notgroschen. In fünf Monaten muss ich 4.000 € für den Meisterkurs überweisen.',
            'Dann bleiben höchstens 5.000 € für das ganze Jahr übrig.',
            'Sie können 9.000 € binden. Heute brauchen Sie ja nur die 3.000 € Reserve.',
            'Die Reserve bleibt griffbereit, der Kurs ist vor Ablauf des Festgelds fällig. 12.000 € − 3.000 € − 4.000 € ergeben 5.000 €.',
          ],
          [
            'Vom Zins allein kann ich den Meisterkurs kaum zahlen. Der kostet in fünf Monaten 4.000 €. Und 3.000 € sind für Notfälle gedacht.',
            'Gut, dass Sie das sagen. Damit sind schon 7.000 € verplant. Für ein Jahr bleiben 5.000 €.',
            'Wir halten die 4.000 € für die Schule frei. Die übrigen 8.000 € können ein Jahr liegen.',
            'Zum Kursgeld kommt die Reserve. Wer 8.000 € fest bindet, hat nach der Kurszahlung nichts mehr für Notfälle.',
          ],
        ],
        [
          [
            'Für die 4.000 € Kursgeld gibt es auch Festgeld für sechs Monate, ohne vorzeitige Auszahlung. Passt das besser?',
            'Das wäre einen Monat zu spät. Das Kursgeld muss schon nach fünf Monaten da sein.',
            'Den einen Monat könnten Sie mit Ihrem Notgroschen überbrücken und ihn danach wieder auffüllen.',
            'Die Schule braucht das Geld nach fünf Monaten. Selbst die ganze Reserve von 3.000 € würde die 4.000 € Kursgebühr nicht decken.',
          ],
          [
            'Moment, wie bezahle ich in fünf Monaten den Kurs und behalte trotzdem meine 3.000 € Reserve?',
            'Ich habe zu viel fürs Festgeld angesetzt. Reservieren wir 7.000 € für beides, bleiben 5.000 €.',
            'Es reicht, die größere Summe von 4.000 € freizuhalten. Darin steckt auch der Notgroschen.',
            'Das Kursgeld ist nach der Überweisung weg. Die 3.000 € sollen auch danach noch greifbar sein.',
          ],
        ],
      ],
      endings: [
        'Dann trage ich mir die Kurszahlung ein und lasse den Notgroschen in Ruhe.',
        'Und wenn kurz nach der Überweisung mein Auto kaputtgeht? Dafür ist doch der Notgroschen da.',
      ],
    },
    {
      title: '80 € weniger im Monat',
      name: 'Jonas',
      place: 'Heilbronn',
      items: [
        [
          [
            'Für den Gebrauchtwagen brauche ich 7.000 €. Bei A zahle ich 320 € im Monat, bei B nur 240 €. Ist B günstiger?',
            'Wie viele Raten sind es jeweils? Steht noch eine Schlusszahlung im Angebot?',
            'Bei derselben Kreditsumme sparen Sie mit B jeden Monat 80 € an Zinsen.',
            'Eine Rate enthält Zins und Tilgung. Wer monatlich weniger tilgt, kann am Ende noch einen größeren Betrag schulden.',
          ],
        ],
        [
          [
            'Bei beiden sind es 24 Monatsraten. Bei B kommen am Ende noch 2.160 € dazu. Sonst zahle ich nichts.',
            'Sie zahlen bei A insgesamt 7.680 €, bei B 7.920 €. B ist also 240 € teurer.',
            'Beide kommen auf 7.680 €. Bei B rechne ich mit 23 kleinen Raten und der Schlusszahlung.',
            'A kostet 24 × 320 € = 7.680 €. Bei B kommt die Schlusszahlung zur letzten Rate hinzu. 24 × 240 € + 2.160 € ergeben 7.920 €.',
          ],
          [
            'Und die 2.160 € unten bei B? Die soll ich zusätzlich zu den 24 Monatsraten zahlen. Bei A sind es nur die 24 Raten.',
            'Da lag ich falsch. Mit der Schlusszahlung kostet B insgesamt 240 € mehr als A.',
            'Dann liegen beide bei 7.680 €. Die 2.160 € ersetzen bei B die letzte kleine Rate.',
            'Jonas zahlt bei B in 24 Monaten zunächst 24 × 80 € = 1.920 € weniger. Die zusätzlichen 2.160 € übersteigen das um 240 €.',
          ],
        ],
        [
          [
            'Ich habe monatlich 325 € dafür übrig. Reicht das bei B, wenn ich die Schlusszahlung in 24 gleichen Beträgen anspare?',
            'Ohne Sparzinsen fehlen monatlich 5 €. Neben der Rate brauchen Sie 90 € Rücklage.',
            'Das reicht knapp. Legen Sie die 80 € Ratendifferenz zurück, dann bleiben Ihnen noch 5 €.',
            '2.160 € ÷ 24 ergeben 90 € pro Monat. Mit der Rate von 240 € sind es 330 €. Bei nur 80 € Rücklage fehlen am Ende 240 €.',
          ],
          [
            'Hier steht ausdrücklich „zusätzlich zur 24. Rate“. Wie viel zahle ich bei B denn über die geliehenen 7.000 € hinaus?',
            'Danke fürs Nachhaken. Bei B sind es 7.920 € insgesamt, also 920 € Kreditkosten.',
            'Die 24 Raten zählen dann alle. Die zusätzlichen 2.160 € sind Ihre Kreditkosten.',
            'Die 24 Raten ergeben erst 5.760 €. Ein Teil der Schlusszahlung tilgt also noch den Kredit. 5.760 € + 2.160 € − 7.000 € ergeben 920 €.',
          ],
        ],
      ],
      endings: [
        'Gut, dass wir die letzte Zahlung noch mal durchgerechnet haben.',
        'Da nehme ich die beiden Angebote lieber noch einmal mit nach Hause.',
      ],
    },
  ],
  2: [
    {
      title: 'Das erste Eigenheim',
      name: 'Jana',
      place: 'Stuttgart',
      items: [
        [
          [
            'Die Wohnung kostet 280.000 €. Wir haben 80.000 € gespart. Dann brauchen wir genau 200.000 € Kredit, oder?',
            'Welche Kaufnebenkosten fallen an und was soll als Rücklage bleiben?',
            'Genau, der Kaufpreis abzüglich des gesamten Guthabens ergibt den Kreditbedarf.',
            'Erwerbsnebenkosten erhöhen den Kapitalbedarf. Eine geplante Reserve steht nicht als Eigenkapital zur Verfügung.',
          ],
        ],
        [
          [
            'Die Nebenkosten betragen 25.000 €. Wir wollen 10.000 € als Reserve behalten.',
            'Dann stehen 70.000 € Eigenkapital bereit. Für 305.000 € Kosten fehlen 235.000 €.',
            'Bei 305.000 € Gesamtkosten und 80.000 € Erspartem fehlen 225.000 €.',
            'Die Reserve bleibt unangetastet. 280.000 € + 25.000 € − 70.000 € = 235.000 €.',
          ],
          [
            'Aber wir brauchen noch 25.000 € für Nebenkosten und möchten 10.000 € behalten.',
            'Das ändert den Bedarf. Zum ersten Ansatz kommen noch 35.000 € hinzu.',
            'Dann erhöht sich der Kredit nur um die 25.000 € Nebenkosten.',
            'Die Reserve reduziert das einsetzbare Kapital zusätzlich. Insgesamt werden 235.000 € benötigt.',
          ],
        ],
        [
          [
            'Bei 4 % Sollzins und 2 % anfänglicher Tilgung im Jahr, welche Monatsrate planen wir für die 235.000 € ein?',
            'Anfangs etwa 1.175 €. Jetzt prüfen wir, ob das Haushaltsbudget reicht.',
            'Etwa 783,33 €. Die Tilgung wird erst nach Ende der Zinsbindung fällig.',
            'Die anfängliche Annuität enthält Zins und Tilgung. 235.000 € × 6 % ÷ 12 ergeben 1.175 € monatlich.',
          ],
          [
            'Bei 225.000 € müssten wir alles Ersparte einsetzen. Wie behalten wir unsere Reserve?',
            'Wir setzen nur 70.000 € ein und prüfen eine Finanzierung über 235.000 €.',
            'Die Reserve lassen wir als Eigenkapital im Plan und behalten sie trotzdem auf dem Konto.',
            'Ein Geldbetrag kann nicht gleichzeitig den Kaufpreis bezahlen und als verfügbare Reserve dienen.',
          ],
        ],
      ],
      endings: [
        'Jetzt ist klar, wie viel wir finanzieren müssen.',
        'Bitte rechnen wir den Plan vor der Entscheidung noch einmal durch.',
      ],
    },
    {
      title: 'Die Anleihe im Depot',
      name: 'Nico',
      place: 'Freiburg',
      items: [
        [
          [
            'Mein Papier hat 5.000 € Nennwert, 3 % festen Kupon und steht bei 96 %. Bekomme ich 3 % auf den Kurswert?',
            'Für den vereinbarten Jahreskupon zählt der Nennwert.',
            'Für die Zinszahlung zählt der tägliche Kurswert im Depot.',
            'Bei einem festen Kupon ist der Nennwert die Bezugsgröße. Der Kurs schwankt unabhängig davon.',
          ],
        ],
        [
          [
            'Wie hoch ist dann der Kupon für ein ganzes Jahr vor Steuern?',
            'Vereinbart sind 150 €. Der Kurswert von 4.800 € ändert das nicht.',
            'Sie erhalten 144 €, weil der Kurs vier Prozent unter dem Nennwert liegt.',
            'Der jährliche Kupon beträgt 5.000 € × 0,03 = 150 €.',
          ],
          [
            'Aber in den Bedingungen steht, die Verzinsung bezieht sich auf den Nennwert.',
            'Das stimmt. Ich korrigiere mich. Auf 5.000 € sind 150 € pro Jahr vereinbart.',
            'Der Nennwert zählt nur beim Kauf zum Kurs von 100 %.',
            'Die Höhe des vereinbarten Zinses ist von einem Kauf über oder unter dem Nennwert unabhängig.',
          ],
        ],
        [
          [
            'Also sind 3 % gleichzeitig meine genaue Rendite?',
            'Dafür zählen auch Kaufpreis, Rückzahlung, Laufzeit und Kosten.',
            'Bei einem festen Kupon stimmen Rendite und Kupon immer überein.',
            'Die Rendite bezieht die Zahlungsströme und den Kapitaleinsatz über die Laufzeit ein. Auch das Ausfallrisiko bleibt.',
          ],
          [
            'Wenn der Kurs morgen auf 90 % fällt, sinkt der Kupon dann noch einmal?',
            'Nein. Die vereinbarten 150 € bleiben gleich. Die Zahlungsfähigkeit des Emittenten ist ein eigenes Risiko.',
            'Ja. Bei 90 % Kurs sinkt der vereinbarte Kupon auf 135 €.',
            'Der feste Kupon ändert sich durch Kursschwankungen nicht. Die tatsächliche Zahlung hängt vom Emittenten ab.',
          ],
        ],
      ],
      endings: [
        'Jetzt kenne ich den Unterschied zwischen Kupon und Kurs.',
        'Wie hoch ist denn die vertragliche Zinszahlung wirklich?',
      ],
    },
    {
      title: 'Skonto für die Schreinerei',
      name: 'Lea',
      place: 'Tübingen',
      items: [
        [
          [
            'Für die Holzlieferung über 10.000 € gibt es 2 % Skonto. Unsere Kreditlinie kostet 12 % im Jahr. Da zahlen wir lieber später, oder?',
            'Wie viele Tage müssten Sie die Zahlung über die Kreditlinie finanzieren?',
            'Ja, mit 2 % Skonto holen Sie die 12 % Kreditzinsen kaum wieder rein.',
            'Das Skonto gibt es einmalig auf die Rechnung. Die 12 % Kreditzins gelten für ein ganzes Jahr. Für den Vergleich zählt die tatsächliche Dauer.',
          ],
        ],
        [
          [
            'Heute ist der letzte Skontotag. In 30 Tagen wäre die Rechnung regulär fällig und unser Kunde zahlt. Bis dahin leihen wir den ganzen Zahlbetrag.',
            'Nach Abzug der 200 € Skonto brauchen Sie für die 30 Tage noch 9.800 € von der Bank.',
            'Wir setzen 30 Tage Zinsen auf den Rechnungsbetrag von 10.000 € an.',
            '2 % von 10.000 € sind 200 €. Die Schreinerei zieht sie gleich ab und überweist nur 9.800 €. Dafür fallen Kreditzinsen an.',
          ],
          [
            'Aber wir brauchen das Geld nur für 30 Tage. Dann zahlt unser Kunde und die Holzrechnung wäre ohnehin fällig.',
            'Sie haben recht. Wir rechnen mit 30 Tagen Zins auf den Zahlbetrag von 9.800 €.',
            'Stimmt, dann fallen nur 30 Tage Zinsen an. Die berechnen wir auf die vollen 10.000 €.',
            'Beim frühen Bezahlen gehen 10.000 € − 200 € = 9.800 € vom Konto ab. Nur diesen Betrag muss Lea überbrücken.',
          ],
        ],
        [
          [
            'Unsere Bank rechnet mit 360 Tagen, Gebühren fallen keine an. Wie viel bleibt uns von den 200 € Skonto?',
            'Von den 200 € gehen 98 € an die Bank. Ihnen bleiben 102 € Ersparnis.',
            'Für 30 Tage ist es ein Prozent von 9.800 €. Sie sparen also 98 €.',
            '9.800 € × 12 % × 30 ÷ 360 ergeben 98 € Zinsen. Ziehe diese Kosten vom Skonto ab. 200 € − 98 € ergeben 102 €.',
          ],
          [
            'Auf der Rechnung steht „bei Skonto 9.800 € überweisen“. Von der Kreditlinie sind noch 9.900 € frei. Reicht das für die Überweisung?',
            'Ja, ich hatte zu viel angesetzt. Nach der Überweisung bleiben noch 100 € frei.',
            'Für die 10.000 € fehlen zunächst 100 €. Erst die spätere Skontogutschrift schafft wieder Luft.',
            'Lea zieht die 200 € direkt ab. Der Spielraum sinkt auf 9.900 € − 9.800 € = 100 €. Prüfe, welche weiteren Zahlungen anstehen.',
          ],
        ],
      ],
      endings: [
        'Dann schaue ich vor der Überweisung noch nach, wann die Löhne abgehen.',
        'Ich will genau wissen, was an die Bank geht und was an den Holzhändler.',
      ],
    },
    {
      title: 'Sechs Monate Elternzeit',
      name: 'Samir',
      place: 'Ravensburg',
      items: [
        [
          [
            'Für meine private Rente zahle ich 120 € im Monat. Ich gehe sechs Monate in Elternzeit. Ist Stundung dasselbe wie Beitragsfreistellung?',
            'Bei Stundung zahlen Sie später nach, bei Freistellung kann die Rente sinken. Was steht im Angebot?',
            'Beides verschiebt die Beiträge. Bei einer Freistellung haben Sie länger Zeit zum Nachzahlen.',
            'Eine Stundung verschiebt den Zahlungstermin. Bei einer Freistellung entfallen Beiträge für die vereinbarte Zeit. Dadurch können Leistungen sinken.',
          ],
        ],
        [
          [
            'Die sechs Beiträge soll ich nach der Pause in zwölf gleichen Raten zinsfrei nachzahlen. Dann laufen auch die 120 € wieder. Reichen monatlich 170 €?',
            'Sie brauchen zwölf Monate lang je 180 €. Es fehlen Ihnen jeden Monat 10 €.',
            'Mit 160 € kommen Sie aus. Die 720 € verteilen sich auf die sechs Monate Pause und das Jahr danach.',
            'Die Nachzahlung beginnt erst nach der Pause. 6 × 120 € ÷ 12 ergeben 60 € zusätzlich zum laufenden Beitrag von 120 €.',
          ],
          [
            'Laut Brief sinkt bei Freistellung die Rente. Nur bei Stundung zahle ich nach der Pause in zwölf gleichen Raten zinsfrei nach. Reichen 170 € im Monat?',
            'Sie haben recht. Mit 60 € Nachzahlung und 120 € laufendem Beitrag fehlen Ihnen monatlich 10 €.',
            'Dann passen die 170 €. Für die Nachzahlung haben Sie mit der Pause 18 Monate Zeit.',
            'Für die 720 € stehen nach der Pause nur zwölf Monate zur Verfügung. 120 € + 60 € = 180 €. Der Plan übersteigt Samirs Budget.',
          ],
        ],
        [
          [
            'Dann schaue ich mir die Freistellung genauer an. An dem Vertrag hängt auch mein Schutz bei Berufsunfähigkeit. Worauf muss ich achten?',
            'Lassen Sie sich für die Pause und danach bestätigen, welche Rente und welcher Zusatzschutz bleiben.',
            'Vergleichen Sie die garantierte Altersrente. Für den Zusatzschutz zahlen Sie danach ja wieder den vollen Beitrag.',
            'Entscheidend ist auch, ob und in welcher Höhe während der Pause Schutz besteht. Die Folgen für den Zusatzbaustein hängen vom Vertrag ab.',
          ],
          [
            'Die Nachzahlung beginnt doch erst nach der Pause. Könnten 14 Monate reichen, wenn der Versicherer die Frist zinsfrei verlängert?',
            'Nein. In 14 Monaten könnten Sie höchstens 700 € nachzahlen. Bei 15 gleichen Raten wären es 48 € im Monat.',
            'Ja, bei rund 50 € Nachzahlung über 14 Monate kommen Sie mit den 170 € monatlich hin.',
            '720 € ÷ 15 = 48 €. Mit dem laufenden Beitrag zahlt Samir dann 120 € + 48 € = 168 € im Monat. Der Versicherer müsste der Verlängerung zustimmen.',
          ],
        ],
      ],
      endings: [
        'Jetzt weiß ich, was ich vor der Entscheidung beim Versicherer nachfragen will.',
        'Ich möchte während der Pause und danach keine Überraschungen erleben.',
      ],
    },
  ],
}
export function customerRound(gap, index) {
  const list = cases[gap]
  return { ...list[index % list.length], orders: Array.from({ length: 3 }, () => sample([1, 2])) }
}
export const exchange = (round, history) =>
  round.items[history.length][history.length && !history.at(-1).points ? 1 : 0]
