# Lernvideos produzieren

Die fertigen Videos, Vorschaubilder und WebVTT-Untertitel liegen in `public/filme`. Für den normalen Web-Build werden weder Sprachmodell noch FFmpeg benötigt. Sie dienen nur der optionalen Neuproduktion.

Die beiden deutschen Skripte und ihre Untertitel stehen in `voices.py`. Die Tonspur wird lokal mit Piper 1.9.2 und dem Modell [de_DE-thorsten-medium](https://huggingface.co/rhasspy/piper-voices/tree/main/de/de_DE/thorsten/medium) erzeugt. Die [Modellkarte](https://huggingface.co/rhasspy/piper-voices/blob/main/de/de_DE/thorsten/medium/MODEL_CARD) nennt CC0 für den Thorsten-Datensatz und die Daten der verwendeten Basisstimme. Die KI-Stimme spricht eigens geschriebene Beispielrechnungen. Das Modell und Piper sind kein Teil des ausgelieferten Web-Builds.

`render.mjs` zeichnet die animierten Diagramme und Formeln als einzelne Canvas-Frames mit der lokalen Nunito-Schrift. FFmpeg kombiniert Bild und Stimme zu MP4 mit H.264 und AAC. Es gibt keine fremden Filmsequenzen, Musik oder Prüfungsabbildungen.

## Lokal nachproduzieren

Node-Abhängigkeiten installieren. Chromium, FFmpeg mit libx264, Python und das Python-Paket `piper-tts==1.9.2` bereitstellen. Die Modelldatei und deren gleichnamige Begleitdatei mit Endung `.onnx.json` aus der oben verlinkten Modellablage außerhalb des Repositories ablegen. Dann aus dem Projektordner ausführen.

```sh
python3 media/voices.py /pfad/zu/de_DE-thorsten-medium.onnx /tmp/bankly-cues
node media/render.mjs /tmp/bankly-cues
```

Der zweite Aufruf nutzt `CHROMIUM` oder unter Linux `/usr/bin/chromium`. Nach Änderungen Sprechtempo, Zahlen, Laufzeiten, Aufgaben, Textumbruch und Untertitel im Browser überprüfen. Für die Anzeige der Laufzeiten ist `src/films.jsx` maßgeblich.

## Finos Begrüßung

Die fünf Begrüßungen in `src/greetings.json` liefern sowohl den angezeigten Text als auch die Vorlage für die Tonaufnahmen. Nur für die Sprachausgabe erhält Piper die englische Aussprache von Bankly als Lautschrift `/ˈbæŋkli/`, mit demselben Vokal wie in „Banking“. Der folgende Aufruf erzeugt mit demselben lokalen Sprachmodell und FFmpeg die MP3-Dateien in `public/fino`. Die Tonhöhe ist für Fino leicht angehoben.

```sh
python3 media/greetings.py /pfad/zu/de_DE-thorsten-medium.onnx
```
