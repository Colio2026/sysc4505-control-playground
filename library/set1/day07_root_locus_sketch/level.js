// Day 7: root locus sketch for K / (s (s+a) (s^2 + 2ms + m^2+k^2)). Centroid, asymptotes, breakaway, departure, jw crossing.
import {
  F, Grid, Pt, Dir, Segs, Sketch, GRAPH, n, nt, dg, pick, C, pmul, padd, pderiv, polyval, roots, sim, memo, deg, rad, polyTex,
  centroid, asymptoteAngles, breakPoints, angleFrom, departureAngle, locusBranches,
  frame, line, text, note, mark, arrow, css, timePlot, drawBranches, W,
} from '../../../playground/kit.js';

const r = String.raw;
// Angle of the vector (x, y), y > 0, as a worked line (quadrant handled).
const angTex = (x, y, a) => (Math.abs(x) < 1e-9 ? r`\((0,\ ${n(y)})\) points straight up: \(${n(a)}^\circ\)`
  : x > 0 ? r`\(\tan^{-1}\dfrac{${n(y)}}{${n(x)}}=${n(a)}^\circ\)`
    : r`\(180^\circ-\tan^{-1}\dfrac{${n(y)}}{${n(-x)}}=${n(a)}^\circ\)`);
const cTex = q => (Math.abs(q[1]) < 1e-9 ? n(q[0]) : `${n(q[0])}${q[1] < 0 ? '-' : '+'}j${n(Math.abs(q[1]))}`);
const quad = p => [1, 2 * p.m, p.m * p.m + p.k * p.k];
const den = p => pmul(pmul([1, 0], [1, p.a]), quad(p));
const polesOf = p => [C(0), C(-p.a), C(-p.m, p.k), C(-p.m, -p.k)];
const Gtex = p => r`\dfrac{K}{s(s+${p.a})(s^2+${2 * p.m}s+${p.m * p.m + p.k * p.k})}`;
const branches = p => memo(`d7${p.a},${p.m},${p.k}`, () => locusBranches([1], den(p), 1e-2, 3e3, 500));
// The s-plane window: the plot shows it and the sketch is graded inside it.
const VIEW = p => ({ x: [-Math.max(p.a, p.m) - 2.6, 2], y: [-p.k - 1.4, p.k + 1.4] });

function solve(p) {
  const D = den(p), poles = polesOf(p), dD = pderiv(D);
  const bps = breakPoints([1], D).filter(b => b.s > -p.a && b.s < 0);
  const top = poles[2], b1 = (D[1] * D[2] - D[3]) / D[1];
  return {
    D, dD, nm: 4, sigma: centroid(poles, []), ang1: 45, ang2: 135, nBreak: bps.length,
    sb: bps.length ? bps[0].s : NaN, Kb: bps.length ? bps[0].K : NaN,
    ang0: angleFrom(poles[0], top), anga: angleFrom(poles[1], top), angc: 90, dep: departureAngle(poles, [], 2),
    b1, Kc: b1 * D[3] / D[1], wc: Math.sqrt(D[3] / D[1]),
  };
}

