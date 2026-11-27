// Frequency response of any num/den: Bode magnitude and (continuous) phase, gain and phase margins.
import { csub, cabs, carg, deg } from './complex.js';
import { ptrim, roots } from './poly.js';

// Factor once so the phase can be summed factor by factor (no wrapping jumps).
export function freqModel(num, den) {
  const n = ptrim(num), d = ptrim(den);
  return { k: n[0] / d[0], z: roots(n), p: roots(d) };
}

// [magnitude in dB, phase in degrees] at w rad/s.
export function bodeAt(m, w) {
  const s = [0, w];
  let mag = Math.abs(m.k), ph = m.k < 0 ? 180 : 0;
  for (const z of m.z) { const v = csub(s, z); mag *= cabs(v); ph += deg(carg(v)); }
  for (const p of m.p) { const v = csub(s, p); mag /= cabs(v); ph -= deg(carg(v)); }
  return [20 * Math.log10(mag), ph];
}

function crossing(f, target, lo, hi, n = 3000) {
  let w0 = lo, v0 = f(lo) - target;
  for (let i = 1; i <= n; i++) {
    const w1 = lo * Math.pow(hi / lo, i / n), v1 = f(w1) - target;
    if (v0 > 0 && v1 <= 0) {
      let a = w0, b = w1;
      for (let k = 0; k < 60; k++) { const mid = Math.sqrt(a * b); if (f(mid) - target > 0) a = mid; else b = mid; }
      return Math.sqrt(a * b);
    }
    w0 = w1; v0 = v1;
  }
  return null;
}

// Gain crossover wgc, phase margin pm (deg), phase crossover wpc, gain margin gm (dB). null where there is none.
export function margins(m, lo = 1e-4, hi = 1e4) {
  const wgc = crossing(w => bodeAt(m, w)[0], 0, lo, hi);
  const wpc = crossing(w => bodeAt(m, w)[1], -180, lo, hi);
  return {
    wgc, wpc,
    pm: wgc === null ? null : 180 + bodeAt(m, wgc)[1],
    gm: wpc === null ? null : -bodeAt(m, wpc)[0],
  };
}

// Straight-line (asymptotic) magnitude in dB: kBode / s^nInt, corners at zeroCorners and poleCorners.
export function asympMag(kBode, nInt, zeroCorners, poleCorners, w) {
  let m = 20 * Math.log10(Math.abs(kBode)) - 20 * nInt * Math.log10(w);
  for (const c of poleCorners) if (w > c) m -= 20 * Math.log10(w / c);
  for (const c of zeroCorners) if (w > c) m += 20 * Math.log10(w / c);
  return m;
}
