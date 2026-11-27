// Root locus of 1 + K num/den = 0: sketching rules and the locus itself.
import { C, csub, cabs, carg, deg, wrap180 } from './complex.js';
import { padd, pscale, psub, pmul, pderiv, polyval, roots } from './poly.js';

const sum = xs => xs.reduce((a, b) => a + b, 0);

export const centroid = (poles, zeros) =>
  (sum(poles.map(p => p[0])) - sum(zeros.map(z => z[0]))) / (poles.length - zeros.length);

// Asymptote angles in degrees, in (-180, 180], sorted by size then sign: 45, -45, 135, -135.
export function asymptoteAngles(nMinusM) {
  const out = [];
  for (let k = 0; k < nMinusM; k++) out.push(wrap180((2 * k + 1) * 180 / nMinusM));
  return out.sort((a, b) => Math.abs(a) - Math.abs(b) || b - a);
}

// Real break points (dK/ds = 0) that lie on the locus (K > 0).
export function breakPoints(num, den) {
  const q = psub(pmul(num, pderiv(den)), pmul(pderiv(num), den));
  return roots(q)
    .filter(r => Math.abs(r[1]) < 1e-6)
    .map(r => ({ s: r[0], K: -polyval(den, r[0]) / polyval(num, r[0]) }))
    .filter(b => b.K > 1e-9 && isFinite(b.K));
}

// Angle (deg) of the vector from q to s.
export const angleFrom = (q, s) => deg(carg(csub(s, q)));

// Sum of zero angles minus sum of pole angles at s, in degrees (not wrapped).
export const angleSum = (poles, zeros, s) =>
  sum(zeros.map(z => angleFrom(z, s))) - sum(poles.map(p => angleFrom(p, s)));

// Gain from the magnitude condition: K = prod|s - p| / (g * prod|s - z|), g = gain already in the loop.
export const gainAt = (poles, zeros, s, g = 1) =>
  poles.reduce((m, p) => m * cabs(csub(s, p)), 1) / (g * zeros.reduce((m, z) => m * cabs(csub(s, z)), 1));

// Angle of departure from the pole poles[i], in (-180, 180].
export function departureAngle(poles, zeros, i) {
  const s = poles[i];
  const others = poles.filter((_, j) => j !== i);
  return wrap180(180 - sum(others.map(p => angleFrom(p, s))) + sum(zeros.map(z => angleFrom(z, s))));
}

// First gain at which a closed-loop pole reaches the jw axis: {K, w}. null if it never does.
export function jwCrossing(num, den, Kmax = 1e6) {
  const f = K => roots(padd(den, pscale(num, K))).reduce((m, r) => (r[0] > m[0] ? r : m), C(-Infinity));
  let lo = 1e-4;
  if (f(lo)[0] >= 0) return null;
  let hi = null;
  for (let i = 1; i <= 800; i++) {
    const K = 1e-4 * Math.pow(Kmax / 1e-4, i / 800);
    if (f(K)[0] >= 0) { hi = K; break; }
    lo = K;
  }
  if (hi === null) return null;
  for (let i = 0; i < 70; i++) { const m = (lo + hi) / 2; if (f(m)[0] >= 0) hi = m; else lo = m; }
  const K = (lo + hi) / 2;
  return { K, w: Math.abs(f(hi)[1]) };
}

// Branches of the locus for K from Kmin to Kmax (log spaced). Each branch is a list of [re, im] points.
export function locusBranches(num, den, Kmin = 1e-3, Kmax = 1e3, n = 400) {
  const br = roots(den).map(p => [p]);
  for (let i = 0; i <= n; i++) {
    const K = Kmin * Math.pow(Kmax / Kmin, i / n);
    const r = roots(padd(den, pscale(num, K))), used = r.map(() => false);
    br.forEach(b => {
      const last = b[b.length - 1];
      let bi = -1, bd = Infinity;
      r.forEach((q, j) => { if (used[j]) return; const d = cabs(csub(q, last)); if (d < bd) { bd = d; bi = j; } });
      if (bi >= 0) { used[bi] = true; b.push(r[bi]); }
    });
  }
  return br;
}

// Point on the ray at damping ratio zeta where the angle condition holds: {s, r} or null.
export function pointOnZetaLine(poles, zeros, zeta, rMax = 200) {
  const dir = [-zeta, Math.sqrt(1 - zeta * zeta)];
  const err = r => wrap180(angleSum(poles, zeros, [r * dir[0], r * dir[1]]) + 180);
  let prev = err(1e-3), pr = 1e-3;
  for (let i = 1; i <= 4000; i++) {
    const r = 1e-3 * Math.pow(rMax / 1e-3, i / 4000), e = err(r);
    if (prev * e <= 0 && Math.abs(prev - e) < 90) {
      let lo = pr, hi = r;
      for (let k = 0; k < 60; k++) { const m = (lo + hi) / 2; if (err(lo) * err(m) <= 0) hi = m; else lo = m; }
      const rr = (lo + hi) / 2;
      return { r: rr, s: [rr * dir[0], rr * dir[1]] };
    }
    prev = e; pr = r;
  }
  return null;
}
