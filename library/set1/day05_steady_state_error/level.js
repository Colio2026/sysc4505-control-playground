// Day 5: steady-state error. System type, Kp/Kv/Ka, e_ss for step/ramp/parabola, then a feedforward gain.
import {
  F, W, Grid, n, nt, fac, dg, pick, pmul, padd, roots, errorConstants, sim, range,
  frame, line, text, note, css, timePlot,
} from '../../../playground/kit.js';

const r = String.raw;
const Gnum = (p, Kg = p.Kg) => [Kg, Kg * p.z];
const Gden = p => pmul(pmul([1, 0], [1, p.p1]), [1, p.p2]);
const tEnd = den => Math.min(20, Math.max(4, 7 / Math.min(...roots(den).map(q => -q[0]))));
const Gtex = p => r`\dfrac{${p.Kg}(s+${p.z})}{s(s+${p.p1})(s+${p.p2})}`;

function solve(p) {
  const ec = errorConstants(Gnum(p), Gden(p));
  return {
    type: ec.type, Kp: ec.Kp, Kv: ec.Kv, Ka: ec.Ka,
    essStep: 1 / (1 + ec.Kp), essRamp: p.A / ec.Kv, essPara: ec.Ka === 0 ? Infinity : 1 / ec.Ka,
    bDen: [p.tau, 1, p.Kpl], essB0: 1 / p.Kpl, ki: 1 / p.Kpl,
  };
}

// Error e(t) = r(t) - c(t) of the unity loop for an input u(t): E/R = D/(D+N).
function errSim(p, Kg, u, T) {
  const d = Gden(p);
  return sim(d, padd(d, Gnum(p, Kg)), u, T, 1500);
}

