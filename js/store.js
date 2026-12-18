// Speicher: IndexedDB auf diesem Gerät. Es gibt bewusst keinen Server.
import { isDate } from './dates.js';
import { cleanPem } from './crash.js';
import { cleanDid } from './did.js';
import { cleanWin } from './window.js';
const DB = 'tagebuch-eintraege';
export const DEFAULTS = { symptoms: [], meds: [], theme: 'auto', setupDone: false, lastBackup: null, message: '', everyday: '' };
export const MAX_SYMPTOMS = 5;

const req = r => new Promise((ok, no) => { r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error); });
const done = t => new Promise((ok, no) => { t.oncomplete = () => ok(); t.onerror = t.onabort = () => no(t.error); });

export async function openStore() {
  const r = indexedDB.open(DB, 1);
  r.onupgradeneeded = () => { r.result.createObjectStore('entries', { keyPath: 'date' }); r.result.createObjectStore('meta'); };
  const db = await req(r);
  return {
    entries: () => req(db.transaction('entries').objectStore('entries').getAll()),
    settings: async () => ({ ...DEFAULTS, ...(await req(db.transaction('meta').objectStore('meta').get('settings'))) }),
    putEntries(list) { const t = db.transaction('entries', 'readwrite'); list.forEach(e => t.objectStore('entries').put(e)); return done(t); },
    removeEntry(date) { const t = db.transaction('entries', 'readwrite'); t.objectStore('entries').delete(date); return done(t); },
    putSettings(s) { const t = db.transaction('meta', 'readwrite'); t.objectStore('meta').put(s, 'settings'); return done(t); },
    clear() { const t = db.transaction(['entries', 'meta'], 'readwrite'); t.objectStore('entries').clear(); t.objectStore('meta').clear(); return done(t); },
  };
}
/** Für die Beispielansicht: verhält sich wie der echte Speicher, vergisst aber alles beim Schließen. */
export function memoryStore(entries, settings) {
  const m = new Map(entries.map(e => [e.date, e]));
  return {
    entries: async () => [...m.values()], settings: async () => ({ ...DEFAULTS, ...settings }),
    putEntries: async l => l.forEach(e => m.set(e.date, e)), removeEntry: async d => { m.delete(d); },
    putSettings: async () => {}, clear: async () => m.clear(),
  };
}

// --- Prüfung importierter Daten: nur bekannte Felder mit gültigen Werten übernehmen ---
const within = (v, min, max) => typeof v === 'number' && v >= min && v <= max ? v : undefined;
const text = (v, max) => typeof v === 'string' ? v.slice(0, max) : undefined;
const ID = /^[a-z0-9]{1,24}$/;
export function cleanEntry(e) {
  if (!e || !isDate(e.date)) return null;
  const pick = (o, ok, min, max) => Object.fromEntries(Object.entries(o || {}).filter(([k, v]) => ok(k) && within(v, min, max) !== undefined));
  const out = {
    date: e.date, energy: within(e.energy, 0, 10), sleepQ: within(e.sleepQ, 0, 10), sleepH: within(e.sleepH, 0, 24),
    pulse: within(e.pulse, 20, 250), crash: typeof e.crash === 'boolean' ? e.crash : undefined,
    sym: pick(e.sym, k => ID.test(k), 0, 10), act: pick(e.act, k => ['phys', 'ment', 'soc'].includes(k), 0, 3),
    pem: e.crash === true ? cleanPem(e.pem) : undefined, did: cleanDid(e.did), win: cleanWin(e.win), med: text(e.med, 500), note: text(e.note, 5000), updated: within(e.updated, 0, 1e14) ?? 0,
  };
  return Object.fromEntries(Object.entries(out).filter(([, v]) => v !== undefined));
}
export const cleanSymptoms = l => (Array.isArray(l) ? l : []).filter(s => s && ID.test(s.id) && typeof s.name === 'string' && s.name.trim())
  .map(s => ({ id: s.id, name: s.name.trim().slice(0, 40), hidden: !!s.hidden }));
export const cleanMeds = l => (Array.isArray(l) ? l : []).filter(m => m && ID.test(m.id) && typeof m.name === 'string' && m.name.trim())
  .map(m => ({ id: m.id, name: m.name.trim().slice(0, 60), dose: (text(m.dose, 60) ?? '').trim(), from: isDate(m.from) ? m.from : '', to: isDate(m.to) ? m.to : '', updated: within(m.updated, 0, 1e14) ?? 0 }));
