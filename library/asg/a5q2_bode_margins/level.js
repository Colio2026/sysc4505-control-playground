// A5 Q2 (Ogata B-7-24): Bode diagram of K / (s (s+p1) (s+p2)) by hand, then the phase and gain margins read off it.
import {
  F, Pt, W, n, nt, dg, pick, pmul, freqModel, margins, asympMag,
  line, text, note, mark, css, timePlot,
} from '../../../playground/kit.js';
import { dB, degAtan, bisectLog, tableTex, grid, magFrame, phFrame, dots, bar, closedStep } from '../bode_common.js';

const r = String.raw;
const den = p => pmul(pmul([1, 0], [1, p.p1]), [1, p.p2]);
const bf = c => (c === 1 ? 's+1' : `s/${c}+1`);                       // a Bode-form factor, (s+1) for a corner at 1
const sqrtTex =(w, c) => r`\sqrt{${n(w * w, 4)}+${c * c}}`;
const magOf = (p, w) => p.K / (w * Math.hypot(w, p.p1) * Math.hypot(w, p.p2));
const phOf = (p, w) => -90 - degAtan(w / p.p1) - degAtan(w / p.p2);
// |G(jw)| written out and evaluated, in two lines that fit a step card.
const magLines = (p, w) => [
  r`\(|G(j${n(w, 4)})|=\dfrac{${p.K}}{${n(w, 4)}\,${sqrtTex(w, p.p1)}\,${sqrtTex(w, p.p2)}}\)`,
  r`\(\phantom{|G|}=\dfrac{${p.K}}{${n(w, 4)}\times${n(Math.hypot(w, p.p1), 4)}\times${n(Math.hypot(w, p.p2), 4)}}=${n(magOf(p, w), 4)}\)`,
];

function solve(p) {
  const Kb = p.K / (p.p1 * p.p2), m = freqModel([p.K], den(p)), mg = margins(m);
  const tw = [0.1, 1, 2, 5, 10];
  return {
    Kb, lowDb: dB(Kb), c1: p.p1, c2: p.p2,
    wgcAsym: bisectLog(w => asympMag(Kb, 1, [], [p.p1, p.p2], w), 1e-3, 1e3),
    wgc: mg.wgc, phGc: phOf(p, mg.wgc), pm: mg.pm, wpc: mg.wpc, gm: mg.gm, magPcDb: -mg.gm,
    Kcrit: (p.p1 + p.p2) * p.p1 * p.p2,
    tw, tdb: tw.map(w => dB(magOf(p, w))), tph: tw.map(w => phOf(p, w)),
  };
}
const tblLabel = w => r`\(\omega=${n(w, 3)}\)`;

