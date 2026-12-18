// „Was hast du gemacht?“: frei benannte Tätigkeiten je Tag, gespeichert im Eintrag als did: [Text, …].
// Vorschläge entstehen nur aus eigenen früheren Einträgen. Sie sind nie vorausgewählt.
import { addDays } from './dates.js';
export const MAX_DID = 20;
const key = s => s.toLocaleLowerCase('de-DE');
export const tidy = s => String(s).replace(/\s+/g, ' ').trim().slice(0, 40);
export function cleanDid(list) {
  const seen = new Set(), out = [];
  for (const raw of Array.isArray(list) ? list : []) { if (typeof raw !== 'string') continue; const t = tidy(raw); if (t && !seen.has(key(t))) { seen.add(key(t)); out.push(t); } }
  return out.length ? out.slice(0, MAX_DID) : undefined;
}
/** Häufigste Tätigkeiten der letzten 60 Tage vor dem Tag, bei Gleichstand die neuere zuerst. Mit Suchtext: alle passenden, egal wie alt. */
export function suggest(entries, date, query = '', max = 8) {
  const since = query ? '' : addDays(date, -60), m = new Map();
  for (const e of entries) {
    if (!e.did || e.date === date || e.date < since || (!query && e.date > date)) continue;
    for (const t of e.did) { const x = m.get(key(t)) || { text: t, n: 0, last: '' }; x.n++; if (e.date > x.last) { x.last = e.date; x.text = t; } m.set(key(t), x); }
  }
  return [...m.values()].filter(x => key(x.text).includes(key(query))).sort((a, b) => b.n - a.n || (a.last < b.last ? 1 : -1)).slice(0, max).map(x => x.text);
}
export const same = (a, b) => key(a) === key(b);
