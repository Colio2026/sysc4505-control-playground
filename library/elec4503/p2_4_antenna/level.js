// ELEC 4503 practice 2.4: an antenna's impedance from the VSWR and where the standing-wave extremes are, on the Smith chart.
// Daily numbers: Finals Daily Problems, ELEC 4503 Day 7 (minima instead of maxima).
import { F, W, Pt, n, nt, pick, rf, css } from '../../../playground/kit.js';
import { smithPlot, swPlot, zChart, COOKBOOK, WHY } from '../common.js';

const r = String.raw;
const deg = x => (x * 180) / Math.PI;
const wrap = d => ((((d + 180) % 360) + 360) % 360) - 180;
const angOf = v => deg(Math.atan2(v[1], v[0]));
const zTex = z => `${n(z[0])}${z[1] < 0 ? '-' : '+'}j${n(Math.abs(z[1]))}`;

function solve(p) {
  const lam = 2 * p.sep, g = rf.gammaFromS(p.s), dl = p.dnear / lam;                  // dl: the distance in wavelengths
  const rotDeg = 720 * dl;                                                             // from the measured extremum back to the load
  const startDeg = p.kind === 'max' ? 0 : 180, w0 = p.kind === 'max' ? 0.25 : 0;      // the start, as an angle and on the rim scales
  const phi = wrap(startDeg + rotDeg);
  const G = [g * Math.cos((phi * Math.PI) / 180), g * Math.sin((phi * Math.PI) / 180)];
  const z = rf.zFromGamma(G, 1);
  return { lam, f: 3e10 / lam / 1e6, g, dl, rotDeg, w0, wl: (w0 + dl) % 0.5, phi, G, zr: z[0], zi: z[1], ZLre: z[0] * p.Z0, ZLim: z[1] * p.Z0, rE: p.kind === 'max' ? p.s : 1 / p.s, start: [p.kind === 'max' ? g : -g, 0] };
}

const dK = p => (p.kind === 'max' ? r`d_{\max}` : r`d_{\min}`);
const Vk = p => (p.kind === 'max' ? r`V_{\max}` : r`V_{\min}`);
const word = p => (p.kind === 'max' ? 'maxima' : 'minima'), one = p => (p.kind === 'max' ? 'maximum' : 'minimum');

