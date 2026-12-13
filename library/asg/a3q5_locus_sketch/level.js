// A3 Q5 (Ogata B-6-3): root locus of K / (s (s+0.5) (s^2+0.6s+10)), H = 1. Poles, real axis, asymptotes, breakaway,
// departure from the complex poles, jw crossing by Routh, then the freehand sketch.
import {
  F, Grid, Pt, Dir, Segs, Sketch, GRAPH, n, nt, dg, pick, C, pmul, padd, pderiv, polyval, cpolyval, roots, sim, memo, rad, polyTex,
  centroid, breakPoints, angleFrom, departureAngle, locusBranches,
  frame, line, text, note, mark, arrow, css, timePlot, drawBranches, W,
} from '../../../playground/kit.js';
import { angTex, cTex, polesText, stability } from '../routh_common.js';

const r = String.raw;
const mOf = p => p.b / 2, kOf = p => Math.sqrt(p.c - p.b * p.b / 4);
const den = p => pmul(pmul([1, 0], [1, p.a]), [1, p.b, p.c]);
const polesOf = p => [C(0), C(-p.a), C(-mOf(p), kOf(p)), C(-mOf(p), -kOf(p))];
const Gtex = p => r`\dfrac{K}{s(s+${n(p.a)})(s^2+${n(p.b)}s+${n(p.c)})}`;
const branches = p => memo(`a3q5${p.a},${p.b},${p.c}`, () => locusBranches([1], den(p), 1e-3, 3e3, 1400));
// The s-plane window: the plot shows it and the sketch is graded inside it.
const VIEW = p => ({ x: [-Math.max(p.a, mOf(p)) - 3, 2.5], y: [-kOf(p) - 1.4, kOf(p) + 1.4] });

function solve(p) {
  const D = den(p), poles = polesOf(p), dD = pderiv(D), m = mOf(p), k = kOf(p);
  const bps = breakPoints([1], D).filter(b => b.s > -p.a && b.s < 0);
  // The complex roots of dK/ds = 0, with the K they would need: complex K means they are not on the locus.
  const cands = roots(dD).filter(q => q[1] > 1e-6).map(q => { const v = cpolyval(D, q); return { s: q, K: [-v[0], -v[1]] }; });
  const top = poles[2], b1 = (D[1] * D[2] - D[3]) / D[1];
  // Which branch crosses into the right half plane: the one from the breakaway, or the one from the complex pole?
  const br = branches(p), fromTop = br.reduce((best, b) => (Math.hypot(b[0][0] + m, b[0][1] - k) < Math.hypot(best[0][0] + m, best[0][1] - k) ? b : best));
  return {
    D, dD, m, k, nm: 4, sigma: centroid(poles, []), ang1: 45, ang2: 135, nBreak: bps.length, cands,
    sb: bps.length ? bps[0].s : NaN, Kb: bps.length ? bps[0].K : NaN,
    ang0: angleFrom(poles[0], top), anga: angleFrom(poles[1], top), angc: 90, dep: departureAngle(poles, [], 2),
    b1, Kc: b1 * D[3] / D[1], wc: Math.sqrt(D[3] / D[1]), pairCrosses: fromTop.some(q => q[0] > 0.05),
  };
}

