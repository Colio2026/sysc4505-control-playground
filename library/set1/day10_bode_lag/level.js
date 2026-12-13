// Day 10: Bode margins and a lag compensator for K / (s (s+p1) (s+p2)).
import {
  F, Pt, GRAPH, W as Wk, n, nt, dg, pick, pmul, padd, sim, memo, logRange, freqModel, bodeAt, margins, asympMag,
  frame, line, text, note, mark, css, timePlot,
} from '../../../playground/kit.js';

const r = String.raw;
const den = p => pmul(pmul([1, 0], [1, p.p1]), [1, p.p2]);
const model = (p, K) => freqModel([K], den(p));
// Lag Gc = (s/z + 1) / (s/pl + 1) in series with the plant.
const lagNum = (K, z) => [K / z, K];
const lagDen = (p, pl) => pmul(den(p), [1 / pl, 1]);
const W = logRange(1e-3, 100, 500);
const xt = [0.001, 0.01, 0.1, 1, 10, 100];
// Workings (the helper W is imported as Wk: W here is the frequency grid). |G(jw)| in Bode form, substituted, in two lines; one pole's phase lag.
const fac = (w, c) => Math.sqrt(1 + (w / c) * (w / c));
const magLines = (p, w) => [
  r`\(|G(j${n(w)})|=\dfrac{${p.Kv}}{${n(w)}\sqrt{1+(${n(w)}/${p.p1})^2}\sqrt{1+(${n(w)}/${p.p2})^2}}\)`,
  r`\(\phantom{|G|}=\dfrac{${p.Kv}}{${n(w)}\times${n(fac(w, p.p1))}\times${n(fac(w, p.p2))}}=${n(p.Kv / (w * fac(w, p.p1) * fac(w, p.p2)))}\)`,
];
const lagDeg = (w, c) => Math.atan(w / c) * 180 / Math.PI;
const bisect = (f, lo, hi) => { for (let i = 0; i < 80; i++) { const m = Math.sqrt(lo * hi); if (f(m) > 0) lo = m; else hi = m; } return Math.sqrt(lo * hi); };

function solve(p) {
  const K = p.Kv * p.p1 * p.p2, m = model(p, K), mg = margins(m);
  const c1 = Math.min(p.p1, p.p2), c2 = Math.max(p.p1, p.p2);
  const target = -180 + p.PM + 5;
  const wNew = bisect(w => bodeAt(m, w)[1] - target, 1e-4, 1e3);
  const beta = Math.pow(10, bodeAt(m, wNew)[0] / 20), z = wNew / 10, pl = z / beta;
  const mc = margins(freqModel(lagNum(K, z), lagDen(p, pl)));
  return {
    K, c1, c2, lowDb: 20 * Math.log10(p.Kv),
    wgcAsym: bisect(w => asympMag(p.Kv, 1, [], [c1, c2], w), 1e-3, 1e3),
    wgc: mg.wgc, phGc: mg.wgc ? bodeAt(m, mg.wgc)[1] : NaN, pm: mg.pm, wpc: mg.wpc, gm: mg.gm, magPc: mg.gm === null ? NaN : Math.pow(10, -mg.gm / 20),
    target, wNew, beta, betaDb: 20 * Math.log10(beta), z, pl, pmC: mc.pm, gmC: mc.gm, wgcC: mc.wgc,
  };
}

const closedStep = (num, d, T) => sim(num, padd(d, num), () => 1, T, 2400);

