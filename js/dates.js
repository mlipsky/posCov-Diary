// Datumswerte sind überall Texte im Format JJJJ-MM-TT (Ortszeit), damit es keine Zeitzonenfehler gibt.
const pad = n => String(n).padStart(2, '0');
export const iso = d => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
export const today = () => iso(new Date());
export const toDate = s => { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d, 12); };
export const addDays = (s, n) => { const d = toDate(s); d.setDate(d.getDate() + n); return iso(d); };
export const diffDays = (a, b) => Math.round((toDate(b) - toDate(a)) / 864e5);
export const range = (from, to) => Array.from({ length: Math.max(0, diffDays(from, to) + 1) }, (_, i) => addDays(from, i));
export const isDate = s => typeof s === 'string' && /^\d{4}-\d\d-\d\d$/.test(s) && iso(toDate(s)) === s;
const f = o => new Intl.DateTimeFormat('de-DE', o);
const long = f({ weekday: 'long', day: 'numeric', month: 'long' }), short = f({ day: '2-digit', month: '2-digit' }),
  full = f({ day: '2-digit', month: '2-digit', year: 'numeric' }), wd = f({ weekday: 'short', day: '2-digit', month: '2-digit' });
export const fmtLong = s => long.format(toDate(s));
export const fmtShort = s => short.format(toDate(s));
export const fmtFull = s => full.format(toDate(s));
export const fmtDay = s => wd.format(toDate(s));
