# Bankly

Deutschsprachige Web-App für die Berufsschule und die gestreckte Abschlussprüfung der Bankkaufleute in Baden-Württemberg. Die Anwendung funktioniert als Gast. Ein optionales Konto ermöglicht die Übertragung des Lernstands auf andere Geräte.

## Inhalt

- Lernpfade für GAP 1 und GAP 2 mit allen 13 Lernfeldern, ergänzenden WiSo-Kompetenzbereichen und BW-Fällen
- 169 Lektionen mit 845 eigenen Auswahlfragen, Erklärungen und Rechenwegen
- [Originalprüfungen BW](https://bankly-bw.netlify.app/?pruefung=bw) mit 10 Terminen für GAP 1 und 9 für GAP 2, öffentlichen Korrekturhinweisen und einem privaten Arbeitsbereich für eigene Bögen
- „Fino Run“, ein 3D-Laufspiel mit 559 Blitzfragen, eigener WiSo-Auswahl für BW, sechs Etappen vom Schwarzwald bis zum Bodensee, Kleiderschrank und Wiederholung falscher Antworten
- Klassenarbeiten aus frei kombinierbaren Schulthemen, mit Merksätzen, passenden Lernzetteln und Rechenkarten, Probearbeiten und Ergebnissen je Thema
- 13 Lernzettel mit Lösungsbeispielen und 16 Profi-Fälle mit freier Zahleneingabe und Hinweisen zu typischen Rechenfehlern
- Rechencoach mit sieben Aufgabentypen und je 48 Zahlenvarianten
- Tresor-Challenge für beide Prüfungsteile mit 48 Begriffspaaren und Rechenaufgaben
- Beleg-Detektiv mit variablen Abrechnungen und Ablauf-Puzzle mit zwölf fachlichen Abläufen
- Finos Postfach mit 36 Nachrichten aus sechs Themengebieten zum Einordnen per Antippen oder Ziehen
- „Am Schalter“ mit acht verzweigten Kundengesprächen zu Kontokosten, Lastschriften, Festgeld, Autokredit, Immobilienfinanzierung, Anleihen, Skonto und Versicherungsbeiträgen
- Buchungswerkstatt mit 20 Bankbelegen für Lernfeld 7. Wähle die Konten für Soll und Haben. Pro Beleg gibt es 3 XP im ersten Versuch oder 1 XP nach einem Tipp. Gespeichert wird nach fünf Belegen. Das Spiel ist auch in den passenden Lektionen verlinkt.
- 25 animierte Lernvideos mit deutscher KI-Stimme, Untertiteln, Kurztext und Transferaufgabe für alle 13 Lernfelder, WiSo BW und beide BW-Praxisbereiche
- Fino mit optionaler Einführung, fünf gesprochenen Begrüßungen und abschaltbaren Lerntipps
- Kostenloser monatlicher Saisonpass mit sechs Stufen, drei Missionen, persönlicher Sammlung und monatlichem Rechenfall
- 92 durchsuchbare Karteikarten, davon 62 Begriffskarten und 30 Rechenkarten mit freier Eingabe, Hinweisen und Rechenweg für alle 13 Lernfelder und WiSo BW. Am Rundenende kannst du gezielt Karten wiederholen, bei denen du falsch gerechnet, den Rechenweg geöffnet oder „Noch mal“ gewählt hast. Die Auswahl gilt nur für die aktuelle Runde.
- Kurztests, Probeprüfungen mit 30 Fragen und Note nach dem IHK-Schlüssel, sechs offene Übungsfälle und fünf Szenarien zur Gesprächssimulation
- Tagesziele, XP, Lernserie, Fehlertraining und Prüfungs-Countdown
- Auffrischen gelernter Fragen in wachsenden Abständen und Fortsetzen abgebrochener Runden
- Interaktiver Wiederholungsplan unter „Deine Woche“, „Statistik“ und in der Schulauswahl. Er zeigt je Frage den nächsten Termin. Überfällige Fragen zählen für heute, offene Fehler bleiben im Fehlerheft. Vorab richtig beantwortete Fragen behalten ihren Termin.

Im Fehlerheft unter „Üben“ und „Statistik“ findest du offene Quizfragen aus beiden Prüfungsteilen. Du kannst nach Fragen, Themen oder Lernfeldern suchen und unter „Schule“ nur deine ausgewählten Themen durchgehen. Die Lösungswege, Merksätze und passenden Videos helfen beim Nacharbeiten. Erst eine abgeschlossene Runde entfernt die richtig beantworteten Fragen aus dem Heft.

Nach einer Runde führt „Fehler ansehen“ direkt zu den Erklärungen für falsche und unbeantwortete Fragen. Bei Probeprüfungen und Klassenarbeiten lässt sich auch ein einzelnes Lernfeld oder Thema über die Ergebnisübersicht öffnen. Die Nummern entsprechen der ursprünglichen Runde. Erst wenn eine neue Übung abgeschlossen wird, ändert sich der Lernstand.

Unter „Üben → Rechnen → Rechencoach“ findest du Fälle zu Kartenmissbrauch, Devisen, Zinsrechnung, Kreditraten, Anleihen, Fremdwährungskrediten und Skonto. Du rechnest zuerst in drei Schritten und kannst anschließend einen neuen Fall direkt lösen. Wenn du dabei Hilfe brauchst, bleiben die Zahlen beim Wechsel in die einzelnen Schritte gleich. Sechs Videos und passende Fehler in der Auswertung führen direkt in den Coach. Diese Übungen funktionieren offline und verändern weder XP noch das Ergebnis der vorherigen Runde.

## Start und Begrüßung

Neue Gäste sehen beim ersten Öffnen eine Begrüßungsseite aus `src/landing.jsx` mit einer kleinen Kassenaufgabe, dem Prüfungsplaner und einer Übersicht aller 13 Lernfelder. Angemeldete und alle mit gespeichertem Fortschritt überspringen sie, ebenso die installierte App und die Adresse `/?lernen`. Unter „Hilfe & Quellen“ lässt sie sich erneut ansehen.

Auf der Startseite, im Lernpfad und auf der Begrüßungsseite bewegen sich Fino und die Landschaft hinter ihm. Fino ist die Zeichnung `public/fox.webp`, von `media/fino_teile.py` in Teile zerlegt (`public/fino/*.webp`), `src/fino-live.jsx` setzt sie wieder zusammen. Alle Bewegungen stehen in `src/lively.css` und ändern nur Lage, Größe und Deckkraft, das schont den Akku. Außerhalb des Bildes steht alles still, bei reduzierter Bewegung bleibt das ruhige Bild.

Die Startseite zeigt das Tagesziel, die aktuelle Woche und den Saisonpass mit der nächsten Belohnung. „Heute für dich“ schlägt für den gewählten Prüfungsteil eine offene Lektion und ein Lernvideo vor. Offene Fehler im Prüfungsteil haben Vorrang vor dem täglich wechselnden Spiel. Freigeschaltete Szenen und die Sternenspur erscheinen nach dem Ausrüsten auch auf der Startseite. Über „Start“ oder das Bankly-Logo gelangst du jederzeit zurück.

Beim Öffnen dreht sich eine goldene Münze. Die Bank auf der Münze leuchtet Säule für Säule türkis auf. Ein Lichtpunkt unterstreicht den Schriftzug. Die Buchstaben verschwinden vom „y“ bis zum „B“. Das Banksymbol fliegt in einem Bogen zur Kopfzeile oder Seitenleiste und eine Welle gibt die Startseite frei. Ein Tipp auf den Bildschirm oder die Escape-Taste überspringt die Animation. Unter „Einstellungen“ im Abschnitt „Fino“ kannst du sie erneut ansehen oder abschalten. Wenn das Gerät reduzierte Bewegung vorgibt, entfallen der animierte Start und die Seitenübergänge.

Der Lautsprecher in Finos Sprechblase spielt die Begrüßung erst auf Wunsch ab. Fino berücksichtigt dabei deinen Lernstand, deine Serie und das Tagesziel. Die Auswahl erfolgt lokal. Die App sendet dafür keine Lerndaten an einen Sprachdienst.

Markierte Prüfungsfragen bleiben bis zum Verlassen der Auswertung sichtbar. Über „Markierungen ansehen“ gelangst du zu den zugehörigen Lösungen und kannst auch richtig geratene Antworten mit Merksatz oder Rechencoach nacharbeiten. Die Wiederholung startet eine eigene Übungsrunde und lässt die Prüfungsnote unverändert.

## Mit Originalprüfungen aus Baden-Württemberg lernen

Unter **Prüfung → Originalprüfungen BW** kannst du mit deinem eigenen Aufgabenheft, einer PDF oder Fotos üben. Wähle GAP, Termin und Fach. Die App startet bei einem Termin mit einer belegten Korrektur und passenden Bankly-Übungen. Die vollständigen Originalhefte von GRIPS und ihre Lösungsvorschläge sind kostenpflichtig und werden nicht mitgeliefert.

- Der [Katalog 2026, Seite 3](https://www.grips-pruefungsaufgaben.de/media/5b/a4/a8/1782378702/GRIPS_Prospekt_Fit_fuer_die_Pruefung_2026.pdf?ts=1782378702#page=3) belegt zehn Termine in Teil 1 ab Winter 2021/22 und neun in Teil 2 ab Sommer 2022, jeweils bis Sommer 2026. WiSo KB I–III, Deutsch und Gemeinschaftskunde sind in dieser Ausgabe ab Winter 2023/24 enthalten. Deutsch und Gemeinschaftskunde zählen zum Berufsschulabschluss. Die Zeitvorgaben für die schriftliche GAP folgen der [IHK Ulm](https://www.ihk.de/ulm/hauptnavigation/ausbildungsbetriebe-azubis/beratung-und-infos/infos-fuer-ausbildungsbetriebe/pruefungsinhalte-und-ansprechpartner-berufe-a-z-/bankkaufmann-6954638).
- Für WiSo KB I–III, Deutsch und Gemeinschaftskunde verzeichnet der [Katalog 2025, Seite 3](https://www.grips-pruefungsaufgaben.de/media/f8/91/84/1769433678/Fit_fuer_die_Pruefung_2025.pdf?ts=1769433678#page=3) auch Winter 2022/23 und Sommer 2023. Sommer 2022 ist in der [Verlagsübersicht 2024 im Webarchiv](https://web.archive.org/web/20250120230546/https://www.grips-pruefungsaufgaben.de/shop-pr%C3%BCfungsaufgaben/berufsschule/bankkauffrau-bankkaufmann-teil-2/) belegt. Bei diesen älteren Bögen zeigt Bankly die passende Ausgabe an.
- Unter [Sommer 2024 · Finanzierung](https://bankly-bw.netlify.app/?pruefung=bw&auszug=s2024) gelangst du zur archivierten GRIPS-Leseprobe. Wähle das Fach und dann **Originalauszug ansehen**. Das externe PDF enthält Deutsch auf Seite 1, Gemeinschaftskunde auf Seite 2, WiSo auf Seite 3, Finanzierung auf Seite 4 und Vermögensaufbau auf Seite 5. Die Leseprobe dient zur Ansicht. Wenn das Webarchiv nicht erreichbar ist, kannst du mit deinem eigenen Exemplar weiterlernen. Der Direktlink ändert deine gespeicherte GAP nicht.
- Neun öffentlich belegte Korrekturen nennen Aufgabe oder Anlage und verlinken zum Verlag. Die sechs zugehörigen Bankly-Übungen verwenden zusammen 19 vorhandene eigene Fragen. Nur die Übungsrunden fließen in den Lernstand ein.
- Unter **Ohne Heft üben** findest du drei eigene Bankly-Fälle mit je zwölf Punkten. Die US-Dollar-Rechnung greift den Hinweis zu Sommer 2025 auf, die Wertstellung beim Aktienkauf den zu Winter 2024/25 und das Gewinnmaximum den zu Sommer 2023. Unter „Antworten“ ist jede Frage auch als Text lesbar. „Angaben zum Fall“ zeigt die zugehörigen Zahlen und Tabellen. Die Seite mit dem Lösungsweg folgt in der PDF auf die Aufgaben. Auf jedem Blatt werden die drei Teilaufgaben einzeln bewertet. Erst nach allen drei Eingaben zeigt Bankly das Gesamtergebnis an.
- Für schriftliche GAP-2-Bereiche zeigt der Landesvergleich den Durchschnitt im Fach und in der gesamten Abschlussprüfung. Quelle ist die [IHK-Prüfungsstatistik](https://pes.ihk.de/) für Bankkaufleute nach der Verordnung von 2020, Land Baden-Württemberg. Der Teil-1-Wert gehört zur späteren Abschlussgruppe und wird daher keinem älteren Teil-1-Termin zugeschrieben.
- Die Zeitmessung ist freiwillig. Vergleiche jede Antwort mit deiner Lösung und trage die erreichten und möglichen Punkte ein. Die Selbstkontrolle teilt die Summe erreichter Punkte durch die Summe möglicher Punkte der bewerteten Aufgaben. Sie vergibt keine offizielle Note und keine XP.
- Eigene Dateien, Seitentext, Antworten und Punkte bleiben während der Bearbeitung im Browser. Sie landen weder im Profil noch in Backups. **Vor dem Schließen oder Neuladen die Antworten bei Bedarf als TXT sichern.** Die Datei enthält deine Antworten und Punkte, keine Kopie des Bogens. Fotos und Scans ohne Textebene bieten keine Texterkennung.
- Mit `node media/boegen/create.mjs` lassen sich die drei eigenen Übungsblätter, ihre Lesefassungen und Illustrationen aus derselben Vorlage lokal neu erzeugen. Für ein einzelnes Blatt `usd`, `valuta` oder `wiso` anhängen. Der Aufruf benötigt Chromium (`CHROMIUM` oder `/usr/bin/chromium`) und ist für den normalen Build nicht erforderlich.
- Die Archivansicht und PDF.js laden erst bei Benutzung. Die Bankly-Übungsblätter lassen sich einzeln als PDF sichern. Der Offline-Cache der App behält nur bereits abgerufene Übungsblätter zusätzlich zu den öffentlichen Programmdateien. In einer neuen Version kann zum erstmaligen Öffnen erneut eine Verbindung nötig sein. Für `npm run test:archive` zuerst `npm run build` ausführen und die lokale Vorschau wie in den Testhinweisen starten. Der Offline-Test verwendet Chromium und `openssl` mit einem nur im Arbeitsspeicher erzeugten Testzertifikat.

## Berufsschule in Baden-Württemberg

Unter „Prüfung“ simuliert der GAP-Rechner die fünf IHK-Prüfungsbereiche für Bankkaufleute. Trage ganze Punkte ein und lasse unbekannte Ergebnisse frei. Für mehrere Lücken zeigt Bankly, welche gemeinsame Punktzahl für dein Ziel ausreicht. Das ist eine mögliche Verteilung. Mit vollständigen Angaben prüft der Rechner alle vier Bestehensregeln und mögliche mündliche Ergänzungen getrennt nach Bereich. Er vergleicht ohne vorherige Rundung und verwirft die Eingaben beim Schließen. Grundlage sind [§ 15](https://www.gesetze-im-internet.de/bankkflausbv/__15.html) und [§ 16 BankkflAusbV](https://www.gesetze-im-internet.de/bankkflausbv/__16.html). Verbindlich ist der IHK-Bescheid.

Für WiSo BW gibt es acht Lektionen mit 40 Aufgaben. Der Fall zum Tarifabschluss übt die Gehaltsberechnung in zwei Stufen. Die weiteren Fälle behandeln unter anderem die Verteilung von Einkommen, den Unterschied zwischen realem BIP und Wohlstand sowie die Kosten und Risiken internationaler Arbeitsteilung. Grundlage sind die Kompetenzbereiche I bis III des Bildungsplans und für die betriebliche Mitbestimmung [§ 77 BetrVG](https://www.gesetze-im-internet.de/betrvg/__77.html) und [§ 87 BetrVG](https://www.gesetze-im-internet.de/betrvg/__87.html).

Unter „Schule“ auf dem Handy und „Klassenarbeit“ am Desktop gibt es eine gemeinsame Themenauswahl für ganz Baden-Württemberg. Die Suche findet Fachbegriffe und Lernfelder wie „LF 2“. Übergreifende Aufgaben aus beiden Prüfungsteilen stehen unter „Praxisfälle aus dem Bankalltag“. Im Lernpfad behalten sie ihre Zuordnung zu GAP 1 und GAP 2. Die Auswahl wird über die bestehenden Lektions-IDs gespeichert.

Bei „Jetzt üben“ haben Fragen Vorrang, die du im jeweiligen Thema noch nicht beantwortet hast. Mit jeder abgeschlossenen Runde aktualisiert sich der Stand über den gewählten Themen. Er zählt auch geübte Fragen aus anderen Bereichen. Die Probearbeit mischt unabhängig davon. Die Lernzettel, Rechenkarten und der Rechencoach unter „Stoff wiederholen“ richten sich nach den einzelnen gewählten Lektionen.

Mit „Arbeitsblatt erstellen“ kannst du deine Themen und die gewählte Fragenzahl ausdrucken oder über die Druckfunktion deines Browsers als PDF sichern. Blättere durch die Aufgaben oder mische sie neu. Die Lösungen stehen auf Wunsch auf eigenen Seiten. Die Bogennummer verbindet Aufgaben und Lösungen. Die Vorschau verändert weder XP noch Lernstand.

Die zehn Fälle für LF 1, 2, 3, 5, 6, 7, 9, 10, 11 und 13 sind eigene, fiktive Übungen zum Bildungsplan BW. Anregungen für Blockunterricht und englischsprachige Geschäftsdokumente geben die [Willy-Hellpach-Schule Heidelberg](https://willy-hellpach-schule.de/bildungsangebot/kaufmaennische-berufsschule-wirtschaft-verwaltung) und die [Kaufmännische Schule 1 Stuttgart](https://www.ks1-stuttgart.de/index.php/bildungsgaenge/berufsschule/finanzdienstleistungen/bank/bankkaufmann). Die Aufgaben stammen von Bankly und treffen keine Aussage über lokale Prüfungsschwerpunkte.

Für die Fälle gelten insbesondere [§ 15 BBiG](https://www.gesetze-im-internet.de/bbig_2005/__15.html), [§ 19 BBiG](https://www.gesetze-im-internet.de/bbig_2005/__19.html), [§ 551 BGB](https://www.gesetze-im-internet.de/bgb/__551.html), [§ 255 HGB](https://www.gesetze-im-internet.de/hgb/__255.html), [§ 7 EStG](https://www.gesetze-im-internet.de/estg/__7.html) und [§ 28 WEG](https://www.gesetze-im-internet.de/woeigg/__28.html).

In „Kartenmissbrauch & Phishing“ unterscheiden die Aufgaben die [Erstattung nach § 675u BGB](https://www.gesetze-im-internet.de/bgb/__675u.html), einen möglichen [Schadenersatz nach § 675v BGB](https://www.gesetze-im-internet.de/bgb/__675v.html) und den [Nachweis der Authentifizierung nach § 675w BGB](https://www.gesetze-im-internet.de/bgb/__675w.html).

In LF 3 geht es um Devisenkassakurse und die Abrechnung von Auslandszahlungen. LF 10 verbindet Zinsen und Währungsrisiken beim Vergleich endfälliger Kredite. Die Kurse und Entgelte in den Rechenfällen sind Übungswerte aus der jeweiligen Aufgabe.

Für den Rentenbeginn in LF 12 unterscheiden wir die [Regelaltersrente nach § 35 SGB VI](https://www.gesetze-im-internet.de/sgb_6/__35.html), die [Altersrente für besonders langjährig Versicherte nach § 38 SGB VI](https://www.gesetze-im-internet.de/sgb_6/__38.html) und die Regeln für den [Zugangsfaktor nach § 77 SGB VI](https://www.gesetze-im-internet.de/sgb_6/__77.html).

## Lernvideos und Aufgaben

Die violetten Stationen im Lernpfad führen direkt zu den Videos. Nach jeder gelösten Videoaufgabe kannst du mit der passenden Lektion weitermachen. Die Station bekommt einen Haken. Das Video ist freiwillig und lässt die Lektionswertung unverändert. Unter „Üben“ kannst du die Videos nach Thema oder Lernfeld durchsuchen und nach GAP 1, GAP 2, BW oder offenen Aufgaben filtern. Die Schule zeigt nur passende Videos zu den ausgewählten Themen. Aus einer verknüpften Lektion heraus kannst du das Video öffnen und anschließend in dieselbe Lektion zurückkehren. Die Zuordnungen in `src/films.json` decken 58 der 169 Lektionen ab, darunter die acht Praxisfälle in den Bereichen A und B sowie drei WiSo-Lektionen. Einzelne Videos passen zu mehreren Lektionen. Mit `node media/coverage.mjs` erhältst du die Liste der noch offenen Themen.

Im Video zu „Baufortschritt und Abrufkosten“ (LF 9) zeigen fünf Bausteine, auf welchen Betrag nach einem zweiten Abruf noch Bereitstellungszinsen anfallen. Die Aufgabe zum Nachrechnen nutzt einen anderen Monatszins und andere Beträge.

Untertitel erscheinen direkt unter dem Bild. Die Zeile bleibt beim Satzwechsel gleich hoch. Beim Vollbild übernimmt der Browser den deutschen WebVTT-Track. Mit den Bedienelementen lassen sich die letzten fünf Sekunden wiederholen, die Untertitel abschalten und das Tempo von 0,75× bis 2× einstellen. Falls das Video unterwegs nicht lädt, bleiben Kurztext und Aufgabe verfügbar.

Beträge können mit Komma oder Dezimalpunkt eingegeben werden. Für falsche Ergebnisse gibt es Hinweise zum Rechenweg. Die erste selbstständige Lösung bringt 10 XP. Wer die Lösung einblendet, kann im selben Durchgang ohne XP weiterüben. Der Fortschritt wird in der Lernstandsicherung mitgeführt.

## Neue Themen, XP und Saisonpass

Unter „Lernfelder“ zeigt „Neu“ die 47 zuletzt ergänzten Lektionen. In „Üben“ führen acht Schaltflächen zur Übersicht und den einzelnen Übungsarten. Für Themen, Rechnen und Mix lassen sich bis zu 20 Fragen auswählen. „Neue Fragen bevorzugen“ zieht zuerst Fragen, zu denen noch keine Antwort im Lernstand steht. Leer abgegebene Prüfungsfragen bleiben dadurch neu und sind zusätzlich im Fehlerheft zu finden. Falsch beantwortete Fragen zählen als geübt. Innerhalb einer Runde wechseln sich Lernfelder oder bei nur einem Lernfeld die Lektionen ab. Die Auswahl bleibt beim Wechsel zwischen Übungsarten und nach der Rückkehr aus einer Runde erhalten.

Die Videodateien werden erst beim Öffnen des jeweiligen Films geladen. Die [Produktionshinweise](media/README.md) beschreiben die eigene Animation und die synthetische Stimme.

Die XP oben öffnen den Saisonpass. Die Saisonpunkte ergeben sich aus den im jeweiligen Kalendermonat verdienten XP und fünf Bonuspunkten für jeden Lerntag, auf den am Vortag ebenfalls eine Lernaktivität entfiel. Die erste Stufe ist mit 20 Punkten erreicht. Weitere Stufen folgen bei 60, 120, 200, 300 und 450 Punkten. Ein Monatswechsel oder eine Pause löscht keine verdienten Extras. Frühere Monate lassen sich auf der Passseite auswählen. Die lokale Sicherung enthält den XP-Verlauf und die angelegten Extras. Auch Sicherungen aus Version 1 können geladen werden.

Die Missionen belohnen 50 XP an einem Tag, drei Lerntage und fünf Tage mit je mindestens 20 XP. Die Vorschau zeigt gesperrte und verdiente Extras. Für die Sternenspur und den Sternenregen gibt es eigene Plätze, die sich mit Profilbild, Titel und Lernpfadmotiv kombinieren lassen. Ab der zweiten Stufe öffnet sich Finos Monatsfall. Vier Falltypen wechseln sich mit unterschiedlichen Beträgen ab. Jede Monatsakte bringt einmalig 15 XP. Abgeschlossene Fälle sind in der Sicherung enthalten.

## Auffrischen und Fortsetzen

Im Kurztest, der Probeprüfung und der Probearbeit kannst du Fragen überspringen, markieren und über die Fragenübersicht erneut öffnen. Die Übersicht zeigt nur den Bearbeitungsstand. Bei offenen Fragen erfordert die vorzeitige Abgabe eine Bestätigung. Nach Ablauf der Frist zählen alle bis dahin gewählten Antworten, auch bei Lücken in der Mitte. Offene Fragen werden als falsch gewertet.

Mit „Später fortsetzen“ kommst du zum gespeicherten Zwischenstand auf der Startseite. Es gibt je Profil und Browser einen Platz dafür. Sobald du in einer anderen Runde eine Antwort auswählst oder eine Frage markierst, ersetzt diese Runde den alten Zwischenstand. Die Prüfungszeit läuft auch auf der Startseite weiter.

Jede beantwortete Quizfrage bekommt einen Termin (`memo` im Lernstand, `src/memory.js`). Wer sie an ihrem Tag noch weiß, sieht sie nach 1, 3, 7, 14, 30, 60 und 120 Tagen wieder. Eine falsche Antwort setzt sie auf den nächsten Tag zurück. Mehrfaches Üben am selben Tag verschiebt nichts. Offene Fehler und fällige Fragen stehen zusammen auf der Startseite und oben unter „Üben“, höchstens zehn je Runde. Die Statistik zeigt, wie viele Fragen frisch, gefestigt oder sicher sind.

Handys beenden Web-Apps im Hintergrund. `src/round.js` hält deshalb die laufende Runde unter `bankly.runde:<Konto>` fest, getrennt vom Lernstand. Beim nächsten Öffnen steht sie bis zu 36 Stunden lang auf der Startseite. Bei Kurztests und Probeprüfungen läuft die Zeit weiter. Ist sie abgelaufen, öffnet die Karte die Auswertung. Ein bewusster Abbruch verwirft die Runde.

Ein Abbruch in einem älteren Tab löscht nur dessen eigene Runde. Gegen doppelte Wertungen behält der Browser pro Profil die zuletzt gewertete Runden-ID und für das Zeitfenster zum Fortsetzen auch die vorigen IDs mit Zeitstempel. Beim nächsten Abschluss entfernt er abgelaufene Einträge. Dieser lokale Verlauf enthält keine Antworten.

## Fino Run

„Ohne Zeitdruck üben“ öffnet nach dem Lauf die verpassten Tore dieser Runde. Unter „Üben → Spiele → Verpasste Tore üben“ stehen auch offene Fragen aus früheren Läufen beider Prüfungsteile bereit. Pro Runde gibt es bis zu fünf verschiedene Tore. Jede Korrektur zählt sofort als erster von drei Treffern. Fehler bleiben zur Wiederholung offen. Das Training gibt keine XP, Münzen oder Rekorde und lädt die 3D-Engine nicht.

Fino Run wird dauerhaft frei, sobald du in einem Monat Stufe 2 im Saisonpass erreichst (60 Saisonpunkte einschließlich Serienbonus). Auch frühere Monate und bereits gespielte Läufe zählen für den Zugang. Bis dahin führt die Spielkarte zum Pass, wo du direkt mit fünf Fragen Punkte sammeln kannst. Die anderen Lernspiele bleiben von Anfang an verfügbar.

Im Saisonpass lassen sich Freischaltungen gleich nach einer Runde anlegen. Fino trägt sein Outfit auf der Startseite und im Lernpfad. Die saisonalen Outfits lassen sich mit der Krone und der goldenen Karte des Meisterfuchses kombinieren. Die Himmelskulissen ergänzen die Stadt um Ballons oder Polarlichter. Unter „Sammlung“ kannst du Extras aus verschiedenen Monaten kombinieren.

Für Stufe 4 und 6 eines Monats kannst du einmalig 800 bzw. 1.700 Spielmünzen abholen, auch rückwirkend. Die Sammlung zeigt das Guthaben und öffnet direkt den Kleiderschrank von Fino Run. Die Sicherung speichert die abgeholten Stufen unter `runner.bonuses`. Ausgaben geben sie nicht erneut frei. Münzen bringen keine XP und verändern weder Rekorde noch Prüfungsergebnisse.

Die Fragen sollen knifflig sein, aber im Laufen lösbar: Verstehen statt Rechnen. Kleine Rechnungen tragen in `src/blitz.json` das Feld `calc`. Pro Lauf kommen höchstens zwei Fragen mit Rechnung oder Prozent, nie hintereinander (`src/run-deck.js`).

Fino läuft auf drei Spuren und muss durch das Tor mit der richtigen Antwort. Eine Runde hat 18 verschiedene Torfragen. Ohne Sprints brauchst du im normalen Tempo etwa sechs Minuten. Gesteuert wird mit Wischen, Tippen oder den Pfeiltasten. Während eine Frage offen ist, lässt eine Wischbewegung nach oben Fino zum Tor sprinten. Nach einer falschen Antwort hält das Spiel an und erklärt die Lösung. Sind alle Herzen weg, bringt eine zusätzliche, nur dafür reservierte Frage Fino einmal pro Runde zurück. Jedes richtige Tor bringt 1 XP, das Ziel weitere 3 XP. So sind bis zu 21 XP pro Runde möglich. Münzen lassen sich im Kleiderschrank ausgeben und haben keinen Einfluss auf XP oder Saisonpass.

Der Lernstand merkt sich die letzten 57 tatsächlich angezeigten Fragen, einschließlich der zweiten Chance. Beim gemischten Training in GAP 1 oder GAP 2 pausieren diese Fragen für bis zu drei volle Runden. Wer nur ein Lernfeld oder WiSo BW übt, hat einen kleineren Vorrat. Dort pausieren mindestens die letzten 19 Fragen, auch wenn ein Lauf früh endet. Varianten mit derselben richtigen Antwort aus derselben Lektion zählen dabei als eine Frage. Das gilt auch für eng verwandte Aufgaben, die dieselbe Regel aus der anderen Richtung abfragen. Die zweite Chance und ein Wechsel des Lernfelds berücksichtigen diese Varianten ebenfalls. Frühere Fehler bekommen nach dieser Pause Vorrang.

Fino startet morgens im Schwarzwald und erreicht Stuttgart nach dem Regen. Über die Brücke geht es nach Heidelberg ans Neckarufer und dann am Karlsruher Schloss vorbei. Nach dem Sonnenuntergang in Ulm endet der Lauf am Bodensee. Jeder Ort hat drei Tore.

Die gemeinsame Route steht in `src/run-route.js`, die Spielregeln in `src/run-course.js`, die Oberfläche in `src/run.jsx`. `src/run-scene.js` setzt das Bild zusammen und führt die Kamera. Die Teile des Bildes liegen in eigenen Dateien:

- `run-look.js` Licht, Farben und Wetter je Etappe, `run-surface.js` gemeinsames Material mit Himmelslicht, Dunst und Laternen
- `run-stuff.js` Oberflächenbilder für Putz, Lack, Metall, Holz und Stein, `run-mirror.js` Spiegelbild der Straße, beides rechnet der Grafikchip beim Start aus, `run-bake.js` das Werkzeug dafür
- `run-sky.js`, `run-clouds.js`, `run-far.js` Himmel, räumliche Wolken, Berge, Ballone und Vögel
- `run-horizon.js` Burg, Dörfer, Viadukt mit Dampfzug und Luftschiff vor den Bergen
- `run-landmarks.js` Heidelberger Brückentor, Schloss und Neckarufer sowie die Karlsruher Pyramide und das Schloss
- `run-passage.js`, `run-mist.js` Tunnel, Talbrücke und Stadttor zwischen den Etappen, Wolkenmeer von oben
- `run-ground.js`, `run-water.js` Pflaster mit Tiefe, Pfützen, Spiegelbild und Bodensee, `run-fish.js` springende Fische
- `run-nature.js`, `run-plants.js`, `run-grass.js` Bäume, Büsche und Wiesen im Wind
- `run-town.js`, `run-window.js`, `run-glow.js` Häuser, Zimmer hinter den Fenstern, Lampen
- `run-row.js`, `run-sight.js` Auf „Einfach“ und „Mittel“ überspringt die Kamera ganz ausgeblendete Häuser und Pflanzen sowie solche außerhalb des Blickfelds. Ihre Schatten bleiben erhalten.
- `run-track.js`, `run-gates.js` Hindernisse, Münzen, Bank und Antworttore, `run-portal.js` die Orte in den Toren, `run-coin.js` das Gold der Münzen
- `run-break.js` Hindernisse zerbrechen in Teile mit Schwerkraft
- `run-life.js` lädt die Straßenmöbel nach, ab Stufe 2. Bewohner und Tiere gibt es bewusst nicht mehr, sie kosteten nur Leistung
- `run-props.js` Cafés, Marktstände, Uhren mit echter Zeit, Fahnen und Wäsche
- `run-rig.js` Knochen für viele bewegte Teile in einem Zeichenaufruf
- `run-fino.js`, `run-fur.js` Bewegung, Fell und Kleidung, `run-locks.js` einzelne Haarbüschel, `run-moves.js` Kunststücke und Tanz, `run-steps.js` Fußspuren, `run-trace.js` Wellen und Wind um Fino
- `run-shield.js` die Glaskugel der Einlagensicherung, `run-glass.js` Lichtbrechung, `run-jewel.js` die Bonus-Schmuckstücke
- `run-effects.js`, `run-particles.js`, `run-weather.js` Partikel, Lichtspur, Feuerwerk, Regen, Blätter und Glühwürmchen
- `run-post.js` Leuchten, Lichtstrahlen, Kontaktschatten, Tiefenunschärfe und Farbwirkung
- `run-light-view.js` Weg vom Bildpunkt zurück zum Ort in der Welt, für alle Lichtschritte
- `run-light-sun.js` Sonne mit zwei Schattenbildern und weichen Rändern
- `run-light.js` indirektes Licht mit Farbe und Berührungsschatten
- `run-light-air.js` Lichtbahnen im Dunst und Höfe um die Laternen
- `run-light-still.js` ruhige Kanten über die Zeit, Bewegungsunschärfe im Sprint
- `run-light-eye.js` Auge, das sich an hell und dunkel gewöhnt, Staub auf der Linse

Beim Öffnen von „Fino Run“ lädt Bankly den Spielcode und die vier Startmodelle parallel. Wer „Üben“ für andere Lernformen öffnet, spart sich diesen Download. Zuerst werden die im Spielmenü sichtbaren Shader übersetzt. Die übrigen folgen im Hintergrund (`run-warm.js`). Wer vorher auf „Loslaufen“ tippt, startet automatisch, sobald alles bereit ist.

Im Modus „Auto“ wählt `run-tune.js` eine der vier Grafikstufen anhand des Grafikchips und der gemessenen Bildrate. Bei anhaltend niedriger Bildrate senkt die App zuerst die Stufe und auf „Einfach“ bei Bedarf die 3D-Auflösung. Text und Bedienung bleiben in voller Auflösung. Die App merkt sich die gemessene Stufe eine Woche lang unter `bankly.fino`. In der Pause und in den Einstellungen der App lässt sich die Grafik auch fest einstellen, in der Pause stehen darunter Stufe, Bildpunkte, Bilder je Sekunde und Grafikchip. Mit reduzierter Bewegung entfallen Wackeln, Zoom, Zeitlupe und Blitze, und es fliegt weniger Konfetti. Die Fragen liegen in `src/blitz.json`. Jeder Eintrag nennt eine feste `id`, das Lernfeld, die passende Lektion und Frage, richtige Antwort, zwei falsche Antworten und Erklärung. Fragen haben höchstens 74, Antworten höchstens 27 Zeichen. Lange Wörter brauchen weiche Trennzeichen, damit sie auf die Schilder passen. `test-run.js` prüft das und spielt 30 zufällige Strecken durch. Die weiteren Modelle entstehen aus den Skripten in `media/3d`, siehe [Produktionshinweise](media/README.md).

Auf hochauflösenden Handys zeichnet „Einfach“ mit bis zu 2 und „Mittel“ mit bis zu 2,25 Bildpunkten pro CSS-Pixel und Achse. Die Obergrenzen liegen bei 1,4 bzw. 1,9 Millionen Bildpunkten. Die beiden fest gewählten Stufen reduzieren die Auflösung erst bei anhaltend weniger als 25 Bildern pro Sekunde. Nach mehreren stabilen Messungen nahe 60 Bildern pro Sekunde kehrt die Schärfe zwischen den Fragen stufenweise zurück. Die gewählten Effekte und die gespeicherte Stufe bleiben erhalten.

Beim Build erhält jede Datei aus `public/lauf` eine eigene Versionskennung aus ihrem Inhalt. Nach dem ersten Laden kann die installierte Web-App unveränderte 3D-Modelle und Texturen direkt aus dem lokalen Speicher verwenden. Ein neues Modell löst nur für diese Datei einen erneuten Abruf aus.

## Konto und Lernstand

Unter „Einstellungen“ stehen nach Aktivierung von Netlify Identity E-Mail und die freigeschalteten Anbieter zur Verfügung. Beim ersten Anmelden startet ein separates lokales Kontoprofil. Mit „Gastfortschritt übernehmen“ lässt sich der bisherige Stand in dieses Profil kopieren. Der Gaststand bleibt erhalten. Das lokale Kontoprofil bleibt auch nach dem Abmelden im Browser gespeichert. Für gemeinsam genutzte Geräte ist vor dem Abmelden ein lokaler Reset des Kontoprofils sinnvoll.

Wer angemeldet ist, bleibt es, bis er sich abmeldet oder der Server die Sitzung beendet. Das SDK bindet die Sitzung an ein Cookie, das Handys beim Schließen der App löschen, und verwirft sie bei jedem Netzfehler. `src/keep-login.js` hebt deshalb eine Kopie unter `bankly.sitzung` auf und erneuert sie bei Bedarf.

Nach dem Anmelden mit Google gleicht Bankly das Kontoprofil automatisch über die Funktion `abgleich` ab. Wer schon angemeldet war und lokal gelernt hat, wählt zunächst „Abgleich aktivieren“. In den Kontoeinstellungen lässt sich der Abgleich auf diesem Gerät pausieren oder der synchronisierte Lernstand für alle Geräte löschen. Auch bei einer lokalen Wiederherstellung oder einem Reset pausiert der Abgleich. Angefangene Runden, Animation, Ton, Grafik und Farbschema bleiben auf dem jeweiligen Gerät.

Bankly lädt bei der Anmeldung, beim Zurückkehren in die App und nach einer Netzunterbrechung den aktuellen Stand. Bei geöffneter App wird die Version zusätzlich etwa alle zwei Minuten geprüft. Neue Ergebnisse werden zeitnah gespeichert. Eine laufende Übung bleibt bei eingehenden Änderungen ungestört. Das letzte gemeinsame Profil und ausstehende Bestätigungen liegen pro Konto unter `bankly.abgleich.v1:<id>`. Nach parallelem Offline-Lernen werden seit dem gemeinsamen Stand hinzugekommene Ergebnisse zusammengeführt. Bei zwei älteren Kopien ohne gemeinsamen Ausgangspunkt gilt je Tag der höhere XP-Wert, um vorhandene Punkte nicht doppelt zu zählen. Gastdaten gehen nur nach ausdrücklicher Übernahme ins Konto.

Für erstmals gelöste Videoaufgaben, Profi-Fälle und Monatsfälle merkt sich Bankly den Vergabetag der XP. Lösen zwei Geräte dieselbe Aufgabe offline, gleicht Bankly doppelte Gutschriften nach Möglichkeit am betreffenden Tag aus. Eingelöste Saisonboni bleiben erhalten, auch wenn dadurch eine doppelte Gutschrift ausnahmsweise bestehen bleibt. Ältere Sicherungen bleiben lesbar. Ohne Datumsangabe kann die App den genauen Vergabetag nur aus den Änderungen seit dem letzten gemeinsamen Stand abschätzen.

„Im Konto sichern“ legt unabhängig vom automatischen Abgleich eine manuelle Kopie inklusive Einstellungen über die Funktion `lernstand` an. „Vom Konto laden“ stellt diese Kopie nach Bestätigung lokal wieder her. Auch bei Anmeldung per E-Mail und Passwort ist die manuelle Sicherung verfügbar. Beide Funktionen verwenden getrennte, kontobezogene Speicher und schützen neuere Versionen vor dem Überschreiben. Beim Löschen bleibt nur ein leerer Versionsmarker. Die lokalen Daten, die jeweils andere Kopie und das Konto bleiben erhalten.

## Auf dem Handy

In Safari auf dem iPhone über „Teilen“ und „Zum Home-Bildschirm“ hinzufügen. In Chrome auf Android „Zum Startbildschirm hinzufügen“ wählen. Das Webmanifest liefert PNGs mit 192 und 512 Pixeln, Safari bekommt ein Apple-Touch-Icon mit 180 Pixeln. Bei älteren Verknüpfungen kann das alte Symbol zwischengespeichert sein. Vor dem erneuten Hinzufügen in den Einstellungen den Lernstand als JSON-Datei sichern. Die installierte App kann einen eigenen Speicher verwenden. Das Laden einer Sicherung ersetzt nach Bestätigung den dortigen Lernstand. Die Datei enthält auch Einstellungen und gegebenenfalls das Prüfungsdatum.

Der automatische Dunkelmodus folgt der Geräteeinstellung. Unter „Darstellung“ lässt sich das Farbschema fest einstellen. Nach dem ersten Besuch startet Bankly auch ohne Internetverbindung (`public/sw.js`, angemeldet in `src/offline.js`, nur unter HTTPS). Lektionen, Tests, Karten und die kleinen Spiele funktionieren dann vollständig, „Fino Run“ nur nach einem früheren Lauf auf dem Gerät. Einzelne Lernvideos lassen sich unter „Offline speichern“ mit Ton, Untertiteln und Titelbild auf diesem Gerät sichern. Du findest sie unter „Üben“ → „Lernvideos“ im Filter „Offline“. Auch ohne gespeichertes Video bleiben der Text und die Aufgabe nutzbar. Die Kopien sind unabhängig vom Konto und vom Lernstand. Das Papierkorb-Symbol entfernt die Kopie auf diesem Gerät. Die gelöste Aufgabe und die XP bleiben erhalten. Beim Löschen der Websitedaten oder bei Speicherknappheit kann der Browser die Kopien entfernen. Für neue Downloads und den Kontoabgleich braucht Bankly eine Verbindung.

Bei einem Update prüft Bankly, ob alle Startdateien der neuen Version vorliegen. Fällt währenddessen die Verbindung aus oder dauert der Abruf länger als 1,5 Sekunden, startet die letzte vollständig gespeicherte Version. Die neue steht nach erfolgreicher Aktualisierung beim nächsten Öffnen bereit. Dateien unter `/assets` tragen ihren Inhalt im Namen. Der Service Worker verwaltet nur den Speicher `bankly-1`. Beim Abschalten der Offline-Funktion muss eine `sw.js` diesen eigenen Cache leeren und `registration.unregister()` aufrufen.

## Lokal starten

Mit Node.js 24 und npm im Projektordner ausführen.

```sh
npm ci
npm run dev
```

Öffne die von Vite ausgegebene lokale Adresse. Für eine Produktionsvorschau und den Browser-Test zuerst den Server starten.

```sh
npm run build
npm run preview -- --port 3000 --strictPort
```

In einem zweiten Terminal im Projektordner `npm test` ausführen. Die Tests verwenden Playwright mit installiertem Chromium. Über `CHROMIUM` kann der Pfad zur ausführbaren Datei übergeben werden. `APP_URL` überschreibt die Standardadresse `http://127.0.0.1:3000`. Der Test verwendet ein isoliertes Browserprofil.

Für einen begrenzten lokalen Lasttest mit dem gebauten Stand läuft die Vorschau auf Port 3000. Im zweiten Terminal startet `npm run test:load` den Test. Bis zu acht getrennte mobile Chromium-Sitzungen öffnen die Startseite und prüfen eine Antwort. Parallelzugriffe auf den Kontoabgleich durch bis zu 50 Testkonten werden separat mit der echten Funktion und einem Speicher im Arbeitsspeicher simuliert. Die Zeiten hängen vom Testrechner ab. Sie messen keine Kapazitätsgrenze von Netlify. `LOCAL_APP_URL` akzeptiert ausschließlich lokales HTTP auf localhost oder 127.0.0.1.

## Bereitstellung

Die Netlify-Konfiguration steht in `netlify.toml`. Der Build erzeugt statische Dateien in `dist`. Die geschützte Sicherung benötigt zusätzlich die moderne Function in `netlify/functions` und Netlify Blobs. Bei einem manuellen Deploy nach dem Build `netlify deploy --prod --dir dist --functions netlify/functions --no-build` verwenden. Die Projektverknüpfung bleibt aus Git ausgeschlossen. Es werden keine Schlüssel im Frontend benötigt.

Im Identity-Dashboard die Registrierung öffnen, E-Mail-Bestätigung aktiv lassen und Google bei den externen Anbietern einschalten. Das SDK liest die aktivierten Optionen. Bei rein statischem Hosting bleibt der Gastmodus verfügbar. Die Kontotests verwenden lokal simulierte Antworten und erstellen keine echten Konten. `LOCAL_APP_URL` kann für diese Tests auf einen anderen lokalen Port zeigen.

## Ausblick

Apple-Anmeldung und die Löschung des gesamten Kontos in der App sind vor einer iOS-Freigabe zu prüfen. Aktuell gibt es weder Werbung noch Bezahlfunktionen. Bei einer späteren Aufteilung in eine kostenlose und eine werbefreie kostenpflichtige Version müssen Berechtigungen serverseitig geprüft werden. Der lokal änderbare Lernstand eignet sich dafür nicht. Jugendschutz, Einwilligungen und Store-Vorgaben vor der Einführung prüfen.

## Inhalte pflegen

Die Lernfelder stehen in `src/early.json` und `src/late.json`, die regionalen Ergänzungen in `src/bw.json`. Die Vertiefungen in `src/extra1.json`, `src/extra2.json`, `src/extraBW.json`, `src/praxis.json` und `src/mehr.json` werden je Lernfeld angehängt. In den regionalen Fällen für GAP 2 regelt `examField` die Zuordnung zum richtigen Kurztest. Die erste Antwort je Datensatz ist korrekt. Die App mischt die angezeigte Reihenfolge. Jede Lektion hat eine feste `id` aus Lernfeld und laufender Nummer, zum Beispiel `4-12`. Neue Lektionen bekommen die nächste freie Nummer ihres Lernfelds und können in jeder Datei stehen. Vergebene IDs nie ändern oder wiederverwenden, da der gespeicherte Fortschritt darauf verweist. Fragen werden innerhalb einer Lektion nach Position gezählt und deshalb nicht umsortiert. `test-robust.js` prüft die IDs. Die Karteikarten stehen in `src/cards.js`, die Prüfungsszenarien in `src/exam.jsx`.

## Quellen und Grenzen

Grundlage sind der [Bildungsplan Baden-Württemberg](https://www.bildungsplaene-bw.de/site/bildungsplan-rebrush2024/get/documents_E-1823773991/lsbw/Bildungsplaene-BERS/MediaCenter/bs/bs_berufsbez/BS-Bankkaufleute-19-12-13.pdf) und die [Bankkaufleuteausbildungsverordnung](https://www.gesetze-im-internet.de/bankkflausbv/). „Hilfe & Quellen“ verweist auf weitere Quellen, darunter die [IHK Region Stuttgart](https://www.ihk.de/stuttgart/fuer-azubis/pruefungen/tipps-pruefungsvorbereitung2-1348454) und öffentliche Aktualisierungen des GRIPS-Verlags zu früheren Prüfungen. Die App enthält keine amtlichen Originalaufgaben. Sie deckt die Lernfelder auf Themenebene ab. Für den konkreten Prüfungsjahrgang sind aktuelle IHK- und Schulvorgaben maßgeblich. Eine fachliche Abnahme durch eine Prüfungskommission ist nicht erfolgt.

Für die Vereinslastschriften in LF 3 gelten die Vorgaben zur Vorabinformation im [SEPA Core Direct Debit Rulebook, Abschnitt 4.3](https://www.europeanpaymentscouncil.eu/document-library/rulebooks/2025-sepa-direct-debit-core-rulebook-version-1-2). Für die Fälle in LF 2 und 4 sind die [Zusammenrechnung](https://www.gesetze-im-internet.de/einsig/__7.html), die [Deckungssumme](https://www.gesetze-im-internet.de/einsig/__8.html) und die [Entschädigungsfrist](https://www.gesetze-im-internet.de/einsig/__14.html) maßgeblich. Die 2.000-€-Grenze in [§ 21 Abs. 4 RechKredV](https://www.gesetze-im-internet.de/rechkredv/__21.html) betrifft den Bilanzausweis. Die jeweilige Sparvereinbarung regelt, wie viel sich ohne Kündigung abheben lässt.

Lernzettel, Rechenfälle und das Zuordnungsspiel verwenden `src/guides.js`, `src/challenge.js` und `src/vault-data.js`. Die [Checkliste für die Store-Vorbereitung](RECHTE.md) beschreibt den Prüfstand zu Rechten und Namenswahl.

Die Schrift Nunito wird lokal eingebunden. Die zugehörige Lizenz liegt in `public/Nunito-LICENSE.txt`. Die Illustrationen von Fuchs und Bankgebäude wurden für die App mit KI erstellt.
