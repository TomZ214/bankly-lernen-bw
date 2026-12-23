// "Überweisung" also matches "Ueberweisung" in every search field.
export const normal = (s) =>
  s.toLowerCase().replaceAll('ä', 'ae').replaceAll('ö', 'oe').replaceAll('ü', 'ue').replaceAll('ß', 'ss')
// "LF 4" and "Lernfeld 4" mean exactly this field, not every text containing a 4.
export function askedField(query) {
  const number = query.trim().match(/^(?:lf|lernfeld)\s*(\d+)$/i)
  return number ? Number(number[1]) : null
}
