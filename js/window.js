// Zeitfenster für Treffen. Die Dauer legt immer die Person selbst fest, die App schlägt keine vor und bewertet nichts.
// Gespeichert im Eintrag als win: [{ id, s: Beginn (ms), m: geplante Minuten, n?: Name, a?: tatsächliche Minuten }].
export const MAX_WIN = 5;
export const DEFAULT_MESSAGE = 'Ich freue mich auf dich! Ich habe heute Kraft bis {ende} Uhr, danach muss ich mich ausruhen.';
const MIN = 60000, time = new Intl.DateTimeFormat('de-DE', { hour: '2-digit', minute: '2-digit' });
export const clock = ms => time.format(new Date(ms));
export const end = w => w.s + w.m * MIN;
/** Vorlauf zum Verabschieden: 10 Minuten, bei kurzen Fenstern 5. */
export const leave = w => end(w) - (w.m > 20 ? 10 : 5) * MIN;
export const phase = (w, now) => now < w.s ? 'vorher' : now < leave(w) ? 'laeuft' : now < end(w) ? 'abschied' : 'vorbei';
export const left = (ms, now) => { const n = Math.max(1, Math.ceil((ms - now) / MIN)); return n === 1 ? '1 Minute' : n < 60 ? `${n} Minuten` : `${Math.floor(n / 60)} Std. ${n % 60} Min.`; };
/** Aus einer Uhrzeit den nächsten passenden Zeitpunkt machen. Kurz vor Mitternacht ist „00:15“ der nächste Tag. */
export function startAt(hhmm, now) {
  const [h, m] = hhmm.split(':').map(Number), d = new Date(now); d.setHours(h, m, 0, 0);
  if (now - d.getTime() > 12 * 60 * MIN) d.setDate(d.getDate() + 1);
  return d.getTime();
}
export function cleanWin(list) {
  const int = (v, a, b) => Number.isInteger(v) && v >= a && v <= b;
  const out = (Array.isArray(list) ? list : []).filter(w => w && /^[a-z0-9]{1,24}$/.test(w.id) && int(w.s, 0, 1e14) && int(w.m, 5, 720)).slice(0, MAX_WIN)
    .map(w => ({ id: w.id, s: w.s, m: w.m, ...(typeof w.n === 'string' && w.n.trim() ? { n: w.n.trim().slice(0, 40) } : {}), ...(int(w.a, 1, 1440) ? { a: w.a } : {}) }));
  return out.length ? out : undefined;
}
export const winText = w => `${w.n || 'Treffen'}: ${w.m} Min. geplant${w.a ? `, ${w.a} Min. tatsächlich` : ''}`;
/** Kalenderdatei mit zwei kurzen Terminen, die jeweils zu Beginn erinnern. Der Name des Treffens steht nicht darin. */
export function ics(w, now) {
  const z = ms => new Date(ms).toISOString().replace(/[-:]|\.\d{3}/g, '');
  const ev = (key, at, text) => ['BEGIN:VEVENT', `UID:${w.id}-${key}@tagebuch`, `DTSTAMP:${z(now)}`, `DTSTART:${z(at)}`, `DTEND:${z(at + 5 * MIN)}`, `SUMMARY:${text}`, 'TRANSP:TRANSPARENT',
    'BEGIN:VALARM', 'ACTION:DISPLAY', `DESCRIPTION:${text}`, 'TRIGGER:PT0S', 'END:VALARM', 'END:VEVENT'];
  const events = [['a', leave(w), 'Langsam verabschieden'], ['b', end(w), 'Zeitfenster zu Ende']].filter(e => e[1] > now);
  return ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Tagebuch//DE', 'CALSCALE:GREGORIAN', 'METHOD:PUBLISH', ...events.flatMap(e => ev(...e)), 'END:VCALENDAR', ''].join('\r\n');
}
