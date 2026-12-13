// Everything a level file needs, from one import. See docs/AUTHORING.md.
export * from './core/complex.js';
export * from './core/poly.js';
export * from './core/control.js';
export * from './core/rootlocus.js';
export * from './core/freq.js';
export * as rf from './core/rf.js';
export { sim } from './core/sim.js';
export * from './plots/canvas.js';
export * as dg from './plots/diagram.js';
export { pick } from './engine/run.js';

// Number for TeX or text: 4 significant figures, no trailing zeros, infinity as a symbol.
export function n(x, sig = 4) {
  if (x === Infinity) return '\\infty';
  if (x === -Infinity) return '-\\infty';
  if (!isFinite(x)) return '?';
  if (Math.abs(x) < 1e-10) return '0';
  return String(+x.toPrecision(sig));
}
export const nt = (x, sig = 4) => n(x, sig).replace('\\infty', '∞').replace('-', '−');

// Polynomial as TeX: [1, 3, 12] -> s^2+3s+12.
export function polyTex(c, v = 's') {
  const N = c.length - 1, parts = [];
  c.forEach((k, i) => {
    if (Math.abs(k) < 1e-12) return;
    const p = N - i, a = n(Math.abs(k));
    const body = p === 0 ? a : `${a === '1' ? '' : a}${v}${p > 1 ? `^${p}` : ''}`;
    parts.push((k < 0 ? '-' : parts.length ? '+' : '') + body);
  });
  return parts.join('') || '0';
}
// (s+a) factor as TeX, with a = 0 giving just s.
export const fac = (a, v = 's') => (Math.abs(a) < 1e-12 ? v : `(${v}${a < 0 ? '-' : '+'}${n(Math.abs(a))})`);
export const cplxTex = z => (Math.abs(z[1]) < 1e-9 ? n(z[0]) : `${n(z[0])}\\pm j${n(Math.abs(z[1]))}`);

// An answer box. ans: (p, A) => number. opts: {unit, tol: {abs, rel}, w}.
export const F = (id, label, ans, opts = {}) => ({ id, label, ans, ...opts });
// A multiple-choice answer. ans: (p, A) => index into options. options may be (p, A) => [...] when they depend on the numbers.
export const Choice = (id, label, options, ans) => ({ id, label, type: 'choice', options, ans });
// A grid of boxes (a matrix, a coefficient row, a Routh array). opts: {heads, rows, matrix}.
export const Grid = (label, cols, fields, opts = {}) => ({ group: true, label, cols, fields, ...opts });

// ---- Answers given on a plot (see docs/AUTHORING.md) ----
// A point clicked on plot `plot`. ans: (p, A) => [re, im]. opts: tol {r} in data units (or {xrel} for a log x axis),
// compare 'x'|'y' (only one coordinate counts), constrain (p, A) => {x}|{y}|{line: [[re, im], deg]}, protractor (p, A) => {at, ref}.
export const Pt = (id, label, plot, ans, opts = {}) => ({ id, label, plot, ans, type: 'point', ...opts });
// A direction dragged from `anchor` (p, A) => [re, im]. ans in degrees from the +real direction. tol {abs} degrees (default 3).
export const Dir = (id, label, plot, anchor, ans, opts = {}) => ({ id, label, plot, anchor, ans, type: 'dir', ...opts });
// Real-axis stretches toggled on or off. cuts: (p, A) => sorted real-axis points; ans: (p, A) => one boolean per stretch
// (cuts.length + 1 of them, from −∞ to the first cut, ..., from the last cut to +∞).
export const Segs = (id, label, plot, cuts, ans, opts = {}) => ({ id, label, plot, cuts, ans, type: 'segments', ...opts });
// A freehand sketch, graded against ans: (p, A) => locus branches, inside view: (p, A) => {x: [lo, hi], y: [lo, hi]}.
export const Sketch = (id, label, plot, ans, view, opts = {}) => ({ id, label, plot, ans, view, type: 'sketch', ...opts });

// Graph-paper tolerances for numbers read off a plot with a ruler or protractor: inside these an answer is accepted,
// with the exact value shown beside it.
export const GRAPH = { angle: { abs: 2 }, length: { rel: 0.04 }, gain: { rel: 0.08 }, dB: { abs: 0.5 } };

// A step's worked answer, in the owner's format (2026-12-05): Given, Need, Formulas used, Work (every value substituted),
// Therefore. Each part is HTML with inline TeX; `work` may be an array of lines.
export function W({ given, need, formulas, work, therefore }) {
  const row = (label, body) => (body ? `<div class="wk-row"><span class="wk-lbl">${label}</span><div class="wk-body">${[].concat(body).map(l => `<div class="wk-ln">${l}</div>`).join('')}</div></div>` : '');
  return `<div class="wk">${row('Given', given)}${row('Need', need)}${row('Formulas used', formulas)}${row('Work', work)}${row('Therefore', therefore)}</div>`;
}

// Integer from lo to hi inclusive.
export const randInt = (rng, lo, hi) => lo + Math.floor(rng() * (hi - lo + 1));
export const range = (a, b, nPts) => Array.from({ length: nPts + 1 }, (_, i) => a + (b - a) * i / nPts);
export const logRange = (a, b, nPts) => Array.from({ length: nPts + 1 }, (_, i) => a * Math.pow(b / a, i / nPts));

// Remember an expensive result (a root locus, a long simulation) by key.
const cache = new Map();
export function memo(key, fn) {
  if (!cache.has(key)) { if (cache.size > 300) cache.clear(); cache.set(key, fn()); }
  return cache.get(key);
}
