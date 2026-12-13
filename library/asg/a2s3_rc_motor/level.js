// Assignment 2, system 3: v_in through R to a capacitor C, then Ra and La into a DC motor, gears r1/r2, load J with
// friction b. The symbolic version of set1/day04 with the RC input added. Example numbers for the plots.
import { F, Grid, Choice, W, n, pick } from '../../../playground/kit.js';
import { chainDiagram, emptyDiagram, stageOf, modelPanel, responsePlot, polePlot, schematic } from '../a2_common.js';

const r = String.raw;

// Omega_out/V_in = N kt / D(s), D(s) = (RCs+1)[N^2(La s+Ra)(Js+b)+kt^2] + R N^2 (Js+b), expanded.
const tfDen = (p, C = p.C) => {
  const N2 = (p.r1 / p.r2) ** 2, RC = p.R * C;
  return [N2 * RC * p.La * p.J, N2 * (RC * p.La * p.b + RC * p.Ra * p.J + p.La * p.J), N2 * (RC * p.Ra * p.b + p.La * p.b + p.R * p.J + p.Ra * p.J) + p.kt * p.kt * RC, N2 * p.b * (p.R + p.Ra) + p.kt * p.kt];
};
const tfNum = p => (p.r1 / p.r2) * p.kt;

function solve(p) {
  const d = tfDen(p), num = tfNum(p);
  return { N: p.r1 / p.r2, d, den: d.map(x => x / d[0]), num: num / d[0], wss: num * p.V / d[3] };
}

const EQ = {
  x1: r`\dot v_C=-\dfrac{1}{RC}\,v_C-\dfrac{1}{C}\,i_a+\dfrac{1}{RC}\,v_{in}`,
  gears: r`\omega_{out}=\dfrac{r_1}{r_2}\omega_m=N\omega_m,\quad\tau_{load}=\dfrac{r_2}{r_1}\tau_m=\dfrac{\tau_m}{N}`,
  x2: r`\dfrac{di_a}{dt}=\dfrac{1}{L_a}v_C-\dfrac{R_a}{L_a}i_a-\dfrac{k_t}{NL_a}\omega_{out}`,
  x3: r`\dot\omega_{out}=\dfrac{k_t}{NJ}\,i_a-\dfrac{b}{J}\,\omega_{out}`,
  A: r`\begin{bmatrix}-\frac{1}{RC}&-\frac{1}{C}&0\\\frac{1}{L_a}&-\frac{R_a}{L_a}&-\frac{k_t}{NL_a}\\0&\frac{k_t}{NJ}&-\frac{b}{J}\end{bmatrix}`,
  self: r`\begin{gathered}\dfrac{V_C}{E_1}=\dfrac{1}{s+\frac{1}{RC}},\quad\dfrac{I_a}{E_2}=\dfrac{1}{s+\frac{R_a}{L_a}},\quad\dfrac{\Omega_{out}}{E_3}=\dfrac{1}{s+\frac{b}{J}}\end{gathered}`,
  emf: r`\dfrac{I_a}{V_C}=\dfrac{N^2(Js+b)}{N^2(L_as+R_a)(Js+b)+k_t^2}`,
  Dg: r`\begin{gathered}D(s)=(RCs+1)\big[N^2(L_as+R_a)(Js+b)+k_t^2\big]\\+RN^2(Js+b)\end{gathered}`,
  tf: r`\dfrac{\Omega_{out}}{V_{in}}=\dfrac{Nk_t}{D(s)}`,
  ode: r`\begin{gathered}N^2RCL_aJ\,\dddot\omega_{out}+N^2(RCL_ab+RCR_aJ+L_aJ)\,\ddot\omega_{out}\\+\big(N^2(RCR_ab+L_ab+RJ+R_aJ)+k_t^2RC\big)\,\dot\omega_{out}\\+\big(N^2b(R+R_a)+k_t^2\big)\,\omega_{out}=Nk_t\,v_{in}\end{gathered}`,
};
EQ.ss = r`\dot{\mathbf x}=${EQ.A}\mathbf x+\begin{bmatrix}\frac{1}{RC}\\0\\0\end{bmatrix}v_{in}`;

const LOOP = () => ({ name: 'Feedback loop', tex: r`\dfrac{\text{out}}{\text{in}}=\dfrac{[[G]]}{1+[[GH]]}`, wrong: ['H', '1-GH', 'G+H'] });

const SPEC = {
  u: 'vᵢₙ', y: 'ω_out', x: ['v_C', 'iₐ', null],
  b: '1/RC', a: ['1/RC', 'Rₐ/Lₐ', 'b/J'], c21: '1/Lₐ', c32: 'kₜ/NJ', c12: '1/C', c23: 'kₜ/NLₐ',
  closed: [{ n: '1', d: 's + 1/RC' }, { n: '1', d: 's + Rₐ/Lₐ' }, { n: '1', d: 's + b/J' }],
  g23: { n: 'N²(Js + b)', d: 'N²(Lₐs + Rₐ)(Js + b) + kₜ²' },
  g12: { n: 'RCN²(Js + b)', d: 'D(s)' }, tail: { n: 'kₜ', d: 'N(Js + b)' },
  H: { n: 'Nkₜ', d: 'D(s)' },
  foot: 'D(s) = (RCs + 1)[N²(Lₐs + Rₐ)(Js + b) + kₜ²] + RN²(Js + b)',
};

