// Winziger PDF-Schreiber (A4, Helvetica). Nötig, weil Drucken aus Homescreen-Apps auf dem iPhone nicht verlässlich ist.
const MAP = { '€': 128, '‚': 130, '„': 132, '…': 133, '‘': 145, '’': 146, '“': 147, '”': 148, '•': 149, '–': 150, '—': 151 };
const enc = t => [...String(t).normalize('NFC')].map(c => { const k = MAP[c] ?? c.codePointAt(0); return k === 9 ? ' ' : (k < 32 || k > 255 || (k > 126 && k < 160 && !MAP[c])) ? '' : String.fromCharCode(k); }).join('');
const esc = t => enc(t).replace(/[\\()]/g, '\\$&');
const r = n => +n.toFixed(2);
export class Pdf {
  W = 595; H = 842; M = 48; pages = []; y = 0;
  constructor() { this.ctx = document.createElement('canvas').getContext('2d'); this.page(); }
  page() { this.ops = []; this.pages.push(this.ops); this.y = this.M; }
  need(h) { if (this.y + h > this.H - this.M - 14) this.page(); }
  width(t, size, bold) { this.ctx.font = `${bold ? 'bold ' : ''}100px Helvetica, Arial, "Liberation Sans", sans-serif`; return this.ctx.measureText(t).width / 100 * size; }
  color(g) { return Array.isArray(g) ? g.join(' ') : `${g} ${g} ${g}`; }
  text(t, x, y, { size = 10, bold = false, color = .1, align = 'left' } = {}) {
    if (align !== 'left') x -= this.width(t, size, bold) * (align === 'right' ? 1 : .5);
    this.ops.push(`BT /F${bold ? 2 : 1} ${size} Tf ${this.color(color)} rg ${r(x)} ${r(this.H - y)} Td (${esc(t)}) Tj ET`);
  }
  rect(x, y, w, h, color) { this.ops.push(`${this.color(color)} rg ${r(x)} ${r(this.H - y - h)} ${r(w)} ${r(h)} re f`); }
  line(pts, { color = .1, w = 1 } = {}) { this.ops.push(`${this.color(color)} RG ${w} w 1 J 1 j ${pts.map(([x, y], i) => `${r(x)} ${r(this.H - y)} ${i ? 'l' : 'm'}`).join(' ')} S`); }
  wrap(t, max, size, bold) {
    const out = [];
    for (const para of String(t).split(/\r?\n/)) {
      let cur = '';
      for (let word of para.split(/\s+/)) {
        while (this.width(word, size, bold) > max) { let n = word.length; while (n > 1 && this.width(word.slice(0, n), size, bold) > max) n--; if (cur) out.push(cur); cur = ''; out.push(word.slice(0, n)); word = word.slice(n); }
        const next = cur ? `${cur} ${word}` : word;
        if (this.width(next, size, bold) > max) { out.push(cur); cur = word; } else cur = next;
      }
      out.push(cur);
    }
    return out;
  }
  blob(title, footer) {
    this.pages.forEach((ops, i) => { this.ops = ops; this.text(footer, this.M, this.H - 30, { size: 8, color: .4 }); this.text(`Seite ${i + 1} von ${this.pages.length}`, this.W - this.M, this.H - 30, { size: 8, color: .4, align: 'right' }); });
    const n = this.pages.length, obj = [];
    obj.push('<< /Type /Catalog /Pages 2 0 R /Lang (de-DE) >>', `<< /Type /Pages /Count ${n} /Kids [${this.pages.map((_, i) => `${6 + i * 2} 0 R`).join(' ')}] >>`);
    for (const f of ['Helvetica', 'Helvetica-Bold']) obj.push(`<< /Type /Font /Subtype /Type1 /BaseFont /${f} /Encoding /WinAnsiEncoding >>`);
    obj.push(`<< /Title (${esc(title)}) >>`);
    this.pages.forEach((ops, i) => { const c = ops.join('\n'); obj.push(`<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${this.W} ${this.H}] /Resources << /Font << /F1 3 0 R /F2 4 0 R >> >> /Contents ${7 + i * 2} 0 R >>`, `<< /Length ${c.length} >>\nstream\n${c}\nendstream`); });
    let s = '%PDF-1.4\n'; const pos = obj.map((o, i) => { const p = s.length; s += `${i + 1} 0 obj\n${o}\nendobj\n`; return p; });
    const x = s.length; s += `xref\n0 ${obj.length + 1}\n0000000000 65535 f \n${pos.map(p => `${String(p).padStart(10, '0')} 00000 n \n`).join('')}trailer\n<< /Size ${obj.length + 1} /Root 1 0 R /Info 5 0 R >>\nstartxref\n${x}\n%%EOF`;
    return new Blob([Uint8Array.from(s, c => c.charCodeAt(0))], { type: 'application/pdf' });
  }
}