export default {
  id: 'a3q5',
  title: 'Root locus sketch, complex poles',
  source: 'Assignment 3, Q5 (Ogata B-6-3)',
  tagline: 'Two slow real poles and a lightly damped complex pair. Each rule you apply draws its piece; then you sketch the whole locus by hand.',
  params: {
    pdf: { a: 0.5, b: 0.6, c: 10 },
    remix: rng => {
      const p = { a: pick(rng, [0.5, 1, 2, 3]), b: pick(rng, [0.6, 1, 2, 4]), c: pick(rng, [5, 10, 13, 17]) };
      if (p.c - p.b * p.b / 4 < 1) return null;
      const A = solve(p);
      const fakeOk = A.cands.every(q => !(q.K[0] > 0 && Math.abs(q.K[1]) < 0.03 * Math.abs(q.K[0])));
      return A.nBreak === 1 && A.b1 > 0.2 && Math.abs(A.dep) > 5 && Math.abs(A.dep) < 175 && fakeOk && A.wc < A.k + 1 ? p : null;
    },
  },
  key: { sigma: -0.275, ang1: 45, ang2: 135, sb: -0.2497, Kb: 0.6195, dep: -91.81, b1: 5.755, Kc: 26.16, wc: 2.132 },
  solve,

  problem: p => r`<p>Sketch the root locus for the system with \(G(s)=${Gtex(p)}\), \(H(s)=1\).</p>`
    + dg.loop({ blocks: ['K', { n: '1', d: `s(s+${nt(p.a)})(s²+${nt(p.b)}s+${nt(p.c)})` }] }),

  intro: p => r`The loop has two slow real poles (\(0\) and \(-${n(p.a)}\)) and a lightly damped pair near \(\pm j${n(kOf(p), 3)}\).
    The root locus shows where all four closed-loop poles go for every gain in one picture: which pair goes unstable first, at what gain and frequency,
    and how much damping is left on the way. On the exam it is sketched from the rules, without solving a quartic; each fact you find pins down one piece.`,
  insights: {
    poles: r`Four branches start here, one at each pole (\(K=0\)). With no zeros to end on, all four run off to infinity along asymptotes.`,
    real: p => r`Only the stretch from \(-${n(p.a)}\) to 0 is on the locus: at low gain the two slow closed-loop poles stay real, so the response creeps up without overshoot.`,
    centroid: (p, A) => r`All four asymptotes radiate from \(\sigma_a=${n(A.sigma)}\), very close to the \(j\omega\) axis: the branches heading right do not have far to go.`,
    angles: r`Two asymptotes climb at \(\pm45^\circ\) into the right half plane: <b>at high enough gain this loop must go unstable.</b> The \(\pm135^\circ\) pair leads the other two branches away to the left.`,
    dK: r`The roots of this cubic are only <i>candidates</i> for break points. A candidate counts only where the \(K\) it needs is real and positive.`,
    break: (p, A) => r`Up to \(K=${n(A.Kb)}\) the slow poles are real; above it they become a complex pair.${A.Kb < 0.1 * A.Kc ? r` That is a very small gain: the Routh step will show how far above it the loop stays stable, so almost the whole useful range of \(K\) has an oscillatory dominant pair.` : ''}`,
    depAngles: r`These are the protractor readings of the angle condition at the complex pole: together they decide which way it sets off.`,
    dep: (p, A) => r`The complex poles leave at \(${n(A.dep)}^\circ\): ${Math.abs(Math.abs(A.dep) - 90) < 10 ? 'almost straight toward the real axis, so the pair keeps roughly its real part and its light damping at first' : Math.cos(A.dep * Math.PI / 180) < 0 ? 'heading left, away from the \\(j\\omega\\) axis' : 'heading right, toward the \\(j\\omega\\) axis'}.`,
    cross: (p, A) => r`Above \(K=${n(A.Kc)}\) the closed loop oscillates at ${n(A.wc)} rad/s and then diverges. So the gain margin of any design is \(${n(A.Kc)}/K\).`,
    sketch: r`With the sketch in hand you can pick a point on it and read off the gain that puts a pole there, or see at a glance that no gain reaches the pole you want and a compensator is needed.`,
  },

  steps: [
    {
      id: 'poles', title: 'Open-loop poles',
      do: p => r`Where are the poles of \(G(s)=${Gtex(p)}\), and how many branches go off to infinity?`,
      formula: { name: 'Branches and asymptotes', tex: r`\begin{gathered}\text{branches}=[[n]]\ (\text{number of poles})\\\text{asymptotes}=[[n-m]]\end{gathered}`, wrong: ['m', 'n+m', '2n'] },
      derivation: r`The locus starts on the open-loop poles at \(K=0\) and ends on the open-loop zeros as \(K\to\infty\). With \(m\) zeros, the other \(n-m\) branches run off to infinity along straight asymptotes.`,
      fields: [
        F('pr', 'real pole (not the origin) at s =', p => -p.a),
        F('pre', 'complex pair: Re', (p, A) => -A.m), F('pim', '|Im|', (p, A) => A.k),
        F('nm', r`\(n-m\)`, () => 4, { tol: { abs: 0.01, rel: 0 } }),
      ],
      hints: [r`Quadratic formula: \(s=\dfrac{-b\pm\sqrt{b^2-4c}}{2}\).`, 'Four poles, no zeros.'],
      working: (p, A) => W({
        given: r`\(G(s)=${Gtex(p)}\), numerator \(K\) (no zeros)`,
        need: r`the open-loop poles and \(n-m\)`,
        formulas: r`quadratic: \(s^2+bs+c=0\Rightarrow s=\dfrac{-b\pm\sqrt{b^2-4c}}{2}\)`,
        work: [
          r`\(s=0\); \(\ s+${n(p.a)}=0\Rightarrow s=-${n(p.a)}\)`,
          r`\(s=\dfrac{-${n(p.b)}\pm\sqrt{${n(p.b)}^2-4\cdot${n(p.c)}}}{2}\)`,
          r`\(\phantom{s}=\dfrac{-${n(p.b)}\pm\sqrt{${n(p.b * p.b - 4 * p.c)}}}{2}=\dfrac{-${n(p.b)}\pm j${n(2 * A.k)}}{2}\)`,
          r`\(\phantom{s}=-${n(A.m)}\pm j${n(A.k)}\)`,
          r`\(n=4,\ m=0\Rightarrow n-m=4\)`,
        ],
        therefore: r`The poles are \(0,\ -${n(p.a)},\ -${n(A.m)}\pm j${n(A.k)}\); \(n-m=4\): four branches, four asymptotes.`,
      }),
      draws: 'The four open-loop poles are on the s-plane.',
    },
    {
      id: 'real', title: 'Real-axis segments',
      do: 'Which stretches of the real axis are on the locus?',
      formula: { name: 'Real-axis rule', tex: r`\begin{gathered}\text{on the locus if the number of real poles}\\\text{and zeros to the }[[\text{right}]]\text{ is }[[\text{odd}]]\end{gathered}`, wrong: [r`\text{left}`, r`\text{even}`, r`\text{zero}`] },
      derivation: r`A complex pair contributes angles that cancel for any point on the real axis, so only real poles and zeros count. Each one to the right of the test point adds \(180^\circ\); an odd number gives the \(180^\circ\) the angle condition needs.`,
      fields: [Segs('seg', 'Toggle the stretches on the s-plane', 'sp', p => [-p.a, 0], () => [false, true, false])],
      mistakes: [{ when: v => v.seg[0] && !v.seg[1], say: 'Left of both real poles there are two poles to the right: an even count. That stretch is not on the locus.' }],
      hints: ['Stand on the real axis and count the real poles to your right. The complex pair does not count.'],
      working: p => W({
        given: r`real poles \(0\) and \(-${n(p.a)}\); the complex pair is off the axis; no zeros`,
        need: 'the stretches of the real axis on the locus',
        formulas: 'real-axis rule: on the locus where the count of real poles and zeros to the right is odd',
        work: [
          r`\(s>0\): 0 to the right (even): off`,
          r`\(-${n(p.a)}\lt s\lt0\): 1 to the right (odd): on`,
          r`\(s\lt-${n(p.a)}\): 2 to the right (even): off`,
        ],
        therefore: r`Only the stretch from \(-${n(p.a)}\) to \(0\) is on the locus.`,
      }),
      draws: 'The real-axis segment is drawn.',
    },
    {
      id: 'centroid', title: 'Centroid of the asymptotes',
      do: 'Where do the asymptotes meet the real axis?',
      formula: { name: 'Centroid of the asymptotes', tex: r`\sigma_a=\dfrac{\sum[[\text{poles}]]-\sum[[\text{zeros}]]}{[[n-m]]}`, wrong: ['n+m', 'n', r`\text{gains}`] },
      fields: [F('sigma', r`\(\sigma_a\)`, (p, A) => A.sigma)],
      mistakes: [
        { when: (v, p, A) => Math.abs(v.sigma - (-p.a - A.m) / 4) < 1e-3, say: 'Both complex poles count: their real part goes in twice. The imaginary parts cancel.' },
        { when: (v, p, A) => Math.abs(v.sigma - (-p.a - 2 * A.m) / 3) < 1e-3, say: r`Divide by \(n-m=4\). The pole at the origin still counts.` },
      ],
      hints: ['Add the real parts of all four poles. The imaginary parts cancel in pairs.'],
      working: (p, A) => W({
        given: r`poles \(0,\ -${n(p.a)},\ -${n(A.m)}\pm j${n(A.k)}\); no zeros; \(n-m=4\)`,
        need: r`the centroid \(\sigma_a\)`,
        formulas: r`centroid: \(\sigma_a=\dfrac{\sum\text{poles}-\sum\text{zeros}}{n-m}\)`,
        work: [
          r`\(\sum\text{poles}=0+(-${n(p.a)})+(-${n(A.m)})+(-${n(A.m)})=${n(-p.a - 2 * A.m)}\)`,
          r`\(\sigma_a=\dfrac{${n(-p.a - 2 * A.m)}-0}{4-0}=${n(A.sigma)}\)`,
        ],
        therefore: r`The asymptotes meet the real axis at \(\sigma_a=${n(A.sigma)}\).`,
      }),
      draws: 'The centroid is marked.',
    },
    {
      id: 'angles', title: 'Angles of the asymptotes',
      do: 'At what angles do the asymptotes leave the centroid? Give the two positive ones.',
      formula: { name: 'Asymptote angles', tex: r`\theta_k=\dfrac{(2k+1)\,[[180^\circ]]}{[[n-m]]},\qquad k=0,1,2,\dots`, wrong: [r`360^\circ`, r`90^\circ`, 'n'] },
      fields: [F('ang1', 'smaller', () => 45, { unit: '°', tol: { abs: 0.5 } }), F('ang2', 'larger', () => 135, { unit: '°', tol: { abs: 0.5 } })],
      unordered: [['ang1', 'ang2']],
      hints: [r`\(n-m=4\); try \(k=0\) and \(k=1\).`],
      working: () => W({
        given: r`\(n-m=4\)`,
        need: 'the asymptote angles',
        formulas: r`asymptote angles: \(\theta_k=\dfrac{(2k+1)\,180^\circ}{n-m},\ k=0,1,2,3\)`,
        work: [
          r`\(k=0:\ \dfrac{1\cdot180^\circ}{4}=45^\circ\)`,
          r`\(k=1:\ \dfrac{3\cdot180^\circ}{4}=135^\circ\)`,
          r`\(k=2:\ \dfrac{5\cdot180^\circ}{4}=225^\circ=-135^\circ\)`,
          r`\(k=3:\ \dfrac{7\cdot180^\circ}{4}=315^\circ=-45^\circ\)`,
        ],
        therefore: r`The asymptotes leave the centroid at \(\pm45^\circ\) and \(\pm135^\circ\); the positive ones are \(45^\circ\) and \(135^\circ\).`,
      }),
      draws: 'The four asymptotes are drawn from the centroid.',
    },
    {
      id: 'dK', title: 'Set up dK/ds = 0',
      do: p => r`On the locus \(K=-D(s)\) with \(D(s)=s(s+${n(p.a)})(s^2+${n(p.b)}s+${n(p.c)})\). What are \(D(s)\) expanded and \(dD/ds\)?`,
      formula: { name: 'Breakaway condition', tex: r`\dfrac{dK}{ds}=[[0]],\qquad K=-\dfrac{[[D(s)]]}{[[N(s)]]}`, wrong: ['1', r`\infty`, 'G(s)'] },
      derivation: r`On the real-axis segment \(K\) starts at 0 on one pole, rises, and falls back to 0 on the other. Where it peaks, the two poles meet and leave the axis. A peak of \(K(s)\) is where \(dK/ds=0\).`,
      fields: [
        Grid(r`\(D(s)\)`, 5, [{ given: '1' }, F('d3', '', (p, A) => A.D[1]), F('d2', '', (p, A) => A.D[2]), F('d1', '', (p, A) => A.D[3]), { given: '0' }], { heads: ['s⁴', 's³', 's²', 's¹', 's⁰'], short: 'D' }),
        Grid(r`\(D'(s)\)`, 4, [F('e3', '', (p, A) => A.dD[0]), F('e2', '', (p, A) => A.dD[1]), F('e1', '', (p, A) => A.dD[2]), F('e0', '', (p, A) => A.dD[3])], { heads: ['s³', 's²', 's¹', 's⁰'], short: "D'" }),
      ],
      hints: [p => r`First \(s(s+${n(p.a)})=s^2+${n(p.a)}s\), then multiply by the quadratic.`, 'Differentiate term by term: the power comes down and drops by one.'],
      working: (p, A) => W({
        given: r`\(N(s)=1\), \(D(s)=s(s+${n(p.a)})(s^2+${n(p.b)}s+${n(p.c)})\)`,
        need: r`\(D(s)\) expanded and \(D'(s)\)`,
        formulas: [r`breakaway: \(K=-\dfrac{D(s)}{N(s)}=-D(s)\), \(\ \dfrac{dK}{ds}=-D'(s)=0\)`, r`\(\dfrac{d}{ds}s^k=ks^{k-1}\)`],
        work: [
          r`\(s(s+${n(p.a)})=s^2+${n(p.a)}s\)`,
          r`\(s^3:\ ${n(p.b)}+${n(p.a)}=${n(A.D[1])}\)`,
          r`\(s^2:\ ${n(p.c)}+${n(p.a)}\cdot${n(p.b)}=${n(A.D[2])}\)`,
          r`\(s^1:\ ${n(p.a)}\cdot${n(p.c)}=${n(A.D[3])}\)`,
          r`\(D(s)=${polyTex(A.D)}\)`,
          r`\(D'(s)=4s^3+3(${n(A.D[1])})s^2+2(${n(A.D[2])})s+${n(A.D[3])}\)`,
          r`\(\phantom{D'(s)}=${polyTex(A.dD)}\)`,
        ],
        therefore: r`\(D(s)=${polyTex(A.D)}\), and \(dK/ds=0\) becomes \(${polyTex(A.dD)}=0\).`,
      }),
    },
    {
      id: 'break', title: 'Breakaway point and its K',
      do: 'Where on the real-axis segment do the two branches meet and leave the axis, and what is K there?',
      formula: { name: 'Which roots count', tex: r`\begin{gathered}\text{keep the roots of }\tfrac{dK}{ds}=0\text{ that lie }[[\text{on the locus}]]\\\text{where }K\text{ is }[[\text{real and positive}]]\end{gathered}`, wrong: [r`\text{off the locus}`, r`\text{complex}`, r`\text{negative}`] },
      derivation: (p, A) => r`<p class="lbl">two ways to the same point</p>
        <p><b>Graphical.</b> On the segment, \(K=|s|\,|s+${n(p.a)}|\,|s-s_1|\,|s-\bar s_1|\) (magnitude condition, no zeros). Measure it at two or three points:
        it is 0 at each end pole and peaks in between. The peak is the breakaway.</p>
        <p><b>Algebraic.</b> \(K=-D(s)\), so \(dK/ds=-D'(s)=0\). Keep the root on the segment; a complex root counts only if \(K=-D(s)\) there is real and positive.</p>`,
      fields: [
        Pt('sb', 'Breakaway', 'sp', (p, A) => [A.sb, 0], { tol: p => ({ r: 0.08 * p.a }), compare: 'x', constrain: () => ({ y: 0 }) }),
        F('Kb', 'K there', (p, A) => A.Kb, { tol: { rel: 0.03 }, graph: GRAPH.gain }),
      ],
      mistakes: [{ when: (v, p, A) => Math.abs(v.Kb + A.Kb) < 0.08 * A.Kb, say: r`\(K\) is a product of lengths, so it is positive. (Algebraically: \(K=-D(s)\), and \(D(s)\) is negative on the segment.)` }],
      hints: [
        p => r`Graphical: ruler from each pole to a trial point on the segment, multiply the four lengths. Try a few points between \(-${n(p.a)}\) and \(0\): the biggest product is near the breakaway.`,
        (p, A) => r`Algebraic: \(D'(s)\) changes sign across the root. \(D'(-${n(p.a / 2)})=${n(polyval(A.dD, -p.a / 2), 3)}\) and \(D'(0)=${n(A.dD[3])}\).`,
      ],
      working: (p, A) => {
        const d0 = -A.sb, da = A.sb + p.a, dc2 = (A.sb + A.m) ** 2 + A.k * A.k;
        return W({
          given: r`\(D'(s)=${polyTex(A.dD)}\); segment \(-${n(p.a)}\lt s\lt0\); poles \(0,\ -${n(p.a)},\ -${n(A.m)}\pm j${n(A.k)}\)`,
          need: r`the breakaway point \(s_b\) and \(K\) there`,
          formulas: [r`breakaway: \(D'(s)=0\), keep the root on the locus`, r`magnitude condition: \(K=\dfrac{\prod|s-p_i|}{\prod|s-z_j|}\)`],
          work: [
            r`roots of \(D'(s)=0\): \(${roots(A.dD).map(cTex).join(',\\ ')}\)`,
            ...A.cands.map(q => r`at \(${cTex(q.s)}\): \(K=-D=${cTex(q.K)}\), not real: not on the locus`),
            r`\(s_b=${n(A.sb)}\) lies in \((-${n(p.a)},\ 0)\): on the locus`,
            r`\(|s_b|=${n(d0)}\), \(\ |s_b+${n(p.a)}|=${n(da)}\)`,
            r`\(|s_b-s_1|^2=(${n(A.sb)}+${n(A.m)})^2+${n(A.k)}^2=${n(dc2)}\)`,
            r`\(K=${n(d0)}\times${n(da)}\times${n(dc2)}=${n(A.Kb)}\)`,
          ],
          therefore: r`The branches break away at \(s_b=${n(A.sb)}\) with \(K=${n(A.Kb)}\).`,
        });
      },
      draws: 'The breakaway point is marked with its K.',
    },
    {
      id: 'depAngles', title: 'Angles to the upper complex pole',
      do: (p, A) => r`What angle does the vector from each of the other three poles to the upper complex pole \(s_1=-${n(A.m)}+j${n(A.k)}\) make?`,
      formula: { name: 'Angle of a vector', tex: r`\angle(s_1-p)=\tan^{-1}\dfrac{[[\operatorname{Im}(s_1-p)]]}{[[\operatorname{Re}(s_1-p)]]}`, wrong: ['|s_1-p|', r`\operatorname{Re}(p)`, r`\operatorname{Im}(s_1)`] },
      fields: [
        F('ang0', 'from the pole at 0', (p, A) => A.ang0, { unit: '°', tol: { abs: 0.6 }, graph: GRAPH.angle, mod: 360 }),
        F('anga', p => `from the pole at −${nt(p.a)}`, (p, A) => A.anga, { unit: '°', tol: { abs: 0.6 }, graph: GRAPH.angle, mod: 360 }),
        F('angc', 'from the conjugate pole', () => 90, { unit: '°', tol: { abs: 0.6 }, graph: GRAPH.angle, mod: 360 }),
      ],
      hints: ['Angles are measured counter-clockwise from the +real direction. A vector pointing up and to the left is between 90° and 180°.', 'The conjugate pole is straight below.'],
      working: (p, A) => W({
        given: r`\(s_1=-${n(A.m)}+j${n(A.k)}\); other poles \(0,\ -${n(p.a)},\ -${n(A.m)}-j${n(A.k)}\)`,
        need: r`the angle of the vector from each other pole to \(s_1\)`,
        formulas: r`angle of a vector: \(\angle(s_1-p)=\tan^{-1}\dfrac{\operatorname{Im}}{\operatorname{Re}}\), quadrant by the signs`,
        work: [
          r`from \(0\): \(s_1-0=(${n(-A.m)},\ ${n(A.k)})\)`, angTex(-A.m, A.k, A.ang0),
          r`from \(-${n(p.a)}\): \(s_1+${n(p.a)}=(${n(p.a - A.m)},\ ${n(A.k)})\)`, angTex(p.a - A.m, A.k, A.anga),
          r`from \(\bar s_1\): \(s_1-\bar s_1=(0,\ ${n(2 * A.k)})\)`, angTex(0, 2 * A.k, 90),
        ],
        therefore: r`The angles are \(${n(A.ang0)}^\circ\) (from 0), \(${n(A.anga)}^\circ\) (from \(-${n(p.a)}\)) and \(90^\circ\) (from the conjugate).`,
      }),
      draws: 'The three vectors and their angles are drawn.',
    },
    {
      id: 'dep', title: 'Angle of departure',
      do: 'In which direction does the locus leave the upper complex pole?',
      formula: { name: 'Angle of departure', tex: r`\begin{gathered}\theta_d=[[180^\circ]]-\sum\angle(\text{from the other }[[\text{poles}]])\\+\sum\angle(\text{from the }[[\text{zeros}]])\end{gathered}`, wrong: [r`360^\circ`, r`90^\circ`, r`\text{asymptotes}`] },
      derivation: r`Take a test point a hair away from the complex pole. The angle condition must hold there. Every other pole and zero sees it at (almost) the angle to the pole itself; the only unknown is the angle from the pole to the test point, which is \(\theta_d\).`,
      fields: [Dir('dep', 'Aim the departure arrow', 'sp', (p, A) => [-A.m, A.k], (p, A) => A.dep, { tol: { abs: 3 } })],
      mistakes: [{ when: (v, p, A) => Math.abs(((v.dep + A.dep) % 360 + 540) % 360 - 180) < 4 && Math.abs(A.dep) > 5, say: 'That is the mirror image: the lower pole leaves that way. The upper pole leaves at the opposite sign.' }],
      hints: [r`Angle condition at a point just next to the pole: the three angles you measured, plus the unknown one, must give \(180^\circ\).`],
      working: (p, A) => {
        const raw = 180 - A.ang0 - A.anga - 90;
        return W({
          given: r`angles to \(s_1\): \(${n(A.ang0)}^\circ\), \(${n(A.anga)}^\circ\), \(90^\circ\); no zeros`,
          need: r`the departure angle \(\theta_d\) from \(s_1\)`,
          formulas: r`departure: \(\theta_d=180^\circ-\sum\angle(\text{poles})+\sum\angle(\text{zeros})\)`,
          work: [
            r`\(\theta_d=180^\circ-${n(A.ang0)}^\circ-${n(A.anga)}^\circ-90^\circ+0\)`,
            Math.abs(raw - A.dep) > 0.01 ? r`\(\phantom{\theta_d}=${n(raw)}^\circ\equiv${n(A.dep)}^\circ\)` : r`\(\phantom{\theta_d}=${n(A.dep)}^\circ\)`,
            r`construct: an arrow at \(s_1\), \(${n(A.dep)}^\circ\) from the \(+\)real direction`,
          ],
          therefore: r`The locus leaves the upper complex pole at \(\theta_d=${n(A.dep)}^\circ\) (the lower one at \(${n(-A.dep)}^\circ\)).`,
        });
      },
      draws: 'Departure arrows are drawn on both complex poles.',
    },
    {
      id: 'cross', title: 'jω crossing by Routh',
      do: (p, A) => r`For which \(K\), and at what frequency, does the locus cross the \(j\omega\) axis? The characteristic equation is \(${polyTex(A.D)}+K=0\).`,
      formula: { name: 'jω crossing by Routh', tex: r`\begin{gathered}\text{set the }[[s^1]]\text{ row to zero to get }K\\\text{then solve the }[[s^2]]\text{ row: }\ b_1s^2+K=0\end{gathered}`, wrong: ['s^0', 's^3', 's^4'] },
      fields: [
        F('b1', r`\(s^2\) row, first entry \(b_1\)`, (p, A) => A.b1),
        F('Kc', 'K at the crossing', (p, A) => A.Kc), F('wc', r`\(\omega\)`, (p, A) => A.wc, { unit: 'rad/s' }),
      ],
      hints: [
        (p, A) => r`Rows: \(s^4:\ 1,\ ${n(A.D[2])},\ K\) and \(s^3:\ ${n(A.D[1])},\ ${n(A.D[3])}\).`,
        r`\(s^1\) entry: \(\dfrac{b_1\cdot a_3-a_1K}{b_1}\), with \(a_1\), \(a_3\) from the \(s^3\) row.`,
      ],
      working: (p, A) => W({
        given: [r`\(${polyTex(A.D)}+K=0\)`, r`\(a_0=1,\ a_1=${n(A.D[1])},\ a_2=${n(A.D[2])},\ a_3=${n(A.D[3])},\ a_4=K\)`],
        need: r`\(b_1\), the \(K\) at the \(j\omega\) crossing, and \(\omega\)`,
        formulas: [r`Routh: \(b_1=\dfrac{a_1a_2-a_0a_3}{a_1}\), \(\ b_2=\dfrac{a_1a_4-a_0\cdot0}{a_1}=K\)`, r`Routh: \(c_1=\dfrac{b_1a_3-a_1b_2}{b_1}\)`, r`crossing: \(c_1=0\), then \(b_1s^2+K=0\)`],
        work: [
          r`\(s^4:\ 1,\ ${n(A.D[2])},\ K\)`,
          r`\(s^3:\ ${n(A.D[1])},\ ${n(A.D[3])}\)`,
          r`\(b_1=\dfrac{${n(A.D[1])}\cdot${n(A.D[2])}-1\cdot${n(A.D[3])}}{${n(A.D[1])}}=${n(A.b1)}\)`,
          r`\(s^2:\ ${n(A.b1)},\ K\)`,
          r`\(c_1=\dfrac{${n(A.b1)}\cdot${n(A.D[3])}-${n(A.D[1])}K}{${n(A.b1)}}=0\)`,
          r`\(K=\dfrac{${n(A.b1)}\cdot${n(A.D[3])}}{${n(A.D[1])}}=${n(A.Kc)}\)`,
          r`\(${n(A.b1)}s^2+${n(A.Kc)}=0\Rightarrow\omega=\sqrt{\dfrac{${n(A.Kc)}}{${n(A.b1)}}}=${n(A.wc)}\)`,
        ],
        therefore: r`\(b_1=${n(A.b1)}\); the locus crosses the \(j\omega\) axis at \(\pm j${n(A.wc)}\) rad/s when \(K=${n(A.Kc)}\).`,
      }),
      draws: 'The jω crossing is marked.',
    },
    {
      id: 'sketch', title: 'Sketch the whole locus',
      do: 'Sketch every branch of the root locus, both halves, as you would on the exam.',
      formula: { name: 'Where branches start and end', tex: r`\begin{gathered}\text{each branch starts at an open-loop }[[\text{pole}]]\ (K=0)\\\text{and ends at a }[[\text{zero}]]\text{ or along an asymptote }(K\to\infty)\end{gathered}`, wrong: [r`\text{centroid}`, r`\text{breakaway}`, r`\text{origin}`] },
      derivation: r`Everything you found is a constraint on the drawing: which part of the real axis, where the asymptotes meet and point, where two branches leave the axis, which way the complex poles set off, and where the locus crosses into the right half plane. A sketch that respects all of them is what the exam marks.`,
      fields: [Sketch('locus', 'Draw the locus (hold the button down)', 'sp', p => branches(p), VIEW)],
      hints: [
        'Four poles, no zeros: four branches, all ending along the asymptotes. Two start on the real axis and meet at the breakaway; the other two start at the complex poles.',
        (p, A) => (A.pairCrosses
          ? r`The branches from the complex poles are the ones that cross the \(j\omega\) axis at \(\pm j${n(A.wc)}\) onto the \(\pm45^\circ\) asymptotes; the pair from the breakaway bends left onto \(\pm135^\circ\).`
          : r`The branches from the breakaway climb toward the complex poles, then bend right across the \(j\omega\) axis at \(\pm j${n(A.wc)}\) onto the \(\pm45^\circ\) asymptotes. The branches from the complex poles come down to meet them, then bend left onto \(\pm135^\circ\). The two never touch.`),
        'In Learn mode the hover readout shows ∠G under the cursor: it says "on the locus" when you are on it.',
      ],
      working: (p, A) => W({
        given: r`poles \(0,\ -${n(p.a)},\ -${n(A.m)}\pm j${n(A.k)}\); the facts found above`,
        need: 'the whole locus, both halves',
        formulas: r`each branch starts at a pole (\(K=0\)) and ends at a zero or along an asymptote (\(K\to\infty\)); symmetric about the real axis`,
        work: [
          r`real axis: from \(0\) and from \(-${n(p.a)}\) toward each other`,
          r`break away at \(s_b=${n(A.sb)}\) (\(K=${n(A.Kb)}\)), one up, one down`,
          r`from \(-${n(A.m)}\pm j${n(A.k)}\): leave at \(\pm${n(Math.abs(A.dep))}^\circ\)`,
          r`asymptotes from \(\sigma_a=${n(A.sigma)}\) at \(\pm45^\circ\) and \(\pm135^\circ\)`,
          A.pairCrosses
            ? r`the pair from the complex poles crosses at \(\pm j${n(A.wc)}\) (\(K=${n(A.Kc)}\)) onto \(\pm45^\circ\); the breakaway pair bends onto \(\pm135^\circ\)`
            : r`the breakaway pair crosses at \(\pm j${n(A.wc)}\) (\(K=${n(A.Kc)}\)) onto \(\pm45^\circ\); the complex-pole pair bends onto \(\pm135^\circ\)`,
        ],
        therefore: r`Four branches, symmetric about the real axis: they break away at \(${n(A.sb)}\), leave the complex poles at \(\pm${n(Math.abs(A.dep))}^\circ\), cross the \(j\omega\) axis at \(\pm j${n(A.wc)}\) (\(K=${n(A.Kc)}\)), and end along the four asymptotes.`,
      }),
      draws: 'The true locus is laid over your sketch.',
    },
  ],

  plots: [
    {
      id: 'sp', title: 'Your sketch on the s-plane', h: 540, measure: true, hover: 's',
      loop: ({ p }) => ({ poles: polesOf(p), zeros: [], k: 1 }), gauges: { after: 'cross' },
      legend: [['--b', 'open-loop poles'], ['--a', 'your facts and sketch'], ['--locus', 'true locus (at the end)'], ['--d', 'closed-loop poles']],
      draw(cv, { p, A, v, done, fin, answer }) {
        const vw = VIEW(p), f = frame(cv, vw.x, vw.y, { xl: 'σ', equal: true });
        if (!done('poles')) { note(f, 'Find the poles to start the sketch.'); return f; }
        if (fin) {
          const mine = answer('locus');
          (Array.isArray(mine) ? mine : []).forEach(s => line(f, s.map(q => q[0]), s.map(q => q[1]), css('--a'), 2.5));
          drawBranches(f, branches(p), css('--locus'), 3);
        }
        if (done('real')) line(f, [-p.a, 0], [0, 0], css('--a'), 4);
        if (done('angles')) [45, 135, -45, -135].forEach(th => line(f, [A.sigma, A.sigma + 30 * Math.cos(rad(th))], [0, 30 * Math.sin(rad(th))], css('--a'), 1.2, [6, 4]));
        if (done('centroid')) { mark(f, A.sigma, 0, 'sq', css('--a'), 5); text(f, A.sigma, 0, `σa = ${nt(A.sigma, 3)}`, css('--a'), -8, 30, 'right'); }
        if (done('depAngles')) {
          // Labels halfway up each ray, clear of the crowded real axis.
          [[0, A.ang0], [-p.a, A.anga]].forEach(([x, an]) => {
            line(f, [x, -A.m], [0, A.k], css('--muted'), 1, [3, 3]);
            const right = x > -A.m;
            text(f, (x - A.m) / 2, A.k / 2, `${nt(an, 3)}°`, css('--muted'), right ? 8 : -8, 4, right ? 'left' : 'right');
          });
          line(f, [-A.m, -A.m], [-A.k, A.k], css('--muted'), 1, [3, 3]);
        }
        if (done('dep')) [1, -1].forEach(sg => arrow(f, -A.m, sg * A.k, -A.m + 0.9 * Math.cos(rad(A.dep)), sg * (A.k + 0.9 * Math.sin(rad(A.dep))), css('--a'), 2.5));
        polesOf(p).forEach(q => mark(f, q[0], q[1], 'x', css('--b')));
        if (done('break')) { mark(f, A.sb, 0, 'dot', css('--a'), 6); text(f, A.sb, 0, `K = ${nt(A.Kb, 3)}`, css('--a'), 0, -13, 'center'); }
        if (done('cross')) { [1, -1].forEach(sg => mark(f, 0, sg * A.wc, 'target', css('--target'))); text(f, 0, A.wc, `K = ${nt(A.Kc)}`, css('--target'), 14, 4); }
        if (fin) roots(padd(A.D, [v.K])).forEach(q => mark(f, q[0], q[1], 'dot', css('--d'), 6));
        return f;
      },
    },
    {
      id: 'step', title: 'Closed-loop step response at the slider K', h: 200,
      draw(cv, { A, v, fin }) {
        const s = sim([v.K], padd(A.D, [v.K]), () => 1, 60, 6000);
        const f = timePlot(cv, s.T, fin ? [{ y: s.T.map(() => 1), col: css('--axis'), w: 1, dash: [4, 4] }, { y: s.Y, col: css('--a') }] : [], { hi: 1.6, clamp: [-1.5, 3.5] });
        if (!fin) note(f, 'Finish the sketch to drive the loop with K.');
        return f;
      },
    },
  ],

  controls: [{ id: 'K', label: 'K', min: 0.01, max: (p, A) => 1.5 * A.Kc, step: (p, A) => A.Kc / 300, init: (p, A) => A.Kc / 4 }],
  readout: ({ A, v }) => {
    const rs = roots(padd(A.D, [v.K]));
    return `K = ${nt(v.K)}   breakaway K = ${nt(A.Kb, 3)}   crossing K = ${nt(A.Kc)}\npoles: ${polesText(rs)}\n${stability(rs)}`;
  },
  controlsNote: 'Watch the two pairs approach each other near the complex poles and turn away without touching: one pair heads for the jω axis along ±45°, the other off to the left along ±135°.',

  remember: [
    r`Order of work: poles and zeros, real-axis segments, asymptotes (centroid and angles), breakaway, departure angle, \(j\omega\) crossing, sketch.`,
    r`Real axis: on the locus where the count of real poles and zeros to the right is odd.`,
    r`Asymptotes: \(\sigma_a=\dfrac{\sum\text{poles}-\sum\text{zeros}}{n-m}\), angles \(\dfrac{(2k+1)180^\circ}{n-m}\).`,
    r`Breakaway: \(dK/ds=0\) with \(K=-D/N\). A root counts only if \(K\) there is real and positive.`,
    r`Departure from a complex pole: \(180^\circ-\sum\)(angles from the other poles) \(+\sum\)(angles from the zeros).`,
    r`\(j\omega\) crossing: Routh. Zero the \(s^1\) row for \(K\), then the \(s^2\) row gives \(\omega\).`,
  ],
};
