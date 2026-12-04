// ELEC 4503 practice 2.6: load impedance in a waveguide from a slotted-line measurement (short first, then the load).
// Daily numbers: Finals Daily Problems, ELEC 4503 Day 8.
import { F, Pt, n, nt, pick, rf, css, frame, line, text, mark } from '../../../playground/kit.js';
import { smithPlot } from '../common.js';

const r = String.raw;
const rad = d => (d * Math.PI) / 180;
const wrap = d => ((((d + 180) % 360) + 360) % 360) - 180;

function solve(p) {
  const s = p.Vmax / p.Vmin, g = rf.gammaFromS(s), lg = 2 * (p.n2 - p.n1);          // mm
  const f = rf.C0 * Math.sqrt(1 / (lg / 1000) ** 2 + 1 / (2 * p.a) ** 2);
  const fc = rf.C0 / (2 * p.a), zte = rf.ETA0 / Math.sqrt(1 - (fc / f) ** 2);
  const dmin = (((p.xmin - p.n1) % (lg / 2)) + lg / 2) % (lg / 2);
  const rot = (720 * dmin) / lg, phi = wrap(180 + rot);
  const G = [g * Math.cos(rad(phi)), g * Math.sin(rad(phi))], z = rf.zFromGamma(G, 1);
  return { s, g, lg, f: f / 1e9, fc: fc / 1e9, zte, dmin, rot, phi, G, zr: z[0], zi: z[1], ZLr: z[0] * zte, ZLi: z[1] * zte };
}

