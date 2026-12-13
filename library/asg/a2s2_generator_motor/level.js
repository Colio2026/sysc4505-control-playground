// Assignment 2, system 2: a torque on J1 turns a machine used as a generator; its terminals feed, through L and R,
// a second machine used as a motor that turns J2. Symbolic model built from tiles; example numbers for the plots.
import { F, Grid, Choice, W, n, pick } from '../../../playground/kit.js';
import { chainDiagram, emptyDiagram, stageOf, modelPanel, responsePlot, polePlot, schematic } from '../a2_common.js';

const r = String.raw;

// Omega_2/T_in = kt^2 / (s D(s)), D(s) = J1 J2 L s^2 + J1 J2 R s + kt^2 (J1 + J2).
const tfDen = (p, L = p.L) => [p.J1 * p.J2 * L, p.J1 * p.J2 * p.R, p.kt * p.kt * (p.J1 + p.J2), 0];
const tfNum = p => p.kt * p.kt;

function solve(p) {
  const d = tfDen(p), num = tfNum(p);
  return { d, den: d.map(x => x / d[0]), num: num / d[0], accel: p.T / (p.J1 + p.J2) };
}

const EQ = {
  kvl: r`L\dfrac{di}{dt}=k_t\omega_1-R\,i-k_t\omega_2`,
  x1: r`\dot\omega_1=-\dfrac{k_t}{J_1}\,i+\dfrac{1}{J_1}\,\tau_{in}`,
  x2: r`\dfrac{di}{dt}=\dfrac{k_t}{L}\omega_1-\dfrac{R}{L}\,i-\dfrac{k_t}{L}\omega_2`,
  x3: r`\dot\omega_2=\dfrac{k_t}{J_2}\,i`,
  A: r`\begin{bmatrix}0&-\frac{k_t}{J_1}&0\\\frac{k_t}{L}&-\frac{R}{L}&-\frac{k_t}{L}\\0&\frac{k_t}{J_2}&0\end{bmatrix}`,
  self: r`\dfrac{I}{E_2}=\dfrac{1}{s+\frac{R}{L}}=\dfrac{L}{Ls+R}`,
  motor: r`\dfrac{I}{\Omega_1}=\dfrac{k_tJ_2s}{LJ_2s^2+RJ_2s+k_t^2}`,
  D: r`D(s)=J_1J_2Ls^2+J_1J_2Rs+k_t^2(J_1+J_2)`,
  tf: r`\dfrac{\Omega_2}{T_{in}}=\dfrac{k_t^2}{s\,D(s)}`,
  ode: r`\begin{gathered}J_1J_2L\,\dddot\omega_2+J_1J_2R\,\ddot\omega_2\\+k_t^2(J_1+J_2)\,\dot\omega_2=k_t^2\,\tau_{in}\end{gathered}`,
};
EQ.ss = r`\dot{\mathbf x}=${EQ.A}\mathbf x+\begin{bmatrix}\frac{1}{J_1}\\0\\0\end{bmatrix}\tau_{in}`;

const LOOP = () => ({ name: 'Feedback loop', tex: r`\dfrac{\text{out}}{\text{in}}=\dfrac{[[G]]}{1+[[GH]]}`, wrong: ['H', '1-GH', 'G+H'] });

const SPEC = {
  u: 'τᵢₙ', y: 'ω₂ = ω_out', x: ['ω₁', 'i', null],
  b: '1/J₁', a: [null, 'R/L', null], c21: 'kₜ/L', c32: 'kₜ/J₂', c12: 'kₜ/J₁', c23: 'kₜ/L',
  closed: [{ n: '1', d: 's' }, { n: '1', d: 's + R/L' }, { n: '1', d: 's' }],
  g23: { n: 'kₜJ₂s', d: 'LJ₂s² + RJ₂s + kₜ²' },
  g12: { n: 'kₜJ₁J₂', d: 'D(s)' }, tail: { n: 'kₜ', d: 'J₂s' },
  H: { n: 'kₜ²', d: 's·D(s)' },
  foot: 'D(s) = J₁J₂Ls² + J₁J₂Rs + kₜ²(J₁ + J₂)',
};

const numbers = p => r`\(L=${p.L}\) H, \(R=${p.R}\ \Omega\), \(k_t=${p.kt}\) N·m/A, \(J_1=${p.J1}\) kg·m², \(J_2=${p.J2}\) kg·m², and a ${p.T} N·m torque step`;

