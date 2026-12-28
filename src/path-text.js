// Some mobile browsers have no German hyphenation dictionary. Suggest word
// boundaries only for the narrow labels. Keep names and accessible labels intact.
const compounds = `
Anschluss-finan-zierung Arbeits-losigkeit Auslands-über-weisung Außen-wirtschaft
Bau-finan-zierung Betriebs-ergebnis Betriebs-verein-barung Block-unterricht
Bürgschafts-bank Deckungs-beiträge Depot-abrechnung Einlagen-sicherung
Empfänger-prüfung Export-dokumente Filial-vergleich Finanzierungs-arten
Firmen-kunden-finan-zierung Fonds-abrechnung Forderungs-ausfall Fremd-währungs-kredit
Gesamt-wirtschaft Haushalts-rechnung Investitions-rechnung Jahres-abschluss
Kapital-maßnahmen Karten-missbrauch Karten-zahlungen Kosten-vergleich
Kredit-über-wachung Kunden-konto-korrent Liefer-bedingungen Liquiditäts-plan
Markt-gleich-gewicht Markt-wirtschaft Markt-zins-methode Null-kupon-anleihen
Perioden-gerechte Rechnungs-abschluss Register-prüfung Sozial-versicherung
Verbraucher-darlehen Verbraucher-schutz Versicherungs-verträge Versorgungs-lücke
Vertrags-klauseln Vertrags-risiken Wirtschafts-politik Zahlungs-bereitschaft
Zahlungs-rekla-mationen Zahlungs-verkehr Zins-änderungs-risiko steuer-pflichtig
Über-ziehungs-rahmen
`.trim().split(/\s+/)
const labels = new Map(compounds.map((word) => [word.replaceAll('-', ''), word.replaceAll('-', '\u00ad')]))

export const pathTitle = (title) => title.replace(/\p{L}{15,}/gu, (word) => labels.get(word) ?? word)
