// Plots shared by the ELEC 4503 levels.
import { frame, line, text, mark, band, note, css, n, nt, arrow, gammaCircle, polarFrame, polarCurve, rf } from '../../playground/kit.js';

// Lines for the "Work" row of a worked answer (kit W), every number substituted.
const R = String.raw;
export const zTex = z => (Math.abs(z[1]) < 1e-9 ? `${n(z[0])}` : `${n(z[0])}${z[1] < 0 ? '-' : '+'}j${n(Math.abs(z[1]))}`);
// (The transmission-line levels work on the Smith chart, owner 2026-12-18: no Gamma-by-complex-division lines here any more.)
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

// ---------------- transmission lines: the Smith chart, done by hand ----------------

const rad = d => (d * Math.PI) / 180;

// The point Gamma = [re, im] as the chart prints it: z = r + jx (z = (1 + Gamma)/(1 - Gamma)).
export const zOfGamma = ([x, y]) => { const d = (1 - x) ** 2 + y * y; return [(1 - x * x - y * y) / d, (2 * y) / d]; };
// Where a point at angle deg (of Gamma, from the right-hand axis) sits on the two wavelength scales round the rim.
// Both start at 0 on the left (the short); "toward generator" runs clockwise, "toward load" counter-clockwise; a turn is 0.5.
export const wtg = deg => ((((180 - deg) / 720) % 0.5) + 0.5) % 0.5;
export const wtl = deg => (0.5 - wtg(deg)) % 0.5;
// A chart reading as text: 2 decimals, as the printed grid allows.
export const zChart = z => `${z[0].toFixed(2)} ${z[1] < 0 ? '−' : '+'} j${Math.abs(z[1]).toFixed(2)}`;

// The cookbook (owner, 2026-12-18), for every transmission-line level's "remember" list.
export const COOKBOOK = [
  R`<b>1. The chart.</b> Every point is a normalized impedance \(z=Z/Z_0=r+jx\): \(r\) circles, \(x\) arcs (\(+x\) top, \(-x\) bottom). Centre \(z=1\) (matched), left end the short (\(z=0\)), right end the open.`,
  R`<b>2. VSWR circle.</b> Compass on the centre, open it to \(r=S\) on the right-hand axis, draw the circle. Its radius is \(|\Gamma|\).`,
  R`<b>3. Start point.</b> \(V_{\min}\) is the LEFT crossing of the circle with the axis (\(r=1/S\)); \(V_{\max}\) is the RIGHT crossing (\(r=S\)).`,
  R`<b>4. Rotate</b> along the circle by the distance in wavelengths, read on the rim: toward the LOAD counter-clockwise ("wavelengths toward load"), toward the GENERATOR clockwise ("wavelengths toward generator"). A full turn is \(\lambda/2\) (\(\lambda_g/2\) in a guide); \(d\) in mm is \(d/\lambda\) on the scale.`,
  R`<b>5. Read</b> \(z\) where you land (the \(r\) circle and the \(x\) arc through the point), then \(Z=Z_0z\) (\(Z_{\text{TE}}\) in a waveguide).`,
  R`<b>Backwards</b> (load known): plot \(z_L=Z_L/Z_0\), compass circle through it, \(S\) where it crosses the right-hand axis, \(|\Gamma|\) = its radius; rotate clockwise to the right crossing (\(V_{\max}\)) or the left (\(V_{\min}\)) and read the distance on the "toward generator" scale.`,
];

