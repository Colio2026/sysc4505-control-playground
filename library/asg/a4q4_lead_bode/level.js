// A4 Q4 (Ogata B-7-32): lead compensator by Bode for K / (s (0.1s+1)(s+1)), PM, GM and Kv specs.
// Prof. Schwartz's frequency-domain lead steps (notes p.62-65): K from Kv, Bode, phi_m with an allowance, alpha from
// sin phi_m, the new crossover where |G| = -10 log(1/alpha), T from wm = 1/(T sqrt(alpha)); then check on the true curves.
import {
  F, Pt, GRAPH, W, n, nt, dg, pick, pmul, freqModel, bodeAt, margins, asympMag,
  line, text, note, mark, css, timePlot,
} from '../../../playground/kit.js';
import { dB, degAtan, bisectLog, grid, magFrame, phFrame, bar, guide, closedStep } from '../bode_common.js';

const r = String.raw;
const den = p => pmul(pmul([1, 0], [1 / p.c1, 1]), [1 / p.c2, 1]);       // s (s/c1+1)(s/c2+1)
const tcf = c => (c === 1 ? 's+1' : `${n(1 / c)}s+1`);                    // (0.1s+1), (s+1)
const plantTex = (p, k = 'K') => r`\dfrac{${k}}{s(${tcf(p.c2)})(${tcf(p.c1)})}`;
const phOf = (p, w) => -90 - degAtan(w / p.c1) - degAtan(w / p.c2);

function solve(p) {
  const K = p.Kv;
  const asym = w => asympMag(p.Kv, 1, [], [p.c1, p.c2], w);
  const wgc = bisectLog(asym, 1e-3, 1e3), phGc = phOf(p, wgc), pm = 180 + phGc;
  const phim = p.PM - pm + p.allow, s = Math.sin(phim * Math.PI / 180), alpha = (1 - s) / (1 + s);
  const dbm = 10 * Math.log10(alpha);                                     // -10 log(1/alpha)
  const wm = bisectLog(w => asym(w) - dbm, 1e-3, 1e3);
  const T = 1 / (wm * Math.sqrt(alpha)), aT = alpha * T;
  const mu = margins(freqModel([K], den(p)));
  const mc = margins(freqModel([K * T, K], pmul(den(p), [aT, 1])));
  const lead = w => degAtan(T * w) - degAtan(aT * w);
  return {
    K, lowDb: dB(p.Kv), c1: p.c1, c2: p.c2, wgc, phGc, pm, phim, alpha, dbm, wm, T, aT, zero: 1 / T, pole: 1 / aT,
    wgcC: mc.wgc, phPlantC: phOf(p, mc.wgc), leadC: lead(mc.wgc), pmC: mc.pm, wpcC: mc.wpc, gmC: mc.gm,
    pmAtWm: 180 + phOf(p, wm) + lead(wm), gmTrue: mu.gm, pmTrue: mu.pm,
  };
}
const compModel = (p, A) => freqModel([A.K * A.T, A.K], pmul(den(p), [A.aT, 1]));

