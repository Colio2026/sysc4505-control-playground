// A4 Q1: PID by coefficient matching (notes p.50), then the disturbance by the final value theorem (notes p.51).
import {
  F, W, Grid, n, nt, dg, pick, roots, sim,
  frame, line, text, note, mark, css, timePlot, zetaRay, wnCircle,
} from '../../../playground/kit.js';

const r = String.raw;
const Gtex = p => r`\dfrac{${p.K}}{s(s+${p.p})}`;
// Closed-loop characteristic polynomial s^3 + (p + K kD) s^2 + K kP s + K kI.
const charPoly = (p, kD, kP, kI) => [1, p.p + p.K * kD, p.K * kP, p.K * kI];
const polesText = rs => rs.map(q => (Math.abs(q[1]) < 1e-9 ? nt(q[0], 3) : `${nt(q[0], 3)} ${q[1] < 0 ? '−' : '+'} j${nt(Math.abs(q[1]), 3)}`)).join(',  ');

function solve(p) {
  const tz = 2 * p.zeta * p.wn, w2 = p.wn * p.wn;
  const D = [1, tz + p.s3, w2 + tz * p.s3, w2 * p.s3];
  const kD = (D[1] - p.p) / p.K, kP = D[2] / p.K, kI = D[3] / p.K;
  return {
    ca: p.p, cb: p.K, cc: p.K, cd: p.K,
    re: -p.zeta * p.wn, im: p.wn * Math.sqrt(1 - p.zeta * p.zeta),
    tz, w2, D, kD, kP, kI,
    num: [p.K, 0], css: 0, pdOffset: 1 / kP, pdDen: [1, p.p + p.K * kD, p.K * kP],
  };
}

// The assignment's figure: R -> (+/-) -> Gc -> (+ Td) -> plant -> C, unity feedback.
function diagram(p) {
  const { svgOpen, svgClose, block, wire, txt, sumj, dot } = dg, y = 62;
  let s = txt(10, y + 5, 'R(s)', { anchor: 'start' });
  const s1 = 74, gc = block(146, y, 'Gc(s)'), s2 = 228, pl = block(316, y, { n: `${p.K}`, d: `s(s + ${p.p})` });
  s += wire([[44, y], [s1 - 11, y]]) + sumj(s1, y, { l: '+', b: '−' });
  s += wire([[s1 + 11, y], [gc.l, y]]) + gc.svg + wire([[gc.r, y], [s2 - 11, y]]) + sumj(s2, y, { l: '+', t: '+' });
  s += txt(s2, 14, 'Td(s)') + wire([[s2, 20], [s2, y - 11]]);
  s += wire([[s2 + 11, y], [pl.l, y]]) + pl.svg;
  const tap = pl.r + 30, end = tap + 40, fy = y + 52;
  s += wire([[pl.r, y], [end, y]]) + dot(tap, y) + txt(end + 6, y + 5, 'C(s)', { anchor: 'start' });
  s += wire([[tap, y], [tap, fy], [s1, fy], [s1, y + 11]]);
  s += txt(146, y - 30, 'compensator', { size: 12 });
  return svgOpen(end + 50, fy + 12) + s + svgClose;
}

