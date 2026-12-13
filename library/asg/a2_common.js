// Assignment 2 (systems 1 to 3): shared pieces. Each system is a chain of three states, each coupled to the next
// both ways (a tridiagonal A matrix), so one simulation-diagram drawer serves all three, at every stage of reduction.
import { dg, frame, mark, text, note, line, css, sim, roots, nt, timePlot } from '../../playground/kit.js';

const { svgOpen, svgClose, block, sumj, wire, txt, dot, blockW } = dg;
const CW = 7.6;

// ---------------------------------------------------------------------------------------------------------------
// One row of a block diagram with feedback loops.
// items: {k: 'in', s} | {k: 'blk', id, label} | {k: 'sum', id, signs} | {k: 'pick', id, label} | {k: 'out', s}
// loops: {from: pickId, to: sumId, side: 'top' | 'bottom', lev: distance from the row, label}
// A block whose label is null is drawn empty with a "?" (a gain not found yet).
function row(items, loops, o = {}) {
  const gap = { blk: 24, sum: 26, pick: 20, out: 26 };
  const extra = {};                                   // extra space before an item, so a loop's block fits its span
  let pos = [];
  const layout = () => {
    pos = [];
    let x = 8;
    for (const it of items) {
      const g = (extra[it.id] || 0);
      if (it.k === 'in') { pos.push({ l: x, r: x + it.s.length * CW, c: x }); x += it.s.length * CW; continue; }
      if (it.k === 'blk') { const w = blockW(it.label ?? '??'); x += gap.blk + g; pos.push({ l: x, r: x + w, c: x + w / 2, w }); x += w; continue; }
      if (it.k === 'sum') { x += gap.sum + g; pos.push({ l: x, r: x + 22, c: x + 11 }); x += 22; continue; }
      if (it.k === 'pick') { x += (it.label ? 12 + it.label.length * CW : gap.pick) + g; pos.push({ l: x, r: x, c: x }); continue; }
      if (it.k === 'out') { x += gap.out + g; pos.push({ l: x, r: x + it.s.length * CW, c: x }); x += it.s.length * CW; }
    }
    return x;
  };
  const at = id => pos[items.findIndex(it => it.id === id)];
  let W = layout();
  for (let pass = 0; pass < 4; pass++) {
    let grew = false;
    for (const lp of loops) {
      const need = blockW(lp.label ?? '??') + 34, have = at(lp.from).c - at(lp.to).c;
      if (have < need) { extra[lp.from] = (extra[lp.from] || 0) + need - have; grew = true; }
    }
    if (!grew) break;
    W = layout();
  }
  const top = Math.max(0, ...loops.filter(l => l.side === 'top').map(l => l.lev)), bot = Math.max(0, ...loops.filter(l => l.side === 'bottom').map(l => l.lev));
  const R = Math.max(34, top + 26);                    // the row's y: the highest loop's block clears the top edge
  let s = '';
  // the main row: a wire from the last drawn edge to the next block, summer or output
  let from = null;
  items.forEach((it, i) => {
    const p = pos[i];
    if (it.k === 'in') { s += txt(p.l, R + 5, it.s, { anchor: 'start' }); from = p.r + 4; return; }
    if (it.k === 'pick') { s += dot(p.c, R); if (it.label) s += txt(p.c - 4, R - 8, it.label, { anchor: 'end', size: 13 }); return; }
    const l = it.k === 'out' ? p.l - 4 : p.l;
    if (from != null) s += wire([[from, R], [l, R]]);
    if (it.k === 'blk') { const b = block(p.c, R, it.label ?? '?', { w: p.w, cls: it.hi ? 'hi' : '' }); s += b.svg; from = b.r; }
    if (it.k === 'sum') {
      const sg = { l: '+' };
      let topSign = false;
      for (const lp of loops) if (lp.to === it.id) { if (lp.side === 'top') topSign = true; else sg.b = '−'; }
      s += sumj(p.c, R, sg); from = p.r;
      if (topSign) s += txt(p.c + 10, R - 15, '−', { size: 12, anchor: 'start' });   // right of the entry, clear of the "+"
    }
    if (it.k === 'out') s += txt(p.l, R + 5, it.s, { anchor: 'start' });
  });
  // the loops: from a pick-off point out to the loop's level, back through its block, into the summer
  for (const lp of loops) {
    const a = at(lp.from), b = at(lp.to), ly = lp.side === 'top' ? R - lp.lev : R + lp.lev;
    const cx = (a.c + b.c) / 2, blk = block(cx, ly, lp.label ?? '?');
    s += wire([[a.c, R], [a.c, ly], [blk.r, ly]]) + blk.svg + wire([[blk.l, ly], [b.c, ly], [b.c, lp.side === 'top' ? R - 11 : R + 11]]);
  }
  const H = R + bot + 30 + (o.foot ? 22 : 0);
  if (o.foot) s += txt(8, H - 10, o.foot, { anchor: 'start', size: 13 });
  return svgOpen(Math.max(W + 10, o.foot ? o.foot.length * 6.6 + 16 : 0), H) + s + svgClose;
}

