// ELEC 4503 practice 2.1: reflection coefficient, VSWR, return loss and reflected power for three loads, found on the Smith chart.
// Daily numbers: Finals Daily Problems, ELEC 4503 Day 5 (one complex load on 75 ohm, with mismatch loss).
import { F, W, Pt, n, nt, pick, rf, css } from '../../../playground/kit.js';
import { smithPlot, swPlot, rlLine, prLine, zChart, COOKBOOK, WHY } from '../common.js';

const r = String.raw;
const deg = x => (x * 180) / Math.PI;
const zTex = z => (Math.abs(z[1]) < 1e-9 ? `${n(z[0])}` : `${n(z[0])}${z[1] < 0 ? '-' : '+'}j${n(Math.abs(z[1]))}`);
const LET = ['A', 'B', 'C'];

function one(Z, Z0) {
  const G = rf.gammaL(Z, Z0), g = rf.cabs(G);
  return { G, g, ang: deg(rf.carg(G)), s: rf.vswr(g), rl: rf.returnLoss(g), pr: 100 * g * g, ml: rf.mismatchLoss(g), z: [Z[0] / Z0, Z[1] / Z0] };
}

function solve(p) {
  const A = { list: p.loads.map(Z => one(Z, p.Z0)) };
  A.list.forEach((x, i) => {
    const L = LET[i];
    Object.assign(A, { [`g${L}`]: x.g, [`ang${L}`]: x.ang, [`s${L}`]: x.s, [`rl${L}`]: x.rl, [`pr${L}`]: x.pr, [`ml${L}`]: x.ml, [`zr${L}`]: x.z[0], [`zi${L}`]: x.z[1] });
  });
  return A;
}

const loadTex = (p, i) => r`Z_L=${zTex(p.loads[i])}\ \Omega`;
const isReal = x => Math.abs(x.z[1]) < 1e-9;

// The sheet lines as printed, and the rules each working uses, named before they are used.
const SH = {
  gamma: r`\(Z_L=Z_0\dfrac{1+\Gamma_L}{1-\Gamma_L}\), so the chart prints \(z=Z/Z_0\) (sheet §3)`,
  vswr: r`\(S=\dfrac{1+|\Gamma_L|}{1-|\Gamma_L|},\qquad |\Gamma_L|=\dfrac{S-1}{S+1}\) (sheet §3)`,
  s11: r`\(|\Gamma|^2=10^{S_{11}(\text{dB})/10}\) (sheet §1)`,
  power: r`\(P_{\text{refl}}=|\Gamma|^2P_{\text{inc}}\) (sheet §3)`,
  loss: r`\(\text{mismatch loss}=-10\log_{10}(1-|\Gamma|^2)\) (sheet §3)`,
};
// Return loss from the sheet's S11 line.
const rlWork = g => [r`take \(10\log_{10}\) of the sheet line: \(S_{11}(\text{dB})=10\log_{10}|\Gamma|^2\)`,
  r`log rule \(\log_{10}x^2=2\log_{10}x\): \(\ S_{11}(\text{dB})=20\log_{10}|\Gamma|\)`,
  r`return loss is that figure as a positive number: \(\text{RL}=-S_{11}(\text{dB})=-20\log_{10}|\Gamma|\)`,
  rlLine(g)];
const prWork = g => [r`divide by \(P_{\text{inc}}\): \(\dfrac{P_{\text{refl}}}{P_{\text{inc}}}=|\Gamma|^2\)`, prLine(g)];

// The cookbook run backwards for one load: plot it, compass circle through it, S on the right, |Gamma| = radius, angle.
const plotLines = (p, i, x) => [r`Step 1 (the chart): \(r=\dfrac{R_L}{Z_0}=\dfrac{${n(p.loads[i][0])}}{${p.Z0}}=${n(x.z[0])}\), \(\ x=\dfrac{X_L}{Z_0}=\dfrac{${n(p.loads[i][1])}}{${p.Z0}}=${n(x.z[1])}\)`,
  isReal(x) ? r`\(x=0\): the point is on the horizontal axis, at \(r=${n(x.z[0])}\)` : r`the point is where the \(r=${n(x.z[0])}\) circle meets the \(x=${n(x.z[1])}\) arc (${x.z[1] > 0 ? 'top' : 'bottom'} half)`];
