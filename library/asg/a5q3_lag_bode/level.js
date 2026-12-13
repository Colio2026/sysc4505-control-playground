// A5 Q3: lag compensator by Bode for 1 / (s (s+a)), Kv and PM specs. The owner's own solution is the key and the
// model: straight-line magnitudes and a hand table, Prof. Schwartz's lag form (aTs+1)/(Ts+1), a < 1 (notes p.72-75).
import {
  F, Pt, GRAPH, W, n, nt, dg, pick, pmul, asympMag, freqModel, margins,
  line, text, note, mark, css, timePlot,
} from '../../../playground/kit.js';
import { dB, degAtan, tableTex, grid, magFrame, phFrame, dots, bar, guide, closedStep } from '../bode_common.js';

const r = String.raw;
const ph = (p, w) => -90 - degAtan(w / p.a);                      // phase of 1/(s(s/a+1))

function solve(p) {
  const K = p.Kv * p.a;
  const asym = w => asympMag(p.Kv, 1, [], [p.a], w);
  const wgc = p.Kv > p.a ? Math.sqrt(p.Kv * p.a) : p.Kv;           // straight lines cross 0 dB
  const phGc = ph(p, wgc), pm = 180 + phGc;
  const target = -180 + p.PM + p.allow;
  const ang = -90 - target;                                        // tan^-1(wc/a)
  const wc = p.a * Math.tan(ang * Math.PI / 180);
  const magWc = asym(wc), alpha = Math.pow(10, -magWc / 20);
  const z = wc / 10, T = 1 / (alpha * z), aT = 1 / z, pl = 1 / T;
  const lagWc = degAtan(aT * wc) - degAtan(T * wc), phWc = ph(p, wc), phC = phWc + lagWc, pmC = 180 + phC;
  const tw = [0.1, 1, p.a, 10, 100];
  const casym = w => asympMag(p.Kv, 1, [z], [pl, p.a], w);
  const cw = [pl, z, p.a, 10];
  const mu = margins(freqModel([K], [1, p.a, 0])), mc = margins(freqModel([K * aT, K], pmul([1, p.a, 0], [T, 1])));
  return {
    K, wgc, phGc, pm, target, ang, wc, magWc, alpha, z, T, aT, pl, lagWc, phWc, phC, pmC,
    tw, tdb: tw.map(asym), tph: tw.map(w => ph(p, w)), cw, cdb: cw.map(casym),
    wgcTrue: mu.wgc, pmTrue: mu.pm, wgcCTrue: mc.wgc, pmCTrue: mc.pm,
  };
}

const xRange = A => [A.pl > 0.02 ? 0.01 : 0.001, 100];
const lagMag = (A, w) => asympMag(1, 0, [A.z], [A.pl], w);
const lagPh = (A, w) => degAtan(A.aT * w) - degAtan(A.T * w);
const tblLabel = w => r`\(\omega=${n(w, 3)}\)`;

