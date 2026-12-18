import { el, button, slider, choice, multi, field, parseNumber, say, dialog, confirmBox, offerFile } from './ui.js';
import { openStore, memoryStore, MAX_SYMPTOMS, DEFAULTS } from './store.js';
import { today, addDays, diffDays, isDate, fmtLong, fmtDay, fmtShort, fmtFull, iso } from './dates.js';
import { LEVELS, ACTS, hasContent, load, num, summarize, previous, comparable, de } from './stats.js';
import { medsIn, medEvents, medLabel } from './meds.js';
import { SEVERITY, DURATION, ONSET, TYPES, crashText, cleanPem } from './crash.js';
import { suggest, cleanDid, tidy, same, MAX_DID } from './did.js';
import { clock, end, leave, phase, left, startAt, winText, ics, MAX_WIN, DEFAULT_MESSAGE } from './window.js';
import { chart, panels } from './chart.js';
import { encrypt, decrypt, merge, mergeMeds, csv } from './backup.js';
import { CARDS, CHECKED, sourcesOf } from './guide.js';
import { buildReport } from './report.js';
import { demoData } from './demo.js';

const demo = new URLSearchParams(location.search).get('demo') === '1';
const installed = navigator.standalone === true || matchMedia('(display-mode: standalone)').matches;
const isIOS = /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
const main = document.getElementById('main');
let store, settings, byDate, view = 'heute', day = today(), lastToday = day, span = 30, guideCard = null, reportState = null;

const activeSymptoms = () => settings.symptoms.filter(s => !s.hidden);
const sorted = () => [...byDate.values()].sort((a, b) => a.date < b.date ? -1 : 1);
const failed = e => { console.error(e); say('Speichern hat nicht geklappt. Bitte die App neu öffnen.'); };
const saveSettings = patch => { Object.assign(settings, patch); return store.putSettings(settings).catch(failed); };
let persistAsked = false;
function save(date, patch) {
  const e = { date, ...byDate.get(date), ...patch, updated: Date.now() };
  for (const k of Object.keys(e)) if (e[k] === undefined) delete e[k];
  if (!persistAsked && !demo) { persistAsked = true; navigator.storage?.persist?.().catch(() => {}); }
  if (hasContent(e)) { byDate.set(date, e); store.putEntries([e]).catch(failed); }
  else { byDate.delete(date); store.removeEntry(date).catch(failed); }
}
const saveIn = (date, group, key, v) => { const g = { ...byDate.get(date)?.[group] }; if (v === undefined) delete g[key]; else g[key] = v; save(date, { [group]: g }); };
const theme = () => { if (settings.theme === 'auto') delete document.documentElement.dataset.theme; else document.documentElement.dataset.theme = settings.theme; };

