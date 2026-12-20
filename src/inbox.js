import { sample } from './random.js'

// Each item names one destination and explains the distinction in that case.
export const mailboxes = {
  1: [
    [
      'Zahlungsaufträge',
      ['Überweisung', 'Dauerauftrag', 'Lastschrift'],
      [
        [
          0,
          'Bitte zahlen Sie diese eine Handwerkerrechnung von meinem Konto.',
          'Der Zahler stößt einen einzelnen Geldtransfer an.',
        ],
        [
          1,
          'Meine Miete soll bis auf Widerruf an jedem Monatsersten automatisch an den Vermieter gehen.',
          'Die Bank des Zahlers führt den festen Auftrag regelmäßig aus.',
        ],
        [
          2,
          'Der Stromanbieter soll die wechselnden Abschläge mit meinem Mandat einziehen.',
          'Der Empfänger löst den Einzug aufgrund eines Mandats aus.',
        ],
        [
          2,
          'Mein Sportverein bucht den Beitrag jährlich ab. Ich habe dafür ein Mandat erteilt.',
          'Die Regelmäßigkeit allein entscheidet nicht. Hier löst der Verein die Zahlung aus.',
        ],
        [
          0,
          'Meine Bank soll einmalig am 15. des nächsten Monats 320 € an den Händler senden.',
          'Ein fester Termin macht eine einmalige Überweisung noch nicht zum Dauerauftrag.',
        ],
        [
          1,
          'Meine Bank soll jeden Freitag automatisch 20 € auf mein Sparkonto überweisen.',
          'Betrag, Ziel und Rhythmus stehen fest. Der Auftrag kommt vom Kontoinhaber.',
        ],
      ],
    ],
    [
      'Geld anlegen',
      ['Tagesgeld', 'Festgeld', 'Sparbrief'],
      [
        [
          1,
          'Ich möchte eine Termineinlage für sechs Monate mit festem Zinssatz und ohne Wertpapier.',
          'Beim Festgeld vereinbarst du für die feste Laufzeit einen Zinssatz.',
        ],
        [
          0,
          'Meine Rücklage soll täglich verfügbar sein. Der Zinssatz darf sich ändern.',
          'Tagesgeld ist täglich verfügbar und wird meist variabel verzinst.',
        ],
        [
          2,
          'Ich möchte eine auf meinen Namen lautende, nicht börsengehandelte Sparschuldverschreibung der Bank.',
          'Hier wird eine Forderung gegen die Bank in Form eines Sparbriefs erworben.',
        ],
        [
          0,
          'Ich möchte morgen meine gesamte Reserve ohne Kündigung auf mein Referenzkonto überweisen können.',
          'Der tägliche Zugriff ist hier das entscheidende Merkmal.',
        ],
        [
          2,
          'Ich habe eine abgezinste Sparschuldverschreibung gekauft. Bei Fälligkeit erhalte ich den Nennwert.',
          'Beim abgezinsten Sparbrief liegt der Kaufpreis unter dem Nennwert.',
        ],
        [
          1,
          'Meine Termineinlage verlängert sich laut Vertrag um drei Monate, wenn ich nicht rechtzeitig widerspreche.',
          'Hier geht es um die Verlängerung einer Einlage mit fester Laufzeit.',
        ],
      ],
    ],
    [
      'Im Ausland',
      ['Sorten', 'Devisen', 'Kursabsicherung'],
      [
        [
          0,
          'Ich möchte vor dem Urlaub Schweizer Franken in kleinen Scheinen abholen.',
          'Fremde Banknoten und Münzen sind Sorten.',
        ],
        [
          1,
          'Unser Betrieb erhält US-Dollar als Guthaben auf einem Fremdwährungskonto.',
          'Ein Guthaben in ausländischer Währung zählt zu den Devisen.',
        ],
        [
          2,
          'Die Dollarrechnung ist erst im Mai fällig. Können wir den Wechselkurs schon heute verbindlich festlegen?',
          'Ein Devisentermingeschäft kann einen künftigen Wechselkurs festschreiben.',
        ],
        [
          1,
          'Ich möchte Pfund von meinem Währungskonto zum heutigen Kurs in Euro tauschen.',
          'Hier wird Buchgeld gewechselt. Es geht kein Bargeld über den Schalter.',
        ],
        [
          2,
          'Unser Exporterlös in Yen kommt in drei Monaten. Wir wollen den Eurogegenwert jetzt sichern.',
          'Die Firma will das Risiko einer ungünstigen Kursbewegung begrenzen.',
        ],
        [
          0,
          'Ich habe von der Reise noch Dollarbanknoten übrig und möchte sie zurücktauschen.',
          'Auch beim Rücktausch bleiben die Banknoten Sorten.',
        ],
      ],
    ],
  ],
  2: [
    [
      'Im Depot',
      ['Aktie', 'Anleihe', 'Fondsanteil'],
      [
        [
          1,
          'Für mein Papier sind ein fester Kupon und eine Rückzahlung zum Nennwert vereinbart.',
          'Der Emittent ist Schuldner der Anleihe. Seine Zahlungsfähigkeit bleibt wichtig.',
        ],
        [
          0,
          'Ich möchte auf der Hauptversammlung der AG über die Gewinnverwendung abstimmen.',
          'Eine stimmberechtigte Aktie vermittelt Mitgliedschaftsrechte.',
        ],
        [
          2,
          'Mein Anteil steht für einen Teil eines gemeinsam verwalteten Sondervermögens.',
          'Bei einem solchen Investmentfonds werden die Gelder vieler Anleger gebündelt.',
        ],
        [
          0,
          'Die AG bietet mir als bisheriger Anteilseignerin Bezugsrechte bei der Kapitalerhöhung an.',
          'Altaktionäre können über Bezugsrechte ihre Beteiligungsquote sichern.',
        ],
        [
          2,
          'Ich kaufe bei der Fondsgesellschaft zum Anteilswert zuzüglich Ausgabeaufschlag.',
          'Der Aufschlag erhöht in diesem Fall den Ausgabepreis des Fondsanteils.',
        ],
        [
          1,
          'Während der Laufzeit gibt es keine Kupons. Die Schuldverschreibung wird unter ihrem Nennwert ausgegeben.',
          'Das ist eine Nullkuponanleihe. Der Ertrag ergibt sich bei planmäßiger Rückzahlung aus der Differenz.',
        ],
      ],
    ],
    [
      'Bankbilanz',
      ['Aktiva', 'Passiva', 'GuV'],
      [
        [
          0,
          'Welcher Bereich zeigt am Stichtag den Bargeldbestand der Filiale?',
          'Die Kasse ist Vermögen der Bank und steht auf der Aktivseite.',
        ],
        [
          1,
          'Wo stehen die Sparguthaben, die unsere Bank den Kunden schuldet?',
          'Kundeneinlagen sind Verbindlichkeiten der Bank.',
        ],
        [
          2,
          'Wo erfassen wir die im Geschäftsjahr verdienten Provisionserträge?',
          'Erträge und Aufwendungen einer Periode gehören in die Gewinn- und Verlustrechnung.',
        ],
        [
          1,
          'Wo finden wir das bilanzielle Eigenkapital unserer Bank?',
          'Eigenkapital zeigt eine Finanzierungsquelle und gehört auf die Passivseite.',
        ],
        [
          2,
          'Wo wird der Personalaufwand des laufenden Geschäftsjahres ausgewiesen?',
          'Laufende Personalkosten mindern das Ergebnis der Periode.',
        ],
        [
          0,
          'Wo erscheint die noch offene Darlehensforderung der Bank gegenüber einer Kundin?',
          'Aus Sicht der Bank ist das ausgereichte Darlehen eine Forderung.',
        ],
      ],
    ],
    [
      'Baufinanzierung',
      ['Zins', 'Tilgung', 'Nebenkosten'],
      [
        [
          2,
          'Die Rechnung des Notariats für den Kaufvertrag ist eingetroffen.',
          'Notarkosten für den Erwerb zählen zu den Kaufnebenkosten.',
        ],
        [
          1,
          'Ich zahle einen vereinbarten zusätzlichen Betrag direkt auf die Restschuld ein.',
          'Die Sondertilgung reduziert die offene Kreditsumme.',
        ],
        [
          0,
          'Welcher Teil meiner Kreditrate ist das Entgelt für die Kapitalüberlassung?',
          'Der Zins ist der Preis für das geliehene Kapital.',
        ],
        [
          1,
          'Meine Monatsrate beträgt 900 €. Welcher Anteil senkt die Schuld nach Abzug der Zinsen?',
          'Bei einer Rate aus Zins und Tilgung reduziert nur die Tilgung die Restschuld.',
        ],
        [
          0,
          'Die Bank berechnet auf den noch nicht abgerufenen Kredit nach der Freistellungszeit ein prozentuales Entgelt.',
          'Bereitstellungszinsen vergüten die Bereitstellung des noch nicht abgerufenen Betrags.',
        ],
        [
          2,
          'Beim Kauf der Wohnung fällt zusätzlich zum Preis Grunderwerbsteuer an.',
          'Die Grunderwerbsteuer erhöht den gesamten Kapitalbedarf beim Kauf.',
        ],
      ],
    ],
  ],
}

export function mailRound(gap, index) {
  const decks = mailboxes[gap]
  const [title, folders, items] = decks[index % decks.length]
  return { title, folders, items: sample(items, 5) }
}