// The simulation diagram of a three-state chain, at a stage of reduction.
// spec: { u, y, x: [names], b, a: [a1, a2, a3] (null: no self-loop), c21, c32, c12, c23 (plain-text gains, '1' = a
//   plain wire), closed: [label, label, label] (each integrator with its self-loop closed), g23 (x1 to x2 with the
//   x2-x3 loop closed, c21 included), g12 (first summer to x2 with the outer loop closed), tail (x2 to the output), H, foot }
// o.eq: [eq1, eq2, eq3] which state equations are written (their gains show; before that, "?" and no loops).
// o.stage: 0 the full diagram, 1 self-loops closed, 2 the x2-x3 loop closed, 3 the x1-x2 loop closed, 4 one block.
export function chainDiagram(spec, o = {}) {
  const st = o.stage || 0, eq = o.eq || [true, true, true];
  const g = (i, lab) => (eq[i] ? lab : null);
  const integ = { n: '1', d: 's' };
  if (st >= 4) return row([{ k: 'in', s: spec.u }, { k: 'blk', id: 'H', label: spec.H, hi: true }, { k: 'out', s: spec.y }], [], { foot: spec.foot });
  if (st === 3) {
    return row([
      { k: 'in', s: spec.u }, { k: 'blk', id: 'b', label: spec.b }, { k: 'blk', id: 'g12', label: spec.g12, hi: true },
      { k: 'pick', id: 'p2', label: spec.x[1] }, { k: 'blk', id: 'tail', label: spec.tail }, { k: 'out', s: spec.y },
    ], [], { foot: spec.foot });
  }
  const items = [{ k: 'in', s: spec.u }, { k: 'blk', id: 'b', label: g(0, spec.b) }, { k: 'sum', id: 's1' }];
  const loops = [];
  if (st === 2) {
    items.push({ k: 'blk', id: 'i1', label: spec.closed[0] }, { k: 'pick', id: 'p1', label: spec.x[0] });
    items.push({ k: 'blk', id: 'g23', label: spec.g23, hi: true }, { k: 'pick', id: 'p2', label: spec.x[1] }, { k: 'pick', id: 'q2' });
    items.push({ k: 'blk', id: 'c32', label: spec.c32 }, { k: 'blk', id: 'i3', label: spec.closed[2] }, { k: 'out', s: spec.y });
    loops.push({ from: 'q2', to: 's1', side: 'top', lev: 70, label: spec.c12 });
    return row(items, loops);
  }
  // stages 0 and 1: three integrators (or closed self-loops), two cross-couplings
  const sl = i => st === 0 && spec.a[i];               // this state's self-loop is still drawn
  items.push({ k: 'blk', id: 'i1', label: st === 1 && spec.a[0] ? spec.closed[0] : integ, hi: st === 1 && !!spec.a[0] }, { k: 'pick', id: 'p1', label: spec.x[0] });
  if (spec.c21 !== '1') items.push({ k: 'blk', id: 'c21', label: g(1, spec.c21) });
  items.push({ k: 'sum', id: 's2' });
  items.push({ k: 'blk', id: 'i2', label: st === 1 && spec.a[1] ? spec.closed[1] : integ, hi: st === 1 && !!spec.a[1] }, { k: 'pick', id: 'p2', label: spec.x[1] }, { k: 'pick', id: 'q2' });
  items.push({ k: 'blk', id: 'c32', label: g(2, spec.c32) });
  if (sl(2)) items.push({ k: 'sum', id: 's3' });
  items.push({ k: 'blk', id: 'i3', label: st === 1 && spec.a[2] ? spec.closed[2] : integ, hi: st === 1 && !!spec.a[2] }, { k: 'pick', id: 'p3' }, { k: 'pick', id: 'q3' });
  items.push({ k: 'out', s: spec.y });
  if (sl(0) && eq[0]) loops.push({ from: 'p1', to: 's1', side: 'bottom', lev: 55, label: spec.a[0] });
  if (eq[0]) loops.push({ from: 'q2', to: 's1', side: 'top', lev: sl(1) ? 105 : 62, label: spec.c12 });
  if (sl(1) && eq[1]) loops.push({ from: 'p2', to: 's2', side: 'top', lev: 52, label: spec.a[1] });
  if (eq[1]) loops.push({ from: 'q3', to: 's2', side: 'bottom', lev: sl(0) || sl(2) ? 105 : 62, label: spec.c23 });
  if (sl(2) && eq[2]) loops.push({ from: 'p3', to: 's3', side: 'bottom', lev: 55, label: spec.a[2] });
  return row(items, loops);
}

