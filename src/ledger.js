import { sample } from './random.js'

// Simplified bank accounts. "Kundenguthaben" is the liability, "Forderungen
// an Kunden" the bank's asset. No netting across customers or split entries.
export const accounts = {
  cash: ['Kasse', 'Aktivkonto'],
  central: ['Bundesbankguthaben', 'Aktivkonto'],
  deposits: ['Kundenguthaben', 'Passivkonto'],
  loans: ['Forderungen an Kunden', 'Aktivkonto'],
  interest: ['Zinserträge', 'Ertragskonto'],
  fees: ['Provisionserträge', 'Ertragskonto'],
  cost: ['Zinsaufwand', 'Aufwandskonto'],
  rent: ['Mietaufwand', 'Aufwandskonto'],
  write: ['Abschreibungen', 'Aufwandskonto'],
  equipment: ['Geschäftsausstattung', 'Aktivkonto'],
}

function entry(title, amount, text, debit, credit, alternatives, hint, why) {
  return { title, amount, text, debit, credit, alternatives, hint, why }
}

// One slip per topic and shift. After four completed shifts, the learner has
// seen all twenty transactions and never the same posting twice.
export const files = [
  [
    entry('Einzahlung', 350, 'Mara zahlt Bargeld auf ihr Girokonto ein. Vorher standen dort schon 240 € im Plus.',
      'cash', 'deposits', ['loans', 'fees'],
      'Das Geld liegt jetzt bei der Bank. Wem schuldet sie es?',
      'Die Kasse steigt im Soll. Das höhere Guthaben ist eine zusätzliche Schuld der Bank im Haben. Die Bilanz wird länger.'),
    entry('Auszahlung', 120, 'Eren hebt Bargeld ab. Sein Kontoguthaben reicht dafür aus.',
      'deposits', 'cash', ['loans', 'cost'],
      'Durch die Abhebung sinken zwei Bestände. Welcher davon ist eine Schuld der Bank?',
      'Die Bank schuldet Eren weniger. Das Passivkonto sinkt im Soll, die Kasse im Haben. Die Bilanz wird kürzer.'),
    entry('Bargeldlieferung', 25000, 'Die Filiale nimmt Bargeld von der Bundesbank entgegen. Diese hat das Guthaben der Bank entsprechend belastet.',
      'cash', 'central', ['deposits', 'loans'],
      'Hier werden zwei Vermögenswerte der Bank getauscht. Welcher wächst?',
      'Mehr Bargeld in der Kasse steht einem geringeren Guthaben bei der Bundesbank gegenüber. Das ist ein Aktivtausch.'),
    entry('Bargeld abliefern', 8000, 'Die Filiale liefert überschüssiges Bargeld an die Bundesbank. Die Gutschrift auf dem Bundesbankkonto liegt vor.',
      'central', 'cash', ['fees', 'deposits'],
      'Gutschrift auf dem eigenen Konto der Bank. Welches Aktivkonto nimmt zu?',
      'Das eigene Bundesbankguthaben steigt im Soll. Das Bargeld verlässt die Kasse im Haben. Die Bilanzsumme bleibt gleich.'),
  ],
  [
    entry('Kreditgutschrift', 12000, 'Die Bank zahlt einen Kredit aus. Sie schreibt den Betrag dem bereits im Plus geführten Girokonto des Kreditnehmers bei ihr gut.',
      'loans', 'deposits', ['cash', 'central'],
      'Der Kredit bleibt zunächst als Guthaben bei derselben Bank. Was muss der Kunde später zurückzahlen?',
      'Die neue Kreditforderung der Bank wächst im Soll. Zugleich schuldet die Bank dem Kunden das höhere Giroguthaben. Diese Schuld steigt im Haben.'),
    entry('Sondertilgung', 1500, 'Jana tilgt einen Teil ihres Darlehens. Die Bank bucht dafür vom ausreichenden Giroguthaben bei derselben Bank ab. Zinsen fallen dabei keine an.',
      'deposits', 'loans', ['interest', 'central'],
      'Die Tilgung ist kein Zinsertrag. Beide Seiten der Bilanz werden kleiner.',
      'Die Bank schuldet Jana weniger Guthaben, also Soll auf dem Passivkonto. Auch die Kreditforderung geht zurück, also Haben auf dem Aktivkonto.'),
    entry('Tilgung am Schalter', 600, 'Ein Kreditnehmer bringt die reine Tilgungsrate in bar. Die Bank verrechnet sie direkt mit seinem Darlehen.',
      'cash', 'loans', ['deposits', 'interest'],
      'Das Girokonto bleibt unberührt. Welcher Vermögenswert ersetzt den getilgten Kreditbetrag?',
      'Die Kasse nimmt im Soll zu, die Forderung an den Kreditnehmer im Haben ab. Die reine Tilgung ist erfolgsneutral.'),
    entry('Barkredit', 2000, 'Die Bank zahlt einen neu gewährten Kredit direkt in bar aus. Das Girokonto bleibt unberührt.',
      'loans', 'cash', ['deposits', 'cost'],
      'Der Kunde nimmt Bargeld mit. Welchen Anspruch hat die Bank jetzt gegen ihn?',
      'Die Forderung an den Kunden steigt im Soll. Das Bargeld geht im Haben aus der Kasse. Dieser Aktivtausch ist kein Aufwand.'),
  ],
  [
    entry('Überweisungseingang', 840, 'Eine andere Bank überweist über die Bundesbank. Wir schreiben den Eingang dem Girokonto von Ali gut, das vorher schon im Plus war.',
      'central', 'deposits', ['loans', 'cash'],
      'Die Bank bekommt eine Gutschrift auf ihrem eigenen Konto. Wie ändert sich ihre Schuld bei Ali?',
      'Unser Bundesbankguthaben steigt im Soll. Alis Guthaben ist aus unserer Sicht eine Verbindlichkeit. Sie wächst im Haben.'),
    entry('Überweisungsausgang', 265, 'Nora überweist aus ihrem Guthaben an eine andere Bank. Wir begleichen den Auftrag über unser Bundesbankkonto.',
      'deposits', 'central', ['loans', 'cash'],
      'Es fließt Buchgeld ab. Welches Passivkonto muss kleiner werden?',
      'Mit der Belastung sinkt die Verbindlichkeit gegenüber Nora im Soll. Das eigene Bundesbankguthaben sinkt im Haben.'),
    entry('Dispo zurückführen', 490, 'Ein Girokonto ist mit 800 € überzogen. Über die Bundesbank kommt Geld von einer anderen Bank herein. Wir schreiben es diesem Konto gut.',
      'central', 'loans', ['deposits', 'interest'],
      'Das Girokonto bleibt im Minus. Gibt es schon ein Guthaben des Kunden?',
      'Der Eingang erhöht unser Bundesbankguthaben. Die Forderung an den Kunden sinkt auf 310 €. Auf dem Girokonto entsteht noch kein Guthaben.'),
    entry('Dispo nutzen', 180, 'Ein Kunde überweist vom bereits überzogenen Girokonto im eingeräumten Rahmen an eine andere Bank. Die Zahlung läuft über die Bundesbank.',
      'loans', 'central', ['deposits', 'interest'],
      'Der Kunde schuldet uns nachher mehr. Was fließt bei der Bank ab?',
      'Die zusätzliche Inanspruchnahme erhöht unsere Forderung im Soll. Das eigene Bundesbankguthaben sinkt im Haben. Zinsen werden hier noch nicht gebucht.'),
  ],
  [
    entry('Vermittlungsprovision', 95, 'Wir belasten das ausreichende Guthaben der Kundin mit der heute verdienten, umsatzsteuerfreien Vermittlungsprovision.',
      'deposits', 'fees', ['interest', 'central'],
      'Es ist eine Vergütung für eine Dienstleistung. Wie verändert sich das Guthaben der Kundin?',
      'Die Verbindlichkeit gegenüber der Kundin sinkt im Soll. Die verdiente Provision ist ein Ertrag im Haben.'),
    entry('Barprovision', 48, 'Ein Kunde zahlt die gerade verdiente, umsatzsteuerfreie Vermittlungsprovision am Schalter in bar.',
      'cash', 'fees', ['interest', 'deposits'],
      'Das Bargeld gehört der Bank als Vergütung für die Vermittlung.',
      'Die Kasse steigt im Soll. Der Ertrag für die Dienstleistung steht im Haben. Es entsteht kein Kundenguthaben.'),
    entry('Sollzinsen belasten', 32, 'Wir belasten ein bereits überzogenes Girokonto erstmals mit den fälligen Dispozinsen dieses Monats. Sie wurden noch nicht abgegrenzt.',
      'loans', 'interest', ['cost', 'deposits'],
      'Sollzinsen heißen so aus Kundensicht. Hier verdient die Bank die Zinsen.',
      'Die Forderung an den Kunden nimmt im Soll zu. Für die Bank sind diese Zinsen ein Ertrag im Haben.'),
    entry('Zinsen eingegangen', 210, 'Ein Kreditnehmer zahlt nur die Zinsen des laufenden Monats über eine andere Bank auf unser Bundesbankkonto. Sie waren noch nicht gebucht.',
      'central', 'interest', ['loans', 'fees'],
      'Es wird kein Kredit getilgt. Wofür erhält die Bank das Geld?',
      'Das Bundesbankguthaben steigt im Soll. Die verdienten Kreditzinsen sind Ertrag im Haben. Die Darlehensforderung bleibt gleich.'),
  ],
  [
    entry('Sparzinsen', 75, 'Wir schreiben der Kundin die noch nicht gebuchten Sparzinsen dieses Jahres gut. Es gibt keinen Steuerabzug.',
      'cost', 'deposits', ['interest', 'central'],
      'Die Kundin erhält Zinsen. Wer trägt die Kosten?',
      'Für die Bank sind Sparzinsen Aufwand im Soll. Das höhere Sparguthaben erhöht ihre Verbindlichkeiten im Haben.'),
    entry('Filialmiete', 3200, 'Wir bezahlen die umsatzsteuerfreie Miete der Filiale für den laufenden Monat über die Bundesbank. Es gibt keine Vorbuchung.',
      'rent', 'central', ['cash', 'equipment'],
      'Die Miete wird im laufenden Monat verbraucht. Entsteht eigenes Anlagevermögen?',
      'Die laufende Miete ist Aufwand im Soll. Unser Guthaben bei der Bundesbank sinkt im Haben. Das Ergebnis fällt geringer aus.'),
    entry('Jahresabschreibung', 1250, 'Wir schreiben einen bereits erfassten Geldautomaten direkt ab. Auf dem Beleg steht der Abschreibungsbetrag für das laufende Jahr.',
      'write', 'equipment', ['central', 'cost'],
      'Eine direkte Abschreibung verringert den Buchwert des Geräts. Hier fließt kein Geld.',
      'Der Wertverzehr ist Aufwand im Soll. Bei direkter Abschreibung sinkt die Geschäftsausstattung unmittelbar im Haben.'),
    entry('Neuer Tresor', 9900, 'Wir kaufen einen Tresor für die Filiale und zahlen sofort über die Bundesbank. Der gesamte Rechnungsbetrag wird aktiviert. Kein Vorsteuerabzug.',
      'equipment', 'central', ['write', 'rent'],
      'Der Tresor gehört jetzt zum Anlagevermögen. Was nehmen wir in die Bilanz auf?',
      'Die Geschäftsausstattung wächst um den Bruttobetrag im Soll. Das Bundesbankguthaben nimmt im Haben ab. Erst spätere Abschreibungen belasten das Ergebnis.'),
  ],
]

export function ledgerRound(_gap, count) {
  return {
    title: 'Wie bucht die Bank?',
    items: files.map((group) => {
      const row = group[count % group.length]
      return { ...row, options: sample([row.debit, row.credit, ...row.alternatives]) }
    }),
  }
}
