// IHK-Prüfungsstatistik, Bankkaufmann/Bankkauffrau (VO 2020), Stand 29.12.2026.
// https://pes.ihk.de/fb/api/DatenBerufsauswertungenByLand/{Jahr}/{Termin}/409/8/701600000000
// DIHK-Gruppe 409, Land 8 (Baden-Württemberg), Beruf 701600000000.
// Gesamtprüfung inkl. Teil 1 und Beratung. Schriftliche Bereiche Teil 2:
// 8337 Vermögen, 8338 Finanzierung, 5071 WiSo. Ø auf ganze Punkte wie im IHK-Bericht.
const scores = {
  s2026: { teilgenommen: 922, bestanden: 897, gesamt: 75, vermoegen: 71, finanzierung: 73, wiso: 80 },
  w2025: { teilgenommen: 853, bestanden: 819, gesamt: 70, vermoegen: 65, finanzierung: 70, wiso: 74 },
  s2025: { teilgenommen: 831, bestanden: 821, gesamt: 76, vermoegen: 73, finanzierung: 78, wiso: 74 },
  w2024: { teilgenommen: 681, bestanden: 664, gesamt: 71, vermoegen: 73, finanzierung: 67, wiso: 70 },
  s2024: { teilgenommen: 807, bestanden: 800, gesamt: 77, vermoegen: 75, finanzierung: 73, wiso: 80 },
  w2023: { teilgenommen: 608, bestanden: 598, gesamt: 73, vermoegen: 70, finanzierung: 73, wiso: 74 },
  s2023: { teilgenommen: 842, bestanden: 830, gesamt: 76, vermoegen: 73, finanzierung: 74, wiso: 78 },
  w2022: { teilgenommen: 714, bestanden: 697, gesamt: 72, vermoegen: 70, finanzierung: 66, wiso: 73 },
  s2022: { teilgenommen: 872, bestanden: 864, gesamt: 79, vermoegen: 79, finanzierung: 78, wiso: 78 },
}

// Einstieg über die IHK Region Stuttgart zur Vorauswahl der Landeszeile.
// Sommer = 2, Winter = 4 mit dem ersten Kalenderjahr (w2025 = Winter 2025/26).
function reportUrl(id) {
  return 'https://pes.ihk.de/auswertung?knr=82161242827B703E6ACF9C726942A1E4&jobId=701600000000'
    + `&pruefungsJahr=${id.slice(1)}&pruefungsTermin=${id.startsWith('s') ? 2 : 4}`
    + '&dihkGruppe=409&jobBez=Bankkaufmann%2FBankkauffrau%20%20%28VO:%202020%29'
}

export const pastResults = Object.fromEntries(
  Object.entries(scores).map(([id, values]) => [id, { ...values, bericht: reportUrl(id) }]),
)
