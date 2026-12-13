// Day 6: Routh stability. Range of K, the oscillation frequency at the limit, and a zero in the right half plane.
import {
  F, W, Grid, Choice, n, nt, dg, pick, pmul, padd, pscale, roots, sim, memo, locusBranches,
  frame, line, text, note, mark, band, css, timePlot, drawBranches,
} from '../../../playground/kit.js';

const r = String.raw;
const denA = p => pmul(pmul([1, 0], [1, p.p1]), [1, p.p2]);            // s(s+p1)(s+p2)
const denB = p => pmul([1, p.a], [1, p.b, p.c]);                       // (s+a)(s^2+bs+c)
const numB = p => [1, -p.z];                                           // (s-z)
const clA = (p, K) => padd(denA(p), [K]);
const clB = (p, K) => padd(denB(p), pscale(numB(p), K));
const GA = p => r`\dfrac{K}{s(s+${p.p1})(s+${p.p2})}`;
const GB = p => r`\dfrac{K(s-${p.z})}{(s+${p.a})(s^2+${p.b}s+${p.c})}`;
const polesText = rs => rs.map(q => (Math.abs(q[1]) < 1e-9 ? nt(q[0], 3) : `${nt(q[0], 3)} ${q[1] < 0 ? '−' : '+'} j${nt(Math.abs(q[1]), 3)}`)).join(',  ');

function solve(p) {
  const a2 = p.p1 + p.p2, a1 = p.p1 * p.p2;
  const c2 = p.a + p.b, c1 = p.a * p.b + p.c, c0 = p.a * p.c;
  return { a2, a1, rc: a2 * a1, rd: a2, Kmax: a2 * a1, w: Math.sqrt(a1), c2, c1, c0, KmaxB: c0 / p.z };
}

function splane(cv, p, xr, yr) {
  const f = frame(cv, xr, yr, { xl: 'σ', equal: true });
  band(f, 0, f.xr[1], css('--bad'), { vertical: true, alpha: 0.07 });
  text(f, f.xr[1], f.yr[1], 'unstable', css('--bad'), -6, 16, 'right');
  return f;
}

