// Verschlüsseltes Backup: Schlüssel aus dem Passwort (PBKDF2), Inhalt mit AES-256-GCM.
import { cleanEntry, cleanSymptoms, cleanMeds } from './store.js';
import { ACTS } from './stats.js';
import { winText } from './window.js';
import { crashText } from './crash.js';
const ITER = 600000;
const b64 = u8 => { let s = ''; for (let i = 0; i < u8.length; i += 8192) s += String.fromCharCode(...u8.subarray(i, i + 8192)); return btoa(s); };
const un64 = s => Uint8Array.from(atob(s), c => c.charCodeAt(0));
async function key(pw, salt, iterations) {
  const base = await crypto.subtle.importKey('raw', new TextEncoder().encode(pw.normalize('NFC')), 'PBKDF2', false, ['deriveKey']);
  return crypto.subtle.deriveKey({ name: 'PBKDF2', hash: 'SHA-256', salt, iterations }, base, { name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt']);
}
export async function encrypt(entries, settings, pw) {
  const salt = crypto.getRandomValues(new Uint8Array(16)), iv = crypto.getRandomValues(new Uint8Array(12));
  const plain = new TextEncoder().encode(JSON.stringify({ entries, symptoms: settings.symptoms, meds: settings.meds, everyday: settings.everyday }));
  const data = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, await key(pw, salt, ITER), plain));
  return JSON.stringify({ app: 'tagebuch', v: 1, iter: ITER, salt: b64(salt), iv: b64(iv), data: b64(data) });
}
export async function decrypt(text, pw) {
  let f;
  try { f = JSON.parse(text); } catch { /* unten behandelt */ }
  if (f?.app !== 'tagebuch' || f.v !== 1 || !(f.iter > 0 && f.iter <= 5e6)) throw new Error('Das ist keine Backup-Datei dieser App.');
  let plain;
  try { plain = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: un64(f.iv) }, await key(pw, un64(f.salt), f.iter), un64(f.data)); }
  catch { throw new Error('Das Passwort stimmt nicht oder die Datei ist beschädigt.'); }
  const d = JSON.parse(new TextDecoder().decode(plain));
  return { entries: (d.entries || []).map(cleanEntry).filter(Boolean), symptoms: cleanSymptoms(d.symptoms), meds: cleanMeds(d.meds), everyday: typeof d.everyday === 'string' ? d.everyday.slice(0, 600) : '' };
}
/** Zusammenführen: Pro Tag gewinnt die zuletzt geänderte Fassung. */
export function merge(current, incoming) {
  const m = new Map(current.map(e => [e.date, e]));
  return incoming.filter(e => !m.has(e.date) || (e.updated || 0) > (m.get(e.date).updated || 0));
}
export function mergeMeds(current, incoming) {
  const m = new Map(current.map(x => [x.id, x]));
  for (const x of incoming) if (!m.has(x.id) || (x.updated || 0) > (m.get(x.id).updated || 0)) m.set(x.id, x);
  return [...m.values()];
}
export function csv(entries, symptoms) {
  const q = v => v === undefined || v === null ? '' : typeof v === 'number' ? String(v).replace('.', ',')
    : `"${String(v).replace(/^([=+\-@])/, "'$1").replaceAll('"', '""')}"`;
  const head = ['Datum', 'Energie', 'Crash', 'Crash-Stärke', 'Crash-Dauer', 'Crash-Einsetzen', 'Belastung davor', 'Schlafqualität', 'Schlafstunden', ...symptoms.map(s => s.name), ...ACTS.map(a => a[1]), 'Gemacht', 'Zeitfenster', 'Ruhepuls', 'Besonderes', 'Notiz'];
  const rows = entries.map(e => [e.date, e.energy, e.crash === undefined ? '' : e.crash ? 'ja' : 'nein', ...(c => [c.sev, c.dur, c.onset, c.types || undefined])(crashText(e.pem)), e.sleepQ, e.sleepH,
    ...symptoms.map(s => e.sym?.[s.id]), ...ACTS.map(([k]) => e.act?.[k]), e.did?.join(', '), e.win?.map(winText).join('; '), e.pulse, e.med, e.note]);
  return '\ufeff' + [head, ...rows].map(r => r.map(q).join(';')).join('\r\n');
}