export default {
  id: 'a5q3',
  title: 'Lag by Bode: Kv and phase margin',
  source: 'Assignment 5, Q3 · lag in the frequency domain: notes p.72-75',
  tagline: 'Gain for the ramp spec first, then a hand-drawn Bode plot shows the phase margin is far too small; a lag pulls the crossover down to where the phase is good.',
  params: {
    pdf: { Kv: 20, a: 4, PM: 50, allow: 5 },
    remix: rng => {
      const p = { Kv: pick(rng, [10, 15, 20, 25, 30, 40, 50]), a: pick(rng, [2, 4, 5, 8]), PM: pick(rng, [45, 50, 55]), allow: 5 };
      if (p.Kv < 1.5 * p.a) return null;
      const A = solve(p);
      return A.pm < p.PM - 8 && A.alpha < 0.5 && A.pl > 0.0015 ? p : null;
    },
  },
  key: { K: 80, wgc: 8.944, pm: 24.1, target: -125, wc: 2.8, magWc: 17.1, alpha: 0.14, z: 0.28, pl: 0.0392, T: 25.5, aT: 3.57, lagWc: -4.9, pmC: 50.1 },
  solve,

  problem: p => dg.loop({ blocks: [{ n: 'K(αTs + 1)', d: 'Ts + 1' }, { n: '1', d: `s(s+${p.a})` }] })
    + r`<p>Design a lag compensator \(G_c(s)=K\,\dfrac{\alpha Ts+1}{Ts+1}\) (\(\alpha\lt1\)) so that the static velocity error constant is
      \(K_v=${p.Kv}\ \text{s}^{-1}\) and the phase margin is at least \(${p.PM}^\circ\). Use graphical methods on the Bode diagram.</p>
      <p><b>(a)</b> Find \(K\). <b>(b)</b> Draw the straight-line Bode plot of \(K\,G(s)\) from a hand table; read the crossover and the phase margin.
      <b>(c)</b> Place the new crossover \(\omega_c\) (allow \(${p.allow}^\circ\) for the lag), find \(\alpha\), and put the lag zero one decade below \(\omega_c\); find \(T\).
      <b>(d)</b> Draw the compensated plot and check the phase margin and \(K_v\).</p>`,

  intro: (p, A) => r`A motor-like plant \(\dfrac{1}{s(s+${p.a})}\) has to follow a ramp with a small error, \(K_v=${p.Kv}\), and still be well damped, PM \(\ge${p.PM}^\circ\).
    The gain that gives the \(K_v\) leaves only about \(${n(A.pm, 2)}^\circ\) of phase margin: heavy overshoot.
    A lag compensator keeps the low-frequency gain (so \(K_v\) stays) and cuts the gain at high frequency, which moves the crossover down to where the plant's phase is still good.
    Everything is done the paper way: a hand table, straight lines, and readings off the plot.`,
  insights: {
    K: (p, A) => r`\(K=${A.K}\) fixes the ramp error at \(1/K_v=${n(1 / p.Kv, 3)}\). The lag has DC gain 1, so nothing that follows may change this number.`,
    magTable: (p, A) => r`The straight lines start at \(-20\) dB/dec (the integrator, which is what gives \(K_v\)) and bend to \(-40\) dB/dec at \(\omega=${p.a}\). The plot is now on paper.`,
    phTable: (p, A) => r`The phase runs from \(-90^\circ\) down toward \(-180^\circ\) and is exactly \(-135^\circ\) at the corner \(\omega=${p.a}\). The higher the crossover, the closer to \(-180^\circ\) it sits.`,
    wgc: (p, A) => r`The loop gain is 1 at about ${n(A.wgc, 3)} rad/s: that sets the speed. The exact curve crosses a little lower (${n(A.wgcTrue, 3)} rad/s); the straight lines are the hand method.`,
    pm: (p, A) => r`PM \(=${n(A.pm, 3)}^\circ\lt${p.PM}^\circ\): by \(\zeta\approx PM/100\) about \(${n(A.pm / 100, 2)}\), so expect a large overshoot (the step response shows it). Raising the phase is not possible with a lag, so the crossover has to move.`,
    target: (p, A) => r`A lag adds no phase; it only costs a few degrees near its corners. So the new crossover must be where the plant <i>already</i> has \(${n(A.target)}^\circ\), with \(${p.allow}^\circ\) kept in reserve for the lag.`,
    wc: (p, A) => r`If the gain were 1 at \(\omega_c=${n(A.wc, 3)}\) rad/s, the margin would be \(${p.PM + p.allow}^\circ\). The crossover drops from ${n(A.wgc, 3)} to ${n(A.wc, 3)} rad/s: the price of the damping is speed.`,
    alpha: (p, A) => r`The plant is ${n(A.magWc, 3)} dB too high at \(\omega_c\). The lag's high-frequency gain is \(\alpha=${n(A.alpha, 2)}\), exactly \(-${n(A.magWc, 3)}\) dB, so the compensated line crosses 0 dB right at \(\omega_c\).`,
    zp: (p, A) => r`Zero at ${n(A.z, 3)} rad/s, a decade below \(\omega_c\); pole at ${n(A.pl, 3)} rad/s, \(1/\alpha=${n(1 / A.alpha, 3)}\) times lower. Both are far below the crossover, so the lag's own phase lag there is small.`,
    Gc: (p, A) => r`\(G_c(s)=${A.K}\,\dfrac{${n(A.aT, 3)}s+1}{${n(A.T, 3)}s+1}\). At \(s=0\) the fraction is 1: \(K_v\) is untouched. At high frequency it is \(\alpha=${n(A.alpha, 2)}\): that is the cut.`,
    cTable: (p, A) => r`The compensated line now crosses 0 dB at \(\omega_c=${n(A.wc, 3)}\) by construction. The low-frequency line is the old one, so \(K_v\) is still ${p.Kv}.`,
    pmC: (p, A) => r`PM \(=${n(A.pmC, 3)}^\circ\ge${p.PM}^\circ\) with \(K_v=${p.Kv}\): <b>both specs are met</b>, and the lag spent \(${n(-A.lagWc, 2)}^\circ\) of the \(${p.allow}^\circ\) reserve. The exact curves cross at ${n(A.wgcCTrue, 3)} rad/s with PM \(${n(A.pmCTrue, 3)}^\circ\): the straight lines are on the safe side.`,
  },

  steps: [
    {
      id: 'K', title: '(a) Gain for the Kv spec',
      do: p => r`What gain \(K\) gives \(K_v=${p.Kv}\ \text{s}^{-1}\)?`,
      formula: { name: 'Velocity error constant', tex: r`K_v=\lim_{s\to0}[[s]]\,G_c(s)G(s)=\dfrac{K}{[[a]]}`, wrong: ['s^2', '1', 'a^2'] },
      fields: [F('K', r`\(K\)`, (p, A) => A.K)],
      mistakes: [{ when: (v, p) => Math.abs(v.K - p.Kv) < 1e-6, say: (v, p) => r`That is \(K_v\) itself. Put \(s=0\) into the factor \((s+${p.a})\) that is left after cancelling \(s\).` }],
      hints: [p => r`The lag fraction is 1 at \(s=0\). Cancel the \(s\), then let \(s\to0\) in \(\dfrac{K}{s+${p.a}}\).`],
      working: (p, A) => W({
        given: r`\(G(s)=\dfrac{1}{s(s+${p.a})}\), \(G_c(s)=K\dfrac{\alpha Ts+1}{Ts+1}\), \(K_v=${p.Kv}\ \text{s}^{-1}\)`,
        need: r`the gain \(K\)`,
        formulas: [r`\(K_v=\lim_{s\to0}s\,G_c(s)G(s)\)`, r`the lag fraction \(\dfrac{\alpha Ts+1}{Ts+1}\to1\) as \(s\to0\)`],
        work: [
          r`\(K_v=\lim_{s\to0}s\cdot K\cdot1\cdot\dfrac{1}{s(s+${p.a})}\)`,
          r`\(\phantom{K_v}=\lim_{s\to0}\dfrac{K}{s+${p.a}}=\dfrac{K}{${p.a}}\)`,
          r`\(\dfrac{K}{${p.a}}=${p.Kv}\ \Rightarrow\ K=${p.a}\times${p.Kv}=${A.K}\)`,
        ],
        therefore: r`\(K=${A.K}\) gives \(K_v=${p.Kv}\ \text{s}^{-1}\).`,
      }),
    },
    {
      id: 'magTable', title: '(b) Hand table: magnitude',
      do: p => r`Fill in the magnitude row of the hand table for \(\dfrac{${p.Kv * p.a}}{s(s+${p.a})}\): the straight-line value in dB at each \(\omega\).`,
      formula: [
        { name: 'Straight lines in Bode form', tex: r`\begin{gathered}\omega\lt a:\ |G|\approx\dfrac{K_v}{[[\omega]]}\\\omega\gt a:\ |G|\approx\dfrac{K_v\,a}{[[\omega^2]]}\end{gathered}`, wrong: [r`\omega^3`, r`\sqrt{\omega}`, '1'] },
        { name: 'Decibels', tex: r`|G|_{\text{dB}}=[[20]]\log_{10}|G|`, wrong: ['10', '2', '40'] },
      ],
      derivation: p => r`Bode form: \(\dfrac{${p.Kv * p.a}}{s(s+${p.a})}=\dfrac{${p.Kv * p.a}}{${p.a}\,s\,(s/${p.a}+1)}=\dfrac{${p.Kv}}{s\,(s/${p.a}+1)}\).
        Below the corner, \(s/${p.a}+1\approx1\), so \(|G|\approx${p.Kv}/\omega\). Above it, \(s/${p.a}+1\approx\omega/${p.a}\), so \(|G|\approx${p.Kv}\cdot${p.a}/\omega^2\).`,
      fields: [0, 1, 2, 3, 4].map(i => F(`m${i}`, (p, A) => tblLabel(A.tw[i]), (p, A) => A.tdb[i], { unit: 'dB', tol: { abs: 0.15 } })),
      mistakes: [{ when: (v, p, A) => Math.abs(v.m3 - dB(p.Kv / 10)) < 0.2 && 10 > p.a, say: (v, p) => r`Above \(\omega=${p.a}\) the factor \(s/${p.a}+1\) is no longer 1: use \(${p.Kv}\cdot${p.a}/\omega^2\).` }],
      hints: [
        p => r`Bode form first: divide top and bottom by ${p.a}, so \(G=\dfrac{${p.Kv}}{s(s/${p.a}+1)}\).`,
        p => r`For \(\omega\le${p.a}\): \(20\log_{10}(${p.Kv}/\omega)\). For \(\omega\ge${p.a}\): \(20\log_{10}(${p.Kv * p.a}/\omega^2)\).`,
      ],
      working: (p, A) => W({
        given: r`\(G=\dfrac{${A.K}}{s(s+${p.a})}=\dfrac{${p.Kv}}{s(s/${p.a}+1)}\)`,
        need: r`the straight-line \(|G|\) in dB at \(\omega=${A.tw.map(w => n(w, 3)).join(',\\ ')}\)`,
        formulas: [
          r`\(|G|\) in dB \(=20\log_{10}|G|\)`,
          r`low-frequency approximation: \(s/${p.a}+1\approx1\) for \(\omega\lt${p.a}\), so \(|G|\approx\dfrac{${p.Kv}}{\omega}\)`,
          r`high-frequency approximation: \(s/${p.a}+1\approx\dfrac{\omega}{${p.a}}\) for \(\omega\gt${p.a}\), so \(|G|\approx\dfrac{${A.K}}{\omega^2}\)`,
        ],
        work: A.tw.map((w, i) => (w <= p.a
          ? r`\(\omega=${n(w, 3)}\): \(20\log_{10}\dfrac{${p.Kv}}{${n(w, 3)}}=20\log_{10}${n(p.Kv / w, 4)}=${n(A.tdb[i], 4)}\) dB`
          : r`\(\omega=${n(w, 3)}\): \(20\log_{10}\dfrac{${A.K}}{${n(w * w, 4)}}=20\log_{10}${n(A.K / (w * w), 3)}=${n(A.tdb[i], 4)}\) dB`)),
        therefore: tableTex(A.tw, [[r`|G|\ \text{dB}`, A.tdb]]),
      }),
      draws: 'Your table is plotted and joined by straight lines.', pulse: ['mag'],
    },
    {
      id: 'phTable', title: '(b) Hand table: phase',
      do: p => r`Fill in the phase row of the hand table: \(\angle G(j\omega)\) at each \(\omega\).`,
      formula: { name: 'Phase of the plant', tex: r`\angle G(j\omega)=[[-90^\circ]]-\tan^{-1}\dfrac{\omega}{[[a]]}`, wrong: [r`-180^\circ`, r`0^\circ`, r`\omega`] },
      derivation: p => r`The integrator \(1/s\) is \(-90^\circ\) at every frequency. The factor \(1/(s/${p.a}+1)\) adds \(-\tan^{-1}(\omega/${p.a})\): \(0^\circ\) well below the corner, \(-45^\circ\) at it, \(-90^\circ\) well above.`,
      fields: [0, 1, 2, 3, 4].map(i => F(`h${i}`, (p, A) => tblLabel(A.tw[i]), (p, A) => A.tph[i], { unit: '°', tol: { abs: 0.3 }, mod: 360 })),
      hints: [p => r`\(\angle G=-90^\circ-\tan^{-1}(\omega/${p.a})\); at the corner \(\omega=${p.a}\) the arctangent is \(45^\circ\).`],
      working: (p, A) => W({
        given: r`\(G=\dfrac{${p.Kv}}{s(s/${p.a}+1)}\)`,
        need: r`\(\angle G(j\omega)\) at \(\omega=${A.tw.map(w => n(w, 3)).join(',\\ ')}\)`,
        formulas: [r`\(\angle\dfrac1s=-90^\circ\)`, r`\(\angle\dfrac{1}{s/${p.a}+1}=-\tan^{-1}\dfrac{\omega}{${p.a}}\)`],
        work: A.tw.map((w, i) => r`\(\omega=${n(w, 3)}\): \(-90^\circ-\tan^{-1}\dfrac{${n(w, 3)}}{${p.a}}=-90^\circ-${n(degAtan(w / p.a), 3)}^\circ=${n(A.tph[i], 4)}^\circ\)`),
        therefore: tableTex(A.tw, [[r`|G|\ \text{dB}`, A.tdb], [r`\angle G\ (^\circ)`, A.tph]], 4),
      }),
      draws: 'The phase dots are plotted and joined smoothly.', pulse: ['ph'],
    },
    {
      id: 'wgc', title: '(b) Gain crossover',
      do: r`Where does the straight-line magnitude cross 0 dB?`,
      formula: { name: 'Gain crossover', tex: r`|G(j\omega_{gc})|=[[1]]\quad(=[[0]]\ \text{dB})`, wrong: ['-1', r`\infty`, '180'] },
      fields: [Pt('wgc', r`Crossover \(\omega_{gc}\)`, 'mag', (p, A) => [A.wgc, 0], { tol: { xrel: 0.06 }, compare: 'x', constrain: () => ({ y: 0 }) })],
      mistakes: [{ when: (v, p) => v.wgc[0] < p.a, say: (v, p) => r`The table says the line is still above 0 dB at \(\omega=${p.a}\): the crossing is on the \(-40\) dB/dec piece.` }],
      hints: [
        p => r`Which piece of the line is at 0 dB? Look at the table: it changes sign between \(\omega=${p.a}\) and \(\omega=10\).`,
        p => r`On the \(-40\) dB/dec piece, \(|G|\approx\dfrac{${p.Kv * p.a}}{\omega^2}\). Set it to 1.`,
      ],
      working: (p, A) => W({
        given: r`straight lines: \(|G|\approx\dfrac{${p.Kv}}{\omega}\) below \(${p.a}\), \(\dfrac{${A.K}}{\omega^2}\) above`,
        need: r`the gain crossover \(\omega_{gc}\)`,
        formulas: [r`gain crossover: \(20\log_{10}|G|=0\), i.e. \(|G|=1\)`, r`at \(\omega=${p.a}\) the line is at \(${n(A.tdb[2], 3)}\) dB \(\gt0\), so it crosses on the \(\dfrac{${A.K}}{\omega^2}\) piece`],
        work: [
          r`\(20\log_{10}\dfrac{${A.K}}{\omega^2}=0\ \Rightarrow\ \dfrac{${A.K}}{\omega^2}=1\)`,
          r`\(\omega=\sqrt{${A.K}}=${n(A.wgc, 3)}\) rad/s`,
        ],
        therefore: r`The straight line crosses 0 dB at \(\omega_{gc}=${n(A.wgc, 3)}\) rad/s.`,
      }),
      draws: 'The crossover is marked.', pulse: ['mag'],
    },
    {
      id: 'pm', title: '(b) Phase margin',
      do: p => r`What is the phase at \(\omega_{gc}\), and the phase margin? Does it meet PM \(\ge${p.PM}^\circ\)?`,
      formula: { name: 'Phase margin', tex: r`PM=[[180^\circ]]+\angle G(j[[\omega_{gc}]])`, wrong: [r`\omega_{pc}`, r`90^\circ`, r`360^\circ`] },
      derivation: r`PM is how far the phase still is from \(-180^\circ\) when the loop gain is 1. On the plot it is the gap between the phase curve and the \(-180^\circ\) line, measured at \(\omega_{gc}\) (notes p.55-56).`,
      fields: [
        Pt('phGc', r`\(\angle G(j\omega_{gc})\)`, 'ph', (p, A) => [A.wgc, A.phGc], { tol: { r: 2 }, compare: 'y', constrain: (p, A) => ({ x: A.wgc }) }),
        F('pm', 'PM', (p, A) => A.pm, { unit: '°', tol: { abs: 0.4 }, graph: GRAPH.angle }),
      ],
      mistakes: [{ when: (v, p, A) => Math.abs(v.pm - (A.phGc + 360)) < 1, say: r`PM is \(180^\circ\) plus the (negative) phase, not \(360^\circ\) plus it.` }],
      hints: [(p, A) => r`\(\angle G=-90^\circ-\tan^{-1}\dfrac{${n(A.wgc, 3)}}{${p.a}}\)`],
      working: (p, A) => W({
        given: r`\(\omega_{gc}=${n(A.wgc, 3)}\) rad/s, \(\angle G=-90^\circ-\tan^{-1}(\omega/${p.a})\)`,
        need: r`\(\angle G(j\omega_{gc})\) and the phase margin`,
        formulas: [r`\(PM=180^\circ+\angle G(j\omega_{gc})\)`],
        work: [
          r`\(\tan^{-1}\dfrac{${n(A.wgc, 3)}}{${p.a}}=\tan^{-1}${n(A.wgc / p.a, 3)}=${n(degAtan(A.wgc / p.a), 3)}^\circ\)`,
          r`\(\angle G=-90^\circ-${n(degAtan(A.wgc / p.a), 3)}^\circ=${n(A.phGc, 4)}^\circ\)`,
          r`\(PM=180^\circ+(${n(A.phGc, 4)}^\circ)=${n(A.pm, 3)}^\circ\)`,
          r`\(${n(A.pm, 3)}^\circ\lt${p.PM}^\circ\): a compensator is needed`,
        ],
        therefore: r`The phase at \(\omega_{gc}\) is \(${n(A.phGc, 4)}^\circ\), so PM \(=${n(A.pm, 3)}^\circ\), short of \(${p.PM}^\circ\): we need a lag.`,
      }),
      draws: 'The phase margin is drawn, and the closed-loop step shows how oscillatory the loop is.', pulse: ['ph', 'step'],
    },
    {
      id: 'target', title: '(c) Phase at the new crossover',
      do: p => r`What plant phase must the new crossover \(\omega_c\) have, for PM \(=${p.PM}^\circ\) with the \(${p.allow}^\circ\) allowance?`,
      formula: { name: 'Lag design: phase at the new crossover', tex: r`\angle G(j\omega_c)=-180^\circ+PM_{spec}+[[5^\circ]]`, wrong: [r`0^\circ`, r`-5^\circ`, r`45^\circ`] },
      derivation: r`The lag's zero and pole sit a decade or more below \(\omega_c\), but they still lag the phase there by a few degrees. The \(5^\circ\) is paid in advance (notes p.72, step 2: "take into consideration the effect of the lag compensator").`,
      fields: [F('target', r`\(\angle G(j\omega_c)\)`, (p, A) => A.target, { unit: '°', tol: { abs: 0.3 }, mod: 360 })],
      mistakes: [{ when: (v, p) => Math.abs(v.target - (-180 + p.PM)) < 0.3, say: (v, p) => r`Add the \(${p.allow}^\circ\) allowance too: the lag will take a few degrees back.` }],
      hints: [p => r`\(-180^\circ+${p.PM}^\circ+${p.allow}^\circ\)`],
      working: (p, A) => W({
        given: r`PM \(\ge${p.PM}^\circ\), allowance \(${p.allow}^\circ\)`,
        need: r`the plant phase at the new crossover \(\omega_c\)`,
        formulas: [r`\(PM=180^\circ+\angle G(j\omega_c)\)`, r`so \(\angle G(j\omega_c)=-180^\circ+PM+\text{allowance}\)`],
        work: r`\(\angle G(j\omega_c)=-180^\circ+${p.PM}^\circ+${p.allow}^\circ=${n(A.target)}^\circ\)`,
        therefore: r`The new crossover must be where the plant phase is \(${n(A.target)}^\circ\).`,
      }),
      draws: 'The target phase line is drawn.', pulse: ['ph'],
    },
    {
      id: 'wc', title: '(c) New crossover ωc',
      do: (p, A) => r`At what frequency \(\omega_c\) does the plant phase equal \(${n(A.target)}^\circ\)?`,
      formula: { name: 'Frequency from the phase', tex: r`\tan^{-1}\dfrac{\omega_c}{a}=[[-90^\circ]]-\angle G(j\omega_c)`, wrong: [r`180^\circ`, r`90^\circ`, r`-180^\circ`] },
      fields: [Pt('wc', r`New crossover \(\omega_c\)`, 'ph', (p, A) => [A.wc, A.target], { tol: { xrel: 0.06 }, compare: 'x', constrain: (p, A) => ({ y: A.target }) })],
      mistakes: [{ when: (v, p, A) => v.wc[0] > A.wgc * 0.9, say: 'A lag moves the crossover down, to the left, where the phase is less negative.' }],
      hints: [
        (p, A) => r`Follow the \(${n(A.target)}^\circ\) line to the phase curve.`,
        (p, A) => r`By calculator: \(-90^\circ-\tan^{-1}(\omega_c/${p.a})=${n(A.target)}^\circ\).`,
      ],
      working: (p, A) => W({
        given: r`\(\angle G(j\omega)=-90^\circ-\tan^{-1}(\omega/${p.a})\), wanted \(${n(A.target)}^\circ\)`,
        need: r`the new crossover \(\omega_c\)`,
        formulas: [r`\(-90^\circ-\tan^{-1}\dfrac{\omega_c}{${p.a}}=${n(A.target)}^\circ\)`],
        work: [
          r`\(\tan^{-1}\dfrac{\omega_c}{${p.a}}=-90^\circ-(${n(A.target)}^\circ)=${n(A.ang)}^\circ\)`,
          r`\(\omega_c=${p.a}\tan ${n(A.ang)}^\circ=${p.a}\times${n(Math.tan(A.ang * Math.PI / 180), 4)}=${n(A.wc, 3)}\) rad/s`,
          r`\(${n(A.wc, 3)}\lt${p.a}\): on the \(\dfrac{${p.Kv}}{\omega}\) piece of the magnitude line`,
        ],
        therefore: r`The new crossover is \(\omega_c=${n(A.wc, 3)}\) rad/s.`,
      }),
      draws: 'The new crossover is marked on both plots.', pulse: ['mag', 'ph'],
    },
    {
      id: 'alpha', title: '(c) Attenuation α',
      do: r`How high is the magnitude line at \(\omega_c\), and what \(\alpha\) brings it down to 0 dB there?`,
      formula: { name: 'Lag attenuation (notes p.73)', tex: r`\alpha=10^{-|G(j\omega_c)|_{\text{dB}}/[[20]]}`, wrong: ['10', '40', '2'] },
      derivation: r`Well above its corners, the lag \(\dfrac{\alpha Ts+1}{Ts+1}\) has gain \(\alpha\), i.e. \(20\log_{10}\alpha\) dB. For the compensated line to cross 0 dB at \(\omega_c\): \(|G(j\omega_c)|_{\text{dB}}+20\log_{10}\alpha=0\).`,
      fields: [
        Pt('magWc', r`\(|G(j\omega_c)|\) in dB`, 'mag', (p, A) => [A.wc, A.magWc], { tol: { r: 1 }, compare: 'y', constrain: (p, A) => ({ x: A.wc }) }),
        F('alpha', r`\(\alpha\)`, (p, A) => A.alpha, { tol: { rel: 0.02 }, graph: { rel: 0.08 } }),
      ],
      mistakes: [
        { when: (v, p, A) => Math.abs(v.alpha * A.alpha - 1) < 0.05, say: r`That is \(1/\alpha\). A lag has \(\alpha\lt1\): the exponent is negative.` },
        { when: (v, p, A) => Math.abs(v.alpha - A.magWc) < 0.5, say: r`\(\alpha\) is a ratio, not dB: \(\alpha=10^{-\text{dB}/20}\).` },
      ],
      hints: [(p, A) => r`On the \(\dfrac{${p.Kv}}{\omega}\) piece: \(|G|\approx\dfrac{${p.Kv}}{${n(A.wc, 3)}}\). Then into dB.`],
      working: (p, A) => W({
        given: r`\(\omega_c=${n(A.wc, 3)}\lt${p.a}\), so \(|G|\approx\dfrac{${p.Kv}}{\omega}\)`,
        need: r`\(|G(j\omega_c)|\) in dB, and \(\alpha\)`,
        formulas: [r`\(|G|\) in dB \(=20\log_{10}|G|\)`, r`\(\alpha=10^{-|G(j\omega_c)|_{\text{dB}}/20}\)`],
        work: [
          r`\(|G|=\dfrac{${p.Kv}}{${n(A.wc, 3)}}=${n(p.Kv / A.wc, 3)}\)`,
          r`\(20\log_{10}${n(p.Kv / A.wc, 3)}=${n(A.magWc, 3)}\) dB`,
          r`\(\alpha=10^{-${n(A.magWc, 3)}/20}=${n(A.alpha, 3)}\)`,
        ],
        therefore: r`The line is \(${n(A.magWc, 3)}\) dB high at \(\omega_c\), so \(\alpha=${n(A.alpha, 3)}\).`,
      }),
      draws: 'The reading at ωc is drawn.', pulse: ['mag'],
    },
    {
      id: 'zp', title: '(c) Lag zero and pole',
      do: r`Where do the lag's zero \(1/(\alpha T)\) and pole \(1/T\) go?`,
      formula: { name: 'Lag corners (notes p.73)', tex: r`\dfrac{1}{\alpha T}=\dfrac{\omega_c}{[[10]]},\qquad\dfrac1T=[[\alpha]]\cdot\dfrac{1}{\alpha T}`, wrong: ['2', '100', r`\tfrac{1}{\alpha}`] },
      fields: [
        F('z', r`zero \(1/(\alpha T)\)`, (p, A) => A.z, { unit: 'rad/s', tol: { rel: 0.02 } }),
        F('pl', r`pole \(1/T\)`, (p, A) => A.pl, { unit: 'rad/s', tol: { rel: 0.03 } }),
      ],
      mistakes: [{ when: (v, p, A) => Math.abs(v.pl - v.z / A.alpha) < 0.1 * v.z / A.alpha, say: r`A lag's pole sits <i>below</i> its zero: multiply by \(\alpha\lt1\).` }],
      hints: [(p, A) => r`Zero: \(${n(A.wc, 3)}/10\). Pole: \(\alpha\) times that.`],
      working: (p, A) => W({
        given: r`\(\omega_c=${n(A.wc, 3)}\) rad/s, \(\alpha=${n(A.alpha, 3)}\)`,
        need: r`the lag zero \(1/(\alpha T)\) and pole \(1/T\)`,
        formulas: [r`lag zero a decade below \(\omega_c\): \(\dfrac{1}{\alpha T}=\dfrac{\omega_c}{10}\)`, r`\(\dfrac1T=\alpha\cdot\dfrac{1}{\alpha T}\)`],
        work: [
          r`\(\dfrac{1}{\alpha T}=\dfrac{${n(A.wc, 3)}}{10}=${n(A.z, 3)}\) rad/s`,
          r`\(\dfrac1T=${n(A.alpha, 3)}\times${n(A.z, 3)}=${n(A.pl, 3)}\) rad/s`,
        ],
        therefore: r`Zero at \(${n(A.z, 3)}\) rad/s, pole at \(${n(A.pl, 3)}\) rad/s.`,
      }),
      draws: 'The lag\'s own straight lines and phase are drawn.', pulse: ['mag', 'ph'],
    },
    {
      id: 'Gc', title: '(c) T and the compensator',
      do: r`What are \(T\) and \(\alpha T\) in \(G_c(s)=K\,\dfrac{\alpha Ts+1}{Ts+1}\)?`,
      formula: { name: 'Lag compensator (notes p.73)', tex: r`G_{lag}(s)=\dfrac{[[\alpha T]]s+1}{[[T]]s+1},\quad\alpha\lt1`, wrong: [r`\tfrac{T}{\alpha}`, r`\alpha`, '1'] },
      fields: [F('T', r`\(T\)`, (p, A) => A.T, { unit: 's', tol: { rel: 0.03 } }), F('aT', r`\(\alpha T\)`, (p, A) => A.aT, { unit: 's', tol: { rel: 0.02 } })],
      mistakes: [{ when: (v, p, A) => Math.abs(v.T - A.aT) < 0.03 * A.aT, say: r`\(T\) goes with the pole (the smaller corner, \(1/T\)), so \(T\) is the bigger time constant.` }],
      hints: [(p, A) => r`\(T=1\big/\tfrac1T\) and \(\alpha T=1\big/\tfrac{1}{\alpha T}\).`],
      working: (p, A) => W({
        given: r`zero \(\dfrac{1}{\alpha T}=${n(A.z, 3)}\), pole \(\dfrac1T=${n(A.pl, 3)}\), \(K=${A.K}\)`,
        need: r`\(T\), \(\alpha T\) and \(G_c(s)\)`,
        formulas: r`\(G_c(s)=K\dfrac{\alpha Ts+1}{Ts+1}\)`,
        work: [
          r`\(T=\dfrac{1}{${n(A.pl, 3)}}=${n(A.T, 3)}\) s`,
          r`\(\alpha T=\dfrac{1}{${n(A.z, 3)}}=${n(A.aT, 3)}\) s`,
          r`check: \(\alpha T=${n(A.alpha, 3)}\times${n(A.T, 3)}=${n(A.alpha * A.T, 3)}\) s`,
        ],
        therefore: r`\(G_c(s)=${A.K}\,\dfrac{${n(A.aT, 3)}s+1}{${n(A.T, 3)}s+1}\).`,
      }),
      draws: 'The closed-loop step with the lag is drawn beside the old one.', pulse: ['step'],
    },
    {
      id: 'cTable', title: '(d) Compensated magnitude',
      do: r`Fill in the straight-line magnitude of the compensated loop \(G_c(s)G(s)\) in dB at each frequency.`,
      formula: { name: 'Each corner bends the line', tex: r`\begin{gathered}\text{a pole corner adds }[[-20]]\text{ dB/dec}\\\text{a zero corner adds }[[+20]]\text{ dB/dec}\end{gathered}`, wrong: ['-40', '0', '+40'] },
      fields: [0, 1, 2, 3].map(i => F(`c${i}`, (p, A) => tblLabel(A.cw[i]), (p, A) => A.cdb[i], { unit: 'dB', tol: { abs: 0.2 } })),
      hints: [
        (p, A) => r`Bode form: \(\dfrac{${p.Kv}\,(s/${n(A.z, 3)}+1)}{s\,(s/${n(A.pl, 3)}+1)(s/${p.a}+1)}\). Between two corners every factor is either 1 or \(\omega/\text{corner}\).`,
        (p, A) => r`Below \(${n(A.pl, 3)}\): \(${p.Kv}/\omega\). From \(${n(A.z, 3)}\) to \(${p.a}\): \(${p.Kv}\alpha/\omega=${n(p.Kv * A.alpha, 3)}/\omega\).`,
      ],
      working: (p, A) => {
        const k2 = p.Kv * A.pl, k3 = p.Kv * A.alpha, k4 = k3 * p.a;
        return W({
          given: r`\(G_cG=\dfrac{${p.Kv}\,(s/${n(A.z, 3)}+1)}{s\,(s/${n(A.pl, 3)}+1)(s/${p.a}+1)}\)`,
          need: r`the compensated straight-line magnitude at \(\omega=${A.cw.map(w => n(w, 3)).join(',\\ ')}\)`,
          formulas: [r`each factor \((s/c+1)\approx1\) below its corner, \(\approx\omega/c\) above`, r`\(|G|\) in dB \(=20\log_{10}|G|\)`],
          work: [
            r`\(\omega\lt${n(A.pl, 3)}\): \(|G|\approx\dfrac{${p.Kv}}{\omega}\)`,
            r`\(${n(A.pl, 3)}\lt\omega\lt${n(A.z, 3)}\): \(|G|\approx\dfrac{${p.Kv}\times${n(A.pl, 3)}}{\omega^2}=\dfrac{${n(k2, 3)}}{\omega^2}\)`,
            r`\(${n(A.z, 3)}\lt\omega\lt${p.a}\): \(|G|\approx\dfrac{${n(k2, 3)}}{\omega^2}\cdot\dfrac{\omega}{${n(A.z, 3)}}=\dfrac{${n(k3, 3)}}{\omega}\)`,
            r`\(\omega\gt${p.a}\): \(|G|\approx\dfrac{${n(k3, 3)}}{\omega}\cdot\dfrac{${p.a}}{\omega}=\dfrac{${n(k4, 3)}}{\omega^2}\)`,
            r`\(\omega=${n(A.cw[0], 3)}\): \(20\log_{10}\dfrac{${p.Kv}}{${n(A.cw[0], 3)}}=${n(A.cdb[0], 3)}\) dB`,
            r`\(\omega=${n(A.cw[1], 3)}\): \(20\log_{10}\dfrac{${n(k3, 3)}}{${n(A.cw[1], 3)}}=${n(A.cdb[1], 3)}\) dB`,
            r`\(\omega=\omega_c=${n(A.wc, 3)}\): \(\dfrac{${n(k3, 3)}}{${n(A.wc, 3)}}=1\), 0 dB: the new crossover`,
            r`\(\omega=${n(A.cw[2], 3)}\): \(20\log_{10}\dfrac{${n(k3, 3)}}{${n(A.cw[2], 3)}}=${n(A.cdb[2], 3)}\) dB`,
            r`\(\omega=${n(A.cw[3], 3)}\): \(20\log_{10}\dfrac{${n(k4, 3)}}{${n(A.cw[3] * A.cw[3], 3)}}=${n(A.cdb[3], 3)}\) dB`,
          ],
          therefore: r`The compensated line is \(${A.cdb.map(x => n(x, 3)).join(r`,\ `)}\) dB at those frequencies and crosses 0 dB at \(\omega_c=${n(A.wc, 3)}\) rad/s.`,
        });
      },
      draws: 'The compensated straight lines are drawn: they cross 0 dB at ωc.', pulse: ['mag'],
    },
    {
      id: 'pmC', title: '(d) Compensated phase margin and Kv',
      do: p => r`What is the compensated phase margin at \(\omega_c\)? Is \(K_v\) still ${p.Kv}?`,
      formula: { name: 'Phase of the lag', tex: r`\angle G_{lag}(j\omega)=\tan^{-1}([[\alpha T]]\,\omega)-\tan^{-1}([[T]]\,\omega)`, wrong: [r`\tfrac1T`, r`\alpha`, '10'] },
      fields: [
        F('lagWc', r`lag phase at \(\omega_c\)`, (p, A) => A.lagWc, { unit: '°', tol: { abs: 0.15 } }),
        F('pmC', 'PM', (p, A) => A.pmC, { unit: '°', tol: { abs: 0.3 } }),
        F('KvC', r`\(K_v\)`, p => p.Kv, { unit: 's⁻¹' }),
      ],
      mistakes: [{ when: (v, p, A) => Math.abs(v.pmC - (p.PM + p.allow)) < 0.3, say: 'That ignores the lag: add its (negative) phase at ωc.' }],
      hints: [
        (p, A) => r`Lag: \(\tan^{-1}(${n(A.aT, 3)}\times${n(A.wc, 3)})-\tan^{-1}(${n(A.T, 3)}\times${n(A.wc, 3)})\).`,
        (p, A) => r`PM \(=180^\circ+(${n(A.target)}^\circ)+\text{lag phase}\). For \(K_v\): the lag fraction is 1 at \(s=0\).`,
      ],
      working: (p, A) => W({
        given: r`\(\omega_c=${n(A.wc, 3)}\), plant phase \(${n(A.phWc, 4)}^\circ\), \(\alpha T=${n(A.aT, 3)}\), \(T=${n(A.T, 3)}\)`,
        need: r`the compensated PM and \(K_v\)`,
        formulas: [
          r`\(\angle G_cG=\angle G+\tan^{-1}(\alpha T\omega)-\tan^{-1}(T\omega)\)`,
          r`\(PM=180^\circ+\angle G_cG(j\omega_c)\)`,
          r`\(K_v=\lim_{s\to0}s\,G_c(s)G(s)\)`,
        ],
        work: [
          r`\(\tan^{-1}(${n(A.aT, 3)}\times${n(A.wc, 3)})=\tan^{-1}${n(A.aT * A.wc, 3)}=${n(degAtan(A.aT * A.wc), 4)}^\circ\)`,
          r`\(\tan^{-1}(${n(A.T, 3)}\times${n(A.wc, 3)})=\tan^{-1}${n(A.T * A.wc, 3)}=${n(degAtan(A.T * A.wc), 4)}^\circ\)`,
          r`lag phase \(=${n(degAtan(A.aT * A.wc), 4)}^\circ-${n(degAtan(A.T * A.wc), 4)}^\circ=${n(A.lagWc, 3)}^\circ\)`,
          r`\(\angle G_cG=${n(A.phWc, 4)}^\circ+(${n(A.lagWc, 3)}^\circ)=${n(A.phC, 4)}^\circ\)`,
          r`\(PM=180^\circ+(${n(A.phC, 4)}^\circ)=${n(A.pmC, 3)}^\circ\ge${p.PM}^\circ\)`,
          r`\(K_v=\lim_{s\to0}s\cdot\dfrac{${A.K}(${n(A.aT, 3)}s+1)}{s(s+${p.a})(${n(A.T, 3)}s+1)}=\dfrac{${A.K}}{${p.a}}=${p.Kv}\)`,
        ],
        therefore: r`PM \(=${n(A.pmC, 3)}^\circ\ge${p.PM}^\circ\) and \(K_v=${p.Kv}\ \text{s}^{-1}\): \(G_c(s)=${A.K}\,\dfrac{${n(A.aT, 3)}s+1}{${n(A.T, 3)}s+1}\) meets both specs.`,
      }),
      draws: 'The compensated phase and its margin are drawn.', pulse: ['ph'],
    },
  ],

  plots: [
    {
      id: 'mag', title: 'Bode magnitude (dB), straight lines', h: 300, hover: 'bode-mag',
      legend: [['--a', 'uncompensated'], ['--d', 'lag'], ['--c', 'compensated']],
      draw(cv, { p, A, done }) {
        const xr = xRange(A), WS = grid(xr[0], xr[1]);
        const top = 20 * Math.ceil(asympMag(p.Kv, 1, [], [p.a], xr[0]) / 20 + 0.05);
        const f = magFrame(cv, xr, [-80, Math.max(60, top)]);
        if (!done('magTable')) { note(f, 'Your hand table draws the straight lines.'); return f; }
        line(f, WS, WS.map(w => asympMag(p.Kv, 1, [], [p.a], w)), css('--a'));
        dots(f, A.tw, A.tdb, css('--a'));
        line(f, [p.a, p.a], f.yr, css('--grid'), 1, [2, 3]);
        if (done('wgc')) { mark(f, A.wgc, 0, 'dot', css('--a'), 6); text(f, A.wgc, 0, `ωgc ${nt(A.wgc, 3)}`, css('--a'), 6, -8); }
        if (done('wc')) line(f, [A.wc, A.wc], f.yr, css('--d'), 1, [3, 3]);
        if (done('alpha')) bar(f, A.wc, 0, A.magWc, `${nt(A.magWc, 3)} dB`, css('--bad'), -60, 0);
        if (done('zp')) line(f, WS, WS.map(w => lagMag(A, w)), css('--d'), 1.6, [6, 4]);
        if (done('cTable')) {
          line(f, WS, WS.map(w => asympMag(p.Kv, 1, [A.z], [A.pl, p.a], w)), css('--c'));
          dots(f, A.cw, A.cdb, css('--c'));
          mark(f, A.wc, 0, 'dot', css('--c'), 6);
        }
        return f;
      },
    },
    {
      id: 'ph', title: 'Bode phase (deg)', h: 260, hover: 'bode-ph',
      draw(cv, { p, A, done }) {
        const xr = xRange(A), WS = grid(xr[0], xr[1]);
        const f = phFrame(cv, xr, [-190, 0]);
        line(f, xr, [-180, -180], css('--axis'), 1.2);
        if (!done('phTable')) { note(f, 'Your phase row draws the phase curve.'); return f; }
        line(f, WS, WS.map(w => ph(p, w)), css('--a'));
        dots(f, A.tw, A.tph, css('--a'));
        if (done('pm')) bar(f, A.wgc, -180, A.phGc, `PM ${nt(A.pm, 3)}°`, css('--a'));
        if (done('target')) guide(f, A.target, `${nt(A.target)}°`, css('--d'));
        if (done('wc')) { line(f, [A.wc, A.wc], f.yr, css('--d'), 1, [3, 3]); mark(f, A.wc, A.target, 'dot', css('--d'), 5); text(f, A.wc, -190, `ωc ${nt(A.wc, 3)}`, css('--d'), 5, -6); }
        if (done('zp')) line(f, WS, WS.map(w => lagPh(A, w)), css('--d'), 1.6, [6, 4]);
        if (done('pmC')) {
          line(f, WS, WS.map(w => ph(p, w) + lagPh(A, w)), css('--c'));
          bar(f, A.wc * 1.05, -180, A.phC, `PM ${nt(A.pmC, 3)}°`, css('--c'), 6, 14);
        }
        return f;
      },
    },
    {
      id: 'step', title: 'Closed-loop step response', h: 200, hover: 'time',
      legend: [['--a', 'uncompensated'], ['--c', 'with the lag']],
      draw(cv, { p, A, done }) {
        const T = Math.max(8, 25 / A.wc), s0 = closedStep([A.K], [1, p.a, 0], T);
        const ser = [{ y: s0.T.map(() => 1), col: css('--axis'), w: 1, dash: [4, 4] }];
        if (done('pm')) ser.push({ y: s0.Y, col: css('--a'), w: 1.6 });
        if (done('Gc')) ser.push({ y: closedStep([A.K * A.aT, A.K], pmul([1, p.a, 0], [A.T, 1]), T).Y, col: css('--c') });
        const f = timePlot(cv, s0.T, ser, { hi: 1.6, clamp: [-1, 3] });
        if (!done('pm')) note(f, 'Appears with the phase margin.');
        return f;
      },
    },
  ],

  remember: [
    r`Order: \(K\) from \(K_v\) first, then the Bode plot with that gain, then the compensator.`,
    r`Straight lines: \(-20\) dB/dec from the integrator, \(-20\) more after each pole corner, \(+20\) after each zero corner.`,
    r`\(PM=180^\circ+\angle G(j\omega_{gc})\), read where the magnitude crosses 0 dB.`,
    r`Lag steps (notes p.72-73): \(\angle G(j\omega_c)=-180^\circ+PM+5^\circ\); \(\alpha=10^{-|G(j\omega_c)|_{\text{dB}}/20}\); \(\dfrac{1}{\alpha T}=\dfrac{\omega_c}{10}\); draw the result and check.`,
    r`\(G_{lag}=\dfrac{\alpha Ts+1}{Ts+1}\), \(\alpha\lt1\): DC gain 1 (keeps \(K_v\)), high-frequency gain \(\alpha\) (moves the crossover down). It costs speed.`,
  ],
};
