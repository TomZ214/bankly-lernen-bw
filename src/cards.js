import { calculations } from './calculations.js'

// Zuordnung nach Lernfeldnummer im Bildungsplan für Baden-Württemberg
export const concepts = {
  1: [
    [
      'Besitz oder Eigentum?',
      'Besitz bedeutet tatsächliche Sachherrschaft, Eigentum die rechtliche Zuordnung. Wer einen Laptop mietet, ist meist Besitzer, der Vermieter bleibt regelmäßig Eigentümer.',
    ],
    [
      'Wie entsteht ein Kaufvertrag?',
      'Zwei übereinstimmende Willenserklärungen, Angebot und Annahme, begründen die Pflichten. Übergabe und Übereignung sind davon getrennt zu prüfen. Bei einem Mangel hat die Nacherfüllung grundsätzlich Vorrang.',
    ],
    [
      'Was steht im qualifizierten Arbeitszeugnis?',
      'Neben Art und Dauer der Tätigkeit auch Leistung und Verhalten. Prüfe bei einem Arbeitsplatzwechsel außerdem Frist, Kündigungsschutz und Resturlaub. Für Schwangerschaft, Elternzeit und Schwerbehinderung gelten besondere Schutzregeln.',
    ],
    [
      'Wie prüfst du eine Entgeltabrechnung?',
      'Gehe vom Brutto aus und unterscheide Steuer- und Sozialversicherungsbrutto. Berücksichtige Lohnsteuer, gegebenenfalls Kirchensteuer und Solidaritätszuschlag sowie Arbeitnehmeranteile an Kranken-, Pflege-, Renten- und Arbeitslosenversicherung.',
    ],
    [
      'Wie planst du ein Filialprojekt?',
      'Zielgruppe und messbares Ziel festlegen, Arbeitspakete bilden, Zuständigkeiten und Meilensteine vereinbaren. Ergebnisse adressatengerecht präsentieren, Feedback auswerten und Verbesserungen dokumentieren.',
    ],
  ],
  2: [
    [
      'Welches Privatkonto passt?',
      'Einzelkonto für einen Inhaber, Oder-Konto für Einzelverfügungen, Und-Konto für gemeinsame Verfügungen. Beim Treuhandkonto verwaltet der Kontoinhaber fremde Werte. Prüfe bei Minderjährigen gesetzliche Vertretung und Umfang der Zustimmung.',
    ],
    [
      'Was prüfst du vor einer Kontoeröffnung?',
      'Identität, Vertretungsbefugnis, wirtschaftlich Berechtigte, steuerliche Angaben und Zweck der Geschäftsbeziehung. AGB, Preise und Datenschutz erläutern. Eine SCHUFA-Abfrage ersetzt keine Legitimation.',
    ],
    [
      'Welche Fristen unterscheiden Überweisung und Lastschrift?',
      'Bei einer elektronischen Euro-Standardüberweisung im EWR muss das Geld grundsätzlich bis Ende des nächsten Geschäftstags nach Auftragseingang bei der Empfängerbank sein. Bei einer autorisierten SEPA-Basislastschrift kann der Zahler binnen acht Wochen ab Belastung ohne Begründung Erstattung verlangen.',
    ],
    [
      'Was schützt beim Mobile Payment?',
      'Gerätesperre, getrennte Sicherheitsmerkmale und Kontrolle von Empfänger und Betrag. Bei Verlust sofort sperren lassen. Für Haftung und Erstattung zählen unter anderem Autorisierung, Sorgfalt und Zeitpunkt der Sperranzeige.',
    ],
    [
      'Was ist bei einem Nachlasskonto zu tun?',
      'Erbnachweis prüfen, Fortgeltung von Vollmachten klären, Freistellungsauftrag des Verstorbenen prüfen und gesetzliche Anzeigepflicht gegenüber dem Erbschaftsteuerfinanzamt beachten. Ein Erbschein ist nicht der einzig mögliche Nachweis.',
    ],
    [
      'Wann darf die Bank Auskunft geben?',
      'Bankgeheimnis und Datenschutz gelten auch gegenüber Angehörigen. Prüfe Legitimation, Einwilligung oder gesetzliche Grundlage sowie den zulässigen Umfang. Bei Geldwäscheverdacht den internen Meldeweg nutzen und Betroffene nicht warnen.',
    ],
  ],
  3: [
    [
      'Wer vertritt die Gesellschaft?',
      'Bei der GmbH die Geschäftsführung, bei der AG der Vorstand, beim e. V. der vertretungsberechtigte Vorstand. Bei der SE hängt es vom Leitungssystem ab. Einzel- oder Gesamtvertretung anhand von Register und Unterlagen prüfen.',
    ],
    [
      'Wie unterscheiden sich GbR, OHG und KG?',
      'Bei der GbR vertreten grundsätzlich alle gemeinsam, bei der OHG grundsätzlich jeder vertretungsberechtigte Gesellschafter einzeln. Bei der KG vertreten grundsätzlich die Komplementäre. Bei der GmbH & Co. KG handelt die GmbH als Komplementärin über ihre Geschäftsführung.',
    ],
    [
      'Was unterscheidet Prokura und Handlungsvollmacht?',
      'Prokura wird ausdrücklich erteilt und hat gesetzlichen Umfang. Die Handlungsvollmacht betrifft gewöhnliche Geschäfte im erteilten Rahmen. Für Kreditaufnahme braucht der Handlungsbevollmächtigte besondere Ermächtigung.',
    ],
    [
      'Sorten, Devisen oder Bankenorderscheck?',
      'Sorten sind ausländisches Bargeld. Devisen umfassen etwa Fremdwährungsguthaben. Beim Bankenorderscheck ist eine Bank Ausstellerin. Beachte im Auslandsverkehr Kurs, Gebühren, Einlösungsrisiko und Laufzeit.',
    ],
    [
      'Dokumenteninkasso oder Dokumentenakkreditiv?',
      'Beim Inkasso gegen Zahlung gibt die Bank Dokumente gegen Zahlung heraus, ohne eigenes Zahlungsversprechen. Beim Akkreditiv steht die eröffnende Bank bei fristgerechter Vorlage konformer Dokumente für die Zahlung ein.',
    ],
    [
      'Wann geht beim Seetransport das Risiko über?',
      'Bei FOB und CIF nach Incoterms 2020 grundsätzlich mit Verladung an Bord im Verschiffungshafen. Bei CIF bezahlt der Verkäufer zusätzlich Fracht und Versicherung bis zum Bestimmungshafen. Handelsrechnung und Bordkonnossement erfüllen unterschiedliche Nachweisfunktionen.',
    ],
  ],
  4: [
    [
      'Was ist bei einer Spareinlage wichtig?',
      'Prüfe Kündigungsfrist, Sparurkunde und Sonderbedingungen. Vorzeitige Verfügungen sind nicht immer möglich. Bei einem Vertrag zugunsten Dritter sind Begünstigter und Zeitpunkt des Rechtserwerbs entscheidend.',
    ],
    [
      'Wie funktioniert die Zinsrechnung?',
      'Zins = Kapital × Jahreszinssatz als Dezimalzahl × Zinstage / Jahrestage. Beachte die vereinbarte Methode. Bei jährlicher Wiederanlage und konstantem Zinssatz wächst das Kapital mit (1 + Zinssatz) hoch Laufzeit in Jahren.',
    ],
    [
      'Welche Förderung passt zum Sparziel?',
      'Arbeitnehmer-Sparzulage knüpft an begünstigte vermögenswirksame Leistungen an. Die Wohnungsbauprämie fördert bestimmte eigene Aufwendungen. Einkommensgrenzen, Bindungsfristen und Verwendung getrennt prüfen. Keine doppelte Förderung derselben Beträge unterstellen.',
    ],
    [
      'Wie verläuft ein Bausparvertrag?',
      'In der Sparphase entsteht Guthaben. Zuteilung setzt tarifliche Kriterien voraus, etwa Mindestguthaben und Bewertungszahl. Nach Zuteilung und Kreditprüfung kann sich die Darlehensphase anschließen. Den Zuteilungstermin nicht garantieren.',
    ],
  ],
  5: [
    [
      'Dispo, Ratenkredit oder Leasing?',
      'Der Dispo überbrückt kurzfristige Engpässe. Beim Ratenkredit stehen planbare Zahlungen im Vordergrund. Leasing verschafft Nutzung gegen Entgelt. Sonderzahlung, Laufzeit, Restwert- oder Kilometerregelung und Rückgabe einbeziehen.',
    ],
    [
      'Was gehört in die Kreditentscheidung?',
      'Einkommensnachweise, Selbstauskunft, Auskunfteidaten und Scoring ergänzen die Haushaltsrechnung. Ziehe laufende Belastungen und angemessene Lebenshaltung ab. Berücksichtige Reserven und vorhersehbare Veränderungen.',
    ],
    [
      'Wie vergleichst du Kreditangebote?',
      'Effektiver Jahreszins für den Kostenvergleich, Sollzins für die laufende Verzinsung, Gesamtbetrag für die absolute Belastung. Gleichen Kreditbetrag und gleiche Laufzeit vergleichen. Vorvertragliche Informationen und Widerrufsbelehrung prüfen.',
    ],
    [
      'Was sichert einen Konsumentenkredit?',
      'Bei Sicherungsübereignung verbleibt der Gegenstand oft beim Kunden. Lohnabtretung erfasst regelmäßig nur pfändbare Ansprüche. Bürgschaft begründet eine persönliche Sicherheit. Für das AGB-Pfandrecht gelten Umfang und Ausnahmen der Vereinbarung.',
    ],
    [
      'Wie läuft die Forderungsdurchsetzung?',
      'Ursache klären, tragfähige Lösung prüfen, bei Gesamtfälligstellung gesetzliche Voraussetzungen beachten. Im gerichtlichen Mahnverfahren kann nach Mahnbescheid ein Vollstreckungsbescheid folgen. Titel, Sicherheiten und mögliche Verbraucherinsolvenz getrennt prüfen.',
    ],
  ],
  6: [
    [
      'Wie misst du die Preiselastizität?',
      'Prozentuale Mengenänderung geteilt durch prozentuale Preisänderung. Bei einem Betrag über eins reagiert die Menge überproportional. Beispiel: 5 % höherer Preis und 10 % weniger Absatz ergeben −2.',
    ],
    [
      'Welche Marktformen gibt es auf der Angebotsseite?',
      'Viele Anbieter im Polypol, wenige im Oligopol, einer im Monopol. Ein Oligopolist muss mit Reaktionen der übrigen Anbieter rechnen. Ein Monopolist bleibt an die Nachfrage gebunden.',
    ],
    [
      'Kooperation oder Konzentration?',
      'Bei einer Arbeitsgemeinschaft bleiben die Beteiligten selbstständig. Ein Konzern bündelt rechtlich selbstständige Unternehmen unter einheitlicher Leitung. Eine Fusion führt Unternehmen zusammen. Kartellverbot, Fusionskontrolle und Missbrauchsaufsicht schützen Wettbewerb.',
    ],
    [
      'Wie wirken Staatseingriffe?',
      'Steuern oder Subventionen verändern Anreize innerhalb der Preisbildung. Bindende Höchst- und Mindestpreise begrenzen die freie Preisbildung. Ein Mindestpreis über dem Gleichgewicht kann zu Angebotsüberschüssen führen.',
    ],
  ],
  7: [
    [
      'Inventur, Inventar, Bilanz?',
      'Die Inventur erfasst Bestände. Das Inventar ist das detaillierte Verzeichnis. Die Bilanz fasst Vermögen und Kapital zusammen. Für Banken konkretisiert die RechKredV die Gliederung nach HGB.',
    ],
    [
      'Wie buchst du die Bareinzahlung eines Kunden auf sein Guthabenkonto?',
      'Kasse an Verbindlichkeiten gegenüber Kunden. Der Kassenbestand nimmt im Soll zu, die Verbindlichkeit im Haben. Ein Kunde im Sollsaldo erfordert eine andere Betrachtung.',
    ],
    [
      'Wie wird das Kreditrisiko abgebildet?',
      'Einzelwertberichtigungen betreffen erkennbare konkrete Risiken, Pauschalwertberichtigungen latente Ausfallrisiken. Unterscheide stille Vorsorge nach § 340f HGB vom offenen Fonds für allgemeine Bankrisiken nach § 340g HGB.',
    ],
    [
      'Was sagt der Jahresabschluss aus?',
      'Bilanz zeigt Stichtagsbestände, GuV die Erträge und Aufwendungen der Periode. Der Anhang erläutert unter anderem Bewertungsmethoden. Der Lagebericht ist ein gesonderter Bericht über Verlauf, Lage, Chancen und Risiken.',
    ],
  ],
  8: [
    [
      'Welche Rechte unterscheiden Anleihe und Aktie?',
      'Gläubiger erhalten vertragliche Zins- und Rückzahlungsansprüche nach den Bedingungen. Aktionäre sind am Unternehmen beteiligt. Stammaktien vermitteln regelmäßig Stimmrechte, bei Kapitalerhöhungen sind Bezugsrechte zu prüfen.',
    ],
    [
      'Wie beurteilst du den Aktienkurs?',
      'KGV = Kurs / Gewinn je Aktie. Dividendenrendite = Dividende je Aktie / Kurs × 100 %. Beim Vergleich mit DAX oder EURO STOXX auf Zeitraum, Branche und Behandlung von Ausschüttungen achten.',
    ],
    [
      'Wie wird ein Fondsanteil bewertet?',
      'Nettofondsvermögen / umlaufende Anteile ergibt den Anteilwert. Ausgabeaufschlag und laufende Kosten beachten. Unterscheide aktiv oder passiv, ausschüttend oder thesaurierend, Wertpapier- oder Immobilienfonds. Für offene Immobilienfonds gelten besondere Rückgaberegeln.',
    ],
    [
      'Was unterscheidet Option, Future und Zertifikat?',
      'Der Optionskäufer erwirbt gegen Prämie ein Recht. Futures verpflichten beide Seiten. Optionsscheine und Zertifikate tragen zusätzlich das Ausfallrisiko des Emittenten. Derivate können absichern oder Verluste verstärken.',
    ],
    [
      'Wie läuft eine Wertpapierorder ab?',
      'Festpreisgeschäft und Kommissionsgeschäft unterscheiden. Bei Börsenorder Stückzahl, Handelsplatz, Limit und Gültigkeit klären. In der Auktion zählt die größtmögliche Ausführung (Meistausführungsprinzip). Spesen, Stückzinsen und bei Girosammelverwahrung den Anteil am Sammelbestand beachten.',
    ],
    [
      'Wozu dient die Geeignetheitserklärung?',
      'Sie erläutert bei der Anlageberatung eines Privatkunden, weshalb die Empfehlung zu Anlagezielen, Risikotoleranz, Verlusttragfähigkeit, Kenntnissen und Erfahrungen sowie gegebenenfalls Nachhaltigkeitspräferenzen passt.',
    ],
  ],
  9: [
    [
      'Was prüfst du bei Bau und Kauf?',
      'Kaufpreis, Nebenkosten und Umbauten ergeben die Gesamtkosten. Ziehe nur einsetzbare Eigenmittel ab, die Reserve bleibt frei. Prüfe Einkommen, monatliche Belastung, Objektunterlagen und Grundbuch. Ein Erbbaurecht erlaubt ein Bauwerk auf fremdem Grund, meist gegen Erbbauzins.',
    ],
    [
      'Welches Bewertungsverfahren passt?',
      'Vergleichswert bei verfügbaren Vergleichspreisen, Sachwert etwa für selbst genutzte Immobilien, Ertragswert bei Renditeobjekten. Beim gespaltenen Ertragswert Boden und Gebäude getrennt betrachten. Beleihungswert und Kaufpreis unterscheiden.',
    ],
    [
      'Was gehört in den Finanzierungsvergleich?',
      'Annuitäten-, Fest- und Bauspardarlehen sowie mögliche KfW-Mittel vergleichen. Zinsbindung, Restschuld, Sondertilgung, Widerruf und Kündigungsrechte betrachten. ESIS liefert standardisierte vorvertragliche Informationen.',
    ],
    [
      'Wie wechseln Eigentum und Sicherheiten?',
      'Notarieller Kaufvertrag begründet Pflichten. Auflassung und Eintragung bewirken den Eigentumswechsel. Grundschuld in Abteilung III und Sicherungszweckerklärung prüfen. Bei Verwertung zählen Rang und Erlös.',
    ],
    [
      'Was schützt die Wohngebäudeversicherung?',
      'Das Gebäude und versicherte Bestandteile gegen vereinbarte Gefahren, häufig Feuer, Leitungswasser, Sturm und Hagel. Elementargefahren und Hausrat gesondert prüfen.',
    ],
  ],
  10: [
    [
      'Welche Ziele können in Konflikt geraten?',
      'Preisstabilität, hoher Beschäftigungsstand, außenwirtschaftliches Gleichgewicht und stetiges angemessenes Wachstum bilden das magische Viereck. Umwelt und Verteilung erweitern es. Nachfrageförderung bei Vollauslastung kann Preise erhöhen.',
    ],
    [
      'Wie wirkt Geldpolitik?',
      'Offenmarktgeschäfte, ständige Fazilitäten und Mindestreserve beeinflussen Liquidität und Zinsen. Bei einer Kreditvergabe mit Kontogutschrift entsteht Giralgeld. Kapital, Liquidität, Risiko und Nachfrage begrenzen die Kreditvergabe.',
    ],
    [
      'Wie berechnest du den Realzins?',
      '(1 + Nominalzins) / (1 + Inflationsrate) − 1 mit Dezimalwerten. Bei 4 % Zins und 2 % Inflation bleiben rund 1,96 % real. Deflation bezeichnet einen anhaltenden Rückgang des allgemeinen Preisniveaus.',
    ],
    [
      'Was verändert ein steigender Eurokurs?',
      'Bei mehr USD je EUR wertet der Euro gegenüber dem Dollar auf. Importe in USD werden in Euro günstiger, USD-Erlöse ergeben weniger Euro. Bei festen Wechselkursen kann die Zentralbank zur Stabilisierung eingreifen.',
    ],
  ],
  11: [
    [
      'Wie grenzt du Aufwand von Kosten ab?',
      'Zweckaufwand mit gleichem Wertansatz ist Grundkosten zuzuordnen. Neutraler Aufwand bleibt außerhalb der betrieblichen Kostenrechnung. Zusatzkosten haben keinen Aufwand als Gegenstück. Analog betriebliche von neutralen Erträgen abgrenzen.',
    ],
    [
      'Wie funktioniert die Marktzinsmethode?',
      'Aktivmarge = Kundenzins minus laufzeitgleicher Marktzins. Passivmarge = vergleichbarer Marktzins minus Einlagenzins. Der Strukturbeitrag entsteht aus unterschiedlichen Fristen und Marktzinssätzen.',
    ],
    [
      'Wie kalkulierst du einen Prozess?',
      'Standardzeiten × Kostensätze plus unmittelbar zurechenbare Sachkosten ergeben direkte Standardstückkosten. Deckungsbeiträge zeigen, was nach den jeweils berücksichtigten Kosten zur Deckung weiterer Kosten bleibt.',
    ],
    [
      'Wann ist ein Kostenvergleich sinnvoll?',
      'Bei gleichwertigen Ergebnissen und Leistungen. Bei unterschiedlichen Erlösen auch Gewinne vergleichen. Gewinnschwelle in Stück = Fixkosten / positiver Stückdeckungsbeitrag bei linearen Verläufen.',
    ],
  ],
  12: [
    [
      'Was sind die drei Schichten der Altersvorsorge?',
      'Basisversorgung mit gesetzlicher Rente und Basisrente, geförderte Zusatzversorgung etwa durch betriebliche Direktversicherung, bestehende Riester-Verträge und ab 2027 die neue geförderte private Altersvorsorge, weitere private Vorsorge etwa über private Rentenversicherungen. Förderjahr beachten.',
    ],
    [
      'Welche Versorgungslücken gibt es?',
      'Altersrente, Erwerbsminderungsrente und Hinterbliebenenleistungen wie Witwen- und Waisenrente decken unterschiedliche Risiken. Vergleiche je Szenario Nettobedarf und verfügbare Leistungen auf demselben Preisniveau.',
    ],
    [
      'Risiko- oder Kapitallebensversicherung?',
      'Risikoleben sichert den Todesfall während der Laufzeit ab. Kapitalleben kombiniert Todesfallschutz und Sparanteil. Bei Gesundheitsfragen vorvertragliche Anzeigepflichten nach dem VVG und bei Ablaufleistungen Garantien beachten.',
    ],
    [
      'Was unterscheidet Unfall und Berufsunfähigkeit?',
      'Ein Unfall ist im Grundmodell ein plötzlich von außen auf den Körper wirkendes Ereignis mit unfreiwilliger Gesundheitsschädigung. Die private Unfallversicherung leistet etwa bei dauerhafter Invalidität. Berufsunfähigkeit kann auch durch Krankheit entstehen.',
    ],
  ],
  13: [
    [
      'Welche Finanzierung passt zum Bedarf?',
      'Innenfinanzierung etwa aus einbehaltenen Gewinnen, Außenfinanzierung durch neue Mittel von außen. Betriebsmittelkredit für Umlaufvermögen, Investitionskredit für länger gebundene Mittel. Factoring nutzt Forderungsverkauf, Leasing die entgeltliche Nutzung.',
    ],
    [
      'Wie beurteilst du die Bonität?',
      'Prüfe wirtschaftliche Verhältnisse, Rating und Kapitaldienstfähigkeit unter Beachtung von KWG und MaRisk. Eigenkapitalquote, Anlagendeckung, Rentabilität und Cashflow im Zeit- und Branchenvergleich auswerten. Risiko- und Eigenkapitalkosten beeinflussen Konditionen.',
    ],
    [
      'Was zeigen Zahlungsziele?',
      'Debitorenziel = durchschnittliche Kundenforderungen / Zielumsätze × Periodentage. Kreditorenziel entsprechend mit Lieferverbindlichkeiten und Zieleinkäufen. Rechne je Quotient entweder mit zwei Brutto- oder mit zwei Nettowerten. Längere Forderungslaufzeiten können Liquidität binden.',
    ],
    [
      'Was unterscheidet Darlehen und Aval?',
      'Annuität mit konstanter Rate, Tilgungsdarlehen mit konstanter Tilgung, Festdarlehen mit Rückzahlung am Ende. Beim Aval übernimmt die Bank etwa eine Miet-, Anzahlungs- oder Gewährleistungsbürgschaft gegen Provision.',
    ],
    [
      'Was zählt bei einer Kreditkrise?',
      'Frühwarnsignale dokumentieren und Sicherheiten neu bewerten. Bei Globalzession, Sicherungsübereignung, Wertpapierpfand und Grundschuld Rang und Verwertbarkeit prüfen. Absonderung ermöglicht bevorzugte Befriedigung aus einer Sicherheit. Ungesicherte Restforderungen nehmen grundsätzlich an der Quote teil.',
    ],
  ],
}

// Keep the concept-only decks intact. WiSo BW ('W') starts with calculations.
export const cards = Object.fromEntries(Object.entries(concepts).map(([lf, deck]) => [lf, [...deck]]))
for (const task of calculations) {
  const deck = (cards[task.lf] ??= [])
  deck.push([task.title, task.solution, task])
}
