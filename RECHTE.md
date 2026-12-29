# Rechte und Vorbereitung auf den App Store

Technische Checkliste für das Entwicklungsteam. Die Prüfung umfasst die Projektdateien und den Web-Build. Eine rechtliche Freigabe und eine vollständige Markenrecherche stehen aus.

## Im Webprojekt geprüft

- [x] Die Lizenztexte für React, React DOM, Scheduler (MIT) und Lucide einschließlich der Feather-Anteile (ISC und MIT) stimmen mit den installierten Paketen überein. Sie liegen in [THIRD-PARTY-NOTICES.txt](public/THIRD-PARTY-NOTICES.txt).
- [x] Die App lädt [Nunito](public/Nunito-LICENSE.txt) und [DM Sans](public/DM-Sans-LICENSE.txt) lokal. Beide Lizenztexte (SIL Open Font License 1.1) und die Softwarehinweise liegen auch im Web-Build.
- [x] „Hilfe & Quellen“ nennt Bildungsplan, Prüfungsverordnung und Referenzen. Die App kennzeichnet die Aufgaben als eigene Übungen. Der Build enthält keine Prüfungshefte oder Verlags-PDFs. Ein vollständiger Textvergleich mit Altprüfungen war nicht möglich.
- [x] Laut Projektdokumentation wurden Fuchs und das frühere Bankgebäude für diese App mit KI erstellt. Die aktuelle Filiale, die Motive des Kassenbeispiels und die Landschaft sind eigene Vektorgrafiken im Quellcode (`src/home-art.jsx`, `src/landing-art.jsx`, `src/art.jsx`).

## Archiv der BW-Prüfungstermine

[Die IHK Region Stuttgart](https://www.ihk.de/stuttgart/fuer-azubis/pruefungen/tipps-pruefungsvorbereitung2-1348454#titleInText1) verweist auf GRIPS. Das Verzeichnis in `src/past-exams.js` nutzt Termin- und Fachangaben der Ausgaben 2024 bis 2026 sowie eigene Kurzfassungen von öffentlich zugänglichen Berichtigungen. Die Verweise führen zur jeweiligen Verlagsseite oder zur archivierten Verlagsübersicht. Die Leseprobe M24-BS-012 für Sommer 2024 ist ausschließlich zur Ansicht im externen Webarchiv verlinkt. In Bankly sind nur die Seitenzuordnung und der Link hinterlegt. Die Auszüge zur alten Ausbildungsordnung auf den Seiten 6 und 7 gehören nicht zur GAP. Ein Kauf berechtigt nicht automatisch dazu, den Bogen im öffentlichen Repository zu verbreiten. Vor einer Übernahme ganzer Prüfungen oder Lösungen ist eine passende Freigabe der Rechteinhaber zu dokumentieren.

Die Landeswerte in `src/past-results.js` sind aggregierte Fakten der IHK-Prüfungsstatistik. Das Datum der Erhebung und die Kennungen für Land, Beruf, Fach und Termin sind dort dokumentiert. Die Berichte werden verlinkt. Von Lernenden im Browser geöffnete Inhalte werden nicht veröffentlicht, hochgeladen, im Profil gespeichert oder als Backup synchronisiert.

Die drei PDF-Dateien und ihre Illustrationen in `src/boegen` sind eigene Bankly-Fälle. Rechenbeispiele, Texte, Grafiken und Lösungswege entstehen aus `media/boegen`. Die Quellenverweise auf Seite 2 nennen die jeweils thematisch verwandte Berichtigung. Die Namen der Termine bezeichnen dort die Quelle und nicht das Entstehungsjahr der Bankly-Aufgaben. Die eingebetteten Schriften DM Sans und Nunito stehen unter der SIL Open Font License.

Die lokale Anzeige nutzt PDF.js (Apache 2.0) und bei Bedarf lokale Bilddecoder. Die [Softwarehinweise](public/THIRD-PARTY-NOTICES.txt) enthalten auch die Hinweise zu den mitgelieferten OpenJPEG-, JBIG2- und QCMS-Komponenten sowie core-js und Brotli. Beim Aktualisieren von `pdfjs-dist` die Drittanbieterhinweise erneut abgleichen.

## Vor der Veröffentlichung im Store

- [ ] **Namen prüfen.** [Bankly in Brasilien](https://www.bankly.com.br/) verwendet denselben Namen im Finanzbereich. Ob Schutzrechte in den Zielmärkten bestehen, ist offen. Den Arbeitstitel und ähnliche Schreibweisen in [DPMAregister](https://register.dpma.de/DPMAregister/marke/einsteiger), [TMview](https://www.tmdn.org/tmview/) und den jeweiligen App Stores prüfen. Bei Überschneidungen den Namen vor der Vermarktung fachlich prüfen lassen oder ändern.
- [ ] **Herkunft sichern.** Entwürfe, Generierungsnachweise und Nutzungsbedingungen für Bilder, Icon und Store-Material aufbewahren. Logo, Figuren und Screenshots auf Verwechslungsgefahr prüfen. Keine fremden Logos, Prüfungstexte oder Lösungsschlüssel ohne passende Erlaubnis übernehmen.
- [ ] **Release prüfen.** Lizenztexte nach Paketänderungen aktualisieren und auch im iOS-Paket zugänglich machen. Das öffentliche Repository enthält derzeit keine eigene Open-Source-Lizenz für Projektcode, Aufgaben und Illustrationen.
- [ ] **Datenschutz und Nutzung klären.** Der Lernstand liegt lokal und auf Wunsch als Sicherung bei Netlify. Netlify Identity, Google-Anmeldung, Sitzungsdaten, Backups, Aufbewahrung, Minderjährigenschutz und Kontolöschung in der App berücksichtigen. Datenschutzerklärung, Supportkontakt und gegebenenfalls Anbieterangaben ergänzen.
- [ ] **iOS-Version testen.** In den [App Review Guidelines](https://developer.apple.com/app-store/review/guidelines/) insbesondere 4.1, 4.2, 5.1 und 5.2 prüfen. Eine reine Webansicht kann für die Zulassung zu wenig bieten. Den konkreten Mehrwert und die Bedienung auf echten Geräten testen.

## Lernvideos und Saisonpass

Das neue [Titelmotiv von Fino Run](public/fino-run.svg) ist eine eigene Vektorzeichnung für die App. Die Startanimation, Finos Begrüßungen, die Clip-Skripte, animierten Rechenbeispiele, Spielgrafiken und saisonalen Wappen wurden für Bankly erstellt. Die [Produktionshinweise](media/README.md) nennen die verwendete Sprachsynthese mit Modellkarte. Vor einer Store-Veröffentlichung auch den Namen „Fino“ im Kontext der App und die Nutzungsbedingungen der verwendeten Werkzeuge prüfen.