const circleLines = x => [r`Step 2 (VSWR circle): compass on the centre, opened to the load; draw the circle`,
  r`it crosses the right-hand axis at \(r${isReal(x) ? '=' : r`\approx`}${n(x.s, isReal(x) ? 4 : 3)}\): that \(r\) is \(S\)`];
const gammaLines = x => {
  const out = [r`\(|\Gamma_L|\) is the circle's radius: \(\dfrac{S-1}{S+1}=\dfrac{${n(x.s)}-1}{${n(x.s)}+1}=${n(x.g)}\) (the ruler gives the same, rim \(=1\))`];
  if (isReal(x)) {
    out.push(x.z[0] >= 1
      ? r`the load is on the right half of the axis (\(r>1\)): \(\Gamma_L\) is positive real, angle \(0^\circ\)`
      : r`the load is on the left half of the axis (\(r\lt1\)): \(\Gamma_L\) is negative real, angle \(180^\circ\)`);
  } else {
    const N = [x.z[0] - 1, x.z[1]], D = [x.z[0] + 1, x.z[1]];
    out.push(r`protractor at the centre, from the right-hand axis to the load: \(\angle\Gamma_L\approx${n(x.ang, 3)}^\circ\)`,
      r`check (the sheet line \(\div Z_0\)): \(\Gamma_L=\dfrac{z_L-1}{z_L+1}=\dfrac{${zTex(N)}}{${zTex(D)}}\)`,
      r`\(=${n(x.g)}\angle${n(x.ang)}^\circ\)`);
  }
  return out;
};

