# Bankly

Deutschsprachige Web-App für die Berufsschule und die gestreckte Abschlussprüfung der Bankkaufleute in Baden-Württemberg. Die Anwendung läuft ohne Konto und speichert den Lernstand ausschließlich im lokalen Browser-Speicher der jeweiligen Webadresse.

## Inhalt

- Lernpfade für GAP 1 und GAP 2 mit allen 13 Lernfeldern, ergänzenden WiSo-Kompetenzbereichen und BW-Fällen
- 120 Lektionen mit 600 eigenen Auswahlfragen, Erklärungen und Rechenwegen
- Klassenarbeiten aus frei kombinierbaren Schulthemen, mit Merksätzen, Übungen, Probearbeiten und Ergebnissen je Thema
- 13 Lernzettel mit Lösungsbeispielen und 13 Profi-Fälle mit freier Zahleneingabe
- Tresor-Challenge für beide Prüfungsteile mit 48 Begriffspaaren und Rechenaufgaben
- Beleg-Detektiv mit variablen Abrechnungen und Ablauf-Puzzle mit zwölf fachlichen Abläufen
- Zwei animierte Lernvideos mit deutscher KI-Stimme, Untertiteln, Kurztext und Transferaufgabe
- Fino mit optionaler Einführung und abschaltbaren Lerntipps
- Kostenloser monatlicher Saisonpass mit sechs dauerhaften Extras pro Saison
- 62 durchsuchbare Karteikarten mit Wiederholung unsicherer Begriffe
- Kurztests, sechs offene Übungsfälle und fünf Szenarien zur Gesprächssimulation
- Tagesziele, XP, Lernserie, Fehlertraining und Prüfungs-Countdown

## Neue Themen, XP und Saisonpass

Unter „Lernfelder“ zeigt „Neu“ die 20 zusätzlichen Lektionen. „Üben“ enthält die Spiele und Videos. Die Videodateien werden erst beim Öffnen des jeweiligen Films geladen. Die [Produktionshinweise](media/README.md) beschreiben die eigene Animation und die synthetische Stimme.

Die XP oben öffnen den Saisonpass. Die Saisonpunkte ergeben sich aus den im jeweiligen Kalendermonat verdienten XP und fünf Bonuspunkten für jeden Lerntag, auf den am Vortag ebenfalls eine Lernaktivität entfiel. Die erste Stufe ist mit 20 Punkten erreicht. Weitere Stufen folgen bei 60, 120, 200, 300 und 450 Punkten. Ein Monatswechsel oder eine Pause löscht keine verdienten Extras. Frühere Monate lassen sich auf der Passseite auswählen. Die lokale Sicherung enthält den XP-Verlauf und die angelegten Extras. Auch Sicherungen aus Version 1 können geladen werden.

## Auf dem Handy

In Safari auf dem iPhone über „Teilen“ und „Zum Home-Bildschirm“ hinzufügen. In Chrome auf Android „Zum Startbildschirm hinzufügen“ wählen. Das Webmanifest liefert PNGs mit 192 und 512 Pixeln, Safari bekommt ein Apple-Touch-Icon mit 180 Pixeln. Bei älteren Verknüpfungen kann das alte Symbol zwischengespeichert sein. Vor dem erneuten Hinzufügen in den Einstellungen den Lernstand als JSON-Datei sichern. Die installierte App kann einen eigenen Speicher verwenden. Das Laden einer Sicherung ersetzt nach Bestätigung den dortigen Lernstand. Die Datei enthält auch Einstellungen und gegebenenfalls das Prüfungsdatum.

Der automatische Dunkelmodus folgt der Geräteeinstellung. Unter „Darstellung“ lässt sich das Farbschema fest einstellen. Die App benötigt beim Laden eine Internetverbindung.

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

## Bereitstellung

Die Netlify-Konfiguration steht in `netlify.toml`. Der Build erzeugt statische Dateien in `dist`. Bei einem manuellen Upload nur diesen Ordner veröffentlichen. Die lokale Netlify-Projektverknüpfung bleibt aus Git ausgeschlossen. Für die App sind keine API-Schlüssel erforderlich.

## Inhalte pflegen

Die Lernfelder stehen in `src/early.json` und `src/late.json`, die regionalen Ergänzungen in `src/bw.json`. Die Vertiefungen in `src/extra1.json`, `src/extra2.json`, `src/extraBW.json` und `src/praxis.json` werden je Lernfeld angehängt. In den regionalen Fällen für GAP 2 regelt `examField` die Zuordnung zum richtigen Kurztest. Die erste Antwort je Datensatz ist korrekt. Die App mischt die angezeigte Reihenfolge. Bestehende Einträge möglichst nicht umsortieren, da Fortschrittsdaten die Positionsnummern enthalten. Die Karteikarten stehen in `src/cards.js`, die Prüfungsszenarien in `src/exam.jsx`.

## Quellen und Grenzen

Grundlage sind der [Bildungsplan Baden-Württemberg](https://www.bildungsplaene-bw.de/site/bildungsplan-rebrush2024/get/documents_E-1823773991/lsbw/Bildungsplaene-BERS/MediaCenter/bs/bs_berufsbez/BS-Bankkaufleute-19-12-13.pdf) und die [Bankkaufleuteausbildungsverordnung](https://www.gesetze-im-internet.de/bankkflausbv/). „Hilfe & Quellen“ verweist auf weitere Quellen, darunter die [IHK Region Stuttgart](https://www.ihk.de/stuttgart/fuer-azubis/pruefungen/tipps-pruefungsvorbereitung2-1348454) und öffentliche Aktualisierungen des GRIPS-Verlags zu früheren Prüfungen. Die App enthält keine amtlichen Originalaufgaben. Sie deckt die Lernfelder auf Themenebene ab. Für den konkreten Prüfungsjahrgang sind aktuelle IHK- und Schulvorgaben maßgeblich. Eine fachliche Abnahme durch eine Prüfungskommission ist nicht erfolgt.

Lernzettel, Rechenfälle und das Zuordnungsspiel verwenden `src/guides.js`, `src/challenge.js` und `src/vault-data.js`. Die [Checkliste für die Store-Vorbereitung](RECHTE.md) beschreibt den Prüfstand zu Rechten und Namenswahl.

Die Schrift Nunito wird lokal eingebunden. Die zugehörige Lizenz liegt in `public/Nunito-LICENSE.txt`. Die Illustrationen von Fuchs und Bankgebäude wurden für die App mit KI erstellt.
