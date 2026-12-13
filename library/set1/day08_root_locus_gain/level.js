// Day 8: root locus gain for a given damping ratio. K / (s (s+p1) (s+p2)): zeta line, angle condition, K from distances.
import {
  F, Pt, Sketch, GRAPH, n, nt, dg, pick, C, pmul, padd, roots, sim, memo, deg, rad, cabs, csub, wrap180, polyTex,
  angleFrom, angleSum, pointOnZetaLine, locusBranches,
  frame, line, text, note, mark, zetaRay, css, timePlot, drawBranches, W,
} from '../../../playground/kit.js';

const r = String.raw;
// Angle of the vector (x, y), y > 0, as a worked line (quadrant handled).
const angTex = (x, y, a) => (Math.abs(x) < 1e-9 ? r`\(${n(a)}^\circ\) (straight up)`
  : x > 0 ? r`\(\tan^{-1}\dfrac{${n(y)}}{${n(x)}}=${n(a)}^\circ\)`
    : r`\(180^\circ-\tan^{-1}\dfrac{${n(y)}}{${n(-x)}}=${n(a)}^\circ\)`);
const den = p => pmul(pmul([1, 0], [1, p.p1]), [1, p.p2]);
const polesOf = p => [C(0), C(-p.p1), C(-p.p2)];
const Gtex = p => r`\dfrac{K}{s(s+${p.p1})(s+${p.p2})}`;
const dirOf = z => [-z, Math.sqrt(1 - z * z)];
const branches = p => memo(`d8${p.p1},${p.p2}`, () => locusBranches([1], den(p), 1e-2, 40 * (p.p1 + p.p2) * p.p1 * p.p2, 500));
// The s-plane window: the plot shows it and the sketch is graded inside it.
const VIEW = p => { const wc = Math.sqrt(p.p1 * p.p2); return { x: [-p.p2 - 1.5, 1.8], y: [-wc - 1, wc + 1] }; };
const pol = rs => rs.map(q => (Math.abs(q[1]) < 1e-9 ? nt(q[0], 3) : `${nt(q[0], 3)}${q[1] < 0 ? '−' : '+'}j${nt(Math.abs(q[1]), 3)}`)).join(',  ');

function solve(p) {
  const poles = polesOf(p), pt = pointOnZetaLine(poles, [], p.zeta), s1 = pt ? pt.s : [NaN, NaN];
  const d = poles.map(q => cabs(csub(s1, q)));
  return {
    theta: deg(Math.acos(p.zeta)), r: pt ? pt.r : NaN, s1re: s1[0], s1im: s1[1],
    a0: angleFrom(poles[0], s1), a1: angleFrom(poles[1], s1), a2: angleFrom(poles[2], s1),
    d0: d[0], d1: d[1], d2: d[2], K: d[0] * d[1] * d[2], third: -(p.p1 + p.p2) - 2 * s1[0],
    a1c: p.p1 + p.p2, a2c: p.p1 * p.p2, Kc: (p.p1 + p.p2) * p.p1 * p.p2, wc: Math.sqrt(p.p1 * p.p2),
  };
}