// --- Eintragen ---
function numberInput(value, min, max, mode, oninput) {
  const i = el('input', { type: 'text', inputMode: mode, value: num(value) ? de(value, 2) : '', autocomplete: 'off' });
  i.addEventListener('input', () => { const v = parseNumber(i.value, min, max); i.setAttribute('aria-invalid', v === null); if (v !== null) oninput(v); });
  i.addEventListener('blur', () => { if (parseNumber(i.value, min, max) === null) say(`Bitte eine Zahl von ${min} bis ${max} eintragen.`); });
  return i;
}
/** Freiwillige Details, nur bei „Crash: Ja“. Fragen zum Beginn stehen nur am ersten Tag einer Phase. */
function crashDetails(date) {
  const box = el('div', {});
  let kept = byDate.get(date)?.pem;
  const put = patch => { kept = cleanPem({ ...kept, ...patch }); save(date, { pem: kept }); };
  const show = () => {
    if (!byDate.get(date)?.crash) { box.replaceChildren(); return; }
    const before = byDate.get(addDays(date, -1))?.crash, p = kept || {}, first = !before || p.onset || p.types;
    box.replaceChildren(el('details', { className: 'crashbox', open: !!kept }, el('summary', {}, 'Details zum Crash'),
      el('p', { className: 'hint' }, 'Freiwillig. Geht auch später, wenn es dir besser geht.'),
      choice({ label: 'Wie stark?', options: SEVERITY, value: p.sev, onchange: v => put({ sev: v }) }),
      choice({ label: 'Wie lange an diesem Tag?', options: DURATION, value: p.dur, onchange: v => put({ dur: v }) }),
      first ? multi({ label: 'Was war davor anstrengend?', options: TYPES, value: p.types, onchange: v => put({ types: v }) }) : null,
      first ? choice({ label: 'Wann danach ging es los?', cls: 'wrap', options: ONSET, value: p.onset, onchange: v => put({ onset: v }) }) : null,
      first ? null : el('p', { className: 'hint' }, 'Was davor war, trägst du am ersten Crash-Tag ein.')));
  };
  show();
  // Versehentlich „Nein“ getippt? Solange der Tag offen ist, kommen die Details mit „Ja“ zurück.
  return { box, toggle: v => { save(date, { crash: v, pem: v ? kept : undefined }); show(); } };
}
// --- Zeitfenster ---
const putWin = (date, list) => { save(date, { win: list.length ? list : undefined }); if (view === 'heute' && day === date) render(false); };
const winsOf = date => byDate.get(date)?.win || [];
const setWin = (date, w) => putWin(date, winsOf(date).map(x => x.id === w.id ? w : x));
const dropWin = (date, id) => putWin(date, winsOf(date).filter(x => x.id !== id));
function planDialog(date) {
  dialog('Zeitfenster planen', close => {
    const now = Date.now(), soon = new Date(Math.ceil(now / 3e5) * 3e5), err = el('p', { className: 'error', role: 'alert' });
    const name = el('input', { type: 'text', maxLength: 40, autocomplete: 'off' }), at = el('input', { type: 'time', value: `${String(soon.getHours()).padStart(2, '0')}:${String(soon.getMinutes()).padStart(2, '0')}` });
    const own = el('input', { type: 'text', inputMode: 'numeric', autocomplete: 'off' }); let mins;
    const pick = choice({ label: 'Wie lange möchtest du?', cls: 'wrap', options: [15, 30, 45, 60, 90, 120].map(n => [n, `${n} Min.`]), onchange: v => { mins = v; own.value = ''; } });
    own.addEventListener('input', () => { mins = undefined; pick.querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', 'false')); });
    const ok = () => {
      const m = own.value.trim() ? parseNumber(own.value, 5, 720) : mins;
      if (!Number.isInteger(m)) { err.textContent = own.value.trim() ? 'Bitte ganze Minuten von 5 bis 720 eintragen.' : 'Bitte eine Dauer wählen.'; return; }
      if (!/^\d\d:\d\d/.test(at.value)) { err.textContent = 'Bitte einen Beginn eintragen.'; return; }
      const w = { id: newId(), s: startAt(at.value, Date.now()), m, ...(name.value.trim() ? { n: name.value.trim() } : {}) };
      if (end(w) <= Date.now()) { err.textContent = 'Dieses Zeitfenster ist schon vorbei.'; return; }
      putWin(date, [...winsOf(date), w]); winDialog(w);
    };
    return [field('Was hast du vor? (freiwillig)', name), field('Beginn', at), pick, field('Oder eigene Dauer in Minuten', own), err, el('div', { className: 'actions' }, button('Abbrechen', close), button('Weiter', ok, 'primary'))];
  });
}
function winDialog(w) {
  dialog(`${clock(w.s)} bis ${clock(end(w))} Uhr`, close => {
    const stop = clock(end(w)), text = el('textarea', { rows: 4, maxLength: 300, value: (settings.message || DEFAULT_MESSAGE).replaceAll('{ende}', stop), onchange: e => saveSettings({ message: e.target.value.trim().replaceAll(stop, '{ende}') }) });
    const send = async () => {
      const t = text.value.trim(); if (!t) return;
      try { if (navigator.share) await navigator.share({ text: t }); else { await navigator.clipboard.writeText(t); say('Nachricht kopiert.'); } }
      catch (e) { if (e.name !== 'AbortError') say('Das hat nicht geklappt. Du kannst den Text markieren und kopieren.'); }
    };
    const remind = () => offerFile(new Blob([ics(w, Date.now())], { type: 'text/calendar' }), 'zeitfenster.ics', 'Öffne die Datei mit dem Kalender und füge die Termine hinzu. Erst dann erinnert dich dein Handy.', () => winDialog(w));
    return [el('h3', {}, 'Erinnern lassen'), el('p', {}, leave(w) > Date.now() ? `Um ${clock(leave(w))} Uhr zum Verabschieden und um ${stop} Uhr am Ende. Die App selbst kann nicht klingeln.` : `Um ${stop} Uhr am Ende. Die App selbst kann nicht klingeln.`),
      el('div', { className: 'stack' }, button('In den Kalender', remind, 'primary')), el('p', { className: 'hint' }, 'Klappt das nicht, stell dir zu diesen Zeiten Wecker.'),
      el('h3', {}, 'Vorher Bescheid sagen'), field('Deine Nachricht', text), el('div', { className: 'stack' }, button('Nachricht teilen', send)), el('div', { className: 'actions' }, button('Fertig', () => { close(); scrollTo(0, 0); }))];
  });
}
/** Karte oben auf der Seite: läuft gerade, kommt noch, oder die eine Frage danach. */
function winCard(date, w) {
  const box = el('section', { className: 'win' }), name = w.n || 'Treffen'; let last;
  const paint = () => {
    const now = Date.now(), p = phase(w, now);
    if (p === 'vorbei') {
      if (last === p) return; last = p;
      const own = el('input', { type: 'text', inputMode: 'numeric', autocomplete: 'off', 'aria-label': 'Dauer in Minuten', placeholder: 'Minuten' }), done = a => setWin(date, { ...w, a });
      box.replaceChildren(el('h2', {}, `${name}: Wie lange war es wirklich?`), el('p', { className: 'hint' }, `Geplant waren ${w.m} Minuten. Nur für deinen Überblick.`),
        el('div', { className: 'chips' }, button('wie geplant', () => done(w.m)), ...[15, 30, 60].map(n => button(`${n} Min. länger`, () => done(w.m + n))), button('fand nicht statt', () => dropWin(date, w.id))),
        el('div', { className: 'edit' }, own, button('Eintragen', () => { const v = parseNumber(own.value, 1, 1440); if (Number.isInteger(v)) done(v); else say('Bitte ganze Minuten eintragen.'); })));
      return;
    }
    const line = p === 'vorher' ? `beginnt in ${left(w.s, now)}` : p === 'abschied' ? `Zeit zum Verabschieden, noch ${left(end(w), now)}` : `noch ${left(end(w), now)}`;
    if (last === p) { box.querySelector('.left').textContent = line; return; } last = p;
    box.replaceChildren(el('p', { className: 'label' }, name), el('p', { className: 'until' }, p === 'vorher' ? `${clock(w.s)} bis ${clock(end(w))} Uhr` : `bis ${clock(end(w))} Uhr`), el('p', { className: 'left' }, line),
      el('div', { className: 'actions' }, button('Erinnerung, Nachricht', () => winDialog(w)), p === 'vorher' ? button('Löschen', () => dropWin(date, w.id)) : button('Jetzt beenden', () => setWin(date, { ...w, a: Math.max(1, Math.round((Date.now() - w.s) / 60000)) }))));
  };
  paint();
  const t = setInterval(() => { if (box.isConnected) paint(); else clearInterval(t); }, 10000);
  return box;
}
function winList(date) {
  const done = winsOf(date).filter(w => w.a);
  return el('div', { className: 'stack' }, done.map(w => button([winText(w), el('span', {}, 'Antippen zum Ändern')], () => dialog(w.n || 'Treffen', close => [el('p', {}, winText(w)),
    el('div', { className: 'actions' }, button('Schließen', close), button('Dauer ändern', () => { close(); const { a, ...open } = w; setWin(date, open); }), button('Löschen', () => { close(); dropWin(date, w.id); }, 'danger'))]), 'med')),
    date === today() && winsOf(date).length < MAX_WIN ? button('Zeitfenster für ein Treffen planen', () => planDialog(date)) : null);
}
/** Tätigkeiten des Tages. Chips sind Vorschläge aus früheren Tagen, Antippen trägt sie ein oder nimmt sie zurück. */
function didBox(date) {
  const chips = el('div', { className: 'chips' }), all = () => [...byDate.values()], mine = () => byDate.get(date)?.did || [];
  let shown = [];
  const put = list => save(date, { did: cleanDid(list) });
  const input = el('input', { type: 'text', maxLength: 40, placeholder: 'Neue Tätigkeit', autocomplete: 'off', enterKeyHint: 'done', 'aria-label': 'Neue Tätigkeit' });
  const paint = () => {
    const q = tidy(input.value), list = q ? suggest(all(), date, q) : shown;
    chips.replaceChildren(...list.map(t => { const on = mine().some(x => same(x, t)), b = button(t, () => {
      if (on) put(mine().filter(x => !same(x, t))); else if (mine().length >= MAX_DID) { say(`Höchstens ${MAX_DID} pro Tag.`); return; } else put([...mine(), t]);
      if (q) { input.value = ''; if (!shown.some(x => same(x, t))) shown = [t, ...shown]; }
      paint(); [...chips.children].find(c => c.textContent === t)?.focus({ preventScroll: true });
    }); b.setAttribute('aria-pressed', on); return b; }));
  };
  const add = () => {
    const t = tidy(input.value); if (!t) { input.focus(); return; }
    if (mine().length >= MAX_DID) { say(`Höchstens ${MAX_DID} pro Tag.`); return; }
    const known = suggest(all(), date, t, 50).find(x => same(x, t)) || t;
    put([...mine(), known]); if (!shown.some(x => same(x, known))) shown = [known, ...shown];
    input.value = ''; paint();
  };
  input.addEventListener('input', paint);
  input.addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); add(); } });
  const tips = suggest(all(), date); shown = [...mine().filter(t => !tips.some(x => same(x, t))), ...tips]; paint();
  return el('div', { className: 'did', role: 'group', 'aria-label': 'Was hast du gemacht?' }, el('span', { className: 'label' }, 'Was hast du gemacht?'), chips, el('div', { className: 'edit' }, input, button('Hinzufügen', add)));
}
function viewToday() {
  const date = day, e = byDate.get(date) || {}, isToday = date === today();
  const go = d => { day = d; render(); };
  const picker = el('input', { type: 'date', value: date, max: today(), 'aria-label': 'Anderen Tag wählen', onchange: ev => { if (isDate(ev.target.value) && ev.target.value <= today()) go(ev.target.value); } });
  const next = button('›', () => go(addDays(date, 1)), 'round'); next.disabled = isToday; next.setAttribute('aria-label', 'Nächster Tag');
  const prev = button('‹', () => go(addDays(date, -1)), 'round'); prev.setAttribute('aria-label', 'Vorheriger Tag');
  const more = !!(num(e.sleepH) || num(e.pulse) || e.med || e.note);
  const syms = activeSymptoms(), crash = crashDetails(date);
  const age = settings.lastBackup ? diffDays(iso(new Date(settings.lastBackup)), today()) : null;
  const due = !demo && byDate.size >= 7 && (age === null || age >= 14);
  return [
    el('header', { className: 'day' }, prev, el('div', { className: 'daytitle' }, el('h1', {}, isToday ? 'Heute' : fmtLong(date)), isToday ? el('p', {}, fmtLong(date)) : button('Zu heute', () => go(today()), 'link')), next),
    ...winsOf(date).filter(w => !w.a).map(w => winCard(date, w)),
    el('section', {},
      slider({ label: 'Energie', low: 'leer', high: 'voll', value: e.energy, onchange: v => save(date, { energy: v }) }),
      choice({ label: 'Crash', cls: 'crashchoice', options: [[false, 'Nein'], [true, 'Ja']], value: e.crash, onchange: crash.toggle }), crash.box,
      el('p', { className: 'hint' }, 'An schlechten Tagen reichen diese zwei Angaben. Alles wird sofort gespeichert.')),
    el('section', {}, el('h2', {}, 'Schlaf'), slider({ label: 'Qualität der letzten Nacht', low: 'schlecht', high: 'erholsam', value: e.sleepQ, onchange: v => save(date, { sleepQ: v }) })),
    el('section', {}, el('h2', {}, 'Beschwerden'), syms.map(s => slider({ label: s.name, low: 'keine', high: 'sehr stark', value: e.sym?.[s.id], onchange: v => saveIn(date, 'sym', s.id, v) })),
      syms.length ? null : button('Beschwerden festlegen', () => { view = 'mehr'; render(); })),
    el('section', {}, el('h2', {}, 'Aktivität'), didBox(date), winList(date), el('p', { className: 'hint' }, 'Wie anstrengend war der Tag für dich? Es zählt, wie viel Kraft es gekostet hat, nicht wie lange es gedauert hat.'), ACTS.map(([k, t]) => choice({ label: t, options: LEVELS.map((l, i) => [i, l]), value: e.act?.[k], onchange: v => saveIn(date, 'act', k, v) }))),
    el('details', { open: more }, el('summary', {}, 'Mehr eintragen'),
      el('div', { className: 'pair' }, field('Schlaf in Stunden', numberInput(e.sleepH, 0, 24, 'decimal', v => save(date, { sleepH: v }))), field('Ruhepuls', numberInput(e.pulse, 20, 250, 'numeric', v => save(date, { pulse: v })))),
      field('Besonderes', el('textarea', { rows: 2, maxLength: 500, value: e.med || '', oninput: ev => save(date, { med: ev.target.value || undefined }) }), 'Termine, Infekte, einmalige Medikamente. Steht im Arztbericht. Dauerhafte Medikamente trägst du unter „Mehr“ ein.'),
      field('Notiz', el('textarea', { rows: 3, maxLength: 5000, value: e.note || '', oninput: ev => save(date, { note: ev.target.value || undefined }) }), 'Nur für dich, außer du nimmst sie in den Bericht auf.')),
    due ? el('section', { className: 'notice' }, el('p', {}, age === null ? 'Es gibt noch kein Backup.' : `Das letzte Backup ist ${age} Tage alt.`), button('Backup machen', backupDialog)) : null,
    el('div', { className: 'foot' }, field('Anderen Tag öffnen', picker), hasContent(e) ? button('Eintrag dieses Tages löschen', () => confirmBox('Eintrag löschen?', `Alle Angaben vom ${fmtFull(date)} werden gelöscht. Das lässt sich nicht rückgängig machen.`, 'Löschen', async () => { byDate.delete(date); await store.removeEntry(date).catch(failed); render(); }), 'link') : null),
  ];
}

