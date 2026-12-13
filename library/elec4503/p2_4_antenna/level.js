// ELEC 4503 practice 2.4: an antenna's impedance from the VSWR and where the standing-wave extremes are.
// Daily numbers: Finals Daily Problems, ELEC 4503 Day 7 (minima instead of maxima).
import { F, W, Pt, n, nt, pick, rf, css } from '../../../playground/kit.js';
import { smithPlot, swPlot, zFromGammaLines } from '../common.js';

const r = String.raw;
const wrap = d => ((((d + 180) % 360) + 360) % 360) - 180;
const zTex = z => `${n(z[0])}${z[1] < 0 ? '-' : '+'}j${n(Math.abs(z[1]))}`;

function solve(p) {
  const lam = 2 * p.sep, g = rf.gammaFromS(p.s);
  const rotDeg = (720 * p.dnear) / lam;                                 // from the measured extremum back to the load
  const startDeg = p.kind === 'max' ? 0 : 180;
  const phi = wrap(startDeg + rotDeg);
  const G = [g * Math.cos((phi * Math.PI) / 180), g * Math.sin((phi * Math.PI) / 180)];
  const Z = rf.zFromGamma(G, p.Z0);
  return { lam, f: 3e10 / lam / 1e6, g, rotDeg, phi, G, ZLre: Z[0], ZLim: Z[1], start: [p.kind === 'max' ? g : -g, 0] };
}

