// ELEC 4503 practice 2.2: the two resistive loads that give a measured VSWR (voltage maximum or minimum at the load).
import { F, W, Pt, n, nt, pick, rf, css } from '../../../playground/kit.js';
import { smithPlot, swPlot, COOKBOOK, WHY } from '../common.js';

const r = String.raw;

function solve(p) {
  const g = rf.gammaFromS(p.s);
  return { g, Zmax: p.s * p.Z0, Zmin: p.Z0 / p.s, prc: 100 * g * g };
}

export default {
  id: 'p2_2',
  title: 'Resistive loads from the VSWR',
  source: 'Practice §2 Prob 2',
  tagline: 'A VSWR reading alone does not name the load: two resistors give the same one. Where the voltage peaks tells them apart.',
  params: {
    pdfLabel: 'Practice numbers',
    pdf: { Z0: 75, s: 2.5 },
    remix: rng => ({ Z0: pick(rng, [50, 75, 100, 300]), s: pick(rng, [1.5, 2, 2.5, 3, 4, 5]) }),
  },
  key: { g: 0.4286, Zmax: 187.5, Zmin: 30 },
  solve,

  problem: p => r`<p>A ${p.Z0} Ω lossless line is terminated by a purely resistive load. The measured VSWR is ${p.s}.
    Find \(|\Gamma_L|\) and the two possible values of the load resistance: one if there is a voltage maximum at the load, one if there is a voltage minimum there.</p>`,

  intro: r`A slotted line or a VSWR meter tells you how big the mismatch is, not which way it goes. For a resistive load there are exactly two answers,
    one above \(Z_0\) and one below, and they are mirror images on the Smith chart. Knowing whether the load sits at a voltage peak or a voltage dip settles it,
    which is why every measurement procedure (Prob. 2.4, 2.6) also records where the extremes are.`,
  insights: {
    g: (p, A) => r`\(|\Gamma_L|=${nt(A.g, 4)}\): ${nt(A.prc, 3)} % of the power comes back whichever load it is. On the chart both loads lie on the circle of radius ${nt(A.g, 3)}.`,
    max: (p, A) => r`A maximum at the load means the incident and reflected voltages add there: \(\Gamma_L\) is \(+${nt(A.g, 3)}\), on the right of the real axis, and \(R_L=SZ_0=${nt(A.Zmax, 4)}\ \Omega\) is above \(Z_0\).`,
    min: (p, A) => r`A minimum at the load means they subtract: \(\Gamma_L=-${nt(A.g, 3)}\) and \(R_L=Z_0/S=${nt(A.Zmin, 4)}\ \Omega\). The two loads multiply to \(Z_0^2\): a quarter-wave line turns one into the other (\(Z=Z_0^2/Z_L\)).`,
  },

  steps: [
    {
      id: 'g', title: 'Reflection magnitude: the VSWR circle',
      do: p => r`From \(S=${p.s}\), find \(|\Gamma_L|\), the radius of the load's VSWR circle.`,
      formula: { sheet: 'tl.vswr', near: ['tl.vmax', 'tl.gamma', 'tl.zext'] },
      derivation: WHY.circle,
      fields: [F('g', r`\(|\Gamma_L|\)`, (p, A) => A.g)],
      mistakes: [{ when: (v, p) => Math.abs(v.g - (p.s + 1) / (p.s - 1)) < 0.02, say: r`Upside down: \(|\Gamma|=(S-1)/(S+1)\), always below 1.` }],
      hints: [r`The VSWR line has a second form, solved for \(|\Gamma_L|\). On the chart it is the radius of the circle drawn with the compass on the centre, through \(r=S\) on the right-hand axis.`],
      working: (p, A) => W({
        given: r`\(S=${p.s}\)`,
        need: r`\(|\Gamma_L|\) and the VSWR circle`,
        formulas: r`\(S=\dfrac{1+|\Gamma_L|}{1-|\Gamma_L|},\qquad |\Gamma_L|=\dfrac{S-1}{S+1}\) (sheet §3)`,
        work: [r`\(|\Gamma_L|=\dfrac{${p.s}-1}{${p.s}+1}=\dfrac{${n(p.s - 1)}}{${n(p.s + 1)}}=${n(A.g)}\)`,
          r`Step 2 (VSWR circle): compass on the centre, opened to \(r=S=${p.s}\) on the right-hand axis; draw the circle`,
          r`its radius is \(|\Gamma_L|=${n(A.g)}\) of the chart's radius (rim \(=1\))`],
        therefore: r`\(|\Gamma_L|=${n(A.g)}\): both possible loads sit on the circle through \(r=${p.s}\).`,
      }),
      draws: 'The VSWR circle is on the chart.', pulse: ['smith'],
    },
    {
      id: 'max', title: 'Voltage maximum at the load',
      do: r`A resistive load sits on the horizontal axis. Which crossing of the circle is a load with a voltage maximum at it? Mark it and give \(R_L\).`,
      formula: { sheet: 'tl.zext', near: ['tl.spacing', 'tl.vswr', 'tl.vz'] },
      derivation: WHY.ends,
      fields: [
        Pt('pmax', r`\(z_L\) on the chart`, 'smith', (p, A) => [A.g, 0], { tol: { r: 0.04 }, constrain: (p, A) => ({ circle: [[0, 0], A.g] }) }),
        F('Zmax', r`\(R_L\)`, (p, A) => A.Zmax, { unit: 'Ω' }),
      ],
      mistakes: [{ when: (v, p, A) => Array.isArray(v.pmax) && v.pmax[0] < 0, say: 'That is the minimum side. A voltage maximum needs Γ = +|Γ|: incident and reflected waves in phase, on the right of the chart.' }],
      hints: [r`At a voltage maximum the incident and reflected waves are in step: \(\Gamma\) positive real. Read the printed \(r\) at that crossing (the impedance-at-the-extremes line says what it is), then \(Z=Z_0z\).`],
      working: (p, A) => W({
        given: r`\(Z_0=${p.Z0}\ \Omega\), the circle through \(r=S=${p.s}\); load real, voltage maximum at the load`,
        need: r`the load on the chart, and \(R_L\)`,
        formulas: r`at a \(V_{\max}\): \(Z=SZ_0\) (real) (sheet §3)`,
        work: [r`Step 3 (start point): \(V_{\max}\) is the RIGHT crossing of the circle with the axis, so the load is there`,
          r`Step 5 (read): the printed \(r\) there is \(z_L=S=${p.s}\)`,
          r`\(R_L=Z_0z_L=${p.Z0}(${p.s})=${n(A.Zmax)}\ \Omega\)`],
        therefore: r`\(R_L=${n(A.Zmax)}\ \Omega\) (above \(Z_0\)).`,
      }),
      draws: 'The high load and its standing wave are drawn.', pulse: ['smith', 'sw'],
    },
    {
      id: 'min', title: 'Voltage minimum at the load',
      do: r`Now a voltage minimum at the load: which crossing is that load? Mark it and give \(R_L\).`,
      formula: { sheet: 'tl.zext', near: ['tl.spacing', 'tl.vswr', 'tl.vmax'] },
      derivation: WHY.ends,
      fields: [
        Pt('pmin', r`\(z_L\) on the chart`, 'smith', (p, A) => [-A.g, 0], { tol: { r: 0.04 }, constrain: (p, A) => ({ circle: [[0, 0], A.g] }) }),
        F('Zmin', r`\(R_L\)`, (p, A) => A.Zmin, { unit: 'Ω' }),
      ],
      mistakes: [{ when: (v, p, A) => Math.abs(v.Zmin - A.Zmax) < 1, say: 'That is the other load. At a minimum the impedance is Z0/S, below Z0.' },
        { when: v => Array.isArray(v.pmin) && v.pmin[0] > 0, say: 'That is the maximum side. A voltage minimum needs Γ = −|Γ|: the left crossing.' }],
      hints: [r`At a voltage minimum the waves are in opposition: \(\Gamma\) negative real. Read the printed \(r\) at that crossing, then \(Z=Z_0z\).`],
      working: (p, A) => W({
        given: r`\(Z_0=${p.Z0}\ \Omega\), the circle through \(r=S=${p.s}\); load real, voltage minimum at the load`,
        need: r`the load on the chart, and \(R_L\)`,
        formulas: r`at a \(V_{\min}\): \(Z=Z_0/S\) (real) (sheet §3)`,
        work: [r`Step 3 (start point): \(V_{\min}\) is the LEFT crossing of the circle with the axis, so the load is there`,
          r`Step 5 (read): the printed \(r\) there is \(z_L=\dfrac{1}{S}=\dfrac{1}{${p.s}}=${n(1 / p.s)}\)`,
          r`\(R_L=Z_0z_L=${p.Z0}(${n(1 / p.s)})=${n(A.Zmin)}\ \Omega\)`],
        therefore: r`\(R_L=${n(A.Zmin)}\ \Omega\) (below \(Z_0\)).`,
      }),
      draws: 'The low load and its standing wave are drawn.', pulse: ['smith', 'sw'],
    },
  ],

  plots: [
    {
      id: 'smith', title: 'Smith chart: one circle, two resistive loads', h: 560, hover: 'gamma', measure: true, z0: ({ p }) => p.Z0,
      legend: [['--a', 'V max at the load'], ['--c', 'V min at the load'], ['--d', 'VSWR circle']],
      draw(cv, { p, A, v, done, fin }) {
        if (fin) A = solve({ ...p, s: v.s });
        const points = [];
        if (done('max')) points.push({ g: [A.g, 0], label: `V max: r = S, ${nt(A.Zmax, 4)} Ω`, below: false });
        if (done('min')) points.push({ g: [-A.g, 0], label: `V min: r = 1/S, ${nt(A.Zmin, 4)} Ω`, col: css('--c') });
        return smithPlot(cv, { points, circles: done('g') ? [A.g] : [] });
      },
    },
    {
      id: 'sw', title: '|V| along the line for each load', h: 210, hover: 'xy',
      legend: [['--a', '|V|, load at the maximum'], ['--c', '|I|·Z0 (shown for the same load)']],
      draw(cv, { p, A, v, done, fin }) {
        if (fin) A = solve({ ...p, s: v.s });
        const G = done('min') && !done('max') ? [-A.g, 0] : done('max') ? [A.g, 0] : [0, 0];
        const f = swPlot(cv, G, { V0: 1, lam: 1, dmax: 1, unit: 'λ', note: done('max') ? '' : 'Click a load to see its standing wave.' });
        if (done('min')) {
          const ds = Array.from({ length: 401 }, (_, i) => i / 400);
          const xs = ds, ys = ds.map(d => rf.standingWave([-A.g, 0], 1, 1, 2 * Math.PI * d).V);
          f.ctx.save(); f.ctx.setLineDash([2, 3]); f.ctx.strokeStyle = css('--c'); f.ctx.lineWidth = 2.2; f.ctx.beginPath();
          xs.forEach((x, i) => (i ? f.ctx.lineTo(f.X(x), f.Y(ys[i])) : f.ctx.moveTo(f.X(x), f.Y(ys[i]))));
          f.ctx.stroke(); f.ctx.restore();
        }
        return f;
      },
    },
  ],

  controls: [{ id: 's', label: 'VSWR', min: 1, max: 6, step: 0.05, init: p => p.s, after: 'min' }],
  readout: ({ p, v, done }) => {
    if (!done('min')) return 'The slider unlocks when both loads are found.';
    const g = rf.gammaFromS(v.s);
    return `S = ${nt(v.s, 3)}   |Γ| = ${nt(g, 3)}\nmax at load: R = ${nt(v.s * p.Z0, 4)} Ω   min at load: R = ${nt(p.Z0 / v.s, 4)} Ω\nproduct = ${nt(p.Z0 * p.Z0, 5)} = Z0²`;
  },
  controlsNote: 'At S = 1 the two loads meet at Z0. As S grows they move apart, one up and one down, always multiplying to Z0².',

  remember: [
    ...COOKBOOK,
    r`Resistive load: \(R_L=SZ_0\) (voltage maximum at the load, right crossing) or \(R_L=Z_0/S\) (voltage minimum at the load, left crossing).`,
  ],
};
