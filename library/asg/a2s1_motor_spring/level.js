// Assignment 2, system 1: a DC motor (no inductance) on J1, a torsional spring to gear r1, gear r2 on J2 with friction b.
// Symbolic model built from tiles; example numbers for the plots.
import { F, Grid, Choice, W, n, pick } from '../../../playground/kit.js';
import { chainDiagram, emptyDiagram, stageOf, modelPanel, responsePlot, polePlot, schematic } from '../a2_common.js';

const r = String.raw;

// Denominator of Omega_2/V_in, cleared of fractions (see the reduction steps), and its numerator N k kt.
const tfDen = (p, k = p.k) => {
  const N = p.r1 / p.r2, N2 = N * N;
  return [N2 * p.R * p.J1 * p.J2, N2 * (p.R * p.b * p.J1 + p.kt * p.kt * p.J2), p.R * k * p.J1 + N2 * p.kt * p.kt * p.b + N2 * p.R * k * p.J2, k * (p.kt * p.kt + N2 * p.R * p.b)];
};
const tfNum = (p, k = p.k) => (p.r1 / p.r2) * k * p.kt;

function solve(p) {
  const d = tfDen(p), num = tfNum(p);
  return { N: p.r1 / p.r2, d, den: d.map(x => x / d[0]), num: num / d[0], wss: num * p.V / d[3] };
}

const EQ = {
  kvl: r`i=\dfrac{v_{in}-k_t\omega_1}{R}`,
  x1: r`\dot\omega_1=-\dfrac{k_t^2}{RJ_1}\omega_1-\dfrac{k}{J_1}\tilde\theta+\dfrac{k_t}{RJ_1}v_{in}`,
  gears: r`\omega_2=\dfrac{r_1}{r_2}\omega_g=N\omega_g,\quad\tau_2=\dfrac{r_2}{r_1}\tau_s=\dfrac{\tau_s}{N}`,
  twist: r`\dot{\tilde\theta}=\omega_1-\dfrac{1}{N}\,\omega_2`,
  x3: r`\dot\omega_2=\dfrac{k}{NJ_2}\,\tilde\theta-\dfrac{b}{J_2}\,\omega_2`,
  A: r`\begin{bmatrix}-\frac{k_t^2}{RJ_1}&-\frac{k}{J_1}&0\\1&0&-\frac{1}{N}\\0&\frac{k}{NJ_2}&-\frac{b}{J_2}\end{bmatrix}`,
  self: r`\dfrac{\Omega_1}{E_1}=\dfrac{1}{s+\frac{k_t^2}{RJ_1}},\quad\dfrac{\Omega_2}{E_3}=\dfrac{1}{s+\frac{b}{J_2}}`,
  spring: r`\dfrac{\tilde\Theta}{\Omega_1}=\dfrac{N^2(J_2s+b)}{N^2J_2s^2+N^2bs+k}`,
  D: r`D(s)=(RJ_1s+k_t^2)(N^2J_2s^2+N^2bs+k)+N^2Rk(J_2s+b)`,
  Dg: r`\begin{gathered}D(s)=(RJ_1s+k_t^2)(N^2J_2s^2+N^2bs+k)\\+N^2Rk(J_2s+b)\end{gathered}`,
  tf: r`\dfrac{\Omega_2}{V_{in}}=\dfrac{Nkk_t}{D(s)}`,
  ode: r`\begin{gathered}N^2RJ_1J_2\,\dddot\omega_2+N^2(RbJ_1+k_t^2J_2)\,\ddot\omega_2\\+(RkJ_1+N^2RkJ_2+N^2k_t^2b)\,\dot\omega_2\\+k(k_t^2+N^2Rb)\,\omega_2=Nkk_t\,v_{in}\end{gathered}`,
};
EQ.ss = r`\dot{\mathbf x}=${EQ.A}\mathbf x+\begin{bmatrix}\frac{k_t}{RJ_1}\\0\\0\end{bmatrix}v_{in}`;

const LOOP = () => ({ name: 'Feedback loop', tex: r`\dfrac{\text{out}}{\text{in}}=\dfrac{[[G]]}{1+[[GH]]}`, wrong: ['H', '1-GH', 'G+H'] });

const SPEC = {
  u: 'vᵢₙ', y: 'ω₂ = ω_out', x: ['ω₁', 'θ\u0303', null],
  b: 'kₜ/RJ₁', a: ['kₜ²/RJ₁', null, 'b/J₂'], c21: '1', c32: 'k/NJ₂', c12: 'k/J₁', c23: '1/N',
  closed: [{ n: '1', d: 's + kₜ²/RJ₁' }, { n: '1', d: 's' }, { n: '1', d: 's + b/J₂' }],
  g23: { n: 'N²(J₂s + b)', d: 'N²J₂s² + N²bs + k' },
  g12: { n: 'RJ₁N²(J₂s + b)', d: 'D(s)' }, tail: { n: 'k', d: 'N(J₂s + b)' },
  H: { n: 'Nkkₜ', d: 'D(s)' },
  foot: 'D(s) = (RJ₁s + kₜ²)(N²J₂s² + N²bs + k) + N²Rk(J₂s + b)',
};

const numbers = p => r`\(R=${p.R}\ \Omega\), \(k_t=${p.kt}\) N·m/A, \(J_1=${p.J1}\), \(k=${p.k}\) N·m/rad, \(r_1=${p.r1}\) cm, \(r_2=${p.r2}\) cm, \(J_2=${p.J2}\) kg·m², \(b=${p.b}\) N·m·s, and a ${p.V} V step`;

