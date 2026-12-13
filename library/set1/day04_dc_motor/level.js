// Day 4: DC motor with a gear train. The model is symbolic, so the answers are built from tiles; numbers come last.
import {
  F, W, n, nt, dg, pick, roots, sim, range,
  frame, text, note, mark, css, timePlot, line,
} from '../../../playground/kit.js';

const r = String.raw;
// Denominator N^2 J La s^2 + N^2 (J R + b La) s + (N^2 b R + Kt Kb), numerator Kt N.
const tfDen = (p, N = p.N) => [N * N * p.J * p.La, N * N * (p.J * p.R + p.b * p.La), N * N * p.b * p.R + p.Kt * p.Kb];
const wss = (p, N = p.N, V = p.V) => p.Kt * N * V / tfDen(p, N)[2];

function solve(p) {
  const d = tfDen(p);
  return { d, a1: d[1] / d[0], a0: d[2] / d[0], gain: p.Kt * p.N / d[2], wss: wss(p), Nbest: Math.sqrt(p.Kt * p.Kb / (p.b * p.R)) };
}

function schematic() {
  const { svgOpen, svgClose, block, wire, txt } = dg, y = 40;
  const src = block(36, y, 'vᵢₙ', { w: 44 }), rl = block(126, y, 'R, Lₐ', { w: 58 }), m = block(214, y, 'motor', { w: 56 });
  const g = block(312, y, 'gears N', { w: 70 }), ld = block(410, y, 'load J, b', { w: 76 });
  let s = src.svg + wire([[src.r, y], [rl.l, y]]) + rl.svg + wire([[rl.r, y], [m.l, y]]) + m.svg + wire([[m.r, y], [g.l, y]]) + g.svg + wire([[g.r, y], [ld.l, y]]) + ld.svg;
  s += wire([[ld.r, y], [484, y]]) + txt(490, y + 5, 'ω_out', { anchor: 'start' });
  s += txt(170, y - 9, 'iₐ', { size: 13 }) + txt(262, y - 9, 'Tₘ', { size: 13 }) + txt(262, y + 20, 'ωₘ', { size: 13 }) + txt(360, y - 9, 'T', { size: 13 }) + txt(360, y + 20, 'ω', { size: 13 });
  s += txt(214, y + 38, 'Kₜ, K_b', { size: 12 }) + txt(312, y + 38, 'N = r₁/r₂', { size: 12 });
  return svgOpen(540, 90) + s + svgClose;
}

const EQ = {
  kvl: r`L_a\dfrac{di_a}{dt}=v_{in}-R\,i_a-\dfrac{K_b}{N}\,\omega_{out}`,
  gears: r`\omega_{out}=N\,\omega_m,\qquad T_{load}=\dfrac{T_m}{N}`,
  torque: r`J\,\dot\omega_{out}+b\,\omega_{out}=\dfrac{K_t}{N}\,i_a`,
  x1: r`\dot x_1=-\dfrac{R}{L_a}x_1-\dfrac{K_b}{NL_a}x_2+\dfrac{1}{L_a}v_{in}`,
  x2: r`\dot x_2=\dfrac{K_t}{NJ}x_1-\dfrac{b}{J}x_2`,
  tf: r`\dfrac{\Omega_{out}}{V_{in}}=\dfrac{K_tN}{N^2(Js+b)(L_as+R)+K_tK_b}`,
  ode: r`N^2JL_a\,\ddot\omega_{out}+N^2(JR+bL_a)\,\dot\omega_{out}+(N^2bR+K_tK_b)\,\omega_{out}=K_tN\,v_{in}`,
};