// Break a long "\(... = result\)" line before its last "=", so it fits the step card.
const splitEq = s => { const i = s.lastIndexOf('='); return [s.slice(0, i) + r`\)`, r`\(` + s.slice(i)]; };
const dK = p => (p.kind === 'max' ? r`d_{\max}` : r`d_{\min}`);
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
    What can be measured is the standing wave on the feed: its ratio gives \(|\Gamma|\), its spacing gives \(\lambda\), and the position of one extreme gives the angle of \(\Gamma\).
    Walking from that extreme back to the antenna on the Smith chart turns three measurements into \(Z_L\). The same procedure, in a waveguide, is Prob. 2.6.`,
  insights: {
    lam: (p, A) => r`Adjacent ${word(p)} are \(\lambda/2\) apart, so \(\lambda=${nt(A.lam, 4)}\) cm and \(f=${nt(A.f, 4)}\) MHz. The spacing of the pattern is a frequency meter.`,
    g: (p, A) => r`\(|\Gamma|=${nt(A.g, 4)}\): the antenna reflects ${nt(100 * A.g * A.g, 3)} % of the power. This fixes the circle; the position of the ${one(p)} fixes where on it.`,
    rot: (p, A) => r`The ${one(p)} is where \(\Gamma\) is ${p.kind === 'max' ? 'positive' : 'negative'} real. Walking ${p.dnear} cm back to the antenna turns it \(${nt(A.rotDeg, 4)}^\circ\) counter-clockwise, to \(\angle\Gamma_L=${nt(A.phi, 4)}^\circ\).`,
    zl: (p, A) => r`\(Z_L=${nt(A.ZLre, 4)}${A.ZLim < 0 ? '-' : '+'}j${nt(Math.abs(A.ZLim), 4)}\ \Omega\): ${A.ZLim > 0 ? 'inductive, so the antenna is a little long for this frequency' : 'capacitive, so the antenna is a little short for this frequency'}. A matching network has to cancel that reactance and transform the resistance to ${p.Z0} Ω.`,
  },

  steps: [
    {
      id: 'lam', title: 'Wavelength and frequency',
      do: p => r`Adjacent ${word(p)} are ${p.sep} cm apart. Find \(\lambda\) and the frequency (air line).`,
      formula: [{ sheet: 'tl.spacing', near: ['tl.dmax', 'tl.vswr', 'tl.zext'] }, { sheet: 'c.lambda', near: ['c.eta', 'c.db', 'c.consts'] }],
      fields: [F('lam', r`\(\lambda\)`, (p, A) => A.lam, { unit: 'cm' }), F('f', r`\(f\)`, (p, A) => A.f, { unit: 'MHz' })],
      mistakes: [{ when: (v, p) => Math.abs(v.lam - p.sep) < 0.5, say: r`Adjacent ${''}extremes of the same kind are \(\lambda/2\) apart, not \(\lambda\): the standing wave repeats twice per wavelength.` }],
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
      id: 'g', title: 'Reflection magnitude',
      do: p => r`From VSWR \(=${p.s}\), find \(|\Gamma_L|\).`,
      formula: { sheet: 'tl.vswr', near: ['tl.vmax', 'tl.zext', 'tl.gamma'] },
      fields: [F('g', r`\(|\Gamma_L|\)`, (p, A) => A.g)],
      hints: [r`The VSWR line has a second form, solved for \(|\Gamma_L|\). Put \(S\) in.`],
      working: (p, A) => W({
        given: r`\(S=${p.s}\)`,
        need: r`\(|\Gamma_L|\)`,
        formulas: r`\(S=\dfrac{1+|\Gamma_L|}{1-|\Gamma_L|},\qquad |\Gamma_L|=\dfrac{S-1}{S+1}\) (sheet §3)`,
        work: r`\(|\Gamma_L|=\dfrac{${p.s}-1}{${p.s}+1}=\dfrac{${n(p.s - 1)}}{${n(p.s + 1)}}=${n(A.g)}\)`,
        therefore: r`\(|\Gamma_L|=${n(A.g)}\): the load is somewhere on the circle of radius ${n(A.g)}.`,
      }),
      draws: 'The VSWR circle and the measured extreme are on the chart.', pulse: ['smith'],
    },
    {
      id: 'rot', title: 'Rotate back to the load',
      do: p => r`On the chart, start at the voltage ${one(p)} (where the circle crosses the real axis on the ${p.kind === 'max' ? 'right' : 'left'}) and walk ${p.dnear} cm toward the load: counter-clockwise. Click \(\Gamma_L\) and give its angle.`,
      formula: { sheet: 'tl.dmax', near: ['tl.phimin', 'tl.spacing', 'tl.vz'] },
      fields: [
        Pt('pL', r`\(\Gamma_L\) on the chart`, 'smith', (p, A) => A.G, { tol: { r: 0.05 }, constrain: (p, A) => ({ circle: [[0, 0], A.g] }) }),
        F('phi', r`\(\angle\Gamma_L\)`, (p, A) => A.phi, { unit: '°', mod: 360, tol: { abs: 0.5 }, graph: { abs: 2 } }),
      ],
      mistakes: [{ when: (v, p, A) => Number.isFinite(v.phi) && Math.abs(wrap(v.phi - wrap((p.kind === 'max' ? 0 : 180) - A.rotDeg))) < 1 && Math.abs(wrap(2 * A.rotDeg)) > 2, say: 'That went clockwise, toward the generator. The antenna is the other way: counter-clockwise.' }],
      hints: [p => r`Put the measured \(${dK(p)}\) into the sheet's \(d_{\max}\) line${p.kind === 'max' ? '' : r` (its \(d_{\min}\) form)`} and solve it for \(\phi_L\); choose \(m\) to bring the angle between \(-180^\circ\) and \(180^\circ\).`],
      working: (p, A) => {
        const st = p.kind === 'max' ? 0 : 180, raw = A.rotDeg - st;
        return W({
          given: r`voltage ${one(p)} \(${dK(p)}=${p.dnear}\) cm from the load, \(\lambda=${n(A.lam)}\) cm (\(\lambda_g=\lambda\) on a line), \(|\Gamma|=${n(A.g)}\)`,
          need: r`\(\angle\Gamma_L=\phi_L\) (and the point on the chart)`,
          formulas: r`\(d_{\max}=\dfrac{\phi_L\lambda_g}{4\pi}+\dfrac{m\lambda_g}{2},\qquad d_{\min}=d_{\max}+\dfrac{\lambda_g}{4}\) (sheet §3)`,
          work: [
            ...(p.kind === 'max'
              ? [r`solve for \(\phi_L\): \(\ \phi_L=\dfrac{4\pi d_{\max}}{\lambda}-2\pi m\)`]
              : [r`\(d_{\min}=\dfrac{\phi_L\lambda}{4\pi}+\dfrac{m\lambda}{2}+\dfrac{\lambda}{4}\)`,
                r`solve for \(\phi_L\): \(\ \phi_L=\dfrac{4\pi d_{\min}}{\lambda}-\pi-2\pi m\)`]),
            r`in degrees (\(\pi\) rad \(=180^\circ\)): \(\ \dfrac{4\pi d}{\lambda}\to720^\circ\cdot\dfrac{d}{\lambda}\)`,
            r`\(720^\circ\cdot\dfrac{${p.dnear}}{${n(A.lam)}}=${n(A.rotDeg)}^\circ\)`,
            r`\(\phi_L=${n(A.rotDeg)}^\circ${st ? r`-180^\circ` : ''}-360^\circ m=${n(raw)}^\circ-360^\circ m\)`,
            r`between \(-180^\circ\) and \(180^\circ\): \(\phi_L=${n(A.phi)}^\circ\) (\(m=${Math.round((raw - A.phi) / 360)}\))`,
            r`on the chart: from the ${one(p)} (\(${st}^\circ\)) turn counter-clockwise (toward the load) by \(${n(A.rotDeg)}^\circ\)`],
          therefore: r`\(\Gamma_L=${n(A.g)}\angle${n(A.phi)}^\circ\).`,
        });
      },
      draws: 'The walk back to the load is drawn.', pulse: ['smith'],
    },
    {
      id: 'zl', title: 'Load impedance',
      do: r`Convert \(\Gamma_L\) to \(Z_L\) (or read \(z\) off the chart and multiply by \(Z_0\)).`,
      formula: { sheet: 'tl.gamma', near: ['tl.phimin', 'tl.zext', 'tl.y'] },
      fields: [F('ZLre', r`\(R_L\)`, (p, A) => A.ZLre, { unit: 'Ω', graph: { rel: 0.05 } }), F('ZLim', r`\(X_L\)`, (p, A) => A.ZLim, { unit: 'Ω', graph: { rel: 0.06 } })],
      mistakes: [{ when: (v, p, A) => Math.abs(v.ZLim + A.ZLim) < 0.02 * Math.abs(A.ZLim) + 0.2, say: 'The reactance has the wrong sign: the top half of the chart is inductive (+j).' }],
      hints: [r`Write \(\Gamma_L\) in rectangular form, then use the second form of the \(\Gamma_L\) line (back to \(Z_L\)).`],
      working: (p, A) => {
        const zl = zFromGammaLines(A.G, p.Z0);
        return W({
          given: r`\(\Gamma_L=${n(A.g)}\angle${n(A.phi)}^\circ\), \(Z_0=${p.Z0}\ \Omega\)`,
          need: r`\(Z_L=R_L+jX_L\)`,
          formulas: r`\(\Gamma_L=|\Gamma_L|e^{j\phi_L},\qquad Z_L=Z_0\dfrac{1+\Gamma_L}{1-\Gamma_L}\) (sheet §3)`,
          work: [r`rule (Euler): \(e^{j\phi}=\cos\phi+j\sin\phi\)`,
            r`\(\Gamma_L=${n(A.g)}\cos(${n(A.phi)}^\circ)+j\,${n(A.g)}\sin(${n(A.phi)}^\circ)\)`, zl[0],
            r`rule (Pythagoras): \(|a+jb|=\sqrt{a^2+b^2}\), angle \(\tan^{-1}(b/a)\)`, zl[1],
            r`rule: \(\left|\dfrac{N}{D}\right|=\dfrac{|N|}{|D|}\), \(\ \angle\dfrac{N}{D}=\angle N-\angle D\)`, ...splitEq(zl[2]),
            r`back to rectangular with Euler again:`, ...splitEq(zl[3])],
          therefore: r`\(Z_L=${zTex([A.ZLre, A.ZLim])}\ \Omega\).`,
        });
      },
      draws: 'The antenna impedance is on the chart.', pulse: ['smith'],
    },
  ],

  plots: [
    {
      id: 'smith', title: 'Smith chart: from the measured extreme back to the antenna', h: 400, hover: 'gamma', measure: true, z0: ({ p }) => p.Z0,
      legend: [['--c', 'measured extreme'], ['--b', 'walk toward the load'], ['--a', 'antenna'], ['--d', 'VSWR circle']],
      draw(cv, { p, A, v, done, fin }) {
        if (fin) A = solve({ ...p, dnear: v.dn });
        const points = [], arcs = [];
        if (done('g')) points.push({ g: A.start, label: `V ${p.kind}`, col: css('--c') });
        if (done('rot')) {
          arcs.push({ r: A.g * 0.86, from: p.kind === 'max' ? 0 : 180, sweep: -A.rotDeg, label: `${nt(A.rotDeg, 4)}°` });
          points.push({ g: A.G, label: done('zl') ? zTex([A.ZLre, A.ZLim]).replace(/\\?j/, 'j') + ' Ω' : 'ΓL' });
        }
        return smithPlot(cv, { points, arcs, circles: done('g') ? [A.g] : [] });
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
    return `${p.kind} at ${nt(v.dn, 3)} cm → ∠Γ = ${nt(A.phi, 4)}°\nZ_L = ${nt(A.ZLre, 4)} ${A.ZLim < 0 ? '−' : '+'} j${nt(Math.abs(A.ZLim), 4)} Ω`;
  },
  controlsNote: 'Slide the measured position: the load walks round the same circle. A maximum right at the antenna means a resistive load above Z0; a minimum there, one below.',

  remember: [
    r`Adjacent maxima (or minima) are \(\lambda/2\) apart; a maximum and the next minimum \(\lambda/4\).`,
    r`Start at the extreme (\(V_{\max}\): \(\Gamma\) real positive, \(V_{\min}\): real negative) and turn counter-clockwise by \(720^\circ\,d/\lambda\) to reach the load.`,
    r`\(Z_L=Z_0(1+\Gamma_L)/(1-\Gamma_L)\), or from the minimum directly: \(Z_L=Z_0\dfrac{1-jS\tan\beta d_{\min}}{S-j\tan\beta d_{\min}}\).`,
  ],
};
