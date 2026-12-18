// Medikamentenliste: { id, name, dose, from, to, updated }. Leeres „from“ heißt „Beginn unbekannt“, leeres „to“ heißt „läuft noch“.
export const medsIn = (meds, from, to) => meds.filter(m => (!m.from || m.from <= to) && (!m.to || m.to >= from))
  .sort((a, b) => a.name.localeCompare(b.name, 'de') || ((a.from || '') < (b.from || '') ? -1 : 1));
export const medLabel = m => [m.name, m.dose].filter(Boolean).join(' ');
/** Beginn und Ende als Ereignisse. Schließt eine neue Dosis direkt an, ist das eine Änderung und kein Absetzen. */
export function medEvents(meds, from, to, addDays) {
  const follows = (a, b) => a !== b && a.name === b.name && a.to && b.from === addDays(a.to, 1);
  const out = [];
  for (const m of meds) {
    const before = meds.find(x => follows(x, m));
    if (m.from) out.push({ date: m.from, text: before ? `${m.name}: ${before.dose || 'ohne Angabe'} → ${m.dose || 'ohne Angabe'}` : `${medLabel(m)} begonnen` });
    if (m.to && !meds.some(x => follows(m, x))) out.push({ date: m.to, text: `${medLabel(m)}, letzter Tag` });
  }
  return out.filter(e => e.date >= from && e.date <= to).sort((a, b) => a.date < b.date ? -1 : 1);
}
