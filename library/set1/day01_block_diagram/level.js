// Day 1: block diagram reduction. An inner loop (1/s with feedback h) inside a unity outer loop with g/(s+a) in front.
import {
  F, Grid, W, n, nt, dg, pick, padd, roots, sim, polyTex,
  frame, text, note, mark, css, timePlot, line,
} from '../../../playground/kit.js';

const r = String.raw;
const clDen = (p, g = p.g, h = p.h) => [1, p.a + h, p.a * h + g];

function solve(p) {
  const den = clDen(p), disc = den[2] - den[1] * den[1] / 4;
  return { inner: p.h, fwd: [1, p.a + p.h, p.a * p.h], den, re: -den[1] / 2, im: Math.sqrt(Math.max(disc, 0)), disc, dc: p.g / den[2] };
}

// The diagram at three stages of reduction.
function diagram(p, stage) {
  const { svgOpen, svgClose, block, sumj, wire, txt, dot, polyStr } = dg, y = 42;
  let s = txt(12, y + 5, 'R(s)', { anchor: 'start' });
  if (stage >= 2) {
    const b = block(170, y, { n: `${p.g}`, d: polyStr(clDen(p)) }, { cls: 'hi' });
    return svgOpen(330, 90) + s + wire([[48, y], [b.l, y]]) + b.svg + wire([[b.r, y], [286, y]]) + txt(292, y + 5, 'C(s)', { anchor: 'start' }) + svgClose;
  }
  const b1 = block(140, y, { n: `${p.g}`, d: `s+${p.a}` });
  s += wire([[48, y], [69, y]]) + sumj(80, y, { l: '+', b: '−' }) + wire([[91, y], [b1.l, y]]) + b1.svg;
  if (stage === 1) {
    const b2 = block(240, y, { n: '1', d: `s+${p.h}` }, { cls: 'hi' });
    s += wire([[b1.r, y], [b2.l, y]]) + b2.svg + wire([[b2.r, y], [352, y]]) + dot(310, y) + txt(358, y + 5, 'C(s)', { anchor: 'start' });
    s += wire([[310, y], [310, 112], [80, 112], [80, y + 11]]);
    return svgOpen(400, 126) + s + svgClose;
  }
  const b2 = block(290, y, { n: '1', d: 's' }), bh = block(290, 104, `${p.h}`);
  s += wire([[b1.r, y], [219, y]]) + sumj(230, y, { l: '+', b: '−' }) + wire([[241, y], [b2.l, y]]) + b2.svg;
  s += wire([[b2.r, y], [412, y]]) + dot(340, y) + dot(370, y) + txt(418, y + 5, 'C(s)', { anchor: 'start' });
  s += wire([[340, y], [340, 104], [bh.r, 104]]) + bh.svg + wire([[bh.l, 104], [230, 104], [230, y + 11]]);
  s += wire([[370, y], [370, 150], [80, 150], [80, y + 11]]);
  return svgOpen(460, 164) + s + svgClose;
}

