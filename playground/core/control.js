// Transfer-function facts: evaluation, unity feedback, error constants, Routh array, residues, 2nd-order specs.
import { cdiv, cabs } from './complex.js';
import { ptrim, padd, pderiv, polyval, cpolyval, roots } from './poly.js';

export const evalTf = (num, den, s) => cdiv(cpolyval(num, s), cpolyval(den, s));

// Unity negative feedback around G = num/den: T = num / (den + num).
export const closedLoop = (num, den) => ({ num: num.slice(), den: padd(den, num) });

// Number of open-loop poles at the origin.
export function systemType(den) {
  const d = ptrim(den);
  let n = 0;
  for (let i = d.length - 1; i > 0 && Math.abs(d[i]) < 1e-12; i--) n++;
  return n;
}

// Static error constants of the open loop G = num/den.
export function errorConstants(num, den) {
  const N = systemType(den), d = ptrim(den);
  const g0 = polyval(num, 0) / polyval(d.slice(0, d.length - N), 0);
  return {
    type: N,
    Kp: N === 0 ? g0 : Infinity,
    Kv: N === 0 ? 0 : N === 1 ? g0 : Infinity,
    Ka: N <= 1 ? 0 : N === 2 ? g0 : Infinity,
  };
}

// Routh array of a polynomial (highest power first). Rows are padded to the same width.
export function routh(c) {
  const n = c.length - 1, w = Math.ceil((n + 1) / 2);
  const row = k => Array.from({ length: w }, (_, i) => c[k + 2 * i] ?? 0);
  const R = [row(0), row(1)];
  for (let r = 2; r <= n; r++) {
    const a = R[r - 2], b = R[r - 1];
    R.push(Array.from({ length: w }, (_, i) => (b[0] * (a[i + 1] ?? 0) - a[0] * (b[i + 1] ?? 0)) / b[0]));
  }
  return R;
}

// Partial-fraction residues for distinct poles: num/den = sum r_i / (s - p_i).
export function residues(num, den) {
  const dd = pderiv(den);
  return roots(den).map(p => ({ p, r: cdiv(cpolyval(num, p), cpolyval(dd, p)) }));
}

// Specs of s^2 + a1 s + a0 (underdamped).
export function secondOrder(a1, a0) {
  const wn = Math.sqrt(a0), zeta = a1 / (2 * wn), wd = wn * Math.sqrt(Math.max(0, 1 - zeta * zeta));
  return {
    wn, zeta, wd, sigma: zeta * wn,
    Mp: 100 * Math.exp(-zeta * Math.PI / Math.sqrt(1 - zeta * zeta)),
    tp: Math.PI / wd, ts2: 4 / (zeta * wn), ts5: 3 / (zeta * wn),
    theta: Math.acos(zeta) * 180 / Math.PI,
  };
}

export const magAt = (num, den, w) => cabs(evalTf(num, den, [0, w]));
