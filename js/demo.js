// Frei erfundene Beispieldaten (Adresse mit ?demo=1 öffnen). Nichts davon wird gespeichert.
import { today, addDays } from './dates.js';
export function demoData(days = 180) {
  let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const clamp = (v, a, b) => Math.max(a, Math.min(b, Math.round(v)));
  const symptoms = [{ id: 'a', name: 'Symptom A' }, { id: 'b', name: 'Symptom B' }, { id: 'c', name: 'Symptom C' }];
  const entries = []; let wasCrash = false, crashLeft = 0, pending = -1;
  for (let i = days - 1; i >= 0; i--) {
    if (pending === 0) crashLeft = 2 + Math.floor(rnd() * 3);
    pending--;
    const crash = crashLeft > 0, first = crash && !wasCrash; if (crash) crashLeft--; wasCrash = crash;
    const big = !crash && pending < 0 && rnd() < .13; if (big) pending = 2;
    if (rnd() < .07) continue;
    const energy = clamp((crash ? 1.5 : i >= 90 ? 5.8 : 5) + rnd() * 2.4 - .7, 0, 10), s = () => clamp((crash ? 7 : i >= 90 ? 2.8 : 3.4) + rnd() * 3 - 1.2, 0, 10);
    const lvl = () => crash ? Math.floor(rnd() * 1.5) : big ? 2 + Math.floor(rnd() * 2) : Math.floor(rnd() * 2.4);
    entries.push({ date: addDays(today(), -i), energy, crash, sleepQ: clamp((crash ? 3.4 : 5.6) + rnd() * 3 - 1.5, 0, 10),
      sleepH: Math.round((6 + rnd() * 3) * 2) / 2, sym: { a: s(), b: s(), c: s() }, act: { phys: lvl(), ment: lvl(), soc: lvl() },
      pulse: clamp((crash ? 74 : 65) + rnd() * 6, 50, 100), ...(big ? { note: 'Beispielnotiz: längerer Termin, danach Pause.' } : {}),
      ...(crash ? { pem: { sev: 1 + i % 3, dur: 'tag', ...(first ? { onset: ['folgetag', 'stunden', 'spaeter'][i % 3], types: [['phys'], ['ment', 'sens'], ['phys', 'emo']][i % 3] } : {}) } } : {}),
      did: crash ? ['Ausgeruht'] : big ? ['Einkaufen', 'Besuch'] : [['Spaziergang', 'Telefonat'], ['Kochen'], ['Wäsche', 'Kochen'], ['Spaziergang']][i % 4],
      ...(big ? { win: [{ id: `w${i}`, s: new Date(`${addDays(today(), -i)}T15:00`).getTime(), m: 45, n: 'Besuch', a: 45 + (i % 3) * 25 }] } : {}),
      ...(i === 40 ? { med: 'Beispiel: Erkältung' } : {}), updated: 1 });
  }
  return { entries, settings: { symptoms, meds: [
    { id: 'm1', name: 'Präparat X', dose: '5 mg', from: addDays(today(), -60), to: addDays(today(), -21), updated: 1 },
    { id: 'm2', name: 'Präparat X', dose: '10 mg', from: addDays(today(), -20), to: '', updated: 1 },
    { id: 'm3', name: 'Präparat Y', dose: '1 Tablette abends', from: '', to: '', updated: 1 }], setupDone: true, everyday: 'Beispieltext: Einkaufen nur noch mit Hilfe, Treffen höchstens eine Stunde.' } };
}