// --- Verlauf ---
const seg = (options, value, onpick, label) => el('div', { className: 'seg', role: 'group', 'aria-label': label }, options.map(([v, t]) => { const b = button(t, () => onpick(v)); b.setAttribute('aria-pressed', v === value); return b; }));
const crashLine = p => { const t = crashText(p); return ['Crash', [t.sev, t.dur, t.types && `davor: ${t.types}`, t.onset && `begann ${t.onset === 'weiß nicht' ? 'unklar wann' : t.onset}`].filter(Boolean).join(' · ')].join(': '); };
function viewHistory() {
  const to = today(), from = addDays(to, 1 - span), list = sorted().filter(e => e.date >= from && e.date <= to).reverse();
  const head = [el('h1', {}, 'Verlauf'), seg([[14, '14 Tage'], [30, '30 Tage'], [90, '90 Tage']], span, v => { span = v; render(false); }, 'Zeitraum')];
  if (!list.length) return [...head, el('p', { className: 'blank' }, 'In diesem Zeitraum gibt es noch keine Einträge. Nach ein paar Tagen siehst du hier den Verlauf.')];
  const ps = panels(activeSymptoms()).filter((p, i) => i < 3 || list.some(e => num(p.get(e))));
  const events = medEvents(settings.meds, from, to, addDays);
  const read = el('div', { className: 'readout', 'aria-live': 'polite' });
  const open = d => { day = d; view = 'heute'; render(); };
  const c = chart(byDate, ps, from, to, events, d => {
    const e = byDate.get(d);
    read.replaceChildren(el('div', { className: 'row' }, el('strong', {}, fmtDay(d) + (e?.crash ? ' · Crash' : '')), button('Öffnen', () => open(d), 'link')),
      el('p', {}, e ? ps.map(p => `${p.name} ${de(p.get(e))}`).join(' · ') : 'Kein Eintrag'), ...(e?.did ? [el('p', {}, `Gemacht: ${e.did.join(', ')}`)] : []), ...(e?.win ? [el('p', {}, `Zeitfenster: ${e.win.map(winText).join('; ')}`)] : []), ...(e?.crash && e.pem ? [el('p', {}, crashLine(e.pem))] : []), ...events.filter(v => v.date === d).map(v => el('p', {}, v.text)));
  });
  c.select(list[0].date);
  const row = e => el('tr', {}, el('th', { scope: 'row' }, button(fmtDay(e.date), () => open(e.date), 'link')), el('td', {}, de(e.energy)), el('td', {}, de(e.sleepQ)), el('td', {}, de(load(e))), el('td', {}, e.crash ? 'ja' : ''));
  const body = el('tbody', {}, list.slice(0, 10).map(row));
  const all = list.length > 10 ? button(`Alle ${list.length} Einträge zeigen`, () => { body.replaceChildren(...list.map(row)); all.remove(); }) : null;
  return [...head, read, el('p', { className: 'legend' }, el('span', { className: 'swatch' }), 'Crash-Tag. Tippe in das Diagramm, um einen Tag zu sehen.'), c.svg,
    events.length ? el('p', { className: 'legend' }, el('span', { className: 'dash' }), 'Medikament geändert') : null,
    events.length ? el('ul', { className: 'events' }, events.map(v => el('li', {}, el('span', {}, fmtShort(v.date)), el('span', {}, v.text)))) : null,
    el('p', { className: 'hint' }, 'Belastung ist die Summe aus körperlicher, geistiger und sozialer Aktivität, je 0 bis 3. Sieh dir die ein bis drei Tage vor einem Crash an. Ein zeitlicher Zusammenhang ist noch kein Beweis.'),
    el('table', {}, el('thead', {}, el('tr', {}, ['Tag', 'Energie', 'Schlaf', 'Belastung', 'Crash'].map(t => el('th', { scope: 'col' }, t)))), body), all];
}

