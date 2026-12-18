import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { CARDS, sourcesOf } from '../js/guide.js';
test('Jede Ratgeberkarte hat Quellen und gültige Bausteine', () => {
  for (const c of CARDS) {
    assert.ok(c.sources.length); for (const s of sourcesOf(c)) assert.match(s[1], /^https:/);
    for (const b of c.body) assert.ok(b.p || b.h || b.list || b.figure || (b.call && b.text), c.id);
  }
});
test('Ratgeber hat keinen Zugriff auf Einträge', () => assert.ok(!/^\s*import/m.test(readFileSync(new URL('../js/guide.js', import.meta.url), 'utf8'))));
test('Alle Programmteile sind für den Offline-Betrieb eingetragen', () => {
  const sw = readFileSync(new URL('../sw.js', import.meta.url), 'utf8');
  for (const f of readdirSync(new URL('../js/', import.meta.url))) assert.ok(sw.includes(`'${f.replace('.js', '')}'`), f);
});
