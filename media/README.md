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

Für Szenen mit ausgeschriebenen Zahlwörtern in der Tonspur kann im Film `"sentenceCues": true` gesetzt werden. Dann nutzt `voices.py` für die Untertitel die tatsächlichen Satzgrenzen von Piper. Sprechtext und Untertitel müssen dieselben Sätze enthalten. Abkürzungen oder andere abweichende Satzgrenzen bitte bei der Produktion prüfen.

## Finos Begrüßung

Die fünf Begrüßungen in `src/greetings.json` liefern sowohl den angezeigten Text als auch die Vorlage für die Tonaufnahmen. Nur für die Sprachausgabe erhält Piper die englische Aussprache von Bankly als Lautschrift `/ˈbæŋkli/`, mit demselben Vokal wie in „Banking“. Der folgende Aufruf erzeugt mit demselben lokalen Sprachmodell und FFmpeg die MP3-Dateien in `public/fino`. Die Tonhöhe ist für Fino leicht angehoben.

```sh
python3 media/greetings.py /pfad/zu/de_DE-thorsten-medium.onnx
```

## 3D-Modelle und Oberflächen für „Fino Run“

Alle Modelle und Oberflächen sind in Python beschrieben. Es werden keine fremden Modelle oder Texturen verwendet. Benötigt werden `bpy`, `numpy`, `scipy`, `scikit-image`, `fast-simplification` und `pillow`.

- `fino.py` baut Fino mit Skelett, `huete.py` die Kleidungsstücke
- `strasse.py` baut alles, was auf den Gehwegen steht (`strasse.glb`)
- `welt.py` sammelt Häuser aus `stadt.py`, Fahrzeuge und Hindernisse aus `fuhrpark.py`, Bauwerke aus `bauwerke.py`, dazu die Münzen. Die feinen Hindernisse kommen in `fuhrpark.glb`, das nur die beiden guten Stufen laden, ihre einfachen Fassungen aus `fuhrpark_leicht.py` in `welt.glb`
- `reise.py` baut Tunnel, Talbrücke, Stadttor, Holzbrücke und die Schwellen zwischen den Etappen (`reise.glb`)
- `boden.py`, `laub.py` und `himmel-berge.py` erzeugen Pflaster, Blätter und Bergketten als WebP. Die Pflaster gibt es auch klein (`-klein`) für die beiden einfachen Stufen
- `sdf.py`, `scene.py` und `bau.py` enthalten die gemeinsamen Bausteine

```sh
cd media/3d
./bauen.sh fino welt huete strasse reise
python3 boden.py
```

`PYTHON` und `GLTF` können auf eigene Installationen von Python und gltf-transform zeigen. Neue Teile brauchen in Blender denselben Namen, den die Dateien `src/run-*.js` verwenden. Kleidungsstücke stehen zusätzlich mit Preis in `src/run-hats.js`. Ihre Symbole rendert `symbole.cjs` aus dem laufenden Spiel. Bäume, Gras, Wolken und Fell entstehen erst im Browser.

Das Vorschaubild `public/lauf/karte.webp` ist mit einer Bild-KI nach einem Screenshot aus dem Spiel erstellt.

Die Übersicht zeigt je Video eine kleine Fassung des Vorschaubilds (`<name>-klein.webp`, 640 Pixel breit). Nach einer Änderung am JPEG: `ffmpeg -i <name>.jpg -vf scale=640:-1 -quality 80 <name>-klein.webp`.
