// Day 2: simulation diagram -> state model -> transfer function -> step response by partial fractions.
import {
  F, Grid, W, n, nt, dg, pick, roots, sim, polyTex, fac, range,
  frame, text, note, mark, css, timePlot, line,
} from '../../../playground/kit.js';

const r = String.raw;

function solve(p) {
  const den = [1, p.a1, p.a0], rs = roots(den).map(q => q[0]).sort((x, y) => y - x);   // slow pole first
  const [p1, p2] = rs;
  return {
    A: [0, 1, -p.a0, -p.a1], B: [0, p.b0], Cm: [1, 0], den, p1, p2,
    rA: p.b0 / p.a0, rB: p.b0 / (p1 * (p1 - p2)), rC: p.b0 / (p2 * (p2 - p1)), y0: 0, yinf: p.b0 / p.a0,
  };
}

function diagram(p) {
  const { svgOpen, svgClose, block, sumj, wire, txt, dot } = dg, y = 86;
  const g = block(84, y, `${p.b0}`), i1 = block(236, y, '∫', { w: 38, h: 40 }), i2 = block(346, y, '∫', { w: 38, h: 40 });
  const top = block(291, 24, `${p.a0}`), bot = block(264, 150, `${p.a1}`);
  let s = txt(10, y + 5, 'e(t)', { anchor: 'start' }) + wire([[40, y], [g.l, y]]) + g.svg + wire([[g.r, y], [149, y]]);
  s += sumj(160, y, { l: '+', b: '−', t: '−' }) + wire([[171, y], [i1.l, y]]) + i1.svg + wire([[i1.r, y], [i2.l, y]]) + i2.svg;
  s += wire([[i2.r, y], [440, y]]) + txt(446, y + 5, 'y(t)', { anchor: 'start' });
  s += txt(194, y - 8, 'ẋ₂', { size: 12 }) + txt(282, y - 8, 'x₂ = ẋ₁', { size: 12 }) + txt(388, y - 8, 'x₁', { size: 12 });
  s += dot(300, y) + wire([[300, y], [300, 150], [bot.r, 150]]) + bot.svg + wire([[bot.l, 150], [160, 150], [160, y + 11]]);
  s += dot(410, y) + wire([[410, y], [410, 24], [top.r, 24]]) + top.svg + wire([[top.l, 24], [160, 24], [160, y - 11]]);
  return svgOpen(490, 176) + s + svgClose;
}