export default {
  id: 'day05',
  title: 'Steady-state error',
  source: 'Assignment 3, Q1 and Q2',
  tagline: 'How far behind does the loop end up? Count the integrators, take one limit, read the answer off the table.',
  params: {
    pdf: { Kg: 20, z: 2, p1: 4, p2: 5, A: 3, Kpl: 5, tau: 0.5 },
    remix: rng => ({
      Kg: pick(rng, [10, 20, 30, 40, 60]), z: pick(rng, [1, 2, 3]), p1: pick(rng, [2, 3, 4]), p2: pick(rng, [5, 6, 8, 10]),
      A: pick(rng, [2, 3, 4, 5]), Kpl: pick(rng, [2, 4, 5, 8, 10]), tau: pick(rng, [0.1, 0.2, 0.25, 0.5, 1]),
    }),
  },
  key: { type: 1, Kp: Infinity, Kv: 2, Ka: 0, essStep: 0, essRamp: 1.5, essPara: Infinity, ki: 0.2 },
  solve,

  problem: p => r`<p><b>(a)</b> For the loop below, find the system type, \(K_p\), \(K_v\), \(K_a\), and \(e_{ss}\) for
    \(r(t)=1\), \(r(t)=${n(p.A)}t\) and \(r(t)=t^2/2\).</p>`
    + dg.loop({ blocks: [{ n: `${p.Kg}(s+${p.z})`, d: `s(s+${p.p1})(s+${p.p2})` }], err: 'E(s)' })
    + r`<p><b>(b)</b> The input is the ramp \(r(t)=at\). Find \(k_i\) so that the steady-state error \(r(t)-c(t)\) is zero.</p>`
    + dg.loop({ pre: 'kᵢs + 1', blocks: [{ n: `${p.Kpl}`, d: `s(${p.tau}s+1)` }] }),

  intro: r`A loop can be perfectly stable and still be <b>inaccurate</b>: it can settle at the wrong value, or chase a moving target and never catch it.
    This level measures that steady-state error without simulating anything, straight from the open loop: count its integrators (the system type), take one limit (an error constant), read the error.
    Part (b) then removes a ramp error with a block <i>outside</i> the loop, so stability is not touched at all.`,
  insights: {
    type: (p, A) => r`Type ${A.type}: one integrator in the loop. Before computing anything you already know the story: a constant command is followed with zero error, a ramp with a fixed lag, and a parabola is lost for good.`,
    Kp: r`\(K_p=\infty\) means the step error is zero: the integrator keeps pushing as long as any error remains, so the only place the loop can settle is exactly on target. <b>Position commands are tracked perfectly.</b>
      (This \(K_p\) is the position error <i>constant</i>, not the proportional gain of a PID controller. Same letter, different thing.)`,
    Kv: (p, A) => r`\(K_v=${n(A.Kv)}\ \text{s}^{-1}\) is the loop's "speed gain": the bigger it is, the smaller the lag when following a ramp. It is set by the loop gain, so doubling the gain halves the ramp error, as long as the loop stays stable (Day 6 says how far you can push it).`,
    Ka: r`\(K_a=0\): a type 1 loop cannot keep up with an accelerating command. Following a parabola would need a second integrator (type 2).`,
    essStep: r`Zero step error confirmed: the output lands exactly on a constant command. For a positioning system (a motor turning to an angle) that is the property you want.`,
    essRamp: (p, A) => r`A ramp of slope ${n(p.A)} is followed at the same slope, but always ${n(A.essRamp)} behind. If the spec demanded less lag, you would raise \(K_v\): more gain, or a lag compensator that adds low-frequency gain without hurting stability (Day 10).`,
    essPara: r`The error grows without bound: this loop cannot follow an accelerating target. That is a hard limit of the system type, not something a gain can fix.`,
    bT: r`The block \(k_is+1\) sits <i>outside</i> the loop: it shapes the input, not the closed-loop poles. Stability, damping and settling time stay exactly as they were.`,
    essB0: (p, A) => r`Without the block the ramp lag is \(1/K_v=${n(A.essB0)}\) per unit of slope: the ordinary type 1 lag you found in part (a), in a new loop.`,
    ki: (p, A) => r`\(k_i=${n(A.ki)}\) s feeds forward exactly the extra input the loop needs to keep pace with the ramp: <b>zero ramp error without touching stability.</b>
      Feedforward fixes tracking of a known command; feedback is still what fights disturbances and model errors.`,
  },

  steps: [
    {
      id: 'type', title: 'Find the system type',
      do: p => r`Look at the <b>open-loop</b> transfer function \(G(s)=${Gtex(p)}\). Count its poles at \(s=0\).`,
      formula: { name: 'System type', tex: r`\text{type}=\text{number of }[[\text{open-loop}]]\text{ poles at }[[s=0]]`, wrong: [r`\text{closed-loop}`, 's=-1', r`\text{zeros}`] },
      derivation: r`Each pole at the origin is an integrator \(1/s\) in the loop. An integrator keeps pushing until its input (the error) is zero, so every integrator kills the error for one more kind of input: step, then ramp, then parabola.`,
      fields: [F('type', 'type', (p, A) => A.type, { tol: { abs: 0.01, rel: 0 } })],
      mistakes: [{ when: v => v.type === 3, say: 'That is the order (how many poles in total). The type counts only the poles sitting at s = 0.' }],
      hints: [r`Look only at the denominator of \(G(s)\). How many bare factors of \(s\) does it have?`, 'One bare s is one integrator. One integrator is type 1.'],
      working: (p, A) => W({
        given: r`\(G(s)=${Gtex(p)}\)`,
        need: r`the system type`,
        formulas: r`type = number of open-loop poles at \(s=0\)`,
        work: [
          r`denominator \(s(s+${p.p1})(s+${p.p2})\): poles at \(s=0,\ -${p.p1},\ -${p.p2}\)`,
          r`poles at \(s=0\): one bare factor \(s\), so ${A.type}`,
        ],
        therefore: r`The system is <b>type ${A.type}</b> (one integrator in the loop).`,
      }),
    },
    {
      id: 'Kp', title: 'Position constant Kp',
      do: r`Take the limit of \(G(s)\) as \(s\to0\). Type <span class="mono">inf</span> if it blows up.`,
      formula: { name: 'Position error constant', tex: r`K_p=\lim_{s\to0}[[G(s)]]`, wrong: ['sG(s)', 's^2G(s)', 'T(s)'] },
      derivation: r`<p class="lbl">error of a unity-feedback loop</p>\[E(s)=\frac{R(s)}{1+G(s)}\]
        <p class="lbl">final value theorem with a step \(R/s\)</p>\[e_{ss}=\lim_{s\to0}s\cdot\frac{R/s}{1+G(s)}=\frac{R}{1+\lim G(s)}=\frac{R}{1+K_p}\]`,
      fields: [F('Kp', r`\(K_p\)`, (p, A) => A.Kp)],
      mistakes: [{ when: (v, p, A) => Math.abs(v.Kp - A.Kv) < 0.02 * A.Kv, say: r`That is \(\lim sG(s)\), which is \(K_v\). \(K_p\) has no extra \(s\) in front.` }],
      hints: [r`Put \(s=0\) straight into \(G(s)\). What does the bare \(s\) in the denominator do?`, r`Dividing by zero: \(K_p=\infty\). That is true for every system of type 1 or higher.`],
      working: (p, A) => W({
        given: r`\(G(s)=${Gtex(p)}\)`,
        need: r`\(K_p\)`,
        formulas: r`\(K_p=\lim_{s\to0}G(s)\)`,
        work: [
          r`numerator at \(s=0\): \(${p.Kg}(0+${p.z})=${p.Kg * p.z}\)`,
          r`denominator at \(s=0\): \(0\cdot(0+${p.p1})(0+${p.p2})=0\)`,
          r`\(K_p=\dfrac{${p.Kg * p.z}}{0}=${n(A.Kp)}\)`,
        ],
        therefore: r`\(K_p=${n(A.Kp)}\).`,
      }),
    },
    {
      id: 'Kv', title: 'Velocity constant Kv',
      do: r`Multiply \(G(s)\) by \(s\) first, then let \(s\to0\).`,
      formula: { name: 'Velocity error constant', tex: r`K_v=\lim_{s\to0}[[s]]\,G(s)`, wrong: ['s^2', '1', r`\dfrac{1}{s}`] },
      derivation: r`<p class="lbl">ramp \(R/s^2\) into the final value theorem</p>\[e_{ss}=\lim_{s\to0}s\cdot\frac{R/s^2}{1+G(s)}=\lim_{s\to0}\frac{R}{s+sG(s)}=\frac{R}{K_v}\]`,
      fields: [F('Kv', r`\(K_v\)`, (p, A) => A.Kv, { unit: 's⁻¹' })],
      mistakes: [
        { when: (v, p) => Math.abs(v.Kv - p.Kg / (p.p1 * p.p2)) < 1e-3, say: r`Do not drop the zero: at \(s=0\) the factor \((s+z)\) is \(z\), not 1.` },
        { when: (v, p) => Math.abs(v.Kv - p.Kg) < 1e-6, say: r`Put \(s=0\) into every remaining factor, top and bottom.` },
      ],
      hints: [r`The \(s\) you multiply by cancels the bare \(s\) in the denominator. Then put \(s=0\) in what is left.`, p => r`\(K_v=\dfrac{${p.Kg}\cdot${p.z}}{${p.p1}\cdot${p.p2}}\)`],
      working: (p, A) => W({
        given: r`\(G(s)=${Gtex(p)}\)`,
        need: r`\(K_v\)`,
        formulas: r`\(K_v=\lim_{s\to0}s\,G(s)\)`,
        work: [
          r`\(s\,G(s)=\dfrac{${p.Kg}(s+${p.z})}{(s+${p.p1})(s+${p.p2})}\)`,
          r`at \(s=0\): \(\dfrac{${p.Kg}\cdot${p.z}}{${p.p1}\cdot${p.p2}}=\dfrac{${p.Kg * p.z}}{${p.p1 * p.p2}}=${n(A.Kv)}\)`,
        ],
        therefore: r`\(K_v=${n(A.Kv)}\ \text{s}^{-1}\).`,
      }),
      draws: 'The output c(t) now follows the ramp, lagging behind it.', pulse: ['ramp'],
    },
    {
      id: 'Ka', title: 'Acceleration constant Ka',
      do: r`Multiply \(G(s)\) by \(s^2\), then let \(s\to0\).`,
      formula: { name: 'Acceleration error constant', tex: r`K_a=\lim_{s\to0}[[s^2]]\,G(s)`, wrong: ['s', 's^3', '1'] },
      derivation: r`<p class="lbl">Prof. Schwartz's table (unity feedback)</p>
        \[\begin{array}{c|ccc|ccc}\text{type}&K_p&K_v&K_a&\text{step}&\text{ramp}&\text{parabola}\\\hline
        0&K_p&0&0&\frac{R}{1+K_p}&\infty&\infty\\ 1&\infty&K_v&0&0&\frac{R}{K_v}&\infty\\ 2&\infty&\infty&K_a&0&0&\frac{R}{K_a}\end{array}\]
        <p>The finite, non-zero entry sits on the diagonal: type \(N\) has a finite constant for the input \(t^N\).</p>`,
      fields: [F('Ka', r`\(K_a\)`, (p, A) => A.Ka, { unit: 's⁻²' })],
      mistakes: [{ when: (v, p, A) => Math.abs(v.Ka - A.Kv) < 0.02 * A.Kv, say: r`That is \(K_v\). With \(s^2\) in front, one \(s\) is left over after the cancel.` }],
      hints: [r`One \(s\) cancels the pole at the origin. The other \(s\) is still there when you put \(s=0\).`, r`\(K_a=0\cdot K_v=0\).`],
      working: (p, A) => W({
        given: r`\(G(s)=${Gtex(p)}\), \(K_v=${n(A.Kv)}\ \text{s}^{-1}\)`,
        need: r`\(K_a\)`,
        formulas: r`\(K_a=\lim_{s\to0}s^2G(s)=\lim_{s\to0}s\cdot\big(sG(s)\big)\)`,
        work: [
          r`\(s^2G(s)=s\cdot\dfrac{${p.Kg}(s+${p.z})}{(s+${p.p1})(s+${p.p2})}\)`,
          r`at \(s=0\): \(0\cdot${n(A.Kv)}=${n(A.Ka)}\)`,
        ],
        therefore: r`\(K_a=${n(A.Ka)}\ \text{s}^{-2}\).`,
      }),
    },
    {
      id: 'essStep', title: 'Error for the step',
      do: r`Find \(e_{ss}\) for \(r(t)=1\).`,
      formula: { name: 'Step error', tex: r`e_{ss}=\dfrac{R}{1+[[K_p]]}`, wrong: ['K_v', 'K_a', 'G(s)'] },
      fields: [F('essStep', r`\(e_{ss}\)`, (p, A) => A.essStep)],
      hints: [r`\(K_p=\infty\). What is \(1/(1+\infty)\)?`],
      working: (p, A) => W({
        given: r`\(r(t)=1\), so \(R=1\); \(K_p=${n(A.Kp)}\)`,
        need: r`\(e_{ss}\) for the step`,
        formulas: r`\(e_{ss}=\dfrac{R}{1+K_p}\)`,
        work: r`\(e_{ss}=\dfrac{1}{1+${n(A.Kp)}}=${n(A.essStep)}\)`,
        therefore: r`\(e_{ss}=${n(A.essStep)}\): the integrator drives the step error all the way to zero.`,
      }),
      draws: 'The step error decays to your 0.', pulse: ['err'],
    },
    {
      id: 'essRamp', title: 'Error for the ramp',
      do: p => r`Find \(e_{ss}\) for \(r(t)=${n(p.A)}t\). Here \(R=${n(p.A)}\) is the slope.`,
      formula: { name: 'Ramp error', tex: r`e_{ss}=\dfrac{R}{[[K_v]]}`, wrong: ['1+K_v', 'K_p', 'K_a'] },
      fields: [F('essRamp', r`\(e_{ss}\)`, (p, A) => A.essRamp)],
      mistakes: [
        { when: (v, p, A) => Math.abs(v.essRamp - 1 / A.Kv) < 1e-3 && p.A !== 1, say: (v, p) => r`That is for a unit ramp. This ramp has slope \(R=${n(p.A)}\).` },
        { when: (v, p, A) => Math.abs(v.essRamp - p.A / (1 + A.Kv)) < 1e-3, say: r`The \(1+\) belongs to the step formula only. For a ramp it is \(R/K_v\).` },
      ],
      hints: [r`Use the \(K_v\) you found. The error is the slope divided by \(K_v\).`],
      working: (p, A) => W({
        given: r`\(r(t)=${n(p.A)}t\), so \(R=${n(p.A)}\); \(K_v=${n(A.Kv)}\ \text{s}^{-1}\)`,
        need: r`\(e_{ss}\) for the ramp`,
        formulas: r`\(e_{ss}=\dfrac{R}{K_v}\)`,
        work: r`\(e_{ss}=\dfrac{${n(p.A)}}{${n(A.Kv)}}=${n(A.essRamp)}\)`,
        therefore: r`\(e_{ss}=${n(A.essRamp)}\): the output climbs at the ramp's slope but stays ${n(A.essRamp)} below it forever.`,
      }),
      draws: 'The gap between ramp and output is marked.', pulse: ['err', 'ramp'],
    },
    {
      id: 'essPara', title: 'Error for the parabola',
      do: r`Find \(e_{ss}\) for \(r(t)=t^2/2\). Type <span class="mono">inf</span> if it never settles.`,
      formula: { name: 'Parabola error', tex: r`e_{ss}=\dfrac{R}{[[K_a]]}`, wrong: ['1+K_a', 'K_v', 'K_p'] },
      fields: [F('essPara', r`\(e_{ss}\)`, (p, A) => A.essPara)],
      hints: [r`\(K_a=0\). Dividing by zero means the error grows without bound.`],
      working: (p, A) => W({
        given: r`\(r(t)=t^2/2\), so \(R=1\); \(K_a=${n(A.Ka)}\)`,
        need: r`\(e_{ss}\) for the parabola`,
        formulas: r`\(e_{ss}=\dfrac{R}{K_a}\)`,
        work: r`\(e_{ss}=\dfrac{1}{${n(A.Ka)}}=${n(A.essPara)}\)`,
        therefore: r`\(e_{ss}=${n(A.essPara)}\): one integrator cannot keep up with an input that accelerates.`,
      }),
      draws: 'The parabola error runs off the top of the plot.', pulse: ['err'],
    },
    {
      id: 'bT', title: 'Part (b): closed loop with the block in front',
      do: p => r`The block \(k_is+1\) sits <b>outside</b> the loop, so it just multiplies the closed loop.
        With \(G=\dfrac{${p.Kpl}}{s(${p.tau}s+1)}\), clear the fraction and write the denominator of \(T(s)=C/R\) as \(a_2s^2+a_1s+a_0\).`,
      formula: { name: 'Prefilter times closed loop', tex: r`\dfrac{C}{R}=(k_is+1)\cdot\dfrac{[[G]]}{1+[[G]]}`, wrong: ['k_i', '1-G', 'H'] },
      fields: [Grid('denominator', 3, [
        F('b2', '', (p, A) => A.bDen[0]), F('b1', '', (p, A) => A.bDen[1]), F('b0', '', (p, A) => A.bDen[2]),
      ], { heads: ['s²', 's¹', 's⁰'], short: 'den' })],
      hints: [r`\(\dfrac{G}{1+G}=\dfrac{N}{D+N}\) with \(N\) and \(D\) the top and bottom of \(G\).`, p => r`\(D+N=s(${p.tau}s+1)+${p.Kpl}\). Expand it.`],
      working: (p, A) => W({
        given: r`\(G=\dfrac{${p.Kpl}}{s(${p.tau}s+1)}\), block \(k_is+1\) in front of the loop`,
        need: r`the denominator of \(T(s)=C/R\) as \(a_2s^2+a_1s+a_0\)`,
        formulas: r`\(\dfrac{C}{R}=(k_is+1)\cdot\dfrac{G}{1+G}=(k_is+1)\cdot\dfrac{N}{D+N}\)`,
        work: [
          r`\(N=${p.Kpl}\), \(D=s(${p.tau}s+1)=${n(p.tau)}s^2+s\)`,
          r`\(D+N=${n(p.tau)}s^2+s+${p.Kpl}\)`,
          r`\(T(s)=\dfrac{${p.Kpl}(k_is+1)}{${n(p.tau)}s^2+s+${p.Kpl}}\)`,
        ],
        therefore: r`The denominator is \(${n(p.tau)}s^2+s+${p.Kpl}\): \(a_2=${n(A.bDen[0])}\), \(a_1=${n(A.bDen[1])}\), \(a_0=${n(A.bDen[2])}\).`,
      }),
      draws: 'The plain loop (kᵢ = 0) is drawn against the ramp.', pulse: ['ff'],
    },
    {
      id: 'essB0', title: 'Error for a ramp, before fixing it',
      do: r`The error is now measured outside the loop: \(E=R-C\). Use the final value theorem with \(R=a/s^2\).
        You will get \(e_{ss}=a\,\dfrac{1-Kk_i}{K}\), with \(K\) the plant gain. Give \(e_{ss}/a\) for \(k_i=0\).`,
      formula: [
        { name: 'Error when a block sits outside the loop', tex: r`E(s)=R(s)\,\big([[1-T(s)]]\big)`, wrong: [r`\dfrac{1}{1+T(s)}`, 'T(s)', '1+T(s)'] },
        { name: 'Final value theorem', tex: r`e_{ss}=\lim_{s\to[[0]]}[[s]]\,E(s)`, wrong: [r`\infty`, '1', 's^2'] },
      ],
      derivation: p => r`<p class="lbl">\(1-T\) over the common denominator</p>
        \[1-T=\frac{${n(p.tau)}s^2+s+${p.Kpl}-${p.Kpl}k_is-${p.Kpl}}{${n(p.tau)}s^2+s+${p.Kpl}}=\frac{s\,(${n(p.tau)}s+1-${p.Kpl}k_i)}{${n(p.tau)}s^2+s+${p.Kpl}}\]
        <p class="lbl">final value theorem, \(R=a/s^2\)</p>
        \[e_{ss}=\lim_{s\to0}s\cdot\frac{a}{s^2}\cdot\frac{s\,(${n(p.tau)}s+1-${p.Kpl}k_i)}{${n(p.tau)}s^2+s+${p.Kpl}}=a\,\frac{1-${p.Kpl}k_i}{${p.Kpl}}\]`,
      fields: [F('essB0', r`\(e_{ss}/a\) at \(k_i=0\)`, (p, A) => A.essB0)],
      hints: [r`With \(k_i=0\) the front block is just 1, so this is the ordinary type 1 loop: \(e_{ss}=a/K_v\).`, p => r`\(K_v=\lim sG=${p.Kpl}\).`],
      working: (p, A) => W({
        given: r`\(T(s)=\dfrac{${p.Kpl}(k_is+1)}{${n(p.tau)}s^2+s+${p.Kpl}}\), \(R=a/s^2\), \(k_i=0\)`,
        need: r`\(e_{ss}/a\) at \(k_i=0\)`,
        formulas: [r`\(E(s)=R(s)\,\big(1-T(s)\big)\)`, r`\(e_{ss}=\lim_{s\to0}s\,E(s)\)`],
        work: [
          r`\(1-T=\dfrac{s\,(${n(p.tau)}s+1-${p.Kpl}k_i)}{${n(p.tau)}s^2+s+${p.Kpl}}\)`,
          r`\(e_{ss}=\lim_{s\to0}s\cdot\dfrac{a}{s^2}\cdot(1-T)\)`,
          r`\(e_{ss}=\lim_{s\to0}\dfrac{a\,(${n(p.tau)}s+1-${p.Kpl}k_i)}{${n(p.tau)}s^2+s+${p.Kpl}}\)`,
          r`\(e_{ss}=a\,\dfrac{0+1-${p.Kpl}k_i}{0+0+${p.Kpl}}=a\,\dfrac{1-${p.Kpl}k_i}{${p.Kpl}}\)`,
          r`at \(k_i=0\): \(\dfrac{e_{ss}}{a}=\dfrac{1-0}{${p.Kpl}}=${n(A.essB0)}\)`,
        ],
        therefore: r`\(e_{ss}/a=${n(A.essB0)}\), the same as \(1/K_v\) for this type 1 loop.`,
      }),
    },
    {
      id: 'ki', title: 'Choose kᵢ to cancel the error',
      do: r`Set \(e_{ss}=0\) and solve for \(k_i\).`,
      formula: { name: 'Ramp error with feedforward', tex: r`e_{ss}=a\,\dfrac{1-[[K]]\,k_i}{K}=0`, wrong: [r`\tau`, 'a', '2'] },
      fields: [F('ki', r`\(k_i\)`, (p, A) => A.ki, { unit: 's' })],
      mistakes: [{ when: (v, p) => Math.abs(v.ki - p.Kpl) < 1e-6, say: r`You need \(Kk_i=1\), so \(k_i\) is the reciprocal of the plant gain.` }],
      hints: [r`The top must be zero: \(1-Kk_i=0\).`],
      working: (p, A) => W({
        given: r`\(e_{ss}=a\,\dfrac{1-${p.Kpl}k_i}{${p.Kpl}}\)`,
        need: r`\(k_i\) that makes \(e_{ss}=0\)`,
        formulas: r`\(e_{ss}=a\,\dfrac{1-Kk_i}{K}=0\ \Rightarrow\ 1-Kk_i=0\)`,
        work: [
          r`\(1-${p.Kpl}k_i=0\)`,
          r`\(k_i=\dfrac{1}{${p.Kpl}}=${n(A.ki)}\) s`,
        ],
        therefore: r`\(k_i=${n(A.ki)}\) s: the block adds \(k_i\) times the input's slope, exactly the lag the loop would otherwise have.`,
      }),
      draws: 'With your kᵢ the output sits on the ramp.', pulse: ['ff'],
    },
  ],

  plots: [
    {
      id: 'err', title: 'Part (a): the error e(t) = r(t) − c(t) for each input', h: 250,
      legend: [['--a', 'step'], ['--b', 'ramp'], ['--d', 'parabola'], ['--axis', 'your predicted e_ss']],
      draw(cv, { p, A, v, done }) {
        const Kg = v.Kg, d = Gden(p), T = tEnd(padd(d, Gnum(p, Kg))), Kv = Kg * p.z / (p.p1 * p.p2);
        const top = Math.max(2, 2.2 * p.A / Kv);
        const f = frame(cv, [0, T], [-0.4 * top / 2, top], { xl: 't (s)', yl: 'e(t)' });
        if (!done('essStep')) { note(f, 'Each error curve appears when you predict where it ends.'); return f; }
        const es = errSim(p, Kg, () => 1, T);
        line(f, es.T, es.Y, css('--a'));
        line(f, [0, T], [0, 0], css('--axis'), 1, [4, 4]);
        text(f, T, 0, 'step → 0', css('--a'), -6, -6, 'right');
        if (done('essRamp')) {
          const er = errSim(p, Kg, t => p.A * t, T);
          line(f, er.T, er.Y, css('--b'));
          line(f, [0, T], [p.A / Kv, p.A / Kv], css('--axis'), 1, [4, 4]);
          text(f, T, p.A / Kv, `ramp → ${nt(p.A / Kv)}`, css('--b'), -6, -6, 'right');
        }
        if (done('essPara')) {
          const ep = errSim(p, Kg, t => t * t / 2, T);
          line(f, ep.T, ep.Y, css('--d'));
          text(f, T * 0.45, top, 'parabola → ∞', css('--d'), 0, 16);
        }
        return f;
      },
    },
    {
      id: 'ramp', title: 'Part (a): the ramp and the output', h: 220,
      legend: [['--axis', 'r(t)'], ['--a', 'c(t)'], ['--b', 'e_ss']],
      draw(cv, { p, v, done }) {
        const Kg = v.Kg, d = Gden(p), cl = padd(d, Gnum(p, Kg)), T = tEnd(cl), Kv = Kg * p.z / (p.p1 * p.p2);
        const ts = range(0, T, 300);
        const series = [{ y: ts.map(t => p.A * t), x: ts, col: css('--axis'), w: 1.5, dash: [5, 4] }];
        let s = null;
        if (done('Kv')) { s = sim(Gnum(p, Kg), cl, t => p.A * t, T, 1500); series.push({ x: s.T, y: s.Y, col: css('--a') }); }
        const f = timePlot(cv, ts, series, { hi: p.A * T, clamp: [-1, 1e4] });
        if (!done('Kv')) note(f, 'Find Kv to see how the loop follows a ramp.');
        if (done('essRamp')) {
          const t0 = T * 0.86;
          line(f, [t0, t0], [p.A * t0 - p.A / Kv, p.A * t0], css('--b'), 3);
          text(f, t0, p.A * t0 - p.A / (2 * Kv), `e_ss = ${nt(p.A / Kv)}`, css('--b'), -8, 4, 'right');
        }
        return f;
      },
    },
    {
      id: 'ff', title: 'Part (b): ramp tracking with the block kᵢs + 1 in front (a = 1)', h: 220,
      legend: [['--axis', 'r(t) = t'], ['--locus', 'kᵢ = 0'], ['--c', 'with kᵢ']],
      draw(cv, { p, v, done }) {
        const den = [p.tau, 1, p.Kpl], T = Math.min(12, Math.max(3, 14 * p.tau, 4 / p.Kpl * 3)), ts = range(0, T, 300);
        const series = [{ x: ts, y: ts, col: css('--axis'), w: 1.5, dash: [5, 4] }];
        if (done('bT')) { const s0 = sim([p.Kpl], den, t => t, T, 1500); series.push({ x: s0.T, y: s0.Y, col: css('--locus'), w: 2.5 }); }
        if (done('ki')) { const s1 = sim([p.Kpl * v.ki, p.Kpl], den, t => t, T, 1500); series.push({ x: s1.T, y: s1.Y, col: css('--c') }); }
        const f = timePlot(cv, ts, series, { hi: T, clamp: [-1, 1e4] });
        if (!done('bT')) note(f, 'Reduce the loop in part (b) to see it track.');
        else if (!done('ki')) text(f, T, T - 1 / p.Kpl, `gap = a/K = ${nt(1 / p.Kpl)}`, css('--muted'), -8, 16, 'right');
        else text(f, T, T, `e_ss = ${nt((1 - p.Kpl * v.ki) / p.Kpl, 3)}`, css('--c'), -8, 26, 'right');
        return f;
      },
    },
  ],

  controls: [
    { id: 'ki', label: r`\(k_i\) in part (b)`, min: 0, max: 1, step: 0.005, init: (p, A) => A.ki, after: 'ki' },
    { id: 'Kg', label: 'loop gain in part (a)', min: 2, max: 120, step: 1, init: p => p.Kg },
  ],
  readout: ({ p, v }) => {
    const Kv = v.Kg * p.z / (p.p1 * p.p2);
    return `(a) Kv = ${nt(Kv)}   ramp e_ss = ${nt(p.A)}/${nt(Kv)} = ${nt(p.A / Kv)}\n(b) e_ss/a = (1 − ${p.Kpl}·${nt(v.ki)})/${p.Kpl} = ${nt((1 - p.Kpl * v.ki) / p.Kpl, 3)}`;
  },
  controlsNote: 'More loop gain shrinks the ramp error but never removes it. The feedforward kᵢ removes it without touching the loop, and too much kᵢ makes the output lead the ramp.',

  remember: [
    r`<b>Type</b> = number of open-loop poles at \(s=0\). Type 1 follows a step exactly, a ramp with a constant lag, and loses a parabola.`,
    r`\(K_p,\ K_v,\ K_a\) are \(G,\ sG,\ s^2G\) at \(s=0\). Errors: \(\dfrac{R}{1+K_p},\ \dfrac{R}{K_v},\ \dfrac{R}{K_a}\). Only the step formula has the \(1+\).`,
    r`The table assumes unity feedback with the error taken inside the loop. With a block outside the loop, go back to \(E=R\,(1-T)\) and the final value theorem.`,
    r`The final value theorem only means something if the closed loop is stable. Check that first.`,
  ],
};
