// A3 Q4 (Ogata B-5-22): unity feedback, K (s-2) / ((s+1)(s^2+6s+25)), K > 0. Routh with a right-half-plane zero:
// the s^0 row sets the limit, the pole leaves through s = 0, and the same loop with the zero in the left half plane has no limit.
import {
  F, W, Grid, Choice, n, nt, dg, pick, pmul, padd, pscale, roots, sim, memo, locusBranches,
  note, mark, text, css, timePlot, drawBranches,
} from '../../../playground/kit.js';
import { splane, polesText, stability, kTex } from '../routh_common.js';

const r = String.raw;
const den = p => pmul([1, p.a], [1, p.b, p.c]);                        // (s+a)(s^2+bs+c)
const num = p => [1, -p.z];                                            // (s-z)
const cl = (p, K) => padd(den(p), pscale(num(p), K));
const clMirror = (p, K) => padd(den(p), pscale([1, p.z], K));          // the same loop with (s+z)
const Gtex = p => r`\dfrac{K(s-${p.z})}{(s+${p.a})(s^2+${p.b}s+${p.c})}`;

// Characteristic polynomial s^3 + c2 s^2 + (c1 + K) s + (c0 - zK); Routh s^1 entry (rc + rk K) / rd.
function solve(p) {
  const c2 = p.a + p.b, c1 = p.a * p.b + p.c, c0 = p.a * p.c;
  const KmaxB = c0 / p.z;
  return {
    c2, c1, c0, zK: -p.z, rc: c2 * c1 - c0, rk: c2 + p.z, rd: c2, KmaxB, limRow: 1, poleB: 0, mirror: 0,
    q1: c1 + KmaxB, mrk: c2 - p.z, dc: -p.z / c0,
  };
}