// --- Bericht ---
function viewReport() {
  reportState ??= { from: addDays(today(), -89), to: today(), name: '', withNotes: false };
  const r = reportState, box = el('div', { className: 'preview' });
  const refresh = () => {
    if (!isDate(r.from) || !isDate(r.to) || r.from > r.to || diffDays(r.from, r.to) > 730) { box.replaceChildren(el('p', {}, 'Bitte einen Zeitraum von höchstens zwei Jahren wählen, bei dem „von“ vor „bis“ liegt.')); make.disabled = true; return; }
    const s = summarize(byDate, settings.symptoms, r.from, r.to), b = previous(byDate, settings.symptoms, r.from, r.to); make.disabled = !s.filled;
    const pct = x => `${x.filled ? Math.round(x.crashDays / x.filled * 100) : 0} %`;
    const avg = (now, old) => [de(now.avg), b.usable && comparable(now, old) ? `davor ${de(old.avg)}` : ''];
    const rows = [['Tage eingetragen', `${s.filled} von ${s.total}`], ['Crash-Tage', `${s.crashDays} (${pct(s)})`, b.usable ? `davor ${pct(b)}` : ''], ['Energie im Mittel', ...avg(s.energy, b.energy)], ['Schlafqualität im Mittel', ...avg(s.sleepQ, b.sleepQ)], ...s.symptoms.map(x => [`${x.name} im Mittel`, ...avg(x, b.symptoms.find(y => y.id === x.id))])];
    box.replaceChildren(...(s.filled ? [el('dl', {}, rows.map(([t, v, old]) => el('div', {}, el('dt', {}, t), el('dd', {}, v, old ? el('span', { className: 'before' }, ` · ${old}`) : null)))),
      el('p', { className: 'hint' }, b.usable ? `„Davor“ sind die ${b.total} Tage vor diesem Zeitraum, ${b.filled} davon eingetragen. Crash-Tage in Prozent der eingetragenen Tage.` : `Für einen Vergleich mit den ${b.total} Tagen davor gibt es noch zu wenige Einträge.`)] : [el('p', {}, 'In diesem Zeitraum gibt es keine Einträge.')]));
  };
  const make = button('PDF erstellen', () => {
    try {
      const blob = buildReport({ sum: summarize(byDate, settings.symptoms, r.from, r.to), prev: previous(byDate, settings.symptoms, r.from, r.to), meds: medsIn(settings.meds, r.from, r.to), events: medEvents(settings.meds, r.from, r.to, addDays), byDate, name: r.name.trim(), everyday: settings.everyday, withNotes: r.withNotes });
      offerFile(blob, `Verlaufsbericht ${r.from} bis ${r.to}.pdf`, 'Der Bericht ist nicht verschlüsselt. Teile ihn nur mit Personen, die ihn sehen sollen.');
    } catch (e) { console.error(e); say('Der Bericht konnte nicht erstellt werden.'); }
  }, 'primary wide');
  const date = k => el('input', { type: 'date', value: r[k], max: today(), onchange: e => { r[k] = e.target.value; refresh(); } });
  const presets = [[30, '30 Tage'], [90, '90 Tage'], [180, '6 Monate']], cur = r.to === today() ? diffDays(r.from, r.to) + 1 : 0;
  refresh();
  return [el('h1', {}, 'Arztbericht'), el('p', { className: 'lead' }, 'Fasst einen Zeitraum kompakt als PDF zusammen.'),
    seg(presets, cur, n => { r.to = today(); r.from = addDays(r.to, 1 - n); render(false); }, 'Zeitraum'),
    el('div', { className: 'pair' }, field('Von', date('from')), field('Bis', date('to'))), box,
    field('Was geht im Alltag nicht mehr oder nur eingeschränkt?', el('textarea', { rows: 4, maxLength: 600, value: settings.everyday, oninput: e => saveSettings({ everyday: e.target.value }) }), 'Wird gespeichert und in jeden Bericht übernommen.'),
    field('Name für den Bericht (freiwillig)', el('input', { type: 'text', maxLength: 60, value: r.name, autocomplete: 'off', oninput: e => { r.name = e.target.value; } }), 'Wird nicht gespeichert.'),
    el('label', { className: 'check' }, el('input', { type: 'checkbox', checked: r.withNotes, onchange: e => { r.withNotes = e.target.checked; } }), 'Persönliche Notizen aufnehmen'), make];
}

