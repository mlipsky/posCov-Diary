// Crash-Details: nur das, was die Nutzerin oder der Nutzer selbst angibt. Nichts davon wird berechnet oder vermutet.
// Gespeichert im Eintrag als pem: { sev, dur, onset, types }. Jede Angabe ist freiwillig.
export const SEVERITY = [[1, 'leicht'], [2, 'mittel'], [3, 'schwer']];
export const DURATION = [['teil', 'einige Stunden'], ['tag', 'ganzer Tag']];
export const ONSET = [['sofort', 'sofort'], ['stunden', 'nach Stunden'], ['folgetag', 'am nächsten Tag'], ['spaeter', 'noch später'], ['unklar', 'weiß nicht']];
export const TYPES = [['phys', 'körperlich'], ['ment', 'geistig'], ['emo', 'Gefühle'], ['sens', 'Licht, Lärm'], ['orth', 'Stehen, Sitzen'], ['unklar', 'weiß nicht']];
const label = (list, v) => list.find(x => x[0] === v)?.[1];
export const crashText = p => ({ sev: label(SEVERITY, p?.sev), dur: label(DURATION, p?.dur), onset: label(ONSET, p?.onset), types: TYPES.filter(t => p?.types?.includes(t[0])).map(t => t[1]).join(', ') });
export function cleanPem(p) {
  if (!p || typeof p !== 'object') return undefined;
  const out = {};
  for (const [k, list] of [['sev', SEVERITY], ['dur', DURATION], ['onset', ONSET]]) if (label(list, p[k])) out[k] = p[k];
  const types = Array.isArray(p.types) ? TYPES.map(t => t[0]).filter(t => p.types.includes(t)) : [];
  if (types.length) out.types = types;
  return Object.keys(out).length ? out : undefined;
}