export default {
  id: 'day02',
  title: 'Simulation diagram → state model → H(s)',
  source: 'Assignment 1 (a), (d)',
  tagline: 'Read the equations straight off the integrators, pack them into matrices, then build the step response one exponential at a time.',
  params: {
    pdf: { b0: 6, a1: 5, a0: 6 },
    remix: rng => {
      const q1 = pick(rng, [1, 2, 3, 4]), q2 = q1 + pick(rng, [1, 2, 3]);
      return { b0: pick(rng, [2, 4, 6, 8, 10, 12]), a1: q1 + q2, a0: q1 * q2 };
    },
  },
  key: { A: [0, 1, -6, -5], B: [0, 6], Cm: [1, 0], den: [1, 5, 6], p1: -2, p2: -3, rA: 1, rB: -3, rC: 2 },
  solve,

  problem: p => diagram(p) + r`<p><b>(a)</b> Write the state equations, both as equations and in matrix form \(\dot{\mathbf x}=A\mathbf x+Be,\ y=C\mathbf x\).
    <b>(b)</b> Reduce the diagram to \(H(s)=Y(s)/E(s)\). <b>(c)</b> Find the poles. <b>(d)</b> For a unit step \(e(t)\), find \(y(t)\) using partial fractions.</p>`,

  intro: r`A simulation diagram is how a system is built in an analog computer or a simulator: integrators, gains, a summing junction.
    The state model is the same system as matrices (what MATLAB and modern controllers use), and the transfer function is the same system again in the \(s\)-domain.
    Moving between the three without losing a sign is the skill; the step response by partial fractions then shows what each pole does in time.`,
  insights: {
    eq: r`These two first-order equations are the whole system. The minus signs on the feedback paths are what make it stable: they push the states back toward zero.`,
    mats: r`\(A\) holds the dynamics (its eigenvalues will be the poles), \(B\) says where the input enters, \(C\) says what you measure. This is the form you would type into MATLAB as <span class="mono">ss(A,B,C,0)</span>.`,
    H: p => r`The feedback gains ${p.a1} and ${p.a0} became the denominator coefficients directly: in this chain-of-integrators form you can read \(H(s)\) straight off the diagram. DC gain \(H(0)=${n(p.b0 / p.a0)}\).`,
    poles: (p, A) => r`Two real poles, so no overshoot is possible. The slow one at \(${n(A.p1)}\) (time constant ${n(-1 / A.p1)} s) sets how long the response takes; the fast one at \(${n(A.p2)}\) dies out in ${n(A.p1 / A.p2, 2)} of that time.`,
    pf: (p, A) => r`Each residue is the size of one mode: \(A=${n(A.rA)}\) is where the output ends up; \(B\) and \(C\) say how much of each exponential is mixed in at the start. The slow pole's term is the one you see longest.`,
    yt: (p, A) => r`\(y(0)=0\) and \(y(\infty)=${n(A.yinf)}\): the residues are consistent. You have the exact response without simulating, and you can see which pole dominates it.`,
  },

  steps: [
    {
      id: 'eq', title: '(a) Read the state equations off the diagram',
      do: r`The outputs of the integrators are the states. The first equation is free: \(\dot x_1=x_2\). The summing junction gives the second:
        \(\dot x_2=c_1x_1+c_2x_2+c_3e\). Find the three coefficients, signs included.`,
      formula: { name: 'Reading a simulation diagram', tex: r`\begin{gathered}\text{the input of an integrator is}\\\text{the }[[\text{derivative}]]\text{ of its output}\end{gathered}`, wrong: [r`\text{integral}`, r`\text{negative}`, r`\text{square}`] },
      fields: [F('c1', r`\(c_1\)`, p => -p.a0), F('c2', r`\(c_2\)`, p => -p.a1), F('c3', r`\(c_3\)`, p => p.b0)],
      mistakes: [
        { when: (v, p) => v.c1 === p.a0 || v.c2 === p.a1, say: 'Both feedback paths enter the summing junction with a minus sign.' },
        { when: (v, p) => v.c1 === -p.a1 && v.c2 === -p.a0 && p.a0 !== p.a1, say: 'Check which signal each feedback gain taps: the top path takes x₁, the bottom path takes x₂.' },
      ],
      hints: ['Follow each arrow into the summing junction: what signal is it carrying, through what gain, with what sign?', p => r`Top path: \(-${p.a0}x_1\). Bottom path: \(-${p.a1}x_2\). Forward: \(+${p.b0}e\).`],
      working: p => W({
        given: r`front gain ${p.b0}; feedback ${p.a0} on \(x_1\) (top) and ${p.a1} on \(x_2\) (bottom), both into the junction with \(-\)`,
        need: r`\(c_1, c_2, c_3\) in \(\dot x_2=c_1x_1+c_2x_2+c_3e\)`,
        formulas: [r`integrator input \(=\) derivative of its output`, r`junction output \(=\) signed sum of its inputs`],
        work: [
          r`first integrator: input \(x_2\), so \(\dot x_1=x_2\)`,
          r`top path: \(-${p.a0}x_1\); bottom path: \(-${p.a1}x_2\); forward: \(+${p.b0}e\)`,
          r`\(\dot x_2=-${p.a0}x_1-${p.a1}x_2+${p.b0}e\), \(\ y=x_1\)`,
        ],
        therefore: r`\(c_1=-${p.a0}\), \(c_2=-${p.a1}\), \(c_3=${p.b0}\).`,
      }),
    },
    {
      id: 'mats', title: '(a) Matrix form',
      do: r`Put the same two equations into \(\dot{\mathbf x}=A\mathbf x+Be\), \(y=C\mathbf x\) with \(\mathbf x=[x_1\ x_2]^T\).`,
      formula: { name: 'State model', tex: r`\dot{\mathbf x}=[[A]]\,\mathbf x+[[B]]\,e,\qquad y=[[C]]\,\mathbf x`, wrong: ['D', 'I', 'H'] },
      derivation: r`Row \(i\) of \(A\) holds the coefficients of \(x_1, x_2\) in the equation for \(\dot x_i\). \(B\) holds the coefficient of the input in each equation. \(C\) picks the output out of the states.`,
      fields: [
        Grid(r`\(A=\)`, 2, [F('A11', '', () => 0), F('A12', '', () => 1), F('A21', '', p => -p.a0), F('A22', '', p => -p.a1)], { matrix: true, short: 'A' }),
        Grid(r`\(B=\)`, 1, [F('B1', '', () => 0), F('B2', '', p => p.b0)], { matrix: true, short: 'B' }),
        Grid(r`\(C=\)`, 2, [F('C1', '', () => 1), F('C2', '', () => 0)], { matrix: true, short: 'C' }),
      ],
      hints: [r`First row of \(A\) comes from \(\dot x_1=0\cdot x_1+1\cdot x_2\).`, r`\(y=x_1\) means \(C=[1\ \ 0]\).`],
      working: p => W({
        given: r`\(\dot x_1=x_2\), \(\ \dot x_2=-${p.a0}x_1-${p.a1}x_2+${p.b0}e\), \(\ y=x_1\)`,
        need: r`\(A\), \(B\), \(C\) in \(\dot{\mathbf x}=A\mathbf x+Be\), \(y=C\mathbf x\)`,
        formulas: r`row \(i\) of \(A\): coefficients of \(x_1,x_2\) in \(\dot x_i\); \(B\): coefficient of \(e\); \(C\): picks \(y\)`,
        work: [
          r`row 1: \(\dot x_1=0\cdot x_1+1\cdot x_2+0\cdot e\)`,
          r`row 2: \(\dot x_2=-${p.a0}x_1-${p.a1}x_2+${p.b0}e\)`,
          r`output: \(y=1\cdot x_1+0\cdot x_2\)`,
        ],
        therefore: r`\(A=\begin{bmatrix}0&1\\-${p.a0}&-${p.a1}\end{bmatrix}\), \(B=\begin{bmatrix}0\\${p.b0}\end{bmatrix}\), \(C=\begin{bmatrix}1&0\end{bmatrix}\).`,
      }),
    },
    {
      id: 'H', title: '(b) Transfer function',
      do: r`Reduce the diagram (inner loop first, as on Day 1), or use the formula. Give \(H(s)\).`,
      formula: { name: 'Transfer function from a state model', tex: r`H(s)=C\,\big([[sI-A]]\big)^{-1}B`, wrong: ['sI+A', 'A-sI', 'A'] },
      derivation: p => r`<p class="lbl">by block reduction</p>
        \[\text{inner loop: }\frac{1/s}{1+${p.a1}/s}=\frac{1}{s+${p.a1}},\qquad\text{then }\frac{\frac{1}{s(s+${p.a1})}}{1+\frac{${p.a0}}{s(s+${p.a1})}}=\frac{1}{s^2+${p.a1}s+${p.a0}}\]
        <p class="lbl">by the formula: \(\det(sI-A)\) is the denominator</p>
        \[sI-A=\begin{bmatrix}s&-1\\${p.a0}&s+${p.a1}\end{bmatrix},\qquad\det=s(s+${p.a1})+${p.a0}\]
        <p>The feedback gains of the diagram are the denominator coefficients. That pattern (controllable form) lets you write \(H(s)\) from the diagram by inspection.</p>`,
      fields: [
        F('Hn', 'numerator', p => p.b0),
        Grid('denominator', 3, [{ given: '1' }, F('h1', '', p => p.a1), F('h0', '', p => p.a0)], { heads: ['s²', 's¹', 's⁰'], short: 'den' }),
      ],
      hints: [p => r`Inner loop: an integrator with feedback ${p.a1} is \(\dfrac{1}{s+${p.a1}}\).`, 'The front gain multiplies the whole thing.'],
      working: (p, A) => W({
        given: r`front gain ${p.b0}, two integrators, feedback ${p.a1} on \(x_2\) and ${p.a0} on \(x_1\)`,
        need: r`\(H(s)=Y(s)/E(s)\)`,
        formulas: [r`loop: \(\dfrac{G}{1+GH}\); series blocks multiply`, r`check: denominator \(=\det(sI-A)\)`],
        work: [
          r`inner loop: \(\dfrac{1/s}{1+${p.a1}/s}=\dfrac{1}{s+${p.a1}}\)`,
          r`times \(\dfrac1s\): \(\dfrac{1}{s(s+${p.a1})}\)`,
          r`outer loop: \(\dfrac{1}{s(s+${p.a1})+${p.a0}}=\dfrac{1}{${polyTex(A.den)}}\)`,
          r`front gain: \(H(s)=\dfrac{${p.b0}}{${polyTex(A.den)}}\)`,
        ],
        therefore: r`\(H(s)=\dfrac{${p.b0}}{${polyTex(A.den)}}\): numerator ${p.b0}, denominator coefficients 1, ${p.a1}, ${p.a0}.`,
      }),
      draws: 'The step response is ready to be built.',
    },
    {
      id: 'poles', title: '(c) Poles',
      do: (p, A) => r`Factor \(${polyTex(A.den)}\). Either order.`,
      formula: { name: 'Poles of a state model', tex: r`\text{poles}=\text{roots of }[[\det(sI-A)]]=0`, wrong: [r`\det(A)`, 'C(sI-A)', 'B'] },
      fields: [F('p1', r`\(s=\)`, (p, A) => A.p1), F('p2', r`and \(s=\)`, (p, A) => A.p2)],
      unordered: [['p1', 'p2']],
      mistakes: [{ when: (v, p, A) => Math.abs(v.p1 + A.p1) < 1e-6 || Math.abs(v.p1 + A.p2) < 1e-6, say: r`A factor \((s+a)\) is zero at \(s=-a\). The poles are negative.` }],
      hints: [p => r`Two numbers that multiply to ${p.a0} and add to ${p.a1}.`],
      working: (p, A) => W({
        given: r`denominator \(${polyTex(A.den)}\)`,
        need: r`the two poles of \(H(s)\)`,
        formulas: r`\(s^2+(q_1+q_2)s+q_1q_2=(s+q_1)(s+q_2)\), zero at \(s=-q_1,-q_2\)`,
        work: [
          r`product: \(${n(-A.p1)}\cdot${n(-A.p2)}=${p.a0}\); sum: \(${n(-A.p1)}+${n(-A.p2)}=${p.a1}\)`,
          r`\(${polyTex(A.den)}=${fac(-A.p1)}${fac(-A.p2)}\)`,
        ],
        therefore: r`The poles are \(s=${n(A.p1)}\) and \(s=${n(A.p2)}\).`,
      }),
      draws: 'The poles are on the s-plane.', pulse: ['sp'],
    },
    {
      id: 'pf', title: '(d) Partial fractions for a unit step',
      do: (p, A) => r`\(Y(s)=H(s)\cdot\dfrac1s=\dfrac{${p.b0}}{s${fac(-A.p1)}${fac(-A.p2)}}=\dfrac{A}{s}+\dfrac{B}{${fac(-A.p1).replace(/[()]/g, '')}}+\dfrac{C}{${fac(-A.p2).replace(/[()]/g, '')}}\). Find the three residues.`,
      formula: { name: 'Cover-up rule', tex: r`B=\Big[(s-[[p_1]])\,Y(s)\Big]_{s=[[p_1]]}`, wrong: ['0', 'p_2', r`\infty`] },
      derivation: r`Multiply both sides by \((s-p_1)\) and set \(s=p_1\): every other term dies and \(B\) is left. In practice: cover the factor \((s-p_1)\) in the denominator with your thumb and put \(s=p_1\) into what remains.`,
      fields: [F('rA', r`\(A\)`, (p, A) => A.rA), F('rB', r`\(B\)`, (p, A) => A.rB), F('rC', r`\(C\)`, (p, A) => A.rC)],
      mistakes: [{ when: (v, p, A) => Math.abs(v.rB - A.rC) < 1e-6 && Math.abs(v.rC - A.rB) < 1e-6 && A.rB !== A.rC, say: 'B and C are swapped: match each residue to the factor written under it.' }],
      hints: [(p, A) => r`\(A\): cover \(s\), put \(s=0\): \(\dfrac{${p.b0}}{(${n(-A.p1)})(${n(-A.p2)})}\).`, (p, A) => r`\(B\): cover \(${fac(-A.p1)}\), put \(s=${n(A.p1)}\): \(\dfrac{${p.b0}}{(${n(A.p1)})(${n(A.p1 - A.p2)})}\).`],
      working: (p, A) => W({
        given: r`\(Y(s)=\dfrac{${p.b0}}{s${fac(-A.p1)}${fac(-A.p2)}}\), poles \(0\), \(${n(A.p1)}\), \(${n(A.p2)}\)`,
        need: r`the residues \(A\), \(B\), \(C\)`,
        formulas: r`cover-up: residue at \(p_i\) \(=\big[(s-p_i)Y(s)\big]_{s=p_i}\)`,
        work: [
          r`\(A=\dfrac{${p.b0}}{(${n(-A.p1)})(${n(-A.p2)})}=\dfrac{${p.b0}}{${n(A.p1 * A.p2)}}=${n(A.rA)}\)`,
          r`\(B=\dfrac{${p.b0}}{(${n(A.p1)})(${n(A.p1 - A.p2)})}=\dfrac{${p.b0}}{${n(A.p1 * (A.p1 - A.p2))}}=${n(A.rB)}\)`,
          r`\(C=\dfrac{${p.b0}}{(${n(A.p2)})(${n(A.p2 - A.p1)})}=\dfrac{${p.b0}}{${n(A.p2 * (A.p2 - A.p1))}}=${n(A.rC)}\)`,
        ],
        therefore: r`\(A=${n(A.rA)}\), \(B=${n(A.rB)}\), \(C=${n(A.rC)}\).`,
      }),
      draws: 'Each residue draws its own term of y(t).', pulse: ['time'],
    },
    {
      id: 'yt', title: '(d) Assemble y(t) and check it',
      do: (p, A) => r`Each term inverts on sight, so \(y(t)=${n(A.rA)}${A.rB < 0 ? '' : '+'}${n(A.rB)}e^{${n(A.p1)}t}${A.rC < 0 ? '' : '+'}${n(A.rC)}e^{${n(A.p2)}t}\).
        Sanity-check both ends: what is \(y(0)\), and what is \(y(\infty)\)?`,
      formula: [
        { name: 'Inverse transform of a simple pole', tex: r`\dfrac{B}{s+a}\ \longleftrightarrow\ B\,[[e^{-at}]]`, wrong: ['e^{at}', r`\sin(at)`, 'te^{-at}'] },
        { name: 'Final value theorem', tex: r`y(\infty)=\lim_{s\to[[0]]}[[s]]\,Y(s)`, wrong: [r`\infty`, '1', 's^2'] },
      ],
      fields: [F('y0', r`\(y(0)\)`, () => 0), F('yinf', r`\(y(\infty)\)`, (p, A) => A.yinf)],
      hints: [r`At \(t=0\) every exponential is 1, so \(y(0)=A+B+C\).`, r`As \(t\to\infty\) the exponentials die and only \(A\) is left. It must equal \(H(0)\).`],
      working: (p, A) => W({
        given: r`\(y(t)=${n(A.rA)}${A.rB < 0 ? '' : '+'}${n(A.rB)}e^{${n(A.p1)}t}${A.rC < 0 ? '' : '+'}${n(A.rC)}e^{${n(A.p2)}t}\)`,
        need: r`\(y(0)\) and \(y(\infty)\)`,
        formulas: [r`\(e^{0}=1\); \(e^{-at}\to0\) as \(t\to\infty\) for \(a>0\)`, r`check: \(y(\infty)=H(0)\)`],
        work: [
          r`\(y(0)=${n(A.rA)}${A.rB < 0 ? '' : '+'}${n(A.rB)}${A.rC < 0 ? '' : '+'}${n(A.rC)}=${n(A.rA + A.rB + A.rC)}\)`,
          r`\(y(\infty)=${n(A.rA)}\); \(H(0)=\dfrac{${p.b0}}{${p.a0}}=${n(A.yinf)}\) ✓`,
        ],
        therefore: r`\(y(0)=0\) (two integrators: the output cannot jump) and \(y(\infty)=${n(A.yinf)}\), so the residues check out.`,
      }),
      draws: 'The terms are added into y(t).', pulse: ['time'],
    },
  ],

  plots: [
    {
      id: 'time', title: 'y(t) for a unit step, built from its terms', h: 280,
      legend: [['--axis', 'A'], ['--b', 'B e^{p₁t} (slow pole)'], ['--d', 'C e^{p₂t} (fast pole)'], ['--a', 'y(t), the sum']],
      draw(cv, { p, A, v, done, fin }) {
        if (fin && (v.a1 !== p.a1 || v.a0 !== p.a0)) {      // sliders moved: show the live response instead of the terms
          const d = [1, v.a1, v.a0], T = 8, s = sim([p.b0], d, () => 1, T, 2000);
          return timePlot(cv, s.T, [{ y: s.T.map(() => p.b0 / v.a0), col: css('--axis'), w: 1, dash: [4, 4] }, { y: s.Y, col: css('--a') }], { hi: 1.2, clamp: [-2, 6] });
        }
        const T = Math.min(12, 7 / Math.abs(A.p1)), ts = range(0, T, 400), ser = [];
        if (done('pf')) {
          ser.push({ y: ts.map(() => A.rA), col: css('--axis'), w: 1.5, dash: [5, 4] });
          ser.push({ y: ts.map(t => A.rB * Math.exp(A.p1 * t)), col: css('--b'), w: 1.5 });
          ser.push({ y: ts.map(t => A.rC * Math.exp(A.p2 * t)), col: css('--d'), w: 1.5 });
        }
        if (done('yt')) ser.push({ y: ts.map(t => A.rA + A.rB * Math.exp(A.p1 * t) + A.rC * Math.exp(A.p2 * t)), col: css('--a'), w: 3 });
        const f = timePlot(cv, ts, ser, { hi: 1.1, lo: done('pf') ? Math.min(A.rB, A.rC, 0) : 0, clamp: [-20, 20] });
        if (!done('pf')) note(f, 'The residues draw the three terms of y(t).');
        return f;
      },
    },
    {
      id: 'sp', title: 's-plane: poles of H(s)', h: 220,
      draw(cv, { p, A, v, done, fin }) {
        const f = frame(cv, [-Math.abs(A.p2) - 2.5, 1.5], [-2.5, 2.5], { xl: 'σ', equal: true, maxH: 250 });
        if (!done('poles')) { note(f, 'Find the poles.'); return f; }
        roots(fin ? [1, v.a1, v.a0] : A.den).forEach(q => mark(f, q[0], q[1], 'x', css('--a'), 7));
        if (!fin) { text(f, A.p1, 0, 'slow', css('--b'), -10, 22); text(f, A.p2, 0, 'fast', css('--d'), -10, 22); }
        return f;
      },
    },
  ],

  controls: [
    { id: 'a1', label: r`bottom feedback gain (on \(x_2\))`, min: 0, max: 14, step: 0.1, init: p => p.a1 },
    { id: 'a0', label: r`top feedback gain (on \(x_1\))`, min: 0.5, max: 40, step: 0.5, init: p => p.a0 },
  ],
  readout: ({ p, v }) => {
    const rs = roots([1, v.a1, v.a0]);
    return `H(s) = ${p.b0} / (s² + ${nt(v.a1)}s + ${nt(v.a0)})\npoles: ${rs.map(q => (Math.abs(q[1]) < 1e-9 ? nt(q[0], 3) : `${nt(q[0], 3)}${q[1] < 0 ? '−' : '+'}j${nt(Math.abs(q[1]), 3)}`)).join(',  ')}   y(∞) = ${nt(p.b0 / v.a0, 3)}`;
  },
  controlsNote: 'The bottom gain feeds back the rate x₂: it is the damping. Take it toward zero and the poles go complex and the output rings. The top gain feeds back the position x₁: it sets the stiffness and the final value.',

  remember: [
    r`States are the integrator outputs. Each integrator input gives one equation \(\dot x_i=\dots\).`,
    r`\(\dot{\mathbf x}=A\mathbf x+Be,\ y=C\mathbf x\), and \(H(s)=C(sI-A)^{-1}B\). The poles are the roots of \(\det(sI-A)\).`,
    r`In this chain-of-integrators form the feedback gains are the denominator coefficients of \(H(s)\).`,
    r`Cover-up rule for each residue, then \(\dfrac{B}{s+a}\leftrightarrow Be^{-at}\).`,
    r`Check: residues sum to \(y(0)\), and the \(1/s\) residue is \(y(\infty)=H(0)\).`,
  ],
};