export default {
  id: 'a4q4',
  title: 'Lead by Bode: PM, GM and Kv',
  source: 'Assignment 4, Q4 (Ogata B-7-32) · lead in the frequency domain: notes p.62-65',
  tagline: 'The gain for Kv leaves almost no phase margin. A lead adds phase right at the new crossover: pick how much, turn it into α, and place it where its peak lands on the crossover.',
  params: {
    pdf: { Kv: 4, c1: 1, c2: 10, PM: 45, GM: 8, allow: 12 },
    remix: rng => {
      const p = { Kv: pick(rng, [2, 3, 4, 5, 6]), c1: pick(rng, [1, 2]), c2: pick(rng, [8, 10]), PM: pick(rng, [40, 45, 50]), GM: 8, allow: 12 };
      if (p.Kv <= p.c1) return null;
      const A = solve(p);
      const ok = A.wgc > p.c1 && A.wm < p.c2 && A.pm > 3 && A.pm < p.PM - 10 && A.phim < 60
        && A.pmC >= p.PM && A.gmC !== null && A.gmC >= p.GM;
      return ok ? p : null;
    },
  },
  key: { K: 4, wgc: 2, pm: 15.26, phim: 41.74, alpha: 0.2006, dbm: -6.977, wm: 2.988, T: 0.7471, aT: 0.1499, wgcC: 2.777, pmC: 45.96, wpcC: 7.823, gmC: 14.13 },
  solve,

  problem: p => dg.loop({ blocks: ['Gc(s)', { n: 'K', d: `s(${tcf(p.c2)})(${tcf(p.c1)})` }] })
    + r`<p>Design a lead compensator \(G_c(s)=\dfrac{Ts+1}{\alpha Ts+1}\) (\(\alpha\lt1\)) such that the phase margin is \(${p.PM}^\circ\), the gain margin is not less than ${p.GM} dB,
      and the velocity error constant is \(K_v=${p.Kv}\ \text{s}^{-1}\).</p>
      <p><b>(a)</b> Find \(K\). <b>(b)</b> Draw the straight-line Bode plot with that \(K\); read the crossover and the phase margin.
      <b>(c)</b> Find \(\phi_m\) (allow \(${p.allow}^\circ\) for the crossover shift), \(\alpha\), the new crossover \(\omega_m\), and \(T\).
      <b>(d)</b> Check the phase and gain margins on the compensated curves.</p>`,

  intro: (p, A) => r`The plant \(${plantTex(p)}\) needs \(K=${A.K}\) for the ramp spec, and that gain leaves only about \(${n(A.pm, 2)}^\circ\) of phase margin: a very oscillatory loop.
    A lag would fix the margin by slowing the loop down. A <b>lead</b> does it the other way: it adds positive phase near the crossover, so the margin goes up and the loop gets <i>faster</i>.
    The cost is extra gain at high frequency, which pushes the crossover up and eats into the gain margin, so both margins are checked at the end.`,
  insights: {
    K: (p, A) => r`\(K=${A.K}\) sets the ramp error to \(1/${p.Kv}\). The lead \(\dfrac{Ts+1}{\alpha Ts+1}\) is 1 at \(s=0\), so it leaves this alone.`,
    corners: (p, A) => r`\(-20\) dB/dec from the integrator, \(-40\) after \(\omega=${p.c1}\), \(-60\) after \(\omega=${p.c2}\). The crossover will fall on the \(-40\) piece, where the phase is already near \(-180^\circ\).`,
    wgc: (p, A) => r`The straight line crosses 0 dB at ${n(A.wgc, 3)} rad/s. The phase there decides whether the loop is usable.`,
    pm: (p, A) => r`PM \(=${n(A.pm, 3)}^\circ\), far below \(${p.PM}^\circ\): \(\zeta\approx${n(A.pm / 100, 2)}\), so a very oscillatory step (the plot shows it). The loop needs \(${n(p.PM - A.pm, 3)}^\circ\) more phase.`,
    phim: (p, A) => r`The lead must supply \(${n(A.phim, 3)}^\circ\). The \(${p.allow}^\circ\) extra is there because the lead also raises the gain, so the crossover moves up to where the plant's phase is lower still.`,
    alpha: (p, A) => r`\(\alpha=${n(A.alpha, 3)}\): the zero and pole are \(1/\alpha=${n(1 / A.alpha, 3)}\) times apart. A bigger \(\phi_m\) needs a smaller \(\alpha\), and more high-frequency gain (\(${n(-20 * Math.log10(A.alpha), 3)}\) dB).`,
    wm: (p, A) => r`The lead's peak phase is at \(\omega_m\), where it also adds \(${n(-A.dbm, 3)}\) dB. Putting \(\omega_m\) where the plant is at \(${n(A.dbm, 3)}\) dB makes \(\omega_m\) the new crossover: the full \(\phi_m\) arrives exactly where it is needed.`,
    T: (p, A) => r`Zero at ${n(A.zero, 3)}, pole at ${n(A.pole, 3)} rad/s, centred (on a log scale) on \(\omega_m=${n(A.wm, 3)}\). \(G_c=\dfrac{${n(A.T, 3)}s+1}{${n(A.aT, 3)}s+1}\).`,
    pmC: (p, A) => r`PM \(=${n(A.pmC, 3)}^\circ\ge${p.PM}^\circ\) on the true curves, and the crossover moved up from ${n(A.wgc, 3)} to ${n(A.wgcC, 3)} rad/s: better damped <i>and</i> faster.
      (On the straight lines, at \(\omega_m\), you would get \(${n(A.pmAtWm, 3)}^\circ\): the lines overstate the gain near the corners, so check on the true curve.)`,
    gmC: (p, A) => r`GM \(=${n(A.gmC, 3)}\) dB \(\ge${p.GM}\) dB: <b>all three specs met.</b> The lead pushed the phase crossover from ${n(Math.sqrt(p.c1 * p.c2), 3)} to ${n(A.wpcC, 3)} rad/s, so the margin grew even though the high-frequency gain went up.`,
  },

  steps: [
    {
      id: 'K', title: '(a) Gain for the Kv spec',
      do: p => r`What gain \(K\) gives \(K_v=${p.Kv}\ \text{s}^{-1}\)?`,
      formula: { name: 'Velocity error constant', tex: r`K_v=\lim_{s\to0}[[s]]\,G_c(s)G(s)`, wrong: ['s^2', '1', r`\tfrac1s`] },
      fields: [F('K', r`\(K\)`, (p, A) => A.K)],
      hints: [p => r`\(G_c(0)=1\). Cancel the \(s\), then put \(s=0\) in \((${tcf(p.c2)})(${tcf(p.c1)})\).`],
      working: (p, A) => W({
        given: r`\(G(s)=${plantTex(p)}\), \(G_c(s)=\dfrac{Ts+1}{\alpha Ts+1}\), \(K_v=${p.Kv}\)`,
        need: r`the gain \(K\)`,
        formulas: [r`\(K_v=\lim_{s\to0}s\,G_c(s)G(s)\)`, r`\(G_c(0)=1\)`],
        work: [
          r`\(K_v=\lim_{s\to0}s\cdot1\cdot${plantTex(p)}\)`,
          r`\(\phantom{K_v}=\dfrac{K}{(0+1)(0+1)}=K\)`,
          r`\(K=${p.Kv}\)`,
        ],
        therefore: r`\(K=${A.K}\) gives \(K_v=${p.Kv}\ \text{s}^{-1}\).`,
      }),
    },
    {
      id: 'corners', title: '(b) Straight-line Bode plot',
      do: p => r`For \(${plantTex(p, p.Kv)}\), give the two corner frequencies, the slope of each piece, and the height of the first asymptote at \(\omega=1\).`,
      formula: [
        { name: 'Asymptotic Bode slopes', tex: r`\begin{gathered}\text{an integrator slopes at }[[-20]]\text{ dB/dec from the start}\\\text{each real pole adds }[[-20]]\text{ dB/dec after its corner}\end{gathered}`, wrong: ['-40', '+20', '-6'] },
        { name: 'Corner of a time constant', tex: r`(\tau s+1)\ \text{has its corner at}\ \omega=[[1/\tau]]`, wrong: [r`\tau`, r`2\tau`, r`\tau^2`] },
      ],
      fields: [
        F('c1', 'first corner', (p, A) => A.c1, { unit: 'rad/s' }), F('c2', 'second corner', (p, A) => A.c2, { unit: 'rad/s' }),
        F('sl0', 'slopes: before', () => -20, { unit: 'dB/dec' }), F('sl1', 'between', () => -40, { unit: 'dB/dec' }), F('sl2', 'after', () => -60, { unit: 'dB/dec' }),
        F('lowDb', r`first asymptote at \(\omega=1\)`, (p, A) => A.lowDb, { unit: 'dB', tol: { abs: 0.15 } }),
      ],
      mistakes: [{ when: (v, p) => Math.abs(v.c2 - 1 / p.c2) < 1e-6 && p.c2 !== 1, say: r`The corner is \(1/\tau\), not \(\tau\).` }],
      hints: [p => r`\((${tcf(p.c2)})\): corner at \(1/${n(1 / p.c2)}\).`, p => r`First asymptote: \(20\log_{10}${p.Kv}\) at \(\omega=1\).`],
      working: (p, A) => W({
        given: r`\(G=${plantTex(p, p.Kv)}\)`,
        need: r`the corners, the slopes and the first asymptote at \(\omega=1\)`,
        formulas: [r`corner of \((\tau s+1)\) at \(\omega=1/\tau\)`, r`integrator: \(-20\) dB/dec; each pole: \(-20\) more after its corner`, r`first asymptote at \(\omega=1\): \(20\log_{10}K_v\)`],
        work: [
          r`corners: \(1/${n(1 / p.c1)}=${p.c1}\) and \(1/${n(1 / p.c2)}=${p.c2}\) rad/s`,
          r`before \(${p.c1}\): \(-20\); \(\ ${p.c1}\) to \(${p.c2}\): \(-40\); after \(${p.c2}\): \(-60\) dB/dec`,
          r`\(20\log_{10}${p.Kv}=20\times${n(Math.log10(p.Kv), 4)}=${n(A.lowDb, 4)}\) dB`,
        ],
        therefore: r`Corners at ${p.c1} and ${p.c2} rad/s, slopes \(-20,\ -40,\ -60\) dB/dec, first asymptote at ${n(A.lowDb, 4)} dB at \(\omega=1\).`,
      }),
      draws: 'Your straight lines are drawn.', pulse: ['mag'],
    },
    {
      id: 'wgc', title: '(b) Gain crossover',
      do: r`Where does the straight-line magnitude cross 0 dB?`,
      formula: { name: 'Gain crossover', tex: r`|G(j\omega_{gc})|=[[1]]\quad(=[[0]]\ \text{dB})`, wrong: ['-1', r`\infty`, '180'] },
      fields: [Pt('wgc', r`Crossover \(\omega_{gc}\)`, 'mag', (p, A) => [A.wgc, 0], { tol: { xrel: 0.06 }, compare: 'x', constrain: () => ({ y: 0 }) })],
      hints: [
        p => r`At \(\omega=${p.c1}\) the line is at \(20\log_{10}(${p.Kv}/${p.c1})\gt0\): it crosses on the \(-40\) piece.`,
        p => r`On the \(-40\) piece, \(|G|\approx\dfrac{${p.Kv * p.c1}}{\omega^2}\). Set it to 1.`,
      ],
      working: (p, A) => W({
        given: r`straight lines: \(|G|\approx\dfrac{${p.Kv}}{\omega}\) below \(${p.c1}\), \(\dfrac{${p.Kv * p.c1}}{\omega^2}\) from \(${p.c1}\) to \(${p.c2}\)`,
        need: r`the gain crossover \(\omega_{gc}\)`,
        formulas: [r`gain crossover: \(20\log_{10}|G|=0\), i.e. \(|G|=1\)`, r`between the corners: \(\dfrac{\omega}{${p.c1}}\) replaces \((s/${p.c1}+1)\)`],
        work: [
          r`\(\dfrac{${p.Kv * p.c1}}{\omega^2}=1\ \Rightarrow\ \omega=\sqrt{${p.Kv * p.c1}}=${n(A.wgc, 4)}\) rad/s`,
          r`\(${p.c1}\lt${n(A.wgc, 4)}\lt${p.c2}\): on that piece, as assumed`,
        ],
        therefore: r`The straight line crosses 0 dB at \(\omega_{gc}=${n(A.wgc, 4)}\) rad/s.`,
      }),
      draws: 'The crossover is marked.', pulse: ['mag'],
    },
    {
      id: 'pm', title: '(b) Phase margin',
      do: r`What is the phase at \(\omega_{gc}\), and the phase margin?`,
      formula: { name: 'Phase margin', tex: r`PM=[[180^\circ]]+\angle G(j[[\omega_{gc}]])`, wrong: [r`\omega_{pc}`, r`90^\circ`, r`360^\circ`] },
      fields: [
        Pt('phGc', r`\(\angle G(j\omega_{gc})\)`, 'ph', (p, A) => [A.wgc, A.phGc], { tol: { r: 2 }, compare: 'y', constrain: (p, A) => ({ x: A.wgc }) }),
        F('pm', 'PM', (p, A) => A.pm, { unit: '°', tol: { abs: 0.4 }, graph: GRAPH.angle }),
      ],
      hints: [(p, A) => r`\(-90^\circ-\tan^{-1}(${n(A.wgc, 3)}/${p.c1})-\tan^{-1}(${n(A.wgc, 3)}/${p.c2})\)`],
      working: (p, A) => W({
        given: r`\(\omega_{gc}=${n(A.wgc, 4)}\) rad/s`,
        need: r`\(\angle G(j\omega_{gc})\) and the phase margin`,
        formulas: [r`\(\angle G=-90^\circ-\tan^{-1}\dfrac{\omega}{${p.c1}}-\tan^{-1}\dfrac{\omega}{${p.c2}}\)`, r`\(PM=180^\circ+\angle G(j\omega_{gc})\)`],
        work: [
          r`\(\tan^{-1}\dfrac{${n(A.wgc, 4)}}{${p.c1}}=${n(degAtan(A.wgc / p.c1), 4)}^\circ\), \(\ \tan^{-1}\dfrac{${n(A.wgc, 4)}}{${p.c2}}=${n(degAtan(A.wgc / p.c2), 4)}^\circ\)`,
          r`\(\angle G=-90^\circ-${n(degAtan(A.wgc / p.c1), 4)}^\circ-${n(degAtan(A.wgc / p.c2), 4)}^\circ=${n(A.phGc, 4)}^\circ\)`,
          r`\(PM=180^\circ+(${n(A.phGc, 4)}^\circ)=${n(A.pm, 4)}^\circ\lt${p.PM}^\circ\)`,
        ],
        therefore: r`PM \(=${n(A.pm, 4)}^\circ\), well short of \(${p.PM}^\circ\): a lead is needed.`,
      }),
      draws: 'The phase margin is drawn; the step response shows how oscillatory the loop is.', pulse: ['ph', 'step'],
    },
    {
      id: 'phim', title: '(c) Phase the lead must add',
      do: p => r`How much phase \(\phi_m\) must the lead add, with the \(${p.allow}^\circ\) allowance?`,
      formula: { name: 'Lead phase (notes p.63, step 3)', tex: r`\phi_m=PM_{spec}-PM+[[\text{allowance}]]`, wrong: [r`180^\circ`, r`90^\circ`, r`-\text{allowance}`] },
      derivation: r`The lead's extra gain moves the crossover to a higher frequency, where the plant's phase is lower than at the old crossover. Prof. Schwartz adds \(5^\circ\) to \(10^\circ\) for that (Ogata: \(5^\circ\) to \(12^\circ\)); here the phase falls fast on the \(-40\) dB/dec piece, so the top of the range is used.`,
      fields: [F('phim', r`\(\phi_m\)`, (p, A) => A.phim, { unit: '°', tol: { abs: 0.4 } })],
      mistakes: [{ when: (v, p, A) => Math.abs(v.phim - (p.PM - A.pm)) < 0.4, say: (v, p) => r`Add the \(${p.allow}^\circ\) allowance for the crossover shift.` }],
      hints: [(p, A) => r`\(${p.PM}^\circ-${n(A.pm, 4)}^\circ+${p.allow}^\circ\)`],
      working: (p, A) => W({
        given: r`PM spec \(${p.PM}^\circ\), present PM \(${n(A.pm, 4)}^\circ\), allowance \(${p.allow}^\circ\)`,
        need: r`the lead phase \(\phi_m\)`,
        formulas: r`\(\phi_m=PM_{spec}-PM+\text{allowance}\)`,
        work: r`\(\phi_m=${p.PM}^\circ-${n(A.pm, 4)}^\circ+${p.allow}^\circ=${n(A.phim, 4)}^\circ\)`,
        therefore: r`The lead must add \(\phi_m=${n(A.phim, 4)}^\circ\).`,
      }),
    },
    {
      id: 'alpha', title: '(c) α from φm',
      do: r`What \(\alpha\) gives a maximum lead of \(\phi_m\)?`,
      formula: { name: 'Maximum lead (notes p.63, step 4)', tex: r`\sin\phi_m=\dfrac{[[1-\alpha]]}{[[1+\alpha]]}`, wrong: [r`\alpha`, r`1-\alpha^2`, r`2\alpha`] },
      derivation: r`The lead \(\dfrac{Ts+1}{\alpha Ts+1}\) has phase \(\tan^{-1}(T\omega)-\tan^{-1}(\alpha T\omega)\). It peaks at \(\omega_m=\dfrac{1}{T\sqrt\alpha}\), halfway (on a log scale) between \(1/T\) and \(1/(\alpha T)\), and the peak is \(\sin\phi_m=\dfrac{1-\alpha}{1+\alpha}\).`,
      fields: [F('alpha', r`\(\alpha\)`, (p, A) => A.alpha, { tol: { rel: 0.015 } })],
      mistakes: [{ when: (v, p, A) => Math.abs(v.alpha * A.alpha - 1) < 0.05, say: r`That is \(1/\alpha\). For a lead in this form \(\alpha\lt1\).` }],
      hints: [r`Solve for \(\alpha\): \(\sin\phi_m(1+\alpha)=1-\alpha\).`, (p, A) => r`\(\alpha=\dfrac{1-\sin ${n(A.phim, 4)}^\circ}{1+\sin ${n(A.phim, 4)}^\circ}\)`],
      working: (p, A) => {
        const s = Math.sin(A.phim * Math.PI / 180);
        return W({
          given: r`\(\phi_m=${n(A.phim, 4)}^\circ\)`,
          need: r`\(\alpha\)`,
          formulas: [r`\(\sin\phi_m=\dfrac{1-\alpha}{1+\alpha}\)`, r`so \(\alpha=\dfrac{1-\sin\phi_m}{1+\sin\phi_m}\)`],
          work: [
            r`\(\sin ${n(A.phim, 4)}^\circ=${n(s, 4)}\)`,
            r`\(${n(s, 4)}+${n(s, 4)}\alpha=1-\alpha\)`,
            r`\(\alpha=\dfrac{1-${n(s, 4)}}{1+${n(s, 4)}}=\dfrac{${n(1 - s, 4)}}{${n(1 + s, 4)}}=${n(A.alpha, 4)}\)`,
          ],
          therefore: r`\(\alpha=${n(A.alpha, 4)}\).`,
        });
      },
    },
    {
      id: 'wm', title: '(c) New crossover ωm',
      do: r`At what level (in dB) must the uncompensated magnitude be at the new crossover, and at what frequency \(\omega_m\) is it there?`,
      formula: { name: 'New crossover (notes p.65, step 5)', tex: r`|G(j\omega_m)|_{\text{dB}}=-10\log_{10}\dfrac{1}{[[\alpha]]}`, wrong: [r`\phi_m`, r`\sqrt{\alpha}`, r`1+\alpha`] },
      derivation: r`At \(\omega_m\) the lead's gain is \(\dfrac{1}{\sqrt\alpha}\), i.e. \(+10\log_{10}\dfrac1\alpha\) dB (half of its full \(-20\log_{10}\alpha\)). Where the plant is at \(-10\log_{10}\dfrac1\alpha\) dB the two add to 0 dB, so that frequency becomes the crossover and the lead's peak phase lands on it.`,
      fields: [
        F('dbm', 'level', (p, A) => A.dbm, { unit: 'dB', tol: { abs: 0.1 } }),
        Pt('wm', r`\(\omega_m\)`, 'mag', (p, A) => [A.wm, A.dbm], { tol: { xrel: 0.06 }, compare: 'x', constrain: (p, A) => ({ y: A.dbm }) }),
      ],
      mistakes: [{ when: (v, p, A) => Math.abs(v.dbm - 2 * A.dbm) < 0.2, say: r`That is the lead's full high-frequency gain. At \(\omega_m\) it gives only half of it: \(10\log_{10}(1/\alpha)\).` },
        { when: (v, p, A) => Math.abs(v.dbm + A.dbm) < 0.1, say: 'The plant must be that far <i>below</i> 0 dB, so the lead lifts it back to 0 dB.' }],
      hints: [
        (p, A) => r`\(-10\log_{10}\dfrac{1}{${n(A.alpha, 4)}}\). Then follow that level to the magnitude line.`,
        (p, A) => r`On the \(-40\) piece: \(20\log_{10}\dfrac{${p.Kv * p.c1}}{\omega^2}=${n(A.dbm, 4)}\).`,
      ],
      working: (p, A) => W({
        given: r`\(\alpha=${n(A.alpha, 4)}\); straight line \(|G|\approx\dfrac{${p.Kv * p.c1}}{\omega^2}\) between \(${p.c1}\) and \(${p.c2}\)`,
        need: r`the level and the new crossover \(\omega_m\)`,
        formulas: [r`lead gain at \(\omega_m\): \(+10\log_{10}(1/\alpha)\) dB`, r`so \(|G(j\omega_m)|_{\text{dB}}=-10\log_{10}(1/\alpha)\)`],
        work: [
          r`\(-10\log_{10}\dfrac{1}{${n(A.alpha, 4)}}=-10\log_{10}${n(1 / A.alpha, 4)}=${n(A.dbm, 4)}\) dB`,
          r`\(20\log_{10}\dfrac{${p.Kv * p.c1}}{\omega^2}=${n(A.dbm, 4)}\ \Rightarrow\ \dfrac{${p.Kv * p.c1}}{\omega^2}=10^{${n(A.dbm, 4)}/20}=${n(Math.pow(10, A.dbm / 20), 4)}\)`,
          r`\(\omega_m=\sqrt{\dfrac{${p.Kv * p.c1}}{${n(Math.pow(10, A.dbm / 20), 4)}}}=\sqrt{${n(A.wm * A.wm, 4)}}=${n(A.wm, 4)}\) rad/s`,
        ],
        therefore: r`The uncompensated line is at \(${n(A.dbm, 4)}\) dB at \(\omega_m=${n(A.wm, 4)}\) rad/s: the new crossover.`,
      }),
      draws: 'The level and the new crossover are marked.', pulse: ['mag'],
    },
    {
      id: 'T', title: '(c) T and the compensator',
      do: r`What are \(T\) and \(\alpha T\), so that the lead's peak sits at \(\omega_m\)?`,
      formula: { name: 'Frequency of the peak (notes p.63)', tex: r`\omega_m=\dfrac{1}{T\sqrt{[[\alpha]]}}`, wrong: [r`\alpha^2`, r`1-\alpha`, r`\phi_m`] },
      fields: [F('T', r`\(T\)`, (p, A) => A.T, { unit: 's', tol: { rel: 0.015 } }), F('aT', r`\(\alpha T\)`, (p, A) => A.aT, { unit: 's', tol: { rel: 0.015 } })],
      mistakes: [{ when: (v, p, A) => Math.abs(v.T - 1 / (A.wm * A.alpha)) < 0.02 / (A.wm * A.alpha), say: r`Square root of \(\alpha\), not \(\alpha\) itself.` }],
      hints: [(p, A) => r`\(T=\dfrac{1}{${n(A.wm, 4)}\sqrt{${n(A.alpha, 4)}}}\)`],
      working: (p, A) => W({
        given: r`\(\omega_m=${n(A.wm, 4)}\) rad/s, \(\alpha=${n(A.alpha, 4)}\)`,
        need: r`\(T\), \(\alpha T\) and \(G_c(s)\)`,
        formulas: [r`\(\omega_m=\dfrac{1}{T\sqrt\alpha}\ \Rightarrow\ T=\dfrac{1}{\omega_m\sqrt\alpha}\)`],
        work: [
          r`\(\sqrt{${n(A.alpha, 4)}}=${n(Math.sqrt(A.alpha), 4)}\)`,
          r`\(T=\dfrac{1}{${n(A.wm, 4)}\times${n(Math.sqrt(A.alpha), 4)}}=${n(A.T, 4)}\) s`,
          r`\(\alpha T=${n(A.alpha, 4)}\times${n(A.T, 4)}=${n(A.aT, 4)}\) s`,
          r`zero \(1/T=${n(A.zero, 4)}\), pole \(1/(\alpha T)=${n(A.pole, 4)}\) rad/s`,
        ],
        therefore: r`\(G_c(s)=\dfrac{${n(A.T, 4)}s+1}{${n(A.aT, 4)}s+1}\), with \(K=${A.K}\) in the plant.`,
      }),
      draws: 'The compensated curves are drawn on both plots, and the new step response beside the old.', pulse: ['mag', 'ph', 'step'],
    },
    {
      id: 'pmC', title: '(d) Compensated phase margin',
      do: p => r`Where does the compensated (true) magnitude curve cross 0 dB, and what is the phase margin there? Is it at least \(${p.PM}^\circ\)?`,
      formula: { name: 'Phase of the lead', tex: r`\angle G_c(j\omega)=\tan^{-1}([[T]]\omega)-\tan^{-1}([[\alpha T]]\omega)`, wrong: [r`\tfrac1T`, r`\alpha`, r`\omega_m`] },
      fields: [
        Pt('wgcC', r`Crossover \(\omega'_{gc}\)`, 'mag', (p, A) => [A.wgcC, 0], { tol: { xrel: 0.04 }, compare: 'x', constrain: () => ({ y: 0 }) }),
        F('pmC', 'PM', (p, A) => A.pmC, { unit: '°', tol: { abs: 0.6 }, graph: { abs: 2.5 } }),
      ],
      mistakes: [{ when: (v, p, A) => Math.abs(Math.log(v.wgcC[0] / A.wm)) < Math.log(1.03) && Math.abs(A.wm - A.wgcC) > 0.05 * A.wgcC, say: r`That is where the compensated <i>straight lines</i> cross (at \(\omega_m\)). Read the solid true curve: it crosses a little lower.` }],
      hints: [
        r`Follow the solid green curve to 0 dB.`,
        (p, A) => r`At \(\omega=${n(A.wgcC, 3)}\): \(-90^\circ-\tan^{-1}\dfrac{\omega}{${p.c1}}-\tan^{-1}\dfrac{\omega}{${p.c2}}+\tan^{-1}(${n(A.T, 3)}\omega)-\tan^{-1}(${n(A.aT, 3)}\omega)\)`,
      ],
      working: (p, A) => W({
        given: r`\(G_cG=\dfrac{${A.K}(${n(A.T, 4)}s+1)}{s(${tcf(p.c2)})(${tcf(p.c1)})(${n(A.aT, 4)}s+1)}\)`,
        need: r`the compensated crossover and phase margin`,
        formulas: [r`\(\angle G_cG=\angle G+\tan^{-1}(T\omega)-\tan^{-1}(\alpha T\omega)\)`, r`\(PM=180^\circ+\angle G_cG(j\omega'_{gc})\)`],
        work: [
          r`read off the true compensated curve: \(\omega'_{gc}\approx${n(A.wgcC, 4)}\) rad/s`,
          r`plant: \(-90^\circ-${n(degAtan(A.wgcC / p.c1), 4)}^\circ-${n(degAtan(A.wgcC / p.c2), 4)}^\circ=${n(A.phPlantC, 4)}^\circ\)`,
          r`lead: \(${n(degAtan(A.T * A.wgcC), 4)}^\circ-${n(degAtan(A.aT * A.wgcC), 4)}^\circ=${n(A.leadC, 4)}^\circ\)`,
          r`\(PM=180^\circ+(${n(A.phPlantC, 4)}^\circ)+${n(A.leadC, 4)}^\circ=${n(A.pmC, 4)}^\circ\)`,
        ],
        therefore: r`The compensated loop crosses 0 dB at \(${n(A.wgcC, 3)}\) rad/s with PM \(=${n(A.pmC, 3)}^\circ\ge${p.PM}^\circ\).`,
      }),
      draws: 'The compensated crossover and phase margin are marked.', pulse: ['mag', 'ph'],
    },
    {
      id: 'gmC', title: '(d) Compensated gain margin',
      do: p => r`Where does the compensated phase cross \(-180^\circ\), and what is the gain margin? Is it at least ${p.GM} dB?`,
      formula: { name: 'Gain margin', tex: r`GM=-20\log_{10}[[|G_cG(j\omega_{pc})|]]`, wrong: [r`|G_cG(j\omega_{gc})|`, r`\angle G_cG(j\omega_{pc})`, r`\alpha`] },
      fields: [
        Pt('wpcC', r`Phase crossover \(\omega'_{pc}\)`, 'ph', (p, A) => [A.wpcC, -180], { tol: { xrel: 0.05 }, compare: 'x', constrain: () => ({ y: -180 }) }),
        F('gmC', 'GM', (p, A) => A.gmC, { unit: 'dB', tol: { abs: 0.3 }, graph: { abs: 1.5 } }),
      ],
      mistakes: [{ when: (v, p, A) => Math.abs(v.gmC + A.gmC) < 1.5, say: 'The gain margin is how far the curve is <i>below</i> 0 dB: a positive number for a stable loop.' }],
      hints: [
        r`Follow the green phase curve to \(-180^\circ\), then read the green magnitude curve straight above it.`,
        (p, A) => r`\(|G_cG(j\omega)|=\dfrac{${A.K}\sqrt{1+(${n(A.T, 3)}\omega)^2}}{\omega\sqrt{1+(\omega/${p.c1})^2}\sqrt{1+(\omega/${p.c2})^2}\sqrt{1+(${n(A.aT, 3)}\omega)^2}}\)`,
      ],
      working: (p, A) => {
        const w = A.wpcC, num = A.K * Math.hypot(1, A.T * w), d1 = Math.hypot(1, w / p.c1), d2 = Math.hypot(1, w / p.c2), d3 = Math.hypot(1, A.aT * w);
        return W({
          given: r`\(G_cG\) as above; phase crossover read off the plot`,
          need: r`\(\omega'_{pc}\) and the gain margin`,
          formulas: [r`\(\angle G_cG(j\omega'_{pc})=-180^\circ\)`, r`\(GM=-20\log_{10}|G_cG(j\omega'_{pc})|\)`],
          work: [
            r`\(\omega'_{pc}\approx${n(w, 4)}\) rad/s; check: \(-90^\circ-${n(degAtan(w / p.c1), 4)}^\circ-${n(degAtan(w / p.c2), 4)}^\circ\)`,
            r`\(\quad+${n(degAtan(A.T * w), 4)}^\circ-${n(degAtan(A.aT * w), 4)}^\circ=-180^\circ\)`,
            r`\(|G_cG|=\dfrac{${A.K}\times${n(num / A.K, 4)}}{${n(w, 4)}\times${n(d1, 4)}\times${n(d2, 4)}\times${n(d3, 4)}}=${n(num / (w * d1 * d2 * d3), 4)}\)`,
            r`\(GM=-20\log_{10}${n(num / (w * d1 * d2 * d3), 4)}=${n(A.gmC, 4)}\) dB`,
          ],
          therefore: r`GM \(=${n(A.gmC, 3)}\) dB \(\ge${p.GM}\) dB, PM \(=${n(A.pmC, 3)}^\circ\), \(K_v=${p.Kv}\): \(G_c(s)=\dfrac{${n(A.T, 3)}s+1}{${n(A.aT, 3)}s+1}\) meets every spec.`,
        });
      },
      draws: 'The compensated gain margin is drawn.', pulse: ['mag', 'ph'],
    },
  ],

  plots: [
    {
      id: 'mag', title: 'Bode magnitude (dB)', h: 300, hover: 'bode-mag',
      legend: [['--a', 'uncompensated (lines, true dashed)'], ['--c', 'with the lead (true solid, lines dashed)']],
      draw(cv, { p, A, done }) {
        const xr = [0.01, 100], WS = grid(xr[0], xr[1]);
        const f = magFrame(cv, xr, [-80, 60]);
        if (!done('corners')) { note(f, 'Your corners and slopes draw the straight lines.'); return f; }
        line(f, WS, WS.map(w => asympMag(p.Kv, 1, [], [p.c1, p.c2], w)), css('--a'));
        [p.c1, p.c2].forEach(c => line(f, [c, c], f.yr, css('--grid'), 1, [2, 3]));
        if (done('wgc')) { mark(f, A.wgc, 0, 'dot', css('--a'), 6); text(f, A.wgc, 0, `ωgc ${nt(A.wgc, 3)}`, css('--a'), -70, -8); }
        if (done('wm')) { guide(f, A.dbm, `${nt(A.dbm, 3)} dB`, css('--d')); mark(f, A.wm, A.dbm, 'dot', css('--d'), 5); line(f, [A.wm, A.wm], f.yr, css('--d'), 1, [3, 3]); }
        if (done('T')) {
          const m = freqModel([A.K], den(p)), mc = compModel(p, A);
          line(f, WS, WS.map(w => bodeAt(m, w)[0]), css('--a'), 1.2, [5, 4]);
          line(f, WS, WS.map(w => asympMag(p.Kv, 1, [A.zero], [p.c1, p.c2, A.pole], w)), css('--c'), 1.4, [6, 4]);
          line(f, WS, WS.map(w => bodeAt(mc, w)[0]), css('--c'));
        }
        if (done('pmC')) mark(f, A.wgcC, 0, 'dot', css('--c'), 6);
        if (done('gmC')) bar(f, A.wpcC, 0, -A.gmC, `GM ${nt(A.gmC, 3)} dB`, css('--c'), 8, 0);
        return f;
      },
    },
    {
      id: 'ph', title: 'Bode phase (deg)', h: 260, hover: 'bode-ph',
      draw(cv, { p, A, done }) {
        const xr = [0.01, 100], WS = grid(xr[0], xr[1]);
        const f = phFrame(cv, xr, [-270, -90]);
        line(f, xr, [-180, -180], css('--axis'), 1.2);
        if (!done('wgc')) { note(f, 'The phase curve appears once you have the crossover.'); return f; }
        line(f, WS, WS.map(w => phOf(p, w)), css('--a'));
        if (done('pm')) bar(f, A.wgc, -180, A.phGc, `PM ${nt(A.pm, 3)}°`, css('--a'), -70, 8);
        if (done('T')) line(f, WS, WS.map(w => bodeAt(compModel(p, A), w)[1]), css('--c'));
        if (done('pmC')) bar(f, A.wgcC, -180, -180 + A.pmC, `PM ${nt(A.pmC, 3)}°`, css('--c'), 6, -10);
        if (done('gmC')) { mark(f, A.wpcC, -180, 'dot', css('--c'), 6); text(f, A.wpcC, -180, `ω′pc ${nt(A.wpcC, 3)}`, css('--c'), 6, 16); }
        return f;
      },
    },
    {
      id: 'step', title: 'Closed-loop step response', h: 200, hover: 'time',
      legend: [['--a', 'uncompensated'], ['--c', 'with the lead']],
      draw(cv, { p, A, done }) {
        const T = Math.max(6, 30 / A.wgc), s0 = closedStep([A.K], den(p), T);
        const ser = [{ y: s0.T.map(() => 1), col: css('--axis'), w: 1, dash: [4, 4] }];
        if (done('pm')) ser.push({ y: s0.Y, col: css('--a'), w: 1.6 });
        if (done('T')) ser.push({ y: closedStep([A.K * A.T, A.K], pmul(den(p), [A.aT, 1]), T).Y, col: css('--c') });
        const f = timePlot(cv, s0.T, ser, { hi: 1.8, clamp: [-1, 3] });
        if (!done('pm')) note(f, 'Appears with the phase margin.');
        return f;
      },
    },
  ],

  remember: [
    r`Lead steps (notes p.63): (1) \(K\) from the error spec; (2) Bode with that \(K\); (3) \(\phi_m=PM_{spec}-PM+5^\circ\text{ to }12^\circ\); (4) \(\sin\phi_m=\dfrac{1-\alpha}{1+\alpha}\); (5) \(\omega_m\) where \(|G|=-10\log_{10}(1/\alpha)\) dB, \(T=\dfrac{1}{\omega_m\sqrt\alpha}\).`,
    r`\(G_c=\dfrac{Ts+1}{\alpha Ts+1}\), \(\alpha\lt1\): zero at \(1/T\), pole at \(1/(\alpha T)\), peak phase \(\phi_m\) at \(\omega_m=1/(T\sqrt\alpha)\), gain there \(1/\sqrt\alpha\).`,
    r`A lead raises PM <i>and</i> the crossover (faster); a lag raises PM by lowering the crossover (slower).`,
    r`Check the result on the true curves: PM at the new crossover, GM at the new phase crossover.`,
  ],
};