export default {
  id: 'a3q4',
  title: 'Routh with a right-half-plane zero',
  source: 'Assignment 3, Q4 (Ogata B-5-22)',
  tagline: 'A zero at s = +2 puts a minus sign in the characteristic equation. Watch which Routh row it lands in, and what it costs.',
  params: {
    pdf: { z: 2, a: 1, b: 6, c: 25 },
    remix: rng => {
      const m = pick(rng, [1, 2, 3]), k = pick(rng, [1, 2, 3, 4]);
      return { z: pick(rng, [1, 2, 3]), a: pick(rng, [1, 2, 3]), b: 2 * m, c: m * m + k * k };
    },
  },
  key: { c2: 7, c1: 31, c0: 25, rc: 192, rk: 9, KmaxB: 12.5 },
  solve,

  problem: p => r`<p>Consider the closed-loop system shown below. Using Routh's stability criterion, determine the range of \(K\) for stability. Assume \(K>0\).</p>`
    + dg.loop({ blocks: ['K', { n: `s − ${p.z}`, d: `(s+${p.a})(s²+${p.b}s+${p.c})` }] }),

  intro: p => r`The plant has a zero at \(s=+${p.z}\), in the right half plane. Its DC gain \(-${p.z}/${p.a * p.c}\) is negative, so at low frequency
    this "negative" feedback loop is really positive feedback: more gain pushes it toward instability instead of tightening it.
    Routh shows exactly where that bites (one row, one sign), and comparing with the same loop with the zero at \(-${p.z}\) shows what the zero alone costs.`,
  insights: {
    char: (p, A) => r`The zero at \(+${p.z}\) puts \(-${kTex(p.z)}\) in the constant term: past some gain that coefficient goes negative, and a polynomial with a negative coefficient always has a right-half-plane root.`,
    routh: (p, A) => r`\(b_1=(${A.rc}+${A.rk}K)/${A.rd}\) only grows with \(K\): the \(s^1\) row never limits this loop. The danger is elsewhere.`,
    KmaxB: (p, A) => r`Only \(0\lt K\lt ${n(A.KmaxB)}\) is stable, and the limit comes from the constant term, which the zero made decrease with \(K\). No choice of poles removes it: a right-half-plane zero caps the gain.`,
    poleB: (p, A) => r`The pole leaves through \(s=0\) along the real axis: the output drifts away without oscillating. At \(K=${n(A.KmaxB)}\) the loop gain at DC, \(${p.z}K/${A.c0}\), reaches 1: positive feedback with unit gain.`,
    mirror: (p, A) => r`With the zero at \(-${p.z}\) every first-column entry grows with \(K\): stable for every gain. The whole limit \(K\lt ${n(A.KmaxB)}\) is the price of the zero being on the wrong side.`,
  },

  steps: [
    {
      id: 'char', title: 'Characteristic equation',
      do: p => r`What is the characteristic equation of the closed loop with forward path \(${Gtex(p)}\)?`,
      formula: { name: 'Characteristic equation', tex: r`1+KG(s)=0\ \Rightarrow\ D(s)+K\,[[N(s)]]=0`, wrong: ['D(s)', '-N(s)', '1'] },
      derivation: r`\(\dfrac{C}{R}=\dfrac{KN/D}{1+KN/D}=\dfrac{KN}{D+KN}\). The poles are where the bottom is zero. The numerator \(N=s-z\) of the plant is added, sign and all.`,
      fields: [
        F('c2', r`\(s^2\):`, (p, A) => A.c2), F('c1', r`\(s^1\):`, (p, A) => A.c1, { unit: '+ K' }),
        F('c0', r`\(s^0\):`, (p, A) => A.c0), F('zK', '+', (p, A) => A.zK, { unit: 'K', short: 'K term in s⁰:' }),
      ],
      mistakes: [{ when: (v, p) => Math.abs(v.zK - p.z) < 1e-9, say: (v, p) => r`\(K(s-${p.z})=Ks-${p.z}K\): the constant term picks up a minus sign.` }],
      hints: [
        p => r`\(D=(s+${p.a})(s^2+${p.b}s+${p.c})\) and \(KN=K(s-${p.z})=Ks-${kTex(p.z)}\).`,
        p => r`Expand \(D\) one power at a time: \(s^2\) collects \(${p.b}+${p.a}\), \(s^1\) collects \(${p.c}+${p.a}\cdot${p.b}\).`,
      ],
      working: (p, A) => W({
        given: r`forward path \(${Gtex(p)}\); unity feedback`,
        need: r`the characteristic polynomial, coefficient by coefficient`,
        formulas: r`characteristic equation: \(D+KN=0\)`,
        work: [
          r`\(D=s^3+(${p.b}+${p.a})s^2+(${p.c}+${p.a}\cdot${p.b})s+${p.a}\cdot${p.c}\)`,
          r`\(\phantom{D}=s^3+${A.c2}s^2+${A.c1}s+${A.c0}\)`,
          r`\(KN=Ks-${kTex(p.z)}\)`,
          r`\(D+KN=s^3+${A.c2}s^2+(${A.c1}+K)s+(${A.c0}-${kTex(p.z)})\)`,
        ],
        therefore: r`\(s^3+${A.c2}s^2+(${A.c1}+K)s+(${A.c0}-${kTex(p.z)})=0\); the minus in the constant term comes from the zero at \(s=+${p.z}\).`,
      }),
      draws: 'The closed-loop poles for one value of K are on the s-plane.', pulse: ['sp', 'tr'],
    },
    {
      id: 'routh', title: 'Routh array',
      do: (p, A) => r`What is the Routh array of \(s^3+${A.c2}s^2+(${A.c1}+K)s+(${A.c0}-${kTex(p.z)})\)? Its \(s^1\) entry has the form \(\dfrac{c+eK}{d}\).`,
      formula: { name: 'Routh: the next row', tex: r`b_1=\dfrac{[[a_1a_2]]-[[a_0a_3]]}{[[a_1]]}`, wrong: ['a_0a_1', 'a_2a_3', 'a_0'] },
      derivation: r`<p class="lbl">layout for \(a_0s^3+a_1s^2+a_2s+a_3\) (Prof. Schwartz's notation)</p>
        \[\begin{array}{c|cc}s^3&a_0&a_2\\ s^2&a_1&a_3\\ s^1&b_1&0\\ s^0&c_1&\end{array}\qquad\begin{gathered}b_1=\frac{a_1a_2-a_0a_3}{a_1}\\ c_1=\frac{b_1a_3-a_1\cdot0}{b_1}=a_3\end{gathered}\]`,
      fields: [
        Grid('', 2, [F('q00', '', () => 1), { given: (p, A) => r`\(${A.c1}+K\)` }, F('q10', '', (p, A) => A.c2), { given: (p, A) => r`\(${A.c0}-${kTex(p.z)}\)` },
          { given: r`\(\frac{c+eK}{d}\)` }, { given: '0' }, { given: (p, A) => r`\(${A.c0}-${kTex(p.z)}\)` }, { given: '' }], { rows: ['s³', 's²', 's¹', 's⁰'], short: 'array' }),
        F('rc', r`\(c\)`, (p, A) => A.rc), F('rk', r`\(e\)`, (p, A) => A.rk), F('rd', r`\(d\)`, (p, A) => A.rd),
      ],
      mistakes: [{
        when: (v, p, A) => Math.abs(v.rk - (A.c2 - p.z)) < 1e-9 && A.c2 !== p.z,
        say: (v, p, A) => r`Check the minus sign: \(-a_0a_3=-(${A.c0}-${kTex(p.z)})=-${A.c0}+${kTex(p.z)}\). The \(K\) terms add.`,
      }],
      hints: [
        (p, A) => r`\(a_0=1\), \(a_1=${A.c2}\), \(a_2=${A.c1}+K\), \(a_3=${A.c0}-${kTex(p.z)}\).`,
        (p, A) => r`\(b_1=\dfrac{${A.c2}(${A.c1}+K)-1\cdot(${A.c0}-${kTex(p.z)})}{${A.c2}}\). Careful with the minus in front of the bracket.`,
      ],
      working: (p, A) => W({
        given: [r`\(s^3+${A.c2}s^2+(${A.c1}+K)s+(${A.c0}-${kTex(p.z)})\)`, r`\(a_0=1\), \(a_1=${A.c2}\), \(a_2=${A.c1}+K\), \(a_3=${A.c0}-${kTex(p.z)}\)`],
        need: r`the Routh array, and \(c\), \(e\), \(d\) in the \(s^1\) entry`,
        formulas: [r`rows \(s^3\): \(a_0,\ a_2\); \(\ s^2\): \(a_1,\ a_3\)`, r`Routh: \(b_1=\dfrac{a_1a_2-a_0a_3}{a_1}\)`, r`Routh: \(c_1=\dfrac{b_1a_3-a_1\cdot0}{b_1}=a_3\)`],
        work: [
          r`\(s^3\): \(1,\ ${A.c1}+K\)`,
          r`\(s^2\): \(${A.c2},\ ${A.c0}-${kTex(p.z)}\)`,
          r`\(b_1=\dfrac{${A.c2}(${A.c1}+K)-1\cdot(${A.c0}-${kTex(p.z)})}{${A.c2}}\)`,
          r`\(\phantom{b_1}=\dfrac{${A.c2 * A.c1}+${A.c2}K-${A.c0}+${kTex(p.z)}}{${A.c2}}\)`,
          r`\(\phantom{b_1}=\dfrac{${A.rc}+${A.rk}K}{${A.rd}}\)`,
          r`\(c_1=a_3=${A.c0}-${kTex(p.z)}\)`,
        ],
        therefore: r`\(c=${A.rc}\), \(e=${A.rk}\), \(d=${A.rd}\): the first column is \(1,\ ${A.c2},\ \dfrac{${A.rc}+${A.rk}K}{${A.rd}},\ ${A.c0}-${kTex(p.z)}\).`,
      }),
    },
    {
      id: 'KmaxB', title: 'Range of K for stability',
      do: 'Which first-column entry limits K, and for which K > 0 is the loop stable?',
      formula: { name: 'Routh criterion', tex: r`\begin{gathered}\text{stable}\iff\text{no sign change in the }[[\text{first column}]]\end{gathered}`, wrong: [r`\text{first row}`, r`\text{last column}`, r`s^1\text{ row}`] },
      fields: [
        { ...Choice('limRow', 'The limit comes from', ['the s¹ row', 'the s⁰ row', 'both rows', 'neither: stable for every K > 0'], (p, A) => A.limRow), short: 'limit from:' },
        F('KmaxB', r`stable for \(0\lt K<\)`, (p, A) => A.KmaxB),
      ],
      mistakes: [
        { when: (v, p, A) => v.limRow === 0, say: (v, p, A) => r`\(b_1=(${A.rc}+${A.rk}K)/${A.rd}\): with \(K>0\) every term is positive, so the \(s^1\) row never changes sign.` },
        { when: (v, p, A) => p.z !== 1 && Math.abs(v.KmaxB - A.c0) < 1e-6, say: (v, p) => r`\(${p.z}K\lt\dots\): divide by ${p.z}.` },
      ],
      hints: [
        (p, A) => r`Is \(\dfrac{${A.rc}+${A.rk}K}{${A.rd}}\) ever negative for \(K>0\)?`,
        (p, A) => r`The \(s^0\) entry \(${A.c0}-${kTex(p.z)}\) must be positive too.`,
      ],
      working: (p, A) => W({
        given: r`first column \(1,\ ${A.c2},\ \dfrac{${A.rc}+${A.rk}K}{${A.rd}},\ ${A.c0}-${kTex(p.z)}\); \(K>0\)`,
        need: r`the entry that limits \(K\), and the range`,
        formulas: r`Routh: stable \(\iff\) every first-column entry \(>0\)`,
        work: [
          r`\(s^3\), \(s^2\): \(1>0\), \(${A.c2}>0\)`,
          r`\(s^1\): \(\dfrac{${A.rc}+${A.rk}K}{${A.rd}}>0\) for every \(K>0\): no limit`,
          r`\(s^0\): \(${A.c0}-${kTex(p.z)}>0\ \Rightarrow\ K\lt\dfrac{${A.c0}}{${p.z}}=${n(A.KmaxB)}\)`,
        ],
        therefore: r`The \(s^0\) row sets the limit: the loop is stable for \(0\lt K\lt ${n(A.KmaxB)}\).`,
      }),
      draws: 'The K slider is unlocked.', pulse: ['sp', 'tr'],
    },
    {
      id: 'poleB', title: 'What happens at the upper limit',
      do: (p, A) => r`At \(K=${n(A.KmaxB)}\), where is the closed-loop pole that is about to leave the left half plane?`,
      formula: { name: 'Zero constant term', tex: r`a_n=0\ \Rightarrow\ s\,(\dots)=0\ \Rightarrow\ \text{a root at }[[s=0]]`, wrong: [r`s=\pm j\omega`, r`s=-1`, r`s=\infty`] },
      fields: [{ ...Choice('poleB', 'The pole sits', ['at the origin, s = 0', 'on the jω axis as a pair ±jω', 'at s = −∞', 'on top of the zero'], (p, A) => A.poleB), short: 'the pole:' }],
      mistakes: [{ when: v => v.poleB === 1, say: r`A pair \(\pm j\omega\) comes from a row of zeros above \(s^0\) (an auxiliary equation). Here the \(s^1\) row is positive; only the constant term vanishes.` }],
      hints: ['If the constant term is zero, an s factors out of the whole polynomial.', 'Drag the slider to the limit and look.'],
      working: (p, A) => W({
        given: [r`\(K=${n(A.KmaxB)}\)`, r`\(s^3+${A.c2}s^2+(${A.c1}+K)s+(${A.c0}-${kTex(p.z)})\)`],
        need: r`where the pole that leaves the left half plane sits`,
        formulas: r`constant term \(a_n=0\ \Rightarrow\) a factor \(s\Rightarrow\) a root at \(s=0\)`,
        work: [
          r`\(s^0\): \(${A.c0}-${p.z}\cdot${n(A.KmaxB)}=0\)`,
          r`\(s^1\): \(${A.c1}+${n(A.KmaxB)}=${n(A.q1)}\)`,
          r`\(s^3+${A.c2}s^2+${n(A.q1)}s=s\,(s^2+${A.c2}s+${n(A.q1)})\)`,
          r`\(s^2+${A.c2}s+${n(A.q1)}\): both coefficients positive, roots in the left half plane`,
        ],
        therefore: r`One pole sits at the origin, \(s=0\): it leaves along the <b>real axis</b>, so the output drifts away without oscillating.`,
      }),
      draws: 'The pole at the origin is marked.', pulse: ['sp'],
    },
    {
      id: 'mirror', title: 'What the right-half-plane zero costs',
      do: p => r`Suppose the zero were at \(s=-${p.z}\) instead, with the factor \((s+${p.z})\). For which \(K>0\) would the loop be stable?`,
      formula: { name: 'Constant term of D + KN', tex: r`a_n=D(0)+K\,[[N(0)]]`, wrong: [r`N'(0)`, 'D(0)', '1'] },
      fields: [{ ...Choice('mirror', 'The loop would be stable for', p => ['every K > 0: no upper limit', `0 < K < ${nt(solve(p).KmaxB)} still`, `0 < K < ${nt(2 * solve(p).KmaxB)}`, 'no K > 0'], (p, A) => A.mirror), short: 'stable for:' }],
      mistakes: [{ when: v => v.mirror === 1, say: p => r`With \((s+${p.z})\) the constant term is \(${solve(p).c0}+${kTex(p.z)}\): it grows with \(K\).` }],
      hints: [
        p => r`With \((s+${p.z})\): \(N(0)=+${p.z}\). Redo the constant term and \(b_1\).`,
        (p, A) => r`\(b_1=\dfrac{${A.c2}(${A.c1}+K)-(${A.c0}+${kTex(p.z)})}{${A.c2}}\).`,
      ],
      working: (p, A) => W({
        given: r`the same loop with \((s+${p.z})\): \(N(0)=+${p.z}\)`,
        need: r`the range of \(K>0\) for stability`,
        formulas: [r`\(a_n=D(0)+K\,N(0)\)`, r`Routh: \(b_1=\dfrac{a_1a_2-a_0a_3}{a_1}\)`],
        work: [
          r`\(s^3+${A.c2}s^2+(${A.c1}+K)s+(${A.c0}+${kTex(p.z)})\)`,
          r`\(b_1=\dfrac{${A.c2}(${A.c1}+K)-(${A.c0}+${kTex(p.z)})}{${A.c2}}\)`,
          r`\(\phantom{b_1}=\dfrac{${A.rc}${A.mrk ? '+' + kTex(A.mrk) : ''}}{${A.c2}}>0\)`,
          r`\(s^0\): \(${A.c0}+${kTex(p.z)}>0\)`,
        ],
        therefore: r`With the zero at \(-${p.z}\) the loop is stable for every \(K>0\). The right-half-plane zero alone is what limits \(K\) to \(${n(A.KmaxB)}\).`,
      }),
      draws: 'The step response with the zero at −z is added for comparison.', pulse: ['tr'],
    },
  ],

  plots: [
    {
      id: 'sp', title: 'Closed-loop poles as K changes (zero in the right half plane)', h: 300, measure: true, hover: 's',
      legend: [['--axis', 'open-loop poles'], ['--c', 'zero'], ['--a', 'closed-loop poles at the slider K'], ['--locus', 'their path']],
      draw(cv, { p, A, v, done }) {
        const im = Math.sqrt(p.c - p.b * p.b / 4), f = splane(cv, [-Math.max(p.a, p.b / 2) - 2.5, p.z + 1.5], [-im - 2, im + 2]);
        if (done('KmaxB')) drawBranches(f, memo(`a3q4${p.z},${p.a},${p.b},${p.c}`, () => locusBranches(num(p), den(p), 1e-2, 40 * A.KmaxB, 300)), css('--locus'), 2);
        roots(den(p)).forEach(q => mark(f, q[0], q[1], 'x', css('--axis')));
        mark(f, p.z, 0, 'o', css('--c'));
        if (!done('char')) { note(f, 'Find the characteristic equation to see its roots.'); return f; }
        if (done('poleB')) { mark(f, 0, 0, 'target', css('--target')); text(f, 0, 0, `K = ${nt(A.KmaxB)}`, css('--target'), 8, 18); }
        roots(cl(p, v.K)).forEach(q => mark(f, q[0], q[1], 'dot', css('--a')));
        if (done('KmaxB')) text(f, f.xr[0], f.yr[1], `K = ${nt(v.K, 3)}`, css('--a'), 8, 16);
        return f;
      },
    },
    {
      id: 'tr', title: 'Closed-loop step response at the slider K', h: 210,
      legend: [['--a', 'zero at +z'], ['--locus', 'zero at −z (after the last step)']],
      draw(cv, { p, v, done }) {
        const ok = done('char'), T = 8;
        const s = sim(pscale(num(p), v.K), cl(p, v.K), () => 1, T, 2400);
        const series = ok ? [{ y: s.T.map(() => 1), col: css('--axis'), w: 1, dash: [4, 4] }, { y: s.T.map(() => 0), col: css('--axis'), w: 1 }] : [];
        if (ok && done('mirror')) { const m = sim(pscale([1, p.z], v.K), clMirror(p, v.K), () => 1, T, 2400); series.push({ y: m.Y, col: css('--locus'), w: 2 }); }
        if (ok) series.push({ y: s.Y, col: css('--a') });
        const f = timePlot(cv, s.T, series, { lo: -1.2, hi: 1.2, clamp: [-4, 3] });
        if (!ok) note(f, 'The response appears when you have the characteristic equation.');
        return f;
      },
    },
  ],

  controls: [{ id: 'K', label: 'K', min: 0, max: (p, A) => 1.6 * A.KmaxB, step: (p, A) => A.KmaxB / 160, init: (p, A) => A.KmaxB / 2, after: 'KmaxB' }],
  readout: ({ p, A, v, done }) => {
    const rs = roots(cl(p, v.K));
    return `K = ${nt(v.K, 4)}${done('KmaxB') ? ` of ${nt(A.KmaxB)}` : ''}: ${stability(rs)}\npoles ${polesText(rs)}`;
  },
  controlsNote: 'The step response starts upward, then turns round and settles below zero: the plant DC gain is negative. Near the limit a real pole creeps up to the origin and the response drifts off without ringing.',

  remember: [
    r`A right-half-plane zero \((s-z)\) puts \(-zK\) in the constant term of the characteristic equation.`,
    r`When the constant term (the \(s^0\) row) hits zero, a pole sits at \(s=0\): the loop drifts off along the real axis.`,
    r`Routh: \(b_1=\dfrac{a_1a_2-a_0a_3}{a_1}\); distribute the minus over \(a_3\) when it has a \(K\) in it.`,
    r`A right-half-plane zero limits the gain whatever the poles do; the same loop with the zero at \(-z\) can be stable for every \(K\).`,
  ],
};