export default {
  id: 'day06',
  title: 'Routh stability',
  source: 'Assignment 3, Q3 and Q4',
  tagline: 'Find where the loop goes unstable without solving for a single pole. Then watch the poles do exactly what the table said.',
  params: {
    pdf: { p1: 3, p2: 5, z: 1, a: 2, b: 4, c: 13 },
    remix: rng => {
      const p1 = pick(rng, [1, 2, 3, 4]), p2 = p1 + pick(rng, [1, 2, 3, 4]);
      const m = pick(rng, [1, 2, 3]), k = pick(rng, [1, 2, 3, 4]);
      return { p1, p2, z: pick(rng, [1, 2]), a: pick(rng, [1, 2, 3]), b: 2 * m, c: m * m + k * k };
    },
  },
  key: { Kmax: 120, w: 3.873, KmaxB: 26 },
  solve,

  problem: p => r`<p>Assume \(K>0\) in both parts.</p><p><b>(a)</b> Find the range of \(K\) for stability and the oscillation frequency at the limit.</p>`
    + dg.loop({ blocks: ['K', { n: '1', d: `s(s+${p.p1})(s+${p.p2})` }] })
    + r`<p><b>(b)</b> Find the range of \(K\) for stability. What happens to the closed-loop poles at the upper limit?</p>`
    + dg.loop({ blocks: ['K', { n: `s − ${p.z}`, d: `(s+${p.a})(s²+${p.b}s+${p.c})` }] }),

  intro: r`More gain makes a loop faster and more accurate (Day 5), but past some point it goes unstable.
    Routh finds that exact gain, and the frequency the loop would oscillate at, without solving for a single pole.
    Part (b) adds a zero in the right half-plane, which caps the usable gain far more severely: a plant that is hard to control no matter what.`,
  insights: {
    char: (p, A) => r`\(T(s)=K/(s^3+${A.a2}s^2+${A.a1}s+K)\). Stability is decided by the bottom alone: the closed-loop poles are its three roots. \(K\) only appears in the constant term, so turning the gain knob moves all three poles at once. Routh (next) tells you when one of them crosses into the right half plane, without solving the cubic.`,
    routh: r`The only entry that can change sign as \(K\) grows is the \(s^1\) row, \((c-K)/d\). That is where the stability limit will come from.`,
    Kmax: (p, A) => r`Any gain between 0 and ${n(A.Kmax)} is stable. A real design sits well below the limit: the ratio \(K_{max}/K\) is the <b>gain margin</b> you will read off the Bode plot on Day 10.`,
    w: (p, A) => r`At \(K=${n(A.Kmax)}\) the loop oscillates by itself at ${n(A.w)} rad/s. That frequency is the Bode phase crossover (Day 10), and the Ziegler-Nichols ultimate-cycle test (notes p.52) measures exactly this gain and period on a real plant.`,
    charB: (p, A) => r`The zero at \(s=+${p.z}\) puts a minus sign in front of \(K\) in the constant term: here more gain actively pushes the loop toward instability.`,
    KmaxB: (p, A) => r`Only \(K<${n(A.KmaxB)}\) is stable. A right-half-plane zero limits the gain whatever you do with the poles; plants like this (non-minimum phase) are fundamentally harder to control.`,
    poleB: r`The pole leaves through \(s=0\) along the real axis: the instability is a slow drift, not an oscillation. The zero constant term in the Routh array warned you: a root at the origin.`,
  },

  steps: [
    {
      id: 'char', title: 'Closed-loop transfer function Y/R',
      do: p => r`Find \(T(s)=Y(s)/R(s)\) for loop (a). The forward path is \(G(s)=${GA(p)}\), so its numerator is \(N=K\) and its denominator is \(D=s(s+${p.p1})(s+${p.p2})\).
        Expand the denominator of \(T(s)\): its roots are the closed-loop poles.`,
      formula: { name: 'Unity feedback: input to output', tex: r`T(s)=\frac{Y}{R}=\frac{G}{1+G}=\frac{N}{[[D+N]]}`, wrong: ['D-N', 'D', 'N'] },
      derivation: r`<p class="lbl">around the loop: \(E=R-Y\) and \(Y=GE\)</p>
        \[Y=G(R-Y)\ \Rightarrow\ Y(1+G)=GR\ \Rightarrow\ \frac{Y}{R}=\frac{G}{1+G}\]
        <p class="lbl">put \(G=N/D\) in and multiply top and bottom by \(D\)</p>
        \[\frac{N/D}{1+N/D}\cdot\frac{D}{D}=\frac{N}{D+N}\]
        <p>The poles of the closed loop are where the bottom, \(D+N\), is zero. That bottom set to zero is what books call the <b>characteristic equation</b>: it is the same thing as \(1+G=0\) with the fraction cleared.</p>`,
      fields: [Grid('denominator of \\(T(s)\\)', 4, [{ given: '1' }, F('ca2', '', (p, A) => A.a2), F('ca1', '', (p, A) => A.a1), { given: 'K' }], { heads: ['s³', 's²', 's¹', 's⁰'], short: 'denominator' })],
      hints: [
        p => r`\(T=\dfrac{N}{D+N}=\dfrac{K}{s(s+${p.p1})(s+${p.p2})+K}\). The \(K\) on the bottom is the numerator of \(G\), added to its denominator.`,
        p => r`\((s+${p.p1})(s+${p.p2})=s^2+${p.p1 + p.p2}s+${p.p1 * p.p2}\). Multiply by \(s\), then add \(K\).`,
      ],
      working: (p, A) => W({
        given: r`\(G(s)=${GA(p)}\): \(N=K\), \(D=s(s+${p.p1})(s+${p.p2})\)`,
        need: r`the denominator of \(T(s)=Y/R\), expanded`,
        formulas: r`\(T=\dfrac{G}{1+G}=\dfrac{N}{D+N}\)`,
        work: [
          r`\((s+${p.p1})(s+${p.p2})=s^2+(${p.p1}+${p.p2})s+${p.p1}\cdot${p.p2}\)`,
          r`\(=s^2+${A.a2}s+${A.a1}\)`,
          r`\(D=s(s^2+${A.a2}s+${A.a1})=s^3+${A.a2}s^2+${A.a1}s\)`,
          r`\(D+N=s^3+${A.a2}s^2+${A.a1}s+K\)`,
        ],
        therefore: r`\(T(s)=\dfrac{K}{s^3+${A.a2}s^2+${A.a1}s+K}\): coefficients \(1,\ ${A.a2},\ ${A.a1},\ K\).`,
      }),
      draws: 'The closed-loop poles for one value of K are on the s-plane.', pulse: ['spA', 'tA'],
    },
    {
      id: 'routh', title: 'Build the Routh array',
      do: (p, A) => r`Put the bottom of \(T(s)\), \(s^3+${A.a2}s^2+${A.a1}s+K\), into the Routh array: its coefficients go into the first two rows, alternating (1st and 3rd on the \(s^3\) row, 2nd and 4th on the \(s^2\) row).
        The \(s^1\) entry then works out to \(\dfrac{c-K}{d}\): give \(c\) and \(d\).`,
      formula: { name: 'Routh: the next row', tex: r`b_1=\dfrac{[[a_1a_2]]-[[a_0a_3]]}{[[a_1]]}`, wrong: ['a_0a_1', 'a_2a_3', 'a_0'] },
      derivation: r`<p class="lbl">layout for \(a_0s^n+a_1s^{n-1}+a_2s^{n-2}+\dots\) (Prof. Schwartz's notation)</p>
        \[\begin{array}{c|ccc}s^n&a_0&a_2&a_4\\ s^{n-1}&a_1&a_3&a_5\\ s^{n-2}&b_1&b_2&\\ s^{n-3}&c_1&&\end{array}\qquad b_1=\frac{a_1a_2-a_0a_3}{a_1},\quad c_1=\frac{b_1a_3-a_1b_2}{b_1}\]
        <p>The first two rows are just the coefficients, alternating. Every later entry is a cross product of the two rows above it, taken "backwards" (bottom-left times top-right first), over the pivot below-left.</p>`,
      fields: [
        Grid('', 2, [F('r00', '', () => 1), F('r01', '', (p, A) => A.a1), F('r10', '', (p, A) => A.a2), { given: 'K' }, { given: r`\(\frac{c-K}{d}\)` }, { given: '0' }, { given: 'K' }, { given: '' }],
          { rows: ['s³', 's²', 's¹', 's⁰'], short: 'top rows' }),
        F('rc', r`\(c\)`, (p, A) => A.rc), F('rd', r`\(d\)`, (p, A) => A.rd),
      ],
      hints: [r`Row \(s^3\) takes the 1st and 3rd coefficients, row \(s^2\) the 2nd and 4th.`, (p, A) => r`\(b_1=\dfrac{${A.a2}\cdot${A.a1}-1\cdot K}{${A.a2}}\)`],
      working: (p, A) => W({
        given: [r`\(s^3+${A.a2}s^2+${A.a1}s+K\)`, r`\(a_0=1\), \(a_1=${A.a2}\), \(a_2=${A.a1}\), \(a_3=K\)`],
        need: r`the Routh array, and \(c\), \(d\) in the \(s^1\) entry \(\dfrac{c-K}{d}\)`,
        formulas: [r`rows \(s^3\): \(a_0,\ a_2\); \(s^2\): \(a_1,\ a_3\)`, r`\(b_1=\dfrac{a_1a_2-a_0a_3}{a_1}\), \(\ c_1=\dfrac{b_1a_3-a_1\cdot0}{b_1}\)`],
        work: [
          r`\(s^3\): \(1,\ ${A.a1}\); \(\ s^2\): \(${A.a2},\ K\)`,
          r`\(b_1=\dfrac{${A.a2}\cdot${A.a1}-1\cdot K}{${A.a2}}=\dfrac{${A.rc}-K}{${A.rd}}\)`,
          r`\(c_1=\dfrac{b_1\cdot K-${A.a2}\cdot0}{b_1}=K\)`,
          r`first column: \(1,\ ${A.a2},\ \dfrac{${A.rc}-K}{${A.rd}},\ K\)`,
        ],
        therefore: r`\(c=${A.rc}\) and \(d=${A.rd}\): the \(s^1\) entry is \(\dfrac{${A.rc}-K}{${A.rd}}\).`,
      }),
    },
    {
      id: 'Kmax', title: 'Range of K',
      do: r`Every entry in the first column must be positive. The lower limit is \(K>0\). Give the upper limit.`,
      formula: [
        { name: 'Routh criterion', tex: r`\begin{gathered}\text{number of unstable roots}=\\\text{number of sign changes in the }[[\text{first column}]]\end{gathered}`, wrong: [r`\text{first row}`, r`\text{last column}`, r`s^0\text{ row}`] },
        { name: 'Third-order shortcut', tex: r`\begin{gathered}a_0s^3+a_1s^2+a_2s+a_3\ \text{is stable}\\\iff\ [[a_1a_2]]>[[a_0a_3]]\end{gathered}`, wrong: ['a_0a_1', 'a_2a_3', 'a_1a_3'] },
      ],
      fields: [F('Kmax', r`\(K<\)`, (p, A) => A.Kmax)],
      hints: [r`The \(s^1\) entry \(\dfrac{c-K}{d}\) must stay positive.`],
      working: (p, A) => W({
        given: r`first column \(1,\ ${A.a2},\ \dfrac{${A.rc}-K}{${A.rd}},\ K\)`,
        need: r`the upper limit on \(K\)`,
        formulas: [r`stable \(\iff\) no sign change in the first column`, r`shortcut: \(a_1a_2>a_0a_3\)`],
        work: [
          r`\(s^1\): \(\dfrac{${A.rc}-K}{${A.rd}}>0\ \Rightarrow\ K\lt ${A.rc}\)`,
          r`\(s^0\): \(K>0\)`,
          r`check: \(a_1a_2=${A.a2}\cdot${A.a1}=${A.rc}>a_0a_3=1\cdot K\)`,
        ],
        therefore: r`The loop is stable for \(0\lt K\lt ${n(A.Kmax)}\).`,
      }),
      draws: 'The K slider is unlocked. Drag it through your limit and watch the poles cross.', pulse: ['spA', 'tA'],
    },
    {
      id: 'w', title: 'Oscillation frequency at the limit',
      do: (p, A) => r`At \(K=${A.Kmax}\) the \(s^1\) row is all zeros. Use the row above it (the auxiliary equation) to find where the poles sit on the \(j\omega\) axis.`,
      formula: { name: 'Auxiliary equation', tex: r`\begin{gathered}\text{row above the zero row:}\\ [[a_1]]\,s^2+[[K]]=0\ \Rightarrow\ s=\pm j\omega\end{gathered}`, wrong: ['a_0', 'a_2', '0'] },
      derivation: r`A whole row of zeros means the polynomial has a pair of roots that are equal and opposite. On the stability limit that pair is \(\pm j\omega\). The row above the zero row, read as a polynomial in \(s\), has exactly those roots.`,
      fields: [F('w', r`\(\omega\)`, (p, A) => A.w, { unit: 'rad/s' })],
      mistakes: [{ when: (v, p, A) => Math.abs(v.w - A.a1) < 1e-6, say: r`That is \(\omega^2\). Take the square root.` }],
      hints: [(p, A) => r`The \(s^2\) row is \(${A.a2},\ K\). With \(K=${A.Kmax}\): \(${A.a2}s^2+${A.Kmax}=0\).`],
      working: (p, A) => W({
        given: r`\(K=${n(A.Kmax)}\); row above the zero row: \(s^2\): \(${A.a2},\ K\)`,
        need: r`the frequency \(\omega\) of the poles on the \(j\omega\) axis`,
        formulas: r`auxiliary equation \(a_1s^2+K=0\), roots \(s=\pm j\omega\)`,
        work: [
          r`\(${A.a2}s^2+${n(A.Kmax)}=0\)`,
          r`\(s^2=-\dfrac{${n(A.Kmax)}}{${A.a2}}=-${A.a1}\)`,
          r`\(s=\pm j\sqrt{${A.a1}}=\pm j${n(A.w)}\)`,
        ],
        therefore: r`At the limit the loop oscillates at \(\omega=${n(A.w)}\) rad/s.`,
      }),
      draws: 'The crossing points ±jω are marked.', pulse: ['spA'],
    },
    {
      id: 'charB', title: 'Part (b): bottom of T(s)',
      do: p => r`Now \(G(s)=${GB(p)}\). Same route as (a): \(N=K(s-${p.z})\), \(D=(s+${p.a})(s^2+${p.b}s+${p.c})\), and the bottom of \(T=N/(D+N)\) is \(D+N\).
        Expand \((s+${p.a})(s^2+${p.b}s+${p.c})+K(s-${p.z})\). (The zero is in the <b>right</b> half plane.)`,
      formula: { name: 'Necessary condition', tex: r`\begin{gathered}\text{stable only if all coefficients}\\\text{are present and }[[\text{positive}]]\end{gathered}`, wrong: [r`\text{negative}`, r`\text{equal}`, r`\text{integers}`] },
      fields: [
        F('c2', r`\(s^2\):`, (p, A) => A.c2), F('c1', r`\(s^1\):`, (p, A) => A.c1, { unit: '+ K' }),
        F('c0', r`\(s^0\):`, (p, A) => A.c0, { unit: p => `− ${p.z === 1 ? '' : p.z}K` }),
      ],
      hints: [p => r`\((s+${p.a})(s^2+${p.b}s+${p.c})=s^3+${p.a + p.b}s^2+${p.a * p.b + p.c}s+${p.a * p.c}\). Then add \(Ks\) and \(-${p.z}K\).`],
      working: (p, A) => {
        const zK = `${p.z === 1 ? '' : p.z}K`;
        return W({
          given: r`\(G(s)=${GB(p)}\): \(N=K(s-${p.z})\), \(D=(s+${p.a})(s^2+${p.b}s+${p.c})\)`,
          need: r`the coefficients of the bottom of \(T\), \(D+N\)`,
          formulas: [r`\(T=\dfrac{N}{D+N}\)`, r`stable only if all coefficients are present and positive`],
          work: [
            r`\(D=s^3+(${p.a}+${p.b})s^2+(${p.a}\cdot${p.b}+${p.c})s+${p.a}\cdot${p.c}\)`,
            r`\(D=s^3+${A.c2}s^2+${A.c1}s+${A.c0}\)`,
            r`\(N=Ks-${zK}\)`,
            r`\(D+N=s^3+${A.c2}s^2+(${A.c1}+K)s+(${A.c0}-${zK})\)`,
          ],
          therefore: r`\(s^2\): \(${A.c2}\), \(s^1\): \(${A.c1}+K\), \(s^0\): \(${A.c0}-${zK}\); the minus comes from the zero at \(s=+${p.z}\).`,
        });
      },
      draws: 'The closed-loop poles for part (b) are drawn.', pulse: ['spB'],
    },
    {
      id: 'KmaxB', title: 'Part (b): range of K',
      do: p => r`Build the Routh array for \(s^3+a_1s^2+a_2s+a_3\) with \(a_1\), \(a_2=(\dots+K)\) and \(a_3=(\dots-${p.z === 1 ? '' : p.z}K)\) from the last step.
        Every entry of the first column must be positive. Find which entry limits \(K\), and give the upper limit.`,
      formula: { name: 'Routh: the next row', tex: r`b_1=\dfrac{[[a_1a_2]]-[[a_0a_3]]}{[[a_1]]}`, wrong: ['a_0a_1', 'a_2a_3', 'a_0'] },
      fields: [F('KmaxB', r`\(K<\)`, (p, A) => A.KmaxB)],
      mistakes: [{
        // b1 with the minus not distributed: c2(c1+K) - c0 - zK instead of c2(c1+K) - c0 + zK
        when: (v, p, A) => A.c2 !== p.z && Math.abs(Math.abs(v.KmaxB) - Math.abs((A.c2 * A.c1 - A.c0) / (A.c2 - p.z))) < 0.05,
        say: (v, p, A) => r`Check the minus sign in \(b_1\): \(-(${A.c0}-${p.z === 1 ? '' : p.z}K)=-${A.c0}+${p.z === 1 ? '' : p.z}K\), so \(b_1=\dfrac{${A.c2 * A.c1 - A.c0}+${A.c2 + p.z}K}{${A.c2}}\). That is positive for every \(K>0\): it gives no limit. Look at the last row.`,
      }],
      hints: [
        (p, A) => r`\(b_1=\dfrac{${A.c2}(${A.c1}+K)-1\cdot(${A.c0}-${p.z === 1 ? '' : p.z}K)}{${A.c2}}\). Careful with the minus in front of the bracket.`,
        (p, A) => r`The \(s^0\) row is just \(a_3=${A.c0}-${p.z === 1 ? '' : p.z}K\). It must be positive too.`,
      ],
      working: (p, A) => {
        const zK = `${p.z === 1 ? '' : p.z}K`;
        return W({
          given: [r`\(s^3+${A.c2}s^2+(${A.c1}+K)s+(${A.c0}-${zK})\)`, r`\(a_0=1\), \(a_1=${A.c2}\), \(a_2=${A.c1}+K\), \(a_3=${A.c0}-${zK}\)`],
          need: r`the entry that limits \(K\), and the upper limit`,
          formulas: [r`\(b_1=\dfrac{a_1a_2-a_0a_3}{a_1}\), \(\ c_1=a_3\)`, r`stable \(\iff\) first column all positive`],
          work: [
            r`\(s^3\): \(1,\ ${A.c1}+K\); \(\ s^2\): \(${A.c2},\ ${A.c0}-${zK}\)`,
            r`\(b_1=\dfrac{${A.c2}(${A.c1}+K)-1\cdot(${A.c0}-${zK})}{${A.c2}}\)`,
            r`\(b_1=\dfrac{${A.c2 * A.c1}-${A.c0}+(${A.c2}+${p.z})K}{${A.c2}}=\dfrac{${A.c2 * A.c1 - A.c0}+${A.c2 + p.z}K}{${A.c2}}\)`,
            r`\(b_1>0\) for every \(K>0\): no limit from \(s^1\)`,
            r`\(s^0\): \(${A.c0}-${zK}>0\ \Rightarrow\ K\lt\dfrac{${A.c0}}{${p.z}}=${n(A.KmaxB)}\)`,
          ],
          therefore: r`The \(s^0\) row sets the limit: stable for \(0\lt K\lt ${n(A.KmaxB)}\).`,
        });
      },
      draws: 'The part (b) K slider is unlocked.', pulse: ['spB'],
    },
    {
      id: 'poleB', title: 'What happens at the upper limit',
      do: (p, A) => r`At \(K=${n(A.KmaxB)}\) the constant term of the characteristic equation is zero. Where is the pole that is about to leave the left half plane?`,
      formula: { name: 'Zero constant term', tex: r`a_n=0\ \Rightarrow\ s\cdot(\dots)=0\ \Rightarrow\ \text{a root at }[[s=0]]`, wrong: [r`s=\pm j\omega`, 's=-1', r`s=\infty`] },
      fields: [Choice('poleB', 'The pole sits', ['at the origin, s = 0', 'on the jω axis as a pair ±jω', 'at s = −∞', 'on top of the zero'], () => 0)],
      hints: ['If the constant term is zero you can factor an s out of the whole polynomial.', 'Drag the part (b) slider to the limit and look.'],
      working: (p, A) => {
        const zK = `${p.z === 1 ? '' : p.z}K`, k1 = n(A.c1 + A.KmaxB);
        return W({
          given: [r`\(K=${n(A.KmaxB)}\)`, r`\(s^3+${A.c2}s^2+(${A.c1}+K)s+(${A.c0}-${zK})\)`],
          need: r`where the pole that is about to leave the left half plane sits`,
          formulas: r`constant term \(a_n=0\ \Rightarrow\ s\cdot(\dots)=0\ \Rightarrow\) a root at \(s=0\)`,
          work: [
            r`\(s^0\): \(${A.c0}-${p.z}\cdot${n(A.KmaxB)}=0\)`,
            r`\(s^1\): \(${A.c1}+${n(A.KmaxB)}=${k1}\)`,
            r`\(s^3+${A.c2}s^2+${k1}s=s\,(s^2+${A.c2}s+${k1})=0\)`,
            r`roots: \(s=0\), and the roots of \(s^2+${A.c2}s+${k1}\) (left half plane: both coefficients positive)`,
          ],
          therefore: r`One pole sits at the origin, \(s=0\): it leaves along the <b>real axis</b>, so the output drifts away without oscillating (unlike the \(\pm j\omega\) pair in (a)).`,
        });
      },
    },
  ],

  plots: [
    {
      id: 'spA', title: 'Part (a): closed-loop poles as K changes', h: 300,
      legend: [['--axis', 'open-loop poles'], ['--a', 'closed-loop poles'], ['--locus', 'their path'], ['--target', '±jω at the limit']],
      draw(cv, { p, A, v, done }) {
        const f = splane(cv, p, [-(p.p1 + p.p2) - 1.5, 2.5], [-A.w * 1.7, A.w * 1.7]);
        if (done('Kmax')) drawBranches(f, memo(`d6a${p.p1},${p.p2}`, () => locusBranches([1], denA(p), 1e-2, 6 * A.Kmax, 300)), css('--locus'), 2);
        [0, -p.p1, -p.p2].forEach(x => mark(f, x, 0, 'x', css('--axis')));
        if (!done('char')) { note(f, 'Find the bottom of T(s) to see its roots.'); return f; }
        if (done('w')) { mark(f, 0, A.w, 'target', css('--target')); mark(f, 0, -A.w, 'target', css('--target')); text(f, 0, A.w, `jω = j${nt(A.w, 3)}`, css('--target'), 14, 4); }
        roots(clA(p, v.K)).forEach(q => mark(f, q[0], q[1], 'dot', css('--a')));
        text(f, f.xr[0], f.yr[1], `K = ${nt(v.K, 3)}`, css('--a'), 8, 16);
        return f;
      },
    },
    {
      id: 'tA', title: 'Part (a): step response at this K', h: 200,
      draw(cv, { p, v, done }) {
        const s = sim([v.K], clA(p, v.K), () => 1, 12, 2400), ok = done('char');
        const f = timePlot(cv, s.T, ok ? [{ y: s.T.map(() => 1), col: css('--axis'), w: 1, dash: [4, 4] }, { y: s.Y, col: css('--a') }] : [], { hi: 2, clamp: [-1.5, 3.5] });
        if (!ok) note(f, 'The response appears when you have T(s).');
        return f;
      },
    },
    {
      id: 'spB', title: 'Part (b): closed-loop poles, with a zero in the right half plane', h: 280,
      legend: [['--axis', 'open-loop poles'], ['--c', 'zero'], ['--a', 'closed-loop poles']],
      draw(cv, { p, A, v, done }) {
        const im = Math.sqrt(p.c - p.b * p.b / 4), f = splane(cv, p, [-Math.max(p.a, p.b / 2) - 2.5, p.z + 1.5], [-im - 2, im + 2]);
        if (done('KmaxB')) drawBranches(f, memo(`d6b${p.z},${p.a},${p.b},${p.c}`, () => locusBranches(numB(p), denB(p), 1e-2, 40 * A.KmaxB, 300)), css('--locus'), 2);
        roots(denB(p)).forEach(q => mark(f, q[0], q[1], 'x', css('--axis')));
        mark(f, p.z, 0, 'o', css('--c'));
        if (!done('charB')) { note(f, 'Part (b) starts after part (a).'); return f; }
        roots(clB(p, v.Kb)).forEach(q => mark(f, q[0], q[1], 'dot', css('--a')));
        text(f, f.xr[0], f.yr[1], `K = ${nt(v.Kb, 3)}`, css('--a'), 8, 16);
        return f;
      },
    },
  ],

  controls: [
    { id: 'K', label: 'K in part (a)', min: 0, max: (p, A) => 2 * A.Kmax, step: (p, A) => A.Kmax / 120, init: (p, A) => A.Kmax / 4, after: 'Kmax' },
    { id: 'Kb', label: 'K in part (b)', min: 0, max: (p, A) => 2 * A.KmaxB, step: (p, A) => A.KmaxB / 130, init: (p, A) => A.KmaxB / 2, after: 'KmaxB' },
  ],
  readout: ({ p, A, v, done }) => {
    const ra = roots(clA(p, v.K)), rb = roots(clB(p, v.Kb));
    const st = rs => (rs.every(q => q[0] < -1e-6) ? '<span class="ok">stable</span>' : rs.some(q => q[0] > 1e-6) ? '<span class="bad">unstable</span>' : '<span class="warn">on the limit</span>');
    return `(a) K = ${nt(v.K, 4)} of ${nt(A.Kmax)}: ${st(ra)}\n    poles ${polesText(ra)}${done('KmaxB') ? `\n(b) K = ${nt(v.Kb, 4)} of ${nt(A.KmaxB)}: ${st(rb)}\n    poles ${polesText(rb)}` : ''}`;
  },
  controlsNote: 'In (a) a complex pair crosses the jω axis, so the output oscillates and grows. In (b) a single real pole slides through the origin, so the output just runs away.',

  remember: [
    r`Unity feedback: \(T=Y/R=G/(1+G)=N/(D+N)\). The closed-loop poles are the roots of the bottom, \(D+N\) (the "characteristic equation" \(D+N=0\)).`,
    r`Routh array: first two rows are the coefficients, alternating. Then \(b_1=\dfrac{a_1a_2-a_0a_3}{a_1}\). Stable when the first column has no sign change.`,
    r`Third order: stable when all coefficients are positive and \(a_1a_2>a_0a_3\) (inner product bigger than outer product).`,
    r`A zero row marks the stability limit. The row above it gives the auxiliary equation, whose roots are \(\pm j\omega\).`,
    r`A right-half-plane zero puts a minus sign in the characteristic equation. The constant term going to zero means a pole at \(s=0\).`,
  ],
};
