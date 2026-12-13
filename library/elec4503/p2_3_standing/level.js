// ELEC 4503 practice 2.3: standing waves on a line with a complex load (extremes, where they are, impedance there).
// Daily numbers: Finals Daily Problems, ELEC 4503 Day 6.
import { F, W, Pt, n, nt, pick, rf, css } from '../../../playground/kit.js';
import { smithPlot, swPlot, gammaLines, sLine } from '../common.js';

const r = String.raw;
const deg = x => (x * 180) / Math.PI;
const zTex = z => `${n(z[0])}${z[1] < 0 ? '-' : '+'}j${n(Math.abs(z[1]))}`;
// Rules each working uses, named before they are used; gammaLines from common.js with them in front.
const RULE_REAL = r`rule: a positive real number has angle \(0^\circ\), a negative one \(180^\circ\)`;
const RULES_CX = [r`rule (Pythagoras): \(|a+jb|=\sqrt{a^2+b^2}\), angle \(\tan^{-1}(b/a)\) (\(+180^\circ\) if \(a\lt0\))`,
  r`rule: \(\left|\dfrac{N}{D}\right|=\dfrac{|N|}{|D|}\), \(\ \angle\dfrac{N}{D}=\angle N-\angle D\) (\(\pm360^\circ\) is the same angle)`];
const gLines = (Z, Z0) => { const g = gammaLines(Z, Z0); return [g[0], ...(Math.abs(Z[1]) < 1e-9 ? [RULE_REAL] : RULES_CX), ...g.slice(1)]; };
const VZ = r`\(V(z)\propto1+\Gamma_Le^{-j2\beta z}\) (\(z\) measured from the load) (sheet §3)`;
const DMAX = r`\(d_{\max}=\dfrac{\phi_L\lambda_g}{4\pi}+\dfrac{m\lambda_g}{2},\qquad d_{\min}=d_{\max}+\dfrac{\lambda_g}{4}\) (sheet §3)`;

function solve(p) {
  const G = rf.gammaL(p.ZL, p.Z0), g = rf.cabs(G), phi = rf.carg(G), s = rf.vswr(g);
  const lam = p.vp / p.f, e = rf.extremes(phi, lam);
  return {
    G, g, ang: deg(phi), s, Vmax: p.V0 * (1 + g), Vmin: p.V0 * (1 - g), Imax: (1000 * p.V0 * (1 + g)) / p.Z0, Imin: (1000 * p.V0 * (1 - g)) / p.Z0,
    lam: lam * 100, dmax: e.dmax * 100, dmin: e.dmin * 100, Zmax: s * p.Z0, Zmin: p.Z0 / s,
    rot: (((deg(phi) % 360) + 360) % 360),           // clockwise rotation from Gamma_L to the first maximum
  };
}

