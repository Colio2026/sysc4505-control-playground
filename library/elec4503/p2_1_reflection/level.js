// ELEC 4503 practice 2.1: reflection coefficient, VSWR, return loss and reflected power for three loads.
// Daily numbers: Finals Daily Problems, ELEC 4503 Day 5 (one complex load on 75 ohm, with mismatch loss).
import { F, W, Pt, n, nt, pick, rf, css } from '../../../playground/kit.js';
import { smithPlot, swPlot, gammaLines, sLine, rlLine, prLine } from '../common.js';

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
    Object.assign(A, { [`g${L}`]: x.g, [`ang${L}`]: x.ang, [`s${L}`]: x.s, [`rl${L}`]: x.rl, [`pr${L}`]: x.pr, [`ml${L}`]: x.ml });
  });
  return A;
}

const loadTex = (p, i) => r`Z_L=${zTex(p.loads[i])}\ \Omega`;

// The sheet lines as printed, and the rules each working uses, named before they are used.
const SH = {
  gamma: r`\(\Gamma_L=\dfrac{Z_L-Z_0}{Z_L+Z_0}=|\Gamma_L|e^{j\phi_L}\) (sheet §3)`,
  vswr: r`\(S=\dfrac{V_{\max}}{V_{\min}}=\dfrac{1+|\Gamma_L|}{1-|\Gamma_L|}\) (sheet §3)`,
  s11: r`\(|\Gamma|^2=10^{S_{11}(\text{dB})/10}\) (sheet §1)`,
  power: r`\(P_{\text{refl}}=|\Gamma|^2P_{\text{inc}}\) (sheet §3)`,
  loss: r`\(\text{mismatch loss}=-10\log_{10}(1-|\Gamma|^2)\) (sheet §3)`,
};
const RULE_REAL = r`rule: a positive real number has angle \(0^\circ\), a negative one \(180^\circ\)`;
const RULES_CX = [r`rule (Pythagoras): \(|a+jb|=\sqrt{a^2+b^2}\), angle \(\tan^{-1}(b/a)\) (\(+180^\circ\) if \(a\lt0\))`,
  r`rule: \(\left|\dfrac{N}{D}\right|=\dfrac{|N|}{|D|}\), \(\ \angle\dfrac{N}{D}=\angle N-\angle D\) (\(\pm360^\circ\) is the same angle)`];
// gammaLines from common.js with the rules put in front of the lines that use them.
const gLines = (Z, Z0) => { const g = gammaLines(Z, Z0); return [g[0], ...(Math.abs(Z[1]) < 1e-9 ? [RULE_REAL] : RULES_CX), ...g.slice(1)]; };
// Return loss from the sheet's S11 line.
const rlWork = g => [r`take \(10\log_{10}\) of the sheet line: \(S_{11}(\text{dB})=10\log_{10}|\Gamma|^2\)`,
  r`log rule \(\log_{10}x^2=2\log_{10}x\): \(\ S_{11}(\text{dB})=20\log_{10}|\Gamma|\)`,
  r`return loss is that figure as a positive number: \(\text{RL}=-S_{11}(\text{dB})=-20\log_{10}|\Gamma|\)`,
  rlLine(g)];
const prWork = g => [r`divide by \(P_{\text{inc}}\): \(\dfrac{P_{\text{refl}}}{P_{\text{inc}}}=|\Gamma|^2\)`, prLine(g)];

