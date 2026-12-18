import test from 'node:test';
import assert from 'node:assert/strict';
import { previous, comparable, load, crashPhases, summarize, hasContent } from '../js/stats.js';
import { addDays, range, isDate } from '../js/dates.js';
import { encrypt, decrypt, merge, mergeMeds, csv } from '../js/backup.js';
import { medsIn, medEvents } from '../js/meds.js';
import { cleanPem, crashText } from '../js/crash.js';
import { suggest, cleanDid } from '../js/did.js';
import { ics, phase, startAt, end, leave, cleanWin } from '../js/window.js';
import { cleanEntry } from '../js/store.js';
const m = l => new Map(l.map(e => [e.date, e]));
test('Datum über Zeitumstellung und Jahreswechsel', () => {
  assert.equal(addDays('2026-12-31', 1), '2027-01-01');
  assert.equal(range('2026-10-20', '2026-10-30').length, 11);
  assert.equal(range('2026-03-25', '2026-04-02').length, 9);
  assert.ok(!isDate('2026-02-30'));
});
test('Belastung: keine Angabe ist nicht 0', () => {
  assert.equal(load({}), null); assert.equal(load({ act: { phys: 0 } }), 0); assert.equal(load({ act: { phys: 3, ment: 2 } }), 5);
});
test('Crash-Phasen mit Belastung davor', () => {
  const d = m([{ date: '2026-01-01', act: { phys: 3, ment: 3 } }, { date: '2026-01-03', crash: true }, { date: '2026-01-04', crash: true }, { date: '2026-01-06', crash: true }]);
  const p = crashPhases(d, '2026-01-01', '2026-01-10');
  assert.equal(p.length, 2); assert.equal(p[0].days, 2); assert.deepEqual(p[0].before, [null, 6, null]);
  assert.ok(crashPhases(d, '2026-01-04', '2026-01-10')[0].ongoing);
});
test('Zusammenfassung mittelt nur vorhandene Werte', () => {
  const s = summarize(m([{ date: '2026-01-01', energy: 2 }, { date: '2026-01-02', energy: 4, sym: { a: 8 } }, { date: '2026-01-03', crash: false }]), [{ id: 'a', name: 'A' }], '2026-01-01', '2026-01-05');
  assert.equal(s.energy.avg, 3); assert.equal(s.filled, 3); assert.equal(s.total, 5); assert.equal(s.symptoms[0].strong, 1);
  assert.ok(!hasContent({ date: '2026-01-01', sym: {}, updated: 1 }));
});
test('Backup: hin und zurück, falsches Passwort, neuere Fassung gewinnt', async () => {
  const e = [{ date: '2026-01-01', energy: 0, crash: false, sym: { a: 3 }, act: {}, note: 'Grüße „ä“', updated: 5 }];
  const t = await encrypt(e, { symptoms: [{ id: 'a', name: 'A' }], everyday: 'x' }, 'geheim123');
  assert.ok(!t.includes('energy')); assert.deepEqual((await decrypt(t, 'geheim123')).entries, e);
  await assert.rejects(decrypt(t, 'falsch123'), /Passwort/); await assert.rejects(decrypt('{}', 'x'), /keine Backup/);
  assert.equal(merge(e, [{ ...e[0], updated: 4 }]).length, 0); assert.equal(merge(e, [{ ...e[0], updated: 6 }]).length, 1);
});
test('Import verwirft ungültige Werte', () => {
  assert.equal(cleanEntry({ date: 'x' }), null);
  assert.deepEqual(cleanEntry({ date: '2026-01-01', energy: 99, sym: { a: '<b>', b: 2 }, boese: 1 }), { date: '2026-01-01', sym: { b: 2 }, act: {}, updated: 0 });
});
test('CSV: Formeln werden entschärft', () => assert.match(csv([{ date: '2026-01-01', note: '=1+1' }], []), /"'=1\+1"/));
test('Vergleich: gleich langer Zeitraum davor, nur mit genug Einträgen', () => {
  const l = range('2026-01-01', '2026-01-20').map((date, i) => ({ date, energy: i < 10 ? 6 : 4 }));
  const p = previous(m(l), [], '2026-01-11', '2026-01-20');
  assert.deepEqual([p.from, p.to, p.energy.avg, p.usable], ['2026-01-01', '2026-01-10', 6, true]);
  assert.ok(!previous(m(l.slice(7)), [], '2026-01-11', '2026-01-20').usable);
  assert.ok(!comparable({ n: 10 }, undefined)); assert.ok(!comparable({ n: 10 }, { n: 4 }));
});
test('Medikamente: Dosisänderung, Ende, unbekannter Beginn', async () => {
  const l = [{ id: 'a', name: 'X', dose: '5 mg', from: '2026-01-02', to: '2026-01-09' }, { id: 'b', name: 'X', dose: '10 mg', from: '2026-01-10', to: '2026-01-15' }, { id: 'c', name: 'Y', dose: '', from: '', to: '' }];
  assert.deepEqual(medEvents(l, '2026-01-01', '2026-01-31', addDays).map(e => e.text), ['X 5 mg begonnen', 'X: 5 mg → 10 mg', 'X 10 mg, letzter Tag']);
  assert.deepEqual(medsIn(l, '2026-01-16', '2026-01-31').map(x => x.id), ['c']);
  const t = await encrypt([], { symptoms: [], meds: l, everyday: '' }, 'geheim123');
  assert.equal((await decrypt(t, 'geheim123')).meds.length, 3);
  const alt = await encrypt([], { symptoms: [], everyday: '' }, 'geheim123'); assert.deepEqual((await decrypt(alt, 'geheim123')).meds, []);
  assert.equal(mergeMeds([{ id: 'a', dose: '1', updated: 2 }], [{ id: 'a', dose: '2', updated: 1 }])[0].dose, '1');
});
test('Crash-Details: prüfen, zusammenführen, alte Einträge ohne Details', async () => {
  assert.equal(cleanPem({ sev: 9, onset: '<b>', types: ['x'] }), undefined);
  assert.deepEqual(cleanEntry({ date: '2026-01-01', crash: true, pem: { sev: 2, types: ['ment', 'phys', 'x'] } }).pem, { sev: 2, types: ['phys', 'ment'] });
  assert.equal(cleanEntry({ date: '2026-01-01', crash: false, pem: { sev: 2 } }).pem, undefined);
  const d = m([{ date: '2026-01-03', crash: true, pem: { sev: 1, onset: 'folgetag', types: ['phys'] } }, { date: '2026-01-04', crash: true, pem: { sev: 3 } }, { date: '2026-01-06', crash: true }]);
  const p = crashPhases(d, '2026-01-01', '2026-01-10');
  assert.equal(p[0].pem.sev, 3); assert.equal(crashText(p[0].pem).onset, 'am nächsten Tag'); assert.equal(crashText(p[1].pem).types, '');
  assert.match(csv([...d.values()], []), /"schwer"/);
});
test('Tätigkeiten: aufräumen und vorschlagen', () => {
  assert.deepEqual(cleanDid([' Einkaufen ', 'einkaufen', 5, '', 'A  B']), ['Einkaufen', 'A B']); assert.equal(cleanDid([]), undefined);
  const l = [{ date: '2026-01-01', did: ['Uralt'] }, { date: '2026-04-01', did: ['Kochen', 'Arzt'] }, { date: '2026-04-02', did: ['kochen', 'Lesen'] }, { date: '2026-04-09', did: ['Zukunft'] }];
  assert.deepEqual(suggest(l, '2026-04-03'), ['kochen', 'Lesen', 'Arzt']);
  assert.deepEqual(suggest(l, '2026-04-03', 'URA'), ['Uralt']);
  assert.ok(hasContent({ date: '2026-04-01', did: ['Arzt'] }));
});
test('Zeitfenster: Phasen, Mitternacht, Kalenderdatei', () => {
  const s = new Date(2026, 0, 5, 15, 0).getTime(), w = { id: 'a', s, m: 45, n: 'Geheim' }, t = n => s + n * 60000;
  assert.deepEqual([-1, 0, 34, 35, 44, 45].map(n => phase(w, t(n))), ['vorher', 'laeuft', 'laeuft', 'abschied', 'abschied', 'vorbei']);
  const late = new Date(2026, 0, 5, 23, 50).getTime(); assert.equal(startAt('00:15', late), new Date(2026, 0, 6, 0, 15).getTime()); assert.equal(startAt('23:45', late), new Date(2026, 0, 5, 23, 45).getTime());
  const f = ics(w, t(-5)); assert.equal(f.match(/BEGIN:VEVENT/g).length, 2); assert.ok(!f.includes('Geheim')); assert.ok(f.includes('DTSTART:' + new Date(leave(w)).toISOString().slice(0, 19).replace(/[-:]/g, '') + 'Z'));
  assert.equal(ics(w, t(40)).match(/BEGIN:VEVENT/g).length, 1); assert.equal(end(w), t(45));
  assert.equal(cleanWin([{ id: 'a', s, m: 2 }, { id: '<', s, m: 30 }]), undefined); assert.deepEqual(cleanWin([{ ...w, a: 70, x: 1 }]), [{ ...w, a: 70 }]);
});