// --- Backup ---
function backupDialog() {
  dialog('Backup machen', close => {
    const a = el('input', { type: 'password', autocomplete: 'new-password' }), b = el('input', { type: 'password', autocomplete: 'new-password' }), err = el('p', { className: 'error', role: 'alert' });
    const go = button('Backup erstellen', async () => {
      if (a.value.length < 8) { err.textContent = 'Bitte mindestens 8 Zeichen verwenden.'; return; }
      if (a.value !== b.value) { err.textContent = 'Die Passwörter sind nicht gleich.'; return; }
      go.disabled = true; go.textContent = 'Wird verschlüsselt …';
      try {
        const text = await encrypt(sorted(), settings, a.value);
        offerFile(new Blob([text], { type: 'application/json' }), `tagebuch-backup-${today()}.json`, 'Lege die Datei an einem Ort ab, der nicht nur auf diesem Handy ist, zum Beispiel in iCloud Drive.', async () => { if (!demo) await saveSettings({ lastBackup: Date.now() }); render(false); });
      } catch (e) { console.error(e); err.textContent = 'Das Backup konnte nicht erstellt werden.'; go.disabled = false; go.textContent = 'Backup erstellen'; }
    }, 'primary');
    return [el('p', {}, 'Die Datei wird mit einem Passwort verschlüsselt. Ohne das Passwort kann sie niemand öffnen, auch du nicht. Bewahre es gut auf.'), field('Passwort', a), field('Passwort wiederholen', b), err, el('div', { className: 'actions' }, button('Abbrechen', close), go)];
  });
}
function restoreDialog() {
  dialog('Backup einspielen', close => {
    const f = el('input', { type: 'file' }), p = el('input', { type: 'password', autocomplete: 'off' }), err = el('p', { className: 'error', role: 'alert' });
    const go = button('Einspielen', async () => {
      if (!f.files[0]) { err.textContent = 'Bitte zuerst die Datei auswählen.'; return; }
      go.disabled = true; err.textContent = '';
      try {
        const d = await decrypt(await f.files[0].text(), p.value), list = merge([...byDate.values()], d.entries);
        await store.putEntries(list); list.forEach(e => byDate.set(e.date, e));
        const known = new Set(settings.symptoms.map(s => s.id)); let room = MAX_SYMPTOMS - activeSymptoms().length;
        const added = d.symptoms.filter(s => !known.has(s.id)).map(s => s.hidden || room-- > 0 ? s : { ...s, hidden: true });
        await saveSettings({ symptoms: [...settings.symptoms, ...added], meds: mergeMeds(settings.meds, d.meds), everyday: settings.everyday || d.everyday, setupDone: true });
        close(); render(); say(list.length === 1 ? '1 Tag übernommen.' : `${list.length} Tage übernommen.`);
      } catch (e) { err.textContent = e.message || 'Das hat nicht geklappt.'; go.disabled = false; }
    }, 'primary');
    return [el('p', {}, 'Vorhandene Einträge bleiben erhalten. Gibt es einen Tag doppelt, gilt die zuletzt geänderte Fassung.'), field('Backup-Datei', f), field('Passwort', p), err, el('div', { className: 'actions' }, button('Abbrechen', close), go)];
  });
}