export default {
  id: 'p2_1',
  title: 'Reflection coefficient and VSWR',
  source: 'Practice §2 Prob 1 · daily numbers: Day 5',
  tagline: 'A load that is not Z0 sends part of the wave back. One complex number, Γ, says how much and with what phase; everything else follows from its magnitude.',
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
    VSWR, return loss and reflected power are all just \(|\Gamma_L|\) said three ways: the first is what a slotted line measures, the second what a network analyser shows, the third what the transmitter feels.`,
  insights: {
    gA: (p, A) => r`\(|\Gamma|=${nt(A.gA, 4)}\) at \(${nt(A.angA, 4)}^\circ\). ${Math.abs(A.list[0].z[1]) > 1e-9 ? 'A complex angle means the load is reactive: the voltage peak is not at the load but some way down the line.' : A.angA > 90 || A.angA < -90 ? r`The angle is \(180^\circ\): a load below \(Z_0\) pulls the voltage down at the load, so a minimum sits there.` : r`The angle is \(0^\circ\): a load above \(Z_0\) piles up voltage at the load, so a maximum sits there.`}`,
    sA: (p, A) => r`VSWR ${nt(A.sA, 4)}: the voltage swings between \(1\pm|\Gamma|\) of the incident wave along the line. Most RF specs want VSWR under 2; ${A.sA <= 2 ? 'this load meets it.' : 'this load needs a matching network.'}`,
    rlA: (p, A) => r`Return loss ${nt(A.rlA, 4)} dB: the echo is that many dB below the incident wave. Bigger is better; 10 dB (VSWR ≈ 1.9) is a common pass mark.`,
    prA: (p, A) => r`${nt(A.prA, 3)} % of the incident power is reflected, so ${nt(100 - A.prA, 3)} % reaches the load. Power goes as \(|\Gamma|^2\): halving \(|\Gamma|\) cuts the reflected power by four.`,
    mlA: (p, A) => r`Mismatch loss ${nt(A.mlA, 3)} dB is the delivered power expressed as a loss: \(10\log_{10}\) of the ${nt(100 - A.prA, 3)} % that gets through. It is what a link budget subtracts for this load; a matching network would win it back.`,
    B: (p, A) => r`\(Z_L\lt Z_0\) gives \(\Gamma\) at \(180^\circ\) and VSWR ${nt(A.sB, 4)}: this load is a smaller mismatch than (a), so it returns only ${nt(A.prB, 3)} % of the power.`,
    zC: (p, A) => r`\(z_L=${zTex(A.list[2].z)}\): on the Smith chart a load is a point; its distance from the centre is \(|\Gamma|\), its angle is \(\angle\Gamma\). The centre is the matched load.`,
    C: (p, A) => r`A reactive part puts \(\Gamma\) off the real axis at \(${nt(A.angC, 4)}^\circ\). The VSWR (${nt(A.sC, 4)}) only cares about the distance from the centre, so the three loads rank by their circles: (c) is the worst match here.`,
  },

  steps: [
    {
      id: 'gA', title: p => (p.loads.length > 1 ? '(a) Reflection coefficient' : 'Reflection coefficient'),
      do: p => r`Find \(\Gamma_L\) for \(${loadTex(p, 0)}\) on the ${p.Z0} Ω line: its magnitude and its angle in degrees.`,
      formula: { sheet: 'tl.gamma', near: ['tl.vz', 'tl.vswr', 'tl.zext'] },
      fields: [F('gA', r`\(|\Gamma_L|\)`, (p, A) => A.gA), F('angA', r`\(\angle\Gamma_L\)`, (p, A) => A.angA, { unit: '°', mod: 360, tol: { abs: 0.3 } })],
      mistakes: [{ when: (v, p, A) => Math.abs(v.gA - 1 / A.gA) < 0.02 / A.gA, say: r`Upside down: \(\Gamma=(Z_L-Z_0)/(Z_L+Z_0)\), load minus line on top.` }],
      hints: [(p, A) => r`Put \(Z_L=${zTex(p.loads[0])}\) and \(Z_0=${p.Z0}\) into the \(\Gamma_L\) line. For a complex load divide the magnitudes and subtract the angles.`],
      working: (p, A) => W({
        given: r`\(Z_0=${p.Z0}\ \Omega\), \(${loadTex(p, 0)}\)`,
        need: r`\(|\Gamma_L|\) and \(\angle\Gamma_L\)`,
        formulas: SH.gamma,
        work: gLines(p.loads[0], p.Z0),
        therefore: r`\(\Gamma_L=${n(A.gA)}\angle${n(A.angA)}^\circ\).`,
      }),
      draws: 'The load lands on the Smith chart.', pulse: ['smith'],
    },
    {
      id: 'sA', title: 'VSWR',
      do: r`Find the voltage standing-wave ratio.`,
      formula: { sheet: 'tl.vswr', near: ['tl.vmax', 'tl.zext', 'tl.loss'] },
      fields: [F('sA', r`\(S\)`, (p, A) => A.sA)],
      mistakes: [{ when: (v, p, A) => Math.abs(v.sA - 1 / A.sA) < 0.02, say: 'VSWR is at least 1: max over min, not min over max.' }],
      hints: [r`The VSWR line, with your \(|\Gamma_L|\) (the magnitude only, not the angle).`],
      working: (p, A) => W({
        given: r`\(|\Gamma_L|=${n(A.gA)}\)`,
        need: r`the VSWR \(S\)`,
        formulas: SH.vswr,
        work: sLine(A.gA),
        therefore: r`\(S=${n(A.sA)}\).`,
      }),
      draws: 'Its constant-VSWR circle and the standing wave are drawn.', pulse: ['smith', 'sw'],
    },
    {
      id: 'rlA', title: 'Return loss',
      do: r`Find the return loss in dB.`,
      formula: { sheet: 'c.s11', near: ['c.db', 'tl.loss', 'c.dbm'] },
      fields: [F('rlA', 'RL', (p, A) => A.rlA, { unit: 'dB' })],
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
      fields: [F('prA', r`\(P_{\text{ref}}/P_{\text{inc}}\)`, (p, A) => A.prA, { unit: '%' })],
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
      fields: [F('mlA', 'ML', (p, A) => A.mlA, { unit: 'dB' })],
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
      do: p => r`Now \(${loadTex(p, 1)}\): find all four at once.`,
      formula: [{ sheet: 'tl.gamma', near: ['tl.vz', 'tl.vswr', 'tl.zext'] }, { sheet: 'tl.vswr', near: ['tl.vmax', 'tl.zext', 'tl.loss'] },
        { sheet: 'c.s11', near: ['c.db', 'tl.loss', 'c.dbm'] }],
      fields: [
        F('gB', r`\(|\Gamma_L|\)`, (p, A) => A.gB), F('angB', r`\(\angle\Gamma_L\)`, (p, A) => A.angB, { unit: '°', mod: 360, tol: { abs: 0.3 } }),
        F('sB', r`\(S\)`, (p, A) => A.sB), F('rlB', 'RL', (p, A) => A.rlB, { unit: 'dB' }), F('prB', 'reflected', (p, A) => A.prB, { unit: '%' }),
      ],
      mistakes: [{ when: (v, p, A) => Math.abs(v.angB) < 1 && A.list[1].G[0] < 0, say: r`\(Z_L-Z_0\) is negative here: a negative real number has angle \(180^\circ\).` }],
      hints: [r`The \(\Gamma_L\) line with the new load, then the same sheet lines as for (a): VSWR, \(S_{11}\) for the return loss, and the power line.`],
      working: (p, A) => W({
        given: r`\(Z_0=${p.Z0}\ \Omega\), \(${loadTex(p, 1)}\)`,
        need: r`\(\Gamma_L\), \(S\), RL and the reflected power`,
        formulas: [SH.gamma, SH.vswr, SH.s11, SH.power],
        work: [...gLines(p.loads[1], p.Z0), sLine(A.gB), ...rlWork(A.gB), ...prWork(A.gB)],
        therefore: r`\(\Gamma_L=${n(A.gB)}\angle${n(A.angB)}^\circ\), \(S=${n(A.sB)}\), RL \(=${n(A.rlB)}\) dB, ${n(A.prB, 3)} % reflected.`,
      }),
      draws: 'The second load is on the chart.', pulse: ['smith'],
    },
    {
      id: 'zC', title: '(c) Plot the load on the Smith chart', when: p => p.loads.length > 2,
      do: p => r`Find the normalized load \(z_L=r+jx\) for \(${loadTex(p, 2)}\) on the ${p.Z0} Ω line, then mark \(z_L\) on the Smith chart.`,
      formula: { sheet: 'tl.gamma', near: ['tl.y', 'tl.zext', 'tl.vswr'] },
      fields: [F('zr', r`\(r\)`, (p, A) => A.list[2].z[0]), F('zi', r`\(x\)`, (p, A) => A.list[2].z[1]),
        Pt('pC', r`\(z_L\) on the chart`, 'smith', (p, A) => A.list[2].G, { tol: { r: 0.04 } })],
      hints: [r`The second form of the \(\Gamma_L\) line shows what the chart is drawn in: \(Z_L/Z_0\). Divide both parts of \(Z_L\) by \(Z_0\). On the chart the \(r=1\) circle passes through the centre; \(+jx\) arcs are in the top half.`],
      working: (p, A) => W({
        given: r`\(Z_0=${p.Z0}\ \Omega\), \(${loadTex(p, 2)}\)`,
        need: r`\(z_L=r+jx\), and its point on the chart`,
        formulas: r`\(\Gamma_L=\dfrac{Z_L-Z_0}{Z_L+Z_0},\qquad Z_L=Z_0\dfrac{1+\Gamma_L}{1-\Gamma_L}\) (sheet §3)`,
        work: [r`divide the second form by \(Z_0\): \(\ z_L=\dfrac{Z_L}{Z_0}=\dfrac{1+\Gamma_L}{1-\Gamma_L}\)`,
          r`so each \(\Gamma_L\) (a point on the chart) is labelled by \(z_L=Z_L/Z_0=r+jx\)`,
          r`\(r=\dfrac{R_L}{Z_0}=\dfrac{${n(p.loads[2][0])}}{${p.Z0}}=${n(A.list[2].z[0])}\)`,
          r`\(x=\dfrac{X_L}{Z_0}=\dfrac{${n(p.loads[2][1])}}{${p.Z0}}=${n(A.list[2].z[1])}\)`,
          r`the point is where the \(r=${n(A.list[2].z[0])}\) circle crosses the \(x=${n(A.list[2].z[1])}\) arc (${A.list[2].z[1] > 0 ? 'top' : 'bottom'} half)`],
        therefore: r`\(z_L=${zTex(A.list[2].z)}\), which sits at \(\Gamma=${n(A.gC)}\angle${n(A.angC)}^\circ\) on the chart.`,
      }),
      draws: 'The third load is on the chart.', pulse: ['smith'],
    },
    {
      id: 'C', title: '(c) The third load', when: p => p.loads.length > 2,
      do: r`Read or compute \(\Gamma_L\), then the VSWR, return loss and reflected power. The ruler measures \(|\Gamma|\) (the rim is 1) and its angle.`,
      formula: [{ sheet: 'tl.gamma', near: ['tl.vz', 'tl.y', 'tl.zext'] }, { sheet: 'tl.vswr', near: ['tl.vmax', 'tl.zext', 'tl.loss'] },
        { sheet: 'c.s11', near: ['c.db', 'tl.loss', 'c.dbm'] }],
      fields: [
        F('gC', r`\(|\Gamma_L|\)`, (p, A) => A.gC, { graph: { rel: 0.03 } }), F('angC', r`\(\angle\Gamma_L\)`, (p, A) => A.angC, { unit: '°', mod: 360, tol: { abs: 0.3 }, graph: { abs: 1.5 } }),
        F('sC', r`\(S\)`, (p, A) => A.sC, { graph: { rel: 0.05 } }), F('rlC', 'RL', (p, A) => A.rlC, { unit: 'dB', graph: { abs: 0.3 } }), F('prC', 'reflected', (p, A) => A.prC, { unit: '%', graph: { rel: 0.06 } }),
      ],
      hints: [r`Divide top and bottom of the \(\Gamma_L\) line by \(Z_0\) to use \(z_L\) directly (or measure the point: distance from the centre, rim \(=1\); angle from the right-hand axis). Then the same sheet lines as for (a).`],
      working: (p, A) => W({
        given: r`\(z_L=${zTex(A.list[2].z)}\) (the point you plotted)`,
        need: r`\(\Gamma_L\), \(S\), RL and the reflected power`,
        formulas: [SH.gamma, SH.vswr, SH.s11, SH.power],
        work: [r`divide top and bottom by \(Z_0\): \(\ \Gamma_L=\dfrac{Z_L/Z_0-1}{Z_L/Z_0+1}=\dfrac{z_L-1}{z_L+1}\)`,
          r`(on the chart: \(|\Gamma_L|\) is the distance from the centre, rim \(=1\); the angle is from the right-hand axis)`,
          ...gLines(A.list[2].z, 1), sLine(A.gC), ...rlWork(A.gC), ...prWork(A.gC)],
        therefore: r`\(\Gamma_L=${n(A.gC)}\angle${n(A.angC)}^\circ\), \(S=${n(A.sC)}\), RL \(=${n(A.rlC)}\) dB, ${n(A.prC, 3)} % reflected.`,
      }),
      draws: 'Its circle and standing wave are drawn.', pulse: ['smith', 'sw'],
    },
  ],

  plots: [
    {
      id: 'smith', title: 'Smith chart: each load is a point', h: 400, hover: 'gamma', measure: true, z0: ({ p }) => p.Z0,
      legend: [['--a', 'loads found'], ['--d', 'constant-VSWR circle']],
      draw(cv, { p, A, v, done, fin }) {
        const found = [done('gA'), done('B'), done('zC') || done('C')];
        const points = A.list.map((x, i) => (found[i] ? { g: x.G, label: p.loads.length > 1 ? `(${'abc'[i]})` : 'ZL' } : null)).filter(Boolean);
        const circles = [done('sA') ? A.list[0].g : null, done('B') ? A.list[1]?.g : null, done('C') ? A.list[2]?.g : null].filter(x => x != null);
        if (fin) { const x = one([v.R, v.X], p.Z0); points.push({ g: x.G, label: 'slider', col: css('--b') }); circles.push(x.g); }
        return smithPlot(cv, { points, circles });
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
    r`\(\Gamma_L=(Z_L-Z_0)/(Z_L+Z_0)\); \(Z_L>Z_0\) real gives \(0^\circ\), \(Z_L\lt Z_0\) real gives \(180^\circ\).`,
    r`\(S=(1+|\Gamma|)/(1-|\Gamma|)\); RL \(=-20\log|\Gamma|\); reflected power \(|\Gamma|^2\); ML \(=-10\log(1-|\Gamma|^2)\).`,
    r`On the Smith chart \(|\Gamma|\) is the distance from the centre and the VSWR circle goes through \(r=S\) on the right of the real axis.`,
  ],
};
