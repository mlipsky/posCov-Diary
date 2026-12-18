// Kleine Bausteine. Text wird immer als Text gesetzt (nie als HTML), damit Einträge keinen Code einschleusen können.
export function el(tag, props = {}, ...kids) {
  const n = document.createElement(tag);
  for (const [k, v] of Object.entries(props)) {
    if (v === undefined || v === null || v === false) continue;
    if (k.startsWith('on')) n.addEventListener(k.slice(2), v);
    else if (k in n && !k.startsWith('aria') && k !== 'list') n[k] = v;
    else n.setAttribute(k, v === true ? '' : v);
  }
  n.append(...kids.flat().filter(k => k !== null && k !== undefined && k !== false));
  return n;
}
export const button = (text, onclick, cls = '') => el('button', { type: 'button', className: cls, onclick }, ...[text].flat());

let uid = 0;
/**
 * Regler 0–10, der ohne Berührung leer bleibt. Der iPhone-Standardregler zeigt immer einen Wert an
 * und reagiert nicht auf Antippen. Senkrechtes Wischen scrollt die Seite und verstellt nichts.
 */
export function slider({ label, low, high, value, onchange }) {
  const id = `r${++uid}`;
  const out = el('output', { className: 'value' }), fill = el('span', { className: 'fill' }), thumb = el('span', { className: 'thumb' });
  const track = el('div', { className: 'track', role: 'slider', tabIndex: 0, 'aria-labelledby': id, 'aria-valuemin': 0, 'aria-valuemax': 10 },
    el('span', { className: 'rail' }), fill, thumb);
  const clear = button('löschen', () => { set(undefined); track.focus({ preventScroll: true }); }, 'link');
  const paint = () => {
    const on = value !== undefined;
    track.classList.toggle('empty', !on); clear.hidden = !on;
    out.textContent = on ? value : '–';
    track.style.setProperty('--p', (on ? value : 5) / 10);
    if (on) { track.setAttribute('aria-valuenow', value); track.setAttribute('aria-valuetext', `${value} von 10`); }
    else { track.setAttribute('aria-valuenow', 5); track.setAttribute('aria-valuetext', 'keine Angabe'); }
  };
  const set = v => { if (v === value) return; value = v; paint(); onchange(v); };
  const at = x => { const r = track.getBoundingClientRect(), t = 15; return Math.max(0, Math.min(10, Math.round((x - r.left - t) / (r.width - 2 * t) * 10))); };
  let start = null;
  track.addEventListener('pointerdown', e => { if (e.button) return; start = { x: e.clientX, drag: e.pointerType === 'mouse' }; track.setPointerCapture(e.pointerId); if (start.drag) set(at(e.clientX)); });
  track.addEventListener('pointermove', e => { if (!start) return; if (Math.abs(e.clientX - start.x) > 6) start.drag = true; if (start.drag) set(at(e.clientX)); });
  track.addEventListener('pointerup', e => { if (start) set(at(e.clientX)); start = null; });
  track.addEventListener('pointercancel', () => { start = null; });
  track.addEventListener('keydown', e => {
    const c = value ?? 5, next = { ArrowRight: c + 1, ArrowUp: c + 1, ArrowLeft: c - 1, ArrowDown: c - 1, Home: 0, End: 10, Delete: undefined, Backspace: undefined };
    if (!(e.key in next)) return;
    e.preventDefault(); set(next[e.key] === undefined ? undefined : Math.max(0, Math.min(10, next[e.key])));
  });
  paint();
  return el('div', { className: 'slider' },
    el('div', { className: 'row' }, el('span', { id, className: 'label' }, label), clear, out), track,
    el('div', { className: 'ends', 'aria-hidden': 'true' }, el('span', {}, low), el('span', {}, high)));
}
/** Auswahl nebeneinander. Nochmaliges Antippen nimmt die Angabe zurück. */
export function choice({ label, options, value, onchange, cls = '' }) {
  const id = `c${++uid}`;
  const buttons = options.map(([v, t]) => button(t, () => { value = value === v ? undefined : v; paint(); onchange(value); }));
  const paint = () => buttons.forEach((b, i) => b.setAttribute('aria-pressed', options[i][0] === value));
  paint();
  return el('div', { className: `choice ${cls}`, role: 'group', 'aria-labelledby': id }, el('span', { id, className: 'label' }, label), el('div', { className: 'seg' }, buttons));
}
/** Mehrfachauswahl: beliebig viele Angaben, nochmaliges Antippen nimmt sie zurück. */
export function multi({ label, options, value = [], onchange }) {
  const id = `m${++uid}`, on = new Set(value);
  const buttons = options.map(([v, t]) => { const b = button(t, () => { if (on.has(v)) on.delete(v); else on.add(v); b.setAttribute('aria-pressed', on.has(v)); onchange([...on]); }); b.setAttribute('aria-pressed', on.has(v)); return b; });
  return el('div', { className: 'choice', role: 'group', 'aria-labelledby': id }, el('span', { id, className: 'label' }, label), el('div', { className: 'chips' }, buttons));
}
export function field(label, input, hint) {
  return el('label', { className: 'field' }, el('span', { className: 'label' }, label), hint ? el('span', { className: 'hint' }, hint) : null, input);
}
export function parseNumber(s, min, max) {
  if (!s.trim()) return undefined;
  const v = Number(s.trim().replace(',', '.'));
  return Number.isFinite(v) && v >= min && v <= max ? v : null;
}
let timer;
export function say(text) {
  const s = document.getElementById('status'); s.textContent = text; s.classList.add('show');
  clearTimeout(timer); timer = setTimeout(() => s.classList.remove('show'), 3500);
}
/** Öffnet ein Fenster. build(close) liefert den Inhalt. */
export function dialog(title, build) {
  const d = document.getElementById('dialog');
  d.replaceChildren(el('h2', { id: 'dt' }, title), ...[build(() => d.close())].flat().filter(Boolean));
  d.setAttribute('aria-labelledby', 'dt');
  if (!d.open) d.showModal();
}
export const confirmBox = (title, text, yes, action) => dialog(title, close => [el('p', {}, text),
  el('div', { className: 'actions' }, button('Abbrechen', close), button(yes, async () => { close(); await action(); }, 'danger'))]);

/** Teilen-Menü auf dem iPhone, sonst Download. Braucht einen eigenen Tipp, weil iOS das so verlangt. */
export function offerFile(blob, name, info, onsaved) {
  const file = new File([blob], name, { type: blob.type });
  const touch = matchMedia('(pointer: coarse)').matches && navigator.canShare?.({ files: [file] });
  const download = () => {
    const url = URL.createObjectURL(blob), a = el('a', { href: url, download: name });
    document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(url), 60000);
  };
  dialog('Datei ist fertig', close => [el('p', {}, info), el('p', { className: 'filename' }, name),
    el('div', { className: 'actions' }, button('Schließen', close), button(touch ? 'Sichern oder teilen' : 'Herunterladen', async () => {
      try { if (touch) await navigator.share({ files: [file] }); else download(); }
      catch (e) { if (e.name !== 'AbortError') say('Teilen hat nicht geklappt. Bitte noch einmal versuchen.'); return; }
      close(); await onsaved?.();
    }, 'primary'))]);
}
