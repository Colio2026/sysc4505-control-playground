// Assignment 1 (a): the simulation diagram reduced to H(s) = Y(s)/E(s), symbolically in a1, a2, a3, then with the numbers.
// The state equations first (read off the integrators), then the reduction in Prof. Schwartz's order (notes p.18):
// move the e branch in front of the first integrator, reduce the a1 loop, the a2 loop, the a3 loop, multiply.
import { F, Grid, W, n, nt, pick, roots, polyTex, frame, note, mark, text, css } from '../../../playground/kit.js';
import { simDiagram, tfDen, quad } from '../a1_common.js';

const r = String.raw;

function solve(p) {
  const den = tfDen(p), q = roots(quad(p));
  return {
    A: [-p.a1, -p.a2, 0, 1, 0, 0, 0, 1, -p.a3], B: [1 - p.a1, 1, 0], Cm: [0, 0, 1],
    den, dc: 1 / (p.a2 * p.a3), z: -1, poles: [...q, [-p.a3, 0]],
  };
}

// Every equation the player has built, for the model panel.
const EQ = {
  eqs: r`\begin{gathered}\dot x_1=e-a_1(x_1+e)-a_2x_2\\\dot x_2=x_1+e,\qquad\dot y=x_2-a_3y\end{gathered}`,
  move: r`\text{front block: }(s+1)`,
  inner: r`\dfrac{1/s}{1+a_1/s}=\dfrac{1}{s+a_1}`,
  mid: r`\dfrac{1}{s(s+a_1)+a_2}=\dfrac{1}{s^2+a_1s+a_2}`,
  out: r`\dfrac{1/s}{1+a_3/s}=\dfrac{1}{s+a_3}`,
  H: r`H(s)=\dfrac{s+1}{(s^2+a_1s+a_2)(s+a_3)}`,
};
const stage = done => (done('H') ? 5 : done('out') ? 4 : done('mid') ? 3 : done('inner') ? 2 : done('move') ? 1 : 0);
const sgn = x => (x < 0 ? `-${n(-x)}` : `+${n(x)}`);

