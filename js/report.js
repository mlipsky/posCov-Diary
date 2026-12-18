// Arztbericht als PDF. Beschreibt nur, was eingetragen wurde, und zieht keine medizinischen Schlüsse.
import { Pdf } from './pdf.js';
import { range, today, fmtFull, fmtShort } from './dates.js';
import { num, load, de, comparable } from './stats.js';
import { crashText } from './crash.js';
const BLUE = [.16, .41, .68], TINT = [.97, .86, .78], GRID = .82, SOFT = .35;
export function buildReport({ sum, prev, meds = [], events = [], byDate, name, everyday, withNotes }) {
  const p = new Pdf(), M = p.M, inner = p.W - 2 * M;
  const head = t => { p.need(40); p.y += 17; p.text(t, M, p.y, { size: 11.5, bold: true }); p.y += 6; };
  const para = (t, x = M, w = inner) => p.wrap(t, w, 10).forEach(l => { p.need(14); p.y += 13.5; p.text(l, x, p.y); });
  const more = n => { if (n > 0) { p.need(14); p.y += 13.5; p.text(`und ${n} frühere`, M, p.y, { color: SOFT }); } };
  p.y += 14; p.text('Verlaufsbericht', M, p.y, { size: 20, bold: true });
  p.y += 17; p.text([name, `${fmtFull(sum.from)} bis ${fmtFull(sum.to)}`].filter(Boolean).join(' · '), M, p.y, { size: 11 });
  p.y += 14; p.text('Selbst geführtes Tagebuch. Skalen 0–10: Energie und Schlaf 10 = sehr gut, Beschwerden 10 = sehr stark.', M, p.y, { size: 9, color: SOFT });

  p.y += 16; const cells = [[`${sum.filled} von ${sum.total}`, 'Tage eingetragen'], [`${sum.crashDays}`, `Crash-Tage in ${sum.phases.length} ${sum.phases.length === 1 ? 'Phase' : 'Phasen'}`],
    [de(sum.energy.avg), 'Energie im Mittel'], [sum.sleepH.n ? `${de(sum.sleepQ.avg)} / ${de(sum.sleepH.avg)} h` : de(sum.sleepQ.avg), sum.sleepH.n ? 'Schlafqualität / Dauer' : 'Schlafqualität im Mittel']];
  if (sum.pulse.n) cells.push([de(sum.pulse.avg, 0), 'Ruhepuls im Mittel']);
  const cw = inner / cells.length;
  cells.forEach(([v, l], i) => { p.text(v, M + i * cw, p.y + 16, { size: 15, bold: true }); p.text(l, M + i * cw, p.y + 29, { size: 7.8, color: SOFT }); });
  p.y += 32;

  head('Verlauf'); p.text(`orange hinterlegt = Crash-Tag${events.length ? ', gestrichelt = Medikament geändert' : ''}`, p.W - M, p.y - 6, { size: 8.5, color: SOFT, align: 'right' });
  const days = range(sum.from, sum.to), X = M + 62, w = p.W - M - X, st = w / days.length, h = 36, gap = 12, y0 = p.y + 8;
  const ps = [['Energie', e => e?.energy, 10], ['Schlafqualität', e => e?.sleepQ, 10], ['Belastung*', load, 9]];
  const H = ps.length * (h + gap) - gap;
  days.forEach((d, i) => { if (byDate.get(d)?.crash) p.rect(X + i * st, y0, st + .2, H, TINT); });
  for (const d of new Set(events.map(e => e.date))) { const x = X + (days.indexOf(d) + .5) * st; for (let y = y0; y < y0 + H; y += 5) p.line([[x, y], [x, Math.min(y + 2.2, y0 + H)]], { color: .25, w: .8 }); }
  ps.forEach(([t, get, max], n) => {
    const b = y0 + n * (h + gap) + h, y = v => b - v / max * h;
    p.text(t, M, b - h / 2 + 3, { size: 8.5 });
    for (const v of [0, max]) { p.line([[X, y(v)], [X + w, y(v)]], { color: GRID, w: .5 }); p.text(String(v), X - 4, y(v) + 2.5, { size: 7, color: SOFT, align: 'right' }); }
    let run = []; const flush = () => { if (run.length > 1) p.line(run, { color: BLUE, w: 1.3 }); else if (run.length) p.rect(run[0][0] - 1.2, run[0][1] - 1.2, 2.4, 2.4, BLUE); run = []; };
    days.forEach((d, i) => { const v = get(byDate.get(d)), x = X + (i + .5) * st; if (n === 2) { if (num(v) && v > 0) { const bw = Math.min(9, Math.max(.8, st * .7)); p.rect(x - bw / 2, y(v), bw, b - y(v), BLUE); } } else if (num(v)) run.push([x, y(v)]); else flush(); }); flush();
  });
  p.y = y0 + H + 10; [0, Math.floor((days.length - 1) / 2), days.length - 1].forEach((i, k) => p.text(fmtShort(days[i]), [X, X + (i + .5) * st, X + w][k], p.y, { size: 7.5, color: SOFT, align: ['left', 'center', 'right'][k] }));
  p.y += 12; p.text('* Summe aus körperlicher, geistiger und sozialer Aktivität, je 0 (keine) bis 3 (viel).', M, p.y, { size: 8, color: SOFT });

  const table = (cols, rows) => {
    p.need(32); p.y += 13; cols.forEach(c => p.text(c.t, c.x, p.y, { size: 8.5, color: SOFT, align: c.a })); p.y += 4; p.line([[M, p.y], [p.W - M, p.y]], { color: GRID, w: .5 });
    rows.forEach(row => {
      const cells = row.map((v, i) => cols[i].w ? p.wrap(v, cols[i].w, 10) : [v]), n = Math.max(...cells.map(c => c.length));
      p.need(13.5 * n + 1.5); cells.forEach((c, i) => c.forEach((t, k) => p.text(t, cols[i].x, p.y + 13.5 * (k + 1), { size: 10, align: cols[i].a }))); p.y += 13.5 * n;
    });
  };
  const diff = (a, b) => { const v = Math.round(a * 10) / 10 - Math.round(b * 10) / 10; return Math.abs(v) < .05 ? '0' : (v > 0 ? '+' : '–') + de(Math.abs(v)); };
  const old = x => prev.usable ? prev.symptoms.find(y => y.id === x.id) : null;
  if (prev.usable) {
    head('Vergleich mit dem Zeitraum davor');
    const share = s => `${s.crashDays} von ${s.filled} (${Math.round(s.crashDays / s.filled * 100)} %)`;
    const rows = [['Energie', sum.energy, prev.energy], ['Schlafqualität', sum.sleepQ, prev.sleepQ], ['Schlafdauer in Stunden', sum.sleepH, prev.sleepH], ['Belastung', sum.load, prev.load], ['Ruhepuls', sum.pulse, prev.pulse]]
      .filter(([, a, b]) => comparable(a, b)).map(([t, a, b]) => [t, de(b.avg), de(a.avg), diff(a.avg, b.avg)]);
    table([{ t: 'Mittelwerte', x: M }, { t: `${fmtShort(prev.from)} bis ${fmtShort(prev.to)}`, x: M + 300, a: 'right' }, { t: `${fmtShort(sum.from)} bis ${fmtShort(sum.to)}`, x: M + 400, a: 'right' }, { t: 'Unterschied', x: p.W - M, a: 'right' }],
      [...rows, ['Crash-Tage, Anteil an Eintragstagen', share(prev), share(sum), '']]);
  } else { p.y += 16; p.text(`Kein Vergleich mit dem Zeitraum davor: dort sind nur ${prev.filled} von ${prev.total} Tagen eingetragen.`, M, p.y, { size: 8.5, color: SOFT }); }
  if (sum.symptoms.length) { head('Beschwerden'); const c = [M, M + 220, M + 300, M + 390, p.W - M];
    table([{ t: 'Beschwerde', x: c[0] }, { t: 'Mittel davor', x: c[1], a: 'right' }, { t: 'Mittel', x: c[2], a: 'right' }, { t: 'Höchster Wert', x: c[3], a: 'right' }, { t: 'Tage ab Stärke 7', x: c[4], a: 'right' }],
      sum.symptoms.map(s => [s.name, comparable(s, old(s)) ? de(old(s).avg) : '–', de(s.avg), de(s.max), `${s.strong} von ${s.n}`])); }
  if (sum.phases.length) { head('Crash-Phasen'); const l = sum.phases.slice(-4).reverse();
    const dur = f => f.days > 1 ? `${f.days} Tage` : f.pem.dur === 'teil' ? 'Stunden' : '1 Tag';
    table([{ t: 'Beginn', x: M }, { t: 'Dauer', x: M + 68 }, { t: 'Stärke', x: M + 118 }, { t: 'Angabe: davor anstrengend', x: M + 162, w: 132 }, { t: 'Setzte ein', x: M + 302, w: 84 }, { t: 'Belastung 3 / 2 / 1 T. vorher', x: p.W - M, a: 'right' }],
      l.map(f => { const t = crashText(f.pem); return [(f.ongoing ? 'vor ' : '') + fmtFull(f.start), dur(f), t.sev || '–', t.types || '–', t.onset || '–', f.ongoing ? '–' : f.before.map(v => de(v)).join(' / ')]; })); more(sum.phases.length - l.length); }
  if (meds.length) {
    head('Medikamente'); p.y += 2;
    meds.forEach(m => { const l = p.wrap([m.name, m.dose].filter(Boolean).join(', '), 290, 10); p.need(13.5 * l.length);
      p.text([m.from ? `seit ${fmtFull(m.from)}` : 'Beginn unbekannt', m.to ? `bis ${fmtFull(m.to)}` : ''].filter(Boolean).join(' ').replace(/^seit (.*) bis/, '$1 bis'), p.W - M, p.y + 13.5, { size: 9, color: SOFT, align: 'right' });
      l.forEach(t => { p.y += 13.5; p.text(t, M, p.y); }); });
  }
  if (everyday?.trim()) { head('Einschränkungen im Alltag'); para(everyday.trim()); }
  const dated = (title, list, max) => { if (!list.length) return; head(title); const l = list.slice(-max);
    l.forEach(m => { p.need(14); p.text(fmtShort(m.date), M, p.y + 13.5, { color: SOFT }); para(m.text, M + 42, inner - 42); }); if (list.length > l.length) { p.y += 13.5; p.text(`${list.length - l.length} ältere Einträge nicht gezeigt`, M, p.y, { size: 9, color: SOFT }); } };
  dated('Besonderes', sum.meds, 8);
  if (withNotes) dated('Notizen', sum.notes, 1000);
  return p.blob('Verlaufsbericht', `Erstellt am ${fmtFull(today())} aus eigenen Einträgen, keine ärztliche Bewertung`);
}