// The physical system as a chain of parts, for the problem card. parts: [{label, under, over, w}]; first: the input
// text; last: the output text.
export function schematic(first, parts, last) {
  const y = 38;
  let x = 8 + first.length * CW + 6, s = txt(8, y + 5, first, { anchor: 'start' });
  for (const pt of parts) {
    const w = pt.w || blockW(pt.label), b = block(x + 18 + w / 2, y, pt.label, { w });
    s += wire([[x, y], [b.l, y]]) + b.svg;
    if (pt.under) s += txt(b.l + w / 2, y + 36, pt.under, { size: 12 });
    if (pt.over) s += txt(b.l + w / 2, y - 24, pt.over, { size: 12 });
    x = b.r;
  }
  s += wire([[x, y], [x + 26, y]]) + txt(x + 30, y + 5, last, { anchor: 'start' });
  return svgOpen(x + 34 + last.length * CW, 84) + s + svgClose;
}

// The diagram card before the states are chosen: input and output only (the number of integrators is the answer).
export const emptyDiagram = (u, y) => svgOpen(480, 60) + txt(8, 35, u, { anchor: 'start' }) + wire([[46, 30], [130, 30]], { plain: true }) +
  txt(210, 35, 'one integrator per state', { size: 12 }) + wire([[290, 30], [372, 30]]) + txt(378, 35, y, { anchor: 'start' }) + svgClose;

// The stage the diagram is at, from the steps done (ids of the three reduction steps).
export const stageOf = (done, ids) => (done(ids[2]) ? 4 : done(ids[1]) ? 2 : done(ids[0]) ? 1 : 0);

// ---------------------------------------------------------------------------------------------------------------
// "Your model so far": every equation assembled, in order. rows: [[stepId, label, tex], ...]
export function modelPanel(rows, done) {
  const got = rows.filter(([id]) => done(id));
  return got.length ? got.map(([, lab, tex]) => `<div class="formula"><div class="fname">${lab}</div>\\[${tex}\\]</div>`).join('')
    : '<p class="note">Each equation you assemble is added here.</p>';
}

// ---------------------------------------------------------------------------------------------------------------
// Plots at the level's example numbers.
const slowest = den => {
  const re = roots(den).map(q => q[0]).filter(x => x < -1e-9);
  return re.length ? Math.min(...re.map(x => -x)) : 1;
};

// The output for an input step of size U. final: the line to draw once found (null: none); ramp: the output grows
// without bound (a free integrator), so the final slope is drawn instead.
export function responsePlot(cv, { num, den, U, ok, final, slope, yl, waitNote }) {
  const T = Math.min(40, Math.max(1.5, 6 / slowest(den)));
  const s = sim([num * U], den, () => 1, T, 2000);
  const series = ok ? [{ y: s.Y, col: css('--a') }] : [];
  if (ok && final != null) series.unshift({ y: s.T.map(() => final), col: css('--c'), w: 1.5, dash: [5, 4] });
  if (ok && slope != null) {
    const lag = s.T[s.T.length - 1] - s.Y[s.Y.length - 1] / slope;            // the asymptote's time offset
    series.unshift({ y: s.T.map(t => slope * (t - lag)), col: css('--c'), w: 1.5, dash: [5, 4] });
  }
  const top = ok ? Math.max(...s.Y) : 1;
  const f = timePlot(cv, s.T, series, { hi: top * 1.15, lo: 0, yl, clamp: [-1e6, 1e6] });
  if (!ok) { note(f, waitNote || 'Put the numbers in to see it run.'); return f; }
  if (final != null) text(f, T, final, `ω_ss = ${nt(final, 3)} rad/s`, css('--c'), -6, -6, 'right');
  if (slope != null) text(f, T * 0.62, slope * (T * 0.62 - (s.T[s.T.length - 1] - s.Y[s.Y.length - 1] / slope)), `slope ${nt(slope, 3)} rad/s²`, css('--c'), -6, -8, 'right');
  return f;
}

// The closed-form poles: the roots of the denominator, on the s-plane.
export function polePlot(cv, den, ok) {
  const rs = roots(den), xr = Math.min(-1, ...rs.map(q => q[0])), yi = Math.max(1, ...rs.map(q => Math.abs(q[1])));
  const hi = Math.max(1, -xr * 0.25), lo = Math.min(xr * 1.25 - 0.5, hi - 1.6 * yi * 1.2);    // wide enough not to be a sliver
  const f = frame(cv, [lo, hi], [-yi * 1.2, yi * 1.2], { xl: 'σ', equal: true, maxH: 340 });
  if (!ok) { note(f, 'The poles appear with the numbers.'); return f; }
  rs.forEach(q => {
    mark(f, q[0], q[1], 'x', css('--a'), 7);
    if (q[1] >= -1e-9) text(f, q[0], q[1], Math.abs(q[1]) < 1e-9 ? nt(q[0], 3) : `${nt(q[0], 3)} ± j${nt(Math.abs(q[1]), 3)}`, css('--a'), 8, -8);
  });
  line(f, [0, 0], [-yi * 1.2, yi * 1.2], css('--axis'), 1);
  return f;
}

// The poles as plain text for a readout.
export const polesText = den => roots(den).map(q => (Math.abs(q[1]) < 1e-9 ? nt(q[0], 3) : `${nt(q[0], 3)}${q[1] < 0 ? '−' : '+'}j${nt(Math.abs(q[1]), 3)}`)).join(',  ');