export default {
  id: 'day10',
  title: 'Bode margins and lag compensator',
  source: 'Assignment 5, Q2 and Q3',
  tagline: 'Set the gain for the error spec, read the margins, then use a lag to pull the crossover down to where the phase is good.',
  params: {
    pdf: { Kv: 2, p1: 1, p2: 4, PM: 45 },
    remix: rng => {
      const p = { Kv: pick(rng, [1, 2, 3, 4, 5, 6, 8]), p1: pick(rng, [1, 2]), p2: pick(rng, [4, 5, 8, 10]), PM: pick(rng, [40, 45, 50]) };
      if (p.Kv >= p.p1 + p.p2) return null;                       // must start stable
      const A = solve(p);
      return A.pm > 4 && A.pm < p.PM - 8 && A.gm > 1.5 && A.beta > 1.3 ? p : null;
    },
  },
  key: { K: 8, wgc: 1.216, pm: 22.5, wpc: 2, gm: 7.96, wNew: 0.609, beta: 2.773, betaDb: 8.86, z: 0.0609, pl: 0.022, pmC: 46.3, gmC: 16.4 },
  solve,

  problem: p => dg.loop({ blocks: ['Gc(s)', { n: 'K', d: `s(s+${p.p1})(s+${p.p2})` }] })
    + r`<p><b>(a)</b> Find \(K\) for \(K_v=${p.Kv}\ \text{s}^{-1}\) (with \(G_c=1\)).</p>
      <p><b>(b)</b> Draw the asymptotic Bode plot. Find \(\omega_{gc}\), PM, \(\omega_{pc}\) and GM for the uncompensated system.</p>
      <p><b>(c)</b> Design a lag compensator \(G_c(s)=\dfrac{s/z+1}{s/p+1}\) (DC gain 1, so \(K_v\) is kept) for PM \(\ge${p.PM}^\circ\).
      Use a \(5^\circ\) allowance and put the zero one decade below the new gain crossover. Find the new \(\omega_{gc}\), \(\beta=z/p\), \(z\) and \(p\).</p>
      <p><b>(d)</b> Find the compensated PM and GM.</p>`,

  intro: (p, A) => r`Two specs: a ramp error (\(K_v=${p.Kv}\)) and a phase margin of at least \(${p.PM}^\circ\).
    The gain that meets \(K_v\) leaves only about \(${n(A.pm, 2)}^\circ\) of phase margin, so the loop is far too oscillatory.
    A lag compensator keeps the low-frequency gain (so \(K_v\) is untouched) and lowers the gain around crossover, where the phase is better. Everything is read off the Bode plot, as on graph paper.`,
  insights: {
    K: (p, A) => r`\(K=${A.K}\) meets the \(K_v\) spec. Whatever comes next must leave the low-frequency gain alone, or the ramp error comes back.`,
    corners: r`The straight lines give the shape at a glance: \(-20\) dB/dec at low frequency (the integrator, which is what gives \(K_v\)), steeper after each corner.`,
    wgc: (p, A) => r`The loop gain is 1 at ${n(A.wgc)} rad/s. That is roughly the closed-loop bandwidth, so it sets how fast the response is.`,
    pm: (p, A) => r`PM = \(${n(A.pm)}^\circ\): where the gain is 1, the phase is only \(${n(A.pm)}^\circ\) away from \(-180^\circ\). Far too little: by the rule of thumb \(\zeta\approx PM/100\approx${n(A.pm / 100, 2)}\), so expect heavy overshoot, as the step response shows.`,
    wpc: (p, A) => r`At ${n(A.wpc)} rad/s the phase reaches \(-180^\circ\): with gain 1 here the loop would oscillate at this frequency. Routh's auxiliary equation gives the same \(\omega\).`,
    gm: (p, A) => r`GM = ${n(A.gm)} dB: the gain could rise ${n(Math.pow(10, A.gm / 20), 3)}× before instability. Routh agrees: \(K_{crit}/K=${n((p.p1 + p.p2) * p.p1 * p.p2 / A.K, 3)}\).`,
    target: (p, A) => r`A lag adds no phase. The trick is to move the crossover down to a frequency where the plant <i>already</i> has \(${n(A.target)}^\circ\) of phase.`,
    wNew: (p, A) => r`If the gain were 1 at ${n(A.wNew)} rad/s the phase margin would be \(${p.PM + 5}^\circ\). The crossover drops from ${n(A.wgc)} to ${n(A.wNew)} rad/s: the price of the extra damping is a slower response.`,
    beta: (p, A) => r`The plant is ${n(A.betaDb)} dB too high there. The lag must pull the high frequencies down by \(\beta=${n(A.beta)}\) while leaving low frequencies alone, so \(K_v\) stays ${p.Kv}.`,
    zp: (p, A) => r`Zero a decade below the new crossover, pole \(\beta\) times lower still: both sit far below crossover, so the lag's own phase lag there is only about \(${n(Math.atan(10 * A.beta) * 180 / Math.PI - Math.atan(10) * 180 / Math.PI, 2)}^\circ\), which the \(5^\circ\) allowance covers.`,
    margC: (p, A) => r`PM \(${n(A.pmC)}^\circ\ge${p.PM}^\circ\) with \(K_v\) still ${p.Kv}: <b>both specs met.</b> The overshoot drops sharply; the response is slower because the crossover moved down.`,
  },

  steps: [
    {
      id: 'K', title: '(a) Gain for the Kv spec',
      do: p => r`\(G(s)=\dfrac{K}{s(s+${p.p1})(s+${p.p2})}\). Find the \(K\) that gives \(K_v=${p.Kv}\).`,
      formula: { name: 'Kv sets the gain', tex: r`K_v=\lim_{s\to0}[[s]]\,G(s)=\dfrac{K}{[[p_1p_2]]}`, wrong: ['p_1+p_2', 's^2', '1'] },
      fields: [F('K', r`\(K\)`, (p, A) => A.K)],
      hints: [p => r`\(K_v=\dfrac{K}{${p.p1}\cdot${p.p2}}=${p.Kv}\)`],
      working: (p, A) => Wk({
        given: r`\(G(s)=\dfrac{K}{s(s+${p.p1})(s+${p.p2})}\), \(K_v=${p.Kv}\ \text{s}^{-1}\)`,
        need: r`the gain \(K\)`,
        formulas: r`\(K_v=\lim_{s\to0}s\,G(s)=\dfrac{K}{p_1p_2}\)`,
        work: [
          r`\(K_v=\lim_{s\to0}\dfrac{sK}{s(s+${p.p1})(s+${p.p2})}=\dfrac{K}{${p.p1}\times${p.p2}}\)`,
          r`\(K=${p.Kv}\times${p.p1}\times${p.p2}=${A.K}\)`,
        ],
        therefore: r`\(K=${A.K}\) gives \(K_v=${p.Kv}\ \text{s}^{-1}\).`,
      }),
    },
    {
      id: 'corners', title: '(b) Asymptotic Bode plot',
      do: p => r`Write \(G\) in Bode form, \(G=\dfrac{${p.Kv}}{s\,(s/${p.p1}+1)(s/${p.p2}+1)}\). Give the two corner frequencies, the slope of each straight-line piece, and the height of the first asymptote at \(\omega=1\).`,
      formula: [
        { name: 'Asymptotic Bode slopes', tex: r`\begin{gathered}\text{an integrator slopes at }[[-20]]\text{ dB/dec from the start}\\\text{each real pole adds }[[-20]]\text{ dB/dec after its corner}\end{gathered}`, wrong: ['-40', '+20', '-6'] },
        { name: 'Low-frequency asymptote', tex: r`\begin{gathered}\text{first asymptote at }\omega=1:\\\big|G\big|\approx[[20\log_{10}K_v]]\ \text{dB}\end{gathered}`, wrong: [r`10\log_{10}K_v`, 'K_v', r`20\log_{10}K`] },
      ],
      derivation: r`In Bode form every factor is 1 at low frequency, so the low-frequency behaviour is just \(K_v/s\): a line at \(-20\) dB/dec that passes through \(20\log_{10}K_v\) at \(\omega=1\). A factor \((s/p+1)\) does nothing below \(\omega=p\) and looks like \(s/p\) above it.`,
      fields: [
        F('c1', 'first corner', (p, A) => A.c1, { unit: 'rad/s' }), F('c2', 'second corner', (p, A) => A.c2, { unit: 'rad/s' }),
        F('sl0', 'slopes: before', () => -20, { unit: 'dB/dec' }), F('sl1', 'between', () => -40, { unit: 'dB/dec' }), F('sl2', 'after', () => -60, { unit: 'dB/dec' }),
        F('lowDb', r`first asymptote at \(\omega=1\)`, (p, A) => A.lowDb, { unit: 'dB', tol: { abs: 0.15 } }),
      ],
      hints: ['The corners are the pole magnitudes.', 'Slopes: −20 from the integrator, then −20 more at each corner.', p => r`\(20\log_{10}${p.Kv}\)`],
      working: (p, A) => Wk({
        given: r`\(G=\dfrac{${p.Kv}}{s\,(s/${p.p1}+1)(s/${p.p2}+1)}\)`,
        need: r`the corner frequencies, the slopes, and the first asymptote at \(\omega=1\)`,
        formulas: [r`corner of \((s/c+1)\) at \(\omega=c\)`, r`integrator \(-20\) dB/dec; each pole \(-20\) more after its corner`, r`first asymptote at \(\omega=1\): \(20\log_{10}K_v\)`],
        work: [
          r`corners: \(\omega=${A.c1}\) and \(\omega=${A.c2}\) rad/s`,
          r`before \(${A.c1}\): \(-20\) dB/dec`,
          r`\(${A.c1}\) to \(${A.c2}\): \(-20-20=-40\) dB/dec`,
          r`after \(${A.c2}\): \(-40-20=-60\) dB/dec`,
          r`\(20\log_{10}${p.Kv}=20\times${n(Math.log10(p.Kv))}=${n(A.lowDb)}\) dB`,
        ],
        therefore: r`Corners at ${A.c1} and ${A.c2} rad/s, slopes \(-20,\ -40,\ -60\) dB/dec, and the first asymptote is at ${n(A.lowDb)} dB at \(\omega=1\).`,
      }),
      draws: 'Your straight-line magnitude plot is drawn.', pulse: ['mag'],
    },
    {
      id: 'wgc', title: '(b) Gain crossover ωgc',
      do: r`The true magnitude curve is now on the plot (it rounds off the corners of your straight lines, 3 dB below each corner).
        <b>Click where it crosses 0 dB</b> (the click slides along the 0 dB line). Read it like graph paper: the faint lines are 2, 3, ..., 9 in each decade.`,
      formula: { name: 'Gain crossover', tex: r`\big|G(j\omega_{gc})\big|=[[1]]\quad(=[[0]]\ \text{dB})`, wrong: ['-1', '180', r`\infty`] },
      fields: [Pt('wgc', 'Gain crossover', 'mag', (p, A) => [A.wgc, 0], { tol: { xrel: 0.1 }, compare: 'x', constrain: () => ({ y: 0 }) })],
      mistakes: [{
        when: (v, p, A) => Math.abs(Math.log(v.wgc[0] / A.wgcAsym)) < Math.log(1.06) && Math.abs(A.wgcAsym - A.wgc) > 0.1 * A.wgc,
        say: 'That is where the straight lines cross 0 dB: a good first guess. The true curve sits below them near the corners, so it crosses at a lower ω.',
      }],
      hints: [
        (p, A) => r`The straight lines cross 0 dB at \(\omega\approx${n(A.wgcAsym, 3)}\); the true curve crosses a little to the left of that.`,
        p => r`To check by calculator: \(|G(j\omega)|=\dfrac{${p.Kv}}{\omega\sqrt{1+(\omega/${p.p1})^2}\sqrt{1+(\omega/${p.p2})^2}}=1\).`,
      ],
      working: (p, A) => Wk({
        given: r`\(|G(j\omega)|=\dfrac{${p.Kv}}{\omega\sqrt{1+(\omega/${p.p1})^2}\sqrt{1+(\omega/${p.p2})^2}}\)`,
        need: r`the gain crossover \(\omega_{gc}\)`,
        formulas: r`\(|G(j\omega_{gc})|=1\ (0\text{ dB})\)`,
        work: [
          r`straight lines cross 0 dB at \(\omega\approx${n(A.wgcAsym, 3)}\); the true curve is lower near the corners`,
          r`read off the true curve: \(\omega_{gc}\approx${n(A.wgc)}\); check:`,
          ...magLines(p, A.wgc),
        ],
        therefore: r`The gain crossover is \(\omega_{gc}=${n(A.wgc)}\) rad/s.`,
      }),
      draws: 'The gain crossover is marked.', pulse: ['mag'],
    },
    {
      id: 'pm', title: '(b) Phase margin',
      do: r`<b>Read the phase at \(\omega_{gc}\) off the phase plot</b> (click the curve; the click slides up and down the line at \(\omega_{gc}\)), then the phase margin.`,
      formula: { name: 'Phase margin', tex: r`PM=[[180^\circ]]+\angle G(j[[\omega_{gc}]])`, wrong: [r`\omega_{pc}`, r`90^\circ`, r`360^\circ`] },
      derivation: p => r`\[\angle G(j\omega)=-90^\circ-\tan^{-1}\frac{\omega}{${p.p1}}-\tan^{-1}\frac{\omega}{${p.p2}}\]
        The integrator gives a flat \(-90^\circ\); each real pole adds a lag that grows from \(0^\circ\) to \(90^\circ\). PM is how far the phase still is from \(-180^\circ\) when the gain is 1.
        On the plot it is the gap between the phase curve and the \(-180^\circ\) line, measured at \(\omega_{gc}\) (notes p.55-56).`,
      fields: [
        Pt('phGc', r`\(\angle G(j\omega_{gc})\)`, 'ph', (p, A) => [A.wgc, A.phGc], { tol: { r: 2 }, compare: 'y', constrain: (p, A) => ({ x: A.wgc }) }),
        F('pm', 'PM', (p, A) => A.pm, { unit: '°', tol: { abs: 0.8 }, graph: { abs: 2.5 } }),
      ],
      hints: [(p, A) => r`\(-90^\circ-\tan^{-1}(${n(A.wgc)}/${p.p1})-\tan^{-1}(${n(A.wgc)}/${p.p2})\)`],
      working: (p, A) => Wk({
        given: r`\(\omega_{gc}=${n(A.wgc)}\) rad/s, poles at \(0,\ -${p.p1},\ -${p.p2}\)`,
        need: r`\(\angle G(j\omega_{gc})\) and the phase margin`,
        formulas: [r`\(\angle G(j\omega)=-90^\circ-\tan^{-1}\dfrac{\omega}{${p.p1}}-\tan^{-1}\dfrac{\omega}{${p.p2}}\)`, r`\(PM=180^\circ+\angle G(j\omega_{gc})\)`],
        work: [
          r`\(\tan^{-1}\dfrac{${n(A.wgc)}}{${p.p1}}=${n(lagDeg(A.wgc, p.p1))}^\circ\)`,
          r`\(\tan^{-1}\dfrac{${n(A.wgc)}}{${p.p2}}=${n(lagDeg(A.wgc, p.p2))}^\circ\)`,
          r`\(\angle G=-90^\circ-${n(lagDeg(A.wgc, p.p1))}^\circ-${n(lagDeg(A.wgc, p.p2))}^\circ=${n(A.phGc)}^\circ\)`,
          r`\(PM=180^\circ+(${n(A.phGc)}^\circ)=${n(A.pm)}^\circ\)`,
        ],
        therefore: r`The phase at \(\omega_{gc}\) is \(${n(A.phGc)}^\circ\), so the phase margin is \(${n(A.pm)}^\circ\).`,
      }),
      draws: 'The phase curve and the phase margin are drawn. The closed-loop step shows how lightly damped it is.', pulse: ['ph', 'step'],
    },
    {
      id: 'wpc', title: '(b) Phase crossover ωpc',
      do: r`<b>Click where the phase curve crosses \(-180^\circ\)</b> (the click slides along the \(-180^\circ\) line). Check it with the formula below.`,
      formula: { name: 'Phase crossover', tex: r`\angle G(j\omega_{pc})=[[-180^\circ]]`, wrong: [r`0^\circ`, r`-90^\circ`, r`-135^\circ`] },
      derivation: r`\(-90^\circ-\tan^{-1}\dfrac{\omega}{p_1}-\tan^{-1}\dfrac{\omega}{p_2}=-180^\circ\) means the two arctangents add to \(90^\circ\). Two angles add to \(90^\circ\) when their tangents multiply to 1: \(\dfrac{\omega}{p_1}\cdot\dfrac{\omega}{p_2}=1\), so \(\omega_{pc}=\sqrt{p_1p_2}\). This is the same \(\omega\) the Routh auxiliary equation gives (Day 6).`,
      fields: [Pt('wpc', 'Phase crossover', 'ph', (p, A) => [A.wpc, -180], { tol: { xrel: 0.1 }, compare: 'x', constrain: () => ({ y: -180 }) })],
      hints: [r`The two arctangents must add to \(90^\circ\).`, p => r`\(\omega_{pc}=\sqrt{${p.p1}\cdot${p.p2}}\)`],
      working: (p, A) => Wk({
        given: r`\(\angle G(j\omega)=-90^\circ-\tan^{-1}\dfrac{\omega}{${p.p1}}-\tan^{-1}\dfrac{\omega}{${p.p2}}\)`,
        need: r`the phase crossover \(\omega_{pc}\)`,
        formulas: [r`\(\angle G(j\omega_{pc})=-180^\circ\)`, r`the arctangents add to \(90^\circ\) \(\Rightarrow\) \(\omega_{pc}=\sqrt{p_1p_2}\)`],
        work: [
          r`\(\omega_{pc}=\sqrt{${p.p1}\times${p.p2}}=\sqrt{${p.p1 * p.p2}}=${n(A.wpc)}\)`,
          r`check: \(\tan^{-1}\dfrac{${n(A.wpc)}}{${p.p1}}+\tan^{-1}\dfrac{${n(A.wpc)}}{${p.p2}}\)`,
          r`\(=${n(lagDeg(A.wpc, p.p1))}^\circ+${n(lagDeg(A.wpc, p.p2))}^\circ=${n(lagDeg(A.wpc, p.p1) + lagDeg(A.wpc, p.p2))}^\circ\)`,
        ],
        therefore: r`The phase crosses \(-180^\circ\) at \(\omega_{pc}=${n(A.wpc)}\) rad/s.`,
      }),
      draws: 'The −180° crossing is marked.', pulse: ['ph'],
    },
    {
      id: 'gm', title: '(b) Gain margin',
      do: r`<b>Read the magnitude at \(\omega_{pc}\) off the magnitude plot</b> (the click slides up and down the line at \(\omega_{pc}\)), then the gain margin: how far below 0 dB it is.`,
      formula: { name: 'Gain margin', tex: r`GM=-20\log_{10}[[\big|G(j\omega_{pc})\big|]]`, wrong: [r`\big|G(j\omega_{gc})\big|`, r`\angle G(j\omega_{pc})`, 'K_v'] },
      fields: [
        Pt('magPc', r`\(|G(j\omega_{pc})|\) in dB`, 'mag', (p, A) => [A.wpc, -A.gm], { tol: { r: 1.5 }, compare: 'y', constrain: (p, A) => ({ x: A.wpc }) }),
        F('gm', 'GM', (p, A) => A.gm, { unit: 'dB', tol: { abs: 0.2 }, graph: { abs: 1.5 } }),
      ],
      mistakes: [{ when: (v, p, A) => Math.abs(v.gm + A.gm) < 1.5, say: 'The gain margin is how far the curve is <i>below</i> 0 dB: a positive number for a stable loop.' }],
      hints: [(p, A) => r`\(|G|=\dfrac{${p.Kv}}{${n(A.wpc)}\sqrt{1+(${n(A.wpc)}/${p.p1})^2}\sqrt{1+(${n(A.wpc)}/${p.p2})^2}}\)`, (p, A) => r`Check with Routh: the loop goes unstable at \(K=(p_1+p_2)p_1p_2=${(p.p1 + p.p2) * p.p1 * p.p2}\), and you are at \(K=${A.K}\).`],
      working: (p, A) => {
        const Kc = (p.p1 + p.p2) * p.p1 * p.p2;
        return Wk({
          given: r`\(\omega_{pc}=${n(A.wpc)}\) rad/s, \(K=${A.K}\)`,
          need: r`\(|G(j\omega_{pc})|\) and the gain margin`,
          formulas: [r`\(GM=-20\log_{10}|G(j\omega_{pc})|\)`, r`Routh check: \(K_{crit}=(p_1+p_2)p_1p_2\)`],
          work: [
            ...magLines(p, A.wpc),
            r`\(20\log_{10}${n(A.magPc)}=${n(-A.gm)}\) dB`,
            r`\(GM=-20\log_{10}${n(A.magPc)}=${n(A.gm)}\) dB`,
            r`Routh: \(K_{crit}=(${p.p1}+${p.p2})\times${p.p1}\times${p.p2}=${Kc}\)`,
            r`\(20\log_{10}\dfrac{${Kc}}{${A.K}}=${n(20 * Math.log10(Kc / A.K))}\) dB, the same`,
          ],
          therefore: r`\(|G(j\omega_{pc})|=${n(A.magPc)}\) (\(${n(-A.gm)}\) dB), so the gain margin is ${n(A.gm)} dB.`,
        });
      },
      draws: 'The gain margin is drawn at ωpc.', pulse: ['mag'],
    },
    {
      id: 'target', title: '(c) Phase wanted at the new crossover',
      do: p => r`A lag does not add phase. It lowers the gain so the crossover moves down to a frequency where the plant's own phase is good enough.
        What plant phase do you need there for PM \(=${p.PM}^\circ\) plus the \(5^\circ\) allowance?`,
      formula: { name: 'Lag design: phase at the new crossover', tex: r`\angle G(j\omega'_{gc})=-180^\circ+PM_{spec}+[[5^\circ]]`, wrong: [r`0^\circ`, r`45^\circ`, r`-5^\circ`] },
      derivation: r`The lag's zero and pole sit a decade or more below the new crossover, but they still leave a few degrees of phase lag there. The \(5^\circ\) allowance pays for that in advance.`,
      fields: [F('target', 'plant phase needed', (p, A) => A.target, { unit: '°', tol: { abs: 0.5 }, mod: 360 })],
      hints: [p => r`\(-180^\circ+${p.PM}^\circ+5^\circ\)`],
      working: (p, A) => Wk({
        given: r`\(PM_{spec}=${p.PM}^\circ\), allowance \(5^\circ\)`,
        need: r`the plant phase needed at the new crossover`,
        formulas: r`\(\angle G(j\omega'_{gc})=-180^\circ+PM_{spec}+5^\circ\)`,
        work: r`\(\angle G(j\omega'_{gc})=-180^\circ+${p.PM}^\circ+5^\circ=${n(A.target)}^\circ\)`,
        therefore: r`The new crossover must be where the plant phase is \(${n(A.target)}^\circ\).`,
      }),
      draws: 'The target phase line is drawn.', pulse: ['ph'],
    },
    {
      id: 'wNew', title: '(c) New gain crossover',
      do: (p, A) => r`<b>Click where the plant phase curve crosses the \(${n(A.target)}^\circ\) line</b> (the click slides along that line). That frequency becomes the new crossover.`,
      formula: { name: 'New crossover from the phase', tex: r`\tan^{-1}\dfrac{\omega}{p_1}+\tan^{-1}\dfrac{\omega}{p_2}=[[90^\circ]]-(PM_{spec}+5^\circ)`, wrong: [r`180^\circ`, r`0^\circ`, r`45^\circ`] },
      fields: [Pt('wNew', r`New crossover \(\omega'_{gc}\)`, 'ph', (p, A) => [A.wNew, A.target], { tol: { xrel: 0.1 }, compare: 'x', constrain: (p, A) => ({ y: A.target }) })],
      hints: [
        (p, A) => r`Graphically: follow the \(${n(A.target)}^\circ\) line until it meets the phase curve. By calculator: \(\tan^{-1}(\omega/${p.p1})+\tan^{-1}(\omega/${p.p2})=${n(-90 - A.target)}^\circ\).`,
        (p, A) => r`Or use \(\tan(A+B)=\dfrac{\tan A+\tan B}{1-\tan A\tan B}\): \(\dfrac{\omega/${p.p1}+\omega/${p.p2}}{1-\omega^2/${p.p1 * p.p2}}=\tan${n(-90 - A.target)}^\circ\), a quadratic in \(\omega\).`,
      ],
      working: (p, A) => {
        const ang = -90 - A.target, T = Math.tan(ang * Math.PI / 180), qa = T / (p.p1 * p.p2), qb = 1 / p.p1 + 1 / p.p2;
        const disc = qb * qb + 4 * qa * T;
        return Wk({
          given: r`plant phase needed \(${n(A.target)}^\circ\); \(\angle G=-90^\circ-\tan^{-1}\dfrac{\omega}{${p.p1}}-\tan^{-1}\dfrac{\omega}{${p.p2}}\)`,
          need: r`the new gain crossover \(\omega'_{gc}\)`,
          formulas: [
            r`\(\tan^{-1}\dfrac{\omega}{p_1}+\tan^{-1}\dfrac{\omega}{p_2}=-90^\circ-\angle G\)`,
            r`\(\tan(A+B)=\dfrac{\tan A+\tan B}{1-\tan A\tan B}\)`,
          ],
          work: [
            r`\(\tan^{-1}\dfrac{\omega}{${p.p1}}+\tan^{-1}\dfrac{\omega}{${p.p2}}\)`,
            r`\(=-90^\circ-(${n(A.target)}^\circ)=${n(ang)}^\circ\)`,
            r`\(\dfrac{\omega/${p.p1}+\omega/${p.p2}}{1-\omega^2/${p.p1 * p.p2}}=\tan ${n(ang)}^\circ=${n(T)}\)`,
            r`\(${n(qa)}\,\omega^2+${n(qb)}\,\omega-${n(T)}=0\)`,
            r`\(\omega=\dfrac{-${n(qb)}+\sqrt{${n(qb)}^2+4(${n(qa)})(${n(T)})}}{2(${n(qa)})}\)`,
            r`\(\phantom{\omega}=\dfrac{-${n(qb)}+${n(Math.sqrt(disc))}}{${n(2 * qa)}}=${n(A.wNew)}\)`,
          ],
          therefore: r`The plant phase is \(${n(A.target)}^\circ\) at \(\omega'_{gc}=${n(A.wNew)}\) rad/s: that is the new crossover.`,
        });
      },
      draws: 'The new crossover frequency is marked on both plots.', pulse: ['mag', 'ph'],
    },
    {
      id: 'beta', title: '(c) Attenuation β',
      do: r`At \(\omega'_{gc}\) the plant gain is still above 1. The lag must cut it down to exactly 1.
        <b>Read \(|G(j\omega'_{gc})|\) in dB off the magnitude plot</b> (the click slides up and down the line at \(\omega'_{gc}\)), then turn it into the ratio \(\beta\).`,
      formula: { name: 'Lag attenuation', tex: r`\beta=[[\big|G(j\omega'_{gc})\big|]]`, wrong: [r`\dfrac{1}{|G(j\omega'_{gc})|}`, 'PM_{spec}', 'K_v'] },
      derivation: r`Well above its zero and pole, the lag \(\dfrac{s/z+1}{s/p+1}\) has gain \(\dfrac{p}{z}=\dfrac{1}{\beta}\). For the compensated gain at \(\omega'_{gc}\) to be 1: \(|G|\cdot\dfrac1\beta=1\).
        <p>In dB: the lag must pull the curve down by exactly the height it has at \(\omega'_{gc}\), and \(\beta=10^{\text{dB}/20}\).</p>`,
      fields: [
        Pt('betaDb', r`\(|G(j\omega'_{gc})|\) in dB`, 'mag', (p, A) => [A.wNew, A.betaDb], { tol: { r: 1.2 }, compare: 'y', constrain: (p, A) => ({ x: A.wNew }) }),
        F('beta', r`\(\beta\)`, (p, A) => A.beta, { tol: { rel: 0.025 }, graph: { rel: 0.15 } }),
      ],
      mistakes: [{ when: (v, p, A) => Math.abs(v.beta - v.betaDb[1]) < 0.05 * Math.abs(v.betaDb[1]), say: r`\(\beta\) is a ratio, not dB: \(\beta=10^{\text{dB}/20}\).` }],
      hints: [(p, A) => r`\(|G|=\dfrac{${p.Kv}}{${n(A.wNew)}\sqrt{1+(${n(A.wNew)}/${p.p1})^2}\sqrt{1+(${n(A.wNew)}/${p.p2})^2}}\)`],
      working: (p, A) => Wk({
        given: r`\(\omega'_{gc}=${n(A.wNew)}\) rad/s`,
        need: r`\(|G(j\omega'_{gc})|\) in dB, and \(\beta\)`,
        formulas: [r`\(\beta=|G(j\omega'_{gc})|=10^{\text{dB}/20}\)`, r`(the lag cuts high frequencies by \(1/\beta\))`],
        work: [
          ...magLines(p, A.wNew),
          r`in dB: \(20\log_{10}${n(A.beta)}=${n(A.betaDb)}\) dB`,
        ],
        therefore: r`\(|G(j\omega'_{gc})|=${n(A.betaDb)}\) dB, so \(\beta=${n(A.beta)}\).`,
      }),
    },
    {
      id: 'zp', title: '(c) Lag zero and pole',
      do: r`Put the zero one decade below \(\omega'_{gc}\), then place the pole.`,
      formula: { name: 'Lag zero and pole', tex: r`z=\dfrac{\omega'_{gc}}{[[10]]},\qquad p=\dfrac{z}{[[\beta]]}`, wrong: ['2', '100', r`\alpha`] },
      fields: [F('z', r`\(z\)`, (p, A) => A.z, { unit: 'rad/s', tol: { rel: 0.025 }, graph: { rel: 0.1 } }), F('pl', r`\(p\)`, (p, A) => A.pl, { unit: 'rad/s', tol: { rel: 0.04 }, graph: { rel: 0.2 } })],
      mistakes: [{ when: (v, p, A) => Math.abs(v.pl - v.z * A.beta) < 0.15 * v.z * A.beta, say: r`A lag has its pole <i>below</i> its zero: \(p=z/\beta\), not \(z\beta\).` }],
      hints: [(p, A) => r`\(z=${n(A.wNew)}/10\), then divide by \(\beta=${n(A.beta)}\).`],
      working: (p, A) => Wk({
        given: r`\(\omega'_{gc}=${n(A.wNew)}\) rad/s, \(\beta=${n(A.beta)}\)`,
        need: r`the lag zero \(z\) and pole \(p\)`,
        formulas: r`\(z=\dfrac{\omega'_{gc}}{10}\), \(\ p=\dfrac{z}{\beta}\)`,
        work: [
          r`\(z=\dfrac{${n(A.wNew)}}{10}=${n(A.z)}\) rad/s`,
          r`\(p=\dfrac{${n(A.z)}}{${n(A.beta)}}=${n(A.pl)}\) rad/s`,
        ],
        therefore: r`\(z=${n(A.z)}\) and \(p=${n(A.pl)}\) rad/s: \(G_c(s)=\dfrac{s/${n(A.z)}+1}{s/${n(A.pl)}+1}\).`,
      }),
      draws: 'The compensated curves are drawn on both Bode plots, and the new step response beside the old.', pulse: ['mag', 'ph', 'step'],
    },
    {
      id: 'margC', title: '(d) Compensated margins',
      do: r`Find the PM and GM with the lag in place. For PM: the plant phase at \(\omega'_{gc}\) plus the small lag the compensator still adds there.
        For GM: the plant's GM plus the attenuation, less a little because the lag shifts \(\omega_{pc}\) slightly.`,
      formula: { name: 'Phase of the lag', tex: r`\angle G_c(j\omega)=\tan^{-1}\dfrac{\omega}{[[z]]}-\tan^{-1}\dfrac{\omega}{[[p]]}`, wrong: [r`\beta`, '10', 'K_v'] },
      fields: [F('pmC', 'PM', (p, A) => A.pmC, { unit: '°', tol: { abs: 0.9 }, graph: { abs: 3 } }), F('gmC', 'GM', (p, A) => A.gmC, { unit: 'dB', tol: { abs: 0.7 }, graph: { abs: 2 } })],
      hints: [
        (p, A) => r`Lag phase at \(\omega'_{gc}\): \(\tan^{-1}(10)-\tan^{-1}(10\beta)=${n(Math.atan(10) * 180 / Math.PI)}^\circ-${n(Math.atan(10 * A.beta) * 180 / Math.PI)}^\circ\). Add it to \(${p.PM + 5}^\circ\).`,
        (p, A) => r`GM \(\approx${n(A.gm)}+${n(A.betaDb)}\) dB, then a little less.`,
      ],
      working: (p, A) => {
        const lz = Math.atan(10) * 180 / Math.PI, lp = Math.atan(10 * A.beta) * 180 / Math.PI;
        return Wk({
          given: r`\(\omega'_{gc}=${n(A.wNew)}\) (plant PM there \(${p.PM + 5}^\circ\)), \(z=${n(A.z)}\), \(p=${n(A.pl)}\), \(\beta=${n(A.beta)}\); uncompensated GM \(${n(A.gm)}\) dB`,
          need: r`the compensated PM and GM`,
          formulas: [r`\(\angle G_c(j\omega)=\tan^{-1}\dfrac{\omega}{z}-\tan^{-1}\dfrac{\omega}{p}\)`, r`\(GM\approx GM_{old}+20\log_{10}\beta\), a little less`],
          work: [
            r`at \(\omega'_{gc}\): \(\dfrac{\omega}{z}=10\), \(\ \dfrac{\omega}{p}=10\beta=${n(10 * A.beta)}\)`,
            r`\(\angle G_c=\tan^{-1}10-\tan^{-1}${n(10 * A.beta)}=${n(lz)}^\circ-${n(lp)}^\circ=${n(lz - lp)}^\circ\)`,
            r`\(PM\approx${p.PM + 5}^\circ+(${n(lz - lp)}^\circ)=${n(p.PM + 5 + lz - lp)}^\circ\)`,
            r`\(GM\approx${n(A.gm)}+${n(A.betaDb)}=${n(A.gm + A.betaDb)}\) dB, a little less`,
            r`exact, at the true crossover \(${n(A.wgcC)}\) rad/s: PM \(=${n(A.pmC)}^\circ\), GM \(=${n(A.gmC)}\) dB`,
          ],
          therefore: r`PM \(=${n(A.pmC)}^\circ\ge${p.PM}^\circ\) and GM \(=${n(A.gmC)}\) dB, with \(K_v\) still ${p.Kv}: both specs met.`,
        });
      },
      draws: 'The compensated margins are marked.', pulse: ['mag', 'ph'],
    },
  ],

  plots: [
    {
      id: 'mag', title: 'Bode magnitude (dB)', h: 290, hover: 'bode-mag',
      legend: [['--b', 'your straight lines'], ['--a', 'uncompensated'], ['--c', 'with the lag']],
      draw(cv, { p, A, v, done, fin }) {
        const f = frame(cv, [1e-3, 100], [-60, 60], { logx: true, xticks: xt, xfmt: x => String(x), yticks: [-60, -40, -20, 0, 20, 40, 60], xl: 'ω (rad/s)' });
        if (!done('corners')) { note(f, 'Your corners and slopes draw the straight-line plot.'); return f; }
        line(f, W, W.map(w => asympMag(p.Kv, 1, [], [A.c1, A.c2], w)), css('--b'), 1.5, [6, 4]);
        [A.c1, A.c2].forEach(c => line(f, [c, c], [-60, 60], css('--grid'), 1, [2, 3]));
        const m = model(p, A.K);
        // The true curve: read the crossover and the margins off it, as on graph paper.
        line(f, W, W.map(w => bodeAt(m, w)[0]), css('--a'));
        if (done('wgc')) { mark(f, A.wgc, 0, 'dot', css('--a'), 5); text(f, A.wgc, 0, `ωgc ${nt(A.wgc, 3)}`, css('--a'), 6, -8); }
        if (done('gm')) { line(f, [A.wpc, A.wpc], [0, -A.gm], css('--b'), 3); text(f, A.wpc, -A.gm / 2, `GM ${nt(A.gm, 3)} dB`, css('--b'), 8, 4); }
        if (done('wNew')) line(f, [A.wNew, A.wNew], [-60, 60], css('--d'), 1, [3, 3]);
        if (done('zp')) {
          const z = fin ? A.wNew / v.dec : A.z, pl = z / (fin ? v.beta : A.beta), mc = freqModel(lagNum(A.K, z), lagDen(p, pl));
          line(f, W, W.map(w => bodeAt(mc, w)[0]), css('--c'));
          const g = margins(mc);
          if (done('margC') && g.wgc) { mark(f, g.wgc, 0, 'dot', css('--c'), 5); if (g.wpc) { line(f, [g.wpc * 1.06, g.wpc * 1.06], [0, -g.gm], css('--c'), 3); text(f, g.wpc, -g.gm, `GM ${nt(g.gm, 3)} dB`, css('--c'), 12, 18); } }
        }
        return f;
      },
    },
    {
      id: 'ph', title: 'Bode phase (deg)', h: 260, hover: 'bode-ph',
      draw(cv, { p, A, v, done, fin }) {
        const f = frame(cv, [1e-3, 100], [-270, -60], { logx: true, xticks: xt, xfmt: x => String(x), yticks: [-270, -225, -180, -135, -90], xl: 'ω (rad/s)' });
        line(f, [1e-3, 100], [-180, -180], css('--axis'), 1.2);
        if (!done('wgc')) { note(f, 'The phase curve appears once you have found the gain crossover.'); return f; }
        const m = model(p, A.K);
        line(f, W, W.map(w => bodeAt(m, w)[1]), css('--a'));
        if (done('pm')) { line(f, [A.wgc, A.wgc], [-180, -180 + A.pm], css('--a'), 3); text(f, A.wgc, -180 + A.pm, `PM ${nt(A.pm, 3)}°`, css('--a'), 6, -4); }
        if (done('wpc')) mark(f, A.wpc, -180, 'dot', css('--b'), 5);
        if (done('target')) { line(f, [1e-3, 100], [A.target, A.target], css('--d'), 1, [4, 4]); text(f, 1e-3, A.target, `need ${nt(A.target, 4)}°`, css('--d'), 6, -5); }
        if (done('wNew')) { line(f, [A.wNew, A.wNew], [-270, -60], css('--d'), 1, [3, 3]); text(f, A.wNew, -270, `ω′gc ${nt(A.wNew, 3)}`, css('--d'), 5, -6); }
        if (done('zp')) {
          const z = fin ? A.wNew / v.dec : A.z, pl = z / (fin ? v.beta : A.beta), mc = freqModel(lagNum(A.K, z), lagDen(p, pl));
          line(f, W, W.map(w => bodeAt(mc, w)[1]), css('--c'));
          const g = margins(mc);
          if (done('margC') && g.wgc) { line(f, [g.wgc * 1.07, g.wgc * 1.07], [-180, -180 + g.pm], css('--c'), 3); text(f, g.wgc, -180 + g.pm, `PM ${nt(g.pm, 3)}°`, css('--c'), 10, -14); }
        }
        return f;
      },
    },
    {
      id: 'step', title: 'Closed-loop step response', h: 200, hover: 'time',
      legend: [['--a', 'uncompensated'], ['--c', 'with the lag']],
      draw(cv, { p, A, v, done, fin }) {
        const T = Math.min(60, 22 / A.wNew * 0.6), s0 = closedStep([A.K], den(p), T);
        const ser = [{ y: s0.T.map(() => 1), col: css('--axis'), w: 1, dash: [4, 4] }];
        if (done('pm')) ser.push({ y: s0.Y, col: css('--a'), w: 1.6 });
        if (done('zp')) {
          const z = fin ? A.wNew / v.dec : A.z, pl = z / (fin ? v.beta : A.beta);
          ser.push({ y: closedStep(lagNum(A.K, z), lagDen(p, pl), T).Y, col: css('--c') });
        }
        const f = timePlot(cv, s0.T, ser, { hi: 1.6, clamp: [-1, 3] });
        if (!done('pm')) note(f, 'Appears with the phase margin.');
        return f;
      },
    },
  ],

  controls: [
    { id: 'beta', label: 'β (attenuation of the lag)', min: 1, max: (p, A) => +(3 * A.beta).toFixed(1), step: 0.01, init: (p, A) => A.beta },
    { id: 'dec', label: 'zero placed at ω′gc divided by', min: 1.5, max: 30, step: 0.5, init: 10 },
  ],
  readout: ({ p, A, v }) => {
    const z = A.wNew / v.dec, pl = z / v.beta, g = margins(freqModel(lagNum(A.K, z), lagDen(p, pl)));
    return `z = ${nt(z, 3)}   p = ${nt(pl, 3)}   β = ${nt(v.beta, 3)}\ncrossover ${g.wgc ? nt(g.wgc, 3) : 'none'} rad/s   PM ${g.pm === null ? 'n/a' : `${g.pm.toFixed(1)}°`} ${g.pm !== null && g.pm >= p.PM ? '<span class="ok">meets the spec</span>' : `<span class="bad">below ${p.PM}°</span>`}   GM ${g.gm === null ? '∞' : `${g.gm.toFixed(1)} dB`}`;
  },
  controlsNote: 'Too little β and the crossover stays too high for the phase you need. Put the zero too close to the crossover (a small divisor) and the lag\'s own phase eats the margin: that is what the 5° allowance and the one-decade rule protect against. The price of a lag is speed: the compensated response is slower.',

  remember: [
    r`Order: gain from the error spec first, then margins, then the compensator.`,
    r`\(\omega_{gc}\): \(|G|=1\). \(PM=180^\circ+\angle G(j\omega_{gc})\). \(\omega_{pc}\): \(\angle G=-180^\circ\). \(GM=-20\log_{10}|G(j\omega_{pc})|\).`,
    r`For \(\dfrac{K}{s(s+p_1)(s+p_2)}\): \(\omega_{pc}=\sqrt{p_1p_2}\), and GM agrees with the Routh limit \(K_{crit}=(p_1+p_2)p_1p_2\).`,
    r`Lag steps: (1) phase needed \(=-180^\circ+PM+5^\circ\); (2) find \(\omega'_{gc}\) where the plant has that phase; (3) \(\beta=|G(j\omega'_{gc})|\); (4) \(z=\omega'_{gc}/10\), \(p=z/\beta\).`,
    r`A lag keeps \(K_v\) (DC gain 1), buys phase margin by lowering the crossover, and costs speed.`,
  ],
};