export default {
  id: 'p2_1',
  title: 'Reflection coefficient and VSWR',
  source: 'Practice §2 Prob 1 · daily numbers: Day 5',
  tagline: 'A load that is not Z0 sends part of the wave back. One complex number, Γ, says how much and with what phase: on the Smith chart it is simply where the load sits.',
  params: {
    pdfLabel: 'Practice numbers',
    pdf: { Z0: 50, loads: [[100, 0], [30, 0], [50, 50]] },
    variants: { daily: { label: 'Daily numbers', p: { Z0: 75, loads: [[25, 50]], ml: true } } },
    remix: rng => {
      const Z0 = pick(rng, [50, 75]);
      const hi = Z0 * pick(rng, [1.5, 2, 2.5, 3, 4]), lo = Z0 * pick(rng, [0.2, 0.3, 0.4, 0.5, 0.6]);
      const cx = [Z0 * pick(rng, [0.4, 0.6, 1, 1.4, 2]), Z0 * pick(rng, [-1.2, -0.8, -0.5, 0.5, 0.8, 1.2])].map(x => Math.round(x));
      return rng() < 0.6 ? { Z0, loads: [[hi, 0], [lo, 0], cx] } : { Z0, loads: [cx], ml: true };
    },
  },
  key: { gA: 0.3333, angA: 0, sA: 2, rlA: 9.54, prA: 11.1, gB: 0.25, angB: 180, sB: 1.667, rlB: 12.04, prB: 6.25, gC: 0.4472, angC: 63.43, sC: 2.618, rlC: 6.99, prC: 20 },
  keys: { daily: { gA: 0.6325, angA: 108.4, sA: 4.44, rlA: 3.98, prA: 40.0, mlA: 2.22 } },
  solve,

  problem: p => (p.loads.length > 1
    ? r`<p>A ${p.Z0} Ω line is terminated in turn by (a) \(${loadTex(p, 0)}\), (b) \(${loadTex(p, 1)}\) and (c) \(${loadTex(p, 2)}\).
      For each load find the reflection coefficient \(\Gamma_L\) (magnitude and angle), the VSWR, the return loss and the percentage of the incident power that is reflected.</p>`
    : r`<p>A ${p.Z0} Ω line feeds a load \(${loadTex(p, 0)}\). Find \(\Gamma_L\) (magnitude and angle), the VSWR, the return loss, the fraction of the incident power reflected${p.ml ? ' and the mismatch loss' : ''}.</p>`)
    + `<details class="howto"><summary>How to read the Smith chart (pictures)</summary>
      <img src="/library/elec4503/img/smith_normalize.png" alt="What Z0 is, and how a load is normalized onto the Smith chart" style="width:100%;margin-top:8px;border-radius:8px">
      <img src="/library/elec4503/img/smith_chart_how_to.png" alt="Reading a real and a complex load off the Smith chart in five coloured steps" style="width:100%;margin-top:8px;border-radius:8px">
      <img src="/library/elec4503/img/smith_angle.png" alt="Why a negative reflection coefficient is an angle of 180 degrees" style="width:100%;margin-top:8px;border-radius:8px">
      <p class="note">Tip: open a picture in a new tab to see it full size.</p></details>`,

  intro: r`An antenna, an amplifier input or a cable end is a load \(Z_L\) at the end of a line of impedance \(Z_0\). If \(Z_L\ne Z_0\) part of the
    incident wave comes back. \(\Gamma_L\) is that echo as a complex number: its size is how much voltage returns, its angle where the standing wave peaks.
    On the Smith chart you never divide complex numbers for it: plot \(z_L=Z_L/Z_0\), and \(\Gamma_L\) is where the point is (distance and direction from the centre).
    VSWR, return loss and reflected power are all just \(|\Gamma_L|\) said three ways: the first is what a slotted line measures, the second what a network analyser shows, the third what the transmitter feels.`,
  insights: {
    zA: (p, A) => r`\(z_L=${zTex(A.list[0].z)}\): ${isReal(A.list[0]) ? r`a pure resistance sits on the horizontal axis, ${A.list[0].z[0] > 1 ? 'right' : 'left'} of the centre because it is ${A.list[0].z[0] > 1 ? 'above' : 'below'} \(Z_0\).` : r`a reactive load is off the axis, ${A.list[0].z[1] > 0 ? 'in the top half (inductive)' : 'in the bottom half (capacitive)'}.`} The centre would be a perfect match.`,
    sA: (p, A) => r`VSWR ${nt(A.sA, 4)}: the voltage swings between \(1\pm|\Gamma|\) of the incident wave along the line. Most RF specs want VSWR under 2; ${A.sA <= 2.0001 ? 'this load just meets it.' : 'this load needs a matching network.'}`,
    gA: (p, A) => r`\(|\Gamma|=${nt(A.gA, 4)}\) at \(${nt(A.angA, 4)}^\circ\). ${!isReal(A.list[0]) ? 'A complex angle means the load is reactive: the voltage peak is not at the load but some way down the line.' : A.angA > 90 || A.angA < -90 ? r`The angle is \(180^\circ\): a load below \(Z_0\) pulls the voltage down at the load, so a minimum sits there.` : r`The angle is \(0^\circ\): a load above \(Z_0\) piles up voltage at the load, so a maximum sits there.`}`,
    rlA: (p, A) => r`Return loss ${nt(A.rlA, 4)} dB: the echo is that many dB below the incident wave. Bigger is better; 10 dB (VSWR ≈ 1.9) is a common pass mark.`,
    prA: (p, A) => r`${nt(A.prA, 3)} % of the incident power is reflected, so ${nt(100 - A.prA, 3)} % reaches the load. Power goes as \(|\Gamma|^2\): halving \(|\Gamma|\) cuts the reflected power by four.`,
    mlA: (p, A) => r`Mismatch loss ${nt(A.mlA, 3)} dB is the delivered power expressed as a loss: \(10\log_{10}\) of the ${nt(100 - A.prA, 3)} % that gets through. It is what a link budget subtracts for this load; a matching network would win it back.`,
    B: (p, A) => r`\(Z_L\lt Z_0\) sits left of the centre, so \(\Gamma\) is at \(180^\circ\); its circle crosses the right-hand axis at VSWR ${nt(A.sB, 4)}. A smaller circle than (a): only ${nt(A.prB, 3)} % of the power comes back.`,
    zC: (p, A) => r`\(z_L=${zTex(A.list[2].z)}\): on the Smith chart a load is a point; its distance from the centre is \(|\Gamma|\), its angle is \(\angle\Gamma\). The centre is the matched load.`,
    C: (p, A) => r`A reactive part puts \(\Gamma\) off the real axis at \(${nt(A.angC, 4)}^\circ\). The VSWR (${nt(A.sC, 4)}) only cares about the distance from the centre, so the three loads rank by their circles: (c) is the worst match here.`,
  },

  steps: [
    {
      id: 'zA', title: p => (p.loads.length > 1 ? '(a) Plot the load' : 'Plot the load'),
      do: p => r`What is the normalized load \(z_L=r+jx\) for \(${loadTex(p, 0)}\) on the ${p.Z0} Ω line? Mark it on the Smith chart.`,
      formula: { sheet: 'tl.gamma', near: ['tl.y', 'tl.zext', 'tl.vswr'] },
      derivation: WHY.chart,
      fields: [F('zrA', r`\(r\)`, (p, A) => A.zrA), F('ziA', r`\(x\)`, (p, A) => A.ziA),
        Pt('pA', r`\(z_L\) on the chart`, 'smith', (p, A) => A.list[0].G, { tol: { r: 0.04 } })],
      mistakes: [{ when: (v, p) => Math.abs(v.zrA - p.loads[0][0]) < 0.5, say: (v, p) => r`Normalize: divide by \(Z_0=${p.Z0}\ \Omega\). The chart is printed in \(z=Z/Z_0\).` },
        { when: (v, p, A) => Array.isArray(v.pA) && Math.abs(v.pA[0] - A.list[0].G[0]) < 0.06 && Math.abs(v.pA[1] + A.list[0].G[1]) < 0.06 && Math.abs(A.list[0].G[1]) > 0.06, say: 'Wrong half: +x arcs are in the top half of the chart, −x arcs in the bottom half.' }],
      hints: [p => r`The second form of the \(\Gamma_L\) line shows what the chart is drawn in: \(Z_L/Z_0\). Divide both parts of \(Z_L\) by \(Z_0\), then find where that \(r\) circle meets that \(x\) arc${Math.abs(p.loads[0][1]) < 1e-9 ? ' (x = 0 is the horizontal axis)' : ''}.`],
      working: (p, A) => W({
        given: r`\(Z_0=${p.Z0}\ \Omega\), \(${loadTex(p, 0)}\)`,
        need: r`\(z_L=r+jx\), and its point on the chart`,
        formulas: SH.gamma,
        work: plotLines(p, 0, A.list[0]),
        therefore: r`\(z_L=${zTex(A.list[0].z)}\), marked on the chart. That point is \(\Gamma_L\).`,
      }),
      draws: 'The load is on the Smith chart.', pulse: ['smith'],
    },
    {
      id: 'sA', title: 'VSWR circle',
      do: r`Draw the load's VSWR circle. Where does it cross the right-hand axis, and what is the VSWR?`,
      formula: { sheet: 'tl.vswr', near: ['tl.vmax', 'tl.zext', 'tl.loss'] },
      derivation: WHY.circle,
      fields: [Pt('pSA', 'right-hand crossing', 'smith', (p, A) => [A.gA, 0], { tol: { r: 0.03 }, compare: 'x', constrain: () => ({ y: 0 }) }),
        F('sA', r`\(S\)`, (p, A) => A.sA, { graph: { rel: 0.05 } })],
      mistakes: [{ when: v => Array.isArray(v.pSA) && v.pSA[0] < 0, say: r`That is the left crossing, \(r=1/S\). The VSWR is read where the circle crosses on the right.` },
        { when: (v, p, A) => Math.abs(v.sA - 1 / A.sA) < 0.02, say: 'VSWR is at least 1: that is the r at the left crossing (1/S).' }],
      hints: [r`Compass point on the centre, pencil on the load. Read the printed \(r\) where the circle crosses the right-hand axis: the VSWR line says what that number is.`],
      working: (p, A) => W({
        given: r`\(z_L=${zTex(A.list[0].z)}\) on the chart`,
        need: r`the VSWR circle, and \(S\)`,
        formulas: r`\(S=\dfrac{V_{\max}}{V_{\min}}=\dfrac{1+|\Gamma_L|}{1-|\Gamma_L|}\) (sheet §3)`,
        work: circleLines(A.list[0]),
        therefore: r`\(S=${n(A.sA)}\).`,
      }),
      draws: 'Its constant-VSWR circle and the standing wave are drawn.', pulse: ['smith', 'sw'],
    },
    {
      id: 'gA', title: 'Reflection coefficient',
      do: r`Find \(\Gamma_L\): its magnitude and its angle in degrees.`,
      formula: { sheet: 'tl.vswr', near: ['tl.vz', 'tl.vmax', 'tl.zext'] },
      fields: [F('gA', r`\(|\Gamma_L|\)`, (p, A) => A.gA, { graph: { rel: 0.04 } }), F('angA', r`\(\angle\Gamma_L\)`, (p, A) => A.angA, { unit: '°', mod: 360, tol: { abs: 0.3 }, graph: { abs: 2 } })],
      mistakes: [{ when: (v, p, A) => Math.abs(v.gA - A.sA) < 0.02 * A.sA, say: r`That is \(S\). \(|\Gamma|\) is the circle's radius, below 1: \((S-1)/(S+1)\).` }],
      hints: [r`The chart is the \(\Gamma\)-plane: the circle's radius is \(|\Gamma_L|\) (second form of the VSWR line, or the ruler with the rim \(=1\)); the angle is the direction of the load from the centre, from the right-hand axis.`],
      working: (p, A) => W({
        given: r`the load's point and its circle through \(r=S=${n(A.sA)}\)`,
        need: r`\(|\Gamma_L|\) and \(\angle\Gamma_L\)`,
        formulas: [SH.vswr, r`\(\Gamma_L=|\Gamma_L|e^{j\phi_L}\) (sheet §3): the point's distance and direction from the centre`],
        work: gammaLines(A.list[0]),
        therefore: r`\(\Gamma_L=${n(A.gA)}\angle${n(A.angA)}^\circ\).`,
      }),
      draws: 'The radius to the load is drawn.', pulse: ['smith'],
    },
    {
      id: 'rlA', title: 'Return loss',
      do: r`Find the return loss in dB.`,
      formula: { sheet: 'c.s11', near: ['c.db', 'tl.loss', 'c.dbm'] },
      fields: [F('rlA', 'RL', (p, A) => A.rlA, { unit: 'dB', graph: { abs: 0.3 } })],
      mistakes: [{ when: (v, p, A) => Math.abs(v.rlA - A.rlA / 2) < 0.03 * A.rlA, say: r`\(\Gamma\) is a voltage ratio: use \(20\log_{10}\), not \(10\log_{10}\).` }, { when: (v, p, A) => Math.abs(v.rlA + A.rlA) < 0.03 * A.rlA, say: 'Return loss is quoted as a positive number of dB: the minus sign in the formula takes care of it.' }],
      hints: [r`Solve the \(S_{11}\) line for \(S_{11}(\text{dB})\) with your \(|\Gamma_L|\). Return loss is that number of dB, quoted positive.`],
      working: (p, A) => W({
        given: r`\(|\Gamma_L|=${n(A.gA)}\)`,
        need: r`the return loss in dB`,
        formulas: SH.s11,
        work: rlWork(A.gA),
        therefore: r`\(\text{RL}=${n(A.rlA)}\) dB.`,
      }),
    },
    {
      id: 'prA', title: 'Reflected power',
      do: r`What percentage of the incident power is reflected?`,
      formula: { sheet: 'tl.power', near: ['tl.vmax', 'tl.loss', 'tl.vz'] },
      fields: [F('prA', r`\(P_{\text{ref}}/P_{\text{inc}}\)`, (p, A) => A.prA, { unit: '%', graph: { rel: 0.06 } })],
      mistakes: [{ when: (v, p, A) => Math.abs(v.prA - 100 * A.gA) < 0.5, say: r`Power goes as the square: \(|\Gamma|^2\), not \(|\Gamma|\).` }],
      hints: [r`The power line gives \(P_{\text{refl}}\) in terms of \(P_{\text{inc}}\): divide, then write it as a percent.`],
      working: (p, A) => W({
        given: r`\(|\Gamma_L|=${n(A.gA)}\)`,
        need: r`\(P_{\text{ref}}/P_{\text{inc}}\) as a percentage`,
        formulas: SH.power,
        work: prWork(A.gA),
        therefore: r`${n(A.prA, 3)} % of the incident power is reflected.`,
      }),
    },
    {
      id: 'mlA', title: 'Mismatch loss', when: p => !!p.ml,
      do: r`Find the mismatch loss in dB.`,
      formula: { sheet: 'tl.loss', near: ['c.db', 'tl.power', 'c.s11'] },
      fields: [F('mlA', 'ML', (p, A) => A.mlA, { unit: 'dB', graph: { abs: 0.15 } })],
      mistakes: [{ when: (v, p, A) => Math.abs(v.mlA - A.rlA) < 0.03 * A.rlA, say: 'That is the return loss (the echo). Mismatch loss is about the power that gets through: 1 − |Γ|².' }],
      hints: [r`The mismatch-loss line with your \(|\Gamma_L|\).`],
      working: (p, A) => W({
        given: r`\(|\Gamma_L|=${n(A.gA)}\)`,
        need: r`the mismatch loss in dB`,
        formulas: SH.loss,
        work: [r`\(|\Gamma_L|^2=${n(A.gA)}^2=${n(A.gA * A.gA, 4)}\)`,
          r`\(1-|\Gamma_L|^2=1-${n(A.gA * A.gA, 4)}=${n(1 - A.gA * A.gA, 4)}\) (the fraction delivered)`,
          r`\(\text{ML}=-10\log_{10}(${n(1 - A.gA * A.gA, 4)})=${n(A.mlA)}\) dB`],
        therefore: r`\(\text{ML}=${n(A.mlA)}\) dB.`,
      }),
    },
    {
      id: 'B', title: '(b) The second load', when: p => p.loads.length > 1,
      do: p => r`Now \(${loadTex(p, 1)}\): mark it on the chart, and find \(\Gamma_L\), the VSWR, the return loss and the reflected power.`,
      formula: [{ sheet: 'tl.gamma', near: ['tl.vz', 'tl.y', 'tl.zext'] }, { sheet: 'tl.vswr', near: ['tl.vmax', 'tl.zext', 'tl.loss'] },
        { sheet: 'c.s11', near: ['c.db', 'tl.loss', 'c.dbm'] }],
      fields: [
        Pt('pB', r`\(z_L\) on the chart`, 'smith', (p, A) => A.list[1].G, { tol: { r: 0.04 } }),
        F('sB', r`\(S\)`, (p, A) => A.sB, { graph: { rel: 0.05 } }), F('gB', r`\(|\Gamma_L|\)`, (p, A) => A.gB, { graph: { rel: 0.04 } }),
        F('angB', r`\(\angle\Gamma_L\)`, (p, A) => A.angB, { unit: '°', mod: 360, tol: { abs: 0.3 }, graph: { abs: 2 } }),
        F('rlB', 'RL', (p, A) => A.rlB, { unit: 'dB', graph: { abs: 0.3 } }), F('prB', 'reflected', (p, A) => A.prB, { unit: '%', graph: { rel: 0.06 } }),
      ],
      mistakes: [{ when: (v, p, A) => Math.abs(v.angB) < 1 && A.list[1].G[0] < 0, say: r`The load is left of the centre: \(\Gamma\) points left, which is \(180^\circ\) from the right-hand axis.` },
        { when: (v, p, A) => Math.abs(v.sB - A.list[1].z[0]) < 0.02 && A.list[1].z[0] < 1, say: r`That is the \(r\) of the load itself, on the left of the centre. \(S\) is where its circle crosses the right-hand axis.` }],
      hints: [r`Same cookbook as (a): plot \(z_L\), compass circle through it, read \(S\) on the right, \(|\Gamma|\) is the radius, the angle is the load's direction from the centre. Then the \(S_{11}\) and power lines.`],
      working: (p, A) => W({
        given: r`\(Z_0=${p.Z0}\ \Omega\), \(${loadTex(p, 1)}\)`,
        need: r`\(\Gamma_L\), \(S\), RL and the reflected power`,
        formulas: [SH.gamma, SH.vswr, SH.s11, SH.power],
        work: [...plotLines(p, 1, A.list[1]), ...circleLines(A.list[1]), ...gammaLines(A.list[1]), ...rlWork(A.gB), ...prWork(A.gB)],
        therefore: r`\(\Gamma_L=${n(A.gB)}\angle${n(A.angB)}^\circ\), \(S=${n(A.sB)}\), RL \(=${n(A.rlB)}\) dB, ${n(A.prB, 3)} % reflected.`,
      }),
      draws: 'The second load and its circle are on the chart.', pulse: ['smith'],
    },
    {
      id: 'zC', title: '(c) Plot the load on the Smith chart', when: p => p.loads.length > 2,
      do: p => r`What is the normalized load \(z_L=r+jx\) for \(${loadTex(p, 2)}\) on the ${p.Z0} Ω line? Mark it on the Smith chart.`,
      formula: { sheet: 'tl.gamma', near: ['tl.y', 'tl.zext', 'tl.vswr'] },
      derivation: WHY.chart,
      fields: [F('zr', r`\(r\)`, (p, A) => A.list[2].z[0]), F('zi', r`\(x\)`, (p, A) => A.list[2].z[1]),
        Pt('pC', r`\(z_L\) on the chart`, 'smith', (p, A) => A.list[2].G, { tol: { r: 0.04 } })],
      mistakes: [{ when: (v, p, A) => Array.isArray(v.pC) && Math.abs(v.pC[0] - A.list[2].G[0]) < 0.06 && Math.abs(v.pC[1] + A.list[2].G[1]) < 0.06, say: 'Wrong half: +x arcs are in the top half of the chart, −x arcs in the bottom half.' }],
      hints: [r`The second form of the \(\Gamma_L\) line shows what the chart is drawn in: \(Z_L/Z_0\). Divide both parts of \(Z_L\) by \(Z_0\). On the chart the \(r=1\) circle passes through the centre; \(+jx\) arcs are in the top half.`],
      working: (p, A) => W({
        given: r`\(Z_0=${p.Z0}\ \Omega\), \(${loadTex(p, 2)}\)`,
        need: r`\(z_L=r+jx\), and its point on the chart`,
        formulas: SH.gamma,
        work: plotLines(p, 2, A.list[2]),
        therefore: r`\(z_L=${zTex(A.list[2].z)}\), marked on the chart. That point is \(\Gamma_L\).`,
      }),
      draws: 'The third load is on the chart.', pulse: ['smith'],
    },
    {
      id: 'C', title: '(c) The third load', when: p => p.loads.length > 2,
      do: r`Draw its VSWR circle and mark where it crosses the right-hand axis. Find \(\Gamma_L\), the VSWR, the return loss and the reflected power.`,
      formula: [{ sheet: 'tl.vswr', near: ['tl.vmax', 'tl.zext', 'tl.loss'] }, { sheet: 'c.s11', near: ['c.db', 'tl.loss', 'c.dbm'] }],
      derivation: WHY.circle,
      fields: [
        Pt('pSC', 'right-hand crossing', 'smith', (p, A) => [A.gC, 0], { tol: { r: 0.03 }, compare: 'x', constrain: () => ({ y: 0 }) }),
        F('sC', r`\(S\)`, (p, A) => A.sC, { graph: { rel: 0.05 } }), F('gC', r`\(|\Gamma_L|\)`, (p, A) => A.gC, { graph: { rel: 0.04 } }),
        F('angC', r`\(\angle\Gamma_L\)`, (p, A) => A.angC, { unit: '°', mod: 360, tol: { abs: 0.3 }, graph: { abs: 2 } }),
        F('rlC', 'RL', (p, A) => A.rlC, { unit: 'dB', graph: { abs: 0.3 } }), F('prC', 'reflected', (p, A) => A.prC, { unit: '%', graph: { rel: 0.06 } }),
      ],
      mistakes: [{ when: v => Array.isArray(v.pSC) && v.pSC[0] < 0, say: r`That is the left crossing, \(r=1/S\). The VSWR is read where the circle crosses on the right.` }],
      hints: [r`Compass on the centre through the load: \(S\) is the printed \(r\) where it crosses on the right, \(|\Gamma|\) the radius (rim \(=1\)), the angle the load's direction from the centre (protractor). Then the same sheet lines as for (a).`],
      working: (p, A) => W({
        given: r`\(z_L=${zTex(A.list[2].z)}\) (the point you plotted)`,
        need: r`\(\Gamma_L\), \(S\), RL and the reflected power`,
        formulas: [SH.vswr, SH.s11, SH.power],
        work: [...circleLines(A.list[2]), ...gammaLines(A.list[2]), ...rlWork(A.gC), ...prWork(A.gC)],
        therefore: r`\(\Gamma_L=${n(A.gC)}\angle${n(A.angC)}^\circ\), \(S=${n(A.sC)}\), RL \(=${n(A.rlC)}\) dB, ${n(A.prC, 3)} % reflected.`,
      }),
      draws: 'Its circle and standing wave are drawn.', pulse: ['smith', 'sw'],
    },
  ],

  plots: [
    {
      id: 'smith', title: 'Smith chart: each load is a point', h: 560, hover: 'gamma', measure: true, z0: ({ p }) => p.Z0,
      legend: [['--a', 'loads found'], ['--d', 'constant-VSWR circle']],
      draw(cv, { p, A, v, done, fin }) {
        const multi = p.loads.length > 1;
        const found = [done('zA'), done('B'), done('zC')], circ = [done('sA'), done('B'), done('C')], dir = [done('gA'), done('B'), done('C')];
        const o = { circles: [], points: [], rays: [] };
        A.list.forEach((x, i) => {
          if (circ[i]) o.circles.push(x.g);
          if (dir[i] && !isReal(x)) o.rays.push({ g: x.G });
          if (found[i]) o.points.push({ g: x.G, label: `${multi ? `(${'abc'[i]}) ` : ''}z = ${zChart(x.z)}`, below: !(isReal(x) && i === 0) });
        });
        if (fin) { const x = one([v.R, v.X], p.Z0); o.points.push({ g: x.G, label: 'slider', col: css('--b') }); o.circles.push(x.g); }
        return smithPlot(cv, o);
      },
    },
    {
      id: 'sw', title: '|V| along the line (incident wave = 1)', h: 210, hover: 'xy',
      legend: [['--a', '|V|'], ['--c', '|I|·Z0']],
      draw(cv, { p, A, v, done, fin }) {
        const which = done('C') ? 2 : 0, ok = done('sA');
        const G = fin ? one([v.R, v.X], p.Z0).G : ok ? A.list[which].G : [0, 0];
        return swPlot(cv, G, {
          V0: 1, lam: 1, dmax: 1, unit: 'λ',
          note: ok || fin ? '' : 'Find the VSWR to see the standing wave (flat = matched).',
          caption: fin ? 'the slider load' : ok ? `${p.loads.length > 1 ? `load (${'abc'[which]}): ` : ''}|V| between ${nt(1 - A.list[which].g, 3)} and ${nt(1 + A.list[which].g, 3)}` : '',
        });
      },
    },
  ],

  controls: [
    { id: 'R', label: 'R_L (Ω)', min: 0, max: 300, step: 1, init: p => p.loads[0][0], after: 'prA' },
    { id: 'X', label: 'X_L (Ω)', min: -200, max: 200, step: 1, init: p => p.loads[0][1], after: 'prA' },
  ],
  readout: ({ p, v, done }) => {
    if (!done('prA')) return 'Sliders unlock when the first load is done.';
    const x = one([v.R, v.X], p.Z0);
    return `Z_L = ${nt(v.R, 4)} ${v.X < 0 ? '−' : '+'} j${nt(Math.abs(v.X), 4)} Ω on ${p.Z0} Ω\n|Γ| = ${nt(x.g, 3)} ∠ ${nt(x.ang, 4)}°   VSWR = ${x.g < 0.9999 ? nt(x.s, 4) : '∞'}\nRL = ${nt(x.rl, 3)} dB   reflected ${nt(x.pr, 3)} %   ML = ${nt(x.ml, 3)} dB`;
  },
  controlsNote: 'Slide R to Z0 with X = 0: Γ goes to zero and the VSWR to 1. Any pure reactance (R = 0) gives |Γ| = 1: everything comes back.',

  remember: [
    ...COOKBOOK,
    r`\(Z_L>Z_0\) real sits right of the centre (\(\angle\Gamma=0^\circ\)), \(Z_L\lt Z_0\) real left of it (\(180^\circ\)).`,
    r`RL \(=-20\log|\Gamma|\); reflected power \(|\Gamma|^2\); ML \(=-10\log(1-|\Gamma|^2)\).`,
  ],
};
