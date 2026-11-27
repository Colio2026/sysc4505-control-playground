// Polynomials as coefficient arrays, highest power first: [1, 3, 12] is s^2 + 3s + 12.
import { C, cadd, csub, cmul, cdiv, cabs } from './complex.js';

export function ptrim(c) {
  c = c.slice();
  while (c.length > 1 && Math.abs(c[0]) < 1e-14) c.shift();
  return c;
}
export function pmul(a, b) {
  const r = new Array(a.length + b.length - 1).fill(0);
  a.forEach((x, i) => b.forEach((y, j) => { r[i + j] += x * y; }));
  return r;
}
export function padd(a, b) {
  const n = Math.max(a.length, b.length), r = new Array(n).fill(0);
  a.forEach((x, i) => { r[n - a.length + i] += x; });
  b.forEach((x, i) => { r[n - b.length + i] += x; });
  return r;
}
export const pscale = (a, k) => a.map(x => x * k);
export const psub = (a, b) => padd(a, pscale(b, -1));
export function pderiv(c) {
  const n = c.length - 1;
  return n < 1 ? [0] : c.slice(0, n).map((x, i) => x * (n - i));
}
export function polyval(c, x) { let r = 0; for (const k of c) r = r * x + k; return r; }
export function cpolyval(c, z) { let r = C(0); for (const k of c) r = cadd(cmul(r, z), C(k)); return r; }
// Monic polynomial with the given real roots.
export const fromRoots = rs => rs.reduce((p, r) => pmul(p, [1, -r]), [1]);

// All roots (Durand-Kerner, then two Newton steps each). Roots at the origin are returned exactly.
export function roots(c) {
  c = ptrim(c);
  const out = [];
  while (c.length > 1 && Math.abs(c[c.length - 1]) < 1e-14) { c.pop(); out.push(C(0)); }
  const n = c.length - 1;
  if (n < 1) return out;
  const a = c.map(x => x / c[0]);
  const r0 = Math.max(1, Math.pow(Math.abs(a[n]), 1 / n));
  const z = [];
  for (let k = 0; k < n; k++) { let w = C(r0); for (let j = 0; j < k; j++) w = cmul(w, C(0.4, 0.9)); z.push(w); }
  for (let it = 0; it < 1200; it++) {
    let mx = 0;
    for (let i = 0; i < n; i++) {
      let den = C(1);
      for (let j = 0; j < n; j++) if (j !== i) den = cmul(den, csub(z[i], z[j]));
      const d = cdiv(cpolyval(a, z[i]), den);
      z[i] = csub(z[i], d);
      mx = Math.max(mx, cabs(d));
    }
    if (mx < 1e-14) break;
  }
  const da = pderiv(a);
  for (let i = 0; i < n; i++) for (let k = 0; k < 2; k++) {
    const dv = cpolyval(da, z[i]);
    if (cabs(dv) > 1e-9) z[i] = csub(z[i], cdiv(cpolyval(a, z[i]), dv));
  }
  z.forEach(r => out.push(Math.abs(r[1]) < 1e-7 * Math.max(1, Math.abs(r[0])) ? C(r[0]) : r));
  return out.sort((p, q) => q[0] - p[0] || q[1] - p[1]);
}