export default {
  id: 'a5q2',
  title: 'Bode diagram: phase and gain margin',
  source: 'Assignment 5, Q2 (Ogata B-7-24) · reading margins: notes p.55-56',
  tagline: 'Draw the Bode plot by hand from a table, then read both margins off it: how far the phase is from −180° when the gain is 1, and how far the gain is below 1 when the phase is −180°.',
  params: {
    pdf: { K: 25, p1: 1, p2: 10 },
    remix: rng => {
      const p = { K: pick(rng, [10, 15, 20, 25, 30, 40, 50, 60, 80]), p1: pick(rng, [1, 2]), p2: pick(rng, [5, 8, 10]) };
      const A = solve(p);
      return A.gm > 4 && A.pm > 8 && A.pm < 60 && A.wgc > 0.15 && A.wpc < 9.5 ? p : null;
    },
  },
  key: { Kb: 2.5, lowDb: 7.96, wgc: 1.423, pm: 27.0, wpc: 3.162, gm: 12.87 },
  solve,

  problem: p => dg.loop({ blocks: [{ n: `${p.K}`, d: `s(s+${p.p1})(s+${p.p2})` }] })
    + r`<p>Draw the Bode diagram of the open-loop transfer function \(G(s)=\dfrac{${p.K}}{s(s+${p.p1})(s+${p.p2})}\). Determine the phase margin and the gain margin.</p>
      <p><b>(a)</b> Bode form, corners, slopes and a hand table of \(|G|\) and \(\angle G\). <b>(b)</b> The gain crossover and the phase margin.
      <b>(c)</b> The phase crossover and the gain margin.</p>`,

  intro: (p, A) => r`A unity-feedback loop with three poles: an integrator and two real poles at \(-${p.p1}\) and \(-${p.p2}\). Is it stable, and how close to the edge?
    The two margins answer that from the open-loop Bode plot alone, without solving the closed-loop cubic. A small phase margin means a ringing step response;
    a small gain margin means a little extra gain makes the loop oscillate. You build the plot from a hand table, as on Bode paper, and read both margins off it.`,
  insights: {
    bodeForm: (p, A) => r`In Bode form every factor is 1 at low frequency, so the plot starts as \(${n(A.Kb)}/s\). \(K_B=${n(A.Kb)}\) is also \(K_v\): the ramp error is \(1/${n(A.Kb)}=${n(1 / A.Kb, 3)}\).`,
    corners: (p, A) => r`Three straight pieces: \(-20\), \(-40\), \(-60\) dB/dec. The steeper the slope where the line crosses 0 dB, the less phase is left there.`,
    magTable: (p, A) => r`The exact values sit below the straight lines near the corners (3 dB at each corner): this is the curve the margins are read from.`,
    phTable: (p, A) => r`The phase falls from \(-90^\circ\) through \(-180^\circ\) toward \(-270^\circ\). Somewhere it must cross \(-180^\circ\): that is where the gain margin is measured.`,
    wgc: (p, A) => r`The loop gain is 1 at ${n(A.wgc, 3)} rad/s, roughly the closed-loop bandwidth. The straight lines alone would say ${n(A.wgcAsym, 3)}: close, but the margins need the true curve.`,
    pm: (p, A) => r`PM \(=${n(A.pm, 3)}^\circ\): by \(\zeta\approx PM/100\approx${n(A.pm / 100, 2)}\), the step response overshoots a lot (the plot shows it). Stable, but lightly damped.`,
    wpc: (p, A) => r`At \(\omega_{pc}=${n(A.wpc, 4)}\) rad/s the phase is \(-180^\circ\): if the gain were 1 here the loop would oscillate at this frequency. Routh's auxiliary equation gives the same \(\sqrt{${p.p1 * p.p2}}\).`,
    gm: (p, A) => r`GM \(=${n(A.gm, 4)}\) dB: the gain could rise \(${n(Math.pow(10, A.gm / 20), 3)}\times\) (to \(K=${A.Kcrit}\)) before the loop goes unstable. Positive GM and PM: the closed loop is stable.`,
  },

  steps: [
    {
      id: 'bodeForm', title: '(a) Bode form',
      do: p => r`Write \(G(s)\) in Bode form, \(\dfrac{K_B}{s(${bf(p.p1)})(s/${p.p2}+1)}\). What is \(K_B\)?`,
      formula: { name: 'Bode form', tex: r`\dfrac{K}{s(s+p_1)(s+p_2)}=\dfrac{K/[[p_1p_2]]}{s\,(s/p_1+1)(s/p_2+1)}`, wrong: ['p_1+p_2', 'p_1', '1'] },
      fields: [F('Kb', r`\(K_B\)`, (p, A) => A.Kb)],
      hints: [p => r`Factor \(${p.p1}\) out of \((s+${p.p1})\) and \(${p.p2}\) out of \((s+${p.p2})\).`],
      working: (p, A) => W({
        given: r`\(G(s)=\dfrac{${p.K}}{s(s+${p.p1})(s+${p.p2})}\)`,
        need: r`the Bode-form gain \(K_B\)`,
        formulas: r`\(s+p=p\,(s/p+1)\)`,
        work: [
          r`\(G=\dfrac{${p.K}}{s\cdot${p.p1}(${bf(p.p1)})\cdot${p.p2}(s/${p.p2}+1)}\)`,
          r`\(K_B=\dfrac{${p.K}}{${p.p1}\times${p.p2}}=${n(A.Kb)}\)`,
        ],
        therefore: r`\(G=\dfrac{${n(A.Kb)}}{s(${bf(p.p1)})(s/${p.p2}+1)}\), so \(K_B=${n(A.Kb)}\).`,
      }),
    },
    {
      id: 'corners', title: '(a) Corners and slopes',
      do: r`Give the two corner frequencies, the slope of each straight-line piece, and the height of the first asymptote at \(\omega=1\).`,
      formula: [
        { name: 'Asymptotic Bode slopes', tex: r`\begin{gathered}\text{an integrator slopes at }[[-20]]\text{ dB/dec from the start}\\\text{each real pole adds }[[-20]]\text{ dB/dec after its corner}\end{gathered}`, wrong: ['-40', '+20', '-6'] },
        { name: 'Low-frequency asymptote', tex: r`\text{first asymptote at }\omega=1:\ [[20\log_{10}K_B]]\ \text{dB}`, wrong: [r`10\log_{10}K_B`, 'K_B', r`20\log_{10}K`] },
      ],
      derivation: r`In Bode form every factor is 1 at low frequency, so the plot starts as \(K_B/s\): a line at \(-20\) dB/dec through \(20\log_{10}K_B\) at \(\omega=1\). A factor \((s/c+1)\) does nothing below \(\omega=c\) and acts like \(s/c\) above it.`,
      fields: [
        F('c1', 'first corner', (p, A) => A.c1, { unit: 'rad/s' }), F('c2', 'second corner', (p, A) => A.c2, { unit: 'rad/s' }),
        F('sl0', 'slopes: before', () => -20, { unit: 'dB/dec' }), F('sl1', 'between', () => -40, { unit: 'dB/dec' }), F('sl2', 'after', () => -60, { unit: 'dB/dec' }),
        F('lowDb', r`first asymptote at \(\omega=1\)`, (p, A) => A.lowDb, { unit: 'dB', tol: { abs: 0.15 } }),
      ],
      hints: ['The corners are the pole magnitudes.', 'Slopes: −20 from the integrator, then −20 more at each corner.', (p, A) => r`\(20\log_{10}${n(A.Kb)}\)`],
      working: (p, A) => W({
        given: r`\(G=\dfrac{${n(A.Kb)}}{s(${bf(p.p1)})(s/${p.p2}+1)}\)`,
        need: r`the corners, the slopes, and the first asymptote at \(\omega=1\)`,
        formulas: [r`corner of \((s/c+1)\) at \(\omega=c\)`, r`integrator: \(-20\) dB/dec; each pole: \(-20\) more after its corner`, r`first asymptote at \(\omega=1\): \(20\log_{10}K_B\)`],
        work: [
          r`corners: \(\omega=${p.p1}\) and \(\omega=${p.p2}\) rad/s`,
          r`before \(${p.p1}\): \(-20\) dB/dec`,
          r`\(${p.p1}\) to \(${p.p2}\): \(-20-20=-40\) dB/dec`,
          r`after \(${p.p2}\): \(-40-20=-60\) dB/dec`,
          r`\(20\log_{10}${n(A.Kb)}=20\times${n(Math.log10(A.Kb), 4)}=${n(A.lowDb, 3)}\) dB`,
        ],
        therefore: r`Corners at ${p.p1} and ${p.p2} rad/s, slopes \(-20,\ -40,\ -60\) dB/dec, first asymptote at ${n(A.lowDb, 3)} dB at \(\omega=1\).`,
      }),
      draws: 'Your straight lines are drawn.', pulse: ['mag'],
    },
    {
      id: 'magTable', title: '(a) Hand table: exact magnitude',
      do: r`Fill in the magnitude row of the hand table: the exact \(|G(j\omega)|\) in dB at each \(\omega\).`,
      formula: [
        { name: 'Exact magnitude', tex: r`|G(j\omega)|=\dfrac{K}{\omega\sqrt{\omega^2+[[p_1^2]]}\,\sqrt{\omega^2+p_2^2}}`, wrong: ['p_1', r`\omega^2`, 'p_1p_2'] },
        { name: 'Decibels', tex: r`|G|_{\text{dB}}=[[20]]\log_{10}|G|`, wrong: ['10', '2', '40'] },
      ],
      fields: [0, 1, 2, 3, 4].map(i => F(`m${i}`, (p, A) => tblLabel(A.tw[i]), (p, A) => A.tdb[i], { unit: 'dB', tol: { abs: 0.15 } })),
      mistakes: [{ when: (v, p, A) => Math.abs(v.m1 - asympMag(A.Kb, 1, [], [p.p1, p.p2], 1)) < 0.2 && Math.abs(A.tdb[1] - v.m1) > 0.5, say: 'That is the straight-line value. The table wants the exact magnitude: every square root counts.' }],
      hints: [p => r`\(|G(j\omega)|=\dfrac{${p.K}}{\omega\sqrt{\omega^2+${p.p1 * p.p1}}\sqrt{\omega^2+${p.p2 * p.p2}}}\), then \(20\log_{10}\).`],
      working: (p, A) => W({
        given: r`\(G(s)=\dfrac{${p.K}}{s(s+${p.p1})(s+${p.p2})}\)`,
        need: r`the exact \(|G|\) in dB at \(\omega=${A.tw.map(w => n(w, 3)).join(',\\ ')}\)`,
        formulas: [r`\(|j\omega+c|=\sqrt{\omega^2+c^2}\)`, r`\(|G|\) in dB \(=20\log_{10}|G|\)`],
        work: A.tw.map((w, i) => r`\(\omega=${n(w, 3)}\): \(\dfrac{${p.K}}{${n(w, 3)}\times${n(Math.hypot(w, p.p1), 4)}\times${n(Math.hypot(w, p.p2), 4)}}=${n(magOf(p, w), 4)}\), \(${n(A.tdb[i], 4)}\) dB`),
        therefore: tableTex(A.tw, [[r`|G|\ \text{dB}`, A.tdb]], 4),
      }),
      draws: 'Your table is plotted and joined smoothly: the true magnitude curve.', pulse: ['mag'],
    },
    {
      id: 'phTable', title: '(a) Hand table: phase',
      do: r`Fill in the phase row of the hand table: \(\angle G(j\omega)\) at each \(\omega\).`,
      formula: { name: 'Phase of G', tex: r`\angle G(j\omega)=[[-90^\circ]]-\tan^{-1}\dfrac{\omega}{p_1}-\tan^{-1}\dfrac{\omega}{[[p_2]]}`, wrong: [r`-180^\circ`, r`0^\circ`, 'p_1p_2'] },
      derivation: r`The integrator is \(-90^\circ\) at every frequency; each real pole adds a lag that grows from \(0^\circ\) to \(90^\circ\) and is \(45^\circ\) at its corner.`,
      fields: [0, 1, 2, 3, 4].map(i => F(`h${i}`, (p, A) => tblLabel(A.tw[i]), (p, A) => A.tph[i], { unit: '°', tol: { abs: 0.3 }, mod: 360 })),
      hints: [p => r`\(\angle G=-90^\circ-\tan^{-1}(\omega/${p.p1})-\tan^{-1}(\omega/${p.p2})\)`],
      working: (p, A) => W({
        given: r`poles at \(0,\ -${p.p1},\ -${p.p2}\)`,
        need: r`\(\angle G(j\omega)\) at \(\omega=${A.tw.map(w => n(w, 3)).join(',\\ ')}\)`,
        formulas: [r`\(\angle\dfrac1s=-90^\circ\)`, r`\(\angle\dfrac{1}{s/c+1}=-\tan^{-1}\dfrac{\omega}{c}\)`],
        work: A.tw.map((w, i) => r`\(\omega=${n(w, 3)}\): \(-90^\circ-${n(degAtan(w / p.p1), 3)}^\circ-${n(degAtan(w / p.p2), 3)}^\circ=${n(A.tph[i], 4)}^\circ\)`),
        therefore: tableTex(A.tw, [[r`|G|\ \text{dB}`, A.tdb], [r`\angle G\ (^\circ)`, A.tph]], 4),
      }),
      draws: 'The phase dots are plotted and joined smoothly.', pulse: ['ph'],
    },
    {
      id: 'wgc', title: '(b) Gain crossover ωgc',
      do: r`Where does the true magnitude curve cross 0 dB?`,
      formula: { name: 'Gain crossover', tex: r`|G(j\omega_{gc})|=[[1]]\quad(=[[0]]\ \text{dB})`, wrong: ['-1', '180', r`\infty`] },
      fields: [Pt('wgc', r`Gain crossover \(\omega_{gc}\)`, 'mag', (p, A) => [A.wgc, 0], { tol: { xrel: 0.06 }, compare: 'x', constrain: () => ({ y: 0 }) })],
      mistakes: [{
        when: (v, p, A) => Math.abs(Math.log(v.wgc[0] / A.wgcAsym)) < Math.log(1.05) && Math.abs(A.wgcAsym - A.wgc) > 0.07 * A.wgc,
        say: 'That is where the straight lines cross 0 dB. The true curve sits below them near the corners, so it crosses at a lower ω.',
      }],
      hints: [
        (p, A) => r`From the table: the curve is above 0 dB at one \(\omega\) and below at the next. The straight lines cross at \(${n(A.wgcAsym, 3)}\); the true curve a little to the left.`,
        p => r`Check by calculator: \(\dfrac{${p.K}}{\omega\sqrt{\omega^2+${p.p1 * p.p1}}\sqrt{\omega^2+${p.p2 * p.p2}}}=1\).`,
      ],
      working: (p, A) => W({
        given: r`\(|G(j\omega)|=\dfrac{${p.K}}{\omega\sqrt{\omega^2+${p.p1 * p.p1}}\sqrt{\omega^2+${p.p2 * p.p2}}}\)`,
        need: r`the gain crossover \(\omega_{gc}\)`,
        formulas: [r`gain crossover: \(20\log_{10}|G|=0\), i.e. \(|G|=1\)`],
        work: [
          r`straight lines cross 0 dB at \(\omega\approx${n(A.wgcAsym, 3)}\); the true curve is lower near the corners`,
          r`read off the true curve: \(\omega_{gc}\approx${n(A.wgc, 3)}\); check:`,
          ...magLines(p, A.wgc),
        ],
        therefore: r`The gain crossover is \(\omega_{gc}=${n(A.wgc, 3)}\) rad/s.`,
      }),
      draws: 'The gain crossover is marked.', pulse: ['mag'],
    },
    {
      id: 'pm', title: '(b) Phase margin',
      do: r`What is the phase at \(\omega_{gc}\), and the phase margin?`,
      formula: { name: 'Phase margin', tex: r`PM=[[180^\circ]]+\angle G(j[[\omega_{gc}]])`, wrong: [r`\omega_{pc}`, r`90^\circ`, r`360^\circ`] },
      derivation: r`PM is how far the phase still is from \(-180^\circ\) when the gain is 1: the gap between the phase curve and the \(-180^\circ\) line at \(\omega_{gc}\) (notes p.55-56).`,
      fields: [
        Pt('phGc', r`\(\angle G(j\omega_{gc})\)`, 'ph', (p, A) => [A.wgc, A.phGc], { tol: { r: 2 }, compare: 'y', constrain: (p, A) => ({ x: A.wgc }) }),
        F('pm', 'PM', (p, A) => A.pm, { unit: '°', tol: { abs: 0.6 }, graph: { abs: 2.5 } }),
      ],
      mistakes: [{ when: (v, p, A) => Math.abs(v.pm - (A.phGc + 360)) < 1, say: r`PM is \(180^\circ\) plus the (negative) phase, not \(360^\circ\) plus it.` }],
      hints: [(p, A) => r`\(-90^\circ-\tan^{-1}(${n(A.wgc, 3)}/${p.p1})-\tan^{-1}(${n(A.wgc, 3)}/${p.p2})\)`],
      working: (p, A) => W({
        given: r`\(\omega_{gc}=${n(A.wgc, 3)}\) rad/s`,
        need: r`\(\angle G(j\omega_{gc})\) and the phase margin`,
        formulas: [r`\(\angle G=-90^\circ-\tan^{-1}\dfrac{\omega}{${p.p1}}-\tan^{-1}\dfrac{\omega}{${p.p2}}\)`, r`\(PM=180^\circ+\angle G(j\omega_{gc})\)`],
        work: [
          r`\(\tan^{-1}\dfrac{${n(A.wgc, 3)}}{${p.p1}}=${n(degAtan(A.wgc / p.p1), 3)}^\circ\), \(\ \tan^{-1}\dfrac{${n(A.wgc, 3)}}{${p.p2}}=${n(degAtan(A.wgc / p.p2), 3)}^\circ\)`,
          r`\(\angle G=-90^\circ-${n(degAtan(A.wgc / p.p1), 3)}^\circ-${n(degAtan(A.wgc / p.p2), 3)}^\circ=${n(A.phGc, 4)}^\circ\)`,
          r`\(PM=180^\circ+(${n(A.phGc, 4)}^\circ)=${n(A.pm, 3)}^\circ\)`,
        ],
        therefore: r`The phase at \(\omega_{gc}\) is \(${n(A.phGc, 4)}^\circ\), so the phase margin is \(${n(A.pm, 3)}^\circ\).`,
      }),
      draws: 'The phase margin is drawn; the step response shows the damping.', pulse: ['ph', 'step'],
    },
    {
      id: 'wpc', title: '(c) Phase crossover ωpc',
      do: r`Where does the phase curve cross \(-180^\circ\)?`,
      formula: { name: 'Phase crossover', tex: r`\angle G(j\omega_{pc})=[[-180^\circ]]`, wrong: [r`0^\circ`, r`-90^\circ`, r`-135^\circ`] },
      derivation: r`\(-90^\circ-\tan^{-1}\dfrac{\omega}{p_1}-\tan^{-1}\dfrac{\omega}{p_2}=-180^\circ\) means the two arctangents add to \(90^\circ\). Two angles add to \(90^\circ\) when their tangents multiply to 1: \(\dfrac{\omega}{p_1}\cdot\dfrac{\omega}{p_2}=1\), so \(\omega_{pc}=\sqrt{p_1p_2}\).`,
      fields: [Pt('wpc', r`Phase crossover \(\omega_{pc}\)`, 'ph', (p, A) => [A.wpc, -180], { tol: { xrel: 0.06 }, compare: 'x', constrain: () => ({ y: -180 }) })],
      hints: [r`The two arctangents must add to \(90^\circ\).`, p => r`Tangents multiply to 1: \(\dfrac{\omega}{${p.p1}}\cdot\dfrac{\omega}{${p.p2}}=1\).`],
      working: (p, A) => W({
        given: r`\(\angle G(j\omega)=-90^\circ-\tan^{-1}\dfrac{\omega}{${p.p1}}-\tan^{-1}\dfrac{\omega}{${p.p2}}\)`,
        need: r`the phase crossover \(\omega_{pc}\)`,
        formulas: [r`\(\angle G(j\omega_{pc})=-180^\circ\)`, r`\(\tan^{-1}x+\tan^{-1}y=90^\circ\) when \(xy=1\)`],
        work: [
          r`\(\tan^{-1}\dfrac{\omega}{${p.p1}}+\tan^{-1}\dfrac{\omega}{${p.p2}}=90^\circ\ \Rightarrow\ \dfrac{\omega^2}{${p.p1 * p.p2}}=1\)`,
          r`\(\omega_{pc}=\sqrt{${p.p1 * p.p2}}=${n(A.wpc, 4)}\) rad/s`,
          r`check: \(${n(degAtan(A.wpc / p.p1), 4)}^\circ+${n(degAtan(A.wpc / p.p2), 4)}^\circ=${n(degAtan(A.wpc / p.p1) + degAtan(A.wpc / p.p2), 4)}^\circ\)`,
        ],
        therefore: r`The phase crosses \(-180^\circ\) at \(\omega_{pc}=${n(A.wpc, 4)}\) rad/s.`,
      }),
      draws: 'The −180° crossing is marked.', pulse: ['ph'],
    },
    {
      id: 'gm', title: '(c) Gain margin',
      do: r`How far below 0 dB is the magnitude at \(\omega_{pc}\)? That is the gain margin.`,
      formula: { name: 'Gain margin', tex: r`GM=-20\log_{10}[[|G(j\omega_{pc})|]]`, wrong: [r`|G(j\omega_{gc})|`, r`\angle G(j\omega_{pc})`, 'K_B'] },
      fields: [
        Pt('magPc', r`\(|G(j\omega_{pc})|\) in dB`, 'mag', (p, A) => [A.wpc, A.magPcDb], { tol: { r: 1.5 }, compare: 'y', constrain: (p, A) => ({ x: A.wpc }) }),
        F('gm', 'GM', (p, A) => A.gm, { unit: 'dB', tol: { abs: 0.15 }, graph: { abs: 1 } }),
      ],
      mistakes: [{ when: (v, p, A) => Math.abs(v.gm + A.gm) < 1, say: 'The gain margin is how far the curve is <i>below</i> 0 dB: a positive number for a stable loop.' }],
      hints: [(p, A) => r`\(|G|=\dfrac{${p.K}}{${n(A.wpc, 4)}\sqrt{${n(A.wpc * A.wpc, 4)}+${p.p1 * p.p1}}\sqrt{${n(A.wpc * A.wpc, 4)}+${p.p2 * p.p2}}}\)`, (p, A) => r`Check with Routh: the loop goes unstable at \(K=(p_1+p_2)p_1p_2=${A.Kcrit}\); you are at \(K=${p.K}\).`],
      working: (p, A) => W({
        given: r`\(\omega_{pc}=${n(A.wpc, 4)}\) rad/s, \(K=${p.K}\)`,
        need: r`\(|G(j\omega_{pc})|\) and the gain margin`,
        formulas: [r`\(GM=-20\log_{10}|G(j\omega_{pc})|\)`, r`Routh check: \(K_{crit}=(p_1+p_2)p_1p_2\), \(GM=20\log_{10}\dfrac{K_{crit}}{K}\)`],
        work: [
          ...magLines(p, A.wpc),
          r`\(20\log_{10}${n(magOf(p, A.wpc), 4)}=${n(A.magPcDb, 4)}\) dB`,
          r`\(GM=-(${n(A.magPcDb, 4)})=${n(A.gm, 4)}\) dB`,
          r`Routh: \(K_{crit}=(${p.p1}+${p.p2})\times${p.p1}\times${p.p2}=${A.Kcrit}\)`,
          r`\(20\log_{10}\dfrac{${A.Kcrit}}{${p.K}}=${n(dB(A.Kcrit / p.K), 4)}\) dB, the same`,
        ],
        therefore: r`\(|G(j\omega_{pc})|=${n(A.magPcDb, 4)}\) dB, so GM \(=${n(A.gm, 4)}\) dB; with PM \(=${n(A.pm, 3)}^\circ\) the closed loop is stable.`,
      }),
      draws: 'The gain margin is drawn at ωpc.', pulse: ['mag'],
    },
  ],

  plots: [
    {
      id: 'mag', title: 'Bode magnitude (dB)', h: 300, hover: 'bode-mag',
      legend: [['--b', 'your straight lines'], ['--a', 'true curve']],
      draw(cv, { p, A, done }) {
        const xr = [0.01, 100], WS = grid(xr[0], xr[1]);
        const lo = 20 * Math.floor(asympMag(A.Kb, 1, [], [p.p1, p.p2], 100) / 20), hi = 20 * Math.ceil(asympMag(A.Kb, 1, [], [p.p1, p.p2], 0.01) / 20 + 0.05);
        const f = magFrame(cv, xr, [Math.max(lo, -120), hi]);
        if (!done('corners')) { note(f, 'Your corners and slopes draw the straight lines.'); return f; }
        line(f, WS, WS.map(w => asympMag(A.Kb, 1, [], [p.p1, p.p2], w)), css('--b'), 1.5, [6, 4]);
        [p.p1, p.p2].forEach(c => line(f, [c, c], f.yr, css('--grid'), 1, [2, 3]));
        if (done('magTable')) { line(f, WS, WS.map(w => dB(magOf(p, w))), css('--a')); dots(f, A.tw, A.tdb, css('--a')); }
        if (done('wgc')) { mark(f, A.wgc, 0, 'dot', css('--a'), 6); text(f, A.wgc, 0, `ωgc ${nt(A.wgc, 3)}`, css('--a'), 6, -8); }
        if (done('gm')) bar(f, A.wpc, 0, A.magPcDb, `GM ${nt(A.gm, 3)} dB`, css('--b'), 8, 0);
        return f;
      },
    },
    {
      id: 'ph', title: 'Bode phase (deg)', h: 260, hover: 'bode-ph',
      draw(cv, { p, A, done }) {
        const xr = [0.01, 100], WS = grid(xr[0], xr[1]);
        const f = phFrame(cv, xr, [-270, -90]);
        line(f, xr, [-180, -180], css('--axis'), 1.2);
        if (!done('phTable')) { note(f, 'Your phase row draws the phase curve.'); return f; }
        line(f, WS, WS.map(w => phOf(p, w)), css('--a'));
        dots(f, A.tw, A.tph, css('--a'));
        if (done('pm')) bar(f, A.wgc, -180, A.phGc, `PM ${nt(A.pm, 3)}°`, css('--a'), -70, -10);
        if (done('wpc')) { mark(f, A.wpc, -180, 'dot', css('--b'), 6); text(f, A.wpc, -180, `ωpc ${nt(A.wpc, 3)}`, css('--b'), 6, 16); }
        return f;
      },
    },
    {
      id: 'step', title: 'Closed-loop step response', h: 200, hover: 'time',
      draw(cv, { p, A, done }) {
        const T = Math.max(6, 30 / A.wgc), s0 = closedStep([p.K], den(p), T);
        const ser = [{ y: s0.T.map(() => 1), col: css('--axis'), w: 1, dash: [4, 4] }];
        if (done('pm')) ser.push({ y: s0.Y, col: css('--a') });
        const f = timePlot(cv, s0.T, ser, { hi: 1.6, clamp: [-1, 3] });
        if (!done('pm')) note(f, 'Appears with the phase margin.');
        else text(f, T, 1.6, `overshoot ${((Math.max(...s0.Y) - 1) * 100).toFixed(0)} %`, css('--a'), -8, 14, 'right');
        return f;
      },
    },
  ],

  remember: [
    r`Bode form first: \(\dfrac{K}{s(s+p_1)(s+p_2)}=\dfrac{K/(p_1p_2)}{s(s/p_1+1)(s/p_2+1)}\).`,
    r`\(\omega_{gc}\): \(|G|=1\) (0 dB). \(PM=180^\circ+\angle G(j\omega_{gc})\).`,
    r`\(\omega_{pc}\): \(\angle G=-180^\circ\). \(GM=-20\log_{10}|G(j\omega_{pc})|\).`,
    r`For \(\dfrac{K}{s(s+p_1)(s+p_2)}\): \(\omega_{pc}=\sqrt{p_1p_2}\), and GM \(=20\log_{10}(K_{crit}/K)\) with Routh's \(K_{crit}=(p_1+p_2)p_1p_2\).`,
    r`Read the margins on the true curve, not on the straight lines: near a corner the lines are up to 3 dB too high.`,
  ],
};
