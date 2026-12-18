// ELEC 4503 practice 2.6: load impedance in a waveguide from a slotted-line measurement (short first, then the load).
// Daily numbers: Finals Daily Problems, ELEC 4503 Day 8.
import { F, W, Pt, n, nt, pick, rf, css, frame, line, text, mark } from '../../../playground/kit.js';
import { smithPlot, zTex, zChart, COOKBOOK, WHY } from '../common.js';

const r = String.raw;
const rad = d => (d * Math.PI) / 180, deg = x => (x * 180) / Math.PI;
const wrap = d => ((((d + 180) % 360) + 360) % 360) - 180;
const angOf = v => deg(Math.atan2(v[1], v[0]));

function solve(p) {
  const s = p.Vmax / p.Vmin, g = rf.gammaFromS(s), lg = 2 * (p.n2 - p.n1);          // mm
  const f = rf.C0 * Math.sqrt(1 / (lg / 1000) ** 2 + 1 / (2 * p.a) ** 2);
  const fc = rf.C0 / (2 * p.a), zte = rf.ETA0 / Math.sqrt(1 - (fc / f) ** 2);
  const dmin = (((p.xmin - p.n1) % (lg / 2)) + lg / 2) % (lg / 2), dl = dmin / lg;     // dl: the same distance in guide wavelengths
  const rot = 720 * dl, phi = wrap(180 + rot);
  const G = [g * Math.cos(rad(phi)), g * Math.sin(rad(phi))], z = rf.zFromGamma(G, 1);
  return { s, g, lg, f: f / 1e9, fc: fc / 1e9, zte, dmin, dl, rot, phi, G, zr: z[0], zi: z[1], ZLr: z[0] * zte, ZLi: z[1] * zte };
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
    with the load, the ratio draws the VSWR circle on the Smith chart and the shift of the minimum from those marks says how far to turn round it, back to the load.
    In a guide \(Z_{\text{TE}}\) plays the part of \(Z_0\). It is Prob. 2.4 again, with a waveguide's \(\lambda_g\) and impedance.`,
  insights: {
    s: (p, A) => r`VSWR ${nt(A.s, 4)}, \(|\Gamma|=${nt(A.g, 4)}\): ${nt(100 * A.g * A.g, 3)} % of the power is reflected by this load. Every point of the guide, the load included, is on this one circle; the rest of the problem is finding where on it.`,
    lg: (p, A) => r`\(\lambda_g=${nt(A.lg, 4)}\) mm. A short's nulls are \(\lambda_g/2\) apart, and each one is an image of the load plane: a load measured "at" ${p.n1.toFixed(2)} mm is electrically at the flange.`,
    f: (p, A) => r`\(f=${nt(A.f, 4)}\) GHz, inside the ${p.name} band (TE\(_{10}\) cutoff ${nt(A.fc, 4)} GHz). The slotted line is a frequency meter too.`,
    zte: (p, A) => r`\(Z_{\text{TE}}=${nt(A.zte, 4)}\ \Omega\): this, not 377 Ω and not 50 Ω, is the "\(Z_0\)" the load is compared against in this guide, and what the chart's \(z\) is multiplied by at the end.`,
    dmin: (p, A) => r`The load's minimum sits ${nt(A.dmin, 4)} mm \(=${nt(A.dl, 3)}\lambda_g\) on the generator side of the load plane. On the chart that is ${nt(A.dl, 3)} on a rim scale: about ${nt(A.dl / 0.5 * 100, 2)} % of a full turn.`,
    start: (p, A) => r`At the minimum the guide looks like a plain resistance, \(Z_{\text{TE}}/S=${nt(A.zte / A.s, 4)}\ \Omega\). That is the one point of the circle you know without any arithmetic: the measurement starts every Smith-chart solution there.`,
    rot: (p, A) => r`${nt(A.dl, 3)}\(\lambda_g\) counter-clockwise from the minimum. Had the minimum been right at the load plane (\(d=0\)) the load would be a resistor below \(Z_{\text{TE}}\); a quarter guide wavelength away (half a turn), one above it.`,
    zl: (p, A) => r`\(Z_L=${nt(A.ZLr, 4)}${A.ZLi < 0 ? '-' : '+'}j${nt(Math.abs(A.ZLi), 4)}\ \Omega\): ${A.ZLi < 0 ? 'capacitive (bottom half of the chart)' : 'inductive (top half of the chart)'}. In a guide this is matched with an iris or a tuning screw that adds the opposite susceptance at the right distance.`,
  },

  steps: [
    {
      id: 's', title: 'VSWR circle',
      do: r`From the load's \(V_{\max}\) and \(V_{\min}\), find the VSWR and \(|\Gamma_L|\). Where does the load's VSWR circle cross the right-hand axis of the chart? Mark it.`,
      formula: { sheet: 'tl.vswr', near: ['tl.vmax', 'tl.zext', 'tl.loss'] },
      derivation: WHY.circle,
      fields: [F('s', r`\(S\)`, (p, A) => A.s), F('g', r`\(|\Gamma_L|\)`, (p, A) => A.g),
        Pt('pS', 'right-hand crossing', 'smith', (p, A) => [A.g, 0], { tol: { r: 0.03 }, compare: 'x', constrain: () => ({ y: 0 }) })],
      mistakes: [{ when: v => Array.isArray(v.pS) && v.pS[0] < 0, say: r`That is the left crossing, \(r=1/S\). The compass opens to \(r=S\), on the right of the centre.` }],
      hints: [r`Both forms of the VSWR line: the first with the two readings, the last solved for \(|\Gamma_L|\). On the chart the compass goes on the centre; which printed \(r\) on the right-hand axis does the pencil pass through?`],
      working: (p, A) => W({
        given: r`load: \(V_{\max}=${p.Vmax}\), \(V_{\min}=${p.Vmin}\)`,
        need: r`\(S\), \(|\Gamma_L|\) and the VSWR circle`,
        formulas: r`\(S=\dfrac{V_{\max}}{V_{\min}}=\dfrac{1+|\Gamma_L|}{1-|\Gamma_L|},\qquad |\Gamma_L|=\dfrac{S-1}{S+1}\) (sheet §3)`,
        work: [r`\(S=\dfrac{${p.Vmax}}{${p.Vmin}}=${n(A.s)}\)`, r`\(|\Gamma_L|=\dfrac{${n(A.s)}-1}{${n(A.s)}+1}=\dfrac{${n(A.s - 1)}}{${n(A.s + 1)}}=${n(A.g)}\)`,
          r`Step 2 (VSWR circle): compass on the centre, opened to \(r=S=${n(A.s)}\) on the right-hand axis; draw the circle`,
          r`its radius is \(|\Gamma_L|=${n(A.g)}\) of the chart's radius (rim \(=1\))`],
        therefore: r`\(S=${n(A.s)}\), \(|\Gamma_L|=${n(A.g)}\): the load is somewhere on the circle through \(r=${n(A.s)}\).`,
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
      do: p => r`The short's null at ${p.n1.toFixed(2)} mm stands for the load plane. How far toward the generator from it is the load's minimum (${p.xmin.toFixed(2)} mm), in mm and in guide wavelengths?`,
      formula: [{ sheet: 'tl.spacing', near: ['tl.dmax', 'tl.phimin', 'tl.zext'] }, { sheet: 'tl.vz', near: ['tl.gamma', 'tl.vmax', 'tl.dmax'] }],
      fields: [F('dmin', r`\(d_{\min}\)`, (p, A) => A.dmin, { unit: 'mm' }), F('dl', r`\(d_{\min}/\lambda_g\)`, (p, A) => A.dl)],
      mistakes: [{ when: (v, p, A) => Math.abs(v.dl - A.dmin / (A.lg / 2)) < 0.01, say: r`That divides by \(\lambda_g/2\). The rim scales count in whole \(\lambda_g\): divide by \(\lambda_g\).` }],
      hints: [r`The slot scale increases toward the generator. Measure from the short's null to the load's minimum; the pattern repeats every \(\lambda_g/2\) (spacing line), so remove whole half-wavelengths. The chart's rim counts in \(\lambda_g\).`],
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
            r`rule: the chart's rim scales count in wavelengths (\(\lambda_g\) in a guide), so divide by \(\lambda_g\)`,
            r`\(\dfrac{d_{\min}}{\lambda_g}=\dfrac{${n(A.dmin)}}{${n(A.lg)}}=${n(A.dl)}\)`],
          therefore: r`\(d_{\min}=${n(A.dmin)}\) mm \(=${n(A.dl)}\lambda_g\).`,
        });
      },
      draws: 'The shift is marked on the slot scale.', pulse: ['slot'],
    },
    {
      id: 'start', title: 'Start at the minimum',
      do: r`Where on the chart is the load's voltage minimum? Mark it, and give the normalized impedance \(z\) there.`,
      formula: { sheet: 'tl.zext', near: ['tl.spacing', 'tl.vswr', 'tl.vmax'] },
      derivation: WHY.ends,
      fields: [
        Pt('pmin', r`\(V_{\min}\) on the chart`, 'smith', (p, A) => [-A.g, 0], { tol: { r: 0.03 }, constrain: (p, A) => ({ circle: [[0, 0], A.g] }) }),
        F('rmin', r`\(z\) at \(V_{\min}\)`, (p, A) => 1 / A.s, { graph: { rel: 0.04 } }),
      ],
      mistakes: [{ when: v => Array.isArray(v.pmin) && v.pmin[0] > 0, say: r`That side is a voltage maximum (\(r=S\)). At a minimum the reflected wave opposes the incident one: \(\Gamma\) is negative real.` },
        { when: (v, p, A) => Math.abs(v.rmin - A.s) < 0.02 * A.s, say: r`That is \(z\) at the maximum. At the minimum the line looks like \(Z_0/S\).` }],
      hints: [r`At a voltage minimum the incident and reflected waves are in opposition, so \(\Gamma\) is negative and real. The impedance-at-the-extremes line gives the \(r\) printed there.`],
      working: (p, A) => W({
        given: r`the VSWR circle through \(r=S=${n(A.s)}\)`,
        need: r`the load's \(V_{\min}\) on the chart, and \(z\) there`,
        formulas: r`at a \(V_{\max}\): \(Z=SZ_0\); at a \(V_{\min}\): \(Z=Z_0/S\) (real) (sheet §3)`,
        work: [r`Step 3 (start point): \(V_{\min}\) is the LEFT crossing of the circle with the horizontal axis`,
          r`there \(z=\dfrac{Z_0/S}{Z_0}=\dfrac{1}{S}=\dfrac{1}{${n(A.s)}}=${n(1 / A.s)}\): the printed \(r\) at the crossing`,
          r`(the right crossing, \(r=S=${n(A.s)}\), is a \(V_{\max}\))`],
        therefore: r`start at the left crossing, \(z=${n(1 / A.s)}\).`,
      }),
      draws: 'Your pencil is on V min.', pulse: ['smith'],
    },
    {
      id: 'rot', title: 'Rotate back to the load',
      do: r`The load plane is \(d_{\min}\) from that minimum, on the load side. Mark the load on the chart.`,
      formula: { sheet: 'tl.spacing', near: ['tl.dmax', 'tl.phimin', 'tl.vz'] },
      derivation: WHY.rotate,
      fields: [Pt('pL', r`\(z_L\) on the chart`, 'smith', (p, A) => A.G, { tol: { r: 0.04 }, constrain: (p, A) => ({ circle: [[0, 0], A.g] }) })],
      mistakes: [
        { when: (v, p, A) => Array.isArray(v.pL) && Math.abs(wrap(angOf(v.pL) - (180 - A.rot))) < 6 && Math.abs(wrap(2 * A.rot)) > 12, say: r`That went clockwise, toward the generator. The load is the other way: counter-clockwise, on the "wavelengths toward load" scale.` },
        { when: (v, p, A) => Array.isArray(v.pL) && Math.abs(wrap(angOf(v.pL) - (180 + A.rot / 2))) < 6, say: r`Half the turn it should be: a full turn of the chart is \(\lambda_g/2\), and the rim scale already counts in \(\lambda_g\). Turn by \(d_{\min}/\lambda_g\) on the scale.` },
      ],
      hints: [r`Which rim scale counts toward the load, and what does it read at your starting point? Add \(d_{\min}/\lambda_g\) on it, then draw the pencil line from the centre to that mark.`],
      working: (p, A) => W({
        given: r`start: \(V_{\min}\), the left crossing; \(d_{\min}=${n(A.dmin)}\) mm \(=${n(A.dl)}\lambda_g\) on the load side`,
        need: r`the load \(z_L\) on the chart`,
        formulas: r`successive minima (or maxima): \(\lambda_g/2\) apart (sheet §3), so a full turn of the chart is \(\lambda_g/2\)`,
        work: [r`Step 4 (rotate): toward the LOAD is counter-clockwise, the "wavelengths toward load" scale (outer)`,
          r`the left crossing reads \(0\) on it; \(0+${n(A.dl)}=${n(A.dl)}\)`,
          r`pencil line from the centre to \(${n(A.dl)}\) on the outer scale; the load is where it cuts the circle`,
          r`(as an angle: \(720^\circ\times${n(A.dl)}=${n(A.rot)}^\circ\) counter-clockwise from the left crossing)`],
        therefore: r`the load is the point of the circle at \(${n(A.dl)}\) on the "toward load" scale.`,
      }),
      draws: 'The rotation to the load is drawn.', pulse: ['smith'],
    },
    {
      id: 'zl', title: 'Read the load',
      do: r`What are the normalized load \(z_L\) and the load impedance \(Z_L\)?`,
      formula: { sheet: 'tl.gamma', near: ['tl.phimin', 'tl.zext', 'tl.y'] },
      derivation: WHY.chart,
      fields: [
        F('zr', r`\(r_L\)`, (p, A) => A.zr, { graph: { rel: 0.05 } }), F('zi', r`\(x_L\)`, (p, A) => A.zi, { graph: { rel: 0.06 } }),
        F('ZLr', r`\(R_L\)`, (p, A) => A.ZLr, { unit: 'Ω', graph: { rel: 0.05 } }), F('ZLi', r`\(X_L\)`, (p, A) => A.ZLi, { unit: 'Ω', graph: { rel: 0.06 } }),
      ],
      mistakes: [{ when: (v, p, A) => Math.abs(v.ZLr - 50 * A.zr) < 0.03 * 50 * A.zr || Math.abs(v.ZLr - 377 * A.zr) < 0.01 * 377 * A.zr, say: r`Denormalize with this guide's \(Z_{\text{TE}}\), not 50 Ω or 377 Ω.` },
        { when: (v, p, A) => Math.abs(v.zi + A.zi) < 0.06 * Math.abs(A.zi), say: 'The sign of x: arcs in the top half are +x (inductive), in the bottom half −x (capacitive).' }],
      hints: [r`Follow the \(r\) circle and the \(x\) arc through your point to their printed numbers (top half \(+x\), bottom half \(-x\)). The chart is the second form of the \(\Gamma_L\) line divided by \(Z_0\); in a guide \(Z_0\) is \(Z_{\text{TE}}\).`],
      working: (p, A) => W({
        given: r`the load's point on the chart; \(Z_{\text{TE}}=${n(A.zte)}\ \Omega\) (the guide's \(Z_0\))`,
        need: r`\(z_L\) and \(Z_L=R_L+jX_L\)`,
        formulas: r`\(Z_L=Z_0\dfrac{1+\Gamma_L}{1-\Gamma_L}\), so the chart prints \(z_L=Z_L/Z_0\) (sheet §3)`,
        work: [r`Step 5 (read): the \(r\) circle through the point is \(r\approx${n(A.zr, 3)}\)`,
          r`the \(x\) arc through it is \(x\approx${n(A.zi, 3)}\) (${A.zi < 0 ? 'bottom half: negative' : 'top half: positive'})`,
          r`\(z_L=${zTex([A.zr, A.zi])}\)`,
          r`in the guide \(Z_0\to Z_{\text{TE}}\): \(Z_L=Z_{\text{TE}}z_L=${n(A.zte)}(${zTex([A.zr, A.zi])})\)`,
          r`\(=${zTex([A.ZLr, A.ZLi])}\ \Omega\)`],
        therefore: r`\(z_L=${zTex([A.zr, A.zi])}\) and \(Z_L=${zTex([A.ZLr, A.ZLi])}\ \Omega\).`,
      }),
      draws: 'The r circle and x arc through the load are drawn.', pulse: ['smith'],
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
      id: 'smith', title: 'Smith chart (normalized to Z_TE)', h: 560, hover: 'gamma', measure: true, z0: ({ A }) => A.zte,
      legend: [['--d', 'VSWR circle (step 2)'], ['--c', 'start: V min (step 3)'], ['--b', 'rotation toward the load (step 4)'], ['--a', 'load, read r and x (step 5)']],
      draw(cv, { p, A, v, done, fin }) {
        if (fin) A = solve({ ...p, xmin: v.xm });
        const o = { circles: [], points: [], rots: [], reads: [] };
        if (done('s')) { o.circles.push(A.g); o.points.push({ g: [A.g, 0], label: `r = S = ${nt(A.s, 3)}`, col: css('--d'), below: false }); }
        if (done('start')) o.points.push({ g: [-A.g, 0], label: `START: V min, r = 1/S = ${nt(1 / A.s, 3)}`, col: css('--c') });
        if (done('rot')) {
          o.rots.push({ g: A.g, from: 180, sweep: -A.rot, label: `${nt(A.dl, 3)} λg toward load` });
          o.points.push({ g: A.G, label: done('zl') ? `LOAD z = ${zChart([A.zr, A.zi])}` : 'LOAD', col: css('--a') });
        }
        if (done('zl')) o.reads.push({ g: A.G, col: css('--a') });
        return smithPlot(cv, o);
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
    ...COOKBOOK,
    r`Short's nulls: \(\lambda_g/2\) apart, each an image of the load plane; \(d_{\min}\) is measured from one of them to the load's minimum.`,
    r`\(f=c\sqrt{1/\lambda_g^2+1/(2a)^2}\); \(Z_0\to Z_{\text{TE}}\) in a guide.`,
  ],
};
