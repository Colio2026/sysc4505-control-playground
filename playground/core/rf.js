// RF lines and antennas (ELEC 4503): waveguides, transmission lines, arrays, radiation integrals. No DOM.
// Constants follow the formula sheet: c = 3e8 m/s; eta0 = 120 pi (the practice set states it for radiation).
import { C, cadd, csub, cmul, cdiv, cabs, carg } from './complex.js';

export const C0 = 3e8, ETA0 = 120 * Math.PI, MU0 = 4e-7 * Math.PI, NP_DB = 20 / Math.LN10;   // 1 Np = 8.686 dB

// ---------------- rectangular waveguide ----------------

// Cutoff of the TE/TM mn mode (Hz). Dimensions in metres.
export const fcMN = (m, n, a, b, er = 1) => (C0 / (2 * Math.sqrt(er))) * Math.hypot(m / a, n / b);

// Every mode below fmax, sorted by cutoff: [{m, n, fc, name}]. TM needs m, n >= 1; TE and TM of the same mn share fc.
export function modesBelow(a, b, fmax, er = 1, maxIndex = 6) {
  const out = [];
  for (let m = 0; m <= maxIndex; m++) for (let n = 0; n <= maxIndex; n++) {
    if (m === 0 && n === 0) continue;
    const fc = fcMN(m, n, a, b, er);
    if (fc >= fmax) continue;
    out.push({ m, n, fc, name: m && n ? `TE${m}${n}/TM${m}${n}` : `TE${m}${n}`, te: true, tm: m > 0 && n > 0 });
  }
  return out.sort((x, y) => x.fc - y.fc);
}

// TE10 at frequency f in a guide of width a, filled with er: everything on the sheet's waveguide lines.
export function te10(f, a, er = 1) {
  const w = 2 * Math.PI * f, k = w * Math.sqrt(er) / C0, kc = Math.PI / a, fc = C0 / (2 * a * Math.sqrt(er));
  const beta = Math.sqrt(k * k - kc * kc), vp = w / beta;
  return { fc, k, beta, lg: 2 * Math.PI / beta, vp, vg: (C0 * C0 / er) / vp, Z: w * MU0 / beta, lambda: C0 / f };
}

// Attenuation constant (Np/m) of the TEn0 mode below its cutoff.
export const alphaBelow = (f, a, n = 1) => Math.sqrt((n * Math.PI / a) ** 2 - (2 * Math.PI * f / C0) ** 2);

// ---------------- transmission lines (complex numbers are [re, im]) ----------------

export const gammaL = (ZL, Z0) => cdiv(csub(ZL, C(Z0)), cadd(ZL, C(Z0)));
export const vswr = g => (1 + g) / (1 - g);
export const gammaFromS = s => (s - 1) / (s + 1);
export const returnLoss = g => -20 * Math.log10(g);
export const mismatchLoss = g => -10 * Math.log10(1 - g * g);
export const zFromGamma = (G, Z0 = 1) => cmul(C(Z0), cdiv(cadd(C(1), G), csub(C(1), G)));

// Impedance looking into the line a distance d from the load (bd = beta d in radians).
export function zIn(ZL, Z0, bd) {
  const t = Math.tan(bd);
  if (!isFinite(t) || Math.abs(t) > 1e12) return cdiv(C(Z0 * Z0), ZL);        // quarter wave
  return cmul(C(Z0), cdiv(cadd(ZL, C(0, Z0 * t)), cadd(C(Z0), cmul(C(0, t), ZL))));
}

// First voltage maximum and minimum from the load, for a load reflection angle phi (radians), wavelength lam.
export function extremes(phi, lam) {
  const ph = ((phi % (2 * Math.PI)) + 2 * Math.PI) % (2 * Math.PI);
  const dmax = ph * lam / (4 * Math.PI);
  const dmin = dmax >= lam / 4 ? dmax - lam / 4 : dmax + lam / 4;
  return { dmax, dmin };
}

// Load impedance from the VSWR and the distance to the first voltage minimum (bdmin = beta dmin, radians).
export function zFromSdmin(S, Z0, bdmin) {
  const t = Math.tan(bdmin);
  return cmul(C(Z0), cdiv(C(1, -S * t), C(S, -t)));
}

