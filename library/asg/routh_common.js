// Helpers shared by the Assignment 3 Routh and root-locus levels (a3q3 to a3q6).
import { n, nt, frame, band, text, css } from '../../playground/kit.js';

const r = String.raw;

// The angle of the vector (x, y) as one worked line, quadrant handled: tan^-1 of the components, then the correction.
export function angTex(x, y, a) {
  if (Math.abs(x) < 1e-9) return r`\((0,\ ${n(y)})\) points straight ${y > 0 ? 'up' : 'down'}: \(${n(a)}^\circ\)`;
  if (x > 0 && y >= 0) return r`\(\tan^{-1}\dfrac{${n(y)}}{${n(x)}}=${n(a)}^\circ\)`;
  if (x > 0) return r`\(-\tan^{-1}\dfrac{${n(-y)}}{${n(x)}}=${n(a)}^\circ\)`;
  if (y >= 0) return r`\(180^\circ-\tan^{-1}\dfrac{${n(y)}}{${n(-x)}}=${n(a)}^\circ\)`;
  return r`\(-180^\circ+\tan^{-1}\dfrac{${n(-y)}}{${n(-x)}}=${n(a)}^\circ\)`;
}

// A complex number as TeX: -0.3+j3.148.
export const cTex = q => (Math.abs(q[1]) < 1e-9 ? n(q[0]) : `${n(q[0])}${q[1] < 0 ? '-' : '+'}j${n(Math.abs(q[1]))}`);

// Poles as plain text for a readout.
export const polesText = rs => rs.map(q => (Math.abs(q[1]) < 1e-9 ? nt(q[0], 3) : `${nt(q[0], 3)} ${q[1] < 0 ? '−' : '+'} j${nt(Math.abs(q[1]), 3)}`)).join(',  ');

// Stable / on the limit / unstable, as a readout span.
export const stability = rs => (rs.every(q => q[0] < -1e-6) ? '<span class="ok">stable</span>'
  : rs.some(q => q[0] > 1e-6) ? '<span class="bad">unstable</span>' : '<span class="warn">on the limit</span>');

// An s-plane with the right half shaded "unstable".
export function splane(cv, xr, yr) {
  const f = frame(cv, xr, yr, { xl: 'σ', equal: true });
  band(f, 0, f.xr[1], css('--bad'), { vertical: true, alpha: 0.07 });
  text(f, f.xr[1], f.yr[1], 'unstable', css('--bad'), -6, 16, 'right');
  return f;
}

// "2K" or "K" for a coefficient times K.
export const kTex = c => `${c === 1 ? '' : n(c)}K`;