export default {
  id: 'day08',
  title: 'Root locus gain for a given damping ratio',
  source: 'Assignment 3, Q6',
  tagline: 'The exam wants this done with ruler and protractor: find the point on the ζ line where the angles add to 180°, then multiply distances.',
  params: {
    pdf: { p1: 3, p2: 6, zeta: 0.5 },
    remix: rng => {
      const p1 = pick(rng, [1, 2, 3, 4]);
      return { p1, p2: p1 + pick(rng, [2, 3, 4, 6]), zeta: pick(rng, [0.4, 0.5, 0.6, 0.707]) };
    },
  },
  key: { s1re: -1, s1im: 1.732, K: 28, third: -7, Kc: 162, wc: 4.243 },
  solve,

  problem: p => dg.loop({ blocks: ['K', { n: '1', d: `s(s+${p.p1})(s+${p.p2})` }] })
    + r`<p>Sketch the root locus. Find the dominant closed-loop poles with \(\zeta=${p.zeta}\), and find their \(K\) graphically from the product of distances on the \(s\)-plane
      (as the final exam requires). Find the third closed-loop pole. Find the \(K\) and \(\omega\) where the locus crosses the \(j\omega\) axis.</p>`,

  intro: p => r`The spec is \(\zeta=${p.zeta}\) (about ${n(100 * Math.exp(-p.zeta * Math.PI / Math.sqrt(1 - p.zeta * p.zeta)), 2)}% overshoot). Which gain gives it?
    The answer is wherever the root locus crosses the \(\zeta\) line, and the exam wants it found the way the notes do it (p.42): a test point, a protractor for the angles, a ruler for the gain.`,
  insights: {
    sketch: r`The locus shows the dominant pair sweeping through every damping ratio as \(K\) grows. Somewhere on it is exactly the \(\zeta\) you want.`,
    zline: p => r`Every point on this line has \(\zeta=${p.zeta}\), so about ${n(100 * Math.exp(-p.zeta * Math.PI / Math.sqrt(1 - p.zeta * p.zeta)), 2)}% overshoot. Where the locus crosses it is the design point.`,
    probe: (p, A) => r`\(s_1=${n(A.s1re)}\pm j${n(A.s1im)}\) is the only pole position with this \(\zeta\) the loop can reach: \(\omega_n=${n(A.r)}\) rad/s, settling in about \(4/${n(-A.s1re)}=${n(4 / -A.s1re, 3)}\) s.`,
    dist: (p, A) => r`\(K=${n(A.K)}\) is the design gain: the loop now has exactly \(\zeta=${p.zeta}\). If a ramp spec comes up, \(K_v=K/(${p.p1}\cdot${p.p2})=${n(A.K / (p.p1 * p.p2), 3)}\).`,
    third: (p, A) => r`The third pole at \(${n(A.third)}\) is ${n(Math.abs(A.third / A.s1re), 2)}× further left than the pair: it dies out quickly, so the second-order specs hold. This is the dominant-pole assumption, checked.`,
    cross: (p, A) => r`Gain margin ${n(A.Kc / A.K, 3)}: the gain could grow ${n(A.Kc / A.K, 3)}-fold (${n(20 * Math.log10(A.Kc / A.K), 3)} dB) before the loop goes unstable. That is how robust the design is.`,
  },

  steps: [
    {
      id: 'sketch', title: 'Sketch the root locus',
      do: p => r`First the sketch, as the question asks: everything after this is read off it. Use the Day 7 rules on \(G=${Gtex(p)}\)
        (real-axis stretches, asymptotes, breakaway, the \(j\omega\) crossing roughly), then hold the mouse button down and trace every branch on the s-plane.`,
      formula: { name: 'Asymptotes', tex: r`\sigma_a=\dfrac{\sum\text{poles}-\sum\text{zeros}}{[[n-m]]},\qquad\theta_k=\dfrac{(2k+1)\,180^\circ}{[[n-m]]}`, wrong: ['n+m', 'n', 'm'] },
      derivation: p => r`Three poles, no zeros: three branches, three asymptotes at \(\pm60^\circ\) and \(180^\circ\) from \(\sigma_a=\dfrac{0-${p.p1}-${p.p2}}{3}=${n(-(p.p1 + p.p2) / 3)}\).
        The real axis is on the locus between \(0\) and \(-${p.p1}\), and left of \(-${p.p2}\). The two branches from \(0\) and \(-${p.p1}\) meet, break away,
        and bend up and down onto the \(\pm60^\circ\) asymptotes, crossing the \(j\omega\) axis. The third runs from \(-${p.p2}\) to \(-\infty\).`,
      fields: [Sketch('locus', 'Draw the locus', 'sp', p => branches(p), VIEW)],
      hints: [
        p => r`Real axis: on the locus from \(0\) to \(-${p.p1}\) and left of \(-${p.p2}\). Asymptotes: \(\pm60^\circ\) and \(180^\circ\) from \(\sigma_a=${n(-(p.p1 + p.p2) / 3)}\).`,
        p => r`The breakaway lies between \(0\) and \(-${p.p1}\), nearer the origin. The pair crosses the \(j\omega\) axis at about \(\pm j${n(Math.sqrt(p.p1 * p.p2), 2)}\) (Routh, last step). Do not forget the branch from \(-${p.p2}\) heading left.`,
        'In Learn mode the hover readout shows ∠G under the cursor: it says "on the locus" when you are on it.',
      ],
      working: (p, A) => {
        const S = p.p1 + p.p2, P = p.p1 * p.p2, sb = (-2 * S + Math.sqrt(4 * S * S - 12 * P)) / 6;
        return W({
          given: r`\(G=${Gtex(p)}\): poles \(0,\ -${p.p1},\ -${p.p2}\); no zeros; \(n-m=3\)`,
          need: 'a sketch of every branch',
          formulas: [
            'real axis: on the locus where the count of real poles and zeros to the right is odd',
            r`\(\sigma_a=\dfrac{\sum\text{poles}-\sum\text{zeros}}{n-m}\), \(\ \theta_k=\dfrac{(2k+1)180^\circ}{n-m}\)`,
            r`breakaway: \(\dfrac{dK}{ds}=0\) with \(K=-D(s)\)`,
          ],
          work: [
            r`real axis: \(-${p.p1}\le s\le0\) (1 pole to the right) and \(s\le-${p.p2}\) (3)`,
            r`\(\sigma_a=\dfrac{0+(-${p.p1})+(-${p.p2})-0}{3-0}=${n(-S / 3)}\)`,
            r`\(\theta=\dfrac{180^\circ}{3},\dfrac{540^\circ}{3},\dfrac{900^\circ}{3}=60^\circ,180^\circ,300^\circ(=-60^\circ)\)`,
            r`\(D=${polyTex(den(p))}\Rightarrow 3s^2+${2 * S}s+${P}=0\)`,
            r`\(s_b=\dfrac{-${2 * S}+\sqrt{${2 * S}^2-12\cdot${P}}}{6}=${n(sb)}\)`,
            r`\(j\omega\) crossing (Routh, last step): \(\pm j${n(A.wc)}\)`,
          ],
          therefore: r`Branches: \(0\) and \(-${p.p1}\) meet at \(${n(sb)}\), then curve up and down across \(\pm j${n(A.wc)}\) onto the \(\pm60^\circ\) asymptotes; \(-${p.p2}\) runs to \(-\infty\) along the real axis.`,
        });
      },
      draws: 'The true locus is laid over your sketch.', pulse: ['sp'],
    },
    {
      id: 'zline', title: 'Draw the ζ line',
      do: p => r`Poles with damping ratio \(\zeta=${p.zeta}\) lie on a ray from the origin. Give its angle \(\theta\), measured from the <b>negative real axis</b>.`,
      formula: { name: 'Damping ratio as an angle', tex: r`\begin{gathered}\zeta=[[\cos]]\,\theta\ \ (\theta\text{ from the negative real axis})\\\zeta=[[\sin]]\,\beta\ \ (\beta\text{ from the }j\omega\text{ axis})\end{gathered}`, wrong: [r`\tan`, r`\sec`] },
      derivation: r`<p>A pole pair is \(s=-\zeta\omega_n\pm j\omega_n\sqrt{1-\zeta^2}\). Its distance from the origin is \(\omega_n\) and its real part is \(-\zeta\omega_n\), so the cosine of the angle from the negative real axis is \(\zeta\).</p>
        <p>Prof. Schwartz draws the same ray from the \(j\omega\) axis, where \(\sin\beta=\zeta\). Same line: \(\theta+\beta=90^\circ\).</p>`,
      fields: [F('theta', r`\(\theta\)`, (p, A) => A.theta, { unit: '°', tol: { abs: 0.5 } })],
      mistakes: [{ when: (v, p, A) => Math.abs(v.theta - (90 - A.theta)) < 0.5 && Math.abs(A.theta - 45) > 1, say: r`That is \(\sin^{-1}\zeta\), the angle from the \(j\omega\) axis. This box wants the angle from the negative real axis.` }],
      hints: [p => r`\(\theta=\cos^{-1}(${p.zeta})\)`],
      working: (p, A) => W({
        given: r`\(\zeta=${p.zeta}\)`,
        need: r`the angle \(\theta\) of the \(\zeta\) line from the negative real axis`,
        formulas: r`\(\zeta=\cos\theta\Rightarrow\theta=\cos^{-1}\zeta\)`,
        work: [
          r`\(\theta=\cos^{-1}(${p.zeta})=${n(A.theta)}^\circ\)`,
          r`construct: protractor on the negative real axis, rule a ray at \(${n(A.theta)}^\circ\) from the origin into the upper half-plane`,
        ],
        therefore: r`The \(\zeta=${p.zeta}\) line makes \(\theta=${n(A.theta)}^\circ\) with the negative real axis.`,
      }),
      draws: 'The ζ line is ruled.', pulse: ['sp'],
    },
    {
      id: 'probe', title: 'Find the point on the locus',
      do: r`This is Prof. Schwartz's method (notes p.42). <b>Place a test point on the ζ line</b> (it slides along the line), measure the angle from each pole to it
        with the protractor, and add them. Move it until the sum is \(180^\circ\): that point satisfies the angle condition, so it is a closed-loop pole.
        Within a degree or two is graph-paper accuracy.`,
      formula: { name: 'Angle condition', tex: r`\begin{gathered}\sum\angle(\text{from zeros})-\sum\angle(\text{from poles})\\=[[\pm180^\circ]]\end{gathered}`, wrong: [r`0^\circ`, r`\pm90^\circ`, r`\pm360^\circ`] },
      derivation: r`\(1+KG=0\) means \(KG(s)=-1\). The number \(-1\) has magnitude 1 and angle \(\pm180^\circ\). The angle part does not involve \(K\) at all, so it decides <i>which points</i> are on the locus. The magnitude part then says <i>what K</i> puts a pole there.
        <p>Your sketch already shows roughly where the locus cuts the ζ line: start there.</p>`,
      fields: [Pt('s1', 'Test point', 'sp', (p, A) => [A.s1re, A.s1im], {
        tol: { r: 0.06 }, constrain: (p, A) => ({ line: [[0, 0], 180 - A.theta] }),
        rays: p => polesOf(p),           // Learn mode draws each pole's ray and angle; Exam mode leaves it to your protractor
      })],
      // On the ζ line the angle from the origin is fixed and the other two grow as the point moves out.
      mistakes: [{ when: (v, p, A) => Math.hypot(v.s1[0], v.s1[1]) < Math.hypot(A.s1re, A.s1im), say: 'The angles add to less than 180° there: the locus crosses the ζ line further out. Slide the point away from the origin.' },
        { when: () => true, say: 'The angles add to more than 180° there: the locus crosses the ζ line closer in. Slide the point toward the origin.' }],
      hints: [
        'Start where your sketch crosses the ζ line. Measure three angles from the +real direction (the ruler reads them), add, adjust, repeat. Notes p.42 stops at −178°: that is close enough.',
        'Too much angle means the point is too far out (the poles look at it more steeply); too little means it is too close in.',
      ],
      working: (p, A) => W({
        given: r`poles \(0,\ -${p.p1},\ -${p.p2}\); no zeros; \(\zeta\) line at \(\theta=${n(A.theta)}^\circ\)`,
        need: r`the point \(s_1\) on the \(\zeta\) line that is on the locus`,
        formulas: [r`angle condition: \(\sum\angle(\text{poles})=180^\circ\) (no zeros)`, r`on the line: \(s_1=r(-\cos\theta+j\sin\theta)\)`],
        work: [
          r`slide out to \(r=|s_1|=${n(A.r)}\):`,
          r`\(s_1=${n(A.r)}(-${n(Math.cos(rad(A.theta)))}+j${n(Math.sin(rad(A.theta)))})=${n(A.s1re)}+j${n(A.s1im)}\)`,
          r`from \(0\): \((${n(A.s1re)},\ ${n(A.s1im)})\), ${angTex(A.s1re, A.s1im, A.a0)}`,
          r`from \(-${p.p1}\): \((${n(A.s1re + p.p1)},\ ${n(A.s1im)})\), ${angTex(A.s1re + p.p1, A.s1im, A.a1)}`,
          r`from \(-${p.p2}\): \((${n(A.s1re + p.p2)},\ ${n(A.s1im)})\), ${angTex(A.s1re + p.p2, A.s1im, A.a2)}`,
          r`sum: \(${n(A.a0)}^\circ+${n(A.a1)}^\circ+${n(A.a2)}^\circ=${n(A.a0 + A.a1 + A.a2)}^\circ\)`,
        ],
        therefore: r`The dominant closed-loop poles are \(s_1=${n(A.s1re)}\pm j${n(A.s1im)}\) (\(\omega_n=${n(A.r)}\) rad/s).`,
      }),
      draws: 'The dominant poles are fixed on the locus.', pulse: ['sp'],
    },
    {
      id: 'dist', title: 'K from the product of distances',
      do: p => r`Measure the distance from each open-loop pole to \(s_1\) with the ruler (it snaps to the poles and to \(s_1\)), then use the magnitude condition.
        Graph-paper readings are accepted.`,
      formula: { name: 'Magnitude condition', tex: r`K=\dfrac{\prod[[\text{distances from the poles}]]}{\prod[[\text{distances from the zeros}]]}`, wrong: [r`\text{angles from the poles}`, r`\text{real parts of the poles}`] },
      derivation: r`\(|KG(s_1)|=1\) with \(G=\dfrac{1}{s(s+p_1)(s+p_2)}\) gives \(K=|s_1|\,|s_1+p_1|\,|s_1+p_2|\). Each factor is the length of the vector from a pole to \(s_1\). With no zeros the bottom is 1.
        <p>Notes p.42: \(K=0.5\times0.75\times1.7=0.64\), read straight off the ruler.</p>`,
      fields: [
        F('d0', 'from 0', (p, A) => A.d0, { tol: { rel: 0.01 }, graph: GRAPH.length }), F('d1', p => `from −${p.p1}`, (p, A) => A.d1, { tol: { rel: 0.01 }, graph: GRAPH.length }),
        F('d2', p => `from −${p.p2}`, (p, A) => A.d2, { tol: { rel: 0.01 }, graph: GRAPH.length }), F('K', r`\(K\)`, (p, A) => A.K, { tol: { rel: 0.02 }, graph: GRAPH.gain }),
      ],
      mistakes: [{ when: (v, p, A) => Math.abs(v.K - v.d0 * v.d1 * v.d2) > 0.08 * v.d0 * v.d1 * v.d2, say: 'K is the product of your three lengths: multiply them.' }],
      hints: ['Ruler from each pole to s₁. Read the length; it snaps at both ends.', (p, A) => r`Check one: \(|s_1+${p.p1}|=\sqrt{(${p.p1}${n(A.s1re)})^2+${n(A.s1im)}^2}\).`],
      working: (p, A) => W({
        given: r`\(s_1=${n(A.s1re)}+j${n(A.s1im)}\); poles \(0,\ -${p.p1},\ -${p.p2}\); no zeros`,
        need: r`the three distances and \(K\)`,
        formulas: [r`magnitude condition: \(K=\dfrac{\prod|s_1-p_i|}{\prod|s_1-z_j|}\)`, r`\(|s_1-p|=\sqrt{(\operatorname{Re})^2+(\operatorname{Im})^2}\)`],
        work: [
          r`\(|s_1|=\sqrt{(${n(A.s1re)})^2+${n(A.s1im)}^2}=${n(A.d0)}\)`,
          r`\(|s_1+${p.p1}|=\sqrt{(${n(A.s1re)}+${p.p1})^2+${n(A.s1im)}^2}=${n(A.d1)}\)`,
          r`\(|s_1+${p.p2}|=\sqrt{(${n(A.s1re)}+${p.p2})^2+${n(A.s1im)}^2}=${n(A.d2)}\)`,
          r`\(K=\dfrac{${n(A.d0)}\times${n(A.d1)}\times${n(A.d2)}}{1}=${n(A.K)}\)`,
        ],
        therefore: r`The distances are \(${n(A.d0)}\), \(${n(A.d1)}\) and \(${n(A.d2)}\), so \(K=${n(A.K)}\) puts the poles at \(\zeta=${p.zeta}\).`,
      }),
      draws: 'The three distances are drawn, and the loop is closed with your K.', pulse: ['sp', 'step'],
    },
    {
      id: 'third', title: 'The third closed-loop pole',
      do: 'Two poles are known. Find the third without solving the cubic.',
      formula: { name: 'Sum of the closed-loop poles', tex: r`\begin{gathered}\sum\text{closed-loop poles}=\sum[[\text{open-loop poles}]]\\\text{when }n-m\ge[[2]]\end{gathered}`, wrong: [r`\text{zeros}`, '1', '0'] },
      derivation: r`The sum of the roots of \(s^n+a_1s^{n-1}+\dots\) is \(-a_1\). Adding \(K\,N(s)\) to \(D(s)\) cannot change the \(s^{n-1}\) coefficient when \(N\) is at least two degrees lower, so the sum of the poles stays put as \(K\) changes. When two poles move right, the third must move left.`,
      fields: [F('third', 'third pole at s =', (p, A) => A.third, { tol: { abs: 0.08 } })],
      hints: [(p, A) => r`Open-loop poles sum to \(${-(p.p1 + p.p2)}\). The complex pair contributes \(2\times(${n(A.s1re)})\).`],
      working: (p, A) => W({
        given: r`open-loop poles \(0,\ -${p.p1},\ -${p.p2}\); \(s_1,\bar s_1=${n(A.s1re)}\pm j${n(A.s1im)}\); \(n-m=3\ge2\)`,
        need: r`the third closed-loop pole \(s_3\)`,
        formulas: r`\(\sum\text{closed-loop poles}=\sum\text{open-loop poles}\) when \(n-m\ge2\)`,
        work: [
          r`\(0+(-${p.p1})+(-${p.p2})=2(${n(A.s1re)})+s_3\)`,
          r`\(s_3=${-(p.p1 + p.p2)}-2(${n(A.s1re)})=${n(A.third)}\)`,
          r`\(\dfrac{${n(A.third)}}{${n(A.s1re)}}=${n(Math.abs(A.third / A.s1re), 3)}\) times further left than the pair`,
        ],
        therefore: r`The third pole is at \(s_3=${n(A.third)}\), ${n(Math.abs(A.third / A.s1re), 2)}× further left than the dominant pair, so the pair dominates.`,
      }),
      draws: 'The third pole is marked.', pulse: ['sp'],
    },
    {
      id: 'cross', title: 'Where the locus crosses the jω axis',
      do: (p, A) => r`Characteristic equation: \(s^3+${A.a1c}s^2+${A.a2c}s+K=0\). Use Routh (Day 6).`,
      formula: { name: 'Cubic on the stability limit', tex: r`\begin{gathered}s^3+a_1s^2+a_2s+K=0\ \text{on the stability limit:}\\K_{crit}=[[a_1a_2]],\qquad\omega=\sqrt{[[a_2]]}\end{gathered}`, wrong: ['a_1', 'a_1/a_2', 'a_1+a_2'] },
      fields: [F('Kc', r`\(K\)`, (p, A) => A.Kc), F('wc', r`\(\omega\)`, (p, A) => A.wc, { unit: 'rad/s' })],
      hints: [(p, A) => r`\(s^1\) row: \(\dfrac{${A.a1c}\cdot${A.a2c}-K}{${A.a1c}}=0\). Then \(${A.a1c}s^2+K=0\).`],
      working: (p, A) => W({
        given: r`\(s^3+${A.a1c}s^2+${A.a2c}s+K=0\); design \(K=${n(A.K)}\)`,
        need: r`the \(K\) and \(\omega\) where the locus crosses the \(j\omega\) axis`,
        formulas: [r`Routh: \(s^1\) row \(\dfrac{a_1a_2-K}{a_1}=0\Rightarrow K=a_1a_2\)`, r`\(s^2\) row: \(a_1s^2+K=0\Rightarrow\omega=\sqrt{K/a_1}=\sqrt{a_2}\)`],
        work: [
          r`\(s^3:\ 1,\ ${A.a2c}\); \(\ s^2:\ ${A.a1c},\ K\)`,
          r`\(s^1:\ \dfrac{${A.a1c}\cdot${A.a2c}-K}{${A.a1c}}=0\Rightarrow K=${A.a1c}\cdot${A.a2c}=${A.Kc}\)`,
          r`\(${A.a1c}s^2+${A.Kc}=0\Rightarrow\omega=\sqrt{\dfrac{${A.Kc}}{${A.a1c}}}=\sqrt{${A.a2c}}=${n(A.wc)}\)`,
          r`gain margin of the design: \(\dfrac{${A.Kc}}{${n(A.K)}}=${n(A.Kc / A.K, 3)}\)`,
        ],
        therefore: r`The locus crosses the \(j\omega\) axis at \(\pm j${n(A.wc)}\) rad/s when \(K=${A.Kc}\).`,
      }),
      draws: 'The crossing is marked.', pulse: ['sp'],
    },
  ],

  plots: [
    {
      id: 'sp', title: 's-plane: your sketch, the ζ line and the test point', h: 400, measure: true, hover: 's',
      // Learn mode: ∠G under the cursor from the start (it helps with the sketch); K only once you have measured it.
      loop: ({ p }) => ({ poles: polesOf(p), zeros: [], k: 1 }), gauges: { gainAfter: 'dist' },
      legend: [['--b', 'open-loop poles'], ['--a', 'your sketch'], ['--locus', 'true locus'], ['--d', 'closed-loop poles']],
      draw(cv, { p, A, v, done, fin, answer }) {
        const vw = VIEW(p), f = frame(cv, vw.x, vw.y, { xl: 'σ', equal: true });
        if (done('sketch')) {
          const mine = answer('locus');
          (Array.isArray(mine) ? mine : []).forEach(s => line(f, s.map(q => q[0]), s.map(q => q[1]), css('--a'), 2, [1, 0]));
          drawBranches(f, branches(p), css('--locus'), 3);
        }
        polesOf(p).forEach(q => mark(f, q[0], q[1], 'x', css('--b')));
        if (!done('zline')) return f;
        zetaRay(f, p.zeta, css('--axis'));
        text(f, -A.r * 1.9 * p.zeta, A.r * 1.9 * Math.sqrt(1 - p.zeta * p.zeta), `ζ = ${p.zeta}`, css('--muted'), 8, 0);
        if (done('probe')) {
          // The rays you measured: angles while finding s1, lengths once K is found.
          const t = [A.s1re, A.s1im];
          polesOf(p).forEach(q => {
            line(f, [q[0], t[0]], [0, t[1]], css('--b'), 1.2, [5, 3]);
            if (done('dist')) text(f, q[0], 0, `${nt(cabs(csub(t, q)), 3)}`, css('--b'), 4, 16);
          });
          [1, -1].forEach(sg => mark(f, A.s1re, sg * A.s1im, 'target', css('--target')));
        }
        if (done('cross')) { [1, -1].forEach(sg => mark(f, 0, sg * A.wc, 'target', css('--target'))); text(f, 0, A.wc, `K = ${nt(A.Kc)}`, css('--target'), 14, 4); }
        if (done('dist')) roots(padd(den(p), [v.K])).forEach(q => { if (done('third') || Math.abs(q[1]) > 1e-6) mark(f, q[0], q[1], 'dot', css('--d'), 6); });
        return f;
      },
    },
    {
      id: 'step', title: 'Closed-loop step response with your K', h: 210,
      legend: [['--a', 'c(t)'], ['--locus', 'pure 2nd order with the same ζ, ωn']],
      draw(cv, { p, A, v, done }) {
        const T = Math.min(30, 9 / Math.abs(A.s1re)), s = sim([v.K], padd(den(p), [v.K]), () => 1, T, 2400), wn = A.r;
        const ref = sim([wn * wn], [1, 2 * p.zeta * wn, wn * wn], () => 1, T, 1200), ok = done('dist');
        const f = timePlot(cv, s.T, ok ? [{ y: s.T.map(() => 1), col: css('--axis'), w: 1, dash: [4, 4] }, { x: ref.T, y: ref.Y, col: css('--locus'), w: 2 }, { y: s.Y, col: css('--a') }] : [], { hi: 1.5, clamp: [-1.5, 3.5] });
        if (!ok) note(f, 'Find K to close the loop.');
        else text(f, T, Math.max(...s.Y), `overshoot ${((Math.max(...s.Y) - 1) * 100).toFixed(1)} %`, css('--a'), -8, 14, 'right');
        return f;
      },
    },
  ],

  controls: [
    { id: 'K', label: 'K', min: 0.1, max: (p, A) => 1.4 * A.Kc, step: (p, A) => A.Kc / 400, init: (p, A) => A.K },
  ],
  readout: ({ p, A, v }) => {
    const rs = roots(padd(den(p), [v.K])), top = rs.reduce((m, q) => (q[1] > m[1] ? q : m), [0, -1]);
    const z = top[1] > 1e-6 ? -top[0] / Math.hypot(top[0], top[1]) : 1;
    return `K = ${nt(v.K)}   (your design ${nt(A.K)}, limit ${nt(A.Kc)})\npoles: ${pol(rs)}\ndominant ζ = ${nt(z, 3)}`;
  },
  controlsNote: 'The third pole speeds the response up slightly compared with the pure second-order curve, because it is far to the left. Raise K and the pair slides along the locus toward the jω axis: ζ drops and the overshoot grows.',

  remember: [
    r`\(\zeta=\cos\theta\) from the negative real axis (\(\sin\beta\) from the \(j\omega\) axis). \(\zeta=0.5\) is \(60^\circ\).`,
    r`Angle condition picks the point: \(\sum\angle\text{zeros}-\sum\angle\text{poles}=\pm180^\circ\). It never involves \(K\).`,
    r`Magnitude condition gives the gain: \(K=\dfrac{\prod\text{distances from poles}}{\prod\text{distances from zeros}}\).`,
    r`With \(n-m\ge2\) the closed-loop poles always sum to the open-loop poles. That finds the last pole for free.`,
    r`For \(s^3+a_1s^2+a_2s+K\): crossing at \(K=a_1a_2\), \(\omega=\sqrt{a_2}\).`,
  ],
};
