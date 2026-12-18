// Verlauf: ein kleines Feld je Messwert, alle auf derselben Zeitachse. So sieht man, was vor einem Crash war.
import { range, fmtShort } from './dates.js';
import { num, load } from './stats.js';
const NS = 'http://www.w3.org/2000/svg';
const s = (t, a, txt) => { const n = document.createElementNS(NS, t); for (const k in a) n.setAttribute(k, a[k]); if (txt !== undefined) n.textContent = txt; return n; };

export const panels = symptoms => [
  { name: 'Energie', get: e => e?.energy, max: 10 }, { name: 'Schlafqualität', get: e => e?.sleepQ, max: 10 },
  { name: 'Belastung', get: e => load(e), max: 9, bars: true },
  ...symptoms.map(y => ({ name: y.name, get: e => e?.sym?.[y.id], max: 10 })),
];
export function chart(byDate, list, from, to, events, onselect) {
  const days = range(from, to), W = 360, L = 22, R = 8, H = 62, GAP = 30, top = 26, step = (W - L - R) / days.length;
  const height = top + list.length * (H + GAP) - 4, x = i => L + (i + .5) * step;
  const svg = s('svg', { viewBox: `0 0 ${W} ${height}`, class: 'chart', role: 'img', 'aria-label': `Verlauf vom ${fmtShort(from)} bis ${fmtShort(to)}. Alle Werte stehen unten in der Liste.` });
  const bottom = top + list.length * (H + GAP) - GAP;
  days.forEach((d, i) => { if (byDate.get(d)?.crash) svg.append(s('rect', { class: 'crash', x: L + i * step, y: top, width: step + .3, height: bottom - top })); });
  for (const d of new Set(events.map(e => e.date))) { const i = days.indexOf(d); if (i >= 0) svg.append(s('line', { class: 'event', x1: x(i), x2: x(i), y1: top, y2: bottom })); }
  list.forEach((p, n) => {
    const y0 = top + n * (H + GAP), y = v => y0 + H - v / p.max * H;
    svg.append(s('text', { x: L, y: y0 - 6, class: 'name' }, p.name));
    for (const v of [0, p.max]) svg.append(s('line', { x1: L, x2: W - R, y1: y(v), y2: y(v), class: 'grid' }), s('text', { x: L - 5, y: y(v) + 3, class: 'tick', 'text-anchor': 'end' }, v));
    const vals = days.map(d => p.get(byDate.get(d)));
    if (p.bars) { const w = Math.min(14, Math.max(1.2, step - 2)); vals.forEach((v, i) => { if (num(v) && v > 0) svg.append(s('rect', { class: 'bar', x: x(i) - w / 2, y: y(v), width: w, height: y0 + H - y(v), rx: Math.min(2, w / 3) })); }); return; }
    let run = [];
    const flush = () => { if (run.length > 1) svg.append(s('polyline', { class: 'line', points: run.map(q => q.join(',')).join(' ') })); else if (run.length) svg.append(s('circle', { class: 'dot', cx: run[0][0], cy: run[0][1], r: 2.5 })); run = []; };
    vals.forEach((v, i) => num(v) ? run.push([x(i), y(v)]) : flush()); flush();
  });
  [0, Math.floor((days.length - 1) / 2), days.length - 1].forEach((i, k) => svg.append(s('text', { x: [L, x(i), W - R][k], y: height - 6, class: 'tick', 'text-anchor': ['start', 'middle', 'end'][k] }, fmtShort(days[i]))));
  const cursor = s('line', { class: 'cursor', y1: top, y2: bottom, x1: -9, x2: -9 }); svg.append(cursor);
  const pick = i => { cursor.setAttribute('x1', x(i)); cursor.setAttribute('x2', x(i)); onselect(days[i]); };
  const at = e => { const r = svg.getBoundingClientRect(); return Math.max(0, Math.min(days.length - 1, Math.floor(((e.clientX - r.left) / r.width * W - L) / step))); };
  let down = false;
  svg.addEventListener('pointerdown', () => { down = true; });
  svg.addEventListener('pointermove', e => { if (down || e.pointerType === 'mouse') pick(at(e)); });
  svg.addEventListener('pointerup', e => { if (down) pick(at(e)); down = false; });
  svg.addEventListener('pointercancel', () => { down = false; });
  return { svg, select: d => { const i = days.indexOf(d); if (i >= 0) pick(i); } };
}
