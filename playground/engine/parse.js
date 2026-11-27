// Parse what a student types into a number: 0.833, -1.5, 5/6, sqrt(15), 2*pi, 1e-3, inf. NaN if it is not a number.
const FN = { sqrt: Math.sqrt, exp: Math.exp, ln: Math.log, log: Math.log10, abs: Math.abs };
const CONST = { pi: Math.PI, inf: Infinity, infinity: Infinity };

export function parseValue(raw) {
  if (typeof raw === 'number') return raw;
  let s = String(raw ?? '').toLowerCase().replace(/[−–]/g, '-').replace(/×/g, '*').replace(/÷/g, '/')
    .replace(/∞/g, 'inf').replace(/π/g, 'pi').replace(/√/g, 'sqrt').replace(/[\s,°%]/g, '');
  if (!s) return NaN;
  let i = 0;
  const peek = () => s[i];
  function atom() {
    if (peek() === '(') { i++; const v = expr(); if (peek() !== ')') throw 0; i++; return v; }
    const num = /^(\d+\.?\d*|\.\d+)(e[+-]?\d+)?/.exec(s.slice(i));
    if (num) { i += num[0].length; return parseFloat(num[0]); }
    const id = /^[a-z]+/.exec(s.slice(i));
    if (!id) throw 0;
    i += id[0].length;
    if (id[0] in FN) { if (peek() !== '(') throw 0; i++; const v = expr(); if (peek() !== ')') throw 0; i++; return FN[id[0]](v); }
    if (id[0] in CONST) return CONST[id[0]];
    throw 0;
  }
  function unary() {
    if (peek() === '-') { i++; return -unary(); }
    if (peek() === '+') { i++; return unary(); }
    const b = atom();
    if (peek() === '^') { i++; return Math.pow(b, unary()); }
    return b;
  }
  function term() {
    let v = unary();
    while (peek() === '*' || peek() === '/') { const op = s[i++]; const r = unary(); v = op === '*' ? v * r : v / r; }
    return v;
  }
  function expr() {
    let v = term();
    while (peek() === '+' || peek() === '-') { const op = s[i++]; const r = term(); v = op === '+' ? v + r : v - r; }
    return v;
  }
  try { const v = expr(); return i === s.length ? v : NaN; } catch { return NaN; }
}