export default {
  id: 'p2_6',
  title: 'Slotted line in a waveguide',
  source: 'Practice §2 Prob 6 · daily numbers: Day 8',
  tagline: 'The classic microwave measurement: a probe slides along a slot in the guide. The short tells you where the load "is" and how long λg is; the load\'s pattern tells you the rest.',
  params: {
    pdfLabel: 'Practice numbers',
    pdf: { a: 22.86e-3, name: 'WR-90', n1: 42.10, n2: 61.95, Vmax: 0.90, Vmin: 0.50, xmin: 49.10 },
    variants: { daily: { label: 'Daily numbers', p: { a: 22.86e-3, name: 'WR-90', n1: 30.00, n2: 52.40, Vmax: 1.2, Vmin: 0.4, xmin: 38.50 } } },
    remix: rng => {
      const a = 22.86e-3, f = pick(rng, [8.5e9, 9e9, 9.5e9, 10e9, 11e9]);
      const lg = (2 * Math.PI / Math.sqrt((2 * Math.PI * f / rf.C0) ** 2 - (Math.PI / a) ** 2)) * 1000;
      const n1 = pick(rng, [20, 25, 30, 35, 40]), n2 = +(n1 + lg / 2).toFixed(2);
      const Vmin = pick(rng, [0.3, 0.4, 0.5, 0.6]), Vmax = +(Vmin * pick(rng, [1.5, 2, 2.5, 3])).toFixed(2);
      return { a, name: 'WR-90', n1, n2, Vmax, Vmin, xmin: +(n1 + (lg / 2) * pick(rng, [0.1, 0.2, 0.3, 0.4, 0.6, 0.7, 0.8, 0.9])).toFixed(2) };
    },
  },
  key: { s: 1.8, g: 0.2857, lg: 39.70, f: 10.00, zte: 498.9, dmin: 7.00, phi: -53.05, zr: 1.244, zi: -0.619, ZLr: 620.8, ZLi: -308.7 },
  keys: { daily: { s: 3, g: 0.5, lg: 44.80, f: 9.375, zte: 527.8, dmin: 8.5, phi: -43.39, zr: 1.433, zi: -1.313, ZLr: 756.4, ZLi: -692.9 } },
  solve,

  problem: p => r`<p>A slotted ${p.name} waveguide (\(a=${nt(p.a * 1000, 4)}\) mm, TE\(_{10}\)) is used to measure a load. With a short circuit in place of the load,
    adjacent voltage nulls are read at ${p.n1.toFixed(2)} mm and ${p.n2.toFixed(2)} mm on the slot scale. With the load connected,
    \(V_{\max}=${p.Vmax}\), \(V_{\min}=${p.Vmin}\) and a minimum is at ${p.xmin.toFixed(2)} mm. Find the VSWR, \(\lambda_g\), the frequency, \(Z_{\text{TE}}\), \(\Gamma_L\) and the load impedance.</p>`,

  intro: r`A waveguide has no terminals to put a meter on, so microwave loads (horns, terminations, mixers) were characterized with a slotted section.
    Two runs: with a short, the nulls give \(\lambda_g\) and mark positions that are electrically the same as the load plane (every \(\lambda_g/2\) repeats it);
    with the load, the ratio and the shift of the minimum from those marks give \(\Gamma_L\). In a guide \(Z_{\text{TE}}\) plays the part of \(Z_0\).
    It is Prob. 2.4 again, with a waveguide's \(\lambda_g\) and impedance.`,
  insights: {
    s: (p, A) => r`VSWR ${nt(A.s, 4)}, \(|\Gamma|=${nt(A.g, 4)}\): ${nt(100 * A.g * A.g, 3)} % of the power is reflected by this load.`,
    lg: (p, A) => r`\(\lambda_g=${nt(A.lg, 4)}\) mm. A short's nulls are \(\lambda_g/2\) apart, and each one is an image of the load plane: a load measured "at" ${p.n1.toFixed(2)} mm is electrically at the flange.`,
    f: (p, A) => r`\(f=${nt(A.f, 4)}\) GHz, inside the ${p.name} band (TE\(_{10}\) cutoff ${nt(A.fc, 4)} GHz). The slotted line is a frequency meter too.`,
    zte: (p, A) => r`\(Z_{\text{TE}}=${nt(A.zte, 4)}\ \Omega\): this, not 377 Ω and not 50 Ω, is the "\(Z_0\)" the load is compared against in this guide.`,
    dmin: (p, A) => r`The load's minimum sits ${nt(A.dmin, 4)} mm on the generator side of the load plane: \(${nt(A.rot, 4)}^\circ\) of rotation from the load to it.`,
    rot: (p, A) => r`From the minimum (\(180^\circ\)) back toward the load, counter-clockwise by \(${nt(A.rot, 4)}^\circ\): \(\Gamma_L=${nt(A.g, 4)}\angle${nt(A.phi, 4)}^\circ\).`,
    zl: (p, A) => r`\(Z_L=${nt(A.ZLr, 4)}${A.ZLi < 0 ? '-' : '+'}j${nt(Math.abs(A.ZLi), 4)}\ \Omega\): ${A.ZLi < 0 ? 'capacitive' : 'inductive'}. In a guide this is matched with an iris or a tuning screw that adds the opposite susceptance at the right distance.`,
  },

  steps: [
    {
      id: 's', title: 'VSWR and |Γ|',
      do: r`From the load's \(V_{\max}\) and \(V_{\min}\), find the VSWR and \(|\Gamma_L|\).`,
      formula: { sheet: 'tl.vswr', near: ['tl.vmax', 'tl.zext', 'tl.loss'] },
      fields: [F('s', r`\(S\)`, (p, A) => A.s), F('g', r`\(|\Gamma_L|\)`, (p, A) => A.g)],
      hints: [p => r`\(S=${p.Vmax}/${p.Vmin}\), then \(|\Gamma|=(S-1)/(S+1)\).`],
      working: (p, A) => r`\[S=\frac{${p.Vmax}}{${p.Vmin}}=${n(A.s)},\qquad |\Gamma_L|=\frac{${n(A.s)}-1}{${n(A.s)}+1}=${n(A.g)}\]`,
      draws: 'The VSWR circle is on the chart.', pulse: ['smith'],
    },
    {
      id: 'lg', title: 'Guide wavelength from the short',
      do: r`With the short, adjacent nulls are half a guide wavelength apart. Find \(\lambda_g\) in mm.`,
      formula: { sheet: 'tl.smith', near: ['tl.dmax', 'wg.vel', 'tl.quarter'] },
      fields: [F('lg', r`\(\lambda_g\)`, (p, A) => A.lg, { unit: 'mm' })],
      mistakes: [{ when: (v, p) => Math.abs(v.lg - (p.n2 - p.n1)) < 0.05, say: r`That is the null spacing, \(\lambda_g/2\). Double it.` }],
      hints: [p => r`\(\lambda_g=2(${p.n2.toFixed(2)}-${p.n1.toFixed(2)})\).`],
      working: (p, A) => r`\[\lambda_g=2(${p.n2.toFixed(2)}-${p.n1.toFixed(2)})=${n(A.lg)}\ \text{mm}\]`,
      draws: 'The guide wavelength is marked on the slot scale.', pulse: ['slot'],
    },
    {
      id: 'f', title: 'Frequency',
      do: r`Find the operating frequency from \(\lambda_g\) and \(a\).`,
      formula: { sheet: 'tl.wg', near: ['wg.vel', 'c.lambda', 'wg.fc'] },
      fields: [F('f', r`\(f\)`, (p, A) => A.f, { unit: 'GHz' })],
      mistakes: [{ when: (v, p, A) => Math.abs(v.f - 300 / A.lg) < 0.02 * 300 / A.lg, say: r`\(c/\lambda_g\) treats the guide as free space. Add the cutoff term: \(f=c\sqrt{1/\lambda_g^2+1/(2a)^2}\).` }],
      hints: [(p, A) => r`\(1/\lambda_g=1/${n(A.lg / 1000)}\) m⁻¹ and \(1/(2a)=1/${n(2 * p.a)}\) m⁻¹.`],
      working: (p, A) => r`\[f=3\times10^8\sqrt{\frac{1}{${n(A.lg / 1000)}^2}+\frac{1}{${n(2 * p.a)}^2}}=${n(A.f)}\ \text{GHz}\]`,
    },
    {
      id: 'zte', title: 'Wave impedance',
      do: r`Find \(Z_{\text{TE}_{10}}\) at this frequency.`,
      formula: { sheet: 'wg.zte', near: ['wg.zdef', 'c.eta', 'tl.wg'] },
      fields: [F('zte', r`\(Z_{\text{TE}}\)`, (p, A) => A.zte, { unit: 'Ω' })],
      mistakes: [{ when: v => Math.abs(v.zte - 377) < 2, say: r`377 Ω is free space. In the guide \(Z_{\text{TE}}=\eta_0/\sqrt{1-(f_c/f)^2}\), larger.` }],
      hints: [(p, A) => r`\(f_c=c/(2a)=${n(A.fc)}\) GHz; \(Z=377/\sqrt{1-(${n(A.fc)}/${n(A.f)})^2}\).`],
      working: (p, A) => r`\[Z_{\text{TE}}=\frac{377}{\sqrt{1-(${n(A.fc)}/${n(A.f)})^2}}=${n(A.zte)}\ \Omega\]`,
    },
    {
      id: 'dmin', title: 'Shift of the minimum',
      do: p => r`The short's null at ${p.n1.toFixed(2)} mm stands for the load plane. How far toward the generator from it is the load's minimum (${p.xmin.toFixed(2)} mm)?`,
      formula: { sheet: 'tl.dmax', near: ['tl.smith', 'tl.zlmin', 'tl.gammad'] },
      fields: [F('dmin', r`\(d_{\min}\)`, (p, A) => A.dmin, { unit: 'mm' })],
      hints: [p => r`The slot scale increases toward the generator: \(d_{\min}=${p.xmin.toFixed(2)}-${p.n1.toFixed(2)}\) (minus whole multiples of \(\lambda_g/2\)).`],
      working: (p, A) => r`\[d_{\min}=${p.xmin.toFixed(2)}-${p.n1.toFixed(2)}=${n(A.dmin)}\ \text{mm}=${n(A.dmin / A.lg)}\lambda_g\]`,
      draws: 'The shift is marked on the slot scale.', pulse: ['slot'],
    },
    {
      id: 'rot', title: 'Back to the load on the chart',
      do: (p, A) => r`<b>Do:</b><br>
        1. Put your finger where the dashed circle crosses the horizontal line on the <b>left</b> (\(180^\circ\)). That is the measured minimum.<br>
        2. Turn \(d_{\min}\) into degrees: \(\theta=180^\circ\times\dfrac{d_{\min}}{\lambda_g/4}=180^\circ\times\dfrac{${n(A.dmin)}}{${n(A.lg / 4)}}\).<br>
        3. From there, go that many degrees <b>counter-clockwise</b> round the circle. Click that point (the load) and give its angle.<br>
        <b>Why:</b> walking along the guide turns \(\Gamma\) round the circle; going back toward the load turns it counter-clockwise, so the load is \(d_{\min}\)'s worth of turning away from the minimum.`,
      formula: { sheet: 'tl.smith', near: ['tl.dmax', 'tl.gammad', 'tl.zext'] },
      fields: [
        Pt('pL', r`\(\Gamma_L\) on the chart`, 'smith', (p, A) => A.G, { tol: { r: 0.04 }, constrain: (p, A) => ({ circle: [[0, 0], A.g] }) }),
        F('phi', r`\(\angle\Gamma_L\)`, (p, A) => A.phi, { unit: '°', mod: 360, tol: { abs: 0.5 }, graph: { abs: 2 } }),
      ],
      mistakes: [{ when: (v, p, A) => Number.isFinite(v.phi) && Math.abs(wrap(v.phi - (180 - A.rot))) < 1, say: 'That rotated clockwise, toward the generator. The load is the other way.' }],
      hints: [(p, A) => r`\(720^\circ\times${n(A.dmin)}/${n(A.lg)}=${n(A.rot)}^\circ\), added to \(180^\circ\).`],
      working: (p, A) => r`\[\angle\Gamma_L=180^\circ+${n(A.rot)}^\circ=${n(A.phi)}^\circ\ (\text{mod }360^\circ),\qquad \Gamma_L=${n(A.g)}\angle${n(A.phi)}^\circ\]`,
      draws: 'The rotation to the load is drawn.', pulse: ['smith'],
    },
    {
      id: 'zl', title: 'Load impedance',
      do: r`Find the normalized \(z_L\) and the load impedance \(Z_L=z_LZ_{\text{TE}}\).`,
      formula: { sheet: 'tl.zlmin', near: ['tl.gammad', 'tl.zd', 'tl.wg'] },
      fields: [
        F('zr', r`\(\text{Re}\,z_L\)`, (p, A) => A.zr, { graph: { rel: 0.05 } }), F('zi', r`\(\text{Im}\,z_L\)`, (p, A) => A.zi, { graph: { rel: 0.06 } }),
        F('ZLr', r`\(R_L\)`, (p, A) => A.ZLr, { unit: 'Ω', graph: { rel: 0.05 } }), F('ZLi', r`\(X_L\)`, (p, A) => A.ZLi, { unit: 'Ω', graph: { rel: 0.06 } }),
      ],
      mistakes: [{ when: (v, p, A) => Math.abs(v.ZLr - 50 * A.zr) < 0.03 * 50 * A.zr || Math.abs(v.ZLr - 377 * A.zr) < 0.01 * 377 * A.zr, say: r`Denormalize with this guide's \(Z_{\text{TE}}\), not 50 Ω or 377 Ω.` }],
      hints: [(p, A) => r`\(\beta d_{\min}=360^\circ\times${n(A.dmin / A.lg)}=${n(A.rot / 2)}^\circ\); \(z_L=\dfrac{1-jS\tan\beta d_{\min}}{S-j\tan\beta d_{\min}}\) with \(S=${n(A.s)}\).`],
      working: (p, A) => r`\[z_L=\frac{1-j(${n(A.s)})\tan ${n(A.rot / 2)}^\circ}{${n(A.s)}-j\tan ${n(A.rot / 2)}^\circ}=${n(A.zr)}${A.zi < 0 ? '-' : '+'}j${n(Math.abs(A.zi))},\qquad Z_L=${n(A.ZLr)}${A.ZLi < 0 ? '-' : '+'}j${n(Math.abs(A.ZLi))}\ \Omega\]`,
      draws: 'The load is on the chart.', pulse: ['smith'],
    },
  ],

  plots: [
    {
      id: 'slot', title: 'The slot scale: short (dashed) and load (solid)', h: 230, hover: 'xy',
      legend: [['--muted', 'with the short'], ['--a', 'with the load'], ['--b', 'nulls and the load minimum']],
      draw(cv, { p, A, v, done, fin }) {
        if (fin) A = solve({ ...p, xmin: v.xm });
        const x0 = p.n1 - 0.35 * A.lg, x1 = p.n2 + 0.6 * A.lg, top = p.Vmax * 1.3;
        const f = frame(cv, [x0, x1], [0, top], { xl: 'slot position (mm) →', yl: '|V|' });
        const xs = Array.from({ length: 601 }, (_, i) => x0 + ((x1 - x0) * i) / 600), be = (2 * Math.PI) / A.lg;
        line(f, xs, xs.map(x => p.Vmax * Math.abs(Math.sin(be * (x - p.n1)))), css('--muted'), 1.6, [5, 4]);
        const V0 = (p.Vmax + p.Vmin) / 2;
        line(f, xs, xs.map(x => rf.standingWave(A.G, V0, 1, be * (x - p.n1)).V), css('--a'), 2.5);
        for (const x of [p.n1, p.n2]) { mark(f, x, 0, 'x', css('--b'), 6); text(f, x, 0, x.toFixed(2), css('--b'), -14, -10); }
        const xm = fin ? v.xm : p.xmin;
        mark(f, xm, p.Vmin, 'dot', css('--b'), 5); text(f, xm, p.Vmin, `min ${xm.toFixed(2)}`, css('--b'), 6, 16);
        if (done('lg')) { line(f, [p.n1, p.n1 + A.lg], [top * 0.93, top * 0.93], css('--c'), 2); text(f, p.n1 + A.lg / 2, top * 0.93, `λg = ${nt(A.lg, 4)} mm`, css('--c'), 0, -6, 'center'); }
        if (done('dmin')) { line(f, [p.n1, p.n1 + A.dmin], [p.Vmin * 0.5, p.Vmin * 0.5], css('--d'), 2.5); text(f, p.n1 + A.dmin / 2, p.Vmin * 0.5, `d = ${nt(A.dmin, 4)}`, css('--d'), 0, -6, 'center'); }
        return f;
      },
    },
    {
      id: 'smith', title: 'Smith chart (normalized to Z_TE)', h: 400, hover: 'gamma', measure: true, z0: ({ A }) => A.zte,
      legend: [['--c', 'V min'], ['--b', 'toward the load'], ['--a', 'load'], ['--d', 'VSWR circle']],
      draw(cv, { p, A, v, done, fin }) {
        if (fin) A = solve({ ...p, xmin: v.xm });
        const points = [], arcs = [];
        if (done('s')) points.push({ g: [-A.g, 0], label: 'V min', col: css('--c') });
        if (done('rot')) { arcs.push({ r: A.g * 0.85, from: 180, sweep: -A.rot, label: `${nt(A.rot, 4)}°` }); points.push({ g: A.G, label: done('zl') ? `zL = ${nt(A.zr, 3)}${A.zi < 0 ? '−' : '+'}j${nt(Math.abs(A.zi), 3)}` : 'ΓL' }); }
        return smithPlot(cv, { points, arcs, circles: done('s') ? [A.g] : [] });
      },
    },
  ],

  controls: [{ id: 'xm', label: 'load minimum at (mm)', min: p => p.n1, max: p => p.n2, step: 0.05, init: p => p.xmin, after: 'zl' }],
  readout: ({ p, v, done }) => {
    if (!done('zl')) return 'The slider unlocks at the end.';
    const A = solve({ ...p, xmin: v.xm });
    return `min at ${nt(v.xm, 4)} mm: d = ${nt(A.dmin, 4)} mm   ∠Γ = ${nt(A.phi, 4)}°\nz_L = ${nt(A.zr, 3)} ${A.zi < 0 ? '−' : '+'} j${nt(Math.abs(A.zi), 3)}   Z_L = ${nt(A.ZLr, 4)} ${A.ZLi < 0 ? '−' : '+'} j${nt(Math.abs(A.ZLi), 4)} Ω`;
  },
  controlsNote: 'Move the measured minimum: at a short null (d = 0) the load is a resistor below Z_TE; a quarter guide wavelength away, one above it.',

  remember: [
    r`Short's nulls: \(\lambda_g/2\) apart, each an image of the load plane.`,
    r`\(f=c\sqrt{1/\lambda_g^2+1/(2a)^2}\); \(Z_0\to Z_{\text{TE}}\) in a guide.`,
    r`\(z_L=\dfrac{1-jS\tan\beta d_{\min}}{S-j\tan\beta d_{\min}}\), \(d_{\min}\) from the load plane to the load's minimum.`,
  ],
};
