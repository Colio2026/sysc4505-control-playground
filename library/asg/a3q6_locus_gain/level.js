// A3 Q6 (Ogata B-6-6): root locus of K (s+9) / (s (s^2+4s+11)), H = 1. Sketch it, then find the poles with zeta = 0.5
// graphically (test point on the zeta line, protractor angles from each pole and the zero) and K from ruler distances.
import {
  F, Pt, Dir, Segs, Sketch, GRAPH, n, nt, dg, pick, C, pmul, padd, pscale, roots, sim, memo, deg, rad, cabs, csub, polyTex,
  centroid, angleFrom, departureAngle, pointOnZetaLine, breakPoints, locusBranches,
  frame, line, text, note, mark, arrow, zetaRay, css, timePlot, drawBranches, W,
} from '../../../playground/kit.js';
import { angTex, polesText, stability } from '../routh_common.js';

const r = String.raw;
const mOf = p => p.b / 2, kOf = p => Math.sqrt(p.c - p.b * p.b / 4);
const den = p => pmul([1, 0], [1, p.b, p.c]);                          // s(s^2+bs+c)
const num = p => [1, p.z];                                             // s+z
const cl = (p, K) => padd(den(p), pscale(num(p), K));
const polesOf = p => [C(0), C(-mOf(p), kOf(p)), C(-mOf(p), -kOf(p))];
const zerosOf = p => [C(-p.z)];
const Gtex = p => r`\dfrac{K(s+${p.z})}{s(s^2+${p.b}s+${p.c})}`;
const branches = p => memo(`a3q6${p.z},${p.b},${p.c}`, () => locusBranches(num(p), den(p), 1e-3, 2e3, 900));
const wcOf = p => Math.sqrt(p.z * (p.b * p.c / (p.z - p.b)) / p.b);
// The s-plane window: the plot shows it and the sketch is graded inside it.
const VIEW = p => { const sg = (p.z - p.b) / 2, h = Math.max(wcOf(p), kOf(p)) + 1.2; return { x: [-p.z - 1, Math.max(sg, 0) + 2], y: [-h, h] }; };

function solve(p) {
  const poles = polesOf(p), zeros = zerosOf(p), m = mOf(p), k = kOf(p), top = poles[1];
  const pt = pointOnZetaLine(poles, zeros, p.zeta), s1 = pt ? pt.s : [NaN, NaN];
  const dist = q => cabs(csub(s1, q));
  const d0 = dist(poles[0]), dp = dist(poles[1]), dq = dist(poles[2]), dz = dist(zeros[0]);
  const Kc = p.b * p.c / (p.z - p.b);
  return {
    m, k, nm: 2, sigma: centroid(poles, zeros), angA: 90,
    dep0: angleFrom(poles[0], top), depc: 90, depz: angleFrom(zeros[0], top), dep: departureAngle(poles, zeros, 1),
    rb: p.b * p.c, rk: p.b - p.z, Kc, wc: Math.sqrt(p.z * Kc / p.b),
    theta: deg(Math.acos(p.zeta)), r: pt ? pt.r : NaN, s1re: s1[0], s1im: s1[1],
    a0: angleFrom(poles[0], s1), ap: angleFrom(poles[1], s1), aq: angleFrom(poles[2], s1), az: angleFrom(zeros[0], s1),
    d0, dp, dq, dz, K: d0 * dp * dq / dz, third: -p.b - 2 * s1[0],
  };
}

