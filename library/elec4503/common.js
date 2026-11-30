// Plots shared by the ELEC 4503 levels.
import { frame, line, text, mark, band, note, css, nt } from '../../playground/kit.js';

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
