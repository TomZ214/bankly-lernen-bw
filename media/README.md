# Lernvideos produzieren

Die fertigen Videos, Vorschaubilder und WebVTT-Untertitel liegen in `public/filme`. Für den normalen Web-Build werden weder Sprachmodell noch FFmpeg benötigt. Sie dienen nur der optionalen Neuproduktion.

Die Texte zu Zinsen und Tilgung stehen in `voices.py`. Für die weiteren Filme enthält `chapters.json` jeweils sieben Szenen mit Titel, Bezeichnung, Formel, Ergebnis und gesprochenem Text. Ein optionaler sechster Eintrag steuert die Aussprache. Lange Untertitel werden an Sprechpausen geteilt. Die Tonspur wird lokal mit Piper 1.9.2 und dem Modell [de_DE-thorsten-medium](https://huggingface.co/rhasspy/piper-voices/tree/main/de/de_DE/thorsten/medium) erzeugt. Die [Modellkarte](https://huggingface.co/rhasspy/piper-voices/blob/main/de/de_DE/thorsten/medium/MODEL_CARD) nennt CC0 für den Thorsten-Datensatz und die Daten der verwendeten Basisstimme. Die KI-Stimme spricht eigens geschriebene Beispielrechnungen. Das Modell und Piper sind kein Teil des ausgelieferten Web-Builds.

`render.mjs` zeichnet die animierten Diagramme und Formeln als einzelne Canvas-Frames mit der lokalen Nunito-Schrift. FFmpeg kombiniert Bild und Stimme zu MP4 mit H.264 und AAC. Es gibt keine fremden Filmsequenzen, Musik oder Prüfungsabbildungen.

## Lokal nachproduzieren

Node-Abhängigkeiten installieren. Chromium, FFmpeg mit libx264, Python und die Python-Pakete `piper-tts==1.9.2` und `numpy` bereitstellen. Die Modelldatei und deren gleichnamige Begleitdatei mit Endung `.onnx.json` aus der oben verlinkten Modellablage außerhalb des Repositories ablegen. Dann aus dem Projektordner ausführen.

```sh
python3 media/voices.py /pfad/zu/de_DE-thorsten-medium.onnx /tmp/bankly-cues konto
node media/render.mjs /tmp/bankly-cues konto --preview
node media/render.mjs /tmp/bankly-cues konto
```

Die optionale Auswahl hinter dem Arbeitsordner beschränkt die Produktion auf die genannten Film-IDs. Ohne Auswahl werden alle Filme neu erzeugt. `--preview` zeichnet Vorschaubilder und Szenen zur Sichtkontrolle. Chromium wird über `CHROMIUM` oder unter Linux über `/usr/bin/chromium` gefunden.

Für neue Videos zuerst mit `node media/coverage.mjs` eine noch offene Lektion bestimmen. Die Grafiken in `render.mjs` sind auf die jeweiligen Rechenbeispiele abgestimmt. Bei neuen Werten auch die Beschriftung, Proportionen und Übergänge in allen sieben Szenen kontrollieren. Die App liest Aufgaben, Laufzeiten und Lektionszuordnungen aus `src/films.json`. Nur fachlich passende Lektionen verknüpfen. Die Lösung in `test-films.js` unabhängig nachrechnen und ergänzen. Nach dem Build den Vite-Server mit Unterstützung für HTTP-Bereichsanfragen starten und `node test-films.js` ausführen. Sprechtempo, Zahlen, Termine, Textumbruch und Untertitel im Browser prüfen.

## Finos Begrüßung

Die fünf Begrüßungen in `src/greetings.json` liefern sowohl den angezeigten Text als auch die Vorlage für die Tonaufnahmen. Nur für die Sprachausgabe erhält Piper die englische Aussprache von Bankly als Lautschrift `/ˈbæŋkli/`, mit demselben Vokal wie in „Banking“. Der folgende Aufruf erzeugt mit demselben lokalen Sprachmodell und FFmpeg die MP3-Dateien in `public/fino`. Die Tonhöhe ist für Fino leicht angehoben.

```sh
python3 media/greetings.py /pfad/zu/de_DE-thorsten-medium.onnx
```
