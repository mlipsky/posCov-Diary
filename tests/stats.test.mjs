import test from 'node:test';
import assert from 'node:assert/strict';
import { load, crashPhases, summarize, hasContent } from '../js/stats.js';
import { addDays, range, isDate } from '../js/dates.js';
import { encrypt, decrypt, merge, csv } from '../js/backup.js';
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