// --- Medikamente ---
const putMeds = async list => { await saveSettings({ meds: list }); render(false); };
function medDialog(med) {
  dialog(med ? 'Medikament bearbeiten' : 'Medikament hinzufügen', close => {
    const name = el('input', { type: 'text', maxLength: 60, value: med?.name || '', autocomplete: 'off' }), dose = el('input', { type: 'text', maxLength: 60, value: med?.dose || '', autocomplete: 'off' });
    const from = el('input', { type: 'date', value: med?.from || '' }), to = el('input', { type: 'date', value: med?.to || '' }), err = el('p', { className: 'error', role: 'alert' });
    const ok = async () => {
      if (!name.value.trim()) { err.textContent = 'Bitte einen Namen eintragen.'; name.focus(); return; }
      if (from.value && to.value && from.value > to.value) { err.textContent = 'Der letzte Tag liegt vor dem Beginn.'; return; }
      const m = { id: med?.id || newId(), name: name.value.trim(), dose: dose.value.trim(), from: from.value, to: to.value, updated: Date.now() };
      close(); await putMeds(med ? settings.meds.map(x => x.id === m.id ? m : x) : [...settings.meds, m]);
    };
    return [field('Name', name), field('Dosis', dose, 'Zum Beispiel 5 mg morgens'), field('Seit', from, 'Leer lassen, wenn du es nicht mehr weißt.'), field('Letzter Tag', to, 'Leer lassen, solange du es nimmst.'), err,
      med && !med.to ? button('Neue Dosis eintragen', () => doseDialog(med), 'wide') : null,
      el('div', { className: 'actions' }, button('Abbrechen', close), button('Speichern', ok, 'primary')),
      med ? button('Aus der Liste löschen', () => confirmBox('Medikament löschen?', `${medLabel(med)} verschwindet auch aus Verlauf und Berichten. Hast du es nur abgesetzt, trag stattdessen den letzten Tag ein.`, 'Löschen', () => putMeds(settings.meds.filter(x => x.id !== med.id))), 'link') : null];
  });
}
function doseDialog(med) {
  dialog(`${med.name}: neue Dosis`, close => {
    const dose = el('input', { type: 'text', maxLength: 60, autocomplete: 'off' }), from = el('input', { type: 'date', value: today() }), err = el('p', { className: 'error', role: 'alert' });
    return [el('p', {}, `Bisher: ${med.dose || 'ohne Angabe'}`), field('Neue Dosis', dose), field('Ab', from), err, el('div', { className: 'actions' }, button('Abbrechen', close), button('Speichern', async () => {
      if (!dose.value.trim()) { err.textContent = 'Bitte die neue Dosis eintragen.'; return; }
      if (!isDate(from.value) || (med.from && from.value <= med.from)) { err.textContent = 'Das Datum muss nach dem bisherigen Beginn liegen.'; return; }
      const t = Date.now(); close();
      await putMeds([...settings.meds.map(x => x.id === med.id ? { ...x, to: addDays(from.value, -1), updated: t } : x), { id: newId(), name: med.name, dose: dose.value.trim(), from: from.value, to: '', updated: t }]);
    }, 'primary'))];
  });
}
function medSection() {
  const now = today(), all = medsIn(settings.meds, '0000-01-01', '9999-12-31'), past = all.filter(m => m.to && m.to < now), current = all.filter(m => !past.includes(m));
  const span = m => [m.from ? `${m.from > now ? 'ab' : 'seit'} ${fmtFull(m.from)}` : 'Beginn unbekannt', m.to ? `bis ${fmtFull(m.to)}` : ''].filter(Boolean).join(', ');
  const item = m => button([medLabel(m), el('span', {}, span(m))], () => medDialog(m), 'med');
  return el('section', {}, el('h2', {}, 'Medikamente'), el('p', { className: 'hint' }, 'Einmal eintragen reicht. Änderungen erscheinen im Verlauf und im Arztbericht.'), current.map(item), button('Medikament hinzufügen', () => medDialog(), 'wide'),
    past.length ? el('details', {}, el('summary', {}, `Beendet (${past.length})`), past.map(item)) : null);
}

