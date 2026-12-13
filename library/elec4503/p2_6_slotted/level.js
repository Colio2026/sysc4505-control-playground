// ELEC 4503 practice 2.6: load impedance in a waveguide from a slotted-line measurement (short first, then the load).
// Daily numbers: Finals Daily Problems, ELEC 4503 Day 8.
import { F, W, Pt, n, nt, pick, rf, css, frame, line, text, mark } from '../../../playground/kit.js';
import { smithPlot, zTex, zFromGammaLines } from '../common.js';

const r = String.raw;
// Break a long "\(... = result\)" line before its last "=", so it fits the step card.
const splitEq = s => { const i = s.lastIndexOf('='); return [s.slice(0, i) + r`\)`, r`\(` + s.slice(i)]; };
const RULES_CX = [r`rule (Pythagoras): \(|a+jb|=\sqrt{a^2+b^2}\), angle \(\tan^{-1}(b/a)\)`,
  r`rule: \(\left|\dfrac{N}{D}\right|=\dfrac{|N|}{|D|}\), \(\ \angle\dfrac{N}{D}=\angle N-\angle D\)`];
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
      hints: [r`Both forms of the VSWR line: the first with the two readings, the last solved for \(|\Gamma_L|\).`],
      working: (p, A) => W({
        given: r`load: \(V_{\max}=${p.Vmax}\), \(V_{\min}=${p.Vmin}\)`,
        need: r`\(S\) and \(|\Gamma_L|\)`,
        formulas: r`\(S=\dfrac{V_{\max}}{V_{\min}}=\dfrac{1+|\Gamma_L|}{1-|\Gamma_L|},\qquad |\Gamma_L|=\dfrac{S-1}{S+1}\) (sheet §3)`,
        work: [r`\(S=\dfrac{${p.Vmax}}{${p.Vmin}}=${n(A.s)}\)`, r`\(|\Gamma_L|=\dfrac{${n(A.s)}-1}{${n(A.s)}+1}=\dfrac{${n(A.s - 1)}}{${n(A.s + 1)}}=${n(A.g)}\)`],
        therefore: r`\(S=${n(A.s)}\) and \(|\Gamma_L|=${n(A.g)}\).`,
      }),
      draws: 'The VSWR circle is on the chart.', pulse: ['smith'],
    },
    {
      id: 'lg', title: 'Guide wavelength from the short',
      do: r`From the short's two nulls, find \(\lambda_g\) in mm.`,
      formula: { sheet: 'tl.spacing', near: ['tl.dmax', 'wg.vel', 'wg.lg'] },
      fields: [F('lg', r`\(\lambda_g\)`, (p, A) => A.lg, { unit: 'mm' })],
      mistakes: [{ when: (v, p) => Math.abs(v.lg - (p.n2 - p.n1)) < 0.05, say: r`That is the null spacing, \(\lambda_g/2\). Double it.` }],
      hints: [r`The spacing line: how far apart are successive minima (nulls), in guide wavelengths?`],
      working: (p, A) => W({
        given: r`short in place: adjacent nulls at ${p.n1.toFixed(2)} mm and ${p.n2.toFixed(2)} mm`,
        need: r`\(\lambda_g\) in mm`,
        formulas: r`successive minima (or maxima): \(\lambda_g/2\) apart (sheet §3)`,
        work: [r`null spacing \(=${p.n2.toFixed(2)}-${p.n1.toFixed(2)}=${n(p.n2 - p.n1)}\) mm \(=\lambda_g/2\)`,
          r`\(\lambda_g=2(${n(p.n2 - p.n1)})=${n(A.lg)}\) mm`],
        therefore: r`\(\lambda_g=${n(A.lg)}\) mm.`,
      }),
      draws: 'The guide wavelength is marked on the slot scale.', pulse: ['slot'],
    },
    {
      id: 'f', title: 'Frequency',
      do: r`Find the operating frequency from \(\lambda_g\) and \(a\).`,
      formula: [{ sheet: 'wg.lg', near: ['wg.vel', 'wg.fc', 'wg.beta'] }, { sheet: 'c.lambda', near: ['c.consts', 'wg.vel', 'c.eta'] }],
      fields: [F('f', r`\(f\)`, (p, A) => A.f, { unit: 'GHz' })],
      mistakes: [{ when: (v, p, A) => Math.abs(v.f - 300 / A.lg) < 0.02 * 300 / A.lg, say: r`\(c/\lambda_g\) treats the guide as free space. Add the cutoff term: \(f=c\sqrt{1/\lambda_g^2+1/(2a)^2}\).` }],
      hints: [r`The \(\lambda_0\), \(\lambda_g\), \(a\) line gives \(1/\lambda_0^2\) (lengths in metres); then \(f=c/\lambda_0\).`],
      working: (p, A) => W({
        given: r`\(\lambda_g=${n(A.lg)}\) mm \(=${n(A.lg / 1000)}\) m, \(a=${nt(p.a * 1000, 4)}\) mm, so \(2a=${n(2 * p.a)}\) m; TE\(_{10}\), air`,
        need: r`\(f\)`,
        formulas: [r`\(\dfrac{1}{\lambda_0^2}=\dfrac{1}{\lambda_g^2}+\dfrac{1}{(2a)^2}\) (TE\(_{10}\), air-filled) (sheet §2)`, r`\(\lambda=v/f\) (free space: \(v=c\)) (sheet §1)`],
        work: [r`\(\dfrac{1}{\lambda_g^2}=\dfrac{1}{${n(A.lg / 1000)}^2}=${n(1 / (A.lg / 1000) ** 2)}\) m\(^{-2}\)`,
          r`\(\dfrac{1}{(2a)^2}=\dfrac{1}{${n(2 * p.a)}^2}=${n(1 / (2 * p.a) ** 2)}\) m\(^{-2}\)`,
          r`\(\dfrac{1}{\lambda_0^2}=${n(1 / (A.lg / 1000) ** 2 + 1 / (2 * p.a) ** 2)}\) m\(^{-2}\), \(\ \lambda_0=${n(1 / Math.sqrt(1 / (A.lg / 1000) ** 2 + 1 / (2 * p.a) ** 2))}\) m`,
          r`\(f=\dfrac{c}{\lambda_0}=\dfrac{3\times10^8}{${n(1 / Math.sqrt(1 / (A.lg / 1000) ** 2 + 1 / (2 * p.a) ** 2))}}=${n(A.f)}\times10^9\) Hz`],
        therefore: r`\(f=${n(A.f)}\) GHz.`,
      }),
    },
    {
      id: 'zte', title: 'Wave impedance',
      do: r`Find \(Z_{\text{TE}_{10}}\) at this frequency.`,
      formula: { sheet: 'wg.zte', near: ['c.eta', 'wg.lg', 'wg.iface'] },
      fields: [F('zte', r`\(Z_{\text{TE}}\)`, (p, A) => A.zte, { unit: 'Ω' })],
      mistakes: [{ when: v => Math.abs(v.zte - 377) < 2, say: r`377 Ω is free space. In the guide \(Z_{\text{TE}}=\eta_0/\sqrt{1-(f_c/f)^2}\), larger.` }],
      hints: [r`The guide is air-filled: the air form of the TE impedance line. You already have \(\lambda_g\), and \(\lambda_0\) from the frequency step.`],
      working: (p, A) => W({
        given: r`\(\lambda_g=${n(A.lg)}\) mm, \(f=${n(A.f)}\) GHz, air-filled, so \(\eta_0=120\pi=377\ \Omega\)`,
        need: r`\(Z_{\text{TE}_{10}}\)`,
        formulas: r`in air, \(Z_{\text{TE}}=\eta_0\lambda_g/\lambda_0=\dfrac{\eta_0}{\sqrt{1-(f_c/f)^2}}\) (sheet §2)`,
        work: [r`\(\lambda_0=\dfrac{c}{f}=\dfrac{3\times10^8}{${n(A.f)}\times10^9}=${n(300 / A.f)}\) mm`,
          r`\(\dfrac{\lambda_g}{\lambda_0}=\dfrac{${n(A.lg)}}{${n(300 / A.f)}}=${n(A.lg * A.f / 300)}\)`,
          r`\(Z_{\text{TE}}=120\pi(${n(A.lg * A.f / 300)})=${n(A.zte)}\ \Omega\)`],
        therefore: r`\(Z_{\text{TE}}=${n(A.zte)}\ \Omega\): this is the guide's "\(Z_0\)".`,
      }),
    },
    {
      id: 'dmin', title: 'Shift of the minimum',
      do: p => r`The short's null at ${p.n1.toFixed(2)} mm stands for the load plane. How far toward the generator from it is the load's minimum (${p.xmin.toFixed(2)} mm)?`,
      formula: [{ sheet: 'tl.spacing', near: ['tl.dmax', 'tl.phimin', 'tl.zext'] }, { sheet: 'tl.vz', near: ['tl.gamma', 'tl.vmax', 'tl.dmax'] }],
      fields: [F('dmin', r`\(d_{\min}\)`, (p, A) => A.dmin, { unit: 'mm' })],
      hints: [r`The slot scale increases toward the generator. Measure from the short's null to the load's minimum; the pattern repeats every \(\lambda_g/2\) (spacing line), so remove whole half-wavelengths.`],
      working: (p, A) => {
        const raw = p.xmin - p.n1, k = Math.round((raw - A.dmin) / (A.lg / 2));
        return W({
          given: r`short's null at ${p.n1.toFixed(2)} mm, load minimum at ${p.xmin.toFixed(2)} mm, \(\lambda_g=${n(A.lg)}\) mm`,
          need: r`\(d_{\min}\), the distance from the load to its first minimum`,
          formulas: [r`\(V(z)\propto1+\Gamma_Le^{-j2\beta z}\) (\(z\) measured from the load) (sheet §3)`, r`successive minima (or maxima): \(\lambda_g/2\) apart (sheet §3)`],
          work: [r`a short has \(\Gamma_L=-1\): \(V(0)\propto1-1=0\), a null at the load plane`,
            r`the nulls repeat every \(\lambda_g/2\), so each null on the scale is an image of the load plane`,
            r`distance from the null to the load's minimum: \(${p.xmin.toFixed(2)}-${p.n1.toFixed(2)}=${n(raw)}\) mm`,
            ...(k ? [r`\(${n(raw)}${k > 0 ? '-' : '+'}${Math.abs(k)}(${n(A.lg / 2)})=${n(A.dmin)}\) mm`] : []),
            r`as a fraction: \(\dfrac{${n(A.dmin)}}{${n(A.lg)}}=${n(A.dmin / A.lg)}\lambda_g\)`],
          therefore: r`\(d_{\min}=${n(A.dmin)}\) mm \(=${n(A.dmin / A.lg)}\lambda_g\).`,
        });
      },
      draws: 'The shift is marked on the slot scale.', pulse: ['slot'],
    },
    {
      id: 'rot', title: 'Back to the load on the chart',
      do: r`From the load's minimum, find \(\Gamma_L\): click it on the chart and give its angle.`,
      formula: { sheet: 'tl.phimin', near: ['tl.dmax', 'tl.vz', 'tl.gamma'] },
      fields: [
        Pt('pL', r`\(\Gamma_L\) on the chart`, 'smith', (p, A) => A.G, { tol: { r: 0.04 }, constrain: (p, A) => ({ circle: [[0, 0], A.g] }) }),
        F('phi', r`\(\angle\Gamma_L\)`, (p, A) => A.phi, { unit: '°', mod: 360, tol: { abs: 0.5 }, graph: { abs: 2 } }),
      ],
      mistakes: [{ when: (v, p, A) => Number.isFinite(v.phi) && Math.abs(wrap(v.phi - (180 - A.rot))) < 1, say: 'That rotated clockwise, toward the generator. The load is the other way.' }],
      hints: [r`The load-phase-at-a-minimum line, with \(\beta=2\pi/\lambda_g\) and your \(d_{\min}\). On the chart: start at the minimum (left crossing) and turn counter-clockwise, toward the load, by \(2\beta d_{\min}\).`],
      working: (p, A) => W({
        given: r`\(|\Gamma_L|=${n(A.g)}\), \(d_{\min}=${n(A.dmin)}\) mm, \(\lambda_g=${n(A.lg)}\) mm`,
        need: r`\(\angle\Gamma_L=\phi_L\) (and the point on the chart)`,
        formulas: [r`at a voltage minimum: \(\phi_L=\pi+2\beta d_{\min}\) (sheet §3)`, r`\(\lambda_g=2\pi/\beta\) (sheet §2)`],
        work: [r`\(\beta=\dfrac{2\pi}{\lambda_g}\), so \(2\beta d_{\min}=4\pi\dfrac{d_{\min}}{\lambda_g}\) rad \(=720^\circ\cdot\dfrac{d_{\min}}{\lambda_g}\) (\(\pi\) rad \(=180^\circ\))`,
          r`\(2\beta d_{\min}=720^\circ\cdot\dfrac{${n(A.dmin)}}{${n(A.lg)}}=${n(A.rot)}^\circ\)`,
          ...(Math.abs(180 + A.rot - A.phi) > 1e-6 ? [r`rule: adding or subtracting \(360^\circ\) gives the same angle`] : []),
          r`\(\phi_L=180^\circ+${n(A.rot)}^\circ=${n(180 + A.rot)}^\circ${Math.abs(180 + A.rot - A.phi) > 1e-6 ? r`\equiv${n(A.phi)}^\circ` : ''}\)`,
          r`on the chart: from the minimum (\(180^\circ\)) turn counter-clockwise (toward the load) by \(${n(A.rot)}^\circ\)`],
        therefore: r`\(\Gamma_L=${n(A.g)}\angle${n(A.phi)}^\circ\).`,
      }),
      draws: 'The rotation to the load is drawn.', pulse: ['smith'],
    },
    {
      id: 'zl', title: 'Load impedance',
      do: r`Find the normalized \(z_L\) and the load impedance \(Z_L=z_LZ_{\text{TE}}\).`,
      formula: { sheet: 'tl.gamma', near: ['tl.phimin', 'tl.zext', 'tl.y'] },
      fields: [
        F('zr', r`\(\text{Re}\,z_L\)`, (p, A) => A.zr, { graph: { rel: 0.05 } }), F('zi', r`\(\text{Im}\,z_L\)`, (p, A) => A.zi, { graph: { rel: 0.06 } }),
        F('ZLr', r`\(R_L\)`, (p, A) => A.ZLr, { unit: 'Ω', graph: { rel: 0.05 } }), F('ZLi', r`\(X_L\)`, (p, A) => A.ZLi, { unit: 'Ω', graph: { rel: 0.06 } }),
      ],
      mistakes: [{ when: (v, p, A) => Math.abs(v.ZLr - 50 * A.zr) < 0.03 * 50 * A.zr || Math.abs(v.ZLr - 377 * A.zr) < 0.01 * 377 * A.zr, say: r`Denormalize with this guide's \(Z_{\text{TE}}\), not 50 Ω or 377 Ω.` }],
      hints: [r`Write \(\Gamma_L\) in rectangular form and use the second form of the \(\Gamma_L\) line divided by \(Z_0\) (here \(Z_{\text{TE}}\)) for \(z_L\); or read \(z\) at your point. Then multiply by \(Z_{\text{TE}}\).`],
      working: (p, A) => {
        const zl = zFromGammaLines(A.G, 1).map(s => s.replaceAll('Z_L', 'z_L').replace(r`z_L=1\cdot`, 'z_L=').replace(r`\ \Omega`, ''));
        return W({
          given: r`\(\Gamma_L=${n(A.g)}\angle${n(A.phi)}^\circ\), \(Z_{\text{TE}}=${n(A.zte)}\ \Omega\) (the guide's \(Z_0\))`,
          need: r`\(z_L\) and \(Z_L=R_L+jX_L\)`,
          formulas: r`\(\Gamma_L=|\Gamma_L|e^{j\phi_L},\qquad Z_L=Z_0\dfrac{1+\Gamma_L}{1-\Gamma_L}\) (sheet §3)`,
          work: [r`in the guide \(Z_0\to Z_{\text{TE}}\); divide by it: \(z_L=\dfrac{Z_L}{Z_{\text{TE}}}=\dfrac{1+\Gamma_L}{1-\Gamma_L}\)`,
            r`rule (Euler): \(e^{j\phi}=\cos\phi+j\sin\phi\)`,
            r`\(\Gamma_L=${n(A.g)}\cos(${n(A.phi)}^\circ)+j\,${n(A.g)}\sin(${n(A.phi)}^\circ)\)`, zl[0],
            RULES_CX[0], zl[1], RULES_CX[1], ...splitEq(zl[2]), r`back to rectangular with Euler again:`, ...splitEq(zl[3]),
            r`\(Z_L=z_LZ_{\text{TE}}=(${zTex([A.zr, A.zi])})(${n(A.zte)})\)`, r`\(=${zTex([A.ZLr, A.ZLi])}\ \Omega\)`],
          therefore: r`\(z_L=${zTex([A.zr, A.zi])}\) and \(Z_L=${zTex([A.ZLr, A.ZLi])}\ \Omega\).`,
        });
      },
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
    r`\(\phi_L=\pi+2\beta d_{\min}\), \(d_{\min}\) from the load plane to the load's minimum; then \(z_L=(1+\Gamma_L)/(1-\Gamma_L)\) and \(Z_L=z_LZ_{\text{TE}}\).`,
  ],
};