const numbers = p => r`\(R=${p.R}\ \Omega\), \(C=${p.C}\) F, \(R_a=${p.Ra}\ \Omega\), \(L_a=${p.La}\) H, \(k_t=${p.kt}\) N·m/A, \(r_1=${p.r1}\) cm, \(r_2=${p.r2}\) cm, \(J=${p.J}\) kg·m², \(b=${p.b}\) N·m·s, and a ${p.V} V step`;

export default {
  id: 'a2s3',
  title: 'RC input, motor and gears',
  source: 'Assignment 2, system 3',
  tagline: 'Day 4\'s geared motor with an RC filter in front: three energy stores, a third-order model, and a simulation diagram that reduces in three moves.',
  params: {
    pdf: { R: 1, C: 0.1, Ra: 2, La: 0.5, kt: 1, r1: 1, r2: 2, J: 0.5, b: 0.5, V: 12 },
    remix: rng => {
      const [r1, r2] = pick(rng, [[1, 2], [1, 3], [2, 1], [2, 3]]);
      return { R: pick(rng, [0.5, 1, 2]), C: pick(rng, [0.05, 0.1, 0.2, 0.5]), Ra: pick(rng, [1, 2, 4]), La: pick(rng, [0.1, 0.2, 0.5]), kt: pick(rng, [0.5, 1, 2]), r1, r2, J: pick(rng, [0.1, 0.2, 0.5]), b: pick(rng, [0.1, 0.2, 0.5]), V: pick(rng, [6, 12, 24]) };
    },
  },
  // The assignment's answers are symbolic (the tile equations). These numbers are the plots' example values, worked
  // by hand from the transfer function and checked by sympy from the raw physical equations (tests/reference_asg_a2.py).
  key: { den: [1, 15, 90, 220], num: 80, wss: 4.364 },
  solve,

  problem: p => schematic('vᵢₙ', [
    { label: 'R' }, { label: 'C', under: 'to ground' }, { label: 'Rₐ, Lₐ' }, { label: 'motor', under: 'kₜ, e_b' }, { label: 'r₁ : r₂', under: 'gears' }, { label: 'J', under: 'friction b' },
  ], 'ω_out') + r`<p>The source \(v_{in}\) feeds, through a resistance \(R\), a node with a capacitance \(C\) to ground. From that node the armature (\(R_a\), \(L_a\)) of a DC motor
    (torque constant \(k_t\), back emf \(e_b\)) is connected. Gear \(r_1\) is on the motor shaft and gear \(r_2\) turns the load \(J\), which has viscous friction \(b\).
    The rotor inertia is negligible. Let \(N=r_1/r_2\).</p>
    <p><b>(a)</b> Model the system in state variable form. <b>(b)</b> Draw the simulation diagram and reduce it to find \(\Omega_{out}(s)/V_{in}(s)\).
    <b>(c)</b> Convert the transfer function to an input/output differential equation of the appropriate order.</p>
    <p class="note">For the plots: ${numbers(p)}.</p>`,

  intro: r`Day 4 modelled the geared motor; here a resistor and a capacitor filter its supply, as a real drive's input stage or a supply with a long cable does.
    The filter adds one energy store, so the model becomes third order, and it adds a loop: the motor's current drains the capacitor, so the filter and the motor are not just in series.
    The tools are the modelling recipe of notes p.20 to 23 (KCL, KVL, Newton, gears, one state per store) and loop-by-loop reduction of the simulation diagram.`,
  insights: {
    order: r`Three energy stores (\(C\), \(L_a\), \(J\)), three states. The motor speed \(\omega_m\) is not a fourth state: the gears tie it to \(\omega_{out}\) at every instant.`,
    x1: (p) => r`On its own the capacitor charges on \(RC=${n(p.R * p.C)}\) s. The \(-i_a/C\) term is the motor drawing charge: the load pulls the filter's voltage down.`,
    gears: (p, A) => r`Here \(N=${n(A.N)}\): ${A.N < 1 ? 'the load turns slower than the motor and gets more torque' : A.N > 1 ? 'the load turns faster than the motor and gets less torque' : 'speed and torque pass unchanged'}. Speed times \(N\), torque divided by \(N\).`,
    x2: r`The armature sees the capacitor voltage, not \(v_{in}\). The back emf, seen from the load side, is \(\dfrac{k_t}{N}\omega_{out}\): the motor turns \(1/N\) times as fast as the load.`,
    x3: (p) => r`The load responds on its mechanical time constant \(J/b=${n(p.J / p.b)}\) s, pushed by \(\dfrac{k_t}{N}i_a\), the motor torque through the gears.`,
    ss: r`Tridiagonal: \(v_C\) talks to \(i_a\), \(i_a\) talks to \(\omega_{out}\). Each coupling comes as a pair with opposite signs, the signature of energy passing back and forth.`,
    self: r`Three first-order lags: the filter (\(1/RC\)), the armature (\(R_a/L_a\)) and the load (\(b/J\)). If nothing coupled them, these would be the three poles.`,
    emf: r`This block is Day 4's motor, seen from the capacitor: the back-emf loop is the motor's built-in speed feedback, and it is closed before the filter is.`,
    outer: r`The motor current loads the filter: that is the \(RN^2(Js+b)\) term. Set \(C=0\) and \(D(s)\) becomes Day 4's denominator with \(R+R_a\) in place of the armature resistance.`,
    ode: r`Third order: the capacitor added one derivative to Day 4's second-order equation.`,
    num: (p, A) => r`A ${p.V} V step settles at \(${n(A.wss)}\) rad/s: at DC the capacitor is open, so the motor sees \(v_{in}\) through \(R+R_a\). The filter does not change where the speed ends up, only how it gets there (slider).`,
  },

  steps: [
    {
      id: 'order', title: '(a) Order and state variables',
      do: r`How many independent energy stores does this system have, and which variables make a good state vector?`,
      formula: { name: 'Order of a model', tex: r`n=\text{number of independent }[[\text{energy-storing}]]\text{ elements}`, wrong: [r`\text{energy-dissipating}`, r`\text{moving}`] },
      fields: [
        F('order', 'order n', () => 3),
        Choice('states', 'state variables', ['v_C, iₐ, ω_out', 'iₐ, ω_out', 'v_C, i_R, iₐ, ω_out', 'v_C, iₐ, ω_m, ω_out'], () => 0),
      ],
      mistakes: [
        { when: v => v.states === 1 || v.order === 2, say: 'The capacitor stores energy too (½Cv²): its voltage is a state.' },
        { when: v => v.states === 3, say: 'The gears tie ω_m to ω_out (ω_out = Nω_m): one speed, one state.' },
        { when: v => v.states === 2 || v.order === 4, say: 'The current in R stores nothing: it is (v_in − v_C)/R at every instant.' },
      ],
      hints: [r`Capacitors store electric energy, inductors magnetic energy, inertias kinetic energy. Resistors, friction and gears store none.`, r`The rotor inertia is negligible.`],
      working: () => W({
        given: r`\(R\), \(C\), \(R_a\), \(L_a\), motor (no rotor inertia), gears, load \(J\), friction \(b\)`,
        need: r`the order of the system and its state variables`,
        formulas: r`order = number of independent energy stores; one state per store`,
        work: [
          r`\(C\): electric energy \(\tfrac12Cv_C^2\), state \(v_C\)`,
          r`\(L_a\): magnetic energy \(\tfrac12L_ai_a^2\), state \(i_a\)`,
          r`\(J\): kinetic energy \(\tfrac12J\omega_{out}^2\), state \(\omega_{out}\)`,
          r`\(R\), \(R_a\), \(b\): dissipate; gears pass energy through`,
        ],
        therefore: r`Third order, with \(\mathbf x=[v_C\ \ i_a\ \ \omega_{out}]^T\).`,
      }),
      draws: 'Three integrators, one per state, start the simulation diagram.', pulse: ['dia'],
    },
    {
      id: 'x1', title: '(a) State equation for v_C (KCL)',
      do: r`Write \(\dot v_C\) in terms of \(v_C\), \(i_a\) and \(v_{in}\).`,
      build: { tex: r`\dot v_C=-[[\dfrac{1}{RC}]]\,v_C-[[\dfrac{1}{C}]]\,i_a+\dfrac{1}{RC}\,v_{in}`, wrong: [r`\dfrac{R}{C}`, r`RC`, r`\dfrac{1}{L_a}`] },
      derivation: r`<p class="lbl">KCL at the capacitor node</p>\[\frac{v_{in}-v_C}{R}=C\frac{dv_C}{dt}+i_a\] The current through \(R\) splits: part charges \(C\) (notes p.21: \(v_C=q/C\), so \(i_C=C\dot v_C\)), the rest feeds the armature.`,
      hints: [r`KCL at the node: the current arriving through \(R\) equals the current into \(C\) plus the armature current.`, r`The capacitor current is \(C\,dv_C/dt\). Solve for \(dv_C/dt\).`],
      working: () => W({
        given: r`\(R\) from \(v_{in}\) to the node, \(C\) to ground, armature current \(i_a\) out of the node`,
        need: r`\(\dot v_C\) in terms of \(v_C\), \(i_a\), \(v_{in}\)`,
        formulas: [r`KCL: current in = current out`, r`capacitor: \(i_C=C\,\dot v_C\); resistor: \(i_R=\dfrac{v_R}{R}\)`],
        work: [
          r`current through \(R\): \(i_R=\dfrac{v_{in}-v_C}{R}\)`,
          r`KCL at the node: \(i_R=C\,\dot v_C+i_a\)`,
          r`\(C\,\dot v_C=\dfrac{v_{in}-v_C}{R}-i_a\)`,
          r`divide by \(C\): \(${EQ.x1}\)`,
        ],
        therefore: r`\(${EQ.x1}\).`,
      }),
      draws: 'The first summer of the simulation diagram is wired.', pulse: ['dia', 'model'],
    },
    {
      id: 'gears', title: '(a) Gear relations',
      do: r`Gear \(r_1\) is on the motor shaft (speed \(\omega_m\), torque \(\tau_m\)). What speed and torque reach the load?`,
      build: { tex: r`\omega_{out}=[[\dfrac{r_1}{r_2}]]\,\omega_m,\qquad\tau_{load}=[[\dfrac{r_2}{r_1}]]\,\tau_m`, wrong: ['r_1r_2', r`\dfrac{r_1^2}{r_2^2}`, '1'] },
      derivation: r`<p class="lbl">notes p.22</p>\[r_1\omega_m=r_2\omega_{out}\ \text{(same surface speed)},\qquad \tau_m=Fr_1,\ \tau_{load}=Fr_2\ \text{(same force)}\] With \(N=r_1/r_2\): \(\omega_{out}=N\omega_m\), \(\tau_{load}=\tau_m/N\), and \(\tau_{load}\omega_{out}=\tau_m\omega_m\).`,
      hints: [r`Where the teeth mesh, both gears have the same surface speed \(r\omega\) and push with the same force \(F\).`, r`Torque is force times radius.`],
      working: () => W({
        given: r`gear \(r_1\) on the motor (\(\omega_m\), \(\tau_m\)), gear \(r_2\) on the load`,
        need: r`\(\omega_{out}\) and \(\tau_{load}\)`,
        formulas: [r`same surface speed: \(r_1\omega_m=r_2\omega_{out}\)`, r`same contact force \(F\): \(\tau=F\,r\)`],
        work: [
          r`speed: \(\omega_{out}=\dfrac{r_1}{r_2}\,\omega_m=N\omega_m\)`,
          r`force at the teeth: \(F=\dfrac{\tau_m}{r_1}\)`,
          r`load torque: \(\tau_{load}=F\,r_2=\dfrac{r_2}{r_1}\,\tau_m=\dfrac{\tau_m}{N}\)`,
          r`check: \(\tau_{load}\,\omega_{out}=\dfrac{\tau_m}{N}\cdot N\omega_m=\tau_m\,\omega_m\)`,
        ],
        therefore: r`\(${EQ.gears}\).`,
      }),
      draws: 'The gear relations are added to your model.', pulse: ['model'],
    },
    {
      id: 'x2', title: '(a) State equation for iₐ (KVL)',
      do: r`Write \(di_a/dt\) in terms of \(v_C\), \(i_a\) and \(\omega_{out}\).`,
      build: { tex: r`\dfrac{di_a}{dt}=[[\dfrac{1}{L_a}]]\,v_C-[[\dfrac{R_a}{L_a}]]\,i_a-[[\dfrac{k_t}{NL_a}]]\,\omega_{out}`, wrong: [r`\dfrac{k_t}{L_a}`, r`\dfrac{k_tN}{L_a}`, r`\dfrac{1}{C}`, r`\dfrac{R}{L_a}`] },
      derivation: r`<p class="lbl">KVL around the armature</p>\[v_C=R_ai_a+L_a\frac{di_a}{dt}+e_b,\qquad e_b=k_t\omega_m=\frac{k_t}{N}\omega_{out}\] The armature is fed by the capacitor's voltage.`,
      hints: [r`KVL around the armature: the capacitor voltage is shared by \(R_a\), \(L_a\) and the back emf.`, r`The back emf uses the motor's own speed \(\omega_m=\omega_{out}/N\).`],
      working: () => W({
        given: r`armature \(R_a\), \(L_a\) fed by \(v_C\); \(e_b=k_t\omega_m\); \(\omega_{out}=N\omega_m\)`,
        need: r`\(di_a/dt\) in terms of \(v_C\), \(i_a\), \(\omega_{out}\)`,
        formulas: [r`KVL: \(v_C=R_ai_a+L_a\dfrac{di_a}{dt}+e_b\)`, r`motor: \(e_b=k_t\,\omega_m\)`],
        work: [
          r`back emf: \(e_b=k_t\omega_m=k_t\dfrac{\omega_{out}}{N}\)`,
          r`KVL: \(v_C=R_ai_a+L_a\dfrac{di_a}{dt}+\dfrac{k_t}{N}\omega_{out}\)`,
          r`\(L_a\dfrac{di_a}{dt}=v_C-R_ai_a-\dfrac{k_t}{N}\omega_{out}\)`,
          r`divide by \(L_a\):`,
          r`\(${EQ.x2}\)`,
        ],
        therefore: r`\(${EQ.x2}\).`,
      }),
      draws: 'The second summer is wired.', pulse: ['dia', 'model'],
    },
    {
      id: 'x3', title: '(a) State equation for ω_out (Newton)',
      do: r`Write \(\dot\omega_{out}\) in terms of \(i_a\) and \(\omega_{out}\).`,
      build: { tex: r`\dot\omega_{out}=[[\dfrac{k_t}{NJ}]]\,i_a-[[\dfrac{b}{J}]]\,\omega_{out}`, wrong: [r`\dfrac{k_tN}{J}`, r`\dfrac{k_t}{J}`, 'b', r`\dfrac{J}{b}`] },
      derivation: r`<p class="lbl">Newton for the load</p>\[J\dot\omega_{out}=\tau_{load}-b\,\omega_{out},\qquad\tau_{load}=\frac{\tau_m}{N}=\frac{k_t}{N}i_a\] The rotor inertia is negligible, so all of the motor torque goes through the gears.`,
      hints: [r`Newton for \(J\): the torque through the gears drives it, friction holds it back.`, r`\(\tau_m=k_ti_a\), divided by \(N\) at the load.`],
      working: () => W({
        given: r`\(\tau_m=k_ti_a\), \(\tau_{load}=\tau_m/N\), load \(J\), friction \(b\)`,
        need: r`\(\dot\omega_{out}\) in terms of \(i_a\), \(\omega_{out}\)`,
        formulas: [r`Newton for rotation: \(J\dot\omega=\sum\tau\)`, r`viscous friction: \(\tau_b=b\,\omega\)`],
        work: [
          r`Newton for \(J\): \(J\dot\omega_{out}=\tau_{load}-b\,\omega_{out}\)`,
          r`gears: \(\tau_{load}=\dfrac{\tau_m}{N}=\dfrac{k_t}{N}\,i_a\)`,
          r`\(J\dot\omega_{out}=\dfrac{k_t}{N}\,i_a-b\,\omega_{out}\)`,
          r`divide by \(J\): \(${EQ.x3}\)`,
        ],
        therefore: r`\(${EQ.x3}\).`,
      }),
      draws: 'The third summer is wired: the simulation diagram is complete.', pulse: ['dia', 'model'],
    },
    {
      id: 'ss', title: '(a) State model in matrix form',
      do: r`Write the state model \(\dot{\mathbf x}=A\mathbf x+Bv_{in}\), \(\omega_{out}=C\mathbf x\), with \(\mathbf x=[v_C\ \ i_a\ \ \omega_{out}]^T\).`,
      build: {
        tex: r`\begin{gathered}\dot{\mathbf x}=\begin{bmatrix}-\frac{1}{RC}&[[-\frac{1}{C}]]&0\\\frac{1}{L_a}&-\frac{R_a}{L_a}&[[-\frac{k_t}{NL_a}]]\\0&[[\frac{k_t}{NJ}]]&-\frac{b}{J}\end{bmatrix}\mathbf x+\begin{bmatrix}[[\frac{1}{RC}]]\\0\\0\end{bmatrix}v_{in}\\\omega_{out}=[[\begin{bmatrix}0&0&1\end{bmatrix}]]\,\mathbf x\end{gathered}`,
        wrong: [r`\frac{1}{C}`, r`-\frac{k_t}{NJ}`, r`\frac{1}{R}`, r`-\frac{k_tN}{L_a}`, r`\begin{bmatrix}1&0&0\end{bmatrix}`],
      },
      hints: [r`Row \(i\) of \(A\) holds the coefficients of \(v_C,i_a,\omega_{out}\) in the \(i\)-th state equation; \(B\) holds the coefficients of \(v_{in}\).`, r`A state that does not appear in an equation gets a 0.`],
      working: () => W({
        given: [r`\(${EQ.x1}\), \(${EQ.x3}\)`, r`\(${EQ.x2}\)`],
        need: r`\(A\), \(B\), \(C\) with \(\mathbf x=[v_C\ \ i_a\ \ \omega_{out}]^T\)`,
        formulas: r`\(\dot{\mathbf x}=A\mathbf x+Bu\), \(y=C\mathbf x\) (notes p.20)`,
        work: [
          r`row 1 (\(\dot v_C\)): \(-\dfrac{1}{RC},\ -\dfrac{1}{C},\ 0\); input \(\dfrac{1}{RC}\)`,
          r`row 2 (\(di_a/dt\)): \(\dfrac{1}{L_a},\ -\dfrac{R_a}{L_a},\ -\dfrac{k_t}{NL_a}\); input 0`,
          r`row 3 (\(\dot\omega_{out}\)): \(0,\ \dfrac{k_t}{NJ},\ -\dfrac{b}{J}\); input 0`,
          r`output \(\omega_{out}\) is the third state: \(C=[0\ \ 0\ \ 1]\)`,
        ],
        therefore: r`\(\dot{\mathbf x}=A\mathbf x+Bv_{in}\) with \(A=${EQ.A}\), \(B=[\frac{1}{RC}\ 0\ 0]^T\), \(C=[0\ 0\ 1]\).`,
      }),
      draws: 'The state model is added to your model.', pulse: ['model'],
    },
    {
      id: 'self', title: '(b) Close the self-loops',
      do: r`In the simulation diagram, every integrator feeds back to its own summer. What does each of those loops reduce to?`,
      formula: LOOP(),
      build: { tex: r`\begin{gathered}\dfrac{V_C}{E_1}=\dfrac{1}{s+[[\frac{1}{RC}]]},\qquad\dfrac{I_a}{E_2}=\dfrac{1}{s+[[\frac{R_a}{L_a}]]}\\\dfrac{\Omega_{out}}{E_3}=\dfrac{1}{s+[[\frac{b}{J}]]}\end{gathered}`, wrong: [r`\frac{1}{C}`, r`\frac{k_t}{NL_a}`, r`\frac{J}{b}`, r`RC`] },
      derivation: r`\(E_1\), \(E_2\), \(E_3\) are the signals going into each loop (what the rest of its summer passes on). Loop rule with \(G=\dfrac1s\), \(H=a\): \(\dfrac{1/s}{1+a/s}=\dfrac{1}{s+a}\) (notes p.23).`,
      hints: [r`Forward path \(G=\dfrac1s\), feedback \(H\) = the gain on the loop.`, r`Multiply top and bottom by \(s\).`],
      working: () => W({
        given: r`integrators with self-loops \(\dfrac{1}{RC}\), \(\dfrac{R_a}{L_a}\), \(\dfrac{b}{J}\)`,
        need: r`each loop as one block`,
        formulas: r`loop rule: \(\dfrac{\text{out}}{\text{in}}=\dfrac{G}{1+GH}\)`,
        work: [
          r`\(v_C\) loop: \(\dfrac{1/s}{1+\frac1s\cdot\frac{1}{RC}}=\dfrac{1}{s+\frac{1}{RC}}\)`,
          r`\(\times RC\): \(\dfrac{V_C}{E_1}=\dfrac{RC}{RCs+1}\)`,
          r`\(i_a\) loop: \(\dfrac{1/s}{1+\frac1s\cdot\frac{R_a}{L_a}}=\dfrac{1}{s+\frac{R_a}{L_a}}\)`,
          r`\(\times L_a\): \(\dfrac{I_a}{E_2}=\dfrac{L_a}{L_as+R_a}\)`,
          r`\(\omega_{out}\) loop: \(\dfrac{1/s}{1+\frac1s\cdot\frac{b}{J}}=\dfrac{1}{s+\frac{b}{J}}\)`,
          r`\(\times J\): \(\dfrac{\Omega_{out}}{E_3}=\dfrac{J}{Js+b}\)`,
        ],
        therefore: r`\(${EQ.self}\).`,
      }),
      draws: 'The self-loops collapse into first-order blocks.', pulse: ['dia'],
    },
    {
      id: 'emf', title: '(b) Close the back-emf loop',
      do: r`The loop from the second summer through \(i_a\), the load and back through the back emf is next. What does the path from \(V_C\) to \(I_a\) reduce to?`,
      formula: LOOP(),
      build: { tex: r`\dfrac{I_a}{V_C}=\dfrac{[[N^2(Js+b)]]}{N^2(L_as+R_a)(Js+b)+[[k_t^2]]}`, wrong: ['N(Js+b)', 'Js+b', 'k_t', r`\frac{k_t^2}{N}`] },
      derivation: r`In front \(\dfrac{1}{L_a}\); forward \(\dfrac{L_a}{L_as+R_a}\); return path \(\dfrac{k_t}{NJ}\cdot\dfrac{J}{Js+b}\cdot\dfrac{k_t}{NL_a}\). The output \(i_a\) is taken before the return path; \(\omega_{out}\) follows from \(I_a\) afterwards. This is Day 4's motor loop.`,
      hints: [r`Forward path: the closed \(i_a\) block. Feedback: everything from \(i_a\) back to the second summer. Then the \(1/L_a\) in front.`, r`Clear the fractions: multiply top and bottom by \(N^2(L_as+R_a)(Js+b)\).`],
      working: () => W({
        given: r`in front \(\dfrac{1}{L_a}\); forward \(\dfrac{L_a}{L_as+R_a}\); return \(\dfrac{k_t}{NJ}\), \(\dfrac{J}{Js+b}\), \(\dfrac{k_t}{NL_a}\)`,
        need: r`\(I_a/V_C\)`,
        formulas: [r`series blocks multiply`, r`loop rule: \(\dfrac{G}{1+GH}\)`],
        work: [
          r`return path: \(H=\dfrac{k_t}{NJ}\cdot\dfrac{J}{Js+b}\cdot\dfrac{k_t}{NL_a}\)`,
          r`\(=\dfrac{k_t^2}{N^2L_a(Js+b)}\)`,
          r`loop gain: \(GH=\dfrac{L_a}{L_as+R_a}\cdot\dfrac{k_t^2}{N^2L_a(Js+b)}\)`,
          r`\(=\dfrac{k_t^2}{N^2(L_as+R_a)(Js+b)}\)`,
          r`loop rule, top and bottom \(\times N^2(L_as+R_a)(Js+b)\):`,
          r`\(\dfrac{G}{1+GH}=\dfrac{N^2L_a(Js+b)}{N^2(L_as+R_a)(Js+b)+k_t^2}\)`,
          r`gain in front, \(\dfrac{1}{L_a}\): the \(L_a\) cancels`,
        ],
        therefore: r`\(${EQ.emf}\).`,
      }),
      draws: 'The back-emf loop collapses into one block.', pulse: ['dia'],
    },
    {
      id: 'outer', title: '(b) Close the outer loop: the transfer function',
      do: r`One loop is left, through \(1/C\). What is \(\Omega_{out}(s)/V_{in}(s)\)?`,
      formula: LOOP(),
      build: { tex: r`\begin{gathered}\dfrac{\Omega_{out}}{V_{in}}=\dfrac{[[Nk_t]]}{D(s)},\\D(s)=(RCs+1)\big[N^2(L_as+R_a)(Js+b)+k_t^2\big]\\+[[RN^2]](Js+b)\end{gathered}`, wrong: ['k_t', r`\frac{k_t}{N}`, 'R', 'RCN^2'] },
      derivation: r`<p class="lbl">the loop through \(1/C\)</p>Forward from the first summer to \(i_a\): \(F=\dfrac{RC}{RCs+1}\cdot\dfrac{I_a}{V_C}\), feedback \(\dfrac1C\).
        <p class="lbl">then the series blocks</p>\[\frac{\Omega_{out}}{V_{in}}=\frac{1}{RC}\cdot\frac{F}{1+F/C}\cdot\frac{k_t}{N(Js+b)}\] The \((Js+b)\) cancels. With \(C=0\) this is Day 4's transfer function with \(R+R_a\) as the armature resistance.`,
      hints: [r`The closed \(v_C\) block is \(\dfrac{RC}{RCs+1}\).`, r`After the loop: \(\dfrac{1}{RC}\) in front, \(\dfrac{k_t}{NJ}\cdot\dfrac{J}{Js+b}\) behind.`],
      working: () => W({
        given: [r`\(\dfrac{V_C}{E_1}=\dfrac{RC}{RCs+1}\), \(${EQ.emf}\)`, r`feedback \(\dfrac1C\); in front \(\dfrac{1}{RC}\); behind \(\dfrac{k_t}{N(Js+b)}\)`],
        need: r`\(\Omega_{out}(s)/V_{in}(s)\)`,
        formulas: [r`loop rule: \(\dfrac{F}{1+FH}\)`, r`series blocks multiply`],
        work: [
          r`forward path from the first summer to \(i_a\):`,
          r`\(F=\dfrac{RC\,N^2(Js+b)}{(RCs+1)\big[N^2(L_as+R_a)(Js+b)+k_t^2\big]}\)`,
          r`loop gain: \(F\cdot\dfrac{1}{C}\)`,
          r`\(=\dfrac{RN^2(Js+b)}{(RCs+1)\big[N^2(L_as+R_a)(Js+b)+k_t^2\big]}\)`,
          r`loop rule, top and bottom \(\times\) the denominator of \(F\):`,
          r`\(\dfrac{I_a}{E_1}=\dfrac{RCN^2(Js+b)}{D(s)}\)`,
          r`\(${EQ.Dg}\)`,
          r`series: \(\dfrac{1}{RC}\cdot\dfrac{RCN^2(Js+b)}{D(s)}\cdot\dfrac{k_t}{N(Js+b)}\)`,
          r`cancel \(RC\), \((Js+b)\) and one \(N\): \(\dfrac{Nk_t}{D(s)}\)`,
        ],
        therefore: r`\(${EQ.tf}\) with \(D(s)\) above.`,
      }),
      draws: 'The diagram is one block: the transfer function.', pulse: ['dia', 'model'],
    },
    {
      id: 'ode', title: '(c) Input/output differential equation',
      do: r`Write the input/output differential equation relating \(\omega_{out}\) to \(v_{in}\).`,
      formula: { name: 'Transfer function to differential equation', tex: r`s^k\,\Omega(s)\ \to\ [[\dfrac{d^k\omega}{dt^k}]]`, wrong: [r`\int\omega\,dt`, r`k\,\omega`] },
      build: { tex: r`\begin{gathered}N^2RCL_aJ\,\dddot\omega_{out}+N^2([[RCL_ab+RCR_aJ+L_aJ]])\,\ddot\omega_{out}\\+\big(N^2(RCR_ab+L_ab+RJ+R_aJ)+[[k_t^2RC]]\big)\,\dot\omega_{out}\\+\big([[N^2b(R+R_a)]]+k_t^2\big)\,\omega_{out}=Nk_t\,v_{in}\end{gathered}`, wrong: ['RCL_ab+L_aJ', 'k_t^2', 'N^2bR', 'N^2bR_a'] },
      hints: [r`Cross-multiply: \(D(s)\,\Omega_{out}=Nk_t\,V_{in}\). Expand \(N^2(L_as+R_a)(Js+b)\) first, then multiply by \((RCs+1)\).`, r`\(N^2(L_as+R_a)(Js+b)=N^2\big(L_aJs^2+(L_ab+R_aJ)s+R_ab\big)\).`],
      working: () => W({
        given: r`\(${EQ.tf}\), \(${EQ.Dg}\)`,
        need: r`the third-order differential equation in \(\omega_{out}\)`,
        formulas: r`zero initial conditions: \(s^k\Omega(s)\to\dfrac{d^k\omega}{dt^k}\)`,
        work: [
          r`cross-multiply: \(D(s)\,\Omega_{out}=Nk_t\,V_{in}\)`,
          r`\(N^2(L_as+R_a)(Js+b)\)`,
          r`\(=N^2L_aJs^2+N^2(L_ab+R_aJ)s+N^2R_ab\)`,
          r`\(\times(RCs+1)\), \(s^3\): \(N^2RCL_aJ\)`,
          r`\(s^2\): \(N^2(RCL_ab+RCR_aJ)+N^2L_aJ\)`,
          r`\(s^1\): \(N^2RCR_ab+N^2(L_ab+R_aJ)\); \(s^0\): \(N^2R_ab\)`,
          r`\(k_t^2(RCs+1)\): \(s^1\): \(k_t^2RC\); \(s^0\): \(k_t^2\)`,
          r`\(RN^2(Js+b)\): \(s^1\): \(N^2RJ\); \(s^0\): \(N^2Rb\)`,
          r`add: \(s^1\): \(N^2(RCR_ab+L_ab+RJ+R_aJ)+k_t^2RC\)`,
          r`\(s^0\): \(N^2b(R+R_a)+k_t^2\)`,
          r`read \(s^3,s^2,s\) as \(\dddot\omega,\ddot\omega,\dot\omega\)`,
        ],
        therefore: r`\(${EQ.ode}\)`,
      }),
      draws: 'The differential equation completes the symbolic model.', pulse: ['model'],
    },
    {
      id: 'num', title: 'For the plots: put the numbers in',
      do: p => r`With ${numbers(p)}: write the characteristic polynomial divided by its \(s^3\) coefficient, the numerator on the same scale, and the final speed.`,
      formula: { name: 'Final value of the speed', tex: r`\omega_{ss}=\lim_{s\to0}[[s]]\cdot\dfrac{V}{s}\cdot\dfrac{Nk_t}{[[D(0)]]}`, wrong: ['s^2', r`D(\infty)`, 'Nk_t'] },
      fields: [
        Grid('denominator (monic)', 4, [{ given: '1' }, F('a2', '', (p, A) => A.den[1]), F('a1', '', (p, A) => A.den[2]), F('a0', '', (p, A) => A.den[3])], { heads: ['s³', 's²', 's¹', 's⁰'], short: 'den' }),
        F('b0', r`numerator \(b_0\)`, (p, A) => A.num),
        F('wss', r`\(\omega_{ss}\)`, (p, A) => A.wss, { unit: 'rad/s' }),
      ],
      mistakes: [
        { when: (v, p, A) => Math.abs(v.a2 - A.d[1]) < 1e-6 * Math.max(1, Math.abs(A.d[1])), say: 'Divide every coefficient by the s³ coefficient N²RCLₐJ first.' },
        { when: (v, p, A) => Math.abs(v.wss - p.V * A.N * p.kt / (A.N * A.N * p.b * p.Ra + p.kt * p.kt)) < 1e-6, say: 'At DC the capacitor is open but R is still in series with the armature: R + Rₐ.' },
      ],
      hints: [(p, A) => r`\(N=${n(A.N)}\), so \(N^2=${n(A.N * A.N)}\) and the \(s^3\) coefficient is \(N^2RCL_aJ=${n(A.d[0])}\).`, r`At \(s=0\), \(D(0)=N^2b(R+R_a)+k_t^2\).`],
      working: (p, A) => {
        const N2 = n(A.N * A.N);
        return W({
          given: [numbers(p), r`\(N=r_1/r_2=${n(A.N)}\), \(N^2=${N2}\), \(RC=${n(p.R * p.C)}\)`],
          need: r`monic denominator, \(b_0\), and \(\omega_{ss}\)`,
          formulas: [r`divide \(D(s)\) and \(Nk_t\) by \(N^2RCL_aJ\)`, r`\(\omega_{ss}=\dfrac{V\,Nk_t}{D(0)}\) (final value theorem)`],
          work: [
            r`\(s^3\): \(N^2RCL_aJ=${N2}\cdot${n(p.R * p.C)}\cdot${p.La}\cdot${p.J}=${n(A.d[0])}\)`,
            r`\(s^2\): \(N^2(RCL_ab+RCR_aJ+L_aJ)=${n(A.d[1])}\)`,
            r`\(s^1\): \(N^2(RCR_ab+L_ab+RJ+R_aJ)+k_t^2RC=${n(A.d[2])}\)`,
            r`\(s^0\): \(N^2b(R+R_a)+k_t^2=${n(A.d[3])}\)`,
            r`numerator: \(Nk_t=${n(A.N)}\cdot${p.kt}=${n(A.num * A.d[0])}\)`,
            r`divide by ${n(A.d[0])}: \(a_2=${n(A.den[1])}\), \(a_1=${n(A.den[2])}\), \(a_0=${n(A.den[3])}\), \(b_0=${n(A.num)}\)`,
            r`\(\omega_{ss}=\dfrac{${p.V}\cdot${n(A.num * A.d[0])}}{${n(A.d[3])}}=${n(A.wss)}\) rad/s`,
          ],
          therefore: r`\(\dfrac{\Omega_{out}}{V_{in}}=\dfrac{${n(A.num)}}{s^3+${n(A.den[1])}s^2+${n(A.den[2])}s+${n(A.den[3])}}\), and the load settles at \(${n(A.wss)}\) rad/s.`,
        });
      },
      draws: 'The drive you modelled spins up, and its poles are on the s-plane.', pulse: ['speed', 'sp'],
    },
  ],

  plots: [
    {
      id: 'dia', title: 'Simulation diagram, reduced as you go',
      svg: ({ done }) => (done('order') ? chainDiagram(SPEC, { stage: stageOf(done, ['self', 'emf', 'outer']), eq: [done('x1'), done('x2'), done('x3')] })
        : emptyDiagram(SPEC.u, SPEC.y)),
    },
    {
      id: 'model', title: 'Your model so far', tex: true,
      svg: ({ done }) => modelPanel([
        ['x1', 'state 1 (KCL)', EQ.x1], ['gears', 'gears', EQ.gears], ['x2', 'state 2 (KVL)', EQ.x2], ['x3', 'state 3 (Newton)', EQ.x3],
        ['ss', 'state model', EQ.ss], ['outer', 'transfer function', r`\begin{gathered}${EQ.tf}\\${EQ.Dg}\end{gathered}`], ['ode', 'differential equation', EQ.ode],
      ], done),
    },
    {
      id: 'speed', title: 'Load speed ω_out(t) for the voltage step', h: 230,
      legend: [['--a', 'ω_out(t)'], ['--c', 'final speed']],
      draw(cv, { p, v, done, fin }) {
        const d = tfDen(p, fin ? v.C : p.C);
        return responsePlot(cv, { num: tfNum(p), den: d, U: p.V, ok: done('num'), final: tfNum(p) * p.V / d[3], yl: 'rad/s', waitNote: 'Finish the model and put numbers in to see it run.' });
      },
    },
    {
      id: 'sp', title: 's-plane: poles of Ω_out/Vᵢₙ', h: 260,
      draw(cv, { p, v, done, fin }) { return polePlot(cv, tfDen(p, fin ? v.C : p.C), done('num')); },
    },
  ],

  controls: [{ id: 'C', label: 'capacitance C (F)', min: 0.002, max: 2, step: 0.002, init: p => p.C }],
  controlsNote: 'A small C barely filters: one pole runs far to the left and the drive behaves like Day 4\'s with R added to the armature. A large C slows the supply: the filter pole comes in and dominates the start-up. The final speed never changes, because at DC the capacitor is open.',

  remember: [
    r`KCL at a capacitor node: current in through \(R\) = \(C\dot v_C\) + current out.`,
    r`Armature KVL: \(v=R_ai_a+L_a\dot i_a+k_t\omega_m\); gears \(\omega_{out}=N\omega_m\), \(\tau_{load}=\tau_m/N\) with \(N=r_1/r_2\).`,
    r`Three energy stores (\(C\), \(L_a\), \(J\)): third order. The geared motor speed is not a separate state.`,
    r`Reduce from the inside out: the three self-loops, the back-emf loop, then the loop through \(1/C\).`,
  ],
};