// --- Ratgeber ---
function pemFigure() {
  const NS = 'http://www.w3.org/2000/svg', n = (t, a, txt) => { const e = document.createElementNS(NS, t); for (const k in a) e.setAttribute(k, a[k]); if (txt) e.textContent = txt; return e; };
  const s = n('svg', { viewBox: '0 0 320 150', class: 'chart scheme', role: 'img', 'aria-label': 'Schema: Am Montag ist die Belastung hoch, am Dienstag ist die Energie noch normal, am Mittwoch und Donnerstag sinkt sie stark.' });
  s.append(n('rect', { x: 160, y: 14, width: 92, height: 106, class: 'crash' }), n('line', { x1: 14, x2: 306, y1: 120, y2: 120, class: 'grid' }), n('rect', { x: 34, y: 62, width: 24, height: 58, rx: 3, class: 'bar' }),
    n('polyline', { points: '14,46 46,46 106,48 150,56 184,100 226,102 262,82 306,62', class: 'line energy' }),
    n('text', { x: 64, y: 100, class: 'name' }, 'Belastung'), n('text', { x: 64, y: 36, class: 'name' }, 'Energie'), n('text', { x: 206, y: 30, class: 'name', 'text-anchor': 'middle' }, 'Crash'));
  ['Mo', 'Di', 'Mi', 'Do', 'Fr'].forEach((t, i) => s.append(n('text', { x: 46 + i * 60, y: 138, class: 'tick', 'text-anchor': 'middle' }, t)));
  return el('figure', {}, s, el('figcaption', { className: 'hint' }, 'Schema, keine echten Messwerte'));
}
function viewGuide() {
  const card = CARDS.find(c => c.id === guideCard), open = id => { guideCard = id; render(); };
  if (!card) return [el('h1', {}, 'Ratgeber'), el('p', { className: 'lead' }, 'Kurz und allgemein, für Menschen mit Long oder Post COVID und ihre Angehörigen.'),
    el('div', { className: 'stack' }, CARDS.map(c => button([c.title, el('span', {}, c.teaser)], () => open(c.id), c.urgent ? 'med urgent' : 'med'))),
    el('p', { className: 'hint' }, 'Der Ratgeber kennt deine Einträge nicht und ersetzt keine ärztliche Beratung. Die Texte sind aus den genannten Quellen zusammengefasst und noch nicht ärztlich gegengelesen.')];
  const block = b => b.h ? el('h2', {}, b.h) : b.list ? el('ul', {}, b.list.map(t => el('li', {}, t))) : b.call ? el('a', { className: `call${b.call === '112' ? ' urgent' : ''}`, href: `tel:${b.call}` }, b.text) : b.figure ? pemFigure() : el('p', {}, b.p);
  return [button('‹ Alle Themen', () => open(null), 'link back'), el('h1', {}, card.title), el('article', {}, card.body.map(block)),
    el('details', {}, el('summary', {}, 'Quellen'), el('ul', {}, sourcesOf(card).map(([t, url]) => el('li', {}, el('a', { href: url, target: '_blank', rel: 'noopener noreferrer' }, t)))), el('p', { className: 'hint' }, `Zuletzt geprüft am ${CHECKED}. Eigene Zusammenfassung, ergänzt um einzelne praktische Alltagstipps. Ersetzt keine ärztliche Beratung.`))];
}

// --- Einstellungen ---
const newId = () => Array.from(crypto.getRandomValues(new Uint8Array(5)), b => b.toString(16).padStart(2, '0')).join('');
function viewMore() {
  const act = activeSymptoms(), hidden = settings.symptoms.filter(s => s.hidden);
  const set = (id, patch) => saveSettings({ symptoms: settings.symptoms.map(s => s.id === id ? { ...s, ...patch } : s) });
  const add = el('input', { type: 'text', maxLength: 40, placeholder: 'Neue Beschwerde', 'aria-label': 'Neue Beschwerde', autocomplete: 'off' });
  const addIt = async () => { const n = add.value.trim(); if (!n) { add.focus(); return; } await saveSettings({ symptoms: [...settings.symptoms, { id: newId(), name: n }] }); render(false); };
  return [el('h1', {}, 'Einstellungen'),
    el('section', {}, el('h2', {}, 'Beschwerden'), el('p', { className: 'hint' }, `Bis zu ${MAX_SYMPTOMS}. Weniger ist leichter durchzuhalten. Für etwas Neues bitte hinzufügen statt umbenennen, sonst bekommen alte Werte den neuen Namen.`),
      act.map(s => el('div', { className: 'edit' }, el('input', { type: 'text', value: s.name, maxLength: 40, 'aria-label': 'Name der Beschwerde', onchange: e => { const n = e.target.value.trim(); if (n) set(s.id, { name: n }); else e.target.value = s.name; } }), button('Ausblenden', async () => { await set(s.id, { hidden: true }); render(false); }))),
      act.length < MAX_SYMPTOMS ? el('div', { className: 'edit' }, add, button('Hinzufügen', addIt)) : null,
      hidden.length ? el('details', {}, el('summary', {}, `Ausgeblendet (${hidden.length})`), hidden.map(s => el('div', { className: 'edit' }, el('span', {}, s.name), button('Einblenden', async () => { if (activeSymptoms().length >= MAX_SYMPTOMS) { say(`Höchstens ${MAX_SYMPTOMS} gleichzeitig.`); return; } await set(s.id, { hidden: false }); render(false); })))) : null),
    medSection(),
    el('section', {}, el('h2', {}, 'Backup'), el('p', {}, settings.lastBackup ? `Letztes Backup: ${new Date(settings.lastBackup).toLocaleDateString('de-DE')}` : 'Noch kein Backup gemacht.'),
      el('p', { className: 'hint' }, 'Die Einträge liegen nur auf diesem Gerät. Wird die App oder werden die Safari-Daten gelöscht, sind sie ohne Backup weg.'),
      el('div', { className: 'stack' }, button('Backup machen', backupDialog, 'primary'), button('Backup einspielen', restoreDialog),
        button('Als Tabelle exportieren', () => offerFile(new Blob([csv(sorted(), settings.symptoms)], { type: 'text/csv' }), `tagebuch-${today()}.csv`, 'Die Tabelle ist nicht verschlüsselt und enthält alle Einträge samt Notizen.')))),
    el('section', {}, el('h2', {}, 'Darstellung'), seg([['auto', 'Wie Handy'], ['light', 'Hell'], ['dark', 'Dunkel']], settings.theme, async v => { await saveSettings({ theme: v }); theme(); render(false); }, 'Darstellung')),
    el('section', {}, el('h2', {}, 'Ausprobieren und Löschen'),
      el('div', { className: 'stack' }, button(demo ? 'Beispielansicht verlassen' : 'Mit Beispieldaten ansehen', () => { location.href = demo ? './' : './?demo=1'; }),
        demo ? null : button('Alle Daten auf diesem Gerät löschen', () => confirmBox('Wirklich alles löschen?', `${byDate.size} Einträge und alle Einstellungen werden von diesem Gerät gelöscht. Ohne Backup lassen sie sich nicht wiederherstellen.`, 'Alles löschen', async () => { await store.clear(); settings = { ...DEFAULTS }; byDate.clear(); view = 'heute'; theme(); render(); }), 'danger')))];
}