export default {
  id: 'a4q1',
  title: 'PID: pole placement and a step disturbance',
  source: 'Assignment 4, Q1',
  tagline: 'Three gains, three coefficients: put every closed-loop pole exactly where you want it, then watch the integrator erase a disturbance.',
  params: {
    pdf: { K: 2, p: 2, zeta: 0.707, wn: 2, s3: 4 },
    remix: rng => {
      const p = { K: pick(rng, [1, 2, 4, 5]), p: pick(rng, [1, 2, 3, 4]), zeta: pick(rng, [0.5, 0.6, 0.707, 0.8]), wn: pick(rng, [2, 3, 4]), s3: pick(rng, [3, 4, 5, 6, 8, 10]) };
      const A = solve(p);
      return A.kD > 0.1 && p.s3 > 1.4 * p.zeta * p.wn ? p : null;
    },
  },
  key: { re: -1.414, im: 1.414, D: [1, 6.828, 15.31, 16], kD: 2.414, kP: 7.656, kI: 8, css: 0, pdOffset: 0.1306 },
  solve,

  problem: p => diagram(p) + r`<p>\(T_d(s)\) is a disturbance at the plant input. Design a PID compensator \(G_c(s)\) so that the steady-state value of \(c\)
    is unaffected by a step change in \(T_d\), and the closed-loop poles are at \(\zeta=${n(p.zeta)}\), \(\omega_n=${n(p.wn)}\) and at \(s=-${n(p.s3)}\).
    Use the final value theorem to show that a unit step \(T_d(s)\) has no effect on the steady-state value of \(c\).</p>`,

  intro: r`A motor or a heater is never alone: a load torque, a draught, a bump in supply voltage pushes on the plant input. That is \(T_d\).
    A proportional or PD controller fights it but always leaves a steady offset, because some error is needed to make the opposing push.
    The integral term keeps pushing until the error is exactly zero, which is the only way to cancel a constant disturbance.
    The price is one more pole (the loop becomes third order), so the spec names where the third pole goes, and the three gains are found by matching the three coefficients (notes p.50).`,
  insights: {
    gc: r`The integrator puts a pole of \(G_c\) at the origin. With the plant's own \(1/s\) the loop is now type 2: that extra \(s\) in the denominator is what will cancel the disturbance.`,
    char: (p, A) => r`Each gain owns one coefficient: \(k_D\) the \(s^2\) term, \(k_P\) the \(s\) term, \(k_I\) the constant. Three knobs, three coefficients: any third-order pole pattern can be reached. A PD controller would give only two knobs for a second-order loop.`,
    poles: (p, A) => r`\(s=${n(A.re)}\pm j${n(A.im)}\): on its own, \(\zeta=${n(p.zeta)}\) gives about ${n(100 * Math.exp(-Math.PI * p.zeta / Math.sqrt(1 - p.zeta * p.zeta)), 2)}% overshoot, and the decay rate \(\zeta\omega_n=${n(-A.re)}\) gives a 2% settling time near \(4/${n(-A.re)}=${n(4 / -A.re, 3)}\) s.`,
    quad: (p, A) => r`\(s^2+${n(A.tz)}s+${n(A.w2)}\) is the dominant pair as a factor of the characteristic polynomial. Its middle coefficient is the damping (\(2\zeta\omega_n\)), its last the speed squared (\(\omega_n^2\)).`,
    D: (p, A) => (p.s3 / -A.re >= 5
      ? r`The pole at \(s=-${n(p.s3)}\) is ${n(p.s3 / (-A.re), 2)} times further left than the pair, so it dies out quickly and the response looks second order. The integrator made the loop third order; the spec had to say where the extra pole goes.`
      : r`The pole at \(s=-${n(p.s3)}\) is only ${n(p.s3 / (-A.re), 2)} times further left than the pair (the usual rule for ignoring a pole is 5 times), so it still shapes the response a little: the overshoot and settling time will not be exactly the second-order values. The integrator made the loop third order; the spec had to say where the extra pole goes.`),
    gains: (p, A) => r`\(k_D=${n(A.kD)}\), \(k_P=${n(A.kP)}\), \(k_I=${n(A.kI)}\) put all three poles exactly on target: no trial and error, no root locus. The \(s=-${n(p.s3)}\) pole is what the integrator costs.`,
    CTd: (p, A) => r`The \(s\) on top is a zero of \(C/T_d\) at the origin. It came from the integrator: \(G_c\) has \(1/s\), so clearing it multiplies the disturbance path by \(s\). A zero at \(s=0\) blocks anything constant.`,
    css: r`\(c_{ss}=0\): a constant disturbance is cancelled completely. The integrator keeps growing its output until it exactly matches \(-T_d\), and only then can the error be zero. The disturbance still causes a bump while the integrator catches up (see the plot).`,
    pd: (p, A) => r`Without \(k_I\) the disturbance leaves \(c_{ss}=1/k_P=${n(A.pdOffset)}\) for every unit of \(T_d\). More \(k_P\) shrinks it but never removes it, and a big \(k_P\) costs damping. That offset is the reason for the I in PID.`,
  },

  steps: [
    {
      id: 'gc', title: 'The PID compensator',
      do: r`Write the PID compensator \(G_c(s)\) as one fraction.`,
      build: { tex: r`G_c(s)=k_P+\dfrac{k_I}{s}+k_Ds=\dfrac{[[k_Ds^2+k_Ps+k_I]]}{[[s]]}`, wrong: ['k_Ps^2+k_Ds+k_I', 'k_Ds^2+k_Ps', 's^2', '1'] },
      derivation: r`<p>Proportional pushes with the error now, integral with the error piled up, derivative with how fast the error changes (notes p.47):</p>
        \[G_c(s)=k_P+\frac{k_I}{s}+k_Ds\]
        <p class="lbl">common denominator \(s\)</p>\[G_c(s)=\frac{k_Ps}{s}+\frac{k_I}{s}+\frac{k_Ds^2}{s}=\frac{k_Ds^2+k_Ps+k_I}{s}\]`,
      hints: [r`Put all three terms over the denominator \(s\).`, r`\(k_P=\dfrac{k_Ps}{s}\) and \(k_Ds=\dfrac{k_Ds^2}{s}\).`],
      working: () => W({
        given: r`PID: proportional \(k_P\), integral \(k_I/s\), derivative \(k_Ds\)`,
        need: r`\(G_c(s)\) as one fraction`,
        formulas: r`\(G_c(s)=k_P+\dfrac{k_I}{s}+k_Ds\)`,
        work: [
          r`write each term over \(s\): \(k_P=\dfrac{k_Ps}{s}\), \(\ k_Ds=\dfrac{k_Ds^2}{s}\)`,
          r`add: \(G_c(s)=\dfrac{k_Ds^2+k_Ps+k_I}{s}\)`,
        ],
        therefore: r`\(G_c(s)=\dfrac{k_Ds^2+k_Ps+k_I}{s}\): two zeros and a pole at the origin.`,
      }),
      draws: 'The plant poles are on the s-plane.', pulse: ['sp'],
    },
    {
      id: 'char', title: 'Characteristic equation with the gains',
      do: p => r`Write \(1+G_c(s)G(s)=0\) for \(G(s)=${Gtex(p)}\) in the form \(s^3+(\alpha+\beta k_D)s^2+\gamma k_P\,s+\delta k_I=0\). Give \(\alpha,\ \beta,\ \gamma,\ \delta\).`,
      formula: { name: 'Closed-loop characteristic equation', tex: r`1+[[G_c(s)G(s)]]=0`, wrong: ['G_c(s)', r`G(s)H(s)`, r`\dfrac{G}{1+G}`] },
      derivation: r`<p class="lbl">unity feedback (notes p.50)</p>\[\frac{C}{R}=\frac{G_cG}{1+G_cG}\]<p>The closed-loop poles are the roots of \(1+G_cG=0\) once every fraction is cleared.</p>`,
      fields: [Grid('coefficients', 4, [
        F('ca', r`\(\alpha\)`, (p, A) => A.ca), F('cb', r`\(\beta\)`, (p, A) => A.cb),
        F('cc', r`\(\gamma\)`, (p, A) => A.cc), F('cd', r`\(\delta\)`, (p, A) => A.cd),
      ], { heads: ['α', 'β', 'γ', 'δ'], short: 'coefficients' })],
      mistakes: [{ when: (v, p) => Math.abs(v.ca) < 1e-9 && p.p !== 0, say: r`The plant's \(s(s+p)\) times the controller's \(s\) gives \(s^3+p\,s^2\): the plant already puts a number in front of \(s^2\).` }],
      hints: [r`Multiply \(1+G_cG=0\) through by every denominator: \(s\cdot s(s+p)\).`, p => r`\(s^2(s+${p.p})+${p.K}(k_Ds^2+k_Ps+k_I)=0\). Expand and collect powers of \(s\).`],
      working: (p, A) => W({
        given: r`\(G_c=\dfrac{k_Ds^2+k_Ps+k_I}{s}\), \(G=${Gtex(p)}\)`,
        need: r`\(1+G_cG=0\) as \(s^3+(\alpha+\beta k_D)s^2+\gamma k_Ps+\delta k_I=0\)`,
        formulas: r`characteristic equation: \(1+G_c(s)G(s)=0\)`,
        work: [
          r`\(G_cG=\dfrac{k_Ds^2+k_Ps+k_I}{s}\cdot\dfrac{${p.K}}{s(s+${p.p})}\)`,
          r`\(G_cG=\dfrac{${p.K}(k_Ds^2+k_Ps+k_I)}{s^2(s+${p.p})}\)`,
          r`\(1+G_cG=0\), multiply by \(s^2(s+${p.p})\):`,
          r`\(s^2(s+${p.p})+${p.K}(k_Ds^2+k_Ps+k_I)=0\)`,
          r`expand: \(s^2(s+${p.p})=s^3+${p.p}s^2\)`,
          r`expand: \(${p.K}(k_Ds^2+k_Ps+k_I)=${p.K}k_Ds^2+${p.K}k_Ps+${p.K}k_I\)`,
          r`collect \(s^2\): \(${p.p}s^2+${p.K}k_Ds^2=(${p.p}+${p.K}k_D)s^2\)`,
          r`\(s^3+(${p.p}+${p.K}k_D)s^2+${p.K}k_Ps+${p.K}k_I=0\)`,
        ],
        therefore: r`\(\alpha=${A.ca}\), \(\beta=${A.cb}\), \(\gamma=${A.cc}\), \(\delta=${A.cd}\): the characteristic equation is \(s^3+(${p.p}+${p.K}k_D)s^2+${p.K}k_Ps+${p.K}k_I=0\).`,
      }),
    },
    {
      id: 'poles', title: 'Dominant poles from ζ and ωn',
      do: p => r`Where are the closed-loop poles with \(\zeta=${n(p.zeta)}\) and \(\omega_n=${n(p.wn)}\)? Give the one in the upper half plane.`,
      formula: { name: 'Second-order poles', tex: r`s=-[[\zeta\omega_n]]\pm j\,\omega_n\sqrt{[[1-\zeta^2]]}`, wrong: [r`\omega_n`, r`1+\zeta^2`, r`1-\zeta`] },
      derivation: r`<p class="lbl">roots of \(s^2+2\zeta\omega_ns+\omega_n^2\)</p>\[s=\frac{-2\zeta\omega_n\pm\sqrt{4\zeta^2\omega_n^2-4\omega_n^2}}{2}=-\zeta\omega_n\pm j\,\omega_n\sqrt{1-\zeta^2}\]
        <p>On the s-plane: distance \(\omega_n\) from the origin, on the ray at \(\theta\) from the negative real axis with \(\cos\theta=\zeta\) (the \(\zeta\) line).</p>`,
      fields: [F('re', r`\(\text{Re}\,s\)`, (p, A) => A.re), F('im', r`\(\text{Im}\,s\)`, (p, A) => A.im)],
      mistakes: [{ when: (v, p) => Math.abs(v.im - p.wn) < 1e-3, say: r`\(\omega_n\) is the distance from the origin, not the height. The height is \(\omega_n\sqrt{1-\zeta^2}\).` }],
      hints: [r`Real part: \(-\zeta\omega_n\). Imaginary part: \(\omega_n\sqrt{1-\zeta^2}\).`, p => r`\(\zeta\omega_n=${n(p.zeta)}\cdot${n(p.wn)}\), \(\ 1-\zeta^2=1-${n(p.zeta)}^2\).`],
      working: (p, A) => W({
        given: r`\(\zeta=${n(p.zeta)}\), \(\omega_n=${n(p.wn)}\)`,
        need: r`the dominant closed-loop poles`,
        formulas: r`\(s_{1,2}=-\zeta\omega_n\pm j\,\omega_n\sqrt{1-\zeta^2}\)`,
        work: [
          r`real part: \(-\zeta\omega_n=-${n(p.zeta)}\cdot${n(p.wn)}=${n(A.re)}\)`,
          r`\(1-\zeta^2=1-${n(p.zeta * p.zeta)}=${n(1 - p.zeta * p.zeta)}\)`,
          r`\(\sqrt{${n(1 - p.zeta * p.zeta)}}=${n(Math.sqrt(1 - p.zeta * p.zeta))}\)`,
          r`imaginary part: \(${n(p.wn)}\cdot${n(Math.sqrt(1 - p.zeta * p.zeta))}=${n(A.im)}\)`,
        ],
        therefore: r`\(s_{1,2}=${n(A.re)}\pm j${n(A.im)}\).`,
      }),
      draws: 'The ζ line, the ωn circle and your target poles are drawn.', pulse: ['sp'],
    },
    {
      id: 'quad', title: 'The desired quadratic',
      do: r`Write the factor of the characteristic polynomial that has these two poles as roots.`,
      formula: { name: 'Second-order characteristic polynomial', tex: r`s^2+[[2\zeta\omega_n]]\,s+[[\omega_n^2]]`, wrong: [r`\zeta\omega_n`, r`\omega_n`, r`2\omega_n`] },
      fields: [Grid('quadratic', 3, [{ given: '1' }, F('q1', '', (p, A) => A.tz), F('q0', '', (p, A) => A.w2)], { heads: ['s²', 's¹', 's⁰'], short: 'quadratic' })],
      mistakes: [{ when: (v, p, A) => Math.abs(v.q1 - A.tz / 2) < 1e-3, say: r`The middle coefficient is \(2\zeta\omega_n\), twice the real part's size.` }],
      hints: [r`\((s-s_1)(s-\bar s_1)=s^2+2\zeta\omega_ns+\omega_n^2\).`, p => r`\(2\zeta\omega_n=2\cdot${n(p.zeta)}\cdot${n(p.wn)}\), \(\omega_n^2=${n(p.wn)}^2\).`],
      working: (p, A) => W({
        given: r`\(\zeta=${n(p.zeta)}\), \(\omega_n=${n(p.wn)}\), poles \(${n(A.re)}\pm j${n(A.im)}\)`,
        need: r`the quadratic with these roots`,
        formulas: r`\((s-s_1)(s-\bar s_1)=s^2+2\zeta\omega_ns+\omega_n^2\)`,
        work: [
          r`\(2\zeta\omega_n=2\cdot${n(p.zeta)}\cdot${n(p.wn)}=${n(A.tz)}\)`,
          r`\(\omega_n^2=${n(p.wn)}^2=${n(A.w2)}\)`,
          r`check: \(-${n(A.tz)}/2=${n(A.re)}\), the real part found above`,
        ],
        therefore: r`The dominant pair is the factor \(s^2+${n(A.tz)}s+${n(A.w2)}\).`,
      }),
    },
    {
      id: 'D', title: 'Desired characteristic polynomial',
      do: p => r`Multiply in the third pole at \(s=-${n(p.s3)}\). Give the desired polynomial \(D(s)\) term by term.`,
      formula: { name: 'Desired characteristic polynomial', tex: r`D(s)=\big(s^2+2\zeta\omega_ns+\omega_n^2\big)\,[[(s-s_3)]]`, wrong: ['(s+s_3)', 's_3', '(s-s_3)^2'] },
      fields: [Grid('D(s)', 4, [{ given: '1' }, F('d2', '', (p, A) => A.D[1]), F('d1', '', (p, A) => A.D[2]), F('d0', '', (p, A) => A.D[3])], { heads: ['s³', 's²', 's¹', 's⁰'], short: 'D(s)' })],
      mistakes: [
        { when: (v, p, A) => Math.abs(v.d1 - (A.w2 + A.tz)) < 1e-2, say: (v, p) => r`In the \(s\) term, \(${n(p.wn * p.wn)}\cdot s\) is one piece; the other is \(2\zeta\omega_n s\cdot${n(p.s3)}\). Multiply every term by every term.` },
        { when: (v, p, A) => Math.abs(v.d0 - A.w2) < 1e-6, say: (v, p) => r`The constant is \(\omega_n^2\cdot${n(p.s3)}\): the last term of each factor multiplied.` },
      ],
      hints: [r`Six products: each of the three terms of the quadratic times \(s\) and times the constant of \((s+s_3)\). Then collect powers of \(s\).`, (p, A) => r`\((s^2+${n(A.tz)}s+${n(A.w2)})(s+${n(p.s3)})\)`],
      working: (p, A) => W({
        given: r`dominant factor \(s^2+${n(A.tz)}s+${n(A.w2)}\), third pole \(s_3=-${n(p.s3)}\)`,
        need: r`\(D(s)\) as \(s^3+d_2s^2+d_1s+d_0\)`,
        formulas: r`\(D(s)=(s^2+2\zeta\omega_ns+\omega_n^2)(s-s_3)\)`,
        work: [
          r`\(D(s)=(s^2+${n(A.tz)}s+${n(A.w2)})(s+${n(p.s3)})\)`,
          r`expand: \(s^2\cdot s=s^3\), \(\ s^2\cdot${n(p.s3)}=${n(p.s3)}s^2\)`,
          r`\(${n(A.tz)}s\cdot s=${n(A.tz)}s^2\), \(\ ${n(A.tz)}s\cdot${n(p.s3)}=${n(A.tz * p.s3)}s\)`,
          r`\(${n(A.w2)}\cdot s=${n(A.w2)}s\), \(\ ${n(A.w2)}\cdot${n(p.s3)}=${n(A.D[3])}\)`,
          r`collect \(s^2\): \(${n(p.s3)}+${n(A.tz)}=${n(A.D[1])}\)`,
          r`collect \(s\): \(${n(A.tz * p.s3)}+${n(A.w2)}=${n(A.D[2])}\)`,
        ],
        therefore: r`\(D(s)=s^3+${n(A.D[1])}s^2+${n(A.D[2])}s+${n(A.D[3])}\).`,
      }),
      draws: 'The third target pole is marked.', pulse: ['sp'],
    },
    {
      id: 'gains', title: 'Match coefficients: kD, kP, kI',
      do: r`Choose \(k_D\), \(k_P\) and \(k_I\) so that the closed-loop characteristic polynomial is your \(D(s)\).`,
      formula: { name: 'Pole placement by coefficient matching', tex: r`s^3+(\alpha+\beta k_D)s^2+\gamma k_Ps+\delta k_I\equiv[[D(s)]]`, wrong: ['G(s)', 'G_c(s)', '0'] },
      derivation: r`<p>Two monic polynomials have the same roots exactly when every coefficient is the same. Each gain appears in only one coefficient, so each equation has one unknown (notes p.50: \(D(s)=(s+5)^3\) gave \(k_D=14\), \(k_P=75\), \(k_I=125\)).</p>`,
      fields: [F('kD', r`\(k_D\)`, (p, A) => A.kD), F('kP', r`\(k_P\)`, (p, A) => A.kP), F('kI', r`\(k_I\)`, (p, A) => A.kI)],
      mistakes: [
        { when: (v, p, A) => Math.abs(v.kD - A.D[1] / p.K) < 1e-3, say: (v, p) => r`The \(s^2\) coefficient is \(${p.p}+${p.K}k_D\): take the plant's \(${p.p}\) off first.` },
        { when: (v, p, A) => p.K !== 1 && Math.abs(v.kP - A.D[2]) < 1e-3, say: (v, p) => r`The \(s\) coefficient is \(${p.K}k_P\): divide by \(${p.K}\).` },
      ],
      hints: [r`Match \(s^2\), then \(s^1\), then \(s^0\). Each gives one gain.`, (p, A) => r`\(${p.p}+${p.K}k_D=${n(A.D[1])}\), \(\ ${p.K}k_P=${n(A.D[2])}\), \(\ ${p.K}k_I=${n(A.D[3])}\).`],
      working: (p, A) => W({
        given: [r`\(s^3+(${p.p}+${p.K}k_D)s^2+${p.K}k_Ps+${p.K}k_I\)`, r`\(D(s)=s^3+${n(A.D[1])}s^2+${n(A.D[2])}s+${n(A.D[3])}\)`],
        need: r`\(k_D\), \(k_P\), \(k_I\)`,
        formulas: r`same roots \(\iff\) same coefficients of every power of \(s\)`,
        work: [
          r`match \(s^2\): \(${p.p}+${p.K}k_D=${n(A.D[1])}\)`,
          r`\(k_D=\dfrac{${n(A.D[1])}-${p.p}}{${p.K}}=${n(A.kD)}\)`,
          r`match \(s^1\): \(${p.K}k_P=${n(A.D[2])}\)`,
          r`\(k_P=\dfrac{${n(A.D[2])}}{${p.K}}=${n(A.kP)}\)`,
          r`match \(s^0\): \(${p.K}k_I=${n(A.D[3])}\)`,
          r`\(k_I=\dfrac{${n(A.D[3])}}{${p.K}}=${n(A.kI)}\)`,
        ],
        therefore: r`\(G_c(s)=\dfrac{${n(A.kD)}s^2+${n(A.kP)}s+${n(A.kI)}}{s}\) puts the closed-loop poles at \(${n(A.re)}\pm j${n(A.im)}\) and \(-${n(p.s3)}\).`,
      }),
      draws: 'The closed-loop poles land on the targets; the PID zeros are drawn.', pulse: ['sp'],
    },
    {
      id: 'CTd', title: 'Transfer function from the disturbance',
      do: r`With \(r=0\), find \(C(s)/T_d(s)\) and write it over your \(D(s)\) as \(\dfrac{b_1s+b_0}{D(s)}\).`,
      formula: { name: 'Disturbance to output (notes p.51)', tex: r`\dfrac{C(s)}{T_d(s)}=\dfrac{[[G(s)]]}{1+G_c(s)G(s)}`, wrong: [r`G_c(s)G(s)`, r`G_c(s)`, '1'] },
      derivation: r`<p>From \(T_d\) the forward path is the plant alone, and the compensator sits in the feedback path (with the minus sign of the summing junction):</p>
        \[C=G\,(T_d-G_cC)\ \Rightarrow\ C\,(1+G_cG)=G\,T_d\ \Rightarrow\ \frac{C}{T_d}=\frac{G}{1+G_cG}\]
        <p>The denominator is the same \(1+G_cG\) as for \(C/R\): one loop, one set of poles.</p>`,
      fields: [Grid('numerator', 2, [F('b1', '', (p, A) => A.num[0]), F('b0', '', (p, A) => A.num[1])], { heads: ['s¹', 's⁰'], short: 'numerator' })],
      mistakes: [{ when: (v, p) => Math.abs(v.b1) < 1e-9 && Math.abs(v.b0 - p.K) < 1e-9, say: r`Clearing \(G_c\)'s denominator \(s\) multiplies the top by \(s\) too.` }],
      hints: [r`Multiply top and bottom of \(\dfrac{G}{1+G_cG}\) by \(s\cdot s(s+p)\).`, p => r`Top: \(\dfrac{${p.K}}{s(s+${p.p})}\cdot s^2(s+${p.p})\).`],
      working: (p, A) => W({
        given: r`\(G=${Gtex(p)}\), \(G_c=\dfrac{k_Ds^2+k_Ps+k_I}{s}\), \(r=0\)`,
        need: r`\(C(s)/T_d(s)\) over \(D(s)\)`,
        formulas: r`\(\dfrac{C}{T_d}=\dfrac{G}{1+G_cG}\)`,
        work: [
          r`\(\dfrac{C}{T_d}=\dfrac{\dfrac{${p.K}}{s(s+${p.p})}}{1+\dfrac{${p.K}(k_Ds^2+k_Ps+k_I)}{s^2(s+${p.p})}}\)`,
          r`multiply top and bottom by \(s^2(s+${p.p})\):`,
          r`top: \(\dfrac{${p.K}}{s(s+${p.p})}\cdot s^2(s+${p.p})=${p.K}s\)`,
          r`bottom: \(s^2(s+${p.p})+${p.K}(k_Ds^2+k_Ps+k_I)=D(s)\)`,
          r`\(\dfrac{C}{T_d}=\dfrac{${p.K}s}{s^3+${n(A.D[1])}s^2+${n(A.D[2])}s+${n(A.D[3])}}\)`,
        ],
        therefore: r`\(\dfrac{C(s)}{T_d(s)}=\dfrac{${p.K}s}{D(s)}\): \(b_1=${p.K}\), \(b_0=0\), a zero at the origin.`,
      }),
    },
    {
      id: 'css', title: 'Final value: unit step disturbance',
      do: r`\(T_d(s)=1/s\) and \(r=0\). Find the steady-state value of \(c\).`,
      formula: { name: 'Final value theorem', tex: r`c_{ss}=\lim_{s\to[[0]]}[[s]]\,C(s)`, wrong: [r`\infty`, '1', 's^2'] },
      derivation: r`<p>The final value theorem holds only if \(sC(s)\) has every pole in the left half plane. The poles of \(C/T_d\) are the ones you just placed, all in the left half plane, so it applies.</p>`,
      fields: [F('css', r`\(c_{ss}\)`, (p, A) => A.css)],
      mistakes: [
        { when: (v, p, A) => Math.abs(v.css - p.K / A.D[3]) < 1e-3, say: r`Keep the \(s\) on top of \(C/T_d\): it is still there when you put \(s=0\).` },
        { when: (v, p, A) => Math.abs(v.css - A.pdOffset) < 1e-3, say: r`That is the offset a PD controller would leave. Your \(G_c\) has \(k_I\).` },
      ],
      hints: [r`\(C(s)=\dfrac{C}{T_d}\cdot T_d(s)\). Multiply by \(s\), then put \(s=0\).`, p => r`\(s\cdot\dfrac{1}{s}\cdot\dfrac{${p.K}s}{D(s)}=\dfrac{${p.K}s}{D(s)}\).`],
      working: (p, A) => W({
        given: r`\(\dfrac{C}{T_d}=\dfrac{${p.K}s}{D(s)}\), \(T_d(s)=\dfrac{1}{s}\), all poles of \(D\) in the left half plane`,
        need: r`\(c_{ss}\)`,
        formulas: [r`final value theorem: \(c_{ss}=\lim_{s\to0}s\,C(s)\)`, r`\(C(s)=\dfrac{C}{T_d}\,T_d(s)\)`],
        work: [
          r`\(C(s)=\dfrac{${p.K}s}{D(s)}\cdot\dfrac{1}{s}\)`,
          r`\(s\,C(s)=s\cdot\dfrac{1}{s}\cdot\dfrac{${p.K}s}{D(s)}=\dfrac{${p.K}s}{D(s)}\)`,
          r`at \(s=0\): top \(${p.K}\cdot0=0\), bottom \(D(0)=${n(A.D[3])}\)`,
          r`\(c_{ss}=\dfrac{0}{${n(A.D[3])}}=0\)`,
        ],
        therefore: r`\(c_{ss}=0\): a unit step in \(T_d\) has no effect on the steady-state value of \(c\).`,
      }),
      draws: 'The disturbance response is drawn: a bump, then back to zero.', pulse: ['td'],
    },
    {
      id: 'pd', title: 'Why the integral term: the PD offset',
      do: r`Keep your \(k_P\) and \(k_D\) but set \(k_I=0\). What is the steady-state value of \(c\) for the same unit step \(T_d\)?`,
      formula: { name: 'Disturbance with a PD controller', tex: r`\dfrac{C}{T_d}\Big|_{k_I=0}=\dfrac{K}{s^2+(p+Kk_D)s+[[Kk_P]]}`, wrong: ['Kk_D', '0', 'k_I'] },
      fields: [F('pdOffset', r`\(c_{ss}\)`, (p, A) => A.pdOffset)],
      mistakes: [{ when: v => Math.abs(v.pdOffset) < 1e-9, say: r`Without \(k_I\) there is no \(1/s\) in \(G_c\), so no \(s\) appears on top of \(C/T_d\).` }],
      hints: [r`\(G_c=k_P+k_Ds\). Redo \(C/T_d=G/(1+G_cG)\), then the final value theorem.`, (p, A) => r`\(\dfrac{C}{T_d}=\dfrac{${p.K}}{s^2+${n(A.pdDen[1])}s+${n(A.pdDen[2])}}\). Put \(s=0\).`],
      working: (p, A) => W({
        given: r`\(G_c=k_P+k_Ds=${n(A.kP)}+${n(A.kD)}s\), \(G=${Gtex(p)}\), \(T_d=1/s\)`,
        need: r`\(c_{ss}\) with no integral term`,
        formulas: [r`\(\dfrac{C}{T_d}=\dfrac{G}{1+G_cG}\)`, r`final value theorem: \(c_{ss}=\lim_{s\to0}s\,C(s)\)`],
        work: [
          r`multiply top and bottom by \(s(s+${p.p})\):`,
          r`\(\dfrac{C}{T_d}=\dfrac{${p.K}}{s(s+${p.p})+${p.K}(k_Ds+k_P)}\)`,
          r`\(s(s+${p.p})+${p.K}k_Ds+${p.K}k_P=s^2+(${p.p}+${p.K}k_D)s+${p.K}k_P\)`,
          r`\(\dfrac{C}{T_d}=\dfrac{${p.K}}{s^2+${n(A.pdDen[1])}s+${n(A.pdDen[2])}}\)`,
          r`\(c_{ss}=\lim_{s\to0}s\cdot\dfrac{1}{s}\cdot\dfrac{${p.K}}{s^2+${n(A.pdDen[1])}s+${n(A.pdDen[2])}}=\dfrac{${p.K}}{${n(A.pdDen[2])}}\)`,
          r`\(c_{ss}=${n(A.pdOffset)}=\dfrac{1}{k_P}\)`,
        ],
        therefore: r`A PD controller leaves \(c_{ss}=1/k_P=${n(A.pdOffset)}\) per unit of disturbance; only the integral term brings it to 0.`,
      }),
      draws: 'The PD response is added: it settles at an offset.', pulse: ['td'],
    },
  ],

  plots: [
    {
      id: 'sp', title: 's-plane: target poles and the designed loop', h: 300, measure: true, hover: 's',
      legend: [['--axis', 'plant poles'], ['--target', 'target poles'], ['--a', 'closed-loop poles'], ['--c', 'PID zeros']],
      draw(cv, { p, A, v, done }) {
        const f = frame(cv, [-(p.s3 + 1.2), 1.2], [-p.wn * 1.35, p.wn * 1.35], { xl: 'σ', equal: true });
        mark(f, 0, 0, 'x', css('--axis')); mark(f, -p.p, 0, 'x', css('--axis'));
        if (!done('gc')) { note(f, 'Start with the compensator.'); return f; }
        if (done('poles')) {
          zetaRay(f, p.zeta, css('--muted')); wnCircle(f, p.wn, css('--muted'));
          mark(f, A.re, A.im, 'target', css('--target')); mark(f, A.re, -A.im, 'target', css('--target'));
          text(f, A.re, A.im, `${nt(A.re, 3)} + j${nt(A.im, 3)}`, css('--target'), 10, -8);
        }
        if (done('D')) { mark(f, -p.s3, 0, 'target', css('--target')); text(f, -p.s3, 0, `−${nt(p.s3)}`, css('--target'), -6, 18, 'center'); }
        if (done('gains')) {
          roots([A.kD, A.kP, A.kI]).forEach(q => mark(f, q[0], q[1], 'o', css('--c')));
          mark(f, 0, 0, 'x', css('--c'), 9);
          roots(charPoly(p, A.kD, A.kP, v.kI)).forEach(q => mark(f, q[0], q[1], 'dot', css('--a')));
          text(f, f.xr[0], f.yr[1], `kI = ${nt(v.kI, 3)}`, css('--a'), 8, 16);
        }
        return f;
      },
    },
    {
      id: 'td', title: 'Output c(t) for a unit step disturbance (r = 0)', h: 230,
      legend: [['--a', 'PID (your gains, kI from the slider)'], ['--b', 'PD (kI = 0)'], ['--axis', 'steady state']],
      draw(cv, { p, A, v, done }) {
        const T = Math.min(20, Math.max(5, 7 / Math.min(-A.re, p.s3)));
        if (!done('css')) { const f = frame(cv, [0, T], [-0.1, 0.3], { xl: 't (s)', yl: 'c(t)' }); note(f, 'Find the steady state of c to see the disturbance response.'); return f; }
        const s1 = sim(A.num, charPoly(p, A.kD, A.kP, v.kI), () => 1, T, 2000);
        const series = [{ y: s1.T.map(() => 0), col: css('--axis'), w: 1, dash: [4, 4] }, { y: s1.Y, col: css('--a') }];
        if (done('pd')) {
          const s0 = sim([p.K], A.pdDen, () => 1, T, 2000);
          series.push({ y: s0.T.map(() => A.pdOffset), col: css('--axis'), w: 1, dash: [4, 4] }, { y: s0.Y, col: css('--b'), dash: [6, 4] });
        }
        const f = timePlot(cv, s1.T, series, { lo: -0.02, hi: 0.05, clamp: [-2, 4], yl: 'c(t)' });
        text(f, T, 0, 'PID → 0', css('--a'), -6, -6, 'right');
        if (done('pd')) text(f, T, A.pdOffset, `PD → 1/kP = ${nt(A.pdOffset, 3)}`, css('--b'), -6, -6, 'right');
        return f;
      },
    },
  ],

  controls: [
    { id: 'kI', label: r`\(k_I\)`, min: 0, max: (p, A) => 2 * A.kI, step: (p, A) => A.kI / 100, init: (p, A) => A.kI, after: 'pd' },
  ],
  readout: ({ p, A, v, done }) => {
    if (!done('pd')) return 'The kᵢ slider unlocks at the end.';
    const rs = roots(charPoly(p, A.kD, A.kP, v.kI)), ok = rs.every(q => q[0] < -1e-6);
    return `kI = ${nt(v.kI, 4)}: ${ok ? 'stable' : 'unstable'}\npoles ${polesText(rs)}\nsteady-state c for a unit Td: ${v.kI > 1e-9 ? '0' : nt(A.pdOffset)}`;
  },
  controlsNote: 'Any kᵢ above zero removes the offset in the end; a small kᵢ leaves a slow pole near the origin, so the disturbance takes a long time to die out. Too much kᵢ and the poles head for the jω axis.',

  remember: [
    r`PID: \(G_c=k_P+\dfrac{k_I}{s}+k_Ds=\dfrac{k_Ds^2+k_Ps+k_I}{s}\). Each gain owns one coefficient of the characteristic polynomial.`,
    r`Pole placement: build \(D(s)\) from the target poles (\(s^2+2\zeta\omega_ns+\omega_n^2\) times the extra factor), then match coefficients of \(1+G_cG\) cleared of fractions.`,
    r`From a disturbance at the plant input: \(\dfrac{C}{T_d}=\dfrac{G}{1+G_cG}\). Same poles as \(C/R\).`,
    r`The integral term puts \(s\) on top of \(C/T_d\), so a step disturbance has no steady-state effect. PD alone leaves \(1/k_P\) per unit (for this plant).`,
  ],
};
