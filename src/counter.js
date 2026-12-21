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
  ],
}
export function customerRound(gap, index) {
  const list = cases[gap]
  return { ...list[index % list.length], orders: Array.from({ length: 3 }, () => sample([1, 2])) }
}
export const exchange = (round, history) =>
  round.items[history.length][history.length && !history.at(-1).points ? 1 : 0]