export default {
  id: 'day07',
  title: 'Root locus sketch',
  source: 'Assignment 3, Q5',
  tagline: 'Six facts pin down the whole picture. Each one you compute draws its piece; at the end the true locus is laid over your sketch.',
  params: {
    pdf: { a: 2, m: 2, k: 2 },
    remix: rng => {
      const p = { a: pick(rng, [1, 2, 3, 4]), m: pick(rng, [1, 2, 3]), k: pick(rng, [1, 2, 3]) };
      const A = solve(p);
      return A.nBreak === 1 && A.b1 > 0.2 && Math.abs(A.dep) > 5 && Math.abs(A.dep) < 175 ? p : null;
    },
  },
  key: { sigma: -1.5, ang1: 45, ang2: 135, sb: -0.788, Kb: 5.22, dep: -135, wc: 1.633, Kc: 35.56 },
  solve,

  problem: p => dg.loop({ blocks: ['K', { n: '1', d: `s(s+${p.a})(s²+${2 * p.m}s+${p.m * p.m + p.k * p.k})` }] })
    + r`<p>Sketch the root locus. Find <b>(a)</b> the centroid and angles of the asymptotes, <b>(b)</b> the breakaway point on the real axis and its \(K\),
      <b>(c)</b> the angle of departure from the upper complex pole, <b>(d)</b> the \(j\omega\)-axis crossing frequency and \(K\) (use Routh).</p>`,

  intro: r`The root locus shows where the closed-loop poles go for <i>every</i> gain \(K\), in one picture.
    With it you choose \(K\) by eye, see the gain where the loop goes unstable, and see when gain alone cannot reach the poles you want (that is Day 9's problem).
    On the exam you sketch it from a handful of rules, without solving a single polynomial. Each fact you find here pins down one piece of the picture.`,
  insights: {
    poles: r`Four branches start here, one at each pole (\(K=0\)). With no zeros to end on, all four run off to infinity along asymptotes.`,
    real: (p, A) => r`The stretch from \(-${p.a}\) to 0 is on the locus: for small \(K\) the two slow closed-loop poles are real, so the response has no overshoot at low gain.`,
    centroid: (p, A) => r`All four asymptotes radiate from \(\sigma_a=${n(A.sigma)}\): far from the poles, the locus looks like four straight lines from this point.`,
    angles: r`Two asymptotes climb at \(\pm45^\circ\) into the right half-plane: <b>at high enough gain this loop must go unstable.</b> The \(\pm135^\circ\) pair leads the other two poles safely away to the left.`,
    dK: r`The roots of this polynomial are the candidate breakaway points. Only the one lying on the real-axis segment is a real breakaway.`,
    break: (p, A) => r`Up to \(K=${n(A.Kb)}\) the dominant poles are real: no overshoot. Above it they become a complex pair: a faster response, paid for with overshoot. This \(K\) is the critically damped design.`,
    depAngles: r`These are the protractor readings of the angle condition: together they decide which way the complex poles set off.`,
    dep: (p, A) => r`The complex poles leave at \(${n(A.dep)}^\circ\): ${Math.cos(A.dep * Math.PI / 180) < 0 ? 'heading left, away from the \\(j\\omega\\) axis, so this pair stays well damped while the other pair goes unstable' : 'heading right, toward the \\(j\\omega\\) axis: this pair is the one to watch for instability'}.`,
    cross: (p, A) => r`Above \(K=${n(A.Kc)}\) the closed loop oscillates at ${n(A.wc)} rad/s and then diverges. So the useful range is clear: between \(K=${n(A.Kb)}\) (critically damped) and \(K=${n(A.Kc)}\) (unstable), trading speed for overshoot.`,
    sketch: r`With the sketch in hand you can pick any point on it and read off the gain that puts a pole there (Day 8), or see at a glance that no gain can reach the pole you want (Day 9).`,
  },

  steps: [
    {
      id: 'poles', title: 'Mark the open-loop poles',
      do: p => r`\(G(s)=${Gtex(p)}\) has no zeros. Find its poles (solve the quadratic) and count \(n-m\).`,
      formula: { name: 'Branches and asymptotes', tex: r`\begin{gathered}\text{branches}=[[n]]\ (\text{number of poles})\\\text{asymptotes}=[[n-m]]\end{gathered}`, wrong: ['m', 'n+m', '2n'] },
      derivation: r`The locus starts on the open-loop poles at \(K=0\) and ends on the open-loop zeros as \(K\to\infty\). With \(m\) zeros, the other \(n-m\) branches run off to infinity along straight asymptotes.`,
      fields: [
        F('pr', 'real pole (not the origin) at s =', p => -p.a),
        F('pre', 'complex pair: Re', p => -p.m), F('pim', '|Im|', p => p.k),
        F('nm', r`\(n-m\)`, () => 4, { tol: { abs: 0.01, rel: 0 } }),
      ],
      hints: [r`Quadratic formula: \(s=\dfrac{-b\pm\sqrt{b^2-4c}}{2}\).`, 'Four poles, no zeros.'],
      working: p => W({
        given: r`\(G(s)=${Gtex(p)}\), numerator 1 (no zeros)`,
        need: r`the open-loop poles and \(n-m\)`,
        formulas: r`\(s^2+bs+c=0\Rightarrow s=\dfrac{-b\pm\sqrt{b^2-4c}}{2}\)`,
        work: [
          r`\(s=0\) and \(s+${p.a}=0\Rightarrow s=-${p.a}\)`,
          r`\(s=\dfrac{-${2 * p.m}\pm\sqrt{${2 * p.m}^2-4(${p.m * p.m + p.k * p.k})}}{2}\)`,
          r`\(\phantom{s}=\dfrac{-${2 * p.m}\pm\sqrt{${-4 * p.k * p.k}}}{2}=\dfrac{-${2 * p.m}\pm j${2 * p.k}}{2}=-${p.m}\pm j${p.k}\)`,
          r`\(n=4,\ m=0\Rightarrow n-m=4-0=4\)`,
        ],
        therefore: r`The poles are \(s=0,\ -${p.a},\ -${p.m}\pm j${p.k}\); \(n-m=4\), so four branches all run off along four asymptotes.`,
      }),
      draws: 'The four open-loop poles are on the s-plane.',
    },
    {
      id: 'real', title: 'Real-axis part of the locus',
      do: 'Click each stretch of the real axis that is on the locus to switch it on (click again to switch it off). The real poles cut the axis into stretches.',
      formula: { name: 'Real-axis rule', tex: r`\begin{gathered}\text{on the locus if the number of real poles}\\\text{and zeros to the }[[\text{right}]]\text{ is }[[\text{odd}]]\end{gathered}`, wrong: [r`\text{left}`, r`\text{even}`, r`\text{zero}`] },
      derivation: r`A complex pair contributes angles that cancel for any point on the real axis, so only real poles and zeros count. Each one to the right of the test point adds \(180^\circ\); an odd number gives the \(\pm180^\circ\) the angle condition needs.`,
      fields: [Segs('seg', 'Toggle the stretches', 'sp', p => [-p.a, 0], () => [false, true, false])],
      mistakes: [{ when: v => v.seg[0] && !v.seg[1], say: 'Left of both real poles there are two poles to the right: an even count. That stretch is not on the locus.' }],
      hints: ['Stand on the real axis and count real poles to your right. The complex pair does not count.', 'Between the two real poles there is exactly one to the right.'],
      working: p => W({
        given: r`real poles at \(0\) and \(-${p.a}\); the pair \(-${p.m}\pm j${p.k}\) is off the axis; no zeros`,
        need: 'the stretches of the real axis that are on the locus',
        formulas: 'on the locus where the count of real poles and zeros to the right is odd',
        work: [
          r`right of \(0\): 0 to the right (even): off`,
          r`\(-${p.a}\lt s\lt0\): 1 to the right (the pole at 0, odd): on`,
          r`left of \(-${p.a}\): 2 to the right (even): off`,
        ],
        therefore: r`Only the stretch from \(s=-${p.a}\) to \(s=0\) is on the locus.`,
      }),
      draws: 'The real-axis segment is drawn.',
    },
    {
      id: 'centroid', title: '(a) Centroid of the asymptotes',
      do: 'Find where the asymptotes meet on the real axis.',
      formula: { name: 'Centroid of the asymptotes', tex: r`\sigma_a=\dfrac{\sum[[\text{poles}]]-\sum[[\text{zeros}]]}{[[n-m]]}`, wrong: ['n+m', 'n', r`\text{gains}`] },
      fields: [F('sigma', r`\(\sigma_a\)`, (p, A) => A.sigma)],
      mistakes: [
        { when: (v, p) => Math.abs(v.sigma - (-p.a - p.m) / 4) < 1e-3, say: 'Both complex poles count: their real part goes in twice. The imaginary parts cancel.' },
        { when: (v, p) => Math.abs(v.sigma - (-p.a - 2 * p.m) / 3) < 1e-3, say: r`Divide by \(n-m=4\). The pole at the origin still counts as a pole.` },
      ],
      hints: ['Add the real parts of all four poles. Imaginary parts cancel in pairs.', p => r`\(\sigma_a=\dfrac{0-${p.a}-${p.m}-${p.m}}{4}\)`],
      working: (p, A) => W({
        given: r`poles \(0,\ -${p.a},\ -${p.m}\pm j${p.k}\); no zeros; \(n-m=4\)`,
        need: r`the centroid \(\sigma_a\)`,
        formulas: r`\(\sigma_a=\dfrac{\sum\text{poles}-\sum\text{zeros}}{n-m}\) (real parts; the \(\pm j\) parts cancel)`,
        work: [
          r`\(\sum\text{poles}=0+(-${p.a})+(-${p.m})+(-${p.m})=${-p.a - 2 * p.m}\)`,
          r`\(\sigma_a=\dfrac{${-p.a - 2 * p.m}-0}{4-0}=${n(A.sigma)}\)`,
        ],
        therefore: r`The asymptotes meet the real axis at \(\sigma_a=${n(A.sigma)}\).`,
      }),
      draws: 'The centroid is marked.',
    },
    {
      id: 'angles', title: '(a) Angles of the asymptotes',
      do: r`Find the asymptote angles. Give the two positive ones; the other two are their mirror images.`,
      formula: { name: 'Asymptote angles', tex: r`\theta_k=\dfrac{(2k+1)\,[[180^\circ]]}{[[n-m]]},\qquad k=0,1,2,\dots`, wrong: [r`360^\circ`, r`90^\circ`, 'n'] },
      fields: [F('ang1', 'smaller', () => 45, { unit: '°', tol: { abs: 0.5 } }), F('ang2', 'larger', () => 135, { unit: '°', tol: { abs: 0.5 } })],
      unordered: [['ang1', 'ang2']],
      hints: [r`\(k=0\): \(180^\circ/4\). \(k=1\): \(3\cdot180^\circ/4\).`],
      working: () => W({
        given: r`\(n-m=4\)`,
        need: 'the asymptote angles (the two positive ones)',
        formulas: r`\(\theta_k=\dfrac{(2k+1)\,180^\circ}{n-m},\ k=0,1,2,3\)`,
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
      id: 'dK', title: '(b) Set up dK/ds = 0',
      do: p => r`On the locus \(K=-D(s)\) because \(N(s)=1\). Expand \(D(s)=s(s+${p.a})(s^2+${2 * p.m}s+${p.m * p.m + p.k * p.k})\) and differentiate.`,
      formula: { name: 'Breakaway condition', tex: r`\dfrac{dK}{ds}=[[0]],\qquad K=-\dfrac{[[D(s)]]}{[[N(s)]]}`, wrong: ['1', r`\infty`, 'G(s)'] },
      derivation: r`On the real-axis segment, \(K\) starts at 0 on one pole, rises, and falls back to 0 on the other. Where it peaks, two poles meet and must leave the axis. A peak of \(K(s)\) is where \(dK/ds=0\).`,
      fields: [
        Grid(r`\(D(s)\)`, 5, [{ given: '1' }, F('d3', '', (p, A) => A.D[1]), F('d2', '', (p, A) => A.D[2]), F('d1', '', (p, A) => A.D[3]), { given: '0' }], { heads: ['s⁴', 's³', 's²', 's¹', 's⁰'], short: 'D' }),
        Grid(r`\(D'(s)\)`, 4, [F('e3', '', (p, A) => A.dD[0]), F('e2', '', (p, A) => A.dD[1]), F('e1', '', (p, A) => A.dD[2]), F('e0', '', (p, A) => A.dD[3])], { heads: ['s³', 's²', 's¹', 's⁰'], short: "D'" }),
      ],
      hints: [p => r`First \(s(s+${p.a})=s^2+${p.a}s\), then multiply by the quadratic.`, 'Differentiate term by term: the power comes down and drops by one.'],
      working: (p, A) => W({
        given: r`\(N(s)=1\), \(D(s)=s(s+${p.a})(s^2+${2 * p.m}s+${p.m * p.m + p.k * p.k})\)`,
        need: r`\(D(s)\) expanded and \(D'(s)\)`,
        formulas: [r`\(K=-\dfrac{D(s)}{N(s)}=-D(s)\), \(\ \dfrac{dK}{ds}=-D'(s)=0\)`, r`\(\dfrac{d}{ds}s^k=ks^{k-1}\)`],
        work: [
          r`\(s(s+${p.a})=s^2+${p.a}s\)`,
          r`\(s^3:\ ${2 * p.m}+${p.a}=${A.D[1]}\)`,
          r`\(s^2:\ ${p.m * p.m + p.k * p.k}+${p.a}\cdot${2 * p.m}=${A.D[2]}\)`,
          r`\(s^1:\ ${p.a}\cdot${p.m * p.m + p.k * p.k}=${A.D[3]}\)`,
          r`\(D(s)=${polyTex(A.D)}\)`,
          r`\(D'(s)=4s^3+3(${A.D[1]})s^2+2(${A.D[2]})s+${A.D[3]}\)`,
          r`\(\phantom{D'(s)}=${polyTex(A.dD)}\)`,
        ],
        therefore: r`\(D(s)=${polyTex(A.D)}\) and \(\dfrac{dK}{ds}=0\) becomes \(${polyTex(A.dD)}=0\).`,
      }),
    },
    {
      id: 'break', title: '(b) Breakaway point and its K',
      do: (p, A) => r`Find the point on the real-axis segment where \(K\) peaks: that is where the two branches meet and leave the axis.
        <b>Click it on the s-plane</b> (it slides along the real axis), then give \(K\) there. Either solve \(${polyTex(A.dD)}=0\), or measure:
        \(K=\) product of the distances from the four poles, read with the ruler.`,
      formula: { name: 'Which roots count', tex: r`\begin{gathered}\text{keep the roots of }\tfrac{dK}{ds}=0\text{ that lie }[[\text{on the locus}]]\\\text{where }K\text{ is }[[\text{real and positive}]]\end{gathered}`, wrong: [r`\text{off the locus}`, r`\text{complex}`, r`\text{negative}`] },
      derivation: (p, A) => r`<p class="lbl">two ways to the same point</p>
        <p><b>Graphical.</b> On the segment, \(K=|s|\,|s+${p.a}|\,|s-s_1|\,|s-\bar s_1|\) (magnitude condition, no zeros). Measure it at two or three points:
        it is 0 at each end pole and peaks in between. The peak is the breakaway. Graph-paper accuracy is enough.</p>
        <p><b>Algebraic</b> (Prof. Schwartz, notes p.42): \(K=-D(s)\), so \(dK/ds=-D'(s)=0\). Keep the root that lies on the segment.</p>`,
      fields: [
        Pt('sb', 'Breakaway', 'sp', (p, A) => [A.sb, 0], { tol: { r: 0.06 }, compare: 'x', constrain: () => ({ y: 0 }) }),
        F('Kb', 'K there', (p, A) => A.Kb, { tol: { rel: 0.03 }, graph: GRAPH.gain }),
      ],
      mistakes: [{ when: (v, p, A) => Math.abs(v.Kb + A.Kb) < 0.08 * A.Kb, say: r`\(K\) is a product of lengths, so it is positive. (Algebraically: \(K=-D(s)\), and \(D(s)\) is negative on the segment.)` }],
      hints: [
        p => r`Graphical: drag the ruler from each pole to a trial point on the segment and multiply the four lengths. Try \(s=-${n(p.a / 4)}\), \(-${n(p.a / 2)}\), \(-${n(3 * p.a / 4)}\): the biggest product is near the breakaway.`,
        (p, A) => r`Algebraic: \(D'\) changes sign across the root. \(D'(-${n(p.a / 2)})=${n(polyval(A.dD, -p.a / 2), 3)}\) and \(D'(0)=${n(A.dD[3])}\). Halve the interval until it settles.`,
      ],
      working: (p, A) => {
        const d0 = -A.sb, da = A.sb + p.a, dc2 = (A.sb + p.m) ** 2 + p.k * p.k;
        return W({
          given: r`\(D'(s)=${polyTex(A.dD)}\); locus segment \(-${p.a}\lt s\lt0\); poles \(0,\ -${p.a},\ s_1,\bar s_1=-${p.m}\pm j${p.k}\)`,
          need: r`the breakaway point \(s_b\) and \(K\) there`,
          formulas: [r`\(\dfrac{dK}{ds}=0\Rightarrow D'(s)=0\), keep the root on the locus`, r`magnitude condition: \(K=\dfrac{\prod|s-p_i|}{\prod|s-z_j|}\)`],
          work: [
            r`roots of \(D'(s)=0\): \(${roots(A.dD).map(cTex).join(',\\ ')}\)`,
            r`only \(s_b=${n(A.sb)}\) lies in \((-${p.a},\ 0)\)`,
            r`\(|s_b-0|=${n(d0)}\), \(\ |s_b+${p.a}|=${n(A.sb)}+${p.a}=${n(da)}\)`,
            r`\(|s_b-s_1|^2=(${n(A.sb)}+${p.m})^2+${p.k}^2=${n(dc2)}\)`,
            r`\(K=${n(d0)}\times${n(da)}\times${n(dc2)}=${n(A.Kb)}\)`,
          ],
          therefore: r`The branches break away at \(s_b=${n(A.sb)}\) with \(K=${n(A.Kb)}\): below that \(K\) the two poles are real, above it a complex pair.`,
        });
      },
      draws: 'The breakaway point is marked with its K.',
    },
    {
      id: 'depAngles', title: '(c) Angles to the complex pole',
      do: p => r`Measure the angle of the vector from each of the other three poles to the upper complex pole \(s=-${p.m}+j${p.k}\):
        drag the ruler from each pole to it (it reads the angle like a protractor), or calculate.`,
      formula: { name: 'Angle of a vector', tex: r`\angle(s_1-p)=\tan^{-1}\dfrac{[[\operatorname{Im}(s_1-p)]]}{[[\operatorname{Re}(s_1-p)]]}`, wrong: ['|s_1-p|', r`\operatorname{Re}(p)`, r`\operatorname{Im}(s_1)`] },
      fields: [
        F('ang0', 'from the pole at 0', (p, A) => A.ang0, { unit: '°', tol: { abs: 0.6 }, graph: GRAPH.angle, mod: 360 }),
        F('anga', p => `from the pole at −${p.a}`, (p, A) => A.anga, { unit: '°', tol: { abs: 0.6 }, graph: GRAPH.angle, mod: 360 }),
        F('angc', 'from the conjugate pole', () => 90, { unit: '°', tol: { abs: 0.6 }, graph: GRAPH.angle, mod: 360 }),
      ],
      hints: ['Angles are measured counter-clockwise from the +real direction. Watch the quadrant: a vector pointing up and left is between 90° and 180°.', 'The conjugate pole is straight below, so its vector points straight up.'],
      working: (p, A) => W({
        given: r`\(s_1=-${p.m}+j${p.k}\); other poles \(0,\ -${p.a},\ -${p.m}-j${p.k}\)`,
        need: r`the angle of the vector from each other pole to \(s_1\)`,
        formulas: r`\(\angle(s_1-p)=\tan^{-1}\dfrac{\operatorname{Im}(s_1-p)}{\operatorname{Re}(s_1-p)}\) (mind the quadrant)`,
        work: [
          r`from \(0\): \(s_1-0=(-${p.m},\ ${p.k})\)`, angTex(-p.m, p.k, A.ang0),
          r`from \(-${p.a}\): \(s_1+${p.a}=(${n(p.a - p.m)},\ ${p.k})\)`, angTex(p.a - p.m, p.k, A.anga),
          r`from \(\bar s_1\): \(s_1-\bar s_1=(0,\ ${2 * p.k})\)`, angTex(0, 2 * p.k, A.angc),
        ],
        therefore: r`The angles are \(${n(A.ang0)}^\circ\) (from 0), \(${n(A.anga)}^\circ\) (from \(-${p.a}\)) and \(90^\circ\) (from the conjugate pole).`,
      }),
      draws: 'The three vectors and their angles are drawn.',
    },
    {
      id: 'dep', title: '(c) Angle of departure',
      do: 'Combine them to get the direction in which the locus leaves the upper complex pole, then <b>drag the arrow</b> on the s-plane to point that way (the readout shows its angle).',
      formula: { name: 'Angle of departure', tex: r`\begin{gathered}\theta_d=[[180^\circ]]-\sum\angle(\text{from the other }[[\text{poles}]])\\+\sum\angle(\text{from the }[[\text{zeros}]])\end{gathered}`, wrong: [r`360^\circ`, r`90^\circ`, r`\text{asymptotes}`] },
      derivation: r`Take a test point a hair away from the complex pole. The angle condition must hold there. Every other pole and zero sees it at (almost) the angle to the pole itself; the only unknown is the angle from the pole to the test point, which is \(\theta_d\).`,
      fields: [Dir('dep', 'Departure arrow', 'sp', p => [-p.m, p.k], (p, A) => A.dep, { tol: { abs: 3 } })],
      mistakes: [{ when: (v, p, A) => Math.abs(((v.dep + A.dep) % 360 + 540) % 360 - 180) < 4 && Math.abs(A.dep) > 5, say: 'That is the mirror image: the lower pole leaves that way. The upper pole leaves at the opposite sign.' }],
      hints: [(p, A) => r`\(\theta_d=180^\circ-(${n(A.ang0)}^\circ+${n(A.anga)}^\circ+90^\circ)\)`],
      working: (p, A) => {
        const raw = 180 - A.ang0 - A.anga - 90;
        return W({
          given: r`angles to \(s_1=-${p.m}+j${p.k}\): \(${n(A.ang0)}^\circ\), \(${n(A.anga)}^\circ\), \(90^\circ\); no zeros`,
          need: r`the departure angle \(\theta_d\) from \(s_1\)`,
          formulas: r`\(\theta_d=180^\circ-\sum\angle(\text{poles})+\sum\angle(\text{zeros})\)`,
          work: [
            r`\(\theta_d=180^\circ-${n(A.ang0)}^\circ-${n(A.anga)}^\circ-90^\circ+0\)`,
            Math.abs(raw - A.dep) > 0.01 ? r`\(\phantom{\theta_d}=${n(raw)}^\circ\equiv${n(A.dep)}^\circ\)` : r`\(\phantom{\theta_d}=${n(A.dep)}^\circ\)`,
            r`construct: an arrow at \(s_1\) at \(${n(A.dep)}^\circ\) from the \(+\)real direction`,
          ],
          therefore: r`The locus leaves the upper complex pole at \(\theta_d=${n(A.dep)}^\circ\) (the lower pole at \(${n(-A.dep)}^\circ\), by symmetry).`,
        });
      },
      draws: 'Departure arrows are drawn on both complex poles.',
    },
    {
      id: 'cross', title: '(d) jω crossing by Routh',
      do: (p, A) => r`The characteristic equation is \(${polyTex(A.D)}+K=0\). Build the Routh array, find the \(K\) that zeroes the \(s^1\) row, then solve the \(s^2\) row.`,
      formula: { name: 'jω crossing by Routh', tex: r`\begin{gathered}\text{set the }[[s^1]]\text{ row to zero to get }K\\\text{then solve the }[[s^2]]\text{ row: }\ b_1s^2+K=0\end{gathered}`, wrong: ['s^0', 's^3', 's^4'] },
      fields: [
        F('b1', r`\(s^2\) row, first entry \(b_1\)`, (p, A) => A.b1),
        F('Kc', 'K at the crossing', (p, A) => A.Kc), F('wc', r`\(\omega\)`, (p, A) => A.wc, { unit: 'rad/s' }),
      ],
      hints: [
        (p, A) => r`Rows: \(s^4:\ 1,\ ${A.D[2]},\ K\) and \(s^3:\ ${A.D[1]},\ ${A.D[3]}\). Then \(b_1=\dfrac{${A.D[1]}\cdot${A.D[2]}-1\cdot${A.D[3]}}{${A.D[1]}}\).`,
        (p, A) => r`\(s^1\) entry: \(\dfrac{b_1\cdot${A.D[3]}-${A.D[1]}K}{b_1}=0\).`,
      ],
      working: (p, A) => W({
        given: r`\(${polyTex(A.D)}+K=0\)`,
        need: r`\(b_1\), the \(K\) at the \(j\omega\) crossing, and \(\omega\)`,
        formulas: [r`Routh: \(b_1=\dfrac{a_1a_2-a_0a_3}{a_1}\)`, r`crossing: \(s^1\) row \(=0\), then \(b_1s^2+K=0\)`],
        work: [
          r`\(s^4:\ 1,\ ${A.D[2]},\ K\); \(\ s^3:\ ${A.D[1]},\ ${A.D[3]}\)`,
          r`\(b_1=\dfrac{${A.D[1]}\cdot${A.D[2]}-1\cdot${A.D[3]}}{${A.D[1]}}=${n(A.b1)}\)`,
          r`\(s^1:\ \dfrac{${n(A.b1)}\cdot${A.D[3]}-${A.D[1]}K}{${n(A.b1)}}=0\)`,
          r`\(K=\dfrac{${n(A.b1)}\cdot${A.D[3]}}{${A.D[1]}}=${n(A.Kc)}\)`,
          r`\(${n(A.b1)}s^2+${n(A.Kc)}=0\Rightarrow\omega=\sqrt{\dfrac{${n(A.Kc)}}{${n(A.b1)}}}=${n(A.wc)}\)`,
        ],
        therefore: r`\(b_1=${n(A.b1)}\); the locus crosses the \(j\omega\) axis at \(\pm j${n(A.wc)}\) rad/s when \(K=${n(A.Kc)}\).`,
      }),
      draws: 'The jω crossing is marked.',
    },
    {
      id: 'sketch', title: 'Sketch the whole locus',
      do: r`Now draw it, as you would on the exam. Hold the mouse button down and trace every branch: from each pole, along the real axis, through the breakaway,
        out along the asymptotes, leaving the complex poles at the departure angle and crossing the \(j\omega\) axis where Routh said. Draw both halves (it is symmetric).`,
      formula: { name: 'Where branches start and end', tex: r`\begin{gathered}\text{each branch starts at an open-loop }[[\text{pole}]]\ (K=0)\\\text{and ends at a }[[\text{zero}]]\text{ or along an asymptote }(K\to\infty)\end{gathered}`, wrong: [r`\text{centroid}`, r`\text{breakaway}`, r`\text{origin}`] },
      derivation: r`Everything you found is a constraint on the drawing: which part of the real axis, where the asymptotes meet and point, where two branches leave the axis, which way the complex poles set off, and where the locus crosses into the right half-plane. A sketch that respects all of them is what the exam marks.`,
      fields: [Sketch('locus', 'Draw the locus', 'sp', p => branches(p), VIEW)],
      hints: [
        'Four poles, no zeros: four branches, and all four end on the asymptotes. Two start on the real axis and meet at the breakaway; the other two start at the complex poles.',
        'From the breakaway the pair curves up and down, crossing the jω axis at ±jω from Routh, then follows the ±45° asymptotes. The complex poles leave at the departure angle and bend onto the ±135° asymptotes.',
        'In Learn mode the hover readout now shows ∠G under the cursor: it says "on the locus" when you are on it.',
      ],
      working: (p, A) => W({
        given: r`poles \(0,\ -${p.a},\ -${p.m}\pm j${p.k}\); the facts found above`,
        need: 'the whole locus, both halves',
        formulas: r`each branch starts at a pole (\(K=0\)) and ends at a zero or along an asymptote (\(K\to\infty\)); the locus is symmetric about the real axis`,
        work: [
          r`real axis: from \(0\) and from \(-${p.a}\) toward each other`,
          r`break away at \(s_b=${n(A.sb)}\) (\(K=${n(A.Kb)}\)), one up, one down`,
          r`from \(-${p.m}\pm j${p.k}\): leave at \(\pm${n(Math.abs(A.dep))}^\circ\)`,
          r`asymptotes from \(\sigma_a=${n(A.sigma)}\) at \(\pm45^\circ\) and \(\pm135^\circ\)`,
          r`one pair crosses the \(j\omega\) axis at \(\pm j${n(A.wc)}\) (\(K=${n(A.Kc)}\)) onto \(\pm45^\circ\); the other pair bends onto \(\pm135^\circ\)`,
        ],
        therefore: r`Four branches, symmetric about the real axis: they break away at \(${n(A.sb)}\), leave the complex poles at \(\pm${n(Math.abs(A.dep))}^\circ\), cross the \(j\omega\) axis at \(\pm j${n(A.wc)}\) (\(K=${n(A.Kc)}\)), and end along the four asymptotes.`,
      }),
      draws: 'The true locus is laid over your sketch.',
    },
  ],

  plots: [
    {
      id: 'sp', title: 'Your sketch on the s-plane', h: 400, measure: true, hover: 's',
      // Learn mode: once the facts are found, hovering shows ∠G and K under the cursor, to help with the sketch.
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
          [[0, A.ang0], [-p.a, A.anga]].forEach(([x, an]) => { line(f, [x, -p.m], [0, p.k], css('--muted'), 1, [3, 3]); text(f, x, 0, `${nt(an, 3)}°`, css('--muted'), 8, 17); });
          line(f, [-p.m, -p.m], [-p.k, p.k], css('--muted'), 1, [3, 3]);
        }
        if (done('dep')) [1, -1].forEach(sg => arrow(f, -p.m, sg * p.k, -p.m + 0.9 * Math.cos(rad(A.dep)), sg * (p.k + 0.9 * Math.sin(rad(A.dep))), css('--a'), 2.5));
        polesOf(p).forEach(q => mark(f, q[0], q[1], 'x', css('--b')));
        if (done('break')) { mark(f, A.sb, 0, 'dot', css('--a'), 6); text(f, A.sb, 0, `K = ${nt(A.Kb, 3)}`, css('--a'), 0, -13, 'center'); }
        if (done('cross')) { [1, -1].forEach(sg => mark(f, 0, sg * A.wc, 'target', css('--target'))); text(f, 0, A.wc, `K = ${nt(A.Kc)}`, css('--target'), 20, 4); }
        if (fin) roots(padd(A.D, [v.K])).forEach(q => mark(f, q[0], q[1], 'dot', css('--d'), 6));
        return f;
      },
    },
    {
      id: 'step', title: 'Closed-loop step response at the slider K', h: 200,
      draw(cv, { p, A, v, fin }) {
        const s = sim([v.K], padd(A.D, [v.K]), () => 1, 20, 3000);
        const f = timePlot(cv, s.T, fin ? [{ y: s.T.map(() => 1), col: css('--axis'), w: 1, dash: [4, 4] }, { y: s.Y, col: css('--a') }] : [], { hi: 1.6, clamp: [-1.5, 3.5] });
        if (!fin) note(f, 'Finish the sketch to drive the loop with K.');
        return f;
      },
    },
  ],

  controls: [{ id: 'K', label: 'K', min: 0.05, max: (p, A) => 1.6 * A.Kc, step: (p, A) => A.Kc / 250, init: (p, A) => A.Kb }],
  readout: ({ A, v }) => {
    const rs = roots(padd(A.D, [v.K]));
    return `K = ${nt(v.K)}   breakaway K = ${nt(A.Kb)}   crossing K = ${nt(A.Kc)}\npoles: ${rs.map(q => (Math.abs(q[1]) < 1e-9 ? nt(q[0], 3) : `${nt(q[0], 3)}${q[1] < 0 ? '−' : '+'}j${nt(Math.abs(q[1]), 3)}`)).join(',  ')}\n${rs.every(q => q[0] < 0) ? '<span class="ok">stable</span>' : '<span class="bad">unstable</span>'}`;
  },
  controlsNote: 'Below the breakaway K the two right-hand poles are real. Above it they split and head for the jω axis along the ±45° asymptotes. The complex pair leaves at the departure angle and runs off along ±135°.',

  remember: [
    r`Order of work: poles and zeros, real-axis segments, asymptotes (centroid and angles), breakaway, angle of departure, \(j\omega\) crossing.`,
    r`Real axis: on the locus when the count of real poles and zeros to the right is odd.`,
    r`Asymptotes: \(\sigma_a=\dfrac{\sum\text{poles}-\sum\text{zeros}}{n-m}\), angles \(\dfrac{(2k+1)180^\circ}{n-m}\).`,
    r`Breakaway: \(dK/ds=0\) with \(K=-D/N\). Keep only roots that are on the locus.`,
    r`Departure from a complex pole: \(180^\circ-\sum\)(angles from the other poles) \(+\sum\)(angles from the zeros).`,
    r`\(j\omega\) crossing: Routh. Zero the \(s^1\) row for \(K\), then the \(s^2\) row gives \(\omega\).`,
  ],
};
