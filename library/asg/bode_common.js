// Shared by the Bode levels of the assignments set (a4q4, a5q2, a5q3): the hand table, decibels, a log-axis bisection,
// the Bode frames, margin bars and guide lines, and a closed-loop step.
import { n, logRange, sim, padd, frame, line, mark, text } from '../../playground/kit.js';

const r = String.raw;

export const dB = x => 20 * Math.log10(x);
export const degAtan = x => Math.atan(x) * 180 / Math.PI;

// Root of f on [lo, hi] by bisection on a log scale (f changes sign once).
export function bisectLog(f, lo, hi) {
  const s = Math.sign(f(lo));
  for (let i = 0; i < 90; i++) { const m = Math.sqrt(lo * hi); if (Math.sign(f(m)) === s) lo = m; else hi = m; }
  return Math.sqrt(lo * hi);
}

// A hand table as TeX: heads are the ω values, rows are [label, values[]] (values already numbers).
export function tableTex(ws, rows, sig = 3) {
  const cols = 'c|' + 'c'.repeat(ws.length);
  const head = r`\omega` + ws.map(w => `&${n(w, 3)}`).join('');
  const body = rows.map(([lab, vals]) => lab + vals.map(v => `&${n(v, sig)}`).join('')).join(r`\\`);
  return r`\(\begin{array}{${cols}}${head}\\\hline ${body}\end{array}\)`;
}

// A frequency grid between lo and hi, dense enough for smooth curves.
export const grid = (lo, hi) => logRange(lo, hi, 600);

// Decade ticks from lo to hi.
export function decades(lo, hi) {
  const t = [];
  for (let d = Math.round(Math.log10(lo)); d <= Math.round(Math.log10(hi)); d++) t.push(Math.pow(10, d));
  return t;
}

// The two Bode frames, with graph paper.
export const magFrame = (cv, xr, yr) => frame(cv, xr, yr, {
  logx: true, xticks: decades(xr[0], xr[1]), xfmt: x => String(+x.toPrecision(3)), yticks: ticks(yr, 20), xl: 'ω (rad/s)',
});
export const phFrame = (cv, xr, yr) => frame(cv, xr, yr, {
  logx: true, xticks: decades(xr[0], xr[1]), xfmt: x => String(+x.toPrecision(3)), yticks: ticks(yr, 45), xl: 'ω (rad/s)',
});
function ticks(yr, step) {
  const t = [];
  for (let y = Math.ceil(yr[0] / step) * step; y <= yr[1] + 1e-9; y += step) t.push(y);
  return t;
}

// Dots at the hand-table points, as plotted on paper.
export function dots(f, ws, ys, col) { ws.forEach((w, i) => mark(f, w, ys[i], 'dot', col, 4)); }

// A vertical bar from y0 to y1 at w with a label (a margin, a reading).
export function bar(f, w, y0, y1, label, col, dx = 6, dy = 0) {
  line(f, [w, w], [y0, y1], col, 3);
  if (label) text(f, w, (y0 + y1) / 2, label, col, dx, dy + 4);
}

// A horizontal guide line across the plot with a label at the left.
export function guide(f, y, label, col) {
  line(f, f.xr, [y, y], col, 1, [4, 4]);
  if (label) text(f, f.xr[0], y, label, col, 6, -5);
}

// Unity-feedback closed-loop step of num/den.
export const closedStep = (num, den, T) => sim(num, padd(den, num), () => 1, T, 2400);