export default {
  id: 'p2_4',
  title: 'Antenna impedance from a standing wave',
  source: 'Practice §2 Prob 4 · daily numbers: Day 7',
  tagline: 'You cannot put an ohmmeter on an antenna at RF. You measure the standing wave it makes on the feed line, and run the Smith chart backwards to the load.',
  params: {
    pdfLabel: 'Practice numbers',
    pdf: { Z0: 75, s: 2, sep: 60, kind: 'max', dnear: 10 },
    variants: { daily: { label: 'Daily numbers', p: { Z0: 50, s: 3, sep: 40, kind: 'min', dnear: 12 } } },
    remix: rng => {
      const sep = pick(rng, [20, 25, 30, 40, 50, 60]);
      return { Z0: pick(rng, [50, 75]), s: pick(rng, [1.5, 2, 2.5, 3, 4]), sep, kind: rng() < 0.5 ? 'max' : 'min', dnear: Math.round(sep * pick(rng, [0.1, 0.2, 0.3, 0.4, 0.6, 0.7, 0.8, 0.9])) };
    },
  },
  key: { lam: 120, f: 250, g: 0.3333, phi: 60, ZLre: 85.71, ZLim: 55.67 },
  keys: { daily: { lam: 80, f: 375, g: 0.5, phi: -72, ZLre: 39.85, ZLim: -50.54 } },
  solve,

  problem: p => r`<p>An antenna is fed by a ${p.Z0} Ω air line. The measured VSWR is ${p.s}; adjacent voltage ${word(p)} are ${p.sep} cm apart,
    and the ${one(p)} nearest the antenna is ${p.dnear} cm from it. Find the frequency, the reflection coefficient at the antenna and its impedance \(Z_L\).</p>`,

  intro: r`An antenna's input impedance decides how much transmitter power it accepts, but at RF it cannot be measured at its terminals directly.
    What can be measured is the standing wave on the feed: its ratio draws the VSWR circle on the Smith chart, its spacing gives \(\lambda\), and the position of one extreme says where to start on the circle and how far to turn.
    Walking from that extreme back to the antenna turns three measurements into \(Z_L\) with a compass and the rim scale. The same procedure, in a waveguide, is Prob. 2.6.`,
  insights: {
    lam: (p, A) => r`Adjacent ${word(p)} are \(\lambda/2\) apart, so \(\lambda=${nt(A.lam, 4)}\) cm and \(f=${nt(A.f, 4)}\) MHz. The spacing of the pattern is a frequency meter.`,
    g: (p, A) => r`\(|\Gamma|=${nt(A.g, 4)}\): the antenna reflects ${nt(100 * A.g * A.g, 3)} % of the power. This fixes the circle; the position of the ${one(p)} fixes where on it.`,
    start: (p, A) => r`At the ${one(p)} the feed line looks like a plain resistance, \(${p.kind === 'max' ? 'SZ_0' : 'Z_0/S'}=${nt(A.rE * p.Z0, 4)}\ \Omega\). It is the only point of the circle the measurement pins down directly.`,
    rot: (p, A) => r`${p.dnear} cm is \(${nt(A.dl, 3)}\lambda\): ${nt(A.dl / 0.5 * 100, 3)} % of a full turn, counter-clockwise because the antenna is on the load side of the ${one(p)}.`,
    zl: (p, A) => r`\(Z_L=${nt(A.ZLre, 4)}${A.ZLim < 0 ? '-' : '+'}j${nt(Math.abs(A.ZLim), 4)}\ \Omega\): ${A.ZLim > 0 ? 'inductive (top half), so the antenna is a little long for this frequency' : 'capacitive (bottom half), so the antenna is a little short for this frequency'}. A matching network has to cancel that reactance and transform the resistance to ${p.Z0} Ω.`,
  },

  steps: [
    {
      id: 'lam', title: 'Wavelength and frequency',
      do: p => r`Adjacent ${word(p)} are ${p.sep} cm apart. Find \(\lambda\) and the frequency (air line).`,
      formula: [{ sheet: 'tl.spacing', near: ['tl.dmax', 'tl.vswr', 'tl.zext'] }, { sheet: 'c.lambda', near: ['c.eta', 'c.db', 'c.consts'] }],
      fields: [F('lam', r`\(\lambda\)`, (p, A) => A.lam, { unit: 'cm' }), F('f', r`\(f\)`, (p, A) => A.f, { unit: 'MHz' })],
      mistakes: [{ when: (v, p) => Math.abs(v.lam - p.sep) < 0.5, say: r`Adjacent extremes of the same kind are \(\lambda/2\) apart, not \(\lambda\): the standing wave repeats twice per wavelength.` }],
      hints: [p => r`The spacing line says how far apart successive ${word(p)} are in wavelengths. Then \(\lambda=v/f\) with \(v=c\) (air line), solved for \(f\).`],
      working: (p, A) => W({
        given: r`adjacent ${word(p)} ${p.sep} cm apart; air line, so \(v=c=3\times10^8\) m/s`,
        need: r`\(\lambda\) and \(f\)`,
        formulas: [r`successive minima (or maxima): \(\lambda_g/2\) apart (sheet §3)`, r`\(\lambda=v/f\) (free space: \(v=c\)) (sheet §1)`],
        work: [r`on a TEM line \(\lambda_g=\lambda\): \(\ \dfrac{\lambda}{2}=${p.sep}\) cm`,
          r`\(\lambda=2(${p.sep})=${n(A.lam)}\) cm \(=${n(A.lam / 100)}\) m`,
          r`\(\lambda=\dfrac{c}{f}\ \Rightarrow\ f=\dfrac{c}{\lambda}\)`,
          r`\(f=\dfrac{3\times10^8}{${n(A.lam / 100)}}=${n(A.f)}\times10^6\) Hz \(=${n(A.f)}\) MHz`],
        therefore: r`\(\lambda=${n(A.lam)}\) cm and \(f=${n(A.f)}\) MHz.`,
      }),
      draws: 'The measured standing wave is drawn.', pulse: ['sw'],
    },
    {
      id: 'g', title: 'VSWR circle',
      do: p => r`From VSWR \(=${p.s}\), find \(|\Gamma_L|\). Where does the VSWR circle cross the right-hand axis of the chart? Mark it.`,
      formula: { sheet: 'tl.vswr', near: ['tl.vmax', 'tl.zext', 'tl.gamma'] },
      derivation: WHY.circle,
      fields: [F('g', r`\(|\Gamma_L|\)`, (p, A) => A.g),
        Pt('pS', 'right-hand crossing', 'smith', (p, A) => [A.g, 0], { tol: { r: 0.03 }, compare: 'x', constrain: () => ({ y: 0 }) })],
      mistakes: [{ when: (v, p) => Math.abs(v.g - (p.s + 1) / (p.s - 1)) < 0.02, say: r`Upside down: \(|\Gamma|=(S-1)/(S+1)\), always below 1.` },
        { when: v => Array.isArray(v.pS) && v.pS[0] < 0, say: r`That is the left crossing, \(r=1/S\). The compass opens to \(r=S\), on the right of the centre.` }],
      hints: [r`The VSWR line has a second form, solved for \(|\Gamma_L|\). On the chart the compass goes on the centre; which printed \(r\) on the right-hand axis does the pencil pass through?`],
      working: (p, A) => W({
        given: r`\(S=${p.s}\)`,
        need: r`\(|\Gamma_L|\) and the VSWR circle`,
        formulas: r`\(S=\dfrac{1+|\Gamma_L|}{1-|\Gamma_L|},\qquad |\Gamma_L|=\dfrac{S-1}{S+1}\) (sheet §3)`,
        work: [r`\(|\Gamma_L|=\dfrac{${p.s}-1}{${p.s}+1}=\dfrac{${n(p.s - 1)}}{${n(p.s + 1)}}=${n(A.g)}\)`,
          r`Step 2 (VSWR circle): compass on the centre, opened to \(r=S=${p.s}\) on the right-hand axis; draw the circle`,
          r`its radius is \(|\Gamma_L|=${n(A.g)}\) of the chart's radius (rim \(=1\))`],
        therefore: r`\(|\Gamma_L|=${n(A.g)}\): the antenna is somewhere on the circle through \(r=${p.s}\).`,
      }),
      draws: 'The VSWR circle is on the chart.', pulse: ['smith'],
    },
    {
      id: 'start', title: p => `Start at the ${one(p)}`,
      do: p => r`Where on the chart is the measured voltage ${one(p)}? Mark it, and give the normalized impedance \(z\) there.`,
      formula: { sheet: 'tl.zext', near: ['tl.spacing', 'tl.vswr', 'tl.vmax'] },
      derivation: WHY.ends,
      fields: [
        Pt('pE', p => r`\(${Vk(p)}\) on the chart`, 'smith', (p, A) => A.start, { tol: { r: 0.03 }, constrain: (p, A) => ({ circle: [[0, 0], A.g] }) }),
        F('rE', p => r`\(z\) at \(${Vk(p)}\)`, (p, A) => A.rE, { graph: { rel: 0.04 } }),
      ],
      mistakes: [{ when: (v, p, A) => Array.isArray(v.pE) && Math.sign(v.pE[0]) === -Math.sign(A.start[0]), say: (v, p) => (p.kind === 'max' ? r`That side is a voltage minimum (\(r=1/S\)). At a maximum the reflected wave adds to the incident one: \(\Gamma\) is positive real.` : r`That side is a voltage maximum (\(r=S\)). At a minimum the reflected wave opposes the incident one: \(\Gamma\) is negative real.`) },
        { when: (v, p, A) => Math.abs(v.rE - 1 / A.rE) < 0.02 / A.rE, say: (v, p) => `That is z at the other extreme. At a voltage ${one(p)} the line looks like ${p.kind === 'max' ? 'S·Z0' : 'Z0/S'}.` }],
      hints: [p => r`At a voltage ${one(p)} the incident and reflected waves are ${p.kind === 'max' ? r`in step, so \(\Gamma\) is positive` : r`in opposition, so \(\Gamma\) is negative`} and real. The impedance-at-the-extremes line gives the \(r\) printed there.`],
      working: (p, A) => W({
        given: r`the VSWR circle through \(r=S=${p.s}\)`,
        need: r`the measured \(${Vk(p)}\) on the chart, and \(z\) there`,
        formulas: r`at a \(V_{\max}\): \(Z=SZ_0\); at a \(V_{\min}\): \(Z=Z_0/S\) (real) (sheet §3)`,
        work: p.kind === 'max'
          ? [r`Step 3 (start point): \(V_{\max}\) is the RIGHT crossing of the circle with the horizontal axis`,
            r`there \(z=\dfrac{SZ_0}{Z_0}=S=${p.s}\): the printed \(r\) at the crossing`]
          : [r`Step 3 (start point): \(V_{\min}\) is the LEFT crossing of the circle with the horizontal axis`,
            r`there \(z=\dfrac{Z_0/S}{Z_0}=\dfrac{1}{S}=\dfrac{1}{${p.s}}=${n(A.rE)}\): the printed \(r\) at the crossing`],
        therefore: r`start at the ${p.kind === 'max' ? 'right' : 'left'} crossing, \(z=${n(A.rE)}\).`,
      }),
      draws: p => `Your pencil is on V ${p.kind}.`, pulse: ['smith'],
    },
    {
      id: 'rot', title: 'Rotate back to the antenna',
      do: p => r`The antenna is ${p.dnear} cm from that ${one(p)}, on the load side. How far is that in wavelengths? Mark the antenna on the chart.`,
      formula: { sheet: 'tl.spacing', near: ['tl.dmax', 'tl.phimin', 'tl.vz'] },
      derivation: WHY.rotate,
      fields: [F('dl', p => r`\(${dK(p)}/\lambda\)`, (p, A) => A.dl),
        Pt('pL', r`\(z_L\) on the chart`, 'smith', (p, A) => A.G, { tol: { r: 0.04 }, constrain: (p, A) => ({ circle: [[0, 0], A.g] }) })],
      mistakes: [
        { when: (v, p, A) => Math.abs(v.dl - 2 * A.dl) < 0.01, say: r`That divides by \(\lambda/2\). The rim scales count in whole wavelengths: divide by \(\lambda\).` },
        { when: (v, p, A) => Array.isArray(v.pL) && Math.abs(wrap(angOf(v.pL) - (A.w0 ? 0 : 180) + A.rotDeg)) < 6 && Math.abs(wrap(2 * A.rotDeg)) > 12, say: r`That went clockwise, toward the generator. The antenna is the other way: counter-clockwise, on the "wavelengths toward load" scale.` },
      ],
      hints: [p => r`Which rim scale counts toward the load, and what does it read at the ${one(p)}? Add your \(${dK(p)}/\lambda\) on it, then draw the pencil line from the centre to that mark.`],
      working: (p, A) => W({
        given: r`start: \(${Vk(p)}\), the ${p.kind === 'max' ? 'right' : 'left'} crossing; \(${dK(p)}=${p.dnear}\) cm, \(\lambda=${n(A.lam)}\) cm`,
        need: r`the antenna \(z_L\) on the chart`,
        formulas: r`successive minima (or maxima): \(\lambda/2\) apart (sheet §3), so a full turn of the chart is \(\lambda/2\)`,
        work: [r`rule: the rim scales count in wavelengths, so divide by \(\lambda\): \(\dfrac{${p.dnear}}{${n(A.lam)}}=${n(A.dl)}\lambda\)`,
          r`Step 4 (rotate): toward the LOAD is counter-clockwise, the "wavelengths toward load" scale (outer)`,
          r`the ${p.kind === 'max' ? 'right' : 'left'} crossing reads \(${n(A.w0)}\) on it; \(${n(A.w0)}+${n(A.dl)}=${n(A.w0 + A.dl)}\)${A.w0 + A.dl >= 0.5 ? r`\(\equiv${n(A.wl)}\) (one full turn is 0.5)` : ''}`,
          r`pencil line from the centre to \(${n(A.wl)}\) on the outer scale; the antenna is where it cuts the circle`,
          r`(as an angle: \(720^\circ\times${n(A.dl)}=${n(A.rotDeg)}^\circ\) counter-clockwise from the start)`],
        therefore: r`the antenna is the point of the circle at \(${n(A.wl)}\) on the "toward load" scale.`,
      }),
      draws: 'The walk back to the antenna is drawn.', pulse: ['smith'],
    },
    {
      id: 'zl', title: 'Read the antenna impedance',
      do: r`What are the normalized \(z_L\) and the antenna impedance \(Z_L\)?`,
      formula: { sheet: 'tl.gamma', near: ['tl.phimin', 'tl.zext', 'tl.y'] },
      derivation: WHY.chart,
      fields: [F('zr', r`\(r_L\)`, (p, A) => A.zr, { graph: { rel: 0.05 } }), F('zi', r`\(x_L\)`, (p, A) => A.zi, { graph: { rel: 0.06 } }),
        F('ZLre', r`\(R_L\)`, (p, A) => A.ZLre, { unit: 'Ω', graph: { rel: 0.05 } }), F('ZLim', r`\(X_L\)`, (p, A) => A.ZLim, { unit: 'Ω', graph: { rel: 0.06 } })],
      mistakes: [{ when: (v, p, A) => Math.abs(v.zi + A.zi) < 0.06 * Math.abs(A.zi) || Math.abs(v.ZLim + A.ZLim) < 0.06 * Math.abs(A.ZLim), say: 'The reactance has the wrong sign: the top half of the chart is +x (inductive), the bottom half −x.' }],
      hints: [r`Follow the \(r\) circle and the \(x\) arc through your point to their printed numbers (top half \(+x\), bottom half \(-x\)). The chart prints \(z=Z/Z_0\): the second form of the \(\Gamma_L\) line divided by \(Z_0\).`],
      working: (p, A) => W({
        given: r`the antenna's point on the chart; \(Z_0=${p.Z0}\ \Omega\)`,
        need: r`\(z_L\) and \(Z_L=R_L+jX_L\)`,
        formulas: r`\(Z_L=Z_0\dfrac{1+\Gamma_L}{1-\Gamma_L}\), so the chart prints \(z_L=Z_L/Z_0\) (sheet §3)`,
        work: [r`Step 5 (read): the \(r\) circle through the point is \(r\approx${n(A.zr, 3)}\)`,
          r`the \(x\) arc through it is \(x\approx${n(A.zi, 3)}\) (${A.zi < 0 ? 'bottom half: negative' : 'top half: positive'})`,
          r`\(z_L=${zTex([A.zr, A.zi])}\)`,
          r`\(Z_L=Z_0z_L=${p.Z0}(${zTex([A.zr, A.zi])})=${zTex([A.ZLre, A.ZLim])}\ \Omega\)`],
        therefore: r`\(Z_L=${zTex([A.ZLre, A.ZLim])}\ \Omega\).`,
      }),
      draws: 'The r circle and x arc through the antenna are drawn.', pulse: ['smith'],
    },
  ],

  plots: [
    {
      id: 'smith', title: 'Smith chart: from the measured extreme back to the antenna', h: 560, hover: 'gamma', measure: true, z0: ({ p }) => p.Z0,
      legend: [['--d', 'VSWR circle (step 2)'], ['--c', 'start: the measured extreme (step 3)'], ['--b', 'rotation toward the load (step 4)'], ['--a', 'antenna, read r and x (step 5)']],
      draw(cv, { p, A, v, done, fin }) {
        if (fin) A = solve({ ...p, dnear: v.dn });
        const o = { circles: [], points: [], rots: [], reads: [] }, mx = p.kind === 'max';
        if (done('g')) { o.circles.push(A.g); if (!(mx && done('start'))) o.points.push({ g: [A.g, 0], label: `r = S = ${p.s}`, col: css('--d'), below: false }); }
        if (done('start')) o.points.push({ g: A.start, label: `START: V ${p.kind}, r = ${mx ? 'S' : '1/S'} = ${nt(A.rE, 3)}`, col: css('--c'), below: !mx });
        if (done('rot')) {
          o.rots.push({ g: A.g, from: mx ? 0 : 180, sweep: -A.rotDeg, label: `${nt(A.dl, 3)} λ toward load` });
          o.points.push({ g: A.G, label: done('zl') ? `ANTENNA z = ${zChart([A.zr, A.zi])}` : 'ANTENNA', col: css('--a') });
        }
        if (done('zl')) o.reads.push({ g: A.G, col: css('--a') });
        return smithPlot(cv, o);
      },
    },
    {
      id: 'sw', title: 'The measured standing wave on the feed line', h: 220, hover: 'xy',
      legend: [['--a', '|V|'], ['--b', `the measured extreme`]],
      draw(cv, { p, A, v, done, fin }) {
        if (fin) A = solve({ ...p, dnear: v.dn });
        if (!done('lam')) return swPlot(cv, [0, 0], { V0: 1, lam: 1, unit: 'λ', note: 'Find λ to draw the measured pattern.' });
        const dn = fin ? v.dn : p.dnear, marks = [{ d: dn / 100, label: `${p.kind} at ${nt(dn, 3)} cm` }];
        return swPlot(cv, A.G, { V0: 1, lam: A.lam / 100, unit: 'cm', marks });
      },
    },
  ],

  controls: [{ id: 'dn', label: 'nearest extreme (cm)', min: 0, max: p => p.sep, step: 0.5, init: p => p.dnear, after: 'zl' }],
  readout: ({ p, v, done }) => {
    if (!done('zl')) return 'The slider unlocks when Z_L is found.';
    const A = solve({ ...p, dnear: v.dn });
    return `${p.kind} at ${nt(v.dn, 3)} cm = ${nt(A.dl, 3)} λ → turn to ${nt(A.wl, 3)} on the toward-load scale\nz_L = ${zChart([A.zr, A.zi])}   Z_L = ${nt(A.ZLre, 4)} ${A.ZLim < 0 ? '−' : '+'} j${nt(Math.abs(A.ZLim), 4)} Ω`;
  },
  controlsNote: 'Slide the measured position: the antenna walks round the same circle. A maximum right at the antenna means a resistive load above Z0; a minimum there, one below.',

  remember: [
    ...COOKBOOK,
    r`Adjacent maxima (or minima) are \(\lambda/2\) apart; a maximum and the next minimum \(\lambda/4\). On the rim scales \(V_{\min}\) reads 0 and \(V_{\max}\) 0.25.`,
  ],
};
