// Day 8: root locus gain for a given damping ratio. K / (s (s+p1) (s+p2)): zeta line, angle condition, K from distances.
import {
  F, n, nt, dg, pick, C, pmul, padd, roots, sim, memo, deg, rad, cabs, csub, wrap180,
  angleFrom, angleSum, pointOnZetaLine, locusBranches,
  frame, line, text, note, mark, zetaRay, css, timePlot, drawBranches,
} from '../../../playground/kit.js';

const r = String.raw;
const den = p => pmul(pmul([1, 0], [1, p.p1]), [1, p.p2]);
const polesOf = p => [C(0), C(-p.p1), C(-p.p2)];
const Gtex = p => r`\dfrac{K}{s(s+${p.p1})(s+${p.p2})}`;
const dirOf = z => [-z, Math.sqrt(1 - z * z)];
const branches = p => memo(`d8${p.p1},${p.p2}`, () => locusBranches([1], den(p), 1e-2, 40 * (p.p1 + p.p2) * p.p1 * p.p2, 500));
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

  steps: [
    {
      id: 'zline', title: 'Draw the ζ line',
      do: p => r`Poles with damping ratio \(\zeta=${p.zeta}\) lie on a ray from the origin. Give its angle \(\theta\), measured from the <b>negative real axis</b>.`,
      formula: { name: 'Damping ratio as an angle', tex: r`\begin{gathered}\zeta=[[\cos]]\,\theta\ \ (\theta\text{ from the negative real axis})\\\zeta=[[\sin]]\,\beta\ \ (\beta\text{ from the }j\omega\text{ axis})\end{gathered}`, wrong: [r`\tan`, r`\sec`] },
      derivation: r`<p>A pole pair is \(s=-\zeta\omega_n\pm j\omega_n\sqrt{1-\zeta^2}\). Its distance from the origin is \(\omega_n\) and its real part is \(-\zeta\omega_n\), so the cosine of the angle from the negative real axis is \(\zeta\).</p>
        <p>Prof. Schwartz draws the same ray from the \(j\omega\) axis, where \(\sin\beta=\zeta\). Same line: \(\theta+\beta=90^\circ\).</p>`,
      fields: [F('theta', r`\(\theta\)`, (p, A) => A.theta, { unit: '°', tol: { abs: 0.5 } })],
      mistakes: [{ when: (v, p, A) => Math.abs(v.theta - (90 - A.theta)) < 0.5 && Math.abs(A.theta - 45) > 1, say: r`That is \(\sin^{-1}\zeta\), the angle from the \(j\omega\) axis. This box wants the angle from the negative real axis.` }],
      hints: [p => r`\(\theta=\cos^{-1}(${p.zeta})\)`],
      working: (p, A) => r`\[\theta=\cos^{-1}(${p.zeta})=${n(A.theta)}^\circ\] On the exam: lay the protractor on the negative real axis and rule a line at ${n(A.theta)}° through the origin.`,
      draws: 'The ζ line is ruled. A test point on it is unlocked under the plot.', pulse: ['sp'],
    },
    {
      id: 'probe', title: 'Find the point on the locus',
      do: r`Slide the test point along the ζ line (slider under the plots). At each position the plot shows the angle from every pole.
        Stop where they add to \(180^\circ\): that point satisfies the angle condition, so it is on the locus. Type it in.`,
      formula: { name: 'Angle condition', tex: r`\begin{gathered}\sum\angle(\text{from zeros})-\sum\angle(\text{from poles})\\=[[\pm180^\circ]]\end{gathered}`, wrong: [r`0^\circ`, r`\pm90^\circ`, r`\pm360^\circ`] },
      derivation: r`\(1+KG=0\) means \(KG(s)=-1\). The number \(-1\) has magnitude 1 and angle \(\pm180^\circ\). The angle part does not involve \(K\) at all, so it decides <i>which points</i> are on the locus. The magnitude part then says <i>what K</i> puts a pole there.`,
      fields: [F('s1re', 'dominant pole: Re', (p, A) => A.s1re, { tol: { abs: 0.04 } }), F('s1im', 'Im', (p, A) => A.s1im, { tol: { abs: 0.05 } })],
      mistakes: [{ when: (v, p, A) => Math.abs(v.s1re + A.s1re) < 0.04, say: 'The pole is in the left half plane: its real part is negative.' }],
      hints: [
        'On paper you would pick a point on the line, measure the three angles with the protractor, add them, and move the point until the sum is 180°.',
        p => r`By calculation: put \(s=x\,(-${p.zeta}+j${n(Math.sqrt(1 - p.zeta * p.zeta))})\) into \(\angle s+\angle(s+${p.p1})+\angle(s+${p.p2})=180^\circ\) and try values of \(x\).`,
      ],
      working: (p, A) => r`At \(s_1=${n(A.s1re)}+j${n(A.s1im)}\): \[${n(A.a0)}^\circ+${n(A.a1)}^\circ+${n(A.a2)}^\circ=${n(A.a0 + A.a1 + A.a2)}^\circ\]`,
      draws: 'The dominant poles are fixed on the locus.', pulse: ['sp'],
    },
    {
      id: 'dist', title: 'K from the product of distances',
      do: p => r`Measure (or calculate) the distance from each open-loop pole to \(s_1\), then use the magnitude condition. The ruler on the plot snaps to the marked points.`,
      formula: { name: 'Magnitude condition', tex: r`K=\dfrac{\prod[[\text{distances from the poles}]]}{\prod[[\text{distances from the zeros}]]}`, wrong: [r`\text{angles from the poles}`, r`\text{real parts of the poles}`] },
      derivation: r`\(|KG(s_1)|=1\) with \(G=\dfrac{1}{s(s+p_1)(s+p_2)}\) gives \(K=|s_1|\,|s_1+p_1|\,|s_1+p_2|\). Each factor is the length of the vector from a pole to \(s_1\). With no zeros the bottom is 1.`,
      fields: [
        F('d0', 'from 0', (p, A) => A.d0, { tol: { rel: 0.025 } }), F('d1', p => `from −${p.p1}`, (p, A) => A.d1, { tol: { rel: 0.025 } }),
        F('d2', p => `from −${p.p2}`, (p, A) => A.d2, { tol: { rel: 0.025 } }), F('K', r`\(K\)`, (p, A) => A.K, { tol: { rel: 0.04 } }),
      ],
      hints: [(p, A) => r`\(|s_1+${p.p1}|=\sqrt{(${p.p1}${n(A.s1re)})^2+${n(A.s1im)}^2}\)`, 'Multiply the three lengths.'],
      working: (p, A) => r`\[K=${n(A.d0)}\times${n(A.d1)}\times${n(A.d2)}=${n(A.K)}\]`,
      draws: 'The three distances are drawn, and the loop is closed with your K.', pulse: ['sp', 'step'],
    },
    {
      id: 'third', title: 'The third closed-loop pole',
      do: 'Two poles are known. Find the third without solving the cubic.',
      formula: { name: 'Sum of the closed-loop poles', tex: r`\begin{gathered}\sum\text{closed-loop poles}=\sum[[\text{open-loop poles}]]\\\text{when }n-m\ge[[2]]\end{gathered}`, wrong: [r`\text{zeros}`, '1', '0'] },
      derivation: r`The sum of the roots of \(s^n+a_1s^{n-1}+\dots\) is \(-a_1\). Adding \(K\,N(s)\) to \(D(s)\) cannot change the \(s^{n-1}\) coefficient when \(N\) is at least two degrees lower, so the sum of the poles stays put as \(K\) changes. When two poles move right, the third must move left.`,
      fields: [F('third', 'third pole at s =', (p, A) => A.third, { tol: { abs: 0.08 } })],
      hints: [(p, A) => r`Open-loop poles sum to \(${-(p.p1 + p.p2)}\). The complex pair contributes \(2\times(${n(A.s1re)})\).`],
      working: (p, A) => r`\[0-${p.p1}-${p.p2}=2(${n(A.s1re)})+s_3\ \Rightarrow\ s_3=${n(A.third)}\] It is ${n(Math.abs(A.third / A.s1re), 2)} times further left than the pair, so the pair dominates.`,
      draws: 'The third pole is marked.', pulse: ['sp'],
    },
    {
      id: 'cross', title: 'Where the locus crosses the jω axis',
      do: (p, A) => r`Characteristic equation: \(s^3+${A.a1c}s^2+${A.a2c}s+K=0\). Use Routh (Day 6).`,
      formula: { name: 'Cubic on the stability limit', tex: r`\begin{gathered}s^3+a_1s^2+a_2s+K=0\ \text{on the stability limit:}\\K_{crit}=[[a_1a_2]],\qquad\omega=\sqrt{[[a_2]]}\end{gathered}`, wrong: ['a_1', 'a_1/a_2', 'a_1+a_2'] },
      fields: [F('Kc', r`\(K\)`, (p, A) => A.Kc), F('wc', r`\(\omega\)`, (p, A) => A.wc, { unit: 'rad/s' })],
      hints: [(p, A) => r`\(s^1\) row: \(\dfrac{${A.a1c}\cdot${A.a2c}-K}{${A.a1c}}=0\). Then \(${A.a1c}s^2+K=0\).`],
      working: (p, A) => r`\[K=${A.a1c}\cdot${A.a2c}=${A.Kc},\qquad ${A.a1c}s^2+${A.Kc}=0\ \Rightarrow\ \omega=\sqrt{${A.a2c}}=${n(A.wc)}\ \text{rad/s}\]
        Gain margin of your design: \(${A.Kc}/${n(A.K)}=${n(A.Kc / A.K, 3)}\).`,
      draws: 'The crossing is marked.', pulse: ['sp'],
    },
  ],

  plots: [
    {
      id: 'sp', title: 's-plane: the locus, the ζ line and your test point', h: 400, measure: true,
      legend: [['--b', 'open-loop poles'], ['--locus', 'root locus'], ['--a', 'test point'], ['--d', 'closed-loop poles']],
      draw(cv, { p, A, v, done, fin }) {
        const f = frame(cv, [-p.p2 - 1.5, 1.8], [-A.wc - 1, A.wc + 1], { xl: 'σ', equal: true });
        drawBranches(f, branches(p), css('--locus'), 3);
        polesOf(p).forEach(q => mark(f, q[0], q[1], 'x', css('--b')));
        if (!done('zline')) return f;
        zetaRay(f, p.zeta, css('--axis'));
        text(f, -A.r * 1.9 * p.zeta, A.r * 1.9 * Math.sqrt(1 - p.zeta * p.zeta), `ζ = ${p.zeta}`, css('--muted'), 8, 0);
        const dir = dirOf(p.zeta), t = done('dist') ? [A.s1re, A.s1im] : [v.r * dir[0], v.r * dir[1]];
        const angs = polesOf(p).map(q => angleFrom(q, t)), col = done('dist') ? css('--b') : css('--a');
        polesOf(p).forEach((q, i) => {
          line(f, [q[0], t[0]], [0, t[1]], col, 1.2, [5, 3]);
          text(f, q[0], 0, done('dist') ? `${nt(cabs(csub(t, q)), 3)}` : `${nt(angs[i], 3)}°`, col, 4, 16);
        });
        if (!done('dist')) {
          mark(f, t[0], t[1], 'dot', css('--a'), 6);
          const sum = angs.reduce((a, b) => a + b, 0);
          text(f, f.xr[0], f.yr[1], `Σ angles = ${sum.toFixed(1)}°  (need 180°)`, Math.abs(sum - 180) < 0.6 ? css('--c') : css('--a'), 8, 16);
        }
        if (done('probe')) [1, -1].forEach(sg => mark(f, A.s1re, sg * A.s1im, 'target', css('--target')));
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
    { id: 'r', label: 'test point: distance from the origin along the ζ line', min: 0.05, max: (p, A) => Math.max(2.5 * A.r, 3), step: 0.005, init: (p, A) => +(0.45 * A.r).toFixed(2), after: 'zline' },
    { id: 'K', label: 'K', min: 0.1, max: (p, A) => 1.4 * A.Kc, step: (p, A) => A.Kc / 400, init: (p, A) => A.K },
  ],
  readout: ({ p, A, v, fin }) => {
    const dir = dirOf(p.zeta), t = [v.r * dir[0], v.r * dir[1]], sum = -angleSum(polesOf(p), [], t), rs = roots(padd(den(p), [v.K]));
    return `test point ${nt(t[0], 3)} + j${nt(t[1], 3)}:  Σ angles = ${sum.toFixed(2)}°  ${Math.abs(wrap180(sum - 180)) < 0.6 ? '<span class="ok">on the locus</span>' : '<span class="bad">not on the locus</span>'}${fin ? `\nK = ${nt(v.K)}:  poles ${pol(rs)}` : ''}`;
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