export default {
  id: 'day04',
  title: 'DC motor with a gear train',
  source: 'Assignment 2, system 3',
  tagline: 'Two physical laws and two gear relations. Assemble each equation from its parts, then watch the motor you modelled spin up.',
  params: {
    pdf: { R: 2, La: 0.5, Kt: 1, Kb: 1, J: 0.2, b: 0.2, N: 0.5, V: 10 },
    remix: rng => {
      const k = pick(rng, [0.5, 1, 2]);
      return { R: pick(rng, [1, 2, 4]), La: pick(rng, [0.1, 0.2, 0.5]), Kt: k, Kb: k, J: pick(rng, [0.1, 0.2, 0.5]), b: pick(rng, [0.1, 0.2, 0.5]), N: pick(rng, [0.25, 0.5, 2]), V: pick(rng, [5, 10, 12]) };
    },
  },
  // The PDF's answers for this day are symbolic (the tile equations below). These numbers check the bonus step.
  key: { a1: 5, a0: 44, wss: 4.545 },
  solve,

  problem: () => schematic() + r`<p>The motor rotor inertia is negligible. Gear \(r_1\) is on the motor shaft and gear \(r_2\) on the load shaft. Let \(N=r_1/r_2\).</p>
    <p><b>(a)</b> Write the armature (KVL) equation, the load torque equation and the two gear relations. <b>(b)</b> Write the state model with \(x_1=i_a\), \(x_2=\omega_{out}\).
    <b>(c)</b> Reduce to \(\Omega_{out}(s)/V_{in}(s)\). <b>(d)</b> Write the input/output differential equation.</p>`,

  intro: r`The DC motor is the actuator in most of the course's examples (the position controller of notes p.36 is one).
    Before you can design a controller you need its model. This level builds it from two physical laws, and shows that the gear ratio is a design choice, not just a mechanical detail.`,
  insights: {
    gears: r`Gears are a transformer for motion: \(N\) trades speed for torque with no loss of power. A small \(N\) lets a small, fast motor drive a big, slow load.`,
    kvl: r`The back-emf term is negative feedback built into the motor: the faster it spins, the less current it draws. That is why a DC motor settles to a steady speed on its own.`,
    torque: r`The motor torque reaches the load divided by \(N\). The load's inertia and friction are what any controller will have to fight.`,
    x1: p => r`The current responds on the electrical time constant \(L_a/R=${n(p.La / p.R)}\) s, usually much faster than the mechanics.`,
    x2: p => r`The speed responds on the mechanical time constant \(J/b=${n(p.J / p.b)}\) s. The two states are coupled: current makes torque (\(K_t/N\)), speed makes back-emf (\(K_b/N\)).`,
    tf: r`A second-order plant with no integrator: driven by a voltage, the speed settles to a constant. Feed back <i>position</i> (the integral of speed) and it becomes the type 1 plant of Days 5 to 10.`,
    ode: r`The same model as a differential equation: what you would simulate, or fit to a lab measurement.`,
    num: (p, A) => r`\(\omega_{ss}=${n(A.wss)}\) rad/s for ${p.V} V. The slider shows the best ratio, \(N=\sqrt{K_tK_b/(bR)}=${n(A.Nbest)}\): with the gear ratio alone the designer can match motor to load before any controller is added.`,
  },

  steps: [
    {
      id: 'gears', title: '(a) Gear relations',
      do: r`Where the teeth mesh, both gears have the same surface speed and feel the same force. With \(N=r_1/r_2\), relate the load side to the motor side.`,
      build: { tex: r`\omega_{out}=[[N]]\,\omega_m,\qquad T_{load}=\dfrac{T_m}{[[N]]}`, wrong: [r`\dfrac{1}{N}`, 'N^2', 'r_2'] },
      derivation: r`<p class="lbl">same surface speed at the contact point</p>\[r_1\omega_m=r_2\omega_{out}\ \Rightarrow\ \omega_{out}=\frac{r_1}{r_2}\omega_m=N\omega_m\]
        <p class="lbl">same contact force \(F\)</p>\[T_m=Fr_1,\quad T_{load}=Fr_2\ \Rightarrow\ T_{load}=\frac{r_2}{r_1}T_m=\frac{T_m}{N}\]
        <p>Power is conserved: \(T_{load}\,\omega_{out}=T_m\omega_m\). A small \(N\) (small gear driving a big one) trades speed for torque.</p>`,
      hints: ['Equal surface speed: r₁ωₘ = r₂ω_out.', 'Whatever the speed is multiplied by, the torque is divided by, so that power stays the same.'],
      working: () => W({
        given: r`gear \(r_1\) on the motor shaft, \(r_2\) on the load shaft, \(N=r_1/r_2\)`,
        need: r`\(\omega_{out}\) in terms of \(\omega_m\), and \(T_{load}\) in terms of \(T_m\)`,
        formulas: [r`same surface speed: \(r_1\omega_m=r_2\omega_{out}\)`, r`same contact force \(F\): \(T=F\,r\)`],
        work: [
          r`\(\omega_{out}=\dfrac{r_1}{r_2}\,\omega_m=N\,\omega_m\)`,
          r`\(T_m=F\,r_1\), \(T_{load}=F\,r_2\)`,
          r`\(T_{load}=\dfrac{r_2}{r_1}\,T_m=\dfrac{T_m}{N}\)`,
          r`check: \(T_{load}\,\omega_{out}=\dfrac{T_m}{N}\cdot N\omega_m=T_m\,\omega_m\)`,
        ],
        therefore: r`\(\omega_{out}=N\,\omega_m\) and \(T_{load}=T_m/N\): speed times \(N\), torque divided by \(N\).`,
      }),
      draws: 'Your model starts to fill in beside the plot.', pulse: ['model'],
    },
    {
      id: 'kvl', title: '(a) Armature equation (KVL)',
      do: r`Go around the armature loop: the source voltage is shared between the resistor, the inductor and the back-emf. The back-emf is \(K_b\omega_m\): write it in terms of \(\omega_{out}\).`,
      build: { tex: r`L_a\dfrac{di_a}{dt}=v_{in}-R\,[[i_a]]-[[\dfrac{K_b}{N}]]\,\omega_{out}`, wrong: ['K_b', 'K_bN', r`\dfrac{K_t}{N}`, r`\omega_m`] },
      derivation: r`\[v_{in}=Ri_a+L_a\frac{di_a}{dt}+K_b\omega_m,\qquad\omega_m=\frac{\omega_{out}}{N}\] The motor shaft turns \(1/N\) times as fast as the load, so the back-emf seen from the load side is \(\dfrac{K_b}{N}\omega_{out}\).`,
      hints: [r`The back-emf opposes the source and is proportional to the <i>motor</i> speed \(\omega_m\).`, r`\(\omega_m=\omega_{out}/N\).`],
      working: () => W({
        given: r`armature \(R\), \(L_a\), back-emf \(K_b\,\omega_m\), gears \(\omega_{out}=N\,\omega_m\)`,
        need: r`the armature (KVL) equation in terms of \(\omega_{out}\)`,
        formulas: [r`KVL: \(v_{in}=R\,i_a+L_a\dfrac{di_a}{dt}+K_b\,\omega_m\)`, r`\(\omega_m=\dfrac{\omega_{out}}{N}\)`],
        work: [
          r`back-emf: \(K_b\,\omega_m=K_b\,\dfrac{\omega_{out}}{N}=\dfrac{K_b}{N}\,\omega_{out}\)`,
          r`\(v_{in}=R\,i_a+L_a\dfrac{di_a}{dt}+\dfrac{K_b}{N}\,\omega_{out}\)`,
          r`solve for the inductor term: \(${EQ.kvl}\)`,
        ],
        therefore: r`\(${EQ.kvl}\).`,
      }),
      draws: 'The armature equation is added to your model.', pulse: ['model'],
    },
    {
      id: 'torque', title: '(a) Load torque equation',
      do: r`Newton for the load shaft: inertia and friction are driven by the torque that comes through the gears. The motor torque is \(T_m=K_ti_a\).`,
      build: { tex: r`J\,\dot\omega_{out}+[[b]]\,\omega_{out}=[[\dfrac{K_t}{N}]]\,i_a`, wrong: ['K_tN', 'K_t', r`\dfrac{K_b}{N}`, 'J'] },
      derivation: r`\[J\dot\omega_{out}+b\,\omega_{out}=T_{load}=\frac{T_m}{N}=\frac{K_t}{N}i_a\] The rotor inertia is negligible, so all of the motor torque goes through the gears.`,
      hints: ['Viscous friction is b times the speed.', r`\(T_{load}=T_m/N\) and \(T_m=K_ti_a\).`],
      working: () => W({
        given: r`\(T_m=K_t\,i_a\), \(T_{load}=T_m/N\), load inertia \(J\), friction \(b\), rotor inertia negligible`,
        need: r`the load torque equation`,
        formulas: r`Newton on the load shaft: \(J\,\dot\omega_{out}+b\,\omega_{out}=T_{load}\)`,
        work: [
          r`\(T_{load}=\dfrac{T_m}{N}=\dfrac{K_t\,i_a}{N}\)`,
          r`\(J\,\dot\omega_{out}+b\,\omega_{out}=\dfrac{K_t}{N}\,i_a\)`,
        ],
        therefore: r`\(${EQ.torque}\).`,
      }),
      draws: 'The torque equation is added.', pulse: ['model'],
    },
    {
      id: 'x1', title: '(b) State equation for the current',
      do: r`With \(x_1=i_a\) and \(x_2=\omega_{out}\), divide the armature equation by \(L_a\).`,
      build: { tex: r`\dot x_1=-[[\dfrac{R}{L_a}]]\,x_1-[[\dfrac{K_b}{NL_a}]]\,x_2+[[\dfrac{1}{L_a}]]\,v_{in}`, wrong: [r`\dfrac{K_t}{NJ}`, r`\dfrac{b}{J}`, r`\dfrac{K_b}{L_a}`, 'R'] },
      hints: [r`Every term of the armature equation gets divided by \(L_a\).`],
      working: () => W({
        given: r`\(${EQ.kvl}\), \(x_1=i_a\), \(x_2=\omega_{out}\)`,
        need: r`\(\dot x_1\) in terms of \(x_1\), \(x_2\), \(v_{in}\)`,
        formulas: r`\(\dot x_1=\dfrac{di_a}{dt}\): divide the KVL equation by \(L_a\)`,
        work: [
          r`\(\dot x_1=\dfrac{1}{L_a}\Big(v_{in}-R\,x_1-\dfrac{K_b}{N}\,x_2\Big)\)`,
          r`\(\dot x_1=-\dfrac{R}{L_a}x_1-\dfrac{K_b}{NL_a}x_2+\dfrac{1}{L_a}v_{in}\)`,
        ],
        therefore: r`\(${EQ.x1}\).`,
      }),
      draws: 'First state equation added.', pulse: ['model'],
    },
    {
      id: 'x2', title: '(b) State equation for the speed',
      do: r`Divide the torque equation by \(J\).`,
      build: { tex: r`\dot x_2=[[\dfrac{K_t}{NJ}]]\,x_1-[[\dfrac{b}{J}]]\,x_2`, wrong: [r`\dfrac{R}{L_a}`, r`\dfrac{K_b}{NL_a}`, r`\dfrac{K_tN}{J}`, 'b'] },
      derivation: r`\[A=\begin{bmatrix}-\frac{R}{L_a}&-\frac{K_b}{NL_a}\\[4pt]\frac{K_t}{NJ}&-\frac{b}{J}\end{bmatrix},\quad B=\begin{bmatrix}\frac{1}{L_a}\\0\end{bmatrix},\quad C=\begin{bmatrix}0&1\end{bmatrix}\]
        The off-diagonal terms are the coupling: current makes torque (bottom left), speed makes back-emf (top right, with a minus: it is the motor's own built-in negative feedback).`,
      hints: [r`Move \(b\,\omega_{out}\) to the right-hand side, then divide by \(J\).`],
      working: () => W({
        given: r`\(${EQ.torque}\), \(x_1=i_a\), \(x_2=\omega_{out}\)`,
        need: r`\(\dot x_2\) in terms of \(x_1\), \(x_2\)`,
        formulas: r`\(\dot x_2=\dot\omega_{out}\): move \(b\,\omega_{out}\) right, divide by \(J\)`,
        work: [
          r`\(J\,\dot x_2=\dfrac{K_t}{N}\,x_1-b\,x_2\)`,
          r`\(\dot x_2=\dfrac{K_t}{NJ}\,x_1-\dfrac{b}{J}\,x_2\)`,
        ],
        therefore: r`\(${EQ.x2}\).`,
      }),
      draws: 'Second state equation added.', pulse: ['model'],
    },
    {
      id: 'tf', title: '(c) Transfer function',
      do: r`Take Laplace transforms of both equations, solve the torque equation for \(I_a\) and substitute into the armature equation. Clear the fractions.`,
      build: { tex: r`\dfrac{\Omega_{out}}{V_{in}}=\dfrac{[[K_tN]]}{[[N^2]]\,(Js+b)(L_as+R)+[[K_tK_b]]}`, wrong: ['K_t', 'N', r`\dfrac{K_t}{N}`, 'K_bN'] },
      derivation: r`<p class="lbl">from the torque equation</p>\[I_a=\frac{N(Js+b)}{K_t}\,\Omega_{out}\]
        <p class="lbl">into the armature equation</p>\[(L_as+R)\frac{N(Js+b)}{K_t}\Omega_{out}+\frac{K_b}{N}\Omega_{out}=V_{in}\]
        <p class="lbl">multiply through by \(K_tN\)</p>\[\big[N^2(Js+b)(L_as+R)+K_tK_b\big]\Omega_{out}=K_tN\,V_{in}\]
        <p>As a block diagram: electrical block \(\dfrac{1}{L_as+R}\), gain \(\dfrac{K_t}{N}\), mechanical block \(\dfrac{1}{Js+b}\), with \(\dfrac{K_b}{N}\) fed back. That is \(\dfrac{G}{1+GH}\) from Day 1.</p>`,
      hints: [r`Forward path \(G=\dfrac{1}{L_as+R}\cdot\dfrac{K_t}{N}\cdot\dfrac{1}{Js+b}\), feedback \(H=\dfrac{K_b}{N}\). Then \(\dfrac{G}{1+GH}\).`, r`Multiply top and bottom by \(N^2(Js+b)(L_as+R)\).`],
      working: () => W({
        given: r`\(${EQ.kvl}\), \(${EQ.torque}\)`,
        need: r`\(\Omega_{out}(s)/V_{in}(s)\)`,
        formulas: r`Laplace with zero initial conditions: \(\dfrac{d}{dt}\to s\)`,
        work: [
          r`torque: \((Js+b)\,\Omega_{out}=\dfrac{K_t}{N}\,I_a\)`,
          r`\(I_a=\dfrac{N(Js+b)}{K_t}\,\Omega_{out}\)`,
          r`KVL: \((L_as+R)\,I_a+\dfrac{K_b}{N}\,\Omega_{out}=V_{in}\)`,
          r`substitute: \((L_as+R)\dfrac{N(Js+b)}{K_t}\Omega_{out}+\dfrac{K_b}{N}\Omega_{out}=V_{in}\)`,
          r`\(\times K_tN\): \(\big[N^2(Js+b)(L_as+R)+K_tK_b\big]\Omega_{out}\) \(=K_tN\,V_{in}\)`,
        ],
        therefore: r`\(${EQ.tf}\).`,
      }),
      draws: 'The transfer function is added.', pulse: ['model'],
    },
    {
      id: 'ode', title: '(d) Input/output differential equation',
      do: r`Cross-multiply the transfer function, expand \((Js+b)(L_as+R)\), and read each \(s\) as \(d/dt\).`,
      build: { tex: r`\begin{gathered}N^2JL_a\,\ddot\omega_{out}+N^2\big([[JR+bL_a]]\big)\,\dot\omega_{out}\\+\big([[N^2bR]]+K_tK_b\big)\,\omega_{out}=[[K_tN]]\,v_{in}\end{gathered}`, wrong: ['JR', 'bL_a', 'bR', 'JL_a'] },
      hints: [r`\((Js+b)(L_as+R)=JL_as^2+(JR+bL_a)s+bR\).`, r`\(s^2\Omega\to\ddot\omega\), \(s\Omega\to\dot\omega\).`],
      working: () => W({
        given: r`\(${EQ.tf}\)`,
        need: r`the input/output differential equation`,
        formulas: [r`\((Js+b)(L_as+R)=JL_as^2+(JR+bL_a)s+bR\)`, r`\(s^2\Omega\to\ddot\omega\), \(s\,\Omega\to\dot\omega\)`],
        work: [
          r`cross-multiply: \(\big[N^2(Js+b)(L_as+R)+K_tK_b\big]\Omega_{out}\) \(=K_tN\,V_{in}\)`,
          r`expand: \(N^2JL_as^2\,\Omega_{out}+N^2(JR+bL_a)s\,\Omega_{out}\) \(+(N^2bR+K_tK_b)\,\Omega_{out}=K_tN\,V_{in}\)`,
          r`read \(s\) as \(d/dt\) term by term`,
        ],
        therefore: r`\(N^2JL_a\,\ddot\omega_{out}+N^2(JR+bL_a)\,\dot\omega_{out}\) \(+(N^2bR+K_tK_b)\,\omega_{out}=K_tN\,v_{in}\).`,
      }),
      draws: 'The differential equation completes the symbolic model.', pulse: ['model'],
    },
    {
      id: 'num', title: 'Put numbers in (app bonus, not in the PDF)',
      do: p => r`Now use \(R=${p.R}\ \Omega\), \(L_a=${p.La}\) H, \(K_t=K_b=${p.Kt}\), \(J=${p.J}\), \(b=${p.b}\), \(N=${p.N}\).
        Divide the differential equation by its leading coefficient to get \(\ddot\omega+a_1\dot\omega+a_0\omega=\dots\), and find the steady-state speed for a ${p.V} V step.`,
      formula: { name: 'Final value of the motor speed', tex: r`\omega_{ss}=\lim_{s\to0}[[s]]\cdot\dfrac{V}{s}\cdot\dfrac{K_tN}{[[N^2bR+K_tK_b]]}`, wrong: ['s^2', 'N^2JL_a', 'K_tK_b'] },
      fields: [F('a1', r`\(a_1\)`, (p, A) => A.a1), F('a0', r`\(a_0\)`, (p, A) => A.a0), F('wss', r`\(\omega_{ss}\)`, (p, A) => A.wss, { unit: 'rad/s' })],
      hints: [(p, A) => r`Coefficients: \(N^2JL_a=${n(A.d[0])}\), \(N^2(JR+bL_a)=${n(A.d[1])}\), \(N^2bR+K_tK_b=${n(A.d[2])}\).`, (p, A) => r`\(\omega_{ss}=\dfrac{K_tNV}{N^2bR+K_tK_b}=\dfrac{${n(p.Kt * p.N * p.V)}}{${n(A.d[2])}}\)`],
      working: (p, A) => {
        const N2 = n(p.N * p.N);
        return W({
          given: [r`\(R=${p.R}\ \Omega\), \(L_a=${p.La}\) H, \(K_t=K_b=${p.Kt}\)`, r`\(J=${p.J}\), \(b=${p.b}\), \(N=${p.N}\), \(V=${p.V}\) V`],
          need: r`\(a_1\), \(a_0\), and \(\omega_{ss}\) for a ${p.V} V step`,
          formulas: [
            r`\(a_1=\dfrac{N^2(JR+bL_a)}{N^2JL_a}\), \(\ a_0=\dfrac{N^2bR+K_tK_b}{N^2JL_a}\)`,
            r`\(\omega_{ss}=\dfrac{K_tNV}{N^2bR+K_tK_b}\) (final value theorem)`,
          ],
          work: [
            r`\(N^2JL_a=${N2}\cdot${p.J}\cdot${p.La}=${n(A.d[0])}\)`,
            r`\(N^2(JR+bL_a)=${N2}(${p.J}\cdot${p.R}+${p.b}\cdot${p.La})=${n(A.d[1])}\)`,
            r`\(N^2bR+K_tK_b=${N2}\cdot${p.b}\cdot${p.R}+${p.Kt}\cdot${p.Kb}=${n(A.d[2])}\)`,
            r`\(a_1=\dfrac{${n(A.d[1])}}{${n(A.d[0])}}=${n(A.a1)}\)`,
            r`\(a_0=\dfrac{${n(A.d[2])}}{${n(A.d[0])}}=${n(A.a0)}\)`,
            r`\(\omega_{ss}=\dfrac{${p.Kt}\cdot${p.N}\cdot${p.V}}{${n(A.d[2])}}=\dfrac{${n(p.Kt * p.N * p.V)}}{${n(A.d[2])}}=${n(A.wss)}\) rad/s`,
          ],
          therefore: r`\(a_1=${n(A.a1)}\), \(a_0=${n(A.a0)}\), and the load settles at \(\omega_{ss}=${n(A.wss)}\) rad/s.`,
        });
      },
      draws: 'The motor you modelled spins up.', pulse: ['speed', 'sp'],
    },
  ],

  plots: [
    {
      id: 'model', title: 'Your model so far', tex: true,
      svg: ({ done }) => {
        const rows = [['gears', 'gears', EQ.gears], ['kvl', 'KVL', EQ.kvl], ['torque', 'torque', EQ.torque], ['x1', 'state 1', EQ.x1], ['x2', 'state 2', EQ.x2], ['tf', 'transfer function', EQ.tf], ['ode', 'differential eq.', EQ.ode]];
        const got = rows.filter(([id]) => done(id));
        return got.length ? got.map(([, lab, tex]) => `<div class="formula"><div class="fname">${lab}</div>\\[${tex}\\]</div>`).join('')
          : '<p class="note">Each equation you assemble is added here.</p>';
      },
    },
    {
      id: 'speed', title: 'Load speed ω_out(t) for the voltage step', h: 230,
      legend: [['--a', 'ω_out(t)'], ['--c', 'ω_ss']],
      draw(cv, { p, A, v, done, fin }) {
        const N = fin ? v.N : p.N, V = fin ? v.V : p.V, d = tfDen(p, N), sig = d[1] / (2 * d[0]);
        const T = Math.min(40, Math.max(1, 8 / Math.min(sig, Math.abs(roots(d).reduce((m, q) => Math.max(m, q[0]), -1e9)))));
        const s = sim([p.Kt * N], d, () => V, T, 2000), ok = done('num');
        const f = timePlot(cv, s.T, ok ? [{ y: s.T.map(() => wss(p, N, V)), col: css('--c'), w: 1.5, dash: [5, 4] }, { y: s.Y, col: css('--a') }] : [], { hi: A.wss * 1.3, yl: 'rad/s', clamp: [-10, 1e4] });
        if (!ok) note(f, 'Finish the model and put numbers in to see it run.');
        else text(f, T, wss(p, N, V), `ω_ss = ${nt(wss(p, N, V), 3)}`, css('--c'), -6, -6, 'right');
        return f;
      },
    },
    {
      id: 'sp', title: 'Steady-state speed against gear ratio N', h: 220,
      draw(cv, { p, A, v, done, fin }) {
        const N = fin ? v.N : p.N, V = fin ? v.V : p.V, Ns = range(0.05, 4, 200), ys = Ns.map(x => wss(p, x, V));
        const f = frame(cv, [0, 4], [0, Math.max(...ys) * 1.2], { xl: 'N = r₁/r₂', yl: 'ω_ss (rad/s)' });
        if (!done('num')) { note(f, 'Unlocks with the numbers.'); return f; }
        line(f, Ns, ys, css('--axis'), 2);
        mark(f, N, wss(p, N, V), 'dot', css('--a'), 7);
        line(f, [A.Nbest, A.Nbest], [0, wss(p, A.Nbest, V)], css('--c'), 1, [4, 3]);
        text(f, A.Nbest, 0, `fastest at N = ${nt(A.Nbest, 3)}`, css('--c'), 5, -8);
        return f;
      },
    },
  ],

  controls: [
    { id: 'N', label: 'gear ratio N = r₁/r₂', min: 0.05, max: 4, step: 0.01, init: p => p.N },
    { id: 'V', label: 'step voltage (V)', min: 1, max: 24, step: 0.5, init: p => p.V },
  ],
  readout: ({ p, v }) => {
    const d = tfDen(p, v.N), rs = roots(d);
    return `ω_ss = KtNV / (N²bR + KtKb) = ${nt(wss(p, v.N, v.V), 4)} rad/s\npoles: ${rs.map(q => (Math.abs(q[1]) < 1e-9 ? nt(q[0], 3) : `${nt(q[0], 3)}${q[1] < 0 ? '−' : '+'}j${nt(Math.abs(q[1]), 3)}`)).join(',  ')}`;
  },
  controlsNote: 'Small N: the motor spins fast against a light reflected load, but little of that speed reaches the output. Large N: the load is geared up, so friction and back-emf fight harder. In between there is a best ratio, N = √(KtKb / bR).',

  remember: [
    r`Gears with \(N=r_1/r_2\): \(\omega_{out}=N\omega_m\), \(T_{load}=T_m/N\). Speed times \(N\), torque divided by \(N\).`,
    r`Electrical: \(v_{in}=Ri_a+L_a\dot i_a+K_b\omega_m\). Mechanical: \(J\dot\omega+b\omega=\text{torque}\), with \(T_m=K_ti_a\).`,
    r`The back-emf is feedback built into the motor: forward \(\dfrac{1}{L_as+R}\cdot\dfrac{K_t}{N}\cdot\dfrac{1}{Js+b}\), feedback \(\dfrac{K_b}{N}\).`,
    r`Transfer function to differential equation: cross-multiply and read \(s\) as \(d/dt\).`,
  ],
};
