// A3 Q3 (Ogata B-5-20): unity feedback, G = K / (s (s+1) (s+2)). Range of K by Routh, the jw crossing at the limit,
// and the third pole there.
import {
  F, W, Grid, n, nt, dg, pick, pmul, padd, roots, sim, memo, locusBranches,
  note, mark, text, css, timePlot, drawBranches,
} from '../../../playground/kit.js';
import { splane, polesText, stability } from '../routh_common.js';

const r = String.raw;
const den = p => pmul(pmul([1, 0], [1, p.p1]), [1, p.p2]);            // s(s+p1)(s+p2)
const cl = (p, K) => padd(den(p), [K]);
const Gtex = p => r`\dfrac{K}{s(s+${p.p1})(s+${p.p2})}`;

// Prof. Schwartz's names: a0 s^3 + a1 s^2 + a2 s + a3, with a0 = 1 and a3 = K.
function solve(p) {
  const a1 = p.p1 + p.p2, a2 = p.p1 * p.p2;
  return { a1, a2, rc: a1 * a2, rd: a1, Kmin: 0, Kmax: a1 * a2, w: Math.sqrt(a2), third: -a1 };
}

export default {
  id: 'a3q3',
  title: 'Routh: range of K',
  source: 'Assignment 3, Q3 (Ogata B-5-20)',
  tagline: 'One table, no roots solved: the gain where the loop stops being stable, the frequency it rings at there, and where the third pole sits.',
  params: {
    pdf: { p1: 1, p2: 2 },
    remix: rng => {
      const p1 = pick(rng, [1, 2, 3, 4, 5]);
      return { p1, p2: p1 + pick(rng, [1, 2, 3, 4, 5]) };
    },
  },
  key: { Kmax: 6, w: 1.414, third: -3 },
  solve,

  problem: p => r`<p>Determine the range of \(K\) for stability of a unity-feedback control system whose open-loop transfer function is
      \(G(s)=${Gtex(p)}\) (use the Routh stability criterion).</p>`
    + dg.loop({ blocks: [{ n: 'K', d: `s(s+${p.p1})(s+${p.p2})` }] }),

  intro: p => r`Three poles at \(0\), \(-${p.p1}\) and \(-${p.p2}\) with one gain knob: a small \(K\) gives a sluggish but steady loop, and turning it up makes
    the loop faster and more accurate, until two closed-loop poles cross the \(j\omega\) axis and the output rings and grows. Routh finds that exact gain
    from the coefficients alone, with no cubic to solve, and the row that turns to zero tells you the frequency it rings at.`,
  insights: {
    char: (p, A) => r`The closed-loop poles are the roots of \(s^3+${A.a1}s^2+${A.a2}s+K\). \(K\) sits only in the constant term, so the gain moves all three poles at once; the table decides when one crosses into the right half plane.`,
    routh: (p, A) => r`Only the \(s^1\) entry \((${A.rc}-K)/${A.rd}\) can change sign as \(K\) grows: that row is where the stability limit comes from.`,
    Kmax: (p, A) => r`Any gain between 0 and ${n(A.Kmax)} is stable. A real design sits well below the limit; the ratio \(K_{max}/K\) is the gain margin you will read off a Bode plot.`,
    w: (p, A) => r`At \(K=${n(A.Kmax)}\) the loop oscillates on its own at ${n(A.w)} rad/s. That is the Bode phase crossover, and the Ziegler-Nichols ultimate-gain test measures exactly this gain and period on a real plant.`,
    third: (p, A) => r`At the limit the poles are \(\pm j${n(A.w)}\) and \(${n(A.third)}\): the real pole is well damped, so the sustained ringing comes only from the pair on the axis.`,
  },

  steps: [
    {
      id: 'char', title: 'Characteristic equation',
      do: p => r`What is the characteristic equation of the closed loop with \(G(s)=${Gtex(p)}\), as a polynomial in \(s\)?`,
      formula: { name: 'Characteristic equation', tex: r`1+G(s)=0\ \Rightarrow\ [[D(s)+N(s)]]=0`, wrong: ['D(s)-N(s)', 'D(s)', 'N(s)D(s)'] },
      derivation: r`<p class="lbl">around the loop: \(E=R-C\), \(C=GE\)</p>
        \[\frac{C}{R}=\frac{G}{1+G}=\frac{N/D}{1+N/D}=\frac{N}{D+N}\]
        <p>The closed-loop poles are where the bottom is zero: \(D+N=0\), which is \(1+G=0\) with the fraction cleared.</p>`,
      fields: [Grid(r`\(a_0s^3+a_1s^2+a_2s+a_3\)`, 4, [{ given: '1' }, F('ca1', '', (p, A) => A.a1), F('ca2', '', (p, A) => A.a2), { given: 'K' }], { heads: ['s³', 's²', 's¹', 's⁰'], short: 'coefficients' })],
      hints: [
        p => r`\(N=K\) and \(D=s(s+${p.p1})(s+${p.p2})\). Expand \(D\), then add \(N\).`,
        p => r`First \((s+${p.p1})(s+${p.p2})\), then multiply by \(s\).`,
      ],
      working: (p, A) => W({
        given: r`\(G(s)=${Gtex(p)}\): \(N=K\), \(D=s(s+${p.p1})(s+${p.p2})\); unity feedback`,
        need: r`the characteristic polynomial, coefficient by coefficient`,
        formulas: r`characteristic equation: \(1+G=0\ \Rightarrow\ D+N=0\)`,
        work: [
          r`\((s+${p.p1})(s+${p.p2})=s^2+(${p.p1}+${p.p2})s+${p.p1}\cdot${p.p2}\)`,
          r`\(\phantom{(s+${p.p1})(s+${p.p2})}=s^2+${A.a1}s+${A.a2}\)`,
          r`\(D=s(s^2+${A.a1}s+${A.a2})=s^3+${A.a1}s^2+${A.a2}s\)`,
          r`\(D+N=s^3+${A.a1}s^2+${A.a2}s+K\)`,
        ],
        therefore: r`\(s^3+${A.a1}s^2+${A.a2}s+K=0\): \(a_0=1\), \(a_1=${A.a1}\), \(a_2=${A.a2}\), \(a_3=K\).`,
      }),
      draws: 'The closed-loop poles for one value of K are on the s-plane.', pulse: ['sp', 'tr'],
    },
    {
      id: 'routh', title: 'Routh array',
      do: (p, A) => r`What is the Routh array of \(s^3+${A.a1}s^2+${A.a2}s+K\)? Its \(s^1\) entry has the form \(\dfrac{c-K}{d}\).`,
      formula: { name: 'Routh: the next row', tex: r`b_1=\dfrac{[[a_1a_2]]-[[a_0a_3]]}{[[a_1]]}`, wrong: ['a_0a_1', 'a_2a_3', 'a_0'] },
      derivation: r`<p class="lbl">layout for \(a_0s^n+a_1s^{n-1}+a_2s^{n-2}+\dots\) (Prof. Schwartz's notation)</p>
        \[\begin{array}{c|cc}s^3&a_0&a_2\\ s^2&a_1&a_3\\ s^1&b_1&0\\ s^0&c_1&\end{array}\qquad\begin{gathered}b_1=\frac{a_1a_2-a_0a_3}{a_1}\\ c_1=\frac{b_1a_3-a_1\cdot0}{b_1}\end{gathered}\]
        <p>The first two rows are the coefficients, alternating. Each later entry is the cross product of the two rows above, over the pivot on the left.</p>`,
      fields: [
        Grid('', 2, [F('r00', '', () => 1), F('r01', '', (p, A) => A.a2), F('r10', '', (p, A) => A.a1), { given: 'K' },
          { given: r`\(\frac{c-K}{d}\)` }, { given: '0' }, { given: 'K' }, { given: '' }], { rows: ['s³', 's²', 's¹', 's⁰'], short: 'top rows' }),
        F('rc', r`\(c\)`, (p, A) => A.rc), F('rd', r`\(d\)`, (p, A) => A.rd),
      ],
      mistakes: [{ when: (v, p, A) => Math.abs(v.r01 - A.a1) < 1e-9 && Math.abs(v.r10 - A.a2) < 1e-9 && A.a1 !== A.a2, say: r`The \(s^3\) row takes the 1st and 3rd coefficients (\(a_0,\ a_2\)), the \(s^2\) row the 2nd and 4th (\(a_1,\ a_3\)).` }],
      hints: [r`Row \(s^3\): \(a_0,\ a_2\). Row \(s^2\): \(a_1,\ a_3\).`, (p, A) => r`\(b_1=\dfrac{${A.a1}\cdot${A.a2}-1\cdot K}{${A.a1}}\)`],
      working: (p, A) => W({
        given: [r`\(s^3+${A.a1}s^2+${A.a2}s+K\)`, r`\(a_0=1\), \(a_1=${A.a1}\), \(a_2=${A.a2}\), \(a_3=K\)`],
        need: r`the Routh array, and \(c\), \(d\) in the \(s^1\) entry`,
        formulas: [r`rows \(s^3\): \(a_0,\ a_2\); \(\ s^2\): \(a_1,\ a_3\)`, r`Routh: \(b_1=\dfrac{a_1a_2-a_0a_3}{a_1}\)`, r`Routh: \(c_1=\dfrac{b_1a_3-a_1\cdot0}{b_1}\)`],
        work: [
          r`\(s^3\): \(1,\ ${A.a2}\)`,
          r`\(s^2\): \(${A.a1},\ K\)`,
          r`\(b_1=\dfrac{${A.a1}\cdot${A.a2}-1\cdot K}{${A.a1}}=\dfrac{${A.rc}-K}{${A.rd}}\)`,
          r`\(c_1=\dfrac{b_1\cdot K-${A.a1}\cdot0}{b_1}=K\)`,
          r`first column: \(1,\ ${A.a1},\ \dfrac{${A.rc}-K}{${A.rd}},\ K\)`,
        ],
        therefore: r`\(c=${A.rc}\), \(d=${A.rd}\): the first column is \(1,\ ${A.a1},\ \dfrac{${A.rc}-K}{${A.rd}},\ K\).`,
      }),
    },
    {
      id: 'Kmax', title: 'Range of K for stability',
      do: 'For which values of K is the closed loop stable?',
      formula: [
        { name: 'Routh criterion', tex: r`\begin{gathered}\text{number of right-half-plane roots}=\\\text{number of sign changes in the }[[\text{first column}]]\end{gathered}`, wrong: [r`\text{first row}`, r`\text{last column}`, r`s^0\text{ row}`] },
        { name: 'Third-order check', tex: r`\begin{gathered}a_0s^3+a_1s^2+a_2s+a_3\ \text{(all }a_i>0)\text{ is stable}\\\iff\ [[a_1a_2]]>[[a_0a_3]]\end{gathered}`, wrong: ['a_0a_1', 'a_2a_3', 'a_1a_3'] },
      ],
      fields: [F('Kmin', 'lower limit of K', (p, A) => A.Kmin, { tol: { abs: 1e-6 } }), F('Kmax', 'upper limit of K', (p, A) => A.Kmax)],
      mistakes: [{ when: (v, p, A) => Math.abs(v.Kmax - A.a2) < 1e-6 || Math.abs(v.Kmax - A.a1) < 1e-6, say: r`The \(s^1\) entry is \((c-K)/d\): it stays positive while \(K\lt c\), not \(d\).` }],
      hints: [r`Every first-column entry must be positive: one condition from the \(s^1\) row, one from the \(s^0\) row.`],
      working: (p, A) => W({
        given: r`first column \(1,\ ${A.a1},\ \dfrac{${A.rc}-K}{${A.rd}},\ K\)`,
        need: r`the range of \(K\) with no sign change`,
        formulas: [r`Routh: stable \(\iff\) no sign change in the first column`, r`check: \(a_1a_2>a_0a_3\)`],
        work: [
          r`\(s^1\): \(\dfrac{${A.rc}-K}{${A.rd}}>0\ \Rightarrow\ K\lt ${A.rc}\)`,
          r`\(s^0\): \(K>0\)`,
          r`check: \(a_1a_2=${A.a1}\cdot${A.a2}=${A.rc}>a_0a_3=K\)`,
        ],
        therefore: r`The loop is stable for \(0\lt K\lt ${n(A.Kmax)}\).`,
      }),
      draws: 'The K slider is unlocked: drag it through your limit and watch the poles cross.', pulse: ['sp', 'tr'],
    },
    {
      id: 'w', title: 'Oscillation frequency at the limit',
      do: (p, A) => r`At \(K=${n(A.Kmax)}\), at what frequency \(\omega\) do the closed-loop poles sit on the \(j\omega\) axis?`,
      formula: { name: 'Auxiliary equation', tex: r`\begin{gathered}\text{row above the zero row:}\\ [[a_1]]\,s^2+[[a_3]]=0\ \Rightarrow\ s=\pm j\omega\end{gathered}`, wrong: ['a_0', 'a_2', 'b_1'] },
      derivation: r`A whole row of zeros means the polynomial has a pair of roots that are equal and opposite. On the stability limit that pair is \(\pm j\omega\), and the row above the zero row, read as a polynomial in \(s\), has exactly those roots.`,
      fields: [F('w', r`\(\omega\)`, (p, A) => A.w, { unit: 'rad/s' })],
      mistakes: [{ when: (v, p, A) => Math.abs(v.w - A.a2) < 1e-6, say: r`That is \(\omega^2\). Take the square root.` }],
      hints: [(p, A) => r`The \(s^1\) row is all zeros at the limit. The \(s^2\) row is \(${A.a1},\ K\).`],
      working: (p, A) => W({
        given: r`\(K=${n(A.Kmax)}\); \(s^1\) row \(=0\); \(s^2\) row: \(${A.a1},\ K\)`,
        need: r`the frequency \(\omega\) of the poles on the \(j\omega\) axis`,
        formulas: r`auxiliary equation: \(a_1s^2+a_3=0\), roots \(s=\pm j\omega\)`,
        work: [
          r`\(${A.a1}s^2+${n(A.Kmax)}=0\)`,
          r`\(s^2=-\dfrac{${n(A.Kmax)}}{${A.a1}}=-${n(A.a2)}\)`,
          r`\(s=\pm j\sqrt{${n(A.a2)}}=\pm j${n(A.w)}\)`,
        ],
        therefore: r`At \(K=${n(A.Kmax)}\) the poles are at \(\pm j${n(A.w)}\): the loop oscillates at \(\omega=${n(A.w)}\) rad/s.`,
      }),
      draws: 'The crossing points ±jω are marked.', pulse: ['sp'],
    },
    {
      id: 'third', title: 'The third pole at the limit',
      do: (p, A) => r`At \(K=${n(A.Kmax)}\), where is the third closed-loop pole?`,
      formula: { name: 'Sum of the roots', tex: r`s_1+s_2+s_3=-\dfrac{[[a_1]]}{[[a_0]]}`, wrong: ['a_2', 'a_3', 'K'] },
      derivation: (p, A) => r`Multiply out \(a_0(s-s_1)(s-s_2)(s-s_3)\): the \(s^2\) coefficient is \(-a_0(s_1+s_2+s_3)\). Or divide the polynomial by the auxiliary factor \(s^2+${n(A.a2)}\): the quotient is \(s+${A.a1}\).`,
      fields: [F('third', 'third pole at s =', (p, A) => A.third)],
      mistakes: [{ when: (v, p, A) => Math.abs(v.third + A.third) < 1e-6, say: 'The roots add up to minus the s² coefficient: the third pole is on the negative real axis.' }],
      hints: [(p, A) => r`The two poles on the axis are \(+j${n(A.w)}\) and \(-j${n(A.w)}\). What do they add up to?`],
      working: (p, A) => W({
        given: r`\(s^3+${A.a1}s^2+${A.a2}s+${n(A.Kmax)}=0\); two roots \(\pm j${n(A.w)}\)`,
        need: r`the third root \(s_3\)`,
        formulas: r`sum of the roots: \(s_1+s_2+s_3=-a_1/a_0\)`,
        work: [
          r`\(j${n(A.w)}+(-j${n(A.w)})+s_3=-\dfrac{${A.a1}}{1}\)`,
          r`\(s_3=${n(A.third)}\)`,
          r`check: \((s^2+${n(A.a2)})(s+${A.a1})=s^3+${A.a1}s^2+${A.a2}s+${n(A.Kmax)}\)`,
        ],
        therefore: r`At the limit the closed-loop poles are \(\pm j${n(A.w)}\) and \(s_3=${n(A.third)}\).`,
      }),
      draws: 'The third pole at the limit is marked.', pulse: ['sp'],
    },
  ],

  plots: [
    {
      id: 'sp', title: 'Closed-loop poles as K changes', h: 320, measure: true, hover: 's',
      legend: [['--axis', 'open-loop poles'], ['--a', 'closed-loop poles at the slider K'], ['--locus', 'their path'], ['--target', 'the limit']],
      draw(cv, { p, A, v, done }) {
        const f = splane(cv, [-p.p2 - 1.5, 2.5], [-A.w * 1.8, A.w * 1.8]);
        if (done('Kmax')) drawBranches(f, memo(`a3q3${p.p1},${p.p2}`, () => locusBranches([1], den(p), 1e-2, 6 * A.Kmax, 300)), css('--locus'), 2);
        [0, -p.p1, -p.p2].forEach(x => mark(f, x, 0, 'x', css('--axis')));
        if (!done('char')) { note(f, 'Find the characteristic equation to see its roots.'); return f; }
        if (done('w')) { [1, -1].forEach(sg => mark(f, 0, sg * A.w, 'target', css('--target'))); text(f, 0, A.w, `±j${nt(A.w, 3)}`, css('--target'), 14, 4); }
        if (done('third')) { mark(f, A.third, 0, 'target', css('--target')); text(f, A.third, 0, `K = ${nt(A.Kmax)}`, css('--target'), 0, 18, 'center'); }
        roots(cl(p, v.K)).forEach(q => mark(f, q[0], q[1], 'dot', css('--a')));
        if (done('Kmax')) text(f, f.xr[0], f.yr[1], `K = ${nt(v.K, 3)}`, css('--a'), 8, 16);
        return f;
      },
    },
    {
      id: 'tr', title: 'Closed-loop step response at the slider K', h: 200,
      draw(cv, { p, A, v, done }) {
        const ok = done('char'), s = sim([v.K], cl(p, v.K), () => 1, Math.max(12, 30 / A.a1), 2400);
        const f = timePlot(cv, s.T, ok ? [{ y: s.T.map(() => 1), col: css('--axis'), w: 1, dash: [4, 4] }, { y: s.Y, col: css('--a') }] : [], { hi: 2, clamp: [-1.5, 3.5] });
        if (!ok) note(f, 'The response appears when you have the characteristic equation.');
        return f;
      },
    },
  ],

  controls: [{ id: 'K', label: 'K', min: 0, max: (p, A) => 2 * A.Kmax, step: (p, A) => A.Kmax / 120, init: (p, A) => A.Kmax / 4, after: 'Kmax' }],
  readout: ({ p, A, v, done }) => {
    const rs = roots(cl(p, v.K));
    return `K = ${nt(v.K, 4)}${done('Kmax') ? ` of ${nt(A.Kmax)}` : ''}: ${stability(rs)}\npoles ${polesText(rs)}`;
  },
  controlsNote: 'Below the limit the step response settles; at the limit it rings at constant amplitude; above it the ringing grows.',

  remember: [
    r`Characteristic equation: \(1+G=0\), i.e. \(D+N=0\). Its roots are the closed-loop poles.`,
    r`Routh rows: \(s^n\): \(a_0, a_2, \dots\); \(s^{n-1}\): \(a_1, a_3, \dots\); then \(b_1=\dfrac{a_1a_2-a_0a_3}{a_1}\). Stable when the first column has no sign change.`,
    r`Third order: stable when every coefficient is positive and \(a_1a_2>a_0a_3\).`,
    r`At the limit a row is all zeros; the row above it (auxiliary equation) gives \(\pm j\omega\).`,
  ],
};
