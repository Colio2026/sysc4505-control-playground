// Plots shared by the ELEC 4503 levels.
import { frame, line, text, mark, band, note, css, n, nt, arrow, smithFrame, gammaCircle, polarFrame, polarCurve, rf } from '../../playground/kit.js';

// Lines for the "Work" row of a worked answer (kit W), every number substituted.
const R = String.raw, dg = x => (x * 180) / Math.PI;
export const zTex = z => (Math.abs(z[1]) < 1e-9 ? `${n(z[0])}` : `${n(z[0])}${z[1] < 0 ? '-' : '+'}j${n(Math.abs(z[1]))}`);
export const par = v => (v < 0 ? `(${n(v)})` : n(v));

// Gamma = (Z - Z0)/(Z + Z0): top and bottom as magnitude and angle, then divide and subtract. Z0 = 1 for a normalized z.
export function gammaLines(Z, Z0) {
  const N = [Z[0] - Z0, Z[1]], D = [Z[0] + Z0, Z[1]], nm = Math.hypot(...N), dm = Math.hypot(...D);
  const G = rf.gammaL(Z, Z0), g = rf.cabs(G), ang = dg(rf.carg(G));
  const out = [R`\(\Gamma_L=\dfrac{(${zTex(Z)})-${Z0}}{(${zTex(Z)})+${Z0}}=\dfrac{${zTex(N)}}{${zTex(D)}}\)`];
  if (Math.abs(Z[1]) < 1e-9) {
    out.push(N[0] < 0
      ? R`\(=${n(N[0] / D[0])}\): negative and real, so \(|\Gamma_L|=${n(g)}\) and \(\angle\Gamma_L=180^\circ\)`
      : R`\(=${n(N[0] / D[0])}\): positive and real, so \(|\Gamma_L|=${n(g)}\) and \(\angle\Gamma_L=0^\circ\)`);
    return out;
  }
  const aN = dg(Math.atan2(N[1], N[0])), aD = dg(Math.atan2(D[1], D[0])), diff = aN - aD;
  out.push(
    R`top: \(\sqrt{${par(N[0])}^2+${par(N[1])}^2}=${n(nm)}\), angle \(${n(aN)}^\circ\)`,
    R`bottom: \(\sqrt{${par(D[0])}^2+${par(D[1])}^2}=${n(dm)}\), angle \(${n(aD)}^\circ\)`,
    R`\(|\Gamma_L|=\dfrac{${n(nm)}}{${n(dm)}}=${n(g)}\), \(\ \angle\Gamma_L=${n(aN)}^\circ-${par(aD)}^\circ=${n(diff)}^\circ${Math.abs(diff - ang) > 1e-6 ? R`\equiv${n(ang)}^\circ` : ''}\)`);
  return out;
}
// Z = Z0 (1 + Gamma)/(1 - Gamma), Gamma given as [re, im]: top and bottom in polar form, then back to R + jX.
export function zFromGammaLines(G, Z0) {
  const T = [1 + G[0], G[1]], B = [1 - G[0], -G[1]], tm = Math.hypot(...T), bm = Math.hypot(...B);
  const aT = dg(Math.atan2(T[1], T[0])), aB = dg(Math.atan2(B[1], B[0])), M = tm / bm, a = aT - aB, Z = rf.zFromGamma(G, Z0);
  return [
    R`\(\Gamma_L=${zTex(G)}\)`,
    R`\(1+\Gamma_L=${zTex(T)}=${n(tm)}\angle${n(aT)}^\circ\), \(\ 1-\Gamma_L=${zTex(B)}=${n(bm)}\angle${n(aB)}^\circ\)`,
    R`\(Z_L=${Z0}\cdot\dfrac{${n(tm)}}{${n(bm)}}\angle(${n(aT)}^\circ-${par(aB)}^\circ)=${n(Z0 * M)}\angle${n(a)}^\circ\)`,
    R`\(=${n(Z0 * M)}\cos(${n(a)}^\circ)+j\,${n(Z0 * M)}\sin(${n(a)}^\circ)=${zTex(Z)}\ \Omega\)`,
  ];
}
export const sLine = g => R`\(S=\dfrac{1+${n(g)}}{1-${n(g)}}=${n(rf.vswr(g))}\)`;
export const rlLine = g => R`\(\text{RL}=-20\log_{10}(${n(g)})=${n(rf.returnLoss(g))}\) dB`;
export const prLine = g => R`\(|\Gamma_L|^2=${n(g)}^2=${n(g * g, 4)}=${n(100 * g * g, 3)}\,\%\)`;

