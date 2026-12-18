// ELEC 4503 practice 2.3: standing waves on a line with a complex load (extremes, where they are, impedance there),
// with the Smith chart run backwards: plot the load, draw its circle, rotate to the extremes on the "toward generator" scale.
// Daily numbers: Finals Daily Problems, ELEC 4503 Day 6.
import { F, W, Pt, n, nt, pick, rf, css } from '../../../playground/kit.js';
import { smithPlot, swPlot, zChart, wtg, COOKBOOK, WHY } from '../common.js';

const r = String.raw;
const deg = x => (x * 180) / Math.PI;
const zTex = z => `${n(z[0])}${z[1] < 0 ? '-' : '+'}j${n(Math.abs(z[1]))}`;

function solve(p) {
  const G = rf.gammaL(p.ZL, p.Z0), g = rf.cabs(G), phi = rf.carg(G), s = rf.vswr(g);
  const lam = p.vp / p.f, e = rf.extremes(phi, lam), wL = wtg(deg(phi));
  return {
    G, g, ang: deg(phi), s, Vmax: p.V0 * (1 + g), Vmin: p.V0 * (1 - g), Imax: (1000 * p.V0 * (1 + g)) / p.Z0, Imin: (1000 * p.V0 * (1 - g)) / p.Z0,
    lam: lam * 100, dmax: e.dmax * 100, dmin: e.dmin * 100, Zmax: s * p.Z0, Zmin: p.Z0 / s,
    zr: p.ZL[0] / p.Z0, zi: p.ZL[1] / p.Z0,
    wL,                                                 // the load on the "wavelengths toward generator" scale
    dmaxL: (((0.25 - wL) % 0.5) + 0.5) % 0.5,           // clockwise from the load to the right crossing (V max), in wavelengths
    dminL: (((0.5 - wL) % 0.5) + 0.5) % 0.5,            // ... and to the left crossing (V min)
    rot: (((deg(phi) % 360) + 360) % 360),              // the same turn to the maximum, as an angle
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
    a transistor, and the points where the impedance is purely real are where a matching stub or transformer is easiest to place.
    The Smith chart finds all of it with a compass and the rim scale: no complex division.`,
  insights: {
    gamma: (p, A) => r`\(z_L=${zTex([A.zr, A.zi])}\) is off the horizontal axis, so the load is neither a peak nor a dip: its point is \(\Gamma_L=${nt(A.g, 4)}\angle${nt(A.ang, 4)}^\circ\), and the first peak is some way down the line.`,
    s: (p, A) => r`VSWR ${nt(A.s, 4)}, \(|\Gamma_L|=${nt(A.g, 3)}\): the peaks are ${nt(A.s, 3)} times the dips. Only \(${nt(100 * (1 - A.g * A.g), 3)}\,\%\) of the incident power reaches the load.`,
    v: (p, A) => r`\(V_{\max}=${nt(A.Vmax, 4)}\) V is ${nt(A.Vmax / p.V0, 3)}× the incident amplitude: rate the cable and anything connected along it for that peak, not for ${p.V0} V.`,
    i: (p, A) => r`The current peaks (${nt(A.Imax, 4)} mA) where the voltage dips. Same ratio \(S\): \(I_{\max}/I_{\min}=V_{\max}/V_{\min}\).`,
    lam: (p, A) => r`\(\lambda=${nt(A.lam, 4)}\) cm on this line (\(v_p\lt c\) slows it). The pattern repeats every \(\lambda/2=${nt(A.lam / 2, 4)}\) cm: one full turn of the Smith chart.`,
    rot: (p, A) => r`Moving toward the generator turns the point clockwise on its circle. It reaches the right crossing (a voltage maximum) after \(${nt(A.dmaxL, 3)}\lambda\) on the scale, ${A.dmaxL < 0.25 ? 'before' : 'after'} the minimum.`,
    d: (p, A) => r`First maximum ${nt(A.dmax, 4)} cm and first minimum ${nt(A.dmin, 4)} cm from the load, \(\lambda/4=${nt(A.lam / 4, 4)}\) cm (half a turn) apart. A slotted line finds these positions; Prob. 2.4 runs this backwards.`,
    z: (p, A) => r`At the maximum the line looks like \(${nt(A.Zmax, 4)}\ \Omega\), at the minimum \(${nt(A.Zmin, 4)}\ \Omega\), both real. A quarter-wave transformer of \(\sqrt{Z_0\cdot${nt(A.Zmin, 4)}}=${nt(Math.sqrt(p.Z0 * A.Zmin), 4)}\ \Omega\) placed at the minimum would match the load.`,
  },

  steps: [
    {
      id: 'gamma', title: 'Plot the load',
      do: r`What is the normalized load \(z_L=r+jx\)? Mark it on the Smith chart.`,
      formula: { sheet: 'tl.gamma', near: ['tl.y', 'tl.zext', 'tl.vswr'] },
      derivation: WHY.chart,
      fields: [F('zr', r`\(r\)`, (p, A) => A.zr), F('zi', r`\(x\)`, (p, A) => A.zi),
        Pt('pL', r`\(z_L\) on the chart`, 'smith', (p, A) => A.G, { tol: { r: 0.04 } })],
      mistakes: [{ when: (v, p, A) => Array.isArray(v.pL) && Math.abs(v.pL[0] - A.G[0]) < 0.06 && Math.abs(v.pL[1] + A.G[1]) < 0.06, say: 'Wrong half: +x arcs are in the top half of the chart, −x arcs in the bottom half.' }],
      hints: [p => r`The second form of the \(\Gamma_L\) line shows what the chart is drawn in: \(Z_L/Z_0\). Divide both parts of \(Z_L\) by \(Z_0\), then find where that \(r\) circle meets that \(x\) arc (${p.ZL[1] > 0 ? 'top' : 'bottom'} half).`],
      working: (p, A) => W({
        given: r`\(Z_0=${p.Z0}\ \Omega\), \(Z_L=${zTex(p.ZL)}\ \Omega\)`,
        need: r`\(z_L=r+jx\), and its point on the chart`,
        formulas: r`\(Z_L=Z_0\dfrac{1+\Gamma_L}{1-\Gamma_L}\), so the chart prints \(z=Z/Z_0\) (sheet §3)`,
        work: [r`Step 1 (the chart): every point is a normalized impedance \(z=r+jx\)`,
          r`\(r=\dfrac{R_L}{Z_0}=\dfrac{${p.ZL[0]}}{${p.Z0}}=${n(A.zr)}\), \(\ x=\dfrac{X_L}{Z_0}=\dfrac{${p.ZL[1]}}{${p.Z0}}=${n(A.zi)}\)`,
          r`the point is where the \(r=${n(A.zr)}\) circle crosses the \(x=${n(A.zi)}\) arc (${A.zi > 0 ? 'top' : 'bottom'} half)`],
        therefore: r`\(z_L=${zTex([A.zr, A.zi])}\), marked on the chart. That point is \(\Gamma_L\).`,
      }),
      draws: 'The load is on the Smith chart.', pulse: ['smith'],
    },
    {
      id: 's', title: 'VSWR circle',
      do: r`Draw the load's VSWR circle. Where does it cross the right-hand axis? Give the VSWR and \(|\Gamma_L|\).`,
      formula: { sheet: 'tl.vswr', near: ['tl.vmax', 'tl.zext', 'tl.loss'] },
      derivation: WHY.circle,
      fields: [
        Pt('pS', 'right-hand crossing', 'smith', (p, A) => [A.g, 0], { tol: { r: 0.03 }, compare: 'x', constrain: () => ({ y: 0 }) }),
        F('s', r`\(S\)`, (p, A) => A.s, { graph: { rel: 0.05 } }), F('g', r`\(|\Gamma_L|\)`, (p, A) => A.g, { graph: { rel: 0.04 } }),
      ],
      mistakes: [{ when: v => Array.isArray(v.pS) && v.pS[0] < 0, say: r`That is the left crossing, \(r=1/S\). The VSWR is read where the circle crosses on the right.` },
        { when: (v, p, A) => Math.abs(v.s - 1 / A.s) < 0.03, say: 'VSWR is at least 1: that is r at the left crossing (1/S).' }],
      hints: [r`Compass point on the centre, pencil on your load. Read the printed \(r\) where the circle crosses the right-hand axis; the VSWR line, second form, turns it into \(|\Gamma_L|\) (or measure the radius with the ruler: rim \(=1\)).`],
      working: (p, A) => W({
        given: r`\(z_L=${zTex([A.zr, A.zi])}\) on the chart`,
        need: r`the VSWR circle, \(S\) and \(|\Gamma_L|\)`,
        formulas: r`\(S=\dfrac{1+|\Gamma_L|}{1-|\Gamma_L|},\qquad |\Gamma_L|=\dfrac{S-1}{S+1}\) (sheet §3)`,
        work: [r`Step 2 (VSWR circle): compass on the centre, opened to the load; draw the circle`,
          r`it crosses the right-hand axis at \(r\approx${n(A.s, 3)}\): that \(r\) is \(S\)`,
          r`\(|\Gamma_L|=\dfrac{${n(A.s)}-1}{${n(A.s)}+1}=${n(A.g)}\) (the ruler from the centre to the load gives the same radius)`],
        therefore: r`\(S=${n(A.s)}\) and \(|\Gamma_L|=${n(A.g)}\).`,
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
      do: r`Going from the load toward the generator, where is the first voltage maximum on the chart? Mark it. Where does the load sit on the "wavelengths toward generator" scale, and how far (in wavelengths) is the maximum from it?`,
      formula: [{ sheet: 'tl.spacing', near: ['tl.dmax', 'tl.phimin', 'tl.zext'] }, { sheet: 'tl.zext', near: ['tl.vswr', 'tl.vmax', 'tl.spacing'] }],
      derivation: WHY.rotate + WHY.ends,
      fields: [
        Pt('pmax', 'first maximum', 'smith', (p, A) => [A.g, 0], { tol: { r: 0.04 }, constrain: (p, A) => ({ circle: [[0, 0], A.g] }) }),
        F('wL', 'load on the toward-generator scale', (p, A) => A.wL, { unit: 'λ', mod: 0.5, tol: { abs: 0.002 }, graph: { abs: 0.006 } }),
        F('dmaxL', r`\(d_{\max}/\lambda\)`, (p, A) => A.dmaxL, { unit: 'λ', tol: { abs: 0.002 }, graph: { abs: 0.006 } }),
      ],
      mistakes: [
        { when: v => Array.isArray(v.pmax) && v.pmax[0] < 0, say: r`That is the left crossing: \(\Gamma\) negative, a voltage minimum. The maximum is the right crossing.` },
        { when: (v, p, A) => Math.abs(v.wL - (0.5 - A.wL) % 0.5) < 0.004 && Math.abs(A.wL - 0.25) > 0.01, say: 'That is the toward-load scale (outer). Toward the generator is the inner row of numbers, counting clockwise from the left end.' },
        { when: (v, p, A) => Math.abs(v.dmaxL - (0.5 - A.dmaxL)) < 0.004 && Math.abs(A.dmaxL - 0.25) > 0.01, say: 'That is the counter-clockwise way round (toward the load). Toward the generator is clockwise.' },
      ],
      hints: [r`Pencil line from the centre through the load, out to the inner scale: that is the load's reading. Then go clockwise round the circle to the crossing where \(\Gamma\) is positive real; the right crossing reads 0.25 on the same scale.`],
      working: (p, A) => W({
        given: r`the load on its circle; the right crossing (\(r=S=${n(A.s)}\)) is a \(V_{\max}\)`,
        need: r`the first \(V_{\max}\) toward the generator, and its distance in wavelengths`,
        formulas: [r`successive minima (or maxima): \(\lambda/2\) apart (sheet §3), so a full turn is \(\lambda/2\)`, r`at a \(V_{\max}\): \(Z=SZ_0\) (real) (sheet §3)`],
        work: [r`Step 3 (the extremes): \(V_{\max}\) is the right crossing; it reads \(0.25\) on both rim scales`,
          r`pencil line from the centre through \(z_L\): it meets the "toward generator" scale (inner) at \(${n(A.wL, 3)}\)`,
          r`Step 4 (rotate): toward the GENERATOR is clockwise, so the reading grows`,
          A.wL <= 0.25 ? r`\(d_{\max}=0.25-${n(A.wL, 3)}=${n(A.dmaxL, 3)}\lambda\)` : r`past 0.5 the scale starts again at 0: \(d_{\max}=0.5-${n(A.wL, 3)}+0.25=${n(A.dmaxL, 3)}\lambda\)`,
          r`(as an angle: \(720^\circ\times${n(A.dmaxL, 3)}=${n(A.rot)}^\circ\) clockwise)`],
        therefore: r`the first maximum is the right crossing, \(${n(A.dmaxL, 3)}\lambda\) from the load.`,
      }),
      draws: 'The clockwise turn to the maximum is drawn.', pulse: ['smith'],
    },
    {
      id: 'd', title: 'Where the extremes are',
      do: r`Mark the first voltage minimum on the chart. How far from the load are the first maximum and the first minimum, in cm?`,
      formula: [{ sheet: 'tl.spacing', near: ['tl.dmax', 'tl.vswr', 'tl.zext'] }, { sheet: 'tl.dmax', near: ['tl.vz', 'tl.phimin', 'tl.zext'] }],
      fields: [
        Pt('pmin', 'first minimum', 'smith', (p, A) => [-A.g, 0], { tol: { r: 0.04 }, constrain: (p, A) => ({ circle: [[0, 0], A.g] }) }),
        F('dmax', r`\(d_{\max}\)`, (p, A) => A.dmax, { unit: 'cm', graph: { rel: 0.03 } }), F('dmin', r`\(d_{\min}\)`, (p, A) => A.dmin, { unit: 'cm', graph: { rel: 0.03 } }),
      ],
      mistakes: [{ when: (v, p, A) => Math.abs(v.dmax - A.dmaxL * A.lam / 2) < 0.02 * A.lam, say: r`The scale is already in wavelengths: \(d=(d/\lambda)\times\lambda\), not \(\times\lambda/2\).` },
        { when: v => Array.isArray(v.pmin) && v.pmin[0] > 0, say: 'That is the right crossing, the maximum. The minimum is the left crossing (Γ negative real).' }],
      hints: [r`The minimum is the left crossing, half a turn (\(\lambda/4\)) from the maximum; on the "toward generator" scale it reads 0 (or 0.5). Multiply each scale distance by \(\lambda\).`],
      working: (p, A) => W({
        given: r`load at \(${n(A.wL, 3)}\) on the "toward generator" scale, \(d_{\max}=${n(A.dmaxL, 3)}\lambda\), \(\lambda=${n(A.lam)}\) cm`,
        need: r`the first \(V_{\min}\), and \(d_{\max}\), \(d_{\min}\) in cm`,
        formulas: [r`a maximum and the adjacent minimum: \(\lambda/4\) apart (sheet §3)`],
        work: [r`Step 3: \(V_{\min}\) is the left crossing, \(r=1/S\); it reads \(0\) (\(=0.5\)) on the scale`,
          r`Step 4, clockwise from the load: \(d_{\min}=0.5-${n(A.wL, 3)}=${n(A.dminL, 3)}\lambda\) (${A.dminL < A.dmaxL ? r`before the maximum` : r`\(\lambda/4\) after the maximum`})`,
          r`\(d_{\max}=${n(A.dmaxL, 3)}\times${n(A.lam)}=${n(A.dmax)}\) cm`,
          r`\(d_{\min}=${n(A.dminL, 3)}\times${n(A.lam)}=${n(A.dmin)}\) cm`],
        therefore: r`first maximum \(${n(A.dmax)}\) cm and first minimum \(${n(A.dmin)}\) cm from the load.`,
      }),
      draws: 'The extremes are marked on the chart and on the standing wave.', pulse: ['smith', 'sw'],
    },
    {
      id: 'z', title: 'Impedance at the extremes',
      do: r`Find the line impedance at the voltage maximum and at the voltage minimum.`,
      formula: { sheet: 'tl.zext', near: ['tl.spacing', 'tl.vswr', 'tl.vmax'] },
      derivation: WHY.ends,
      fields: [F('Zmax', r`\(Z(d_{\max})\)`, (p, A) => A.Zmax, { unit: 'Ω' }), F('Zmin', r`\(Z(d_{\min})\)`, (p, A) => A.Zmin, { unit: 'Ω' })],
      mistakes: [{ when: (v, p, A) => Math.abs(v.Zmax - A.Zmin) < 0.5 && Math.abs(v.Zmin - A.Zmax) < 0.5, say: 'Swapped: the impedance is high where the voltage is high.' }],
      hints: [r`Read the printed \(r\) at each crossing; the impedance-at-the-extremes line says what they are. Then \(Z=Z_0z\).`],
      working: (p, A) => W({
        given: r`\(S=${n(A.s)}\), \(Z_0=${p.Z0}\ \Omega\)`,
        need: r`\(Z(d_{\max})\) and \(Z(d_{\min})\)`,
        formulas: r`at a \(V_{\max}\): \(Z=SZ_0\) (real); at a \(V_{\min}\): \(Z=Z_0/S\) (real) (sheet §3)`,
        work: [r`Step 5 (read): at the right crossing \(z=S=${n(A.s)}\); at the left crossing \(z=1/S=${n(1 / A.s)}\)`,
          r`\(Z(d_{\max})=Z_0z=${p.Z0}(${n(A.s)})=${n(A.Zmax)}\ \Omega\)`, r`\(Z(d_{\min})=${p.Z0}(${n(1 / A.s)})=${n(A.Zmin)}\ \Omega\)`],
        therefore: r`\(Z(d_{\max})=${n(A.Zmax)}\ \Omega\) and \(Z(d_{\min})=${n(A.Zmin)}\ \Omega\).`,
      }),
      draws: 'Both crossings are labelled.', pulse: ['smith'],
    },
  ],

  plots: [
    {
      id: 'smith', title: 'Smith chart: the load, its circle, and clockwise toward the generator', h: 560, hover: 'gamma', measure: true, z0: ({ p }) => p.Z0,
      legend: [['--a', 'load'], ['--d', 'VSWR circle'], ['--b', 'clockwise to V max'], ['--c', 'V max, V min']],
      draw(cv, { p, A, v, done, fin }) {
        if (fin) A = solve({ ...p, ZL: [p.ZL[0], v.XL] });
        const o = { circles: [], points: [], rots: [], rays: [] };
        if (done('gamma')) o.points.push({ g: A.G, label: `LOAD z = ${zChart([A.zr, A.zi])}`, col: css('--a') });
        if (done('s')) { o.circles.push(A.g); if (!done('rot')) o.points.push({ g: [A.g, 0], label: `r = S = ${nt(A.s, 3)}`, col: css('--d'), below: false }); }
        if (done('rot')) {
          o.rays.push({ g: A.G });
          o.rots.push({ g: A.g, from: A.ang, sweep: A.rot, label: `${nt(A.dmaxL, 3)} λ toward generator` });
          o.points.push({ g: [A.g, 0], label: done('z') ? `V max: ${nt(A.Zmax, 4)} Ω` : 'V max', col: css('--c'), below: false });
        }
        if (done('d')) o.points.push({ g: [-A.g, 0], label: done('z') ? `V min: ${nt(A.Zmin, 4)} Ω` : 'V min', col: css('--c') });
        return smithPlot(cv, o);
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
    const A = solve({ ...p, ZL: [p.ZL[0], v.XL] });
    return `Z_L = ${p.ZL[0]} ${v.XL < 0 ? '−' : '+'} j${Math.abs(v.XL)} Ω   load at ${nt(A.wL, 3)} λ toward generator\nV max ${nt(A.Vmax, 4)} V at ${nt(A.dmax, 4)} cm   V min ${nt(A.Vmin, 4)} V at ${nt(A.dmin, 4)} cm`;
  },
  controlsNote: 'Change the reactance: an inductive load (X > 0, top half) reaches the maximum first, within λ/4 of the load; a capacitive one (X negative, bottom half) reaches the minimum first.',

  remember: [
    ...COOKBOOK,
    r`\(V_{\max,\min}=|V_0|(1\pm|\Gamma|)\); \(I_{\max,\min}=V_{\max,\min}/Z_0\), at the opposite places; \(Z=SZ_0\) at the max, \(Z_0/S\) at the min.`,
  ],
};