export default {
  id: 'a2s2',
  title: 'Generator driving a motor',
  source: 'Assignment 2, system 2',
  tagline: 'Two DC machines back to back: one turned into a generator, one driven as a motor. The current between them carries the torque from one shaft to the other.',
  params: {
    pdf: { L: 0.5, R: 2, kt: 1, J1: 1, J2: 2, T: 3 },
    remix: rng => ({ L: pick(rng, [0.1, 0.2, 0.5, 1]), R: pick(rng, [0.5, 1, 2, 4]), kt: pick(rng, [0.5, 1, 2]), J1: pick(rng, [0.5, 1, 2]), J2: pick(rng, [0.5, 1, 2]), T: pick(rng, [1, 2, 3, 5]) }),
  },
  // The assignment's answers are symbolic (the tile equations). These numbers are the plots' example values, worked
  // by hand from the transfer function and checked by sympy from the raw physical equations (tests/reference_asg_a2.py).
  key: { den: [1, 4, 3, 0], num: 1, accel: 1 },
  solve,

  problem: p => schematic('τᵢₙ', [
    { label: 'J₁' }, { label: 'generator', under: 'kₜ, e_b' }, { label: 'L, R', under: 'current i' }, { label: 'motor', under: 'kₜ, e_b' }, { label: 'J₂' },
  ], 'ω_out') + r`<p>An input torque \(\tau_{in}\) turns the inertia \(J_1\) and a DC machine used as a generator (torque constant \(k_t\), emf \(e_b\)).
    Its terminals are connected, through an inductance \(L\) and a resistance \(R\), to a second machine with the same \(k_t\), used as a motor, which turns the inertia \(J_2\).
    No friction is drawn. Call the speeds \(\omega_1\) and \(\omega_2=\omega_{out}\).</p>
    <p><b>(a)</b> Model the system in state variable form. <b>(b)</b> Draw the simulation diagram and reduce it to find \(\Omega_{out}(s)/T_{in}(s)\).
    <b>(c)</b> Convert the transfer function to an input/output differential equation of the appropriate order.</p>
    <p class="note">For the plots: ${numbers(p)}.</p>`,

  intro: r`An electrical shaft: the generator turns mechanical power into current, the wires carry it, the motor turns it back into torque. Ward Leonard drives and electric transmissions work this way.
    What can go wrong is hidden in the coupling: the circuit's \(L\) and \(R\) make the second shaft lag the first, and with no friction anywhere the speed never settles.
    The tools are the notes' modelling recipe (one state per energy store, p.20) and the motor relations of p.22, used twice, once for each machine.`,
  insights: {
    order: r`Three energy stores, three states: \(\omega_1\), \(i\), \(\omega_2\). Both machines share the one current \(i\), so the electrical side adds only one state.`,
    x1: r`The generator's torque \(k_ti\) opposes the input: the more current the load draws, the harder the generator is to turn. That is how power leaves \(J_1\).`,
    kvl: r`The generator's emf drives the current; the motor's back emf opposes it. When the two shafts turn at the same speed the emfs cancel and only \(L\) and \(R\) remain.`,
    x2: (p) => r`The current responds on the electrical time constant \(L/R=${n(p.L / p.R)}\) s, and the difference of the two speeds drives it.`,
    x3: r`The motor torque \(k_ti\) is the only torque on \(J_2\): with no friction, a steady current would accelerate \(J_2\) forever.`,
    ss: r`Tridiagonal again: \(\omega_1\) talks to \(i\), \(i\) talks to \(\omega_2\), the two shafts never directly. The zero in the corner of \(A\) says it: the coupling is electrical.`,
    self: r`The resistor makes the current's integrator a first-order lag: on its own, a current in \(L\) and \(R\) decays on \(L/R\).`,
    motor: r`Seen from the generator's emf, the motor and \(J_2\) behave like a capacitor: \(J_2/k_t^2\) plays the part of the capacitance. The circuit and \(J_2\) form a resonant pair.`,
    outer: r`The \(s\) in front of \(D(s)\) is a pole at the origin: a free integrator. A constant torque accelerates both shafts forever, because there is no friction to balance it.`,
    ode: r`Third order in \(\omega_2\), with no \(\omega_2\) term: only the derivatives appear, the signature of the free integrator. In terms of the angle \(\theta_2\) it would be fourth order with no \(\theta_2\) or \(\dot\theta_2\) term.`,
    num: (p, A) => r`After the transient, both shafts accelerate together at \(\tau_{in}/(J_1+J_2)=${n(A.accel)}\) rad/s²: the electrical shaft behaves like a rigid one once the current has built up. The other two poles set how quickly \(\omega_2\) catches up.`,
  },

  steps: [
    {
      id: 'order', title: '(a) Order and state variables',
      do: r`How many independent energy stores does this system have, and which variables make a good state vector?`,
      formula: { name: 'Order of a model', tex: r`n=\text{number of independent }[[\text{energy-storing}]]\text{ elements}`, wrong: [r`\text{energy-dissipating}`, r`\text{moving}`] },
      fields: [
        F('order', 'order n', () => 3),
        Choice('states', 'state variables', ['ω₁, i, ω₂', 'ω₁, ω₂', 'θ₁, ω₁, i, θ₂, ω₂', 'i₁, i₂, ω₁, ω₂'], () => 0),
      ],
      mistakes: [
        { when: v => v.states === 1 || v.order === 2, say: 'The inductor stores energy too (½Li²): the current is a state.' },
        { when: v => v.states === 3 || v.order === 4, say: 'The generator and the motor are in series: one loop, one current.' },
        { when: v => v.states === 2 || v.order === 5, say: 'No spring is drawn, so no angle stores energy: inertias need only their speed.' },
      ],
      hints: [r`Inertias store kinetic energy, inductors magnetic energy. Resistors and the machines' conversion store none.`, r`How many loops does the circuit have?`],
      working: () => W({
        given: r`inertia \(J_1\), generator, \(L\), \(R\), motor, inertia \(J_2\), no friction`,
        need: r`the order of the system and its state variables`,
        formulas: r`order = number of independent energy stores; one state per store`,
        work: [
          r`\(J_1\): kinetic energy \(\tfrac12J_1\omega_1^2\), state \(\omega_1\)`,
          r`\(L\): magnetic energy \(\tfrac12Li^2\), state \(i\) (one loop, one current)`,
          r`\(J_2\): kinetic energy \(\tfrac12J_2\omega_2^2\), state \(\omega_2\)`,
          r`\(R\): dissipates; the machines convert power, store none`,
        ],
        therefore: r`Third order, with \(\mathbf x=[\omega_1\ \ i\ \ \omega_2]^T\).`,
      }),
      draws: 'Three integrators, one per state, start the simulation diagram.', pulse: ['dia'],
    },
    {
      id: 'x1', title: '(a) State equation for ω₁',
      do: r`Write \(\dot\omega_1\) in terms of \(i\) and \(\tau_{in}\).`,
      build: { tex: r`\dot\omega_1=-[[\dfrac{k_t}{J_1}]]\,i+[[\dfrac{1}{J_1}]]\,\tau_{in}`, wrong: [r`\dfrac{k_t}{L}`, r`\dfrac{k_t^2}{J_1}`, r`\dfrac{1}{L}`] },
      derivation: r`<p class="lbl">Newton for \(J_1\)</p>\[J_1\dot\omega_1=\tau_{in}-\tau_g,\qquad\tau_g=k_t\,i\] A machine is the same machine as a generator or a motor (notes p.22: \(\tau=k_ti\), \(e_b=k_t\omega\)). As a generator, its torque opposes the shaft that turns it.`,
      hints: [r`Newton for \(J_1\): two torques act on it, the input and the generator's.`, r`The generator's torque is \(k_ti\), and it opposes the motion: power flows out of \(J_1\).`],
      working: () => W({
        given: r`input torque \(\tau_{in}\) on \(J_1\); generator with \(k_t\), current \(i\)`,
        need: r`\(\dot\omega_1\) in terms of \(i\), \(\tau_{in}\)`,
        formulas: [r`Newton for rotation: \(J\dot\omega=\sum\tau\)`, r`machine torque: \(\tau=k_t\,i\)`],
        work: [
          r`Newton for \(J_1\): \(J_1\dot\omega_1=\tau_{in}-\tau_g\)`,
          r`generator torque: \(\tau_g=k_t\,i\), opposing \(\omega_1\)`,
          r`\(J_1\dot\omega_1=\tau_{in}-k_t\,i\)`,
          r`divide by \(J_1\): \(${EQ.x1}\)`,
        ],
        therefore: r`\(${EQ.x1}\).`,
      }),
      draws: 'The first summer of the simulation diagram is wired.', pulse: ['dia', 'model'],
    },
    {
      id: 'kvl', title: '(a) The circuit (KVL)',
      do: r`Write the KVL equation of the loop that joins the two machines, solved for \(L\,di/dt\).`,
      build: { tex: r`L\dfrac{di}{dt}=[[k_t\omega_1]]-R\,i-[[k_t\omega_2]]`, wrong: [r`k_ti`, r`R\omega_1`, r`k_t\dot\omega_2`] },
      derivation: r`<p class="lbl">KVL around the loop</p>\[e_{b1}=L\frac{di}{dt}+R\,i+e_{b2},\qquad e_{b1}=k_t\omega_1,\ e_{b2}=k_t\omega_2\] The generator's emf is the source; the motor's back emf is a drop.`,
      hints: [r`Go around the loop: the generator's emf is the source, shared by \(L\), \(R\) and the motor's back emf.`, r`Both emfs are \(k_t\) times their own shaft's speed.`],
      working: () => W({
        given: r`generator emf \(e_{b1}\), inductance \(L\), resistance \(R\), motor back emf \(e_{b2}\)`,
        need: r`\(L\,di/dt\) in terms of \(\omega_1\), \(i\), \(\omega_2\)`,
        formulas: [r`KVL: the sum of the drops equals the source`, r`emf: \(e_b=k_t\,\omega\)`],
        work: [
          r`KVL around the loop: \(e_{b1}=L\dfrac{di}{dt}+R\,i+e_{b2}\)`,
          r`emfs: \(e_{b1}=k_t\omega_1\), \(e_{b2}=k_t\omega_2\)`,
          r`\(k_t\omega_1=L\dfrac{di}{dt}+R\,i+k_t\omega_2\)`,
          r`solve for the inductor term: \(${EQ.kvl}\)`,
        ],
        therefore: r`\(${EQ.kvl}\).`,
      }),
      draws: 'The circuit equation is added to your model.', pulse: ['model'],
    },
    {
      id: 'x2', title: '(a) State equation for i',
      do: r`Write \(di/dt\) in terms of \(\omega_1\), \(i\) and \(\omega_2\).`,
      build: { tex: r`\dfrac{di}{dt}=[[\dfrac{k_t}{L}]]\,\omega_1-[[\dfrac{R}{L}]]\,i-\dfrac{k_t}{L}\,\omega_2`, wrong: [r`k_t`, r`\dfrac{L}{R}`, r`\dfrac{k_t}{J_1}`] },
      hints: [r`Every term of the KVL equation gets divided by \(L\).`],
      working: () => W({
        given: r`\(${EQ.kvl}\)`,
        need: r`\(di/dt\) in terms of \(\omega_1\), \(i\), \(\omega_2\)`,
        formulas: r`divide the KVL equation by \(L\)`,
        work: [
          r`\(\dfrac{di}{dt}=\dfrac{1}{L}\big(k_t\omega_1-R\,i-k_t\omega_2\big)\)`,
          r`\(${EQ.x2}\)`,
        ],
        therefore: r`\(${EQ.x2}\).`,
      }),
      draws: 'The second summer is wired: the two speeds drive the current.', pulse: ['dia', 'model'],
    },
    {
      id: 'x3', title: '(a) State equation for ω₂',
      do: r`Write \(\dot\omega_2\) in terms of the states.`,
      build: { tex: r`\dot\omega_2=[[\dfrac{k_t}{J_2}]]\,i`, wrong: [r`-\dfrac{k_t}{J_2}`, r`\dfrac{k_t}{J_1}`, r`\dfrac{1}{J_2}`] },
      derivation: r`<p class="lbl">Newton for \(J_2\)</p>\[J_2\dot\omega_2=\tau_m=k_t\,i\] No friction is drawn, so the motor torque is the only torque on \(J_2\).`,
      hints: [r`Newton for \(J_2\): which torques act on it?`],
      working: () => W({
        given: r`motor with \(k_t\), current \(i\), inertia \(J_2\), no friction`,
        need: r`\(\dot\omega_2\) in terms of the states`,
        formulas: [r`Newton for rotation: \(J\dot\omega=\sum\tau\)`, r`motor torque: \(\tau_m=k_t\,i\)`],
        work: [
          r`Newton for \(J_2\): \(J_2\dot\omega_2=\tau_m\)`,
          r`\(J_2\dot\omega_2=k_t\,i\)`,
          r`divide by \(J_2\): \(${EQ.x3}\)`,
        ],
        therefore: r`\(${EQ.x3}\).`,
      }),
      draws: 'The third integrator is wired: the simulation diagram is complete.', pulse: ['dia', 'model'],
    },
    {
      id: 'ss', title: '(a) State model in matrix form',
      do: r`Write the state model \(\dot{\mathbf x}=A\mathbf x+B\tau_{in}\), \(\omega_2=C\mathbf x\), with \(\mathbf x=[\omega_1\ \ i\ \ \omega_2]^T\).`,
      build: {
        tex: r`\begin{gathered}\dot{\mathbf x}=\begin{bmatrix}0&[[-\frac{k_t}{J_1}]]&0\\\frac{k_t}{L}&-\frac{R}{L}&[[-\frac{k_t}{L}]]\\0&[[\frac{k_t}{J_2}]]&0\end{bmatrix}\mathbf x+\begin{bmatrix}[[\frac{1}{J_1}]]\\0\\0\end{bmatrix}\tau_{in}\\\omega_2=[[\begin{bmatrix}0&0&1\end{bmatrix}]]\,\mathbf x\end{gathered}`,
        wrong: [r`\frac{k_t}{J_1}`, r`\frac{k_t}{L}`, r`-\frac{k_t}{J_2}`, r`\frac{1}{L}`, r`\begin{bmatrix}1&0&0\end{bmatrix}`],
      },
      hints: [r`Row \(i\) of \(A\) holds the coefficients of \(\omega_1,i,\omega_2\) in the \(i\)-th state equation; \(B\) holds the coefficients of \(\tau_{in}\).`, r`A state that does not appear in an equation gets a 0.`],
      working: () => W({
        given: [r`\(${EQ.x1}\), \(${EQ.x3}\)`, r`\(${EQ.x2}\)`],
        need: r`\(A\), \(B\), \(C\) with \(\mathbf x=[\omega_1\ \ i\ \ \omega_2]^T\)`,
        formulas: r`\(\dot{\mathbf x}=A\mathbf x+Bu\), \(y=C\mathbf x\) (notes p.20)`,
        work: [
          r`row 1 (\(\dot\omega_1\)): \(0,\ -\dfrac{k_t}{J_1},\ 0\); input \(\dfrac{1}{J_1}\)`,
          r`row 2 (\(di/dt\)): \(\dfrac{k_t}{L},\ -\dfrac{R}{L},\ -\dfrac{k_t}{L}\); input 0`,
          r`row 3 (\(\dot\omega_2\)): \(0,\ \dfrac{k_t}{J_2},\ 0\); input 0`,
          r`output \(\omega_2\) is the third state: \(C=[0\ \ 0\ \ 1]\)`,
        ],
        therefore: r`\(\dot{\mathbf x}=A\mathbf x+B\tau_{in}\) with \(A=${EQ.A}\), \(B=[\frac{1}{J_1}\ 0\ 0]^T\), \(C=[0\ 0\ 1]\).`,
      }),
      draws: 'The state model is added to your model.', pulse: ['model'],
    },
    {
      id: 'self', title: '(b) Close the self-loop',
      do: r`In the simulation diagram, one integrator feeds back to its own summer. What does that loop reduce to?`,
      formula: LOOP(),
      build: { tex: r`\dfrac{I}{E_2}=\dfrac{1}{s+[[\frac{R}{L}]]}=\dfrac{L}{[[Ls+R]]}`, wrong: [r`\frac{k_t}{L}`, r`\frac{L}{R}`, 'Rs+L'] },
      derivation: r`\(E_2\) is the signal going into the loop (what the rest of the second summer passes on). Loop rule with \(G=\dfrac1s\), \(H=\dfrac RL\): \(\dfrac{1/s}{1+R/(Ls)}=\dfrac{1}{s+R/L}\).`,
      hints: [r`Forward path \(G=\dfrac1s\), feedback \(H\) = the gain on the loop.`, r`Multiply top and bottom by \(s\), then by \(L\).`],
      working: () => W({
        given: r`the \(i\) integrator with feedback \(\dfrac{R}{L}\)`,
        need: r`the loop as one block, \(I/E_2\)`,
        formulas: r`loop rule: \(\dfrac{\text{out}}{\text{in}}=\dfrac{G}{1+GH}\)`,
        work: [
          r`\(\dfrac{1/s}{1+\frac1s\cdot\frac{R}{L}}\)`,
          r`\(\times s\): \(\dfrac{1}{s+\frac{R}{L}}\)`,
          r`\(\times L\): \(\dfrac{L}{Ls+R}\)`,
          r`\(\omega_1\) and \(\omega_2\) have no self-loop (no friction): they stay \(\dfrac1s\)`,
        ],
        therefore: r`\(${EQ.self}\).`,
      }),
      draws: 'The self-loop collapses into a first-order block.', pulse: ['dia'],
    },
    {
      id: 'motor', title: '(b) Close the motor loop',
      do: r`The loop from the second summer through \(i\), \(J_2\) and back through the motor's back emf is next. What does the path from \(\Omega_1\) to \(I\) reduce to?`,
      formula: LOOP(),
      build: { tex: r`\dfrac{I}{\Omega_1}=\dfrac{[[k_tJ_2s]]}{LJ_2s^2+RJ_2s+[[k_t^2]]}`, wrong: ['k_tJ_2', 'J_2s', 'k_t', 'k_t^2J_2'] },
      derivation: r`Forward \(G=\dfrac{L}{Ls+R}\), feedback \(H=\dfrac{k_t}{J_2}\cdot\dfrac1s\cdot\dfrac{k_t}{L}=\dfrac{k_t^2}{LJ_2s}\), and the gain \(\dfrac{k_t}{L}\) in front. The output \(i\) is taken before the return path; \(\omega_2\) follows from \(I\) afterwards.`,
      hints: [r`Forward path: the closed \(i\) block. Feedback path: everything from \(i\) back to the second summer. Then the gain in front, \(k_t/L\).`, r`Clear the fractions: multiply top and bottom by \(J_2s(Ls+R)\).`],
      working: () => W({
        given: r`in front \(\dfrac{k_t}{L}\); forward \(\dfrac{L}{Ls+R}\); return \(\dfrac{k_t}{J_2}\), \(\dfrac1s\), \(\dfrac{k_t}{L}\)`,
        need: r`\(I/\Omega_1\)`,
        formulas: [r`series blocks multiply`, r`loop rule: \(\dfrac{G}{1+GH}\)`],
        work: [
          r`feedback: \(H=\dfrac{k_t}{J_2}\cdot\dfrac1s\cdot\dfrac{k_t}{L}=\dfrac{k_t^2}{LJ_2s}\)`,
          r`loop gain: \(GH=\dfrac{L}{Ls+R}\cdot\dfrac{k_t^2}{LJ_2s}=\dfrac{k_t^2}{J_2s(Ls+R)}\)`,
          r`loop rule: \(\dfrac{G}{1+GH}=\dfrac{\frac{L}{Ls+R}}{1+\frac{k_t^2}{J_2s(Ls+R)}}\)`,
          r`\(\times J_2s(Ls+R)\): \(\dfrac{LJ_2s}{J_2s(Ls+R)+k_t^2}\)`,
          r`gain in front: \(\dfrac{k_t}{L}\cdot\dfrac{LJ_2s}{LJ_2s^2+RJ_2s+k_t^2}\)`,
        ],
        therefore: r`\(${EQ.motor}\).`,
      }),
      draws: 'The motor loop collapses into one block.', pulse: ['dia'],
    },
    {
      id: 'outer', title: '(b) Close the outer loop: the transfer function',
      do: r`One loop is left, through \(k_t/J_1\). What is \(\Omega_2(s)/T_{in}(s)\)?`,
      formula: LOOP(),
      build: { tex: r`\begin{gathered}\dfrac{\Omega_2}{T_{in}}=\dfrac{[[k_t^2]]}{s\,D(s)},\\D(s)=J_1J_2Ls^2+J_1J_2Rs+[[k_t^2(J_1+J_2)]]\end{gathered}`, wrong: ['k_t', 'k_t^2J_1J_2', 'k_t^2J_2', 'k_t(J_1+J_2)'] },
      derivation: r`Forward from the first summer to \(i\): \(F=\dfrac1s\cdot\dfrac{k_tJ_2s}{LJ_2s^2+RJ_2s+k_t^2}\), feedback \(\dfrac{k_t}{J_1}\). Then \(\dfrac{1}{J_1}\) in front and \(\dfrac{k_t}{J_2}\cdot\dfrac1s\) behind.`,
      hints: [r`The \(\dfrac1s\) of \(\omega_1\) cancels the \(s\) on top of \(I/\Omega_1\).`, r`After the loop: \(\dfrac{1}{J_1}\) in front, \(\dfrac{k_t}{J_2s}\) behind.`],
      working: () => W({
        given: [r`\(${EQ.motor}\)`, r`\(\omega_1\) block \(\dfrac1s\); feedback \(\dfrac{k_t}{J_1}\); in front \(\dfrac{1}{J_1}\); behind \(\dfrac{k_t}{J_2s}\)`],
        need: r`\(\Omega_2(s)/T_{in}(s)\)`,
        formulas: [r`loop rule: \(\dfrac{F}{1+FH}\)`, r`series blocks multiply`],
        work: [
          r`forward: \(F=\dfrac1s\cdot\dfrac{k_tJ_2s}{LJ_2s^2+RJ_2s+k_t^2}\)`,
          r`cancel \(s\): \(F=\dfrac{k_tJ_2}{LJ_2s^2+RJ_2s+k_t^2}\)`,
          r`loop gain: \(F\cdot\dfrac{k_t}{J_1}=\dfrac{k_t^2J_2}{J_1(LJ_2s^2+RJ_2s+k_t^2)}\)`,
          r`loop rule, top and bottom \(\times J_1(LJ_2s^2+RJ_2s+k_t^2)\):`,
          r`\(\dfrac{I}{E_1}=\dfrac{k_tJ_1J_2}{J_1(LJ_2s^2+RJ_2s+k_t^2)+k_t^2J_2}\)`,
          r`collect: \(${EQ.D}\)`,
          r`series: \(\dfrac{1}{J_1}\cdot\dfrac{k_tJ_1J_2}{D(s)}\cdot\dfrac{k_t}{J_2s}=\dfrac{k_t^2}{s\,D(s)}\)`,
        ],
        therefore: r`\(${EQ.tf}\) with \(${EQ.D}\).`,
      }),
      draws: 'The diagram is one block: the transfer function.', pulse: ['dia', 'model'],
    },
    {
      id: 'ode', title: '(c) Input/output differential equation',
      do: r`Write the input/output differential equation relating \(\omega_2\) to \(\tau_{in}\).`,
      formula: { name: 'Transfer function to differential equation', tex: r`s^k\,\Omega(s)\ \to\ [[\dfrac{d^k\omega}{dt^k}]]`, wrong: [r`\int\omega\,dt`, r`k\,\omega`] },
      build: { tex: r`\begin{gathered}[[J_1J_2L]]\,\dddot\omega_2+J_1J_2R\,\ddot\omega_2\\+[[k_t^2(J_1+J_2)]]\,\dot\omega_2=k_t^2\,\tau_{in}\end{gathered}`, wrong: ['J_1J_2', 'k_t^2J_1J_2', 'J_1+J_2', 'LR'] },
      hints: [r`Cross-multiply: \(s\,D(s)\,\Omega_2=k_t^2\,T_{in}\), then expand \(s\,D(s)\).`, r`The highest power of \(s\) is 3: the equation is third order in \(\omega_2\).`],
      working: () => W({
        given: r`\(${EQ.tf}\), \(${EQ.D}\)`,
        need: r`the differential equation in \(\omega_2\)`,
        formulas: r`zero initial conditions: \(s^k\Omega(s)\to\dfrac{d^k\omega}{dt^k}\)`,
        work: [
          r`cross-multiply: \(s\,D(s)\,\Omega_2=k_t^2\,T_{in}\)`,
          r`\(s\,D(s)=J_1J_2Ls^3+J_1J_2Rs^2+k_t^2(J_1+J_2)s\)`,
          r`no \(s^0\) term: no \(\omega_2\) term in the equation`,
          r`read \(s^3,s^2,s\) as \(\dddot\omega_2,\ddot\omega_2,\dot\omega_2\)`,
        ],
        therefore: r`\(${EQ.ode}\)`,
      }),
      draws: 'The differential equation completes the symbolic model.', pulse: ['model'],
    },
    {
      id: 'num', title: 'For the plots: put the numbers in',
      do: p => r`With ${numbers(p)}: write the characteristic polynomial divided by its \(s^3\) coefficient, the numerator on the same scale, and the acceleration both shafts reach.`,
      formula: { name: 'Final value of the acceleration', tex: r`\dot\omega_{ss}=\lim_{s\to0}s\cdot[[s\,\Omega_2(s)]]`, wrong: [r`\Omega_2(s)`, r`s^2\,T_{in}(s)`] },
      fields: [
        Grid('denominator (monic)', 4, [{ given: '1' }, F('a2', '', (p, A) => A.den[1]), F('a1', '', (p, A) => A.den[2]), F('a0', '', (p, A) => A.den[3])], { heads: ['s³', 's²', 's¹', 's⁰'], short: 'den' }),
        F('b0', r`numerator \(b_0\)`, (p, A) => A.num),
        F('accel', r`\(\dot\omega_{ss}\)`, (p, A) => A.accel, { unit: 'rad/s²' }),
      ],
      mistakes: [{ when: (v, p, A) => Math.abs(v.accel - p.T / p.J2) < 1e-6 || Math.abs(v.accel - p.T / p.J1) < 1e-6, say: 'In the end both shafts accelerate together: the torque drives J₁ + J₂.' }],
      hints: [(p, A) => r`The \(s^3\) coefficient is \(J_1J_2L=${n(A.d[0])}\).`, r`\(s\Omega_2\) is the acceleration. With \(T_{in}=\tau/s\): \(\lim_{s\to0}s\cdot s\cdot\dfrac{k_t^2}{s\,D(s)}\cdot\dfrac{\tau}{s}\).`],
      working: (p, A) => W({
        given: numbers(p),
        need: r`monic denominator, \(b_0\), and the final acceleration`,
        formulas: [r`divide \(s\,D(s)\) and \(k_t^2\) by \(J_1J_2L\)`, r`\(\dot\omega_{ss}=\lim_{s\to0}s\cdot s\,\Omega_2(s)\) (final value theorem on \(\dot\omega_2\))`],
        work: [
          r`\(s^3\): \(J_1J_2L=${p.J1}\cdot${p.J2}\cdot${p.L}=${n(A.d[0])}\)`,
          r`\(s^2\): \(J_1J_2R=${p.J1}\cdot${p.J2}\cdot${p.R}=${n(A.d[1])}\)`,
          r`\(s^1\): \(k_t^2(J_1+J_2)=${n(p.kt * p.kt)}\cdot${n(p.J1 + p.J2)}=${n(A.d[2])}\); \(s^0\): 0`,
          r`numerator \(k_t^2=${n(p.kt * p.kt)}\)`,
          r`divide by ${n(A.d[0])}: \(a_2=${n(A.den[1])}\), \(a_1=${n(A.den[2])}\), \(a_0=0\), \(b_0=${n(A.num)}\)`,
          r`\(\dot\omega_{ss}=\lim_{s\to0}\dfrac{s^2k_t^2}{s\,D(s)}\cdot\dfrac{${p.T}}{s}=\dfrac{${p.T}\,k_t^2}{D(0)}\)`,
          r`\(D(0)=k_t^2(J_1+J_2)\): \(\dot\omega_{ss}=\dfrac{${p.T}}{${n(p.J1 + p.J2)}}=${n(A.accel)}\) rad/s²`,
        ],
        therefore: r`\(\dfrac{\Omega_2}{T_{in}}=\dfrac{${n(A.num)}}{s^3+${n(A.den[1])}s^2+${n(A.den[2])}s}\); both shafts end up accelerating at \(${n(A.accel)}\) rad/s².`,
      }),
      draws: 'The speed you modelled ramps up, and its poles are on the s-plane.', pulse: ['speed', 'sp'],
    },
  ],

  plots: [
    {
      id: 'dia', title: 'Simulation diagram, reduced as you go',
      svg: ({ done }) => (done('order') ? chainDiagram(SPEC, { stage: stageOf(done, ['self', 'motor', 'outer']), eq: [done('x1'), done('x2'), done('x3')] })
        : emptyDiagram(SPEC.u, SPEC.y)),
    },
    {
      id: 'model', title: 'Your model so far', tex: true,
      svg: ({ done }) => modelPanel([
        ['x1', 'state 1', EQ.x1], ['kvl', 'KVL', EQ.kvl], ['x2', 'state 2', EQ.x2], ['x3', 'state 3', EQ.x3],
        ['ss', 'state model', EQ.ss], ['outer', 'transfer function', r`\begin{gathered}${EQ.tf}\\${EQ.D}\end{gathered}`], ['ode', 'differential equation', EQ.ode],
      ], done),
    },
    {
      id: 'speed', title: 'Output speed ω₂(t) for the torque step', h: 230,
      legend: [['--a', 'ω₂(t)'], ['--c', 'final slope']],
      draw(cv, { p, v, done, fin }) {
        const L = fin ? v.L : p.L;
        return responsePlot(cv, { num: tfNum(p), den: tfDen(p, L), U: p.T, ok: done('num'), slope: p.T / (p.J1 + p.J2), yl: 'rad/s', waitNote: 'Finish the model and put numbers in to see it run.' });
      },
    },
    {
      id: 'sp', title: 's-plane: poles of Ω₂/Tᵢₙ', h: 260,
      draw(cv, { p, v, done, fin }) { return polePlot(cv, tfDen(p, fin ? v.L : p.L), done('num')); },
    },
  ],

  controls: [{ id: 'L', label: 'inductance L (H)', min: 0.02, max: 4, step: 0.01, init: p => p.L }],
  controlsNote: 'Raise L and the two non-zero poles meet and split into a complex pair: the current and J₂ start to trade energy and ω₂ wobbles on its way up. The final slope never changes: it is τ/(J₁ + J₂) whatever the circuit.',

  remember: [
    r`A DC machine is the same machine as a motor or a generator: \(\tau=k_ti\), \(e_b=k_t\omega\) (notes p.22). As a generator its torque opposes the shaft.`,
    r`KVL with two machines: generator emf \(=L\,di/dt+R\,i+\) motor back emf.`,
    r`No friction anywhere: a pole at \(s=0\), and a constant torque gives a ramp in speed, slope \(\tau/(J_1+J_2)\).`,
    r`Reduce from the inside out: the self-loop, then the loop through the motor, then the loop through the generator.`,
  ],
};