// The mode chart: one row per mode, a bar from its cutoff to the right edge (it propagates there), and the operating
// frequencies as vertical lines. modes: [{name, fc (Hz), show}]; o: {fmax (Hz), ops: [{f, label}], band: [f1, f2],
// empty: [{name, fc}] drawn faint (the same guide without the dielectric)}.
export function modeChart(cv, modes, o) {
  const G = 1e9, rows = modes.length, fmax = o.fmax / G;
  const f = frame(cv, [0, fmax], [0, rows + 1], { xl: 'f (GHz)', yticks: [] });
  if (o.band) {
    band(f, o.band[0] / G, o.band[1] / G, css('--c'), { vertical: true, alpha: 0.12 });
    text(f, (o.band[0] + o.band[1]) / 2 / G, rows + 0.7, 'single mode', css('--c'), 0, 0, 'center');
  }
  (o.empty || []).forEach((m, i) => {
    const y = rows - i;
    line(f, [m.fc / G, fmax], [y + 0.22, y + 0.22], css('--locus'), 3, [4, 3]);
  });
  modes.forEach((m, i) => {
    const y = rows - i;
    text(f, 0, y, m.show ? m.name : '?', m.show ? css('--ink') : css('--muted'), 4, 4);   // unfound modes stay unnamed
    if (!m.show) { line(f, [0, fmax], [y, y], css('--grid'), 1, [2, 4]); return; }
    line(f, [m.fc / G, fmax], [y, y], css('--a'), 6);
    mark(f, m.fc / G, y, 'dot', css('--a'), 5);
    text(f, m.fc / G, y, `${nt(m.fc / G, 4)}`, css('--a'), -4, -9, 'right');
  });
  for (const op of o.ops || []) {
    line(f, [op.f / G, op.f / G], [0, rows + 1], css('--b'), 1.6, [5, 4]);
    text(f, op.f / G, 0.25, op.label || `${nt(op.f / G, 4)} GHz`, css('--b'), 5, 0);
  }
  if (!modes.some(m => m.show)) note(f, 'Each cutoff you find adds its mode.');
  return f;
}

// A wave travelling along z, drawn as cos(beta z) under an envelope: a = [{z0, z1, kind: 'wave'|'decay', beta, alpha}].
export function zWave(cv, segs, zmax, o = {}) {
  const f = frame(cv, [0, zmax], [-1.25, 1.25], { xl: o.xl || 'z', yticks: [-1, 0, 1] });
  let amp = 1;
  for (const s of segs) {
    const xs = [], ys = [], env = [];
    for (let i = 0; i <= 600; i++) {
      const z = s.z0 + ((s.z1 - s.z0) * i) / 600;
      const a = s.kind === 'decay' ? amp * Math.exp(-s.alpha * (z - s.z0)) : amp;
      xs.push(z); ys.push(s.kind === 'decay' ? a : a * Math.cos(s.beta * (z - s.z0))); env.push(a);
    }
    if (s.shade) band(f, s.z0, s.z1, css('--warn'), { vertical: true, alpha: 0.1 });
    line(f, xs, env, css('--locus'), 1, [3, 3]);
    line(f, xs, env.map(v => -v), css('--locus'), 1, [3, 3]);
    line(f, xs, ys, s.col || css('--a'), 2);
    if (s.kind === 'decay') amp *= Math.exp(-s.alpha * (s.z1 - s.z0));
  }
  return f;
}

// ---------------- transmission lines ----------------

const rad = d => (d * Math.PI) / 180;

// The Smith chart with points, constant-VSWR circles and rotations.
// o: {points: [{g: [re, im], label, col, type}], circles: [|Gamma|], arcs: [{r, from (deg), sweep (deg, clockwise > 0), col, label}]}
export function smithPlot(cv, o = {}) {
  const f = smithFrame(cv, { maxH: o.maxH || 400 });
  for (const r of o.circles || []) gammaCircle(f, r, css('--d'));
  for (const a of o.arcs || []) {
    const xs = [], ys = [], n = Math.max(8, Math.ceil(Math.abs(a.sweep) / 2));
    for (let i = 0; i <= n; i++) { const t = rad(a.from - (a.sweep * i) / n); xs.push(a.r * Math.cos(t)); ys.push(a.r * Math.sin(t)); }
    line(f, xs, ys, a.col || css('--b'), 2.5);
    const t1 = rad(a.from - a.sweep), t0 = rad(a.from - a.sweep + Math.sign(a.sweep) * 4);
    arrow(f, a.r * Math.cos(t0), a.r * Math.sin(t0), a.r * Math.cos(t1), a.r * Math.sin(t1), a.col || css('--b'), 2.5);
    if (a.label) { const tm = rad(a.from - a.sweep / 2); text(f, 1.12 * a.r * Math.cos(tm), 1.12 * a.r * Math.sin(tm), a.label, a.col || css('--b'), 0, 0, 'center'); }
  }
  for (const p of o.points || []) {
    mark(f, p.g[0], p.g[1], p.type || 'dot', p.col || css('--a'), 6);
    // On the real axis the chart's own r labels sit just above: put the point's label below it.
    if (p.label) text(f, p.g[0], p.g[1], p.label, p.col || css('--a'), Math.abs(p.g[1]) < 0.03 ? -4 : 9, Math.abs(p.g[1]) < 0.03 ? 18 : -8);
  }
  return f;
}