// Where the chart construction comes from, for the "Where this comes from" boxes.
export const WHY = {
  chart: R`<p>The sheet's \(\Gamma_L\) line, divided by \(Z_0\): \(z=\dfrac{Z}{Z_0}=\dfrac{1+\Gamma}{1-\Gamma}\). The chart is the \(\Gamma\)-plane (centre \(\Gamma=0\), rim \(|\Gamma|=1\)) with every point labelled by its \(z\) instead: the \(r\) circles and \(x\) arcs are where \(\text{Re}\,z\) and \(\text{Im}\,z\) are constant. Reading \(z\) at a point does the complex division for you.</p>`,
  circle: R`<p>On the real axis \(\Gamma\) is real. On the right \(\Gamma=+|\Gamma|\), so \(z=\dfrac{1+|\Gamma|}{1-|\Gamma|}=S\) (the sheet's VSWR line); on the left \(\Gamma=-|\Gamma|\), so \(z=1/S\). The circle through \(r=S\) is therefore the circle of radius \(|\Gamma|\): every point with this VSWR.</p>`,
  ends: R`<p>\(V(z)\propto1+\Gamma(z)\) (sheet). \(|1+\Gamma|\) is largest where \(\Gamma\) is positive real (the right crossing: \(V_{\max}\), \(z=S\)) and smallest where it is negative real (the left crossing: \(V_{\min}\), \(z=1/S\)). These are the sheet's "impedance at the extremes" line.</p>`,
  rotate: R`<p>The sheet's voltage line: the reflected term at a distance \(z\) from the load is \(\Gamma_Le^{-j2\beta z}\). Moving along a lossless line keeps \(|\Gamma|\) (stay on the circle) and turns its angle by \(2\beta d=720^\circ\,d/\lambda\): clockwise toward the generator (the angle falls), counter-clockwise toward the load. A full turn (\(360^\circ\)) is \(d=\lambda/2\), the sheet's spacing line; the rim scales are this angle already divided out, in wavelengths.</p>`,
};