export default {
  id: 'a2s1',
  title: 'Motor, shaft spring and gears',
  source: 'Assignment 2, system 1',
  tagline: 'A motor winds up a spring that turns a gear train. Write one equation per energy store, draw the simulation diagram, and reduce it loop by loop to a third-order transfer function.',
  params: {
    pdf: { R: 1, kt: 0.5, J1: 0.05, k: 2, r1: 1, r2: 2, J2: 0.2, b: 0.1, V: 12 },
    remix: rng => {
      const [r1, r2] = pick(rng, [[1, 2], [1, 3], [2, 1], [2, 3]]);
      return { R: pick(rng, [0.5, 1, 2]), kt: pick(rng, [0.2, 0.5, 1]), J1: pick(rng, [0.02, 0.05, 0.1]), k: pick(rng, [1, 2, 5, 10]), r1, r2, J2: pick(rng, [0.1, 0.2, 0.5]), b: pick(rng, [0.05, 0.1, 0.2]), V: pick(rng, [6, 12, 24]) };
    },
  },
  // The assignment's answers are symbolic (the tile equations). These numbers are the plots' example values, worked
  // by hand from the transfer function and checked by sympy from the raw physical equations (tests/reference_asg_a2.py).
  key: { den: [1, 5.5, 82.5, 220], num: 200, wss: 10.91 },
  solve,

  problem: p => schematic('vᵢₙ', [
    { label: 'R' }, { label: 'motor', under: 'kₜ, e_b' }, { label: 'J₁' }, { label: 'spring', under: 'k' }, { label: 'r₁ : r₂', under: 'gears' }, { label: 'J₂', under: 'friction b' },
  ], 'ω_out') + r`<p>A DC motor (torque constant \(k_t\), back emf \(e_b\), armature resistance \(R\), no inductance) turns the inertia \(J_1\).
    A torsional spring \(k\) joins \(J_1\) to gear \(r_1\), which has no inertia; gear \(r_2\) turns the load \(J_2\), which has viscous friction \(b\).
    Let \(N=r_1/r_2\), and call the load speed \(\omega_2=\omega_{out}\).</p>
    <p><b>(a)</b> Model the system in state variable form. <b>(b)</b> Draw the simulation diagram and reduce it to find \(\Omega_{out}(s)/V_{in}(s)\).
    <b>(c)</b> Convert the transfer function to an input/output differential equation of the appropriate order.</p>
    <p class="note">For the plots: ${numbers(p)}.</p>`,

  intro: r`This is the notes' modelling example (p.23 and 24: motor, \(J_1\), spring, \(J_2\)) with a gear train added. A shaft is never perfectly stiff:
    the spring between the motor and the load is what makes a real drive ring when it is started quickly, and a controller tuned on a rigid model can excite that ring.
    The tools are the course's modelling recipe: one state per energy store, a simulation diagram with one integrator per state, and loop-by-loop reduction (\(G/(1+GH)\)) to one transfer function.`,
  insights: {
    order: r`Three energy stores, so three first-order equations and a third-order transfer function. The gear \(r_1\) has no inertia, so the angle at the far end of the spring is not a new state: it is tied to \(\theta_2\) by the gears.`,
    kvl: r`With no inductance the current is not a state: it follows the voltage instantly. The term \(-k_t\omega_1/R\) is the back emf, the motor's built-in speed feedback.`,
    x1: (p, A) => r`The \(-\dfrac{k_t^2}{RJ_1}\omega_1\) term is electrical damping: the back emf makes the motor act like viscous friction of \(k_t^2/R=${n(p.kt * p.kt / p.R)}\) N·m·s on \(J_1\), with no friction drawn.`,
    gears: (p, A) => r`Here \(N=${n(A.N)}\): ${A.N < 1 ? 'the load turns slower than gear r₁ and gets more torque' : A.N > 1 ? 'the load turns faster than gear r₁ and gets less torque' : 'speed and torque pass unchanged'}. Speed times \(N\), torque divided by \(N\): power is conserved.`,
    twist: r`The spring stores energy only while its two ends turn at different speeds. Seen from the motor side, the load end of the spring turns at \(\omega_2/N\).`,
    x3: r`The load is driven by the spring torque, divided by \(N\) through the gears, and held back by its friction. Nothing drives \(J_2\) directly from the motor: everything passes through the spring.`,
    ss: r`The \(A\) matrix is tridiagonal: each state talks only to its neighbours. That is why the simulation diagram is a chain of three integrators with loops between neighbours, and why it reduces from the inside out.`,
    self: (p, A) => r`Each self-loop turns an integrator into a first-order lag: \(\omega_1\) on the time constant \(RJ_1/k_t^2=${n(p.R * p.J1 / (p.kt * p.kt))}\) s, \(\omega_2\) on \(J_2/b=${n(p.J2 / p.b)}\) s.`,
    spring: (p, A) => r`The spring and the load make a second-order mode: without friction it would ring at \(\sqrt{k/(N^2J_2)}=${n(Math.sqrt(p.k / (A.N * A.N * p.J2)))}\) rad/s. \(N^2J_2\) is the load inertia seen from the spring's side of the gears.`,
    outer: r`One block is left. The denominator \(D(s)\) is third order, the numerator has no \(s\): no zeros. At \(s=0\) the spring carries a steady torque and the gain is \(Nk_t/(k_t^2+N^2Rb)\).`,
    ode: r`The same model as one third-order differential equation in \(\omega_2\): what a simulator integrates, or what you would fit to a step test of the real drive.`,
    num: (p, A) => r`A ${p.V} V step settles at \(\omega_2=${n(A.wss)}\) rad/s. The complex pair is the spring mode: the drive overshoots and rings before it settles. A stiffer spring (slider) pushes the pair up and the ring gets faster; the rigid-shaft model would miss it entirely.`,
  },

  steps: [
    {
      id: 'order', title: '(a) Order and state variables',
      do: r`How many independent energy stores does this system have, and which variables make a good state vector?`,
      formula: { name: 'Order of a model', tex: r`n=\text{number of independent }[[\text{energy-storing}]]\text{ elements}`, wrong: [r`\text{energy-dissipating}`, r`\text{moving}`] },
      fields: [
        F('order', 'order n', () => 3),
        Choice('states', 'state variables', ['ω₁, θ̃ (spring twist), ω₂', 'i, ω₁, ω₂', 'θ₁, ω₁, θ₂, ω₂', 'ω₁, ω₂'], () => 0),
      ],
      mistakes: [
        { when: v => v.states === 1, say: 'No inductance is drawn, so the current stores no energy: KVL gives it from v_in and ω₁ at every instant.' },
        { when: v => v.order === 4 || v.states === 2, say: 'Angles are not stores by themselves: the spring stores energy in its twist θ̃ = θ₁ − θ_g, one variable.' },
        { when: v => v.order === 2 || v.states === 3, say: 'The spring stores energy too (potential energy ½kθ̃²).' },
      ],
      hints: [r`Inertias store kinetic energy, springs potential energy, inductors magnetic energy. Resistors, friction and gears store none.`, r`The prof's state for a spring is its twist \(\tilde\theta\) (notes p.21 and 23).`],
      working: () => W({
        given: r`resistor \(R\), motor, inertia \(J_1\), spring \(k\), massless gears, inertia \(J_2\), friction \(b\)`,
        need: r`the order of the system and its state variables`,
        formulas: r`order = number of independent energy stores; one state per store`,
        work: [
          r`\(J_1\): kinetic energy \(\tfrac12J_1\omega_1^2\), state \(\omega_1\)`,
          r`spring: potential energy \(\tfrac12k\tilde\theta^2\), state \(\tilde\theta\)`,
          r`\(J_2\): kinetic energy \(\tfrac12J_2\omega_2^2\), state \(\omega_2\)`,
          r`\(R\), \(b\): dissipate; gears: pass energy through; no inductance drawn`,
        ],
        therefore: r`Third order, with \(\mathbf x=[\omega_1\ \ \tilde\theta\ \ \omega_2]^T\).`,
      }),
      draws: 'Three integrators, one per state, start the simulation diagram.', pulse: ['dia'],
    },
    {
      id: 'kvl', title: '(a) Armature current (KVL)',
      do: r`What is the armature current \(i\) in terms of \(v_{in}\) and the motor speed \(\omega_1\)?`,
      build: { tex: r`i=\dfrac{v_{in}-[[k_t\omega_1]]}{[[R]]}`, wrong: [r`k_t\omega_2`, 'k_ti', 'L', 'J_1'] },
      derivation: r`<p class="lbl">KVL around the armature, notes p.23</p>\[v_{in}=R\,i+e_b,\qquad e_b=k_t\,\omega_1\] With no inductance there is no \(L\,di/dt\) term, so the current is set by the voltage and the speed at every instant.`,
      hints: [r`Go around the loop: the source voltage is shared by the resistor and the back emf.`, r`The back emf of a motor is \(e_b=k_t\omega\), with \(\omega\) the speed of its own shaft.`],
      working: () => W({
        given: r`source \(v_{in}\), resistor \(R\), back emf \(e_b\), no inductance`,
        need: r`\(i\) in terms of \(v_{in}\) and \(\omega_1\)`,
        formulas: [r`KVL: the sum of the voltage drops equals the source`, r`motor: \(e_b=k_t\,\omega_1\)`],
        work: [
          r`KVL around the armature: \(v_{in}=R\,i+e_b\)`,
          r`back emf: \(v_{in}=R\,i+k_t\,\omega_1\)`,
          r`solve for \(i\): \(R\,i=v_{in}-k_t\,\omega_1\)`,
        ],
        therefore: r`\(${EQ.kvl}\).`,
      }),
      draws: 'The current equation is added to your model.', pulse: ['model'],
    },
    {
      id: 'x1', title: '(a) State equation for ω₁',
      do: r`Write \(\dot\omega_1\) in terms of \(\omega_1\), \(\tilde\theta\) and \(v_{in}\).`,
      build: { tex: r`\dot\omega_1=-[[\dfrac{k_t^2}{RJ_1}]]\,\omega_1-[[\dfrac{k}{J_1}]]\,\tilde\theta+[[\dfrac{k_t}{RJ_1}]]\,v_{in}`, wrong: [r`\dfrac{k_t}{J_1}`, r`\dfrac{k}{NJ_1}`, r`\dfrac{k_t^2}{R}`, r`\dfrac{R}{J_1}`] },
      derivation: r`<p class="lbl">Newton for \(J_1\), notes p.23</p>\[J_1\dot\omega_1=\tau_m-\tau_s,\qquad\tau_m=k_ti,\qquad\tau_s=k\tilde\theta\] The motor torque drives \(J_1\); the spring, twisted by \(\tilde\theta\), holds it back.`,
      hints: [r`Newton for rotation: \(J_1\dot\omega_1\) is the sum of the torques on \(J_1\). Which two act on it?`, r`Put the current from the KVL step into \(\tau_m=k_ti\), then divide by \(J_1\).`],
      working: () => W({
        given: r`\(${EQ.kvl}\), spring torque \(\tau_s=k\tilde\theta\)`,
        need: r`\(\dot\omega_1\) in terms of \(\omega_1\), \(\tilde\theta\), \(v_{in}\)`,
        formulas: [r`Newton for rotation: \(J\dot\omega=\sum\tau\)`, r`motor: \(\tau_m=k_t\,i\)`],
        work: [
          r`Newton for \(J_1\): \(J_1\dot\omega_1=\tau_m-\tau_s\)`,
          r`motor torque: \(\tau_m=k_t\,i=\dfrac{k_t}{R}v_{in}-\dfrac{k_t^2}{R}\omega_1\)`,
          r`spring torque: \(\tau_s=k\,\tilde\theta\)`,
          r`\(J_1\dot\omega_1=-\dfrac{k_t^2}{R}\omega_1-k\tilde\theta+\dfrac{k_t}{R}v_{in}\)`,
          r`divide by \(J_1\):`,
          r`\(${EQ.x1}\)`,
        ],
        therefore: r`\(${EQ.x1}\).`,
      }),
      draws: 'The first summer of the simulation diagram is wired.', pulse: ['dia', 'model'],
    },
    {
      id: 'gears', title: '(a) Gear relations',
      do: r`Gear \(r_1\) turns at \(\omega_g\) and carries the spring torque \(\tau_s\). What speed and torque does gear \(r_2\) pass to \(J_2\)?`,
      build: { tex: r`\omega_2=[[\dfrac{r_1}{r_2}]]\,\omega_g,\qquad\tau_2=[[\dfrac{r_2}{r_1}]]\,\tau_s`, wrong: ['r_1r_2', r`\dfrac{r_1^2}{r_2^2}`, '1'] },
      derivation: r`<p class="lbl">notes p.22: gears store no energy, they pass it through</p>\[r_1\omega_g=r_2\omega_2\ \text{(same surface speed)},\qquad \tau_s=Fr_1,\ \tau_2=Fr_2\ \text{(same contact force)}\] So \(\omega_2=\dfrac{r_1}{r_2}\omega_g=N\omega_g\) and \(\tau_2=\dfrac{r_2}{r_1}\tau_s=\dfrac{\tau_s}{N}\). Check: \(\tau_2\omega_2=\tau_s\omega_g\).`,
      hints: [r`Where the teeth mesh, both gears have the same surface speed \(r\omega\) and push on each other with the same force \(F\).`, r`Torque is force times radius.`],
      working: () => W({
        given: r`gear \(r_1\) at \(\omega_g\) with torque \(\tau_s\); gear \(r_2\) on \(J_2\)`,
        need: r`\(\omega_2\) and \(\tau_2\) in terms of \(\omega_g\) and \(\tau_s\)`,
        formulas: [r`same surface speed: \(r_1\omega_g=r_2\omega_2\)`, r`same contact force \(F\): \(\tau=F\,r\)`],
        work: [
          r`speed: \(\omega_2=\dfrac{r_1}{r_2}\,\omega_g\)`,
          r`force at the teeth: \(F=\dfrac{\tau_s}{r_1}\)`,
          r`torque on gear \(r_2\): \(\tau_2=F\,r_2=\dfrac{r_2}{r_1}\,\tau_s\)`,
          r`with \(N=r_1/r_2\): \(\omega_2=N\omega_g\), \(\tau_2=\tau_s/N\)`,
          r`check: \(\tau_2\,\omega_2=\dfrac{\tau_s}{N}\cdot N\omega_g=\tau_s\,\omega_g\)`,
        ],
        therefore: r`\(\omega_2=\dfrac{r_1}{r_2}\omega_g=N\omega_g\) and \(\tau_2=\dfrac{r_2}{r_1}\tau_s=\dfrac{\tau_s}{N}\).`,
      }),
      draws: 'The gear relations are added to your model.', pulse: ['model'],
    },
    {
      id: 'twist', title: '(a) State equation for the spring twist',
      do: r`The twist is \(\tilde\theta=\theta_1-\theta_g\). Write \(\dot{\tilde\theta}\) in terms of \(\omega_1\) and \(\omega_2\).`,
      build: { tex: r`\dot{\tilde\theta}=\omega_1-[[\dfrac{1}{N}]]\,\omega_2`, wrong: ['N', '1', r`\dfrac{1}{N^2}`] },
      derivation: r`\[\dot{\tilde\theta}=\dot\theta_1-\dot\theta_g=\omega_1-\omega_g,\qquad\omega_g=\frac{\omega_2}{N}\] Without the gears (notes p.23) this is \(\omega_1-\omega_2\). The gears change only the speed of the spring's far end.`,
      hints: [r`Differentiate the twist: each angle becomes the speed of its end of the spring.`, r`Use the gear relation backwards: the speed of gear \(r_1\) from \(\omega_2\).`],
      working: () => W({
        given: r`\(\tilde\theta=\theta_1-\theta_g\), \(\omega_2=N\omega_g\)`,
        need: r`\(\dot{\tilde\theta}\) in terms of \(\omega_1\), \(\omega_2\)`,
        formulas: r`\(\dot\theta=\omega\) for each end of the spring`,
        work: [
          r`differentiate: \(\dot{\tilde\theta}=\dot\theta_1-\dot\theta_g=\omega_1-\omega_g\)`,
          r`gears: \(\omega_g=\dfrac{\omega_2}{N}=\dfrac{r_2}{r_1}\,\omega_2\)`,
          r`substitute: \(\dot{\tilde\theta}=\omega_1-\dfrac{1}{N}\,\omega_2\)`,
        ],
        therefore: r`\(${EQ.twist}\).`,
      }),
      draws: 'The second summer is wired: ω₁ in, ω₂/N out.', pulse: ['dia', 'model'],
    },
    {
      id: 'x3', title: '(a) State equation for ω₂',
      do: r`Write \(\dot\omega_2\) in terms of \(\tilde\theta\) and \(\omega_2\).`,
      build: { tex: r`\dot\omega_2=[[\dfrac{k}{NJ_2}]]\,\tilde\theta-[[\dfrac{b}{J_2}]]\,\omega_2`, wrong: [r`\dfrac{kN}{J_2}`, r`\dfrac{k}{J_2}`, 'b', r`\dfrac{k}{J_1}`] },
      derivation: r`<p class="lbl">Newton for \(J_2\)</p>\[J_2\dot\omega_2=\tau_2-b\,\omega_2,\qquad\tau_2=\frac{\tau_s}{N}=\frac{k}{N}\tilde\theta\]`,
      hints: [r`Newton for \(J_2\): which torque drives it, and which holds it back?`, r`The spring torque reaches \(J_2\) through the gears.`],
      working: () => W({
        given: r`\(\tau_s=k\tilde\theta\), \(\tau_2=\tau_s/N\), friction \(b\) on \(J_2\)`,
        need: r`\(\dot\omega_2\) in terms of \(\tilde\theta\), \(\omega_2\)`,
        formulas: [r`Newton for rotation: \(J\dot\omega=\sum\tau\)`, r`viscous friction: \(\tau_b=b\,\omega\)`],
        work: [
          r`Newton for \(J_2\): \(J_2\dot\omega_2=\tau_2-b\,\omega_2\)`,
          r`gears: \(\tau_2=\dfrac{\tau_s}{N}=\dfrac{k}{N}\,\tilde\theta\)`,
          r`\(J_2\dot\omega_2=\dfrac{k}{N}\,\tilde\theta-b\,\omega_2\)`,
          r`divide by \(J_2\): \(${EQ.x3}\)`,
        ],
        therefore: r`\(${EQ.x3}\).`,
      }),
      draws: 'The third summer is wired: the simulation diagram is complete.', pulse: ['dia', 'model'],
    },
    {
      id: 'ss', title: '(a) State model in matrix form',
      do: r`Write the state model \(\dot{\mathbf x}=A\mathbf x+Bv_{in}\), \(\omega_2=C\mathbf x\), with \(\mathbf x=[\omega_1\ \ \tilde\theta\ \ \omega_2]^T\).`,
      build: {
        tex: r`\begin{gathered}\dot{\mathbf x}=\begin{bmatrix}-\frac{k_t^2}{RJ_1}&[[-\frac{k}{J_1}]]&0\\1&0&[[-\frac{1}{N}]]\\0&[[\frac{k}{NJ_2}]]&-\frac{b}{J_2}\end{bmatrix}\mathbf x+\begin{bmatrix}[[\frac{k_t}{RJ_1}]]\\0\\0\end{bmatrix}v_{in}\\\omega_2=[[\begin{bmatrix}0&0&1\end{bmatrix}]]\,\mathbf x\end{gathered}`,
        wrong: [r`\frac{k}{J_1}`, r`-\frac{k}{NJ_2}`, '-N', r`\frac{k_t}{J_1}`, r`\begin{bmatrix}1&0&0\end{bmatrix}`],
      },
      hints: [r`Row \(i\) of \(A\) holds the coefficients of \(\omega_1,\tilde\theta,\omega_2\) in the \(i\)-th state equation; \(B\) holds the coefficients of \(v_{in}\).`, r`A state that does not appear in an equation gets a 0.`],
      working: () => W({
        given: [r`\(${EQ.x1}\)`, r`\(${EQ.twist}\), \(${EQ.x3}\)`],
        need: r`\(A\), \(B\), \(C\) with \(\mathbf x=[\omega_1\ \ \tilde\theta\ \ \omega_2]^T\)`,
        formulas: r`\(\dot{\mathbf x}=A\mathbf x+Bu\), \(y=C\mathbf x\) (notes p.20)`,
        work: [
          r`row 1 (\(\dot\omega_1\)): \(-\dfrac{k_t^2}{RJ_1},\ -\dfrac{k}{J_1},\ 0\); input \(\dfrac{k_t}{RJ_1}\)`,
          r`row 2 (\(\dot{\tilde\theta}\)): \(1,\ 0,\ -\dfrac1N\); input 0`,
          r`row 3 (\(\dot\omega_2\)): \(0,\ \dfrac{k}{NJ_2},\ -\dfrac{b}{J_2}\); input 0`,
          r`output \(\omega_2\) is the third state: \(C=[0\ \ 0\ \ 1]\)`,
        ],
        therefore: r`\(\dot{\mathbf x}=A\mathbf x+Bv_{in}\) with \(A=${EQ.A}\), \(B=[\frac{k_t}{RJ_1}\ 0\ 0]^T\), \(C=[0\ 0\ 1]\).`,
      }),
      draws: 'The state model is added to your model.', pulse: ['model'],
    },
    {
      id: 'self', title: '(b) Close the self-loops',
      do: r`In the simulation diagram, two integrators feed back to their own summer. What does each of those loops reduce to?`,
      formula: LOOP(),
      build: { tex: r`\dfrac{\Omega_1}{E_1}=\dfrac{1}{s+[[\frac{k_t^2}{RJ_1}]]},\qquad\dfrac{\Omega_2}{E_3}=\dfrac{1}{s+[[\frac{b}{J_2}]]}`, wrong: [r`\frac{k}{J_1}`, r`\frac{k_t}{RJ_1}`, r`\frac{b}{NJ_2}`] },
      derivation: r`\(E_1\), \(E_3\) are the signals going into each loop (what the rest of its summer passes on). Loop rule with \(G=\dfrac1s\), \(H=a\): \(\dfrac{1/s}{1+a/s}=\dfrac{1}{s+a}\) (notes p.23).`,
      hints: [r`Forward path \(G=\dfrac1s\), feedback \(H\) = the gain on the loop.`, r`Multiply top and bottom by \(s\).`],
      working: () => W({
        given: r`\(\omega_1\) integrator with feedback \(\dfrac{k_t^2}{RJ_1}\); \(\omega_2\) integrator with feedback \(\dfrac{b}{J_2}\)`,
        need: r`each loop as one block`,
        formulas: r`loop rule: \(\dfrac{\text{out}}{\text{in}}=\dfrac{G}{1+GH}\)`,
        work: [
          r`\(\omega_1\) loop: \(\dfrac{1/s}{1+\frac1s\cdot\frac{k_t^2}{RJ_1}}\)`,
          r`\(\times s\): \(\dfrac{\Omega_1}{E_1}=\dfrac{1}{s+\frac{k_t^2}{RJ_1}}\)`,
          r`\(\omega_2\) loop: \(\dfrac{1/s}{1+\frac1s\cdot\frac{b}{J_2}}\)`,
          r`\(\times s\): \(\dfrac{\Omega_2}{E_3}=\dfrac{1}{s+\frac{b}{J_2}}\)`,
          r`the \(\tilde\theta\) integrator has no self-loop: it stays \(\dfrac1s\)`,
        ],
        therefore: r`\(${EQ.self}\).`,
      }),
      draws: 'The self-loops collapse into first-order blocks.', pulse: ['dia'],
    },
    {
      id: 'spring', title: '(b) Close the spring loop',
      do: r`The loop from the second summer through \(\tilde\theta\), \(J_2\) and back through \(1/N\) is next. What does it reduce to, from \(\Omega_1\) to \(\tilde\Theta\)?`,
      formula: LOOP(),
      build: { tex: r`\dfrac{\tilde\Theta}{\Omega_1}=\dfrac{[[N^2(J_2s+b)]]}{N^2J_2s^2+N^2bs+[[k]]}`, wrong: ['N(J_2s+b)', 'J_2s+b', 'Nk', r`\frac{k}{N^2}`] },
      derivation: r`Forward \(G=\dfrac1s\). Feedback \(H=\dfrac{k}{NJ_2}\cdot\dfrac{1}{s+b/J_2}\cdot\dfrac1N=\dfrac{k}{N^2(J_2s+b)}\). The output \(\tilde\theta\) is taken before the loop's return path, so \(\omega_2\) follows from \(\tilde\Theta\) afterwards.`,
      hints: [r`Forward path: the \(\tilde\theta\) integrator. Feedback path: everything from \(\tilde\theta\) back to the second summer.`, r`Simplify \(\dfrac{k}{NJ_2}\cdot\dfrac{1}{s+b/J_2}\) first: multiply top and bottom by \(J_2\).`],
      working: () => W({
        given: r`forward \(\dfrac1s\); return path \(\dfrac{k}{NJ_2}\), \(\dfrac{1}{s+b/J_2}\), \(\dfrac1N\)`,
        need: r`\(\tilde\Theta/\Omega_1\)`,
        formulas: [r`series blocks multiply`, r`loop rule: \(\dfrac{G}{1+GH}\)`],
        work: [
          r`\(\dfrac{k}{NJ_2}\cdot\dfrac{1}{s+\frac{b}{J_2}}=\dfrac{k}{N(J_2s+b)}\)`,
          r`feedback: \(H=\dfrac{k}{N(J_2s+b)}\cdot\dfrac1N=\dfrac{k}{N^2(J_2s+b)}\)`,
          r`loop rule: \(\dfrac{1/s}{1+\frac{k}{N^2s(J_2s+b)}}\)`,
          r`\(\times N^2s(J_2s+b)\): \(\dfrac{N^2(J_2s+b)}{N^2s(J_2s+b)+k}\)`,
          r`expand: \(N^2s(J_2s+b)=N^2J_2s^2+N^2bs\)`,
        ],
        therefore: r`\(${EQ.spring}\).`,
      }),
      draws: 'The spring loop collapses into one block.', pulse: ['dia'],
    },
    {
      id: 'outer', title: '(b) Close the outer loop: the transfer function',
      do: r`One loop is left, through \(k/J_1\). What is \(\Omega_2(s)/V_{in}(s)\)?`,
      formula: LOOP(),
      build: { tex: r`\begin{gathered}\dfrac{\Omega_2}{V_{in}}=\dfrac{[[Nkk_t]]}{D(s)},\\D(s)=(RJ_1s+k_t^2)(N^2J_2s^2+N^2bs+k)\\+[[N^2Rk]](J_2s+b)\end{gathered}`, wrong: ['kk_t', r`\frac{k_t}{N}`, 'Rk', 'N^2RJ_1'] },
      derivation: r`<p class="lbl">the loop through \(k/J_1\)</p>Forward \(F=\dfrac{RJ_1}{RJ_1s+k_t^2}\cdot\dfrac{N^2(J_2s+b)}{N^2J_2s^2+N^2bs+k}\), feedback \(\dfrac{k}{J_1}\).
        <p class="lbl">then the series blocks</p>\[\frac{\Omega_2}{V_{in}}=\frac{k_t}{RJ_1}\cdot\frac{F}{1+F\,k/J_1}\cdot\frac{k}{N(J_2s+b)}\] The \((J_2s+b)\) cancels. Check against the notes (p.24): with \(N=1\), \(b=0\) this is his third-order result.`,
      hints: [r`Simplify the closed self-loop first: \(\dfrac{1}{s+k_t^2/(RJ_1)}=\dfrac{RJ_1}{RJ_1s+k_t^2}\).`, r`After the loop: input gain \(\dfrac{k_t}{RJ_1}\) in front, and \(\dfrac{k}{NJ_2}\cdot\dfrac{1}{s+b/J_2}\) behind.`],
      working: () => W({
        given: [r`\(\dfrac{\Omega_1}{E_1}=\dfrac{RJ_1}{RJ_1s+k_t^2}\), \(${EQ.spring}\)`, r`feedback \(\dfrac{k}{J_1}\); in front \(\dfrac{k_t}{RJ_1}\); behind \(\dfrac{k}{N(J_2s+b)}\)`],
        need: r`\(\Omega_2(s)/V_{in}(s)\)`,
        formulas: [r`loop rule: \(\dfrac{F}{1+FH}\)`, r`series blocks multiply`],
        work: [
          r`forward path from the first summer to \(\tilde\theta\):`,
          r`\(F=\dfrac{RJ_1\,N^2(J_2s+b)}{(RJ_1s+k_t^2)(N^2J_2s^2+N^2bs+k)}\)`,
          r`loop gain: \(F\cdot\dfrac{k}{J_1}\)`,
          r`\(=\dfrac{N^2Rk(J_2s+b)}{(RJ_1s+k_t^2)(N^2J_2s^2+N^2bs+k)}\)`,
          r`loop rule, top and bottom \(\times\) the denominator of \(F\):`,
          r`\(\dfrac{F}{1+Fk/J_1}=\dfrac{RJ_1N^2(J_2s+b)}{D(s)}\)`,
          r`\(${EQ.Dg}\)`,
          r`series: \(\dfrac{k_t}{RJ_1}\cdot\dfrac{RJ_1N^2(J_2s+b)}{D(s)}\cdot\dfrac{k}{N(J_2s+b)}\)`,
          r`cancel \(RJ_1\), \((J_2s+b)\) and one \(N\): \(\dfrac{Nkk_t}{D(s)}\)`,
        ],
        therefore: r`\(${EQ.tf}\) with \(D(s)\) above.`,
      }),
      draws: 'The diagram is one block: the transfer function.', pulse: ['dia', 'model'],
    },
    {
      id: 'ode', title: '(c) Input/output differential equation',
      do: r`Write the input/output differential equation relating \(\omega_2\) to \(v_{in}\).`,
      formula: { name: 'Transfer function to differential equation', tex: r`s^k\,\Omega(s)\ \to\ [[\dfrac{d^k\omega}{dt^k}]]`, wrong: [r`\int\omega\,dt`, r`k\,\omega`] },
      build: { tex: r`\begin{gathered}N^2RJ_1J_2\,\dddot\omega_2+N^2([[RbJ_1+k_t^2J_2]])\,\ddot\omega_2\\+([[RkJ_1+N^2RkJ_2]]+N^2k_t^2b)\,\dot\omega_2\\+k([[k_t^2+N^2Rb]])\,\omega_2=Nkk_t\,v_{in}\end{gathered}`, wrong: ['RbJ_1', 'RkJ_1+RkJ_2', 'k_t^2+Rb', 'N^2RkJ_1+RkJ_2'] },
      hints: [r`Cross-multiply: \(D(s)\,\Omega_2=Nkk_t\,V_{in}\). Expand \(D(s)\) and collect powers of \(s\).`, r`Collect the \(s\) terms from both products: \((RJ_1s)(N^2bs)\)-type terms go to \(s^2\), \((RJ_1s)(k)\) and \(k_t^2N^2bs\) and \(N^2RkJ_2s\) to \(s\).`],
      working: () => W({
        given: r`\(${EQ.tf}\), \(${EQ.Dg}\)`,
        need: r`the third-order differential equation in \(\omega_2\)`,
        formulas: r`zero initial conditions: \(s^k\Omega(s)\to\dfrac{d^k\omega}{dt^k}\)`,
        work: [
          r`cross-multiply: \(D(s)\,\Omega_2=Nkk_t\,V_{in}\)`,
          r`\((RJ_1s+k_t^2)(N^2J_2s^2+N^2bs+k)\):`,
          r`\(s^3\): \(N^2RJ_1J_2\)`,
          r`\(s^2\): \(N^2RbJ_1+N^2k_t^2J_2\)`,
          r`\(s^1\): \(RkJ_1+N^2k_t^2b\); \(s^0\): \(k_t^2k\)`,
          r`\(N^2Rk(J_2s+b)\): \(s^1\): \(N^2RkJ_2\); \(s^0\): \(N^2Rkb\)`,
          r`add: \(s^1\): \(RkJ_1+N^2RkJ_2+N^2k_t^2b\)`,
          r`\(s^0\): \(k_t^2k+N^2Rkb=k(k_t^2+N^2Rb)\)`,
          r`read \(s^3,s^2,s\) as \(\dddot\omega_2,\ddot\omega_2,\dot\omega_2\)`,
        ],
        therefore: r`\(${EQ.ode}\)`,
      }),
      draws: 'The differential equation completes the symbolic model.', pulse: ['model'],
    },
    {
      id: 'num', title: 'For the plots: put the numbers in',
      do: p => r`With ${numbers(p)}: write the characteristic polynomial divided by its \(s^3\) coefficient, the numerator on the same scale, and the final speed.`,
      formula: { name: 'Final value of the speed', tex: r`\omega_{ss}=\lim_{s\to0}[[s]]\cdot\dfrac{V}{s}\cdot\dfrac{Nkk_t}{[[D(0)]]}`, wrong: ['s^2', 'D(\\infty)', 'Nkk_t'] },
      fields: [
        Grid('denominator (monic)', 4, [{ given: '1' }, F('a2', '', (p, A) => A.den[1]), F('a1', '', (p, A) => A.den[2]), F('a0', '', (p, A) => A.den[3])], { heads: ['s³', 's²', 's¹', 's⁰'], short: 'den' }),
        F('b0', r`numerator \(b_0\)`, (p, A) => A.num),
        F('wss', r`\(\omega_{ss}\)`, (p, A) => A.wss, { unit: 'rad/s' }),
      ],
      mistakes: [{ when: (v, p, A) => Math.abs(v.a2 - A.d[1]) < 1e-6 * Math.max(1, Math.abs(A.d[1])), say: 'Divide every coefficient by the s³ coefficient N²RJ₁J₂ first.' }],
      hints: [(p, A) => r`\(N=${n(A.N)}\), so \(N^2=${n(A.N * A.N)}\) and the \(s^3\) coefficient is \(N^2RJ_1J_2=${n(A.d[0])}\).`, r`At \(s=0\), \(D(0)=k(k_t^2+N^2Rb)\): the step settles at \(V\,Nkk_t/D(0)\).`],
      working: (p, A) => {
        const N2 = n(A.N * A.N);
        return W({
          given: [numbers(p), r`\(N=r_1/r_2=${n(A.N)}\), \(N^2=${N2}\)`],
          need: r`monic denominator, \(b_0\), and \(\omega_{ss}\)`,
          formulas: [r`divide \(D(s)\) and \(Nkk_t\) by \(N^2RJ_1J_2\)`, r`\(\omega_{ss}=\dfrac{V\,Nkk_t}{D(0)}\) (final value theorem)`],
          work: [
            r`\(s^3\): \(N^2RJ_1J_2=${N2}\cdot${p.R}\cdot${p.J1}\cdot${p.J2}=${n(A.d[0])}\)`,
            r`\(s^2\): \(N^2(RbJ_1+k_t^2J_2)=${n(A.d[1])}\)`,
            r`\(s^1\): \(RkJ_1+N^2RkJ_2+N^2k_t^2b=${n(A.d[2])}\)`,
            r`\(s^0\): \(k(k_t^2+N^2Rb)=${n(A.d[3])}\)`,
            r`numerator: \(Nkk_t=${n(A.N)}\cdot${p.k}\cdot${p.kt}=${n(A.num * A.d[0])}\)`,
            r`divide by ${n(A.d[0])}: \(a_2=${n(A.den[1])}\), \(a_1=${n(A.den[2])}\), \(a_0=${n(A.den[3])}\), \(b_0=${n(A.num)}\)`,
            r`\(\omega_{ss}=\dfrac{${p.V}\cdot${n(A.num * A.d[0])}}{${n(A.d[3])}}=${n(A.wss)}\) rad/s`,
          ],
          therefore: r`\(\dfrac{\Omega_2}{V_{in}}=\dfrac{${n(A.num)}}{s^3+${n(A.den[1])}s^2+${n(A.den[2])}s+${n(A.den[3])}}\), and the load settles at \(${n(A.wss)}\) rad/s.`,
        });
      },
      draws: 'The drive you modelled spins up, and its poles are on the s-plane.', pulse: ['speed', 'sp'],
    },
  ],

  plots: [
    {
      id: 'dia', title: 'Simulation diagram, reduced as you go',
      svg: ({ done }) => (done('order') ? chainDiagram(SPEC, { stage: stageOf(done, ['self', 'spring', 'outer']), eq: [done('x1'), done('twist'), done('x3')] })
        : emptyDiagram(SPEC.u, SPEC.y)),
    },
    {
      id: 'model', title: 'Your model so far', tex: true,
      svg: ({ done }) => modelPanel([
        ['kvl', 'KVL', EQ.kvl], ['x1', 'state 1', EQ.x1], ['gears', 'gears', EQ.gears], ['twist', 'state 2', EQ.twist], ['x3', 'state 3', EQ.x3],
        ['ss', 'state model', EQ.ss], ['outer', 'transfer function', r`\begin{gathered}${EQ.tf}\\${EQ.Dg}\end{gathered}`], ['ode', 'differential equation', EQ.ode],
      ], done),
    },
    {
      id: 'speed', title: 'Load speed ω₂(t) for the voltage step', h: 230,
      legend: [['--a', 'ω₂(t)'], ['--c', 'final speed']],
      draw(cv, { p, A, v, done, fin }) {
        const k = fin ? v.k : p.k, d = tfDen(p, k);
        return responsePlot(cv, { num: tfNum(p, k), den: d, U: p.V, ok: done('num'), final: tfNum(p, k) * p.V / d[3], yl: 'rad/s', waitNote: 'Finish the model and put numbers in to see it run.' });
      },
    },
    {
      id: 'sp', title: 's-plane: poles of Ω₂/Vᵢₙ', h: 260,
      draw(cv, { p, v, done, fin }) { return polePlot(cv, tfDen(p, fin ? v.k : p.k), done('num')); },
    },
  ],

  controls: [{ id: 'k', label: 'spring stiffness k (N·m/rad)', min: 0.2, max: 40, step: 0.1, init: p => p.k }],
  controlsNote: 'A stiff spring puts the ringing pair far up the jω axis: fast, and the drive behaves almost like a rigid shaft. A soft spring brings the ring down and slows everything. The final speed does not depend on k: in steady state the spring just carries a constant torque.',

  remember: [
    r`One state per energy store: \(\omega\) for an inertia, the twist \(\tilde\theta\) for a spring, \(i\) for an inductor. No inductance: \(i\) is algebraic.`,
    r`Spring: \(\tau_s=k\tilde\theta\), \(\dot{\tilde\theta}=\) (speed of one end) \(-\) (speed of the other end).`,
    r`Gears with \(N=r_1/r_2\): \(\omega_2=N\omega_1\), \(\tau_2=\tau_1/N\) (notes p.22).`,
    r`Simulation diagram: one integrator per state, one summer per state equation. Reduce the innermost loops first with \(\dfrac{G}{1+GH}\).`,
  ],
};