// |V| and |I| along the line (d from the load), for incident amplitude V0.
export function standingWave(G, V0, Z0, bd) {
  const e = [Math.cos(-2 * bd), Math.sin(-2 * bd)], Gd = cmul(G, e);
  return { V: V0 * cabs(cadd(C(1), Gd)), I: (V0 / Z0) * cabs(csub(C(1), Gd)), G: Gd };
}

// ---------------- arrays ----------------

// |AF| for weights a_n at progressive phase psi.
export function afMag(weights, psi) {
  let re = 0, im = 0;
  weights.forEach((a, n) => { re += a * Math.cos(n * psi); im += a * Math.sin(n * psi); });
  return Math.hypot(re, im);
}
// psi = k d cos(theta) + alpha, with d in wavelengths (kd = 2 pi d).
export const psiOf = (dLam, alpha, theta) => 2 * Math.PI * dLam * Math.cos(theta) + alpha;

// Nulls and maxima of f(theta) >= 0 on [0, pi]: a sweep brackets each one, a ternary search pins it down.
// Returns {nulls: [deg], maxima: [{deg, value}] (value relative to the largest maximum), beam: [deg] (the maxima at
// the top), top}. Degrees rounded to 0.01.
export function extremaOf(fn, n = 3601) {
  const th = i => (Math.PI * i) / (n - 1), v = Array.from({ length: n }, (_, i) => fn(th(i)));
  const pin = (i, sign) => {
    let a = th(Math.max(0, i - 1)), b = th(Math.min(n - 1, i + 1));
    for (let k = 0; k < 80; k++) {
      const m1 = a + (b - a) / 3, m2 = b - (b - a) / 3;
      if (sign * fn(m1) < sign * fn(m2)) b = m2; else a = m1;
    }
    return (a + b) / 2;
  };
  const roughTop = Math.max(...v), mins = [], maxs = [];
  for (let i = 0; i < n; i++) {
    const l = i > 0 ? v[i - 1] : null, r = i < n - 1 ? v[i + 1] : null;
    const isMin = (l == null || v[i] <= l) && (r == null || v[i] <= r);
    const isMax = (l == null || v[i] >= l) && (r == null || v[i] >= r) && ((l != null && v[i] > l) || (r != null && v[i] > r));
    if (isMin) { const t = l == null ? 0 : r == null ? Math.PI : pin(i, 1); if (fn(t) < 1e-6 * roughTop) mins.push(t); }
    if (isMax) { const t = l == null ? 0 : r == null ? Math.PI : pin(i, -1); maxs.push({ t, f: fn(t) }); }
  }
  const top = Math.max(...maxs.map(m => m.f));
  const deg = t => +((t * 180) / Math.PI).toFixed(2);
  const dedupe = xs => xs.filter((x, i) => i === 0 || Math.abs((x.deg ?? x) - (xs[i - 1].deg ?? xs[i - 1])) > 0.2);
  const nulls = dedupe(mins.map(deg)), maxima = dedupe(maxs.map(m => ({ deg: deg(m.t), value: m.f / top })));
  return { nulls, maxima, beam: maxima.filter(m => m.value > 0.999).map(m => m.deg), top };
}

// ---------------- radiation ----------------

// Integral of U(theta, phi) sin(theta) over a patch of the sphere (Simpson's rule in both angles).
export function sphereIntegral(U, th = [0, Math.PI], ph = [0, 2 * Math.PI], n = 240) {
  const N = n % 2 ? n + 1 : n, ht = (th[1] - th[0]) / N, hp = (ph[1] - ph[0]) / N;
  const w = i => (i === 0 || i === N ? 1 : i % 2 ? 4 : 2);
  let s = 0;
  for (let i = 0; i <= N; i++) {
    const t = th[0] + i * ht, st = Math.sin(t);
    for (let j = 0; j <= N; j++) s += w(i) * w(j) * U(t, ph[0] + j * hp) * st;
  }
  return (s * ht * hp) / 9;
}

export { C, cabs, carg };