// --- Erster Start ---
function viewSetup() {
  if (isIOS && !installed && !setupAnyway) return [el('h1', {}, 'Zuerst auf den Homescreen'),
    el('p', { className: 'lead' }, 'Die App vom Homescreen und Safari speichern getrennt. Leg sie deshalb ab, bevor du etwas einträgst.'),
    el('ol', {}, el('li', {}, 'Diese Seite in Safari öffnen und auf „Teilen“ tippen'), el('li', {}, '„Zum Home-Bildschirm“ wählen'), el('li', {}, 'Die App über das neue Symbol öffnen')),
    el('div', { className: 'stack' }, button('Mit Beispieldaten ansehen', () => { location.href = './?demo=1'; }, 'primary'), button('Trotzdem in Safari nutzen', () => { setupAnyway = true; render(); }))];
  const inputs = ['Zum Beispiel Kopfschmerzen', '', ''].map((p, i) => el('input', { type: 'text', maxLength: 40, placeholder: p, 'aria-label': `Beschwerde ${i + 1}`, autocomplete: 'off' }));
  return [el('h1', {}, 'Was möchtest du beobachten?'), el('p', { className: 'lead' }, 'Trag bis zu drei Beschwerden ein. Energie, Schlaf und Aktivität sind schon dabei. Du kannst alles später ändern.'),
    el('div', { className: 'stack' }, inputs, button('Loslegen', async () => { await saveSettings({ symptoms: inputs.map(i => i.value.trim()).filter(Boolean).map(name => ({ id: newId(), name })), setupDone: true }); render(); }, 'primary'), button('Backup einspielen', restoreDialog)),
    el('p', { className: 'hint' }, 'Deine Einträge bleiben auf diesem Gerät. Es gibt kein Konto und keinen Server.')];
}
let setupAnyway = false;

const VIEWS = { heute: ['Eintragen', viewToday], verlauf: ['Verlauf', viewHistory], bericht: ['Bericht', viewReport], ratgeber: ['Ratgeber', viewGuide], mehr: ['Mehr', viewMore] };
function render(top = true) {
  const setup = !settings.setupDone;
  main.replaceChildren(...(demo ? [el('p', { className: 'demo' }, 'Beispieldaten, frei erfunden. Nichts wird gespeichert. ', el('a', { href: './' }, 'Beenden'))] : []), ...(setup ? viewSetup() : VIEWS[view][1]()).filter(Boolean));
  const nav = document.getElementById('nav'); nav.hidden = setup;
  nav.replaceChildren(...Object.entries(VIEWS).map(([k, [t]]) => { const b = button(t, () => { view = k; if (k === 'heute') day = today(); if (k === 'ratgeber') guideCard = null; render(); }); if (k === view) b.setAttribute('aria-current', 'page'); return b; }));
  if (top) { scrollTo(0, 0); main.focus({ preventScroll: true }); }
}
// Bleibt die App über Mitternacht offen, springt „Heute“ beim nächsten Öffnen auf den neuen Tag.
document.addEventListener('visibilitychange', () => {
  if (document.hidden || !settings) return;
  const t = today(); if (t === lastToday) return;
  const was = lastToday; lastToday = t; reportState = null;
  if (day === was) { day = t; if (!document.getElementById('dialog').open) render(); }
});

try {
  if (demo) { const d = demoData(); store = memoryStore(d.entries, d.settings); } else store = await openStore();
  settings = await store.settings(); byDate = new Map((await store.entries()).map(e => [e.date, e]));
  theme(); render();
} catch (e) {
  console.error(e);
  main.replaceChildren(el('h1', {}, 'Der Speicher ist nicht erreichbar'), el('p', {}, 'Schließe die App ganz und öffne sie neu. Im privaten Modus von Safari kann die App nichts speichern.'));
}
if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(e => console.warn('Offline-Modus nicht verfügbar', e));
