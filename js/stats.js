// Reine Rechenfunktionen ohne Oberfläche. Getestet in tests/stats.test.mjs
import { addDays, diffDays, range } from './dates.js';

export const LEVELS = ['keine', 'leicht', 'mittel', 'viel'];
export const ACTS = [['phys', 'Körperlich'], ['ment', 'Geistig'], ['soc', 'Sozial']];
export const num = v => typeof v === 'number' && Number.isFinite(v);

/** Belastung eines Tages: Summe der drei Bereiche (0–9). Ohne Angabe null, nicht 0. */
export function load(e) {
  const v = ACTS.map(([k]) => e?.act?.[k]).filter(num);
  return v.length ? v.reduce((a, b) => a + b, 0) : null;
}
export const hasContent = e => !!e && (num(e.energy) || num(e.sleepQ) || num(e.sleepH) || num(e.pulse) || load(e) !== null ||
  typeof e.crash === 'boolean' || !!e.did?.length || !!e.win?.length || !!e.med?.trim() || !!e.note?.trim() || Object.values(e.sym || {}).some(num));

export function describe(values) {
  const v = values.filter(num);
  if (!v.length) return { n: 0, avg: null, min: null, max: null };
  return { n: v.length, avg: v.reduce((a, b) => a + b, 0) / v.length, min: Math.min(...v), max: Math.max(...v) };
}

// Angaben mehrerer Crash-Tage zusammenführen: stärkster Tag zählt, beim Beginn die erste Angabe.
const join = (a, b = {}) => ({ sev: Math.max(a.sev || 0, b.sev || 0) || undefined, dur: a.dur ?? b.dur, onset: a.onset ?? b.onset, types: a.types ?? b.types });
/** Aufeinanderfolgende Crash-Tage bilden eine Phase. Ein Tag ohne Crash-Eintrag beendet sie. */
export function crashPhases(byDate, from, to) {
  const out = [];
  for (const d of range(from, to)) {
    const e = byDate.get(d);
    if (!e?.crash) continue;
    const last = out.at(-1);
    if (last && addDays(last.end, 1) === d) { last.end = d; last.days++; last.pem = join(last.pem, e.pem); }
    else out.push({ start: d, end: d, days: 1, pem: join({}, e.pem), before: [-3, -2, -1].map(n => load(byDate.get(addDays(d, n)))) });
  }
  // Begann die Phase schon vor dem Zeitraum, ist der erste Tag kein echter Beginn.
  if (out[0]?.start === from && byDate.get(addDays(from, -1))?.crash) out[0].ongoing = true;
  return out;
}

export function summarize(byDate, symptoms, from, to) {
  const days = range(from, to), entries = days.map(d => byDate.get(d)).filter(hasContent);
  const phases = crashPhases(byDate, from, to);
  return {
    from, to, total: days.length, filled: entries.length, phases,
    crashDays: entries.filter(e => e.crash).length,
    energy: describe(entries.map(e => e.energy)), sleepQ: describe(entries.map(e => e.sleepQ)),
    sleepH: describe(entries.map(e => e.sleepH)), load: describe(entries.map(load)), pulse: describe(entries.map(e => e.pulse)),
    symptoms: symptoms.map(s => {
      const v = entries.map(e => e.sym?.[s.id]);
      return { ...s, ...describe(v), strong: v.filter(x => num(x) && x >= 7).length };
    }).filter(s => s.n),
    meds: entries.filter(e => e.med?.trim()).map(e => ({ date: e.date, text: e.med.trim() })),
    notes: entries.filter(e => e.note?.trim()).map(e => ({ date: e.date, text: e.note.trim() })),
  };
}
export const MIN_COMPARE = 5;
/** Gleich langer Zeitraum direkt davor. usable ist false, wenn dort zu wenig eingetragen wurde. */
export function previous(byDate, symptoms, from, to) {
  const len = diffDays(from, to) + 1, p = summarize(byDate, symptoms, addDays(from, -len), addDays(from, -1));
  return { ...p, usable: p.filled >= Math.max(MIN_COMPARE, p.total * .3) };
}
/** Vergleichbare Mittelwerte. Nur Werte, die in beiden Zeiträumen an mindestens 5 Tagen eingetragen sind. */
export const comparable = (now, before) => !!before && now.n >= MIN_COMPARE && before.n >= MIN_COMPARE;
export const de = (v, digits = 1) => v === null || v === undefined ? '–' : v.toLocaleString('de-DE', { maximumFractionDigits: digits, minimumFractionDigits: 0 });