export default {
  id: 'p2_3',
  title: 'Standing waves',
  source: 'Practice §2 Prob 3 · daily numbers: Day 6',
  tagline: 'The incident and reflected waves beat against each other: fixed peaks and dips along the line, a quarter wavelength apart, with the impedance real at each.',
  params: {
    pdfLabel: 'Practice numbers',
    pdf: { Z0: 50, vp: 2e8, ZL: [30, -40], f: 1e9, V0: 10 },
    variants: { daily: { label: 'Daily numbers', p: { Z0: 50, vp: 2.4e8, ZL: [80, 60], f: 600e6, V0: 12 } } },
    remix: rng => {
      const Z0 = pick(rng, [50, 75]);
      const ZL = [Math.round(Z0 * pick(rng, [0.4, 0.6, 0.8, 1.2, 1.6, 2])), Math.round(Z0 * pick(rng, [-1.2, -0.8, -0.4, 0.4, 0.8, 1.2]))];
      return { Z0, vp: pick(rng, [2e8, 2.1e8, 2.4e8, 3e8]), ZL, f: pick(rng, [300e6, 500e6, 600e6, 800e6, 1e9]), V0: pick(rng, [5, 10, 12, 20]) };
    },
  },
  key: { g: 0.5, ang: -90, s: 3, Vmax: 15, Vmin: 5, Imax: 300, Imin: 100, lam: 20, dmax: 7.5, dmin: 2.5, Zmax: 150, Zmin: 16.67 },
  keys: { daily: { g: 0.4685, ang: 38.66, s: 2.763, Vmax: 17.62, Vmin: 6.378, Imax: 352.5, Imin: 127.6, lam: 40, dmax: 2.148, dmin: 12.15, Zmax: 138.2, Zmin: 18.10 } },
  solve,

  problem: p => r`<p>A lossless ${p.Z0} Ω line (\(v_p=${nt(p.vp / 1e8, 3)}\times10^8\) m/s) is terminated by \(Z_L=${zTex(p.ZL)}\ \Omega\) at ${nt(p.f / 1e6, 4)} MHz.
    The incident voltage amplitude is \(|V_0^+|=${p.V0}\) V. Find \(\Gamma_L\), the VSWR, \(V_{\max}\), \(V_{\min}\), \(I_{\max}\), \(I_{\min}\),
    the distances from the load to the first voltage maximum and minimum, and the line impedance at those points.</p>`,

  intro: r`On a mismatched line the incident wave and its echo add in some places and cancel in others. The pattern stands still: peaks of \(V_0(1+|\Gamma|)\)
    and dips of \(V_0(1-|\Gamma|)\), half a wavelength apart, with the current doing the opposite. The peak voltage is what breaks down a cable or
    a transistor, and the points where the impedance is purely real are where a matching stub or transformer is easiest to place.`,
  insights: {
    gamma: (p, A) => r`\(\Gamma_L=${nt(A.g, 4)}\angle${nt(A.ang, 4)}^\circ\). The angle is not 0 or 180°, so the load is neither a peak nor a dip: the first peak is \(${nt(A.rot, 4)}^\circ\) of rotation away.`,
    s: (p, A) => r`VSWR ${nt(A.s, 4)}: the peaks are ${nt(A.s, 3)} times the dips. Only \(${nt(100 * (1 - A.g * A.g), 3)}\,\%\) of the incident power reaches the load.`,
    v: (p, A) => r`\(V_{\max}=${nt(A.Vmax, 4)}\) V is ${nt(A.Vmax / p.V0, 3)}× the incident amplitude: rate the cable and anything connected along it for that peak, not for ${p.V0} V.`,
    i: (p, A) => r`The current peaks (${nt(A.Imax, 4)} mA) where the voltage dips. Same ratio \(S\): \(I_{\max}/I_{\min}=V_{\max}/V_{\min}\).`,
    lam: (p, A) => r`\(\lambda=${nt(A.lam, 4)}\) cm on this line (\(v_p\lt c\) slows it). The pattern repeats every \(\lambda/2=${nt(A.lam / 2, 4)}\) cm: one full turn of the Smith chart.`,
    rot: (p, A) => r`Moving toward the generator turns \(\Gamma\) clockwise on its circle. It reaches the positive real axis (in phase: a voltage maximum) after \(${nt(A.rot, 4)}^\circ\).`,
    d: (p, A) => r`First maximum ${nt(A.dmax, 4)} cm and first minimum ${nt(A.dmin, 4)} cm from the load, \(\lambda/4=${nt(A.lam / 4, 4)}\) cm apart. A slotted line finds these positions; Prob. 2.4 runs this backwards.`,
    z: (p, A) => r`At the maximum the line looks like \(${nt(A.Zmax, 4)}\ \Omega\), at the minimum \(${nt(A.Zmin, 4)}\ \Omega\), both real. A quarter-wave transformer of \(\sqrt{Z_0\cdot${nt(A.Zmin, 4)}}=${nt(Math.sqrt(p.Z0 * A.Zmin), 4)}\ \Omega\) placed at the minimum would match the load.`,
  },

  steps: [
    {
      id: 'gamma', title: 'Load reflection coefficient',
      do: r`Find \(\Gamma_L\): magnitude and angle in degrees.`,
      formula: { sheet: 'tl.gamma', near: ['tl.vz', 'tl.zext', 'tl.y'] },
      fields: [F('g', r`\(|\Gamma_L|\)`, (p, A) => A.g), F('ang', r`\(\angle\Gamma_L\)`, (p, A) => A.ang, { unit: '°', mod: 360, tol: { abs: 0.3 } })],
      mistakes: [{ when: (v, p, A) => Math.abs(v.ang + A.ang) < 0.5 && Math.abs(A.ang) > 2, say: 'The angle has the wrong sign: subtract the denominator angle from the numerator angle.' }],
      hints: [r`Put \(Z_L\) and \(Z_0\) into the \(\Gamma_L\) line; write top and bottom in polar form, divide the magnitudes and subtract the angles.`],
      working: (p, A) => W({
        given: r`\(Z_0=${p.Z0}\ \Omega\), \(Z_L=${zTex(p.ZL)}\ \Omega\)`,
        need: r`\(|\Gamma_L|\) and \(\angle\Gamma_L\)`,
        formulas: r`\(\Gamma_L=\dfrac{Z_L-Z_0}{Z_L+Z_0}=|\Gamma_L|e^{j\phi_L}\) (sheet §3)`,
        work: gLines(p.ZL, p.Z0),
        therefore: r`\(\Gamma_L=${n(A.g)}\angle${n(A.ang)}^\circ\).`,
      }),
      draws: 'The load is on the Smith chart.', pulse: ['smith'],
    },
    {
      id: 's', title: 'VSWR',
      do: r`Find the VSWR.`,
      formula: { sheet: 'tl.vswr', near: ['tl.vmax', 'tl.zext', 'tl.loss'] },
      fields: [F('s', r`\(S\)`, (p, A) => A.s)],
      hints: [r`The VSWR line with your \(|\Gamma_L|\) (the magnitude only).`],
      working: (p, A) => W({
        given: r`\(|\Gamma_L|=${n(A.g)}\)`,
        need: r`the VSWR \(S\)`,
        formulas: r`\(S=\dfrac{V_{\max}}{V_{\min}}=\dfrac{1+|\Gamma_L|}{1-|\Gamma_L|}\) (sheet §3)`,
        work: sLine(A.g),
        therefore: r`\(S=${n(A.s)}\).`,
      }),
      draws: 'The constant-VSWR circle is drawn.', pulse: ['smith'],
    },
    {
      id: 'v', title: 'Voltage extremes',
      do: p => r`Find \(V_{\max}\) and \(V_{\min}\) for \(|V_0^+|=${p.V0}\) V.`,
      formula: { sheet: 'tl.vmax', near: ['tl.vswr', 'tl.vz', 'tl.power'] },
      fields: [F('Vmax', r`\(V_{\max}\)`, (p, A) => A.Vmax, { unit: 'V' }), F('Vmin', r`\(V_{\min}\)`, (p, A) => A.Vmin, { unit: 'V' })],
      mistakes: [{ when: (v, p, A) => Math.abs(v.Vmax - p.V0 * A.s) < 0.02 * p.V0 * A.s, say: r`Not \(S\) times: \(V_{\max}=|V_0|(1+|\Gamma|)\).` }],
      hints: [r`The first row of the max/min line, with \(|V_0^+|\) and your \(|\Gamma_L|\).`],
      working: (p, A) => W({
        given: r`\(|V_0^+|=${p.V0}\) V, \(|\Gamma_L|=${n(A.g)}\)`,
        need: r`\(V_{\max}\) and \(V_{\min}\)`,
        formulas: r`\(|V|_{\max}=|V_0^+|(1+|\Gamma_L|),\quad |V|_{\min}=|V_0^+|(1-|\Gamma_L|)\) (sheet §3)`,
        work: [r`\(V_{\max}=${p.V0}(1+${n(A.g)})=${p.V0}(${n(1 + A.g)})=${n(A.Vmax)}\) V`, r`\(V_{\min}=${p.V0}(1-${n(A.g)})=${p.V0}(${n(1 - A.g)})=${n(A.Vmin)}\) V`],
        therefore: r`\(V_{\max}=${n(A.Vmax)}\) V and \(V_{\min}=${n(A.Vmin)}\) V.`,
      }),
      draws: '|V| along the line is drawn.', pulse: ['sw'],
    },
    {
      id: 'i', title: 'Current extremes',
      do: r`Find \(I_{\max}\) and \(I_{\min}\) in mA.`,
      formula: { sheet: 'tl.vmax', near: ['tl.zext', 'tl.vswr', 'tl.power'] },
      derivation: r`The current wave is \((V_0/Z_0)(1-\Gamma e^{-j2\beta d})\): the reflected current has the opposite sign. So \(|I|\) peaks at \(|V_0|(1+|\Gamma|)/Z_0=V_{\max}/Z_0\), exactly where \(|V|\) dips.`,
      fields: [F('Imax', r`\(I_{\max}\)`, (p, A) => A.Imax, { unit: 'mA' }), F('Imin', r`\(I_{\min}\)`, (p, A) => A.Imin, { unit: 'mA' })],
      mistakes: [{ when: (v, p, A) => Math.abs(v.Imax - A.Imax / 1000) < 0.01 * A.Imax / 1000, say: 'In mA: multiply the amps by 1000.' }],
      hints: [r`The second row of the max/min line, with your \(V_{\max}\), \(V_{\min}\) and \(Z_0\). Amps to mA: times 1000.`],
      working: (p, A) => W({
        given: r`\(V_{\max}=${n(A.Vmax)}\) V, \(V_{\min}=${n(A.Vmin)}\) V, \(Z_0=${p.Z0}\ \Omega\)`,
        need: r`\(I_{\max}\) and \(I_{\min}\) in mA`,
        formulas: r`\(|I|_{\max}=|V|_{\max}/Z_0,\quad |I|_{\min}=|V|_{\min}/Z_0\) (sheet §3)`,
        work: [r`\(I_{\max}=\dfrac{${n(A.Vmax)}}{${p.Z0}}=${n(A.Imax / 1000)}\) A \(=${n(A.Imax)}\) mA`, r`\(I_{\min}=\dfrac{${n(A.Vmin)}}{${p.Z0}}=${n(A.Imin / 1000)}\) A \(=${n(A.Imin)}\) mA`,
          r`(the current peaks where the voltage dips: the reflected current has the opposite sign)`],
        therefore: r`\(I_{\max}=${n(A.Imax)}\) mA and \(I_{\min}=${n(A.Imin)}\) mA.`,
      }),
      draws: '|I|·Z0 is drawn under |V|.', pulse: ['sw'],
    },
    {
      id: 'lam', title: 'Wavelength on the line',
      do: r`Find the wavelength on the line in cm.`,
      formula: { sheet: 'c.lambda', near: ['c.eta', 'wg.vel', 'c.consts'] },
      fields: [F('lam', r`\(\lambda\)`, (p, A) => A.lam, { unit: 'cm' })],
      mistakes: [{ when: (v, p) => Math.abs(v.lam - (3e10 / p.f)) < 0.01 * (3e10 / p.f) && p.vp !== 3e8, say: r`That is the free-space wavelength. On this line use \(v_p\), not \(c\).` }],
      hints: [r`\(\lambda=v/f\) with the line's own speed \(v_p\) (not \(c\)), then metres to cm.`],
      working: (p, A) => W({
        given: r`\(v_p=${nt(p.vp / 1e8, 3)}\times10^8\) m/s, \(f=${nt(p.f / 1e6, 4)}\) MHz`,
        need: r`\(\lambda\) on the line, in cm`,
        formulas: r`\(\lambda=v/f\) (free space: \(v=c\)) (sheet §1)`,
        work: [r`on this line \(v=v_p=${nt(p.vp / 1e8, 3)}\times10^8\) m/s`,
          r`\(\lambda=\dfrac{${nt(p.vp / 1e8, 3)}\times10^8}{${nt(p.f / 1e6, 4)}\times10^6}=${n(A.lam / 100)}\) m \(=${n(A.lam)}\) cm`],
        therefore: r`\(\lambda=${n(A.lam)}\) cm.`,
      }),
    },
    {
      id: 'rot', title: 'Rotate to the first maximum',
      do: r`On the Smith chart, move from \(\Gamma_L\) toward the generator (clockwise) round its circle to the first voltage maximum. Click it, and give the rotation angle.`,
      formula: [{ sheet: 'tl.vz', near: ['tl.gamma', 'tl.vmax', 'tl.spacing'] }, { sheet: 'tl.dmax', near: ['tl.phimin', 'tl.spacing', 'tl.zext'] }],
      fields: [
        Pt('pmax', 'first maximum', 'smith', (p, A) => [A.g, 0], { tol: { r: 0.04 }, constrain: (p, A) => ({ circle: [[0, 0], A.g] }) }),
        F('rotA', 'rotation (clockwise)', (p, A) => A.rot, { unit: '°', tol: { abs: 0.5 }, graph: { abs: 2 } }),
      ],
      mistakes: [{ when: (v, p, A) => Math.abs(v.rotA - (360 - A.rot)) < 1 && Math.abs(A.rot - 180) > 2, say: 'That is the counter-clockwise way round (toward the load). Toward the generator is clockwise.' }],
      hints: [r`In the voltage line, the second term \(\Gamma_Le^{-j2\beta z}\) is the point on the chart: \(|V|\) is largest when that term is positive and real. The rotation is \(2\beta d_{\max}\): use the \(d_{\max}\) line.`],
      working: (p, A) => W({
        given: r`\(\Gamma_L=${n(A.g)}\angle${n(A.ang)}^\circ\) on its circle`,
        need: r`the first voltage maximum, and the clockwise rotation to it`,
        formulas: [VZ, DMAX],
        work: [r`rule: \(e^{ja}e^{jb}=e^{j(a+b)}\)`,
          r`\(\Gamma(z)=\Gamma_Le^{-j2\beta z}=|\Gamma_L|e^{j(\phi_L-2\beta z)}\): same circle, angle \(\phi_L-2\beta z\)`,
          r`toward the generator \(z\) grows, so the angle falls by \(2\beta z\): a clockwise turn`,
          r`\(|1+\Gamma(z)|\) is largest when \(\Gamma(z)\) is real and positive: angle \(0^\circ\), the right-hand crossing`,
          r`rotation \(=2\beta d_{\max}\), with \(\beta=2\pi/\lambda\) (sheet §1; on a line \(\lambda_g=\lambda\)):`,
          r`\(2\beta d_{\max}=\dfrac{4\pi}{\lambda}\left(\dfrac{\phi_L\lambda}{4\pi}+\dfrac{m\lambda}{2}\right)\)`,
          r`\(=\phi_L+2\pi m=\phi_L+360^\circ m\)`,
          A.ang >= 0
            ? r`\(\phi_L=${n(A.ang)}^\circ\ge0\): the smallest \(m\) giving a rotation \(\ge0\) is \(m=0\): \(${n(A.ang)}^\circ+0=${n(A.rot)}^\circ\)`
            : r`\(\phi_L=${n(A.ang)}^\circ\lt0\): the smallest \(m\) giving a rotation \(\ge0\) is \(m=1\): \(${n(A.ang)}^\circ+360^\circ=${n(A.rot)}^\circ\)`],
        therefore: r`the first maximum is the right-hand crossing \(\Gamma=+${n(A.g)}\), after \(${n(A.rot)}^\circ\) of clockwise rotation.`,
      }),
      draws: 'The rotation is drawn on the chart.', pulse: ['smith'],
    },
    {
      id: 'd', title: 'Where the extremes are',
      do: r`Turn the rotation into a distance: how far from the load are the first maximum and the first minimum (cm)?`,
      formula: [{ sheet: 'tl.dmax', near: ['tl.vz', 'tl.phimin', 'tl.zext'] }, { sheet: 'tl.spacing', near: ['tl.dmax', 'tl.vswr', 'tl.zext'] }],
      fields: [F('dmax', r`\(d_{\max}\)`, (p, A) => A.dmax, { unit: 'cm' }), F('dmin', r`\(d_{\min}\)`, (p, A) => A.dmin, { unit: 'cm' })],
      mistakes: [{ when: (v, p, A) => Math.abs(v.dmax - (A.rot / 360) * A.lam) < 0.02 * A.lam, say: r`A full turn of the chart is \(\lambda/2\), not \(\lambda\) (\(\Gamma\) turns at \(2\beta d\)). Halve it.` }],
      hints: [r`The \(d_{\max}\) line with \(\phi_L+2\pi m\) equal to your rotation, in radians. The minimum is \(\lambda/4\) away (before or after, whichever is positive and nearer).`],
      working: (p, A) => W({
        given: r`rotation \(\phi_L+2\pi m=${n(A.rot)}^\circ\), \(\lambda=${n(A.lam)}\) cm (on a line \(\lambda_g=\lambda\))`,
        need: r`\(d_{\max}\) and \(d_{\min}\) in cm`,
        formulas: [DMAX, r`a maximum and the adjacent minimum: \(\lambda_g/4\) apart (sheet §3)`],
        work: [r`\(d_{\max}=\dfrac{(\phi_L+2\pi m)\lambda}{4\pi}\), with the angle in radians`,
          r`\(${n(A.rot)}^\circ=${n(A.rot)}\cdot\dfrac{\pi}{180}=${n(A.rot * Math.PI / 180)}\) rad`,
          r`\(d_{\max}=\dfrac{${n(A.rot * Math.PI / 180)}(${n(A.lam)})}{4\pi}=${n(A.dmax)}\) cm`,
          A.dmin < A.dmax
            ? r`\(d_{\min}=d_{\max}-\dfrac{\lambda}{4}=${n(A.dmax)}-${n(A.lam / 4)}=${n(A.dmin)}\) cm (the nearer one; \(+\lambda/4\) is the next)`
            : r`\(d_{\min}=d_{\max}+\dfrac{\lambda}{4}=${n(A.dmax)}+${n(A.lam / 4)}=${n(A.dmin)}\) cm (\(d_{\max}-\lambda/4\) would be negative)`],
        therefore: r`first maximum \(${n(A.dmax)}\) cm and first minimum \(${n(A.dmin)}\) cm from the load.`,
      }),
      draws: 'The extremes are marked on the standing wave.', pulse: ['sw'],
    },
    {
      id: 'z', title: 'Impedance at the extremes',
      do: r`Find the line impedance at the voltage maximum and at the voltage minimum.`,
      formula: { sheet: 'tl.zext', near: ['tl.spacing', 'tl.vswr', 'tl.vmax'] },
      fields: [F('Zmax', r`\(Z(d_{\max})\)`, (p, A) => A.Zmax, { unit: 'Ω' }), F('Zmin', r`\(Z(d_{\min})\)`, (p, A) => A.Zmin, { unit: 'Ω' })],
      mistakes: [{ when: (v, p, A) => Math.abs(v.Zmax - A.Zmin) < 0.5 && Math.abs(v.Zmin - A.Zmax) < 0.5, say: 'Swapped: the impedance is high where the voltage is high.' }],
      hints: [r`The impedance-at-the-extremes line, with your \(S\) and \(Z_0\).`],
      working: (p, A) => W({
        given: r`\(S=${n(A.s)}\), \(Z_0=${p.Z0}\ \Omega\)`,
        need: r`\(Z(d_{\max})\) and \(Z(d_{\min})\)`,
        formulas: r`at a \(V_{\max}\): \(Z=SZ_0\) (real); at a \(V_{\min}\): \(Z=Z_0/S\) (real) (sheet §3)`,
        work: [r`\(Z(d_{\max})=${n(A.s)}(${p.Z0})=${n(A.Zmax)}\ \Omega\)`, r`\(Z(d_{\min})=\dfrac{${p.Z0}}{${n(A.s)}}=${n(A.Zmin)}\ \Omega\)`],
        therefore: r`\(Z(d_{\max})=${n(A.Zmax)}\ \Omega\) and \(Z(d_{\min})=${n(A.Zmin)}\ \Omega\).`,
      }),
      draws: 'Both points are on the chart.', pulse: ['smith'],
    },
  ],

  plots: [
    {
      id: 'smith', title: 'Smith chart: Γ turns clockwise toward the generator', h: 400, hover: 'gamma', measure: true, z0: ({ p }) => p.Z0,
      legend: [['--a', 'load'], ['--b', 'rotation to V max'], ['--c', 'V max, V min'], ['--d', 'VSWR circle']],
      draw(cv, { p, A, v, done, fin }) {
        if (fin) A = solve({ ...p, ZL: [p.ZL[0], v.XL] });
        const points = [], arcs = [];
        if (done('gamma')) points.push({ g: A.G, label: 'ZL' });
        if (done('rot')) arcs.push({ r: A.g * 0.86, from: A.ang, sweep: A.rot, label: `${nt(A.rot, 4)}°` });
        if (done('rot')) points.push({ g: [A.g, 0], label: done('z') ? `${nt(A.Zmax, 4)} Ω` : 'V max', col: css('--c') });
        if (done('d')) points.push({ g: [-A.g, 0], label: done('z') ? `${nt(A.Zmin, 4)} Ω` : 'V min', col: css('--c') });
        return smithPlot(cv, { points, arcs, circles: done('s') ? [A.g] : [] });
      },
    },
    {
      id: 'sw', title: '|V(d)| and |I(d)|·Z0 along the line', h: 230, hover: 'xy',
      legend: [['--a', '|V| (V)'], ['--c', '|I|·Z0 (V)'], ['--b', 'first max and min']],
      draw(cv, { p, A, v, done, fin }) {
        if (fin) A = solve({ ...p, ZL: [p.ZL[0], v.XL] });
        if (!done('v')) return swPlot(cv, [0, 0], { V0: p.V0, lam: A.lam / 100, unit: 'cm', note: 'Find the voltage extremes to draw the standing wave.' });
        const marks = done('d') ? [{ d: A.dmax / 100, label: `max ${nt(A.dmax, 4)}` }, { d: A.dmin / 100, label: `min ${nt(A.dmin, 4)}` }] : [];
        const f = swPlot(cv, A.G, { V0: p.V0, lam: A.lam / 100, unit: 'cm', marks });
        return f;
      },
    },
  ],

  controls: [{ id: 'XL', label: 'X_L (Ω)', min: -150, max: 150, step: 1, init: p => p.ZL[1], after: 'z' }],
  readout: ({ p, v, done }) => {
    if (!done('z')) return 'The slider unlocks at the end.';
    const G = rf.gammaL([p.ZL[0], v.XL], p.Z0), g = rf.cabs(G), e = rf.extremes(rf.carg(G), p.vp / p.f);
    return `Z_L = ${p.ZL[0]} ${v.XL < 0 ? '−' : '+'} j${Math.abs(v.XL)} Ω   Γ = ${nt(g, 3)} ∠ ${nt(deg(rf.carg(G)), 4)}°\nV max ${nt(p.V0 * (1 + g), 4)} V at ${nt(e.dmax * 100, 4)} cm   V min ${nt(p.V0 * (1 - g), 4)} V at ${nt(e.dmin * 100, 4)} cm`;
  },
  controlsNote: 'Change the reactance: an inductive load (X > 0) puts the first maximum within λ/4 of the load, a capacitive one (X negative) puts the minimum there first.',

  remember: [
    r`\(V_{\max,\min}=|V_0|(1\pm|\Gamma|)\); \(I_{\max,\min}=V_{\max,\min}/Z_0\), at the opposite places.`,
    r`Toward the generator \(\Gamma\) turns clockwise by \(2\beta d\): a full turn is \(\lambda/2\), so \(d=(\lambda/4)(\theta/180^\circ)\).`,
    r`\(d_{\max}=\phi_L\lambda/(4\pi)\); \(d_{\min}=d_{\max}\pm\lambda/4\); \(Z=SZ_0\) at the max, \(Z_0/S\) at the min.`,
  ],
};