export default {
  id: 'day01',
  title: 'Block diagram reduction',
  source: 'Assignments 1 and 2, diagram reduction',
  tagline: 'Collapse the picture from the inside out. Every loop you reduce redraws the diagram, until one block is left.',
  params: {
    pdf: { g: 10, a: 1, h: 2 },
    remix: rng => {
      const p = { g: pick(rng, [5, 8, 10, 12, 16, 20, 25]), a: pick(rng, [1, 2, 3, 4]), h: pick(rng, [1, 2, 3, 4, 5]) };
      return solve(p).disc > 0.3 ? p : null;
    },
  },
  key: { inner: 2, den: [1, 3, 12], re: -1.5, im: 3.122, dc: 0.833 },
  solve,

  problem: p => diagram(p, 0) + r`<p><b>(a)</b> Reduce the inner loop (the \(1/s\) block with feedback gain ${p.h}) to one block. <b>(b)</b> Find \(T(s)=C(s)/R(s)\).
    <b>(c)</b> Find the closed-loop poles. <b>(d)</b> Find the DC gain \(T(0)\).</p>`,

  intro: p => r`A plant \(\dfrac{${p.g}}{s+${p.a}}\) followed by an integrator, wrapped in two loops: an inner one that feeds back the integrator's output through a gain of ${p.h}, and an outer unity loop.
    On paper it is a tangle; collapsed to one block \(T(s)\) it tells you everything: how fast and how oscillatory (the poles) and how accurate (the DC gain).
    Every later day starts from one closed-loop transfer function, so this is step zero of every design.`,
  insights: {
    inner: p => r`Feedback of ${p.h} around the integrator moved its pole from \(s=0\) to \(s=-${p.h}\). The integrator is gone: this block now settles on its own, with time constant ${n(1 / p.h)} s. Watch for the cost of that in (d).`,
    fwd: p => r`Two real poles in the forward path, at \(-${p.a}\) and \(-${p.h}\), and none at \(s=0\): the loop is now <b>type 0</b>, so expect a steady-state error to a step (Day 5 explains why).`,
    T: p => r`One block now describes the whole system. The closed-loop denominator is \(D+N\): the forward gain ${p.g} was added to the constant term, which is what pulls the poles off the real axis, faster but oscillatory.`,
    poles: (p, A) => {
      const wn = Math.sqrt(A.den[2]), z = A.den[1] / (2 * wn), mp = 100 * Math.exp(-z * Math.PI / Math.sqrt(1 - z * z));
      return r`Poles \(${n(A.re)}\pm j${n(A.im)}\): \(\zeta=${n(z, 3)}\), \(\omega_n=${n(wn, 3)}\) rad/s. Expect about ${n(mp, 2)}% overshoot and settling in about \(4/${n(-A.re)}=${n(-4 / A.re, 3)}\) s (Day 3's formulas). The step response shows exactly that.`;
    },
    dc: (p, A) => r`\(T(0)=${n(A.dc)}\): the output settles at ${n(100 * A.dc, 3)}% of the command, a ${n(100 * (1 - A.dc), 3)}% steady-state error. That is the cost of the inner loop: it removed the integrator.
      More forward gain shrinks the error but lowers \(\zeta\) (more overshoot). That accuracy-versus-damping trade is exactly what compensators (Days 9 and 10) are built to escape.`,
  },

  steps: [
    {
      id: 'inner', title: '(a) Reduce the inner loop',
      do: p => r`The inner loop has \(G=\dfrac1s\) forward and \(H=${p.h}\) in the feedback path. Reduce it to a single block \(\dfrac{1}{s+c}\) and give \(c\).`,
      formula: { name: 'Feedback loop', tex: r`\dfrac{\text{out}}{\text{in}}=\dfrac{[[G]]}{1+[[GH]]}`, wrong: ['H', '1-GH', 'G+H'] },
      derivation: r`<p class="lbl">signal after the summing junction is \(E=\text{in}-H\cdot\text{out}\)</p>\[\text{out}=G\,E=G\,(\text{in}-H\,\text{out})\]
        \[\text{out}\,(1+GH)=G\,\text{in}\quad\Rightarrow\quad\frac{\text{out}}{\text{in}}=\frac{G}{1+GH}\]
        <p>Forward path on top, one plus the loop gain on the bottom. The plus is there because the feedback is negative.</p>`,
      fields: [F('inner', r`\(c\)`, (p, A) => A.inner)],
      mistakes: [{ when: (v, p) => Math.abs(v.inner + p.h) < 1e-6, say: 'Negative feedback gives a plus in the denominator: 1 + GH.' }],
      hints: [p => r`\(\dfrac{1/s}{1+${p.h}/s}\). Multiply top and bottom by \(s\).`],
      working: p => W({
        given: r`forward \(G=\dfrac1s\), feedback \(H=${p.h}\)`,
        need: r`the inner loop as one block \(\dfrac{1}{s+c}\): the value of \(c\)`,
        formulas: r`\(\dfrac{\text{out}}{\text{in}}=\dfrac{G}{1+GH}\)`,
        work: [
          r`\(\dfrac{G}{1+GH}=\dfrac{1/s}{1+${p.h}\cdot\frac1s}\)`,
          r`multiply top and bottom by \(s\): \(\dfrac{1}{s+${p.h}}\)`,
        ],
        therefore: r`The inner loop reduces to \(\dfrac{1}{s+${p.h}}\), so \(c=${p.h}\): the integrator's pole moved from 0 to \(-${p.h}\).`,
      }),
      draws: 'The inner loop collapses into one block.', pulse: ['dia'],
    },
    {
      id: 'fwd', title: '(b) Forward path',
      do: p => r`Two blocks in series are left in the forward path: \(\dfrac{${p.g}}{s+${p.a}}\) and \(\dfrac{1}{s+${p.h}}\). Multiply them and expand the denominator.`,
      formula: { name: 'Blocks in series', tex: r`G_1\text{ followed by }G_2\ \Rightarrow\ [[G_1G_2]]`, wrong: ['G_1+G_2', r`\dfrac{G_1}{1+G_2}`, r`\dfrac{G_1}{G_2}`] },
      fields: [Grid('denominator', 3, [{ given: '1' }, F('f1', '', (p, A) => A.fwd[1]), F('f0', '', (p, A) => A.fwd[2])], { heads: ['s²', 's¹', 's⁰'], short: 'den' })],
      hints: [p => r`\((s+${p.a})(s+${p.h})\): the \(s\) coefficient is the sum, the constant is the product.`],
      working: (p, A) => W({
        given: r`\(\dfrac{${p.g}}{s+${p.a}}\) in series with \(\dfrac{1}{s+${p.h}}\)`,
        need: r`the forward path \(G(s)\) with its denominator expanded`,
        formulas: [r`series blocks multiply: \(G=G_1G_2\)`, r`\((s+a)(s+h)=s^2+(a+h)s+ah\)`],
        work: [
          r`\(G=\dfrac{${p.g}}{(s+${p.a})(s+${p.h})}\)`,
          r`\(s\) term: \(${p.a}+${p.h}=${n(A.fwd[1])}\)`,
          r`constant: \(${p.a}\cdot${p.h}=${n(A.fwd[2])}\)`,
        ],
        therefore: r`\(G(s)=\dfrac{${p.g}}{${polyTex(A.fwd)}}\): denominator coefficients 1, ${n(A.fwd[1])}, ${n(A.fwd[2])}.`,
      }),
      draws: 'The open-loop poles are on the s-plane.', pulse: ['sp'],
    },
    {
      id: 'T', title: '(b) Close the outer loop',
      do: r`The outer loop is unity feedback around \(G=N/D\). Find \(T(s)\): give the numerator and the denominator coefficients.`,
      formula: { name: 'Unity feedback', tex: r`T(s)=\dfrac{G}{1+G}=\dfrac{N(s)}{[[D(s)+N(s)]]}`, wrong: ['D(s)-N(s)', 'D(s)', '1+N(s)'] },
      derivation: r`\(\dfrac{G}{1+G}\) with \(G=\dfrac ND\): multiply top and bottom by \(D\) to get \(\dfrac{N}{D+N}\). The closed-loop denominator is the open-loop denominator <i>plus</i> the open-loop numerator. This one line is the characteristic equation \(1+G=0\) you will use all course.`,
      fields: [
        F('Tn', 'numerator', p => p.g),
        Grid('denominator', 3, [{ given: '1' }, F('t1', '', (p, A) => A.den[1]), F('t0', '', (p, A) => A.den[2])], { heads: ['s²', 's¹', 's⁰'], short: 'den' }),
      ],
      mistakes: [{ when: (v, p, A) => Math.abs(v.t0 - A.fwd[2]) < 1e-6, say: 'Add the numerator to the denominator: the constant term grows by the forward gain.' }],
      hints: [(p, A) => r`\(D+N=${polyTex(A.fwd)}+${p.g}\)`],
      working: (p, A) => W({
        given: r`\(G=\dfrac ND\) with \(N=${p.g}\), \(D=${polyTex(A.fwd)}\); unity feedback`,
        need: r`\(T(s)\): numerator and denominator coefficients`,
        formulas: r`\(T=\dfrac{G}{1+G}=\dfrac{N}{D+N}\)`,
        work: [
          r`\(D+N=${polyTex(A.fwd)}+${p.g}\)`,
          r`constant: \(${n(A.fwd[2])}+${p.g}=${n(A.den[2])}\)`,
          r`\(T(s)=\dfrac{${p.g}}{${polyTex(A.den)}}\)`,
        ],
        therefore: r`\(T(s)=\dfrac{${p.g}}{${polyTex(A.den)}}\): numerator ${p.g}, denominator coefficients 1, ${n(A.den[1])}, ${n(A.den[2])}.`,
      }),
      draws: 'One block is left, and its step response is drawn.', pulse: ['dia', 'step'],
    },
    {
      id: 'poles', title: '(c) Closed-loop poles',
      do: (p, A) => r`Solve \(${polyTex(A.den)}=0\).`,
      formula: { name: 'Quadratic formula', tex: r`s=\dfrac{-b\pm\sqrt{[[b^2-4ac]]}}{[[2a]]}`, wrong: ['b^2+4ac', 'a', '4ac-b'] },
      fields: [F('re', 'Re', (p, A) => A.re), F('im', '|Im|', (p, A) => A.im)],
      hints: [(p, A) => r`\(b^2-4ac=${n(A.den[1] ** 2)}-${n(4 * A.den[2])}\) is negative, so the poles are a complex pair.`, (p, A) => r`Real part \(-b/2\), imaginary part \(\sqrt{${n(4 * A.den[2] - A.den[1] ** 2)}}/2\).`],
      working: (p, A) => {
        const b = A.den[1], c = A.den[2];
        return W({
          given: r`\(${polyTex(A.den)}=0\): \(a=1\), \(b=${n(b)}\), \(c=${n(c)}\)`,
          need: r`the closed-loop poles (real part and \(|\text{Im}|\))`,
          formulas: r`\(s=\dfrac{-b\pm\sqrt{b^2-4ac}}{2a}\)`,
          work: [
            r`\(b^2-4ac=${n(b * b)}-${n(4 * c)}=${n(b * b - 4 * c)}\lt0\): complex pair`,
            r`real part \(=\dfrac{-b}{2a}=\dfrac{-${n(b)}}{2}=${n(A.re)}\)`,
            r`\(|\text{Im}|=\dfrac{\sqrt{${n(4 * c - b * b)}}}{2}=${n(A.im)}\)`,
          ],
          therefore: r`The closed-loop poles are \(s=${n(A.re)}\pm j${n(A.im)}\).`,
        });
      },
      draws: 'The closed-loop poles are on the s-plane.', pulse: ['sp'],
    },
    {
      id: 'dc', title: '(d) DC gain',
      do: r`Find \(T(0)\). For a unit step it is where the output settles.`,
      formula: { name: 'Final value theorem', tex: r`c(\infty)=\lim_{s\to[[0]]}[[s]]\,C(s)`, wrong: [r`\infty`, '1', 's^2'] },
      derivation: r`For a unit step \(R=1/s\): \(c(\infty)=\lim_{s\to0}s\cdot T(s)\cdot\dfrac1s=T(0)\). The \(s\) and the \(1/s\) cancel, so the DC gain is just the transfer function at \(s=0\). Only valid when the poles are in the left half plane.`,
      fields: [F('dc', r`\(T(0)\)`, (p, A) => A.dc)],
      hints: [(p, A) => r`Put \(s=0\): \(\dfrac{${p.g}}{${n(A.den[2])}}\).`],
      working: (p, A) => W({
        given: r`\(T(s)=\dfrac{${p.g}}{${polyTex(A.den)}}\)`,
        need: r`the DC gain \(T(0)\)`,
        formulas: r`\(c(\infty)=\lim_{s\to0}s\,T(s)\dfrac1s=T(0)\)`,
        work: r`\(T(0)=\dfrac{${p.g}}{${n(A.den[2])}}=${n(A.dc)}\)`,
        therefore: r`\(T(0)=${n(A.dc)}\): a unit step settles at ${n(A.dc)}, not 1, because no integrator is left in the forward path.`,
      }),
      draws: 'The final value is marked on the step response.', pulse: ['step'],
    },
  ],

  plots: [
    { id: 'dia', title: 'The diagram as you reduce it', svg: ({ p, done }) => diagram(p, done('T') ? 2 : done('inner') ? 1 : 0) },
    {
      id: 'sp', title: 's-plane', h: 280,
      legend: [['--axis', 'forward-path poles'], ['--a', 'closed-loop poles']],
      draw(cv, { p, A, v, done, fin }) {
        const g = fin ? v.g : p.g, h = fin ? v.h : p.h, d = clDen(p, g, h);
        const f = frame(cv, [-Math.max(p.a, p.h, 5) - 2, 1.5], [-A.im - 1.5, A.im + 1.5], { xl: 'σ', equal: true, maxH: 360 });
        if (!done('fwd')) { note(f, 'Poles appear as you reduce the diagram.'); return f; }
        mark(f, -p.a, 0, 'x', css('--axis')); mark(f, -h, 0, 'x', css('--axis'));
        if (done('poles')) roots(d).forEach(q => mark(f, q[0], q[1], 'dot', css('--a'), 6));
        return f;
      },
    },
    {
      id: 'step', title: 'Unit step response c(t)', h: 220,
      draw(cv, { p, A, v, done, fin }) {
        const g = fin ? v.g : p.g, h = fin ? v.h : p.h, d = clDen(p, g, h), T = Math.min(20, Math.max(4, 14 / d[1]));
        const s = sim([g], d, () => 1, T, 1800), ok = done('T');
        const f = timePlot(cv, s.T, ok ? [{ y: s.T.map(() => 1), col: css('--axis'), w: 1, dash: [4, 4] }, { y: s.Y, col: css('--a') }] : [], { hi: 1.3 });
        if (!ok) { note(f, 'Find T(s) to see the response.'); return f; }
        if (done('dc')) { line(f, [0, T], [g / d[2], g / d[2]], css('--c'), 1.5, [5, 4]); text(f, T, g / d[2], `T(0) = ${nt(g / d[2], 3)}`, css('--c'), -6, -6, 'right'); }
        return f;
      },
    },
  ],

  controls: [
    { id: 'g', label: 'forward gain', min: 1, max: 60, step: 0.5, init: p => p.g },
    { id: 'h', label: 'inner feedback gain', min: 0, max: 10, step: 0.1, init: p => p.h },
  ],
  readout: ({ p, v }) => {
    const d = clDen(p, v.g, v.h), rs = roots(d);
    return `T(s) = ${nt(v.g)} / (s² + ${nt(d[1])}s + ${nt(d[2])})\npoles: ${rs.map(q => (Math.abs(q[1]) < 1e-9 ? nt(q[0], 3) : `${nt(q[0], 3)}${q[1] < 0 ? '−' : '+'}j${nt(Math.abs(q[1]), 3)}`)).join(',  ')}\nT(0) = ${nt(v.g / d[2], 3)}`;
  },
  controlsNote: 'More forward gain pushes T(0) toward 1 but makes the poles more oscillatory. More inner feedback adds damping (the poles move left) and lowers T(0). The inner loop is rate-like feedback: it trades accuracy for damping.',

  remember: [
    r`Feedback loop: \(\dfrac{G}{1+GH}\). Forward path over one plus the loop gain. Negative feedback gives the plus.`,
    r`Work from the innermost loop outward. Series blocks multiply.`,
    r`Unity feedback with \(G=N/D\): \(T=\dfrac{N}{D+N}\). The closed-loop poles are the roots of \(D+N\).`,
    r`DC gain is \(T(0)\). For a unit step that is the final value (if the system is stable).`,
  ],
};
