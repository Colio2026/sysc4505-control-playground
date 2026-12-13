// Shared by the ELEC 4503 link levels (chapter 5: Friis, radar range equation, ground reflection): their formulas and
// the plots. Every formula is a line of the final's sheet (section 6, plus rad.pave from section 4).
// Each formula is a function so every step gets its own object (the library annotates formula objects in place).
import { frame, line, text, note, mark, arrow, css, nt } from '../../playground/kit.js';

export const C = 3e8, ETA = 120 * Math.PI, NMI = 1852;
export const dB = x => 10 * Math.log10(x), fromdB = d => 10 ** (d / 10);

export const FAE = () => ({ sheet: 'friis.ae', near: ['friis.pr', 'friis.lfs', 'radar.dens'] });
export const FDENS = () => ({ sheet: 'radar.dens', near: ['radar.rcs', 'friis.ae', 'rad.pave'] });
export const FCAPT = () => ({ sheet: 'radar.rcs', near: ['radar.dens', 'friis.ae', 'radar.mono'] });
export const FRADAR = () => ({ sheet: 'radar.mono', near: ['radar.bist', 'friis.pr', 'radar.dens'] });
export const FBIST = () => ({ sheet: 'radar.bist', near: ['radar.mono', 'friis.pr', 'radar.rcs'] });
export const FEDENS = () => ({ sheet: 'rad.pave', near: ['rad.u', 'radar.dens', 'rad.h'] });

// Power or density in a readable unit for plain text: 2.129e-11 W -> "21.29 pW".
export function watts(x, unit = 'W') {
  const P = [[1e3, 'k'], [1, ''], [1e-3, 'm'], [1e-6, 'µ'], [1e-9, 'n'], [1e-12, 'p'], [1e-15, 'f']];
  const [s, pre] = P.find(([s]) => Math.abs(x) >= s) || P[P.length - 1];
  return `${nt(x / s, 4)} ${pre}${unit}`;
}
// Same for TeX: 2.129e-11 -> "2.129\times10^{-11}".
export function sci(x, sig = 4) {
  if (x === 0) return '0';
  const e = Math.floor(Math.log10(Math.abs(x)));
  if (e >= -2 && e <= 4) return String(+x.toPrecision(sig));
  return `${+(x / 10 ** e).toPrecision(sig)}\\times10^{${e}}`;
}

// The link as a ladder of levels in dB: one horizontal bar per stage, joined by the gain or loss between them.
// stages: [{ label, db, on }] in path order; o: { yl, note, unit }. Only stages that are `on` are drawn, so the
// ladder is built step by step (it may grow from either end).
export function ladderPlot(cv, stages, o = {}) {
  const on = stages.map((s, i) => ({ ...s, i: i + 1 })).filter(s => s.on && Number.isFinite(s.db));
  const vals = on.map(s => s.db), lo = vals.length ? Math.min(...vals) : 0, hi = vals.length ? Math.max(...vals) : 10;
  const pad = Math.max(8, (hi - lo) * 0.15);
  const f = frame(cv, [0.5, stages.length + 0.5], [lo - pad, hi + pad], { xticks: [], yl: o.yl || 'dBm' });
  stages.forEach((s, i) => text(f, i + 1, lo - pad, s.label, css(s.on ? '--axis' : '--muted'), 0, 16, 'center'));
  if (!on.length) { note(f, o.note || 'Answer a step to start the ladder.'); return f; }
  for (let k = 0; k < on.length; k++) {
    const s = on[k];
    line(f, [s.i - 0.32, s.i + 0.32], [s.db, s.db], css(s.col || '--a'), 3);
    mark(f, s.i, s.db, 'dot', css(s.col || '--a'), 4);
    text(f, s.i, s.db, `${nt(s.db, 4)}${o.unit ? ` ${o.unit}` : ''}`, css('--axis'), 0, -8, 'center');
    const t = on[k + 1];
    if (t && t.i === s.i + 1) {
      const d = t.db - s.db, xm = s.i + 0.5;
      line(f, [s.i + 0.32, xm, xm, t.i - 0.32], [s.db, s.db, t.db, t.db], css(d >= 0 ? '--c' : '--bad'), 1.4, [4, 3]);
      // A short step leaves no room beside its connector: put the label under the lower bar instead.
      const short = Math.abs(f.Y(s.db) - f.Y(t.db)) < 34;
      text(f, xm, short ? Math.min(s.db, t.db) : (s.db + t.db) / 2, `${d >= 0 ? '+' : '−'}${nt(Math.abs(d), 4)} dB`, css(d >= 0 ? '--c' : '--bad'), short ? 0 : 4, short ? 16 : 4, short ? 'center' : 'left');
    }
  }
  return f;
}