// The Smith chart, printed like the paper one: r circles and x arcs (labelled), the two wavelength scales round the rim
// (ticks every 0.01, numbers every 0.05: "toward generator" inside, "toward load" outside), and snap points for the ruler
// at the centre and at both ends of the horizontal axis.
const R_MAJ = [0.2, 0.4, 0.6, 0.8, 1, 1.5, 2, 3, 5], R_MIN = [0.1, 0.3, 0.5, 0.7, 0.9, 1.2, 1.4, 1.6, 1.8, 2.5, 4, 10];
const X_MAJ = [0.2, 0.4, 0.6, 0.8, 1, 1.5, 2, 3, 5], X_MIN = [0.1, 0.3, 0.5, 0.7, 0.9, 1.2, 1.4, 1.6, 1.8, 2.5, 4, 10];
const MONO = '"JetBrains Mono", Consolas, monospace';
function smithChart(cv, o = {}) {
  const f = frame(cv, [-1.33, 1.33], [-1.33, 1.33], { equal: true, bare: true, maxH: o.maxH || 560 });
  const { ctx, X, Y } = f, U = X(1) - X(0);
  const ring = (cx, cy, r) => { ctx.beginPath(); ctx.arc(X(cx), Y(cy), r * U, 0, 7); ctx.stroke(); };
  ctx.save();
  ctx.beginPath(); ctx.arc(X(0), Y(0), U, 0, 7); ctx.clip();
  ctx.lineWidth = 0.8; ctx.strokeStyle = css('--grid');
  for (const r of R_MIN) ring(r / (1 + r), 0, 1 / (1 + r));
  for (const x of X_MIN) for (const sg of [1, -1]) ring(1, sg / x, 1 / x);
  for (const unit of [false, true]) {
    ctx.strokeStyle = unit ? css('--axis') : css('--locus'); ctx.lineWidth = unit ? 1.4 : 1;
    for (const r of R_MAJ) if ((r === 1) === unit) ring(r / (1 + r), 0, 1 / (1 + r));
    for (const x of X_MAJ) if ((x === 1) === unit) for (const sg of [1, -1]) ring(1, sg / x, 1 / x);
  }
  ctx.strokeStyle = css('--axis'); ctx.lineWidth = 1.2;
  ctx.beginPath(); ctx.moveTo(X(-1), Y(0)); ctx.lineTo(X(1), Y(0)); ctx.stroke();
  ctx.restore();

  ctx.save();
  ctx.strokeStyle = css('--axis'); ctx.lineWidth = 1.6; ring(0, 0, 1);
  // The wavelength scales: one set of ticks (0.01 apart), two rows of numbers. A reading w toward the generator sits at
  // the angle 180 - 720w degrees; toward the load the same tick reads 0.5 - w.
  ctx.lineWidth = 1;
  for (let k = 0; k < 50; k++) {
    const t = rad(180 - 7.2 * k), r1 = k % 5 ? 1.022 : 1.045;
    ctx.beginPath(); ctx.moveTo(X(Math.cos(t)), Y(Math.sin(t))); ctx.lineTo(X(r1 * Math.cos(t)), Y(r1 * Math.sin(t))); ctx.stroke();
  }
  ctx.font = `10px ${MONO}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  const hw = ctx.measureText('0.00').width / 2 + 1, hh = 6;
  for (let k = 0; k < 10; k++) {
    const w = k * 0.05, t = rad(180 - 720 * w), c = Math.cos(t), s = Math.sin(t);
    const ext = hw * Math.abs(c) + hh * Math.abs(s), r1 = 1.045 * U + 3 + ext, r2 = r1 + 2 * ext + 2;
    ctx.fillStyle = css('--ink'); ctx.fillText(w.toFixed(2), X(0) + r1 * c, Y(0) - r1 * s);
    ctx.fillStyle = css('--c'); ctx.fillText(((0.5 - w) % 0.5).toFixed(2), X(0) + r2 * c, Y(0) - r2 * s);
  }
  ctx.textBaseline = 'alphabetic';
  // What the two rows are: top left (inner, toward the generator) and top right (outer, toward the load).
  ctx.textAlign = 'left'; ctx.fillStyle = css('--ink');
  ctx.fillText('wavelengths toward', X(-1.32), Y(1.32) + 10); ctx.fillText('generator ↻ (inner)', X(-1.32), Y(1.32) + 22);
  ctx.textAlign = 'right'; ctx.fillStyle = css('--c');
  ctx.fillText('wavelengths toward', X(1.32), Y(1.32) + 10); ctx.fillText('load ↺ (outer)', X(1.32), Y(1.32) + 22);
  // r on the horizontal axis, x just inside the rim where each arc meets it.
  ctx.fillStyle = css('--muted'); ctx.font = `9px ${MONO}`; ctx.textAlign = 'center';
  for (const r of [0, ...R_MAJ]) ctx.fillText(String(r), X((r - 1) / (r + 1)) + (r === 0 ? 7 : 0), Y(0) - 3);
  for (const x of X_MAJ) for (const sg of [1, -1]) {
    const g = [(x * x - 1) / (x * x + 1), (sg * 2 * x) / (x * x + 1)];
    ctx.fillText(`${sg > 0 ? '+' : '−'}j${x}`, X(0.9 * g[0]), Y(0.9 * g[1]) + 3);
  }
  ctx.textAlign = 'left'; ctx.fillText('short', X(-0.985), Y(0) + 12);
  ctx.textAlign = 'right'; ctx.fillText('open', X(0.985), Y(0) + 12);
  ctx.fillStyle = css('--axis'); ctx.beginPath(); ctx.arc(X(0), Y(0), 2.5, 0, 7); ctx.fill();
  ctx.restore();
  f.snaps.push([0, 0], [-1, 0], [1, 0]);
  f.smith = true;
  return f;
}

// Text on a small box of the panel colour, so it stays legible over the grid.
function tag(f, x, y, s, col, dx = 0, dy = 0, al = 'center') {
  const { ctx, X, Y } = f;
  ctx.save(); ctx.font = `bold 11px ${MONO}`;
  const w = ctx.measureText(s).width, px = X(x) + dx, py = Y(y) + dy, x0 = al === 'center' ? px - w / 2 : al === 'right' ? px - w : px;
  ctx.globalAlpha = 0.88; ctx.fillStyle = css('--panel'); ctx.fillRect(x0 - 3, py - 11, w + 6, 15);
  ctx.globalAlpha = 1; ctx.fillStyle = col; ctx.textAlign = 'left'; ctx.fillText(s, x0, py);
  ctx.restore();
}

// The constant-r circle and constant-x arc through the point Gamma: where z is read (step 5).
function readLines(f, G, col) {
  const { ctx, X, Y } = f, U = X(1) - X(0), [r, x] = zOfGamma(G);
  ctx.save();
  ctx.beginPath(); ctx.arc(X(0), Y(0), U, 0, 7); ctx.clip();
  ctx.strokeStyle = col; ctx.lineWidth = 1.8;
  ctx.beginPath(); ctx.arc(X(r / (1 + r)), Y(0), U / (1 + r), 0, 7); ctx.stroke();
  if (Math.abs(x) > 1e-6) { ctx.setLineDash([2, 4]); ctx.beginPath(); ctx.arc(X(1), Y(1 / x), U / Math.abs(x), 0, 7); ctx.stroke(); }
  ctx.restore();
}

// A rotation round a VSWR circle, as done by hand: the arc on the circle (with its arrow), the same angle on the rim scale,
// and the two radial pencil lines from the centre out to the scale. a: {g (radius), from (deg), sweep (deg, clockwise > 0), col, label,
// at (radius to draw the arc at, default g: a second turn from the same start goes just inside), ring (radius of the rim arc)}.
function rotation(f, a) {
  const col = a.col || css('--b'), n = Math.max(12, Math.ceil(Math.abs(a.sweep) / 2)), t = i => rad(a.from - (a.sweep * i) / n);
  const arc = r => { const xs = [], ys = []; for (let i = 0; i <= n; i++) { xs.push(r * Math.cos(t(i))); ys.push(r * Math.sin(t(i))); } return [xs, ys]; };
  const R = a.at ?? a.g;
  for (const tt of [t(0), t(n)]) line(f, [0, 1.045 * Math.cos(tt)], [0, 1.045 * Math.sin(tt)], col, 1.2, [4, 3]);
  f.ctx.save(); f.ctx.globalAlpha = 0.55; line(f, ...arc(a.ring ?? 1.012), col, 5); f.ctx.restore();
  line(f, ...arc(R), col, 3);
  const t1 = t(n), t0 = rad(a.from - a.sweep + Math.sign(a.sweep) * Math.min(6, Math.abs(a.sweep) / 2));
  arrow(f, R * Math.cos(t0), R * Math.sin(t0), R * Math.cos(t1), R * Math.sin(t1), col, 3);
  if (a.label) { const tm = rad(a.from - a.sweep / 2), lr = a.ring && a.ring < 1 ? 0.74 : 0.84; tag(f, lr * Math.cos(tm), lr * Math.sin(tm), a.label, col); }
}

// The Smith chart with what the finished steps have earned.
// o: {circles: [|Gamma| or {g, col}] (VSWR circles), rays: [{g: [re, im], col}] (pencil line from the centre through a point
//    out to the scales), rots: [{g, from, sweep, col, label}] (see rotation), reads: [{g: [re, im], col}] (r circle and x arc
//    through a point), points: [{g: [re, im], label, col, type, below}]}.
// Every circle's two axis crossings become ruler snap points.
export function smithPlot(cv, o = {}) {
  const f = smithChart(cv, { maxH: o.maxH });
  for (const c of o.circles || []) {
    const g = typeof c === 'number' ? c : c.g;
    gammaCircle(f, g, (c && c.col) || css('--d'), 2.2, [7, 4]);
    f.snaps.push([g, 0], [-g, 0]);
  }
  for (const r of o.reads || []) readLines(f, r.g, r.col || css('--b'));
  for (const r of o.rays || []) {
    const a = Math.atan2(r.g[1], r.g[0]);
    line(f, [0, 1.045 * Math.cos(a)], [0, 1.045 * Math.sin(a)], r.col || css('--a'), 1.2, [4, 3]);
  }
  for (const a of o.rots || []) rotation(f, a);
  for (const p of o.points || []) {
    const col = p.col || css('--a'), onAxis = Math.abs(p.g[1]) < 0.03;
    mark(f, p.g[0], p.g[1], p.type || 'dot', col, 7);
    // On the axis the chart's own r numbers sit just above: put the label below (or above, with below: false).
    if (p.label) {
      const right = p.g[0] < 0.25;
      if (onAxis) tag(f, p.g[0], p.g[1], p.label, col, 0, p.below === false ? -12 : 22);
      else tag(f, p.g[0], p.g[1], p.label, col, right ? 10 : -10, p.g[1] > 0 ? -10 : 18, right ? 'left' : 'right');
    }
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