export default {
  id: 'a3q6',
  title: 'Root locus: K for ζ = 0.5, graphically',
  source: 'Assignment 3, Q6 (Ogata B-6-6)',
  tagline: 'Sketch the locus, rule the ζ line, slide a test point until the protractor angles add to 180°, then multiply ruler lengths. The exam wants it this way.',
  params: {
    pdf: { z: 9, b: 4, c: 11, zeta: 0.5 },
    remix: rng => {
      const m = pick(rng, [1, 2, 3]), k = pick(rng, [2, 3]);
      const p = { z: pick(rng, [6, 8, 9, 10, 12]), b: 2 * m, c: m * m + k * k, zeta: pick(rng, [0.4, 0.5, 0.6]) };
      if (p.z <= p.b + 1 || m / Math.sqrt(p.c) < p.zeta + 0.05) return null;
      const A = solve(p);
      if (!isFinite(A.K) || A.K <= 0.05 || A.K > 0.8 * A.Kc) return null;
      const rs = roots(cl(p, A.K));
      if (!rs.some(q => Math.hypot(q[0] - A.s1re, q[1] - A.s1im) < 1e-3)) return null;
      if (breakPoints(num(p), den(p)).some(b => b.s > -p.z && b.s < 0)) return null;
      const vw = VIEW(p);
      return A.third < -0.05 && A.s1re > vw.x[0] && A.s1im < vw.y[1] ? p : null;
    },
  },
  key: { sigma: 2.5, dep: -16.38, Kc: 8.8, wc: 4.45, s1re: -1.5, s1im: 2.598, K: 1, third: -1 },
  solve,

  problem: p => r`<p>Sketch the root locus for the closed-loop control system with \(G(s)=${Gtex(p)}\), \(H(s)=1\).
      Locate the poles on the root locus such that the dominant closed-loop poles have a damping ratio equal to \(${p.zeta}\). Determine the corresponding value of gain \(K\).
      Show computations for \(K\) graphically on the \(s\)-plane: you must do this graphically on the final exam.</p>`
    + dg.loop({ blocks: ['K', { n: `s+${p.z}`, d: `s(s²+${p.b}s+${p.c})` }] }),

  intro: p => r`A lightly damped plant pair, an integrator, and a zero far out at \(-${p.z}\). The spec is \(\zeta=${p.zeta}\) for the dominant poles; which gain gives it?
    The answer is wherever the root locus crosses the \(\zeta\) line. On the exam there is no software: you sketch the locus from the rules,
    walk a test point along the \(\zeta\) line until the protractor says the angle condition holds, and read \(K\) off the ruler with the magnitude condition.`,
  insights: {
    poles: r`Three branches start on the poles. One ends on the zero; the other two have nowhere to end and run off along two asymptotes.`,
    real: p => r`The branch from the integrator slides left along the real axis to the zero at \(-${p.z}\). Whatever the gain, one closed-loop pole stays real, between \(-${p.z}\) and 0.`,
    asym: (p, A) => A.sigma > 0
      ? r`The asymptotes are vertical lines at \(\sigma_a=${n(A.sigma)}\), <b>in the right half plane</b>: at high gain the complex pair must go unstable. The zero is too far left to pull them back.`
      : r`The asymptotes are vertical lines at \(\sigma_a=${n(A.sigma)}\), in the left half plane.`,
    depAngles: r`These protractor readings at the complex pole feed the angle condition; the zero's angle counts with the opposite sign.`,
    dep: (p, A) => r`The complex poles set off at \(${n(A.dep)}^\circ\), ${Math.cos(rad(A.dep)) > 0 ? 'toward the right, where the damping drops' : 'toward the left'}. Their damping is already only \(${n(A.m / Math.sqrt(p.c), 2)}\) at \(K=0\).`,
    cross: (p, A) => r`Above \(K=${n(A.Kc)}\) the pair is in the right half plane and the loop oscillates at ${n(A.wc)} rad/s and grows. Every useful design sits well below that.`,
    sketch: r`The whole design is now visible: one real pole sliding toward the zero, and a complex pair losing damping as it heads for the vertical asymptotes. The \(\zeta\) spec is met where that pair crosses the \(\zeta\) line.`,
    zline: p => r`Every point on this line has \(\zeta=${p.zeta}\), about ${n(100 * Math.exp(-p.zeta * Math.PI / Math.sqrt(1 - p.zeta * p.zeta)), 2)}% overshoot for a pure second-order pair.`,
    probe: (p, A) => r`\(s_1=${n(A.s1re)}\pm j${n(A.s1im)}\): \(\omega_n=${n(A.r)}\) rad/s. It is the only point on the \(\zeta\) line the loop can reach with one gain.`,
    angles: r`The angle condition holds, so the point is on the locus. A slightly wrong point shows up here as a sum a few degrees off \(180^\circ\): on paper, that is the signal to slide the point.`,
    dist: (p, A) => r`\(K=${n(A.K)}\) puts the complex pair at \(\zeta=${p.zeta}\). The gain margin is \(${n(A.Kc)}/${n(A.K)}=${n(A.Kc / A.K, 3)}\).`,
    third: (p, A) => (Math.abs(A.third) < Math.abs(A.s1re)
      ? r`The third pole at \(${n(A.third)}\) is <b>closer to the origin</b> than the pair (real part \(${n(A.s1re)}\)): it is slower, so the "dominant" pair does not dominate. The step response is slow and barely overshoots, nothing like the ${n(100 * Math.exp(-p.zeta * Math.PI / Math.sqrt(1 - p.zeta * p.zeta)), 2)}% of a pure \(\zeta=${p.zeta}\) pair. Always check the other poles before trusting a second-order spec.`
      : r`The third pole at \(${n(A.third)}\) is ${n(Math.abs(A.third / A.s1re), 2)}× further left than the pair, so the pair dominates and the second-order spec roughly holds.`),
  },

  steps: [
    {
      id: 'poles', title: 'Open-loop poles and zeros',
      do: p => r`Where are the poles and zeros of \(G(s)=${Gtex(p)}\), and how many branches go off to infinity?`,
      formula: { name: 'Branches and asymptotes', tex: r`\begin{gathered}\text{branches}=[[n]]\ (\text{number of poles})\\\text{asymptotes}=[[n-m]]\end{gathered}`, wrong: ['m', 'n+m', '2n'] },
      derivation: r`The locus starts on the open-loop poles at \(K=0\) and ends on the open-loop zeros as \(K\to\infty\). With \(m\) zeros, the other \(n-m\) branches run off to infinity along straight asymptotes.`,
      fields: [
        F('pre', 'complex pair: Re', (p, A) => -A.m), F('pim', '|Im|', (p, A) => A.k),
        F('nm', r`\(n-m\)`, () => 2, { tol: { abs: 0.01, rel: 0 } }),
      ],
      hints: [r`Quadratic formula: \(s=\dfrac{-b\pm\sqrt{b^2-4c}}{2}\).`, p => r`Three poles (\(s=0\) and the quadratic), one zero (\(s=-${p.z}\)).`],
      working: (p, A) => W({
        given: r`\(G(s)=${Gtex(p)}\)`,
        need: r`the poles, the zero and \(n-m\)`,
        formulas: r`quadratic: \(s=\dfrac{-b\pm\sqrt{b^2-4c}}{2}\)`,
        work: [
          r`zero: \(s+${p.z}=0\Rightarrow s=-${p.z}\)`,
          r`poles: \(s=0\), and \(s=\dfrac{-${p.b}\pm\sqrt{${p.b}^2-4\cdot${p.c}}}{2}\)`,
          r`\(\phantom{s}=\dfrac{-${p.b}\pm\sqrt{${p.b * p.b - 4 * p.c}}}{2}=-${n(A.m)}\pm j${n(A.k)}\)`,
          r`\(n=3,\ m=1\Rightarrow n-m=2\)`,
        ],
        therefore: r`Poles \(0,\ -${n(A.m)}\pm j${n(A.k)}\); zero \(-${p.z}\); \(n-m=2\): one branch ends on the zero, two go to infinity.`,
      }),
      draws: 'The poles and the zero are on the s-plane.', pulse: ['sp'],
    },
    {
      id: 'real', title: 'Real-axis segments',
      do: 'Which stretches of the real axis are on the locus?',
      formula: { name: 'Real-axis rule', tex: r`\begin{gathered}\text{on the locus if the number of real poles}\\\text{and zeros to the }[[\text{right}]]\text{ is }[[\text{odd}]]\end{gathered}`, wrong: [r`\text{left}`, r`\text{even}`, r`\text{zero}`] },
      fields: [Segs('seg', 'Toggle the stretches on the s-plane', 'sp', p => [-p.z, 0], () => [false, true, false])],
      mistakes: [{ when: v => v.seg[0], say: 'Left of the zero there are two real roots to the right (the pole at 0 and the zero): an even count.' }],
      hints: ['Count the real poles and zeros to the right of each stretch. The complex pair does not count.'],
      working: p => W({
        given: r`real pole \(0\), real zero \(-${p.z}\); the complex pair is off the axis`,
        need: 'the stretches of the real axis on the locus',
        formulas: 'real-axis rule: on the locus where the count of real poles and zeros to the right is odd',
        work: [
          r`\(s>0\): 0 to the right (even): off`,
          r`\(-${p.z}\lt s\lt0\): 1 to the right (odd): on`,
          r`\(s\lt-${p.z}\): 2 to the right (even): off`,
        ],
        therefore: r`The locus covers the real axis from \(0\) to the zero at \(-${p.z}\).`,
      }),
      draws: 'The real-axis segment is drawn.', pulse: ['sp'],
    },
    {
      id: 'asym', title: 'Asymptotes',
      do: 'Where do the asymptotes meet the real axis, and at what angle do they leave it?',
      formula: [
        { name: 'Centroid of the asymptotes', tex: r`\sigma_a=\dfrac{\sum[[\text{poles}]]-\sum[[\text{zeros}]]}{n-m}`, wrong: [r`\text{gains}`, r`\text{residues}`] },
        { name: 'Asymptote angles', tex: r`\theta_k=\dfrac{(2k+1)\,[[180^\circ]]}{[[n-m]]}`, wrong: [r`360^\circ`, 'n+m', 'n'] },
      ],
      fields: [F('sigma', r`\(\sigma_a\)`, (p, A) => A.sigma), F('angA', 'positive angle', (p, A) => A.angA, { unit: '°', tol: { abs: 0.5 } })],
      mistakes: [
        { when: (v, p, A) => Math.abs(v.sigma - (-p.b - p.z) / 2) < 1e-3, say: (v, p) => r`The zeros are <b>subtracted</b>: \(-(-${p.z})=+${p.z}\).` },
        { when: (v, p, A) => Math.abs(v.sigma - (-p.b + p.z) / 3) < 1e-3, say: r`Divide by \(n-m=2\), not by \(n\).` },
      ],
      hints: [r`Real parts of the poles: \(0\) and the pair, twice. Then subtract the zero.`],
      working: (p, A) => W({
        given: r`poles \(0,\ -${n(A.m)}\pm j${n(A.k)}\); zero \(-${p.z}\); \(n-m=2\)`,
        need: r`\(\sigma_a\) and the asymptote angles`,
        formulas: [r`centroid: \(\sigma_a=\dfrac{\sum\text{poles}-\sum\text{zeros}}{n-m}\)`, r`asymptote angles: \(\theta_k=\dfrac{(2k+1)180^\circ}{n-m}\)`],
        work: [
          r`\(\sum\text{poles}=0+(-${n(A.m)})+(-${n(A.m)})=${-p.b}\)`,
          r`\(\sum\text{zeros}=-${p.z}\)`,
          r`\(\sigma_a=\dfrac{${-p.b}-(-${p.z})}{2}=${n(A.sigma)}\)`,
          r`\(k=0:\ \dfrac{180^\circ}{2}=90^\circ\); \(\ k=1:\ \dfrac{540^\circ}{2}=270^\circ=-90^\circ\)`,
        ],
        therefore: r`Two vertical asymptotes at \(\pm90^\circ\) through \(\sigma_a=${n(A.sigma)}\)${A.sigma > 0 ? ', in the right half plane' : ''}.`,
      }),
      draws: 'The asymptotes are drawn.', pulse: ['sp'],
    },
    {
      id: 'depAngles', title: 'Angles to the upper complex pole',
      do: (p, A) => r`What angle does the vector to the upper complex pole \(-${n(A.m)}+j${n(A.k)}\) make from the pole at 0, from the conjugate pole and from the zero?`,
      formula: { name: 'Angle of a vector', tex: r`\angle(p_2-q)=\tan^{-1}\dfrac{[[\operatorname{Im}(p_2-q)]]}{[[\operatorname{Re}(p_2-q)]]}`, wrong: ['|p_2-q|', r`\operatorname{Re}(q)`, r`\operatorname{Im}(p_2)`] },
      fields: [
        F('dep0', 'from the pole at 0', (p, A) => A.dep0, { unit: '°', tol: { abs: 0.6 }, graph: GRAPH.angle, mod: 360 }),
        F('depc', 'from the conjugate pole', (p, A) => A.depc, { unit: '°', tol: { abs: 0.6 }, graph: GRAPH.angle, mod: 360 }),
        F('depz', p => `from the zero at −${p.z}`, (p, A) => A.depz, { unit: '°', tol: { abs: 0.6 }, graph: GRAPH.angle, mod: 360 }),
      ],
      hints: ['Measure counter-clockwise from the +real direction. From the origin the vector points up and to the left: between 90° and 180°.'],
      working: (p, A) => W({
        given: r`\(p_2=-${n(A.m)}+j${n(A.k)}\); pole \(0\), conjugate \(\bar p_2=-${n(A.m)}-j${n(A.k)}\), zero \(-${p.z}\)`,
        need: r`the angle of the vector from each to \(p_2\)`,
        formulas: r`angle of a vector: \(\tan^{-1}\dfrac{\operatorname{Im}}{\operatorname{Re}}\), quadrant by the signs`,
        work: [
          r`from \(0\): \((${n(-A.m)},\ ${n(A.k)})\)`, angTex(-A.m, A.k, A.dep0),
          r`from \(\bar p_2\): \((0,\ ${n(2 * A.k)})\)`, angTex(0, 2 * A.k, 90),
          r`from \(-${p.z}\): \((${n(p.z - A.m)},\ ${n(A.k)})\)`, angTex(p.z - A.m, A.k, A.depz),
        ],
        therefore: r`\(${n(A.dep0)}^\circ\) from 0, \(90^\circ\) from the conjugate, \(${n(A.depz)}^\circ\) from the zero.`,
      }),
      draws: 'The vectors to the complex pole are drawn.', pulse: ['sp'],
    },
    {
      id: 'dep', title: 'Angle of departure',
      do: 'In which direction does the locus leave the upper complex pole?',
      formula: { name: 'Angle of departure', tex: r`\begin{gathered}\theta_d=[[180^\circ]]-\sum\angle(\text{from the other }[[\text{poles}]])\\+\sum\angle(\text{from the }[[\text{zeros}]])\end{gathered}`, wrong: [r`360^\circ`, r`90^\circ`, r`\text{asymptotes}`] },
      derivation: r`Take a test point a hair away from the complex pole. The angle condition must hold there; every other pole and zero sees it at the angle to the pole itself, and the only unknown is the angle from the pole, \(\theta_d\).`,
      fields: [Dir('dep', 'Aim the departure arrow', 'sp', (p, A) => [-A.m, A.k], (p, A) => A.dep, { tol: { abs: 3 } })],
      mistakes: [
        { when: (v, p, A) => Math.abs(((v.dep - (180 - A.dep0 - 90 - A.depz)) % 360 + 540) % 360 - 180) < 4, say: 'A zero\'s angle is <b>added</b>, not subtracted: zeros pull the other way.' },
        { when: (v, p, A) => Math.abs(((v.dep + A.dep) % 360 + 540) % 360 - 180) < 4, say: 'That is the mirror image: the lower pole leaves that way.' },
      ],
      hints: [r`Angle condition next to the pole: zero angles minus pole angles, the unknown \(\theta_d\) included, give \(\pm180^\circ\).`],
      working: (p, A) => {
        const raw = 180 - A.dep0 - 90 + A.depz;
        return W({
          given: r`\(${n(A.dep0)}^\circ\) (pole 0), \(90^\circ\) (conjugate), \(${n(A.depz)}^\circ\) (zero)`,
          need: r`the departure angle \(\theta_d\)`,
          formulas: r`departure: \(\theta_d=180^\circ-\sum\angle(\text{poles})+\sum\angle(\text{zeros})\)`,
          work: [
            r`\(\theta_d=180^\circ-${n(A.dep0)}^\circ-90^\circ+${n(A.depz)}^\circ\)`,
            Math.abs(raw - A.dep) > 0.01 ? r`\(\phantom{\theta_d}=${n(raw)}^\circ\equiv${n(A.dep)}^\circ\)` : r`\(\phantom{\theta_d}=${n(A.dep)}^\circ\)`,
          ],
          therefore: r`The locus leaves the upper complex pole at \(${n(A.dep)}^\circ\) (the lower one at \(${n(-A.dep)}^\circ\)).`,
        });
      },
      draws: 'Departure arrows are drawn on both complex poles.', pulse: ['sp'],
    },
    {
      id: 'cross', title: 'jω crossing by Routh',
      do: 'For which K, and at what frequency, does the locus cross the jω axis?',
      formula: { name: 'jω crossing by Routh', tex: r`\begin{gathered}\text{set the }[[s^1]]\text{ row to zero to get }K\\\text{then solve the }[[s^2]]\text{ row}\end{gathered}`, wrong: ['s^0', 's^3'] },
      fields: [F('Kc', 'K at the crossing', (p, A) => A.Kc), F('wc', r`\(\omega\)`, (p, A) => A.wc, { unit: 'rad/s' })],
      mistakes: [{ when: (v, p, A) => Math.abs(v.wc * v.wc - p.c - v.Kc) < 0.02 * v.wc * v.wc && Math.abs(v.Kc - A.Kc) < 0.02 * A.Kc, say: r`The auxiliary equation uses the \(s^2\) row: \(a_1s^2+a_3=0\).` }],
      hints: [p => r`Characteristic equation: \(s(s^2+${p.b}s+${p.c})+K(s+${p.z})=0\). Collect powers of \(s\) first.`, r`\(b_1=\dfrac{a_1a_2-a_0a_3}{a_1}\) has \(K\) in it; set it to zero.`],
      working: (p, A) => W({
        given: r`\(s^3+${p.b}s^2+(${p.c}+K)s+${p.z}K=0\)`,
        need: r`the \(K\) and \(\omega\) where the locus crosses the \(j\omega\) axis`,
        formulas: [r`Routh: \(b_1=\dfrac{a_1a_2-a_0a_3}{a_1}\)`, r`auxiliary equation: \(a_1s^2+a_3=0\Rightarrow s=\pm j\omega\)`],
        work: [
          r`\(s^3\): \(1,\ ${p.c}+K\)`,
          r`\(s^2\): \(${p.b},\ ${p.z}K\)`,
          r`\(b_1=\dfrac{${p.b}(${p.c}+K)-1\cdot${p.z}K}{${p.b}}=\dfrac{${A.rb}${A.rk < 0 ? '-' : '+'}${n(Math.abs(A.rk))}K}{${p.b}}\)`,
          r`\(b_1=0\Rightarrow K=\dfrac{${A.rb}}{${n(-A.rk)}}=${n(A.Kc)}\)`,
          r`\(${p.b}s^2+${p.z}\cdot${n(A.Kc)}=0\Rightarrow s^2=-${n(p.z * A.Kc / p.b)}\)`,
          r`\(\omega=\sqrt{${n(p.z * A.Kc / p.b)}}=${n(A.wc)}\)`,
        ],
        therefore: r`The locus crosses the \(j\omega\) axis at \(\pm j${n(A.wc)}\) rad/s when \(K=${n(A.Kc)}\).`,
      }),
      draws: 'The jω crossing is marked.', pulse: ['sp'],
    },
    {
      id: 'sketch', title: 'Sketch the root locus',
      do: 'Sketch every branch of the root locus, both halves.',
      formula: { name: 'Where branches start and end', tex: r`\begin{gathered}\text{each branch starts at an open-loop }[[\text{pole}]]\ (K=0)\\\text{and ends at a }[[\text{zero}]]\text{ or along an asymptote }(K\to\infty)\end{gathered}`, wrong: [r`\text{centroid}`, r`\text{breakaway}`, r`\text{origin}`] },
      fields: [Sketch('locus', 'Draw the locus (hold the button down)', 'sp', p => branches(p), VIEW)],
      hints: [
        p => r`Three branches: one from \(0\) along the real axis to the zero at \(-${p.z}\); two from the complex poles.`,
        (p, A) => r`The complex poles set off at \(\pm${n(Math.abs(A.dep))}^\circ\), cross the \(j\omega\) axis at \(\pm j${n(A.wc)}\), and bend toward the vertical asymptotes at \(\sigma_a=${n(A.sigma)}\).`,
        'In Learn mode the hover readout shows ∠G under the cursor: it says "on the locus" when you are on it.',
      ],
      working: (p, A) => W({
        given: r`poles \(0,\ -${n(A.m)}\pm j${n(A.k)}\); zero \(-${p.z}\); the facts found above`,
        need: 'every branch, both halves',
        formulas: r`each branch starts at a pole (\(K=0\)) and ends at a zero or along an asymptote; symmetric about the real axis`,
        work: [
          r`\(0\to-${p.z}\) along the real axis`,
          r`from \(-${n(A.m)}\pm j${n(A.k)}\): leave at \(\pm${n(Math.abs(A.dep))}^\circ\)`,
          r`cross the \(j\omega\) axis at \(\pm j${n(A.wc)}\) (\(K=${n(A.Kc)}\))`,
          r`approach the vertical asymptotes \(\sigma=${n(A.sigma)}\)`,
        ],
        therefore: r`One real branch from 0 to \(-${p.z}\); the complex pair leaves at \(\pm${n(Math.abs(A.dep))}^\circ\), crosses at \(\pm j${n(A.wc)}\) and climbs along \(\sigma=${n(A.sigma)}\).`,
      }),
      draws: 'The true locus is laid over your sketch.', pulse: ['sp'],
    },
    {
      id: 'zline', title: 'Rule the ζ line',
      do: p => r`Poles with \(\zeta=${p.zeta}\) lie on a ray from the origin. What angle \(\theta\) does it make with the <b>negative real axis</b>?`,
      formula: { name: 'Damping ratio as an angle', tex: r`\begin{gathered}\zeta=[[\cos]]\,\theta\ \ (\theta\text{ from the negative real axis})\\\zeta=[[\sin]]\,\beta\ \ (\beta\text{ from the }j\omega\text{ axis})\end{gathered}`, wrong: [r`\tan`, r`\sec`] },
      derivation: r`A pole pair is \(s=-\zeta\omega_n\pm j\omega_n\sqrt{1-\zeta^2}\): its distance from the origin is \(\omega_n\) and its real part \(-\zeta\omega_n\), so the cosine of the angle from the negative real axis is \(\zeta\). Prof. Schwartz draws the same ray from the \(j\omega\) axis, where \(\sin\beta=\zeta\).`,
      fields: [F('theta', r`\(\theta\)`, (p, A) => A.theta, { unit: '°', tol: { abs: 0.5 } })],
      mistakes: [{ when: (v, p, A) => Math.abs(v.theta - (90 - A.theta)) < 0.5 && Math.abs(A.theta - 45) > 1, say: r`That is \(\sin^{-1}\zeta\), the angle from the \(j\omega\) axis. This box wants the angle from the negative real axis.` }],
      hints: [p => r`\(\theta=\cos^{-1}(${p.zeta})\).`],
      working: (p, A) => W({
        given: r`\(\zeta=${p.zeta}\)`,
        need: r`the angle \(\theta\) of the \(\zeta\) line from the negative real axis`,
        formulas: r`\(\zeta=\cos\theta\)`,
        work: [r`\(\theta=\cos^{-1}(${p.zeta})=${n(A.theta)}^\circ\)`, r`construct: protractor on the negative real axis, ray at \(${n(A.theta)}^\circ\) from the origin`],
        therefore: r`The \(\zeta=${p.zeta}\) line makes \(${n(A.theta)}^\circ\) with the negative real axis.`,
      }),
      draws: 'The ζ line is ruled.', pulse: ['sp'],
    },
    {
      id: 'probe', title: 'Find the point on the ζ line',
      do: p => r`Which point of the \(\zeta=${p.zeta}\) line is on the root locus?`,
      formula: { name: 'Angle condition', tex: r`\begin{gathered}\sum\angle(\text{from zeros})-\sum\angle(\text{from poles})\\=[[\pm180^\circ]]\end{gathered}`, wrong: [r`0^\circ`, r`\pm90^\circ`, r`\pm360^\circ`] },
      derivation: r`\(1+KG=0\) means \(KG(s)=-1\): magnitude 1, angle \(\pm180^\circ\). The angle part does not involve \(K\), so it decides <i>which points</i> are on the locus; the magnitude part then says <i>what K</i> puts a pole there.
        <p>On paper (notes p.42): place a test point on the \(\zeta\) line, protractor the angle from each pole and the zero, add, and slide the point until the sum is \(180^\circ\). Your sketch shows roughly where to start.</p>`,
      fields: [Pt('s1', 'Place the test point', 'sp', (p, A) => [A.s1re, A.s1im], {
        tol: { r: 0.08 }, constrain: (p, A) => ({ line: [[0, 0], 180 - A.theta] }),
        rays: p => [...polesOf(p), { at: zerosOf(p)[0], zero: true }],
      })],
      mistakes: [{
        when: () => true,
        say: (v, p, A) => {
          const net = polesOf(p).reduce((s, q) => s + angleFrom(q, v.s1), 0) - angleFrom(zerosOf(p)[0], v.s1);
          const out = Math.hypot(v.s1[0], v.s1[1]) < A.r;
          return `There the pole angles minus the zero angle come to ${nt(net, 3)}°, not 180°. Slide the point ${out ? 'away from' : 'toward'} the origin.`;
        },
      }],
      hints: [
        'Start where your sketch crosses the ζ line. Measure the angle from each pole and from the zero (counter-clockwise from the +real direction), then add the pole angles and subtract the zero angle.',
        'The line passes close to the upper complex pole: the angle from that pole swings fast as the point moves past it.',
      ],
      working: (p, A) => W({
        given: r`poles \(0,\ -${n(A.m)}\pm j${n(A.k)}\); zero \(-${p.z}\); \(\zeta\) line at \(${n(A.theta)}^\circ\)`,
        need: r`the point \(s_1\) on the \(\zeta\) line that is on the locus`,
        formulas: [r`angle condition: \(\sum\angle(\text{poles})-\sum\angle(\text{zeros})=180^\circ\)`, r`on the line: \(s_1=r(-\cos\theta+j\sin\theta)\)`],
        work: [
          r`slide out to \(r=|s_1|=${n(A.r)}\):`,
          r`\(s_1=${n(A.r)}(-${n(Math.cos(rad(A.theta)))}+j${n(Math.sin(rad(A.theta)))})\)`,
          r`\(\phantom{s_1}=${n(A.s1re)}+j${n(A.s1im)}\)`,
          r`check: \(${n(A.a0)}^\circ+(${n(A.ap)}^\circ)+${n(A.aq)}^\circ-${n(A.az)}^\circ=${n(A.a0 + A.ap + A.aq - A.az)}^\circ\) (next step)`,
        ],
        therefore: r`The dominant closed-loop poles are \(s_1=${n(A.s1re)}\pm j${n(A.s1im)}\).`,
      }),
      draws: 'The dominant poles are fixed on the locus.', pulse: ['sp'],
    },
    {
      id: 'angles', title: 'Check the angle condition at s₁',
      do: 'What angle does each pole and the zero make at the point you found, and do they satisfy the angle condition?',
      formula: { name: 'Angle condition', tex: r`\sum\angle(\text{poles})-\sum\angle(\text{zeros})=[[180^\circ]]`, wrong: [r`0^\circ`, r`90^\circ`, r`360^\circ`] },
      fields: [
        F('a0', 'from the pole at 0', (p, A) => A.a0, { unit: '°', tol: { abs: 0.6 }, graph: GRAPH.angle, mod: 360 }),
        F('ap', 'from the upper complex pole', (p, A) => A.ap, { unit: '°', tol: { abs: 0.6 }, graph: GRAPH.angle, mod: 360 }),
        F('aq', 'from the lower complex pole', (p, A) => A.aq, { unit: '°', tol: { abs: 0.6 }, graph: GRAPH.angle, mod: 360 }),
        F('az', p => `from the zero at −${p.z}`, (p, A) => A.az, { unit: '°', tol: { abs: 0.6 }, graph: GRAPH.angle, mod: 360 }),
      ],
      mistakes: [{ when: (v, p, A) => Math.abs(v.ap + A.ap) < 0.8 && Math.abs(A.ap) > 1, say: 'From the upper pole the vector to s₁ points to the right and slightly down: a small negative angle.' }],
      hints: ['Protractor at each pole and at the zero, base line along the +real direction, angle up to the line through s₁.', p => r`The vector from the origin to \(s_1\) lies on the \(\zeta\) line itself.`],
      working: (p, A) => W({
        given: r`\(s_1=${n(A.s1re)}+j${n(A.s1im)}\); poles \(0,\ -${n(A.m)}\pm j${n(A.k)}\); zero \(-${p.z}\)`,
        need: r`the four angles and the angle-condition check`,
        formulas: [r`angle of a vector: \(\tan^{-1}\dfrac{\operatorname{Im}}{\operatorname{Re}}\), quadrant by the signs`, r`angle condition: \(\sum\angle(\text{poles})-\sum\angle(\text{zeros})=180^\circ\)`],
        work: [
          r`from \(0\): \((${n(A.s1re)},\ ${n(A.s1im)})\)`, angTex(A.s1re, A.s1im, A.a0),
          r`from \(-${n(A.m)}+j${n(A.k)}\): \((${n(A.s1re + A.m)},\ ${n(A.s1im - A.k)})\)`, angTex(A.s1re + A.m, A.s1im - A.k, A.ap),
          r`from \(-${n(A.m)}-j${n(A.k)}\): \((${n(A.s1re + A.m)},\ ${n(A.s1im + A.k)})\)`, angTex(A.s1re + A.m, A.s1im + A.k, A.aq),
          r`from \(-${p.z}\): \((${n(A.s1re + p.z)},\ ${n(A.s1im)})\)`, angTex(A.s1re + p.z, A.s1im, A.az),
          r`\(${n(A.a0)}^\circ+(${n(A.ap)}^\circ)+${n(A.aq)}^\circ-${n(A.az)}^\circ=${n(A.a0 + A.ap + A.aq - A.az)}^\circ\)`,
        ],
        therefore: r`The angles add to \(${n(A.a0 + A.ap + A.aq - A.az)}^\circ\): the angle condition holds, \(s_1\) is on the locus.`,
      }),
      draws: 'The rays from each pole and the zero to s₁ are drawn.', pulse: ['sp'],
    },
    {
      id: 'dist', title: 'K from the magnitude condition',
      do: r`What are the distances from each pole and from the zero to \(s_1\), and what gain \(K\) puts a closed-loop pole there?`,
      formula: { name: 'Magnitude condition', tex: r`K=\dfrac{\prod[[\text{distances from the poles}]]}{\prod[[\text{distances from the zeros}]]}`, wrong: [r`\text{angles from the poles}`, r`\text{real parts of the poles}`] },
      derivation: p => r`\(|KG(s_1)|=1\) with \(G=\dfrac{s+${p.z}}{s(s^2+${p.b}s+${p.c})}\) gives \(K=\dfrac{|s_1|\,|s_1-p_2|\,|s_1-p_3|}{|s_1+${p.z}|}\). Each factor is the length of a vector to \(s_1\): read them with the ruler.`,
      fields: [
        F('d0', 'from 0', (p, A) => A.d0, { tol: { rel: 0.01 }, graph: GRAPH.length }),
        F('dp', 'from the upper pole', (p, A) => A.dp, { tol: { rel: 0.01 }, graph: GRAPH.length }),
        F('dq', 'from the lower pole', (p, A) => A.dq, { tol: { rel: 0.01 }, graph: GRAPH.length }),
        F('dz', p => `from the zero at −${p.z}`, (p, A) => A.dz, { tol: { rel: 0.01 }, graph: GRAPH.length }),
        F('K', r`\(K\)`, (p, A) => A.K, { tol: { rel: 0.02 }, graph: GRAPH.gain }),
      ],
      mistakes: [
        { when: (v, p, A) => Math.abs(v.K - v.d0 * v.dp * v.dq * v.dz) < 0.05 * v.d0 * v.dp * v.dq * v.dz, say: 'The zero\'s distance goes on the bottom: divide by it.' },
        { when: v => Math.abs(v.K - v.d0 * v.dp * v.dq / v.dz) > 0.08 * v.d0 * v.dp * v.dq / v.dz, say: 'K is the product of your three pole lengths over the zero length.' },
      ],
      hints: ['Ruler from each pole and from the zero to s₁; it snaps at both ends.', (p, A) => r`Check one: \(|s_1|=\sqrt{(${n(A.s1re)})^2+${n(A.s1im)}^2}\).`],
      working: (p, A) => W({
        given: r`\(s_1=${n(A.s1re)}+j${n(A.s1im)}\); poles \(0,\ -${n(A.m)}\pm j${n(A.k)}\); zero \(-${p.z}\)`,
        need: r`the four distances and \(K\)`,
        formulas: [r`magnitude condition: \(K=\dfrac{\prod|s_1-p_i|}{\prod|s_1-z_j|}\)`, r`\(|s_1-p|=\sqrt{(\operatorname{Re})^2+(\operatorname{Im})^2}\)`],
        work: [
          r`\(|s_1|=\sqrt{(${n(A.s1re)})^2+${n(A.s1im)}^2}=${n(A.d0)}\)`,
          r`\(|s_1-p_2|=\sqrt{(${n(A.s1re + A.m)})^2+(${n(A.s1im - A.k)})^2}=${n(A.dp)}\)`,
          r`\(|s_1-p_3|=\sqrt{(${n(A.s1re + A.m)})^2+${n(A.s1im + A.k)}^2}=${n(A.dq)}\)`,
          r`\(|s_1+${p.z}|=\sqrt{${n(A.s1re + p.z)}^2+${n(A.s1im)}^2}=${n(A.dz)}\)`,
          r`\(K=\dfrac{${n(A.d0)}\times${n(A.dp)}\times${n(A.dq)}}{${n(A.dz)}}=${n(A.K)}\)`,
        ],
        therefore: r`\(K=${n(A.K)}\) puts the dominant poles at \(s_1=${n(A.s1re)}\pm j${n(A.s1im)}\), \(\zeta=${p.zeta}\).`,
      }),
      draws: 'The lengths are labelled, and the loop is closed with your K.', pulse: ['sp', 'step'],
    },
    {
      id: 'third', title: 'The third closed-loop pole',
      do: 'Two closed-loop poles are known. Where is the third?',
      formula: { name: 'Sum of the closed-loop poles', tex: r`\begin{gathered}\sum\text{closed-loop poles}=\sum[[\text{open-loop poles}]]\\\text{when }n-m\ge[[2]]\end{gathered}`, wrong: [r`\text{zeros}`, '1', '0'] },
      derivation: r`The sum of the roots of \(s^n+a_1s^{n-1}+\dots\) is \(-a_1\). Adding \(K\,N(s)\) to \(D(s)\) cannot change the \(s^{n-1}\) coefficient when \(N\) is at least two degrees lower, so the sum of the poles stays put as \(K\) changes.`,
      fields: [F('third', 'third pole at s =', (p, A) => A.third, { tol: { abs: 0.05 } })],
      hints: [(p, A) => r`Open-loop poles sum to \(${-p.b}\). The complex pair contributes \(2\times(${n(A.s1re)})\).`],
      working: (p, A) => W({
        given: r`open-loop poles \(0,\ -${n(A.m)}\pm j${n(A.k)}\); \(s_1,\bar s_1=${n(A.s1re)}\pm j${n(A.s1im)}\); \(n-m=2\)`,
        need: r`the third closed-loop pole \(s_3\)`,
        formulas: r`\(\sum\text{closed-loop poles}=\sum\text{open-loop poles}\) when \(n-m\ge2\)`,
        work: [
          r`\(0+2(-${n(A.m)})=2(${n(A.s1re)})+s_3\)`,
          r`\(s_3=${-p.b}-2(${n(A.s1re)})=${n(A.third)}\)`,
          r`check: \(s^3+${p.b}s^2+${n(p.c + A.K)}s+${n(p.z * A.K)}\) at \(s=${n(A.third)}\) is \(${n(cl(p, A.K).reduce((v, c) => v * A.third + c, 0), 2)}\)`,
        ],
        therefore: r`The third pole is at \(s_3=${n(A.third)}\)${Math.abs(A.third) < Math.abs(A.s1re) ? r`, closer to the origin than the "dominant" pair` : ''}.`,
      }),
      draws: 'The third pole is marked.', pulse: ['sp', 'step'],
    },
  ],

  plots: [
    {
      id: 'sp', title: 's-plane: your sketch, the ζ line and the test point', h: 440, measure: true, hover: 's',
      loop: ({ p }) => ({ poles: polesOf(p), zeros: zerosOf(p), k: 1 }), gauges: { gainAfter: 'dist' },
      legend: [['--b', 'open-loop poles and zero'], ['--a', 'your facts and sketch'], ['--locus', 'true locus'], ['--d', 'closed-loop poles']],
      draw(cv, { p, A, v, done, answer }) {
        const vw = VIEW(p), f = frame(cv, vw.x, vw.y, { xl: 'σ', equal: true });
        if (!done('poles')) { note(f, 'Find the poles and the zero to start.'); return f; }
        if (done('sketch')) {
          const mine = answer('locus');
          (Array.isArray(mine) ? mine : []).forEach(s => line(f, s.map(q => q[0]), s.map(q => q[1]), css('--a'), 2));
          drawBranches(f, branches(p), css('--locus'), 3);
        }
        if (done('real')) line(f, [-p.z, 0], [0, 0], css('--a'), 4);
        if (done('asym')) {
          [1, -1].forEach(sg => line(f, [A.sigma, A.sigma], [0, sg * 40], css('--a'), 1.2, [6, 4]));
          mark(f, A.sigma, 0, 'sq', css('--a'), 5); text(f, A.sigma, 0, `σa = ${nt(A.sigma, 3)}`, css('--a'), 8, 18);
        }
        if (done('depAngles') && !done('sketch')) {
          [[0, A.dep0], [-p.z, A.depz]].forEach(([x, an]) => { line(f, [x, -A.m], [0, A.k], css('--muted'), 1, [3, 3]); text(f, x, 0, `${nt(an, 3)}°`, css('--muted'), 6, 17); });
          line(f, [-A.m, -A.m], [-A.k, A.k], css('--muted'), 1, [3, 3]);
        }
        if (done('dep')) [1, -1].forEach(sg => arrow(f, -A.m, sg * A.k, -A.m + 1.2 * Math.cos(rad(A.dep)), sg * (A.k + 1.2 * Math.sin(rad(A.dep))), css('--a'), 2.5));
        if (done('cross')) { [1, -1].forEach(sg => mark(f, 0, sg * A.wc, 'target', css('--target'))); text(f, 0, A.wc, `K = ${nt(A.Kc)}`, css('--target'), 14, 4); }
        polesOf(p).forEach(q => mark(f, q[0], q[1], 'x', css('--b')));
        mark(f, -p.z, 0, 'o', css('--b'));
        if (done('zline')) { zetaRay(f, p.zeta, css('--axis')); text(f, -0.8 * vw.y[1] * p.zeta / Math.sqrt(1 - p.zeta * p.zeta), 0.8 * vw.y[1], `ζ = ${p.zeta}`, css('--muted'), 8, 0); }
        if (done('probe')) {
          const t = [A.s1re, A.s1im];
          if (done('angles')) [...polesOf(p), zerosOf(p)[0]].forEach(q => {
            line(f, [q[0], t[0]], [q[1], t[1]], css('--b'), 1.2, [5, 3]);
            if (done('dist')) text(f, q[0], q[1], nt(cabs(csub(t, q)), 3), css('--b'), q[1] > 0 ? -10 : 4, q[1] > 0 ? 20 : 16, q[1] > 0 ? 'right' : 'left');
          });
          [1, -1].forEach(sg => mark(f, A.s1re, sg * A.s1im, 'target', css('--target')));
          text(f, A.s1re, A.s1im, `s₁ = ${nt(A.s1re, 3)} + j${nt(A.s1im, 3)}`, css('--target'), -10, -12, 'right');
        }
        if (done('dist')) roots(cl(p, v.K)).forEach(q => { if (done('third') || Math.abs(q[1]) > 1e-6) mark(f, q[0], q[1], 'dot', css('--d'), 6); });
        return f;
      },
    },
    {
      id: 'step', title: 'Closed-loop step response with your K', h: 210,
      legend: [['--a', 'c(t), all three poles and the zero'], ['--locus', 'pure 2nd order with the same ζ, ωn']],
      draw(cv, { p, A, v, done }) {
        const T = Math.min(30, 10 / Math.min(Math.abs(A.s1re), Math.abs(A.third))), ok = done('dist');
        const s = sim(pscale(num(p), v.K), cl(p, v.K), () => 1, T, 2400), wn = A.r;
        const ref = sim([wn * wn], [1, 2 * p.zeta * wn, wn * wn], () => 1, T, 1200);
        const f = timePlot(cv, s.T, ok ? [{ y: s.T.map(() => 1), col: css('--axis'), w: 1, dash: [4, 4] }, { x: ref.T, y: ref.Y, col: css('--locus'), w: 2 }, { y: s.Y, col: css('--a') }] : [], { hi: 1.5, clamp: [-1.5, 3.5] });
        if (!ok) note(f, 'Find K to close the loop.');
        else text(f, T, Math.max(...s.Y), `overshoot ${Math.max(0, (Math.max(...s.Y) - 1) * 100).toFixed(1)} %`, css('--a'), -8, 14, 'right');
        return f;
      },
    },
  ],

  controls: [{ id: 'K', label: 'K', min: 0.02, max: (p, A) => 1.4 * A.Kc, step: (p, A) => A.Kc / 500, init: (p, A) => A.K, after: 'dist' }],
  readout: ({ p, A, v, done }) => {
    const rs = roots(cl(p, v.K)), top = rs.reduce((m, q) => (q[1] > m[1] ? q : m), [0, -1]);
    const z = top[1] > 1e-6 ? -top[0] / Math.hypot(top[0], top[1]) : 1;
    return `K = ${nt(v.K)}${done('dist') ? `   (your design ${nt(A.K)})` : ''}${done('cross') ? `   limit ${nt(A.Kc)}` : ''}\npoles: ${polesText(rs)}\n${done('dist') ? `complex pair ζ = ${nt(z, 3)}   ` : ''}${stability(rs)}`;
  },
  controlsNote: 'At your K the complex pair has exactly the ζ you asked for, yet the response barely overshoots: the slow real pole sets the pace. Raise K and the pair slides toward the jω axis while the real pole runs off toward the zero.',

  remember: [
    r`\(\zeta=\cos\theta\) from the negative real axis; \(\zeta=0.5\) is \(60^\circ\).`,
    r`Angle condition picks the point: \(\sum\angle\text{poles}-\sum\angle\text{zeros}=180^\circ\). It never involves \(K\).`,
    r`Magnitude condition gives the gain: \(K=\dfrac{\prod\text{distances from poles}}{\prod\text{distances from zeros}}\).`,
    r`Centroid: zeros are subtracted, so a far-left zero pushes the asymptotes right.`,
    r`With \(n-m\ge2\) the closed-loop poles sum to the open-loop poles; check the third pole before trusting a second-order spec.`,
  ],
};
