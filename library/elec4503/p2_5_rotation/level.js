// ELEC 4503 practice 2.5: rotating Gamma round its circle to the voltage extremes and to a given distance.
import { F, Pt, n, nt, pick, rf, css } from '../../../playground/kit.js';
import { smithPlot, swPlot } from '../common.js';

const r = String.raw;
const deg = x => (x * 180) / Math.PI, rad = d => (d * Math.PI) / 180;
const wrap = d => ((((d + 180) % 360) + 360) % 360) - 180;
const zTex = z => `${n(z[0])}${z[1] < 0 ? '-' : '+'}j${n(Math.abs(z[1]))}`;
const FRAC = { 0.125: r`\lambda/8`, 0.25: r`\lambda/4`, 0.0625: r`\lambda/16`, 0.375: r`3\lambda/8`, 0.1: r`0.1\lambda`, 0.2: r`0.2\lambda`, 0.3: r`0.3\lambda` };

function solve(p) {
  const G = rf.gammaL(p.ZL, p.Z0), g = rf.cabs(G), ang = deg(rf.carg(G));
  const lam = (3e8 / p.f) * 100;                                 // cm, air line
  const thMax = ((ang % 360) + 360) % 360, thMin = (((ang - 180) % 360) + 360) % 360;
  const angE = wrap(ang - 720 * p.dfrac), GE = [g * Math.cos(rad(angE)), g * Math.sin(rad(angE))], ZE = rf.zFromGamma(GE, p.Z0);
  return {
    G, g, ang, s: rf.vswr(g), lam, thMax, dMax: (thMax / 720) * lam, thMin, dMin: (thMin / 720) * lam,
    rotE: 720 * p.dfrac, angE, GE, Zre: ZE[0], Zim: ZE[1],
  };
}

