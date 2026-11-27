// Block diagrams as SVG strings. Text is plain (use s², ω, ...), sized by character count.
const CW = 7.6;
const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;');

export const svgOpen = (w, h) =>
  `<svg class="dg" viewBox="0 0 ${w} ${h}" style="max-width:${w}px" xmlns="http://www.w3.org/2000/svg">` +
  `<defs><marker id="ah" markerWidth="9" markerHeight="8" refX="8" refY="4" orient="auto"><path d="M0,0 L9,4 L0,8 z" fill="currentColor"/></marker></defs>`;
export const svgClose = '</svg>';

export const txt = (x, y, s, o = {}) =>
  `<text x="${x}" y="${y}" text-anchor="${o.anchor || 'middle'}" class="${o.cls || ''}"${o.size ? ` font-size="${o.size}"` : ''}>${esc(s)}</text>`;

// Poly-line through points; an arrow head on the end unless o.plain.
export const wire = (pts, o = {}) =>
  `<polyline class="ln ${o.cls || ''}" points="${pts.map(p => p.join(',')).join(' ')}"${o.plain ? '' : ' marker-end="url(#ah)"'}/>`;

export const dot = (x, y) => `<circle cx="${x}" cy="${y}" r="2.6" class="fill"/>`;

// Width a block needs for its label: a string, or {n, d} for a fraction.
export const blockW = b => Math.max(34, (typeof b === 'string' ? b.length : Math.max(String(b.n).length, String(b.d).length)) * CW + 22);

// Block centred on (cx, cy). Returns {svg, l, r, t, b} with its edges.
export function block(cx, cy, label, o = {}) {
  const w = o.w || blockW(label), h = o.h || (typeof label === 'string' ? 34 : 46);
  const l = cx - w / 2, t = cy - h / 2;
  let s = `<rect x="${l}" y="${t}" width="${w}" height="${h}" rx="3" class="ln ${o.cls || ''}"/>`;
  if (typeof label === 'string') s += txt(cx, cy + 5, label);
  else s += txt(cx, cy - 6, label.n) + `<line class="ln" x1="${l + 8}" y1="${cy}" x2="${l + w - 8}" y2="${cy}"/>` + txt(cx, cy + 16, label.d);
  return { svg: s, l, r: l + w, t, b: t + h, w, h };
}

// Summing junction at (x, y). signs: {l:'+', b:'−', t:'−'} drawn beside the entry points.
export function sumj(x, y, signs = {}) {
  let s = `<circle cx="${x}" cy="${y}" r="11" class="ln"/>`;
  if (signs.l) s += txt(x - 17, y - 7, signs.l, { size: 12 });
  if (signs.b) s += txt(x - 15, y + 24, signs.b, { size: 12 });
  if (signs.t) s += txt(x - 15, y - 16, signs.t, { size: 12 });
  return s;
}

// A unity-feedback loop: R -> [pre] -> (+/-) -> blocks... -> C, feedback from the output.
// o: {pre, blocks: [label...], input, output, err}. Labels are strings or {n, d}.
export function loop(o) {
  const y = 44, gap = 34;
  let x = 14, s = '';
  const inp = o.input || 'R(s)', out = o.output || 'C(s)';
  s += txt(x, y + 5, inp, { anchor: 'start' });
  x += inp.length * CW + 6;
  let from = x;
  if (o.pre) {
    const w = blockW(o.pre), b = block(x + gap + w / 2, y, o.pre);
    s += wire([[from, y], [b.l, y]]) + b.svg;
    from = b.r; x = b.r;
  }
  const sx = x + gap + 11;
  s += wire([[from, y], [sx - 11, y]]) + sumj(sx, y, { l: '+', b: '−' });
  if (o.err) s += txt(sx + 11 + (gap + 22) / 2, y - 9, o.err, { size: 12 });
  from = sx + 11; x = sx + 11;
  for (const [k, lab] of o.blocks.entries()) {
    const w = blockW(lab), b = block(x + gap + (k === 0 && o.err ? 22 : 0) + w / 2, y, lab);
    s += wire([[from, y], [b.l, y]]) + b.svg;
    from = b.r; x = b.r;
  }
  const tap = x + 30, end = tap + 44, fy = y + 58;
  s += wire([[from, y], [end, y]]) + dot(tap, y) + txt(end + 6, y + 5, out, { anchor: 'start' });
  s += wire([[tap, y], [tap, fy], [sx, fy], [sx, y + 11]]);
  const W = end + out.length * CW + 16;
  return svgOpen(W, fy + 14) + s + svgClose;
}

// Polynomial as plain text for a block label: [1, 3, 12] -> "s² + 3s + 12".
export function polyStr(c, v = 's') {
  const sup = ['', '', '²', '³', '⁴', '⁵'], n = c.length - 1, parts = [];
  c.forEach((k, i) => {
    if (Math.abs(k) < 1e-12) return;
    const p = n - i, a = Math.abs(k), num = +a.toFixed(4);
    const body = p === 0 ? `${num}` : `${num === 1 ? '' : num}${v}${sup[p]}`;
    parts.push((k < 0 ? (parts.length ? ' − ' : '−') : (parts.length ? ' + ' : '')) + body);
  });
  return parts.join('') || '0';
}
