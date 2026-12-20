# Bankly

Deutschsprachige Web-App für die gestreckte Abschlussprüfung der Bankkaufleute in Baden-Württemberg. Die Anwendung läuft ohne Konto und speichert den Lernstand ausschließlich im lokalen Browser-Speicher der jeweiligen Webadresse.

## Inhalt

- Lernpfade für GAP 1 und GAP 2 mit allen 13 Lernfeldern, ergänzenden WiSo-Kompetenzbereichen und BW-Fällen
- 65 Lektionen mit 325 eigenen Auswahlfragen, Erklärungen und Rechenwegen
- 62 durchsuchbare Karteikarten mit Wiederholung unsicherer Begriffe
- Kurztests, sechs offene Übungsfälle und fünf Szenarien zur Gesprächssimulation
- Tagesziele, XP, Lernserie, Fehlertraining und Prüfungs-Countdown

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

Die Lernfelder stehen in `src/early.json` und `src/late.json`, die regionalen Ergänzungen in `src/bw.json`. Die erste Antwort je Datensatz ist korrekt. Die App mischt die angezeigte Reihenfolge. Bestehende Einträge möglichst nicht umsortieren, da Fortschrittsdaten die Positionsnummern enthalten. Die Karteikarten stehen in `src/cards.js`, die Prüfungsszenarien in `src/exam.jsx`.

## Quellen und Grenzen

Grundlage sind der [Bildungsplan Baden-Württemberg](https://www.bildungsplaene-bw.de/site/bildungsplan-rebrush2024/get/documents_E-1823773991/lsbw/Bildungsplaene-BERS/MediaCenter/bs/bs_berufsbez/BS-Bankkaufleute-19-12-13.pdf) und die [Bankkaufleuteausbildungsverordnung](https://www.gesetze-im-internet.de/bankkflausbv/). „Hilfe & Quellen“ verweist auf weitere Quellen, darunter die [IHK Region Stuttgart](https://www.ihk.de/stuttgart/fuer-azubis/pruefungen/tipps-pruefungsvorbereitung2-1348454) und öffentliche Aktualisierungen des GRIPS-Verlags zu früheren Prüfungen. Die App enthält keine amtlichen Originalaufgaben. Sie deckt die Lernfelder auf Themenebene ab. Für den konkreten Prüfungsjahrgang sind aktuelle IHK- und Schulvorgaben maßgeblich. Eine fachliche Abnahme durch eine Prüfungskommission ist nicht erfolgt.

Die Schrift Nunito wird lokal eingebunden. Die zugehörige Lizenz liegt in `public/Nunito-LICENSE.txt`. Die Illustrationen von Fuchs und Bankgebäude wurden für die App mit KI erstellt.