// |V(d)| and |I(d)|·Z0 along the line, d measured from the load toward the generator.
// G: load Gamma [re, im]; o: {V0, lam (m), dmax (m), unit: 'cm'|'mm'|'λ', marks: [{d (m), label, col}], note (centred), caption (top left)}
export function swPlot(cv, G, o) {
  const unit = o.unit || 'cm', k = unit === 'mm' ? 1000 : unit === 'cm' ? 100 : 1 / o.lam;
  const span = (o.dmax ?? o.lam) * k, V0 = o.V0 ?? 1;
  const top = V0 * (1 + Math.hypot(G[0], G[1])) * 1.18;
  const f = frame(cv, [0, span], [0, top], { xl: `d from the load (${unit}), toward the generator →` });
  const ds = Array.from({ length: 601 }, (_, i) => (span * i) / 600);
  const sw = ds.map(d => rf.standingWave(G, V0, 1, (2 * Math.PI * d) / k / o.lam));
  line(f, ds, sw.map(x => x.I), css('--c'), 1.8, [5, 3]);
  line(f, ds, sw.map(x => x.V), css('--a'), 2.5);
  line(f, [0, span], [V0, V0], css('--muted'), 1, [2, 4]);
  for (const m of o.marks || []) {
    line(f, [m.d * k, m.d * k], [0, top], m.col || css('--b'), 1.2, [4, 3]);
    text(f, m.d * k, top, m.label, m.col || css('--b'), 4, 14);
  }
  if (o.note) note(f, o.note);
  if (o.caption) text(f, 0, top, o.caption, css('--muted'), 8, 16);
  return f;
}

// ---------------- arrays ----------------

// A pattern in a plane through the array (z) axis. curves: [{r: theta => value in [0, 1], col, wd, dash}];
// o: {rays: [{deg, col, label}] drawn on both halves, note}.
export function patternPlot(cv, curves, o = {}) {
  const f = polarFrame(cv, { maxH: o.maxH || 380, axisLabel: o.axisLabel || 'z', rLabel: o.rLabel || (/array/.test(o.axisLabel || '') ? ['radius =', '|AF| ÷ max'] : undefined) });
  for (const c of curves) polarCurve(f, c.r, c.col || css('--a'), c.wd || 2.4, c.dash || []);
  for (const ray of o.rays || []) {
    const t = (ray.deg * Math.PI) / 180, col = ray.col || css('--b');
    for (const sg of ray.deg % 180 === 0 ? [1] : [1, -1]) line(f, [0, 1.04 * sg * Math.sin(t)], [0, 1.04 * Math.cos(t)], col, 1.3, [4, 3]);
    if (ray.label) text(f, 1.0 * Math.sin(t), 1.0 * Math.cos(t), ray.label, col, 4, ray.deg > 90 ? 14 : -4);
  }
  if (o.note) note(f, o.note);
  return f;
}

// |AF| against psi (in units of pi). The visible range [lo, hi] (radians) is shaded and drawn bold.
export function psiPlot(cv, fn, win, o = {}) {
  const lo = Math.min(-2, Math.floor(win[0] / Math.PI) - 0.25), hi = Math.max(2, Math.ceil(win[1] / Math.PI) + 0.25);
  const f = frame(cv, [lo, hi], [0, 1.18], { xl: 'ψ / π', yticks: [0, 0.5, 1] });
  const xs = Array.from({ length: 801 }, (_, i) => lo + ((hi - lo) * i) / 800);
  line(f, xs, xs.map(x => fn(x * Math.PI)), css('--locus'), 1.5, [4, 3]);
  if (o.visible !== false) {
    band(f, win[0] / Math.PI, win[1] / Math.PI, css('--c'), { vertical: true, alpha: 0.12 });
    const vs = xs.filter(x => x >= win[0] / Math.PI && x <= win[1] / Math.PI);
    line(f, vs, vs.map(x => fn(x * Math.PI)), css('--a'), 2.5);
    text(f, (win[0] + win[1]) / 2 / Math.PI, 1.12, 'visible: 0° ≤ θ ≤ 180°', css('--c'), 0, 0, 'center');
    text(f, win[1] / Math.PI, 0, 'θ = 0°', css('--c'), -4, -6, 'right');
    text(f, win[0] / Math.PI, 0, 'θ = 180°', css('--c'), 4, -6);
  } else note(f, o.note || '');
  return f;
}