export default {
  id: 'p2_5',
  title: 'Rotation in the Γ-plane',
  source: 'Practice §2 Prob 5',
  tagline: 'Moving along a lossless line does not change |Γ|, only its angle. The Smith chart turns that into a rotation you can do with a compass and protractor.',
  params: {
    pdfLabel: 'Practice numbers',
    pdf: { Z0: 50, ZL: [10, 20], f: 3e9, dfrac: 0.125 },
    remix: rng => {
      const Z0 = pick(rng, [50, 75]);
      const ZL = [Math.round(Z0 * pick(rng, [0.2, 0.4, 0.6, 1.5, 2])), Math.round(Z0 * pick(rng, [-1, -0.6, -0.4, 0.4, 0.6, 1]))];
      return { Z0, ZL, f: pick(rng, [1e9, 2e9, 2.5e9, 3e9, 5e9]), dfrac: pick(rng, [0.0625, 0.1, 0.125, 0.2, 0.25, 0.3, 0.375]) };
    },
  },
  key: { g: 0.7071, ang: 135, s: 5.828, thMax: 135, dMax: 1.874, thMin: 315, dMin: 4.372, angE: 45, Zre: 50, Zim: 100 },
  solve,

  problem: p => r`<p>A ${p.Z0} Ω air line is terminated in \(Z_L=${zTex(p.ZL)}\ \Omega\) at ${nt(p.f / 1e9, 3)} GHz.
    (a) Find \(\Gamma_L\) and the VSWR. (b) Using the \(\Gamma\)-plane, find how far \(\Gamma\) must rotate, and how far along the line that is, to reach the first voltage maximum and the first voltage minimum.
    (c) Find \(\Gamma\) and \(Z\) at \(d=${FRAC[p.dfrac] || `${p.dfrac}\\lambda`}\) from the load.</p>`,

  intro: r`Every impedance-matching design starts here: a load that is wrong at its terminals looks different a little way down the line, and somewhere it looks
    like \(Z_0\) plus a pure reactance (where a stub can cancel it) or like a pure resistance (where a quarter-wave transformer can fix it).
    Finding those places is a rotation of \(\Gamma\) at constant radius, \(2\beta d\) clockwise toward the generator. On paper that is a compass and a protractor.`,
  insights: {
    g: (p, A) => r`\(\Gamma_L=${nt(A.g, 4)}\angle${nt(A.ang, 4)}^\circ\), VSWR ${nt(A.s, 4)}: a bad match (${nt(100 * A.g * A.g, 3)} % reflected). Every point on this line lies on the circle of radius ${nt(A.g, 3)}.`,
    vmax: (p, A) => r`\(${nt(A.thMax, 4)}^\circ\) of rotation is \(${nt(A.thMax / 720, 4)}\lambda=${nt(A.dMax, 4)}\) cm. There the line looks like \(SZ_0=${nt(A.s * p.Z0, 4)}\ \Omega\), purely resistive.`,
    vmin: (p, A) => r`The minimum is half a turn from the maximum (a quarter wavelength away): \(${nt(A.dMin, 4)}\) cm, where the line looks like \(Z_0/S=${nt(p.Z0 / A.s, 4)}\ \Omega\). A quarter-wave transformer here would need \(\sqrt{${p.Z0}\cdot${nt(p.Z0 / A.s, 4)}}=${nt(Math.sqrt((p.Z0 * p.Z0) / A.s), 4)}\ \Omega\).`,
    e8: (p, A) => r`\(${FRAC[p.dfrac] || `${p.dfrac}\\lambda`}\) is \(${nt(A.rotE, 4)}^\circ\) of rotation: \(\Gamma\) goes from \(${nt(A.ang, 4)}^\circ\) to \(${nt(A.angE, 4)}^\circ\) without changing size. The mismatch is the same everywhere; only its look changes.`,
    z8: (p, A) => r`\(Z=${nt(A.Zre, 4)}${A.Zim < 0 ? '-' : '+'}j${nt(Math.abs(A.Zim), 4)}\ \Omega\) here${Math.abs(A.Zre - p.Z0) < 0.03 * p.Z0 ? r`: the real part is exactly \(Z_0\), so a series reactance of \(${nt(-A.Zim, 4)}\ \Omega\) at this point would match the line. That is the idea behind stub matching.` : ': the same load, seen through a short piece of line, looks quite different.'}`,
  },

  steps: [
    {
      id: 'g', title: '(a) Γ and VSWR',
      do: r`Find \(\Gamma_L\) (magnitude and angle) and the VSWR.`,
      formula: { sheet: 'tl.gamma', near: ['tl.gammad', 'tl.vswr', 'tl.zd'] },
      fields: [F('g', r`\(|\Gamma_L|\)`, (p, A) => A.g), F('ang', r`\(\angle\Gamma_L\)`, (p, A) => A.ang, { unit: '°', mod: 360, tol: { abs: 0.3 } }), F('s', r`\(S\)`, (p, A) => A.s)],
      hints: [p => r`\(\Gamma_L=\dfrac{${zTex([p.ZL[0] - p.Z0, p.ZL[1]])}}{${zTex([p.ZL[0] + p.Z0, p.ZL[1]])}}\); then \(S=(1+|\Gamma|)/(1-|\Gamma|)\).`],
      working: (p, A) => r`\[\Gamma_L=\frac{${zTex([p.ZL[0] - p.Z0, p.ZL[1]])}}{${zTex([p.ZL[0] + p.Z0, p.ZL[1]])}}=${n(A.g)}\angle${n(A.ang)}^\circ,\qquad S=${n(A.s)}\]`,
      draws: 'The load and its circle are on the chart.', pulse: ['smith'],
    },
    {
      id: 'vmax', title: '(b) First voltage maximum',
      do: (p, A) => r`<b>Do:</b><br>
        1. Click where the dashed circle crosses the horizontal line on the <b>right</b>.<br>
        2. Count the degrees from your load (at \(${nt(A.ang, 4)}^\circ\)) to that point, turning <b>clockwise</b>.<br>
        3. Turn those degrees into cm: \(d=(\lambda/4)(\theta/180^\circ)\), with \(\lambda=c/f=${nt(A.lam, 4)}\) cm.<br>
        <b>Why:</b> at that point the reflected wave lines up with the incoming wave, so they add and the voltage is biggest (\(V_{\max}\)).`,
      formula: { sheet: 'tl.smith', near: ['tl.dmax', 'tl.gammad', 'c.lambda'] },
      fields: [
        Pt('pmax', 'first maximum', 'smith', (p, A) => [A.g, 0], { tol: { r: 0.04 }, constrain: (p, A) => ({ circle: [[0, 0], A.g] }) }),
        F('thMax', 'rotation', (p, A) => A.thMax, { unit: '°', tol: { abs: 0.5 }, graph: { abs: 2 } }),
        F('dMax', r`\(d_{\max}\)`, (p, A) => A.dMax, { unit: 'cm' }),
      ],
      mistakes: [{ when: (v, p, A) => Math.abs(v.dMax - (A.thMax / 360) * A.lam) < 0.02 * A.lam, say: r`A full turn is \(\lambda/2\): \(d=(\lambda/4)(\theta/180^\circ)\), half of what you have.` }],
      hints: [(p, A) => r`\(\lambda=${n(A.lam)}\) cm. From \(${n(A.ang)}^\circ\) clockwise down to \(0^\circ\).`],
      working: (p, A) => r`\[\theta=${n(A.thMax)}^\circ,\qquad d_{\max}=\frac{\lambda}{4}\cdot\frac{${n(A.thMax)}}{180}=${n(A.thMax / 720)}\lambda=${n(A.dMax)}\ \text{cm}\]`,
      draws: 'The rotation to the maximum is drawn.', pulse: ['smith', 'sw'],
    },
    {
      id: 'vmin', title: '(b) First voltage minimum',
      do: (p, A) => r`<b>Do:</b><br>
        1. Click where the dashed circle crosses the horizontal line on the <b>left</b>.<br>
        2. Count the degrees from your load (at \(${nt(A.ang, 4)}^\circ\)) to that point, turning <b>clockwise</b> (go past \(0^\circ\) if you have to).<br>
        3. Turn those degrees into cm with the same formula.<br>
        <b>Why:</b> at that point the reflected wave is opposite the incoming wave, so it cancels part of it and the voltage is smallest (\(V_{\min}\)).`,
      formula: { sheet: 'tl.dmax', near: ['tl.smith', 'tl.zext', 'tl.quarter'] },
      fields: [
        Pt('pmin', 'first minimum', 'smith', (p, A) => [-A.g, 0], { tol: { r: 0.04 }, constrain: (p, A) => ({ circle: [[0, 0], A.g] }) }),
        F('thMin', 'rotation', (p, A) => A.thMin, { unit: '°', tol: { abs: 0.5 }, graph: { abs: 2 } }),
        F('dMin', r`\(d_{\min}\)`, (p, A) => A.dMin, { unit: 'cm' }),
      ],
      hints: [(p, A) => r`The minimum is where \(\Gamma\) is negative real (\(180^\circ\)). Measured clockwise from \(${n(A.ang)}^\circ\).`],
      working: (p, A) => r`\[\theta=${n(A.thMin)}^\circ,\qquad d_{\min}=${n(A.thMin / 720)}\lambda=${n(A.dMin)}\ \text{cm}\]`,
      draws: 'The minimum is marked.', pulse: ['smith', 'sw'],
    },
    {
      id: 'e8', title: p => `(c) Γ at ${p.dfrac === 0.125 ? 'λ/8' : `${p.dfrac}λ`}`,
      do: p => r`Move \(${FRAC[p.dfrac] || `${p.dfrac}\\lambda`}\) from the load toward the generator. Click the new \(\Gamma\) and give its angle.`,
      formula: { sheet: 'tl.gammad', near: ['tl.smith', 'tl.zd', 'tl.dmax'] },
      fields: [
        Pt('pE', r`\(\Gamma(d)\)`, 'smith', (p, A) => A.GE, { tol: { r: 0.04 }, constrain: (p, A) => ({ circle: [[0, 0], A.g] }) }),
        F('angE', r`\(\angle\Gamma(d)\)`, (p, A) => A.angE, { unit: '°', mod: 360, tol: { abs: 0.5 }, graph: { abs: 2 } }),
      ],
      mistakes: [{ when: (v, p, A) => Number.isFinite(v.angE) && Math.abs(wrap(v.angE - (A.ang + A.rotE))) < 1, say: r`That turned counter-clockwise, toward the load. \(\Gamma(d)=\Gamma_Le^{-j2\beta d}\): the angle decreases.` }],
      hints: [(p, A) => r`\(2\beta d=720^\circ\times${p.dfrac}=${n(A.rotE)}^\circ\), subtracted from \(${n(A.ang)}^\circ\).`],
      working: (p, A) => r`\[\Gamma(d)=${n(A.g)}\angle(${n(A.ang)}^\circ-${n(A.rotE)}^\circ)=${n(A.g)}\angle${n(A.angE)}^\circ\]`,
      draws: 'The rotation is drawn.', pulse: ['smith'],
    },
    {
      id: 'z8', title: '(c) Impedance there',
      do: r`Find the line impedance \(Z(d)\) at that point.`,
      formula: { sheet: 'tl.zd', near: ['tl.gammad', 'tl.quarter', 'tl.zlmin'] },
      fields: [F('Zre', r`\(R\)`, (p, A) => A.Zre, { unit: 'Ω', graph: { rel: 0.05 } }), F('Zim', r`\(X\)`, (p, A) => A.Zim, { unit: 'Ω', graph: { rel: 0.06 } })],
      mistakes: [{ when: (v, p) => Math.abs(v.Zre - p.ZL[0]) < 0.5 && Math.abs(v.Zim - p.ZL[1]) < 0.5, say: 'That is the load itself. Away from the load the line transforms it.' }],
      hints: [(p, A) => r`Either \(Z_0(1+\Gamma)/(1-\Gamma)\) with \(\Gamma=${n(A.GE[0])}${A.GE[1] < 0 ? '-' : '+'}j${n(Math.abs(A.GE[1]))}\), or the \(\tan\beta d\) formula with \(\beta d=${n(360 * p.dfrac)}^\circ\).`],
      working: (p, A) => r`\[Z(d)=Z_0\frac{1+\Gamma(d)}{1-\Gamma(d)}=${zTex([A.Zre, A.Zim])}\ \Omega\]`,
      draws: 'The impedance is labelled on the chart.', pulse: ['smith'],
    },
  ],

  plots: [
    {
      id: 'smith', title: 'Smith chart: rotation at constant |Γ|', h: 400, hover: 'gamma', measure: true, z0: ({ p }) => p.Z0,
      legend: [['--a', 'ΓL and Γ(d)'], ['--b', 'rotations (clockwise = toward generator)'], ['--c', 'V max, V min'], ['--d', 'VSWR circle']],
      draw(cv, { p, A, v, done, fin }) {
        if (fin) A = solve({ ...p, dfrac: v.d });
        const points = [], arcs = [];
        if (done('g')) points.push({ g: A.G, label: 'ZL' });
        if (done('vmax')) { arcs.push({ r: A.g * 0.9, from: A.ang, sweep: A.thMax, label: `${nt(A.thMax, 4)}°` }); points.push({ g: [A.g, 0], label: 'V max', col: css('--c') }); }
        if (done('vmin')) { arcs.push({ r: A.g * 0.72, from: A.ang, sweep: A.thMin, col: css('--muted') }); points.push({ g: [-A.g, 0], label: 'V min', col: css('--c') }); }
        if (done('e8')) { arcs.push({ r: A.g * 1.08, from: A.ang, sweep: A.rotE, label: `${nt(A.rotE, 4)}°` }); points.push({ g: A.GE, label: done('z8') ? `${nt(A.Zre, 4)}${A.Zim < 0 ? '−' : '+'}j${nt(Math.abs(A.Zim), 4)} Ω` : 'Γ(d)' }); }
        return smithPlot(cv, { points, arcs, circles: done('g') ? [A.g] : [] });
      },
    },
    {
      id: 'sw', title: '|V| along the line (incident wave = 1)', h: 210, hover: 'xy',
      legend: [['--a', '|V|'], ['--c', '|I|·Z0'], ['--b', 'extremes found']],
      draw(cv, { A, done }) {
        if (!done('vmax')) return swPlot(cv, [0, 0], { V0: 1, lam: A.lam / 100, unit: 'cm', note: 'Find the first maximum to draw the standing wave.' });
        const marks = [{ d: A.dMax / 100, label: 'max' }];
        if (done('vmin')) marks.push({ d: A.dMin / 100, label: 'min' });
        return swPlot(cv, A.G, { V0: 1, lam: A.lam / 100, unit: 'cm', marks });
      },
    },
  ],

  controls: [{ id: 'd', label: 'd from the load (λ)', min: 0, max: 0.5, step: 0.005, init: p => p.dfrac, after: 'z8' }],
  readout: ({ p, v, A, done }) => {
    if (!done('z8')) return 'The slider unlocks at the end.';
    const a = wrap(A.ang - 720 * v.d), G = [A.g * Math.cos(rad(a)), A.g * Math.sin(rad(a))], Z = rf.zFromGamma(G, p.Z0);
    return `d = ${nt(v.d, 3)}λ = ${nt(v.d * A.lam, 4)} cm   rotation ${nt(720 * v.d, 4)}°\nΓ(d) = ${nt(A.g, 3)} ∠ ${nt(a, 4)}°   Z(d) = ${nt(Z[0], 4)} ${Z[1] < 0 ? '−' : '+'} j${nt(Math.abs(Z[1]), 4)} Ω`;
  },
  controlsNote: 'Slide d from 0 to λ/2: Γ makes one full clockwise turn and Z comes back to Z_L. It passes the r = 1 circle twice: the two places a single stub can match this load.',

  remember: [
    r`\(\Gamma(d)=\Gamma_Le^{-j2\beta d}\): constant radius, clockwise toward the generator.`,
    r`Rotation \(\theta\leftrightarrow\) distance: \(d=(\lambda/4)(\theta/180^\circ)\); full turn \(=\lambda/2\).`,
    r`\(V_{\max}\) at \(\angle\Gamma=0^\circ\), \(V_{\min}\) at \(180^\circ\), a quarter wavelength apart.`,
  ],
};