export default {
  id: 'a1a',
  title: 'Simulation diagram to H(s)',
  source: 'Assignment 1 (a)',
  tagline: 'Three integrators, three feedback gains and a wire that skips an integrator. Read the equations off it, then collapse it loop by loop until one block is left.',
  params: {
    pdf: { a1: 0.2, a2: 1.0, a3: 3.0 },
    remix: rng => ({ a1: pick(rng, [0.2, 0.4, 0.5, 0.6, 1, 1.5]), a2: pick(rng, [1, 2, 4, 5]), a3: pick(rng, [1, 2, 3, 4, 5]) }),
  },
  // The professor's solutions are not available. Worked by hand from the diagram; tests/reference_asg_a1.py re-derives them with sympy.
  key: { A: [-0.2, -1, 0, 1, 0, 0, 0, 1, -3], B: [0.8, 1, 0], Cm: [0, 0, 1], den: [1, 3.2, 1.6, 3], dc: 0.3333 },
  solve,

  problem: p => simDiagram(0) + r`<p>Let \(x_1\) and \(x_2\) be the outputs of the first two integrators; the third gives \(y\).</p>
    <p><b>(a)</b> Find the transfer function \(H(s)=Y(s)/E(s)\) in terms of \(a_1\), \(a_2\), \(a_3\): write the state equations, then reduce the diagram.
    Then put in \(a_1=${p.a1}\), \(a_2=${p.a2}\), \(a_3=${p.a3}\).</p>`,

  intro: r`A simulation diagram is a system built from integrators, gains and summing junctions: how it is wired in an analog computer or a block simulator.
    This one hides two traps: the top wire adds the input <i>after</i> the first integrator (that is what puts a zero in \(H(s)\)), and the \(a_1\) wire taps the input of the second integrator, not an integrator output.
    Block-diagram reduction is one of the four questions named for the final: moving a summing point, reducing a loop with \(\dfrac{G}{1+GH}\), multiplying blocks in series.
    The state equations are the independent check: the same \(H(s)\) must come out of \(C(sI-A)^{-1}B\).`,
  insights: {
    eqs: r`Three integrators, three first-order equations: the system is third order, so \(H(s)\) will have three poles. Note the \(-a_1e\) hiding in \(\dot x_1\): the input reaches the first integrator directly <i>and</i> through the \(a_1\) wire.`,
    move: r`The diagram is now a plain chain of integrators with a filter \(s+1\) in front. That front block is the zero of \(H(s)\) at \(s=-1\): it came from the wire that skips an integrator. Every signal inside is unchanged, which is why the \(a_1\) wire now taps the output of the first integrator.`,
    inner: r`Feedback \(a_1\) around an integrator turns it into a first-order lag with its pole at \(-a_1\). In the next loop \(a_1\) becomes the damping term of the quadratic.`,
    mid: p => {
      const wn = Math.sqrt(p.a2), z = p.a1 / (2 * wn);
      return r`\(s^2+a_1s+a_2\) is a second-order factor with \(\omega_n=\sqrt{a_2}\) and \(2\zeta\omega_n=a_1\). With the numbers: \(\omega_n=${n(wn)}\), \(\zeta=${n(z, 3)}\)${z < 1 ? `: a complex pair, ${z < 0.3 ? 'lightly damped, expect a resonance peak on the Bode plot (part b) and ringing in the step response (part d)' : 'underdamped'}` : ': two real poles'}.`;
    },
    out: p => r`The output stage is a first-order lag \(\dfrac{1}{s+a_3}\): a real pole at \(-${n(p.a3)}\), time constant \(${n(1 / p.a3, 3)}\) s.`,
    H: r`One zero at \(-1\) (the skipping wire), a quadratic from the two inner loops and a real pole from the output loop. Relative degree 2: the output cannot jump, and at high frequency the magnitude falls at \(-40\) dB/dec.`,
    mats: p => r`\(B_1=1-a_1=${n(1 - p.a1)}\), not 1: the \(a_1\) wire feeds part of the input straight back. The eigenvalues of \(A\) are the poles; the next step checks that \(\det(sI-A)\) is the denominator you reduced to.`,
    num: (p, A) => r`\(H(0)=\dfrac{1}{a_2a_3}=${n(A.dc)}\): a constant input settles at ${n(A.dc, 3)} of its size. The poles are \(${A.poles.map(q => (Math.abs(q[1]) < 1e-9 ? n(q[0]) : `${n(q[0])}${q[1] < 0 ? '-' : '+'}j${n(Math.abs(q[1]))}`)).join(',\\ ')}\): parts (b) to (d) use exactly this \(H(s)\).`,
  },

  steps: [
    {
      id: 'eqs', title: '(a) State equations off the diagram',
      do: r`Write \(\dot x_1\), \(\dot x_2\) and \(\dot y\) from the diagram.`,
      formula: { name: 'Reading a simulation diagram', tex: r`\begin{gathered}\text{the input of an integrator is}\\\text{the }[[\text{derivative}]]\text{ of its output}\end{gathered}`, wrong: [r`\text{integral}`, r`\text{negative}`, r`\text{square}`] },
      build: { tex: r`\begin{gathered}\dot x_1=e-a_1\,([[x_1+e]])-a_2\,[[x_2]]\\\dot x_2=[[x_1+e]]\\\dot y=[[x_2-a_3y]]\end{gathered}`, wrong: ['x_1', 'y', 'x_2+a_3y', 'x_1-e'] },
      hints: [
        'Each integrator input is the output of the summing junction in front of it: list what enters that junction, through which gain, with which sign.',
        r`Trace the \(a_1\) wire back to the main line: it leaves between the second summing junction and the second integrator.`,
      ],
      working: () => W({
        given: r`three integrators with outputs \(x_1\), \(x_2\), \(y\); a top wire from \(e\) into the second junction; \(a_1\), \(a_2\) summed and subtracted at the first junction; \(a_3y\) subtracted at the third`,
        need: r`\(\dot x_1\), \(\dot x_2\), \(\dot y\)`,
        formulas: [r`integrator input \(=\) derivative of its output`, r`junction output \(=\) signed sum of its inputs`],
        work: [
          r`second junction: \(x_1\) (from the left) \(+\ e\) (top wire) \(=x_1+e\)`,
          r`that is the input of integrator 2: \(\dot x_2=x_1+e\)`,
          r`the \(a_1\) wire taps the same point: it carries \(a_1(x_1+e)\)`,
          r`the \(a_2\) wire taps the output of integrator 2: \(a_2x_2\)`,
          r`lower junction: \(a_1(x_1+e)+a_2x_2\), subtracted at the first junction`,
          r`\(\dot x_1=e-a_1(x_1+e)-a_2x_2\)`,
          r`third junction: \(\dot y=x_2-a_3y\)`,
        ],
        therefore: r`\(\dot x_1=e-a_1(x_1+e)-a_2x_2\), \(\ \dot x_2=x_1+e\), \(\ \dot y=x_2-a_3y\).`,
      }),
      draws: 'Your state equations start the model panel.', pulse: ['model'],
    },
    {
      id: 'move', title: '(a) Move the top summing point',
      do: r`The top wire adds \(e\) after the first integrator. Move that addition back to the first summing junction, in front of the integrator. What does the moved branch carry, and what single block does \(e\) then pass through before the loops?`,
      formula: { name: 'Moving a summing point back past a block', tex: r`\begin{gathered}\text{a signal added after }G\ =\\\text{the signal}\times[[\tfrac1G]]\text{ added before }G\end{gathered}`, wrong: ['G', '1', 'G^2'] },
      build: { tex: r`\begin{gathered}\text{moved branch: }[[s]]\,E(s)\\\text{front block: }[[s+1]]\end{gathered}`, wrong: [r`\tfrac1s`, '1', 's-1', 's^2'] },
      derivation: r`<p class="lbl">notes p.15 (moving a summer) and p.18 (the same diagram, two integrators)</p>
        \[X_1+E=\frac1s\,U_1+E=\frac1s\big(U_1+sE\big)\]
        <p>Adding \(E\) after \(\frac1s\) is the same as adding \(sE\) before it. The first junction then receives \(E\) and \(sE\) with plus signs: \(E+sE=(s+1)E\), one block \(s+1\) in front of everything.</p>`,
      hints: [r`Going back through a block \(\frac1s\) multiplies a branch by the inverse of that block.`, r`Two copies of \(E\) now enter the first junction with plus signs.`],
      working: () => W({
        given: r`\(E\) is added after the first integrator \(\frac1s\); the first junction's output is \(U_1\)`,
        need: r`the moved branch and the block in front of the loops`,
        formulas: [r`moving a summing point back past \(G\): multiply the branch by \(\frac1G\)`, r`here \(G=\frac1s\), so \(\frac1G=s\)`],
        work: [
          r`after the integrator: \(X_1+E=\frac1s\,U_1+E\)`,
          r`take out the common \(\frac1s\): \(X_1+E=\frac1s\,(U_1+sE)\)`,
          r`so add \(sE\) before the integrator instead`,
          r`first junction now gets \(E+sE=(s+1)E\)`,
          r`the first integrator's output is now \(x_1+e\): the \(a_1\) wire taps it there`,
        ],
        therefore: r`The moved branch carries \(sE(s)\), and \(e\) passes through one block \(s+1\) in front of a plain chain of integrators.`,
      }),
      draws: 'The diagram is redrawn with the block s + 1 in front.', pulse: ['dia'],
    },
    {
      id: 'inner', title: '(a) Inner loop: the a₁ feedback',
      do: r`Reduce the first integrator with \(a_1\) fed back around it to one block.`,
      formula: { name: 'Feedback loop', tex: r`\dfrac{\text{out}}{\text{in}}=\dfrac{[[G]]}{1+[[GH]]}`, wrong: ['H', '1-GH', 'G+H'] },
      derivation: r`<p class="lbl">signal after the junction \(U=\text{in}-H\cdot\text{out}\)</p>\[\text{out}=G\,U=G(\text{in}-H\,\text{out})\ \Rightarrow\ \frac{\text{out}}{\text{in}}=\frac{G}{1+GH}\]`,
      build: { tex: r`\dfrac{\frac1s}{1+[[\frac{a_1}{s}]]}=\dfrac{1}{[[s+a_1]]}`, wrong: ['a_1s', 's-a_1', r`\frac{1}{a_1s}`, '1+a_1'] },
      hints: [r`Forward \(G=\frac1s\), feedback \(H=a_1\).`, r`Multiply top and bottom by \(s\).`],
      working: () => W({
        given: r`forward \(G=\frac1s\), feedback \(H=a_1\) (negative)`,
        need: r`the loop as one block`,
        formulas: r`loop rule: \(\dfrac{G}{1+GH}\)`,
        work: [
          r`\(GH=\frac1s\cdot a_1=\frac{a_1}{s}\)`,
          r`\(\dfrac{G}{1+GH}=\dfrac{1/s}{1+a_1/s}\)`,
          r`multiply top and bottom by \(s\): \(\dfrac{1}{s+a_1}\)`,
        ],
        therefore: r`The inner loop is one block \(\dfrac{1}{s+a_1}\).`,
      }),
      draws: 'The a₁ loop collapses into one block.', pulse: ['dia', 'model'],
    },
    {
      id: 'mid', title: '(a) Middle loop: the a₂ feedback',
      do: r`Reduce the loop formed by \(\dfrac{1}{s+a_1}\), the second integrator and the \(a_2\) feedback to one block.`,
      formula: { name: 'Feedback loop', tex: r`\dfrac{\text{out}}{\text{in}}=\dfrac{[[G]]}{1+[[GH]]}`, wrong: ['H', '1-GH', 'G+H'] },
      build: { tex: r`\begin{gathered}G=[[\dfrac{1}{s(s+a_1)}]]\\\dfrac{G}{1+a_2G}=\dfrac{1}{[[s^2+a_1s+a_2]]}\end{gathered}`, wrong: [r`\dfrac{1}{s+a_1}+\dfrac1s`, 's^2+a_2s+a_1', 's^2+a_1s-a_2', 's(s+a_1)+1'] },
      hints: [r`Series blocks multiply: that is \(G\). The feedback is \(H=a_2\).`, r`Multiply top and bottom by \(s(s+a_1)\).`],
      working: () => W({
        given: r`\(\dfrac{1}{s+a_1}\) then \(\dfrac1s\) forward, feedback \(H=a_2\) from \(x_2\)`,
        need: r`the loop as one block`,
        formulas: [r`series: \(G=G_1G_2\)`, r`loop rule: \(\dfrac{G}{1+GH}\)`],
        work: [
          r`\(G=\dfrac{1}{s+a_1}\cdot\dfrac1s=\dfrac{1}{s(s+a_1)}\)`,
          r`\(\dfrac{G}{1+a_2G}=\dfrac{\frac{1}{s(s+a_1)}}{1+\frac{a_2}{s(s+a_1)}}\)`,
          r`multiply by \(s(s+a_1)\): \(\dfrac{1}{s(s+a_1)+a_2}\)`,
          r`expand: \(s(s+a_1)+a_2=s^2+a_1s+a_2\)`,
        ],
        therefore: r`The two inner loops are one block \(\dfrac{1}{s^2+a_1s+a_2}\).`,
      }),
      draws: 'The a₂ loop collapses: a second-order block.', pulse: ['dia', 'model'],
    },
    {
      id: 'out', title: '(a) Output loop: the a₃ feedback',
      do: r`Reduce the third integrator with \(a_3\) fed back around it to one block.`,
      formula: { name: 'Feedback loop', tex: r`\dfrac{\text{out}}{\text{in}}=\dfrac{[[G]]}{1+[[GH]]}`, wrong: ['H', '1-GH', 'G+H'] },
      build: { tex: r`\dfrac{\frac1s}{1+[[\frac{a_3}{s}]]}=\dfrac{1}{[[s+a_3]]}`, wrong: ['a_3s', 's-a_3', r`\frac{1}{a_3s}`, 'a_3'] },
      hints: [r`Forward \(G=\frac1s\), feedback \(H=a_3\).`],
      working: () => W({
        given: r`forward \(G=\frac1s\), feedback \(H=a_3\) (negative)`,
        need: r`the output loop as one block`,
        formulas: r`loop rule: \(\dfrac{G}{1+GH}\)`,
        work: [
          r`\(\dfrac{G}{1+GH}=\dfrac{1/s}{1+a_3/s}\)`,
          r`multiply top and bottom by \(s\): \(\dfrac{1}{s+a_3}\)`,
        ],
        therefore: r`The output loop is one block \(\dfrac{1}{s+a_3}\).`,
      }),
      draws: 'The a₃ loop collapses: three blocks in series are left.', pulse: ['dia', 'model'],
    },
    {
      id: 'H', title: '(a) H(s)',
      do: r`Give \(H(s)=Y(s)/E(s)\).`,
      formula: { name: 'Blocks in series', tex: r`G_1\text{ then }G_2\ \Rightarrow\ [[G_1G_2]]`, wrong: ['G_1+G_2', r`\dfrac{G_1}{1+G_2}`, r`\dfrac{G_1}{G_2}`] },
      derivation: r`<p class="lbl">check from the state equations (Laplace, zero initial state)</p>
        \[sX_2=X_1+E\ \Rightarrow\ X_1=sX_2-E\]
        \[sX_1=E-a_1sX_2-a_2X_2\ \Rightarrow\ s(sX_2-E)=E-a_1sX_2-a_2X_2\]
        \[(s^2+a_1s+a_2)X_2=(s+1)E,\qquad Y=\frac{X_2}{s+a_3}\]`,
      build: { tex: r`H(s)=\dfrac{[[s+1]]}{[[(s^2+a_1s+a_2)(s+a_3)]]}`, wrong: ['1', '(s^2+a_1s+a_2)+(s+a_3)', 's(s^2+a_1s+a_2)(s+a_3)', 's+a_1'] },
      hints: [r`The three blocks left are \(s+1\), \(\dfrac{1}{s^2+a_1s+a_2}\) and \(\dfrac{1}{s+a_3}\).`],
      working: () => W({
        given: r`\(s+1\), \(\dfrac{1}{s^2+a_1s+a_2}\), \(\dfrac{1}{s+a_3}\) in series`,
        need: r`\(H(s)=Y(s)/E(s)\)`,
        formulas: [r`series blocks multiply`, r`check: Laplace of the state equations`],
        work: [
          r`\(H=(s+1)\cdot\dfrac{1}{s^2+a_1s+a_2}\cdot\dfrac{1}{s+a_3}\)`,
          r`check: \(sX_2=X_1+E\Rightarrow X_1=sX_2-E\)`,
          r`\(s(sX_2-E)=E-a_1sX_2-a_2X_2\)`,
          r`\((s^2+a_1s+a_2)X_2=(s+1)E\)`,
          r`\(Y=\dfrac{X_2}{s+a_3}\) ✓`,
        ],
        therefore: r`\(H(s)=\dfrac{s+1}{(s^2+a_1s+a_2)(s+a_3)}\).`,
      }),
      draws: 'One block is left.', pulse: ['dia', 'model'],
    },
    {
      id: 'mats', title: '(a) The numbers: state model',
      do: p => r`With \(a_1=${p.a1}\), \(a_2=${p.a2}\), \(a_3=${p.a3}\) and \(\mathbf x=[x_1\ \ x_2\ \ y]^T\), give \(A\), \(B\) and \(C\) in \(\dot{\mathbf x}=A\mathbf x+Be\), \(y=C\mathbf x\).`,
      formula: { name: 'State model', tex: r`\dot{\mathbf x}=[[A]]\,\mathbf x+[[B]]\,e,\qquad y=[[C]]\,\mathbf x`, wrong: ['D', 'I', 'H'] },
      derivation: r`Row \(i\) of \(A\) holds the coefficients of \(x_1, x_2, y\) in \(\dot x_i\); \(B\) holds the coefficient of \(e\). Expand \(\dot x_1=e-a_1(x_1+e)-a_2x_2=-a_1x_1-a_2x_2+(1-a_1)e\) first.`,
      fields: [
        Grid(r`\(A=\)`, 3, [
          F('A11', '', p => -p.a1), F('A12', '', p => -p.a2), F('A13', '', () => 0),
          F('A21', '', () => 1), F('A22', '', () => 0), F('A23', '', () => 0),
          F('A31', '', () => 0), F('A32', '', () => 1), F('A33', '', p => -p.a3),
        ], { matrix: true, short: 'A' }),
        Grid(r`\(B=\)`, 1, [F('B1', '', p => 1 - p.a1), F('B2', '', () => 1), F('B3', '', () => 0)], { matrix: true, short: 'B' }),
        Grid(r`\(C=\)`, 3, [F('C1', '', () => 0), F('C2', '', () => 0), F('C3', '', () => 1)], { matrix: true, short: 'C' }),
      ],
      mistakes: [
        { when: (v, p) => Math.abs(v.B1 - 1) < 1e-9 && p.a1 !== 0, say: r`Expand \(-a_1(x_1+e)\): the input also enters \(\dot x_1\) through the \(a_1\) wire.` },
        { when: v => Math.abs(v.A22) > 1e-9 || Math.abs(v.A21 - 1) > 1e-9, say: r`\(\dot x_2=x_1+e\): row 2 of \(A\) has only \(x_1\) in it.` },
      ],
      hints: [r`Expand \(\dot x_1\) into a term in \(x_1\), a term in \(x_2\) and a term in \(e\).`],
      working: p => W({
        given: r`\(\dot x_1=e-${n(p.a1)}(x_1+e)-${n(p.a2)}x_2\), \(\ \dot x_2=x_1+e\), \(\ \dot y=x_2-${n(p.a3)}y\)`,
        need: r`\(A\), \(B\), \(C\)`,
        formulas: r`row \(i\) of \(A\): coefficients of \(x_1,x_2,y\) in \(\dot x_i\); \(B\): coefficient of \(e\); \(C\) picks \(y\)`,
        work: [
          r`\(\dot x_1=-${n(p.a1)}x_1-${n(p.a2)}x_2+(1-${n(p.a1)})e\)`,
          r`\(\phantom{\dot x_1}=-${n(p.a1)}x_1-${n(p.a2)}x_2${sgn(1 - p.a1)}e\)`,
          r`\(\dot x_2=1\cdot x_1+0\cdot x_2+0\cdot y+1\cdot e\)`,
          r`\(\dot y=0\cdot x_1+1\cdot x_2-${n(p.a3)}y+0\cdot e\)`,
          r`\(y=0\cdot x_1+0\cdot x_2+1\cdot y\)`,
        ],
        therefore: r`\(A=\begin{bmatrix}-${n(p.a1)}&-${n(p.a2)}&0\\1&0&0\\0&1&-${n(p.a3)}\end{bmatrix}\), \(B=\begin{bmatrix}${n(1 - p.a1)}\\1\\0\end{bmatrix}\), \(C=\begin{bmatrix}0&0&1\end{bmatrix}\).`,
      }),
      draws: 'The state model is added to the panel.', pulse: ['model'],
    },
    {
      id: 'num', title: '(a) The numbers: H(s)',
      do: p => r`With \(a_1=${p.a1}\), \(a_2=${p.a2}\), \(a_3=${p.a3}\): what is the denominator of \(H(s)\) multiplied out, and what is \(H(0)\)?`,
      formula: { name: 'DC gain', tex: r`H(0)=\lim_{s\to[[0]]}H(s)`, wrong: [r`\infty`, '1', 'j'] },
      derivation: r`The characteristic polynomial \(\det(sI-A)\) of the state model must equal this denominator: expand along the last column, \(\det(sI-A)=(s+a_3)\big[s(s+a_1)+a_2\big]\).`,
      fields: [
        Grid('denominator', 4, [{ given: '1' }, F('d2', '', (p, A) => A.den[1]), F('d1', '', (p, A) => A.den[2]), F('d0', '', (p, A) => A.den[3])], { heads: ['s³', 's²', 's¹', 's⁰'], short: 'den' }),
        F('dc', r`\(H(0)\)`, (p, A) => A.dc),
      ],
      mistakes: [{ when: (v, p) => Math.abs(v.d0 - p.a2) < 1e-9 || Math.abs(v.d0 - p.a3) < 1e-9, say: r`The constant term is the product of the two constant terms: \(a_2a_3\).` }],
      hints: [p => r`\((s^2+${n(p.a1)}s+${n(p.a2)})(s+${n(p.a3)})\): multiply every term of the first by \(s\), then by \(${n(p.a3)}\), and collect.`],
      working: (p, A) => W({
        given: r`\(H(s)=\dfrac{s+1}{(s^2+${n(p.a1)}s+${n(p.a2)})(s+${n(p.a3)})}\)`,
        need: r`the denominator multiplied out, and \(H(0)\)`,
        formulas: [r`\((s^2+bs+c)(s+d)=s^3+(b+d)s^2+(c+bd)s+cd\)`, r`\(H(0)\): put \(s=0\)`],
        work: [
          r`\(s^2\): \(${n(p.a1)}+${n(p.a3)}=${n(A.den[1])}\)`,
          r`\(s^1\): \(${n(p.a2)}+${n(p.a1)}\times${n(p.a3)}=${n(A.den[2])}\)`,
          r`\(s^0\): \(${n(p.a2)}\times${n(p.a3)}=${n(A.den[3])}\)`,
          r`\(H(0)=\dfrac{0+1}{${n(p.a2)}\times${n(p.a3)}}=${n(A.dc)}\)`,
        ],
        therefore: r`\(H(s)=\dfrac{s+1}{${polyTex(A.den)}}\) and \(H(0)=${n(A.dc)}\).`,
      }),
      draws: 'The zero and the poles are on the s-plane.', pulse: ['sp'],
    },
  ],

  plots: [
    { id: 'dia', title: 'The diagram as you reduce it', svg: ({ done }) => simDiagram(stage(done)) },
    {
      id: 'model', title: 'Your equations so far', tex: true,
      svg: ({ p, A, done }) => {
        const rows = [['eqs', 'state equations', EQ.eqs], ['move', 'moved summing point', EQ.move], ['inner', 'a₁ loop', EQ.inner], ['mid', 'a₂ loop', EQ.mid], ['out', 'a₃ loop', EQ.out], ['H', 'transfer function', EQ.H]];
        const got = rows.filter(([id]) => done(id)).map(([, lab, tex]) => [lab, tex]);
        if (done('mats')) got.push(['state model', r`A=\begin{bmatrix}-${n(p.a1)}&-${n(p.a2)}&0\\1&0&0\\0&1&-${n(p.a3)}\end{bmatrix},\ B=\begin{bmatrix}${n(1 - p.a1)}\\1\\0\end{bmatrix}`]);
        if (done('num')) got.push(['with the numbers', r`H(s)=\dfrac{s+1}{${polyTex(A.den)}}`]);
        return got.length ? got.map(([lab, tex]) => `<div class="formula"><div class="fname">${lab}</div>\\[${tex}\\]</div>`).join('')
          : '<p class="note">Each equation you build is added here.</p>';
      },
    },
    {
      id: 'sp', title: 's-plane: zero and poles of H(s)', h: 220, hover: 's',
      legend: [['--a', 'poles'], ['--c', 'zero']],
      draw(cv, { p, A, done }) {
        const R = Math.max(p.a3, 1.5) + 1, im = Math.max(1.2, ...A.poles.map(q => Math.abs(q[1]))) + 0.5;
        const f = frame(cv, [-R, 1], [-im, im], { xl: 'σ', equal: true, maxH: 300 });
        if (!done('num')) { note(f, 'The poles and the zero appear with the numbers.'); return f; }
        mark(f, -1, 0, 'o', css('--c'), 6);
        A.poles.forEach(q => mark(f, q[0], q[1], 'x', css('--a'), 6));
        text(f, -1, 0, 'zero −1', css('--c'), -20, 20);
        text(f, -p.a3, 0, `−${nt(p.a3)}`, css('--a'), -8, 20);
        return f;
      },
    },
  ],

  remember: [
    r`States are the integrator outputs; each integrator input is \(\dot x_i\). Trace every wire into a junction: signal, gain, sign.`,
    r`Moving a summing point back past \(G\) multiplies the branch by \(1/G\); past \(\frac1s\) that is \(s\). A wire that skips an integrator is a zero.`,
    r`Loop: \(\dfrac{G}{1+GH}\). An integrator with feedback \(a\) is \(\dfrac{1}{s+a}\). Work from the inside out; series blocks multiply.`,
    r`Check the reduction with the state model: the denominator of \(H(s)\) is \(\det(sI-A)\).`,
    r`Assignment 1: \(H(s)=\dfrac{s+1}{(s^2+a_1s+a_2)(s+a_3)}\).`,
  ],
};