// Received power against range on a log axis, with the detection threshold: where they cross is R_max.
// prOf(r) -> W; o: { r: [lo, hi] m, pmin W, rmax (m, shown only when given), note }.
export function rangePlot(cv, prOf, o = {}) {
  const [a, b] = o.r, xs = Array.from({ length: 241 }, (_, i) => a * (b / a) ** (i / 240)), ys = xs.map(x => dB(prOf(x) * 1000));
  const lo = Math.min(...ys, o.pmin ? dB(o.pmin * 1000) : Infinity), hi = Math.max(...ys);
  const xticks = [];
  for (let e = Math.ceil(Math.log10(a) - 1e-9); 10 ** e <= b * (1 + 1e-9); e++) xticks.push(10 ** e);
  const xfmt = v => (v >= 1e3 ? `${nt(v / 1e3, 3)}k` : nt(v, 3));
  const f = frame(cv, [a, b], [Math.floor(lo / 10) * 10 - 5, Math.ceil(hi / 10) * 10 + 5], { logx: true, xticks, xfmt, xl: 'range r (m)', yl: 'Pr (dBm)' });
  if (o.note) { note(f, o.note); return f; }
  line(f, xs, ys, css('--a'), 2.4);
  if (o.pmin) { const y = dB(o.pmin * 1000); line(f, [a, b], [y, y], css('--bad'), 1.4, [6, 4]); text(f, a, y, `P_min = ${nt(y, 4)} dBm`, css('--bad'), 6, -6); }
  if (o.rmax) { const y = dB(prOf(o.rmax) * 1000); mark(f, o.rmax, y, 'dot', css('--c'), 5); line(f, [o.rmax, o.rmax], [f.yr[0], y], css('--c'), 1.2, [3, 3]); text(f, o.rmax, y, `R_max = ${nt(o.rmax, 5)} m`, css('--c'), 6, 16); }
  return f;
}

// Bistatic geometry: transmitter at the origin, receiver `base` metres to the left, target `up` metres above the transmitter.
export function bistaticSketch(cv, o) {
  const f = frame(cv, [-o.base * 1.15, o.base * 0.25], [-o.up * 0.1, o.up * 1.2], { equal: true, xticks: [], yticks: [], maxH: 320 });
  const { ctx, X, Y } = f;
  ctx.save(); ctx.strokeStyle = css('--axis'); ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(X(f.xr[0]), Y(0)); ctx.lineTo(X(f.xr[1]), Y(0)); ctx.stroke(); ctx.restore();
  mark(f, 0, 0, 'sq', css('--a'), 6); text(f, 0, 0, 'Tx', css('--axis'), 8, 14);
  mark(f, -o.base, 0, 'sq', css('--d'), 6); text(f, -o.base, 0, 'Rx', css('--axis'), -8, 14, 'right');
  mark(f, 0, o.up, 'dot', css('--bad'), 6); text(f, 0, o.up, `target σ = ${o.sigma} m²`, css('--axis'), 8, -4);
  arrow(f, 0, 0, 0, o.up * 0.97, css('--a'), 1.8); text(f, 0, o.up / 2, `r1 = ${nt(o.up / 1000, 3)} km`, css('--a'), 8, 0);
  text(f, -o.base / 2, 0, `${nt(o.base / 1000, 3)} km`, css('--muted'), 0, 16, 'center');
  if (o.showR2) { arrow(f, 0, o.up, -o.base * 0.97, o.up * 0.03, css('--d'), 1.8); text(f, -o.base / 2, o.up / 2, `r2 = ${nt(Math.hypot(o.base, o.up) / 1000, 4)} km`, css('--d'), -8, -6, 'right'); }
  else line(f, [0, -o.base], [o.up, 0], css('--muted'), 1.2, [4, 4]);
  return f;
}
