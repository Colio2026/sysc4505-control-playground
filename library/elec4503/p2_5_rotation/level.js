// ELEC 4503 practice 2.5: rotating Gamma round its circle to the voltage extremes and to a given distance, on the Smith chart.
import { F, W, Pt, n, nt, pick, rf, css, line } from '../../../playground/kit.js';
import { smithPlot, swPlot, zChart, wtg, COOKBOOK, WHY } from '../common.js';

const r = String.raw;
const deg = x => (x * 180) / Math.PI, rad = d => (d * Math.PI) / 180;
const wrap = d => ((((d + 180) % 360) + 360) % 360) - 180;
const zTex = z => `${n(z[0])}${z[1] < 0 ? '-' : '+'}j${n(Math.abs(z[1]))}`;
const FRAC = { 0.125: r`\lambda/8`, 0.25: r`\lambda/4`, 0.0625: r`\lambda/16`, 0.375: r`3\lambda/8`, 0.1: r`0.1\lambda`, 0.2: r`0.2\lambda`, 0.3: r`0.3\lambda` };
const dTex = p => FRAC[p.dfrac] || `${p.dfrac}\\lambda`;
const m5 = x => ((x % 0.5) + 0.5) % 0.5;

function solve(p) {
  const G = rf.gammaL(p.ZL, p.Z0), g = rf.cabs(G), ang = deg(rf.carg(G));
  const lam = (3e8 / p.f) * 100;                                 // cm, air line
  const thMax = ((ang % 360) + 360) % 360, thMin = (((ang - 180) % 360) + 360) % 360;
  const angE = wrap(ang - 720 * p.dfrac), GE = [g * Math.cos(rad(angE)), g * Math.sin(rad(angE))], ZE = rf.zFromGamma(GE, p.Z0);
  const wL = wtg(ang);                                           // the load on the "wavelengths toward generator" scale
  return {
    G, g, ang, s: rf.vswr(g), lam, thMax, dMax: (thMax / 720) * lam, thMin, dMin: (thMin / 720) * lam,
    wL, dMaxL: thMax / 720, dMinL: thMin / 720, wE: m5(wL + p.dfrac),
    rotE: 720 * p.dfrac, angE, GE, Zre: ZE[0], Zim: ZE[1], zrE: ZE[0] / p.Z0, ziE: ZE[1] / p.Z0,
  };
}

export default {
  id: 'p2_5',
  title: 'Rotation in the Γ-plane',
  source: 'Practice §2 Prob 5',
  tagline: 'Moving along a lossless line does not change |Γ|, only its angle. The Smith chart turns that into a rotation you can do with a compass and the rim scale.',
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
    (c) Find \(\Gamma\) and \(Z\) at \(d=${dTex(p)}\) from the load.</p>`,

  intro: r`Every impedance-matching design starts here: a load that is wrong at its terminals looks different a little way down the line, and somewhere it looks
    like \(Z_0\) plus a pure reactance (where a stub can cancel it) or like a pure resistance (where a quarter-wave transformer can fix it).
    Finding those places is a rotation at constant radius, clockwise toward the generator. On paper that is a compass and the chart's "wavelengths toward generator" scale.`,
  insights: {
    z: p => r`\(z_L=${zTex([p.ZL[0] / p.Z0, p.ZL[1] / p.Z0])}\): the chart is labelled in \(r\) and \(x\) so a load in ohms can be placed without any complex arithmetic. Where it lands <i>is</i> \(\Gamma_L\).`,
    g: (p, A) => r`\(\Gamma_L=${nt(A.g, 4)}\angle${nt(A.ang, 4)}^\circ\): ${nt(100 * A.g * A.g, 3)} % of the power is reflected. The ruler gives \(|\Gamma|\) because the chart is drawn with the rim at \(|\Gamma|=1\); the protractor gives the angle because the chart is the \(\Gamma\)-plane itself.`,
    circ: (p, A) => r`VSWR ${nt(A.s, 4)}. Walking along a lossless line keeps \(|\Gamma|\) the same and only turns it, so every point of this line sits on your circle; where it crosses on the right, \(z\) is real and equal to \(S\).`,
    vmax: (p, A) => r`\(${nt(A.dMaxL, 3)}\lambda=${nt(A.dMax, 4)}\) cm (\(${nt(A.thMax, 4)}^\circ\) of rotation). There the line looks like \(SZ_0=${nt(A.s * p.Z0, 4)}\ \Omega\), purely resistive.`,
    vmin: (p, A) => r`The minimum is half a turn from the maximum (a quarter wavelength away): \(${nt(A.dMin, 4)}\) cm, where the line looks like \(Z_0/S=${nt(p.Z0 / A.s, 4)}\ \Omega\). A quarter-wave transformer here would need \(\sqrt{${p.Z0}\cdot${nt(p.Z0 / A.s, 4)}}=${nt(Math.sqrt((p.Z0 * p.Z0) / A.s), 4)}\ \Omega\).`,
    e8: (p, A) => r`\(${dTex(p)}\) is \(${nt(A.rotE, 4)}^\circ\) of rotation: \(\Gamma\) goes from \(${nt(A.ang, 4)}^\circ\) to \(${nt(A.angE, 4)}^\circ\) without changing size. The mismatch is the same everywhere; only its look changes.`,
    z8: (p, A) => r`\(Z=${nt(A.Zre, 4)}${A.Zim < 0 ? '-' : '+'}j${nt(Math.abs(A.Zim), 4)}\ \Omega\) here${Math.abs(A.Zre - p.Z0) < 0.03 * p.Z0 ? r`: the point is on the \(r=1\) circle, so the real part is exactly \(Z_0\); a series reactance of \(${nt(-A.Zim, 4)}\ \Omega\) at this point would match the line. That is the idea behind stub matching.` : ': the same load, seen through a short piece of line, looks quite different.'}`,
  },

  steps: [
    {
      id: 'z', title: '(a) Plot the load',
      do: r`(a) What is the normalized load \(z_L=r+jx\)? Mark it on the Smith chart.`,
      formula: { sheet: 'tl.gamma', near: ['tl.y', 'tl.zext', 'tl.vswr'] },
      derivation: WHY.chart,
      fields: [
        F('zr', r`\(r\)`, p => p.ZL[0] / p.Z0), F('zi', r`\(x\)`, p => p.ZL[1] / p.Z0),
        Pt('pL', r`\(z_L\) on the chart`, 'smith', (p, A) => A.G, { tol: { r: 0.04 } }),
      ],
      mistakes: [{ when: (v, p, A) => Array.isArray(v.pL) && Math.abs(v.pL[0] - A.G[0]) < 0.06 && Math.abs(v.pL[1] + A.G[1]) < 0.06, say: 'Wrong half: +x arcs are in the top half of the chart, −x arcs in the bottom half.' }],
      hints: [p => r`The second form of the \(\Gamma_L\) line shows what the chart is drawn in: \(Z_L/Z_0\). Divide both parts of \(Z_L\) by \(Z_0\), then find where that \(r\) circle meets that \(x\) arc (${p.ZL[1] > 0 ? 'top' : 'bottom'} half).`],
      working: p => W({
        given: r`\(Z_0=${p.Z0}\ \Omega\), \(Z_L=${zTex(p.ZL)}\ \Omega\)`,
        need: r`\(z_L=r+jx\), and its point on the chart`,
        formulas: r`\(Z_L=Z_0\dfrac{1+\Gamma_L}{1-\Gamma_L}\), so the chart prints \(z=Z/Z_0\) (sheet §3)`,
        work: [r`Step 1 (the chart): every point is a normalized impedance \(z=r+jx\)`,
          r`\(r=\dfrac{R_L}{Z_0}=\dfrac{${p.ZL[0]}}{${p.Z0}}=${n(p.ZL[0] / p.Z0)}\), \(\ x=\dfrac{X_L}{Z_0}=\dfrac{${p.ZL[1]}}{${p.Z0}}=${n(p.ZL[1] / p.Z0)}\)`,
          r`the point is where the \(r=${n(p.ZL[0] / p.Z0)}\) circle crosses the \(x=${n(p.ZL[1] / p.Z0)}\) arc (${p.ZL[1] > 0 ? 'top' : 'bottom'} half)`],
        therefore: r`\(z_L=${zTex([p.ZL[0] / p.Z0, p.ZL[1] / p.Z0])}\), marked on the chart. That point is \(\Gamma_L\).`,
      }),
      draws: 'The load is on the chart.', pulse: ['smith'],
    },
    {
      id: 'g', title: '(a) Γ: ruler and protractor',
      do: r`Find \(\Gamma_L\): magnitude and angle in degrees.`,
      formula: { sheet: 'tl.gamma', near: ['tl.vz', 'tl.vswr', 'tl.zext'] },
      fields: [F('g', r`\(|\Gamma_L|\)`, (p, A) => A.g, { graph: { rel: 0.04 } }), F('ang', r`\(\angle\Gamma_L\)`, (p, A) => A.ang, { unit: '°', mod: 360, tol: { abs: 0.3 }, graph: { abs: 2 } })],
      hints: [r`The chart is the \(\Gamma\)-plane: the ruler from the centre to your point gives \(|\Gamma_L|\) (rim \(=1\)); the protractor at the centre, from the right-hand axis, gives the angle.`],
      working: (p, A) => W({
        given: r`the load's point \(z_L=${zTex([p.ZL[0] / p.Z0, p.ZL[1] / p.Z0])}\) on the chart`,
        need: r`\(|\Gamma_L|\) and \(\angle\Gamma_L\)`,
        formulas: r`\(\Gamma_L=|\Gamma_L|e^{j\phi_L}\) (sheet §3): the point's distance and direction from the centre`,
        work: [r`ruler from the centre to the point: \(|\Gamma_L|\approx${n(A.g, 3)}\) of the radius (rim \(=1\))`,
          r`protractor at the centre, from the right-hand axis (counter-clockwise positive): \(\phi_L\approx${n(A.ang, 3)}^\circ\)`,
          r`check (sheet line, divided by \(Z_0\)): \(\Gamma_L=\dfrac{z_L-1}{z_L+1}=${n(A.g)}\angle${n(A.ang)}^\circ\)`],
        therefore: r`\(\Gamma_L=${n(A.g)}\angle${n(A.ang)}^\circ\).`,
      }),
      draws: 'The ruler line from the centre to the load is drawn.', pulse: ['smith'],
    },
    {
      id: 'circ', title: '(a) Draw the circle, read S',
      do: r`Draw the constant-VSWR circle through your load. Where does it cross the right-hand axis, and what is the VSWR?`,
      formula: { sheet: 'tl.vswr', near: ['tl.vmax', 'tl.zext', 'tl.loss'] },
      derivation: WHY.circle,
      fields: [
        Pt('pS', 'right-hand crossing', 'smith', (p, A) => [A.g, 0], { tol: { r: 0.04 }, compare: 'x', constrain: () => ({ y: 0 }) }),
        F('s', r`\(S\)`, (p, A) => A.s, { graph: { rel: 0.06 } }),
      ],
      mistakes: [{ when: (v, p, A) => Array.isArray(v.pS) && v.pS[0] < 0, say: 'That is the left crossing (r = 1/S). S is read on the right.' }],
      hints: [r`Compass at the centre, pencil on your load. Read the printed \(r\) where the circle crosses the right-hand axis; the VSWR line says what that number is.`],
      working: (p, A) => W({
        given: r`\(|\Gamma_L|=${n(A.g)}\), the load on the chart`,
        need: r`the VSWR circle, and \(S\)`,
        formulas: r`\(S=\dfrac{V_{\max}}{V_{\min}}=\dfrac{1+|\Gamma_L|}{1-|\Gamma_L|}\) (sheet §3)`,
        work: [r`Step 2 (VSWR circle): compass on the centre, opened to the load; draw the circle`,
          r`it crosses the right-hand axis at \(r\approx${n(A.s, 3)}\); there \(\Gamma=+|\Gamma_L|\), so \(z=\dfrac{1+|\Gamma_L|}{1-|\Gamma_L|}=S\)`,
          r`check: \(S=\dfrac{1+${n(A.g)}}{1-${n(A.g)}}=${n(A.s)}\)`],
        therefore: r`\(S=${n(A.s)}\), the \(r\) value where your circle crosses on the right.`,
      }),
      draws: 'Your circle is drawn: every Γ on this line is on it.', pulse: ['smith'],
    },
    {
      id: 'vmax', title: '(b) First voltage maximum',
      do: r`(b) Mark the first voltage maximum on the chart. Where does the load sit on the "wavelengths toward generator" scale? How far toward the generator is the maximum, in wavelengths and in cm?`,
      formula: [{ sheet: 'tl.spacing', near: ['tl.dmax', 'tl.phimin', 'tl.vz'] }, { sheet: 'c.lambda', near: ['c.consts', 'wg.vel', 'c.eta'] }],
      derivation: WHY.rotate,
      fields: [
        Pt('pmax', 'first maximum', 'smith', (p, A) => [A.g, 0], { tol: { r: 0.04 }, constrain: (p, A) => ({ circle: [[0, 0], A.g] }) }),
        F('wL', 'load on the toward-generator scale', (p, A) => A.wL, { unit: 'λ', mod: 0.5, tol: { abs: 0.002 }, graph: { abs: 0.006 } }),
        F('dMaxL', r`\(d_{\max}/\lambda\)`, (p, A) => A.dMaxL, { unit: 'λ', tol: { abs: 0.002 }, graph: { abs: 0.006 } }),
        F('dMax', r`\(d_{\max}\)`, (p, A) => A.dMax, { unit: 'cm', graph: { rel: 0.03 } }),
      ],
      mistakes: [
        { when: v => Array.isArray(v.pmax) && v.pmax[0] < 0, say: r`That is the left crossing: \(\Gamma\) negative, a voltage minimum. The maximum is the right crossing.` },
        { when: (v, p, A) => Math.abs(v.wL - (0.5 - A.wL) % 0.5) < 0.004 && Math.abs(A.wL - 0.25) > 0.01, say: 'That is the toward-load scale (outer). Toward the generator is the inner row of numbers, counting clockwise from the left end.' },
        { when: (v, p, A) => Math.abs(v.dMaxL - (0.5 - A.dMaxL)) < 0.004 && Math.abs(A.dMaxL - 0.25) > 0.01, say: 'That is the counter-clockwise way round (toward the load). Toward the generator is clockwise.' },
        { when: (v, p, A) => Math.abs(v.dMax - A.dMaxL * A.lam / 2) < 0.02 * A.lam, say: r`The scale is already in wavelengths: \(d=(d/\lambda)\times\lambda\), not \(\times\lambda/2\).` },
      ],
      hints: [r`The first maximum is the crossing where \(\Gamma\) is positive real; it reads 0.25 on the rim scales. Pencil line from the centre through the load, out to the inner scale: that is the load's reading. Then \(\lambda=c/f\) (air line).`],
      working: (p, A) => W({
        given: r`the load on its circle; \(f=${nt(p.f / 1e9, 3)}\) GHz, air line (\(v=c\))`,
        need: r`the load's scale reading, \(d_{\max}/\lambda\) and \(d_{\max}\) in cm`,
        formulas: [r`successive minima (or maxima): \(\lambda/2\) apart (sheet §3), so a full turn is \(\lambda/2\)`, r`\(\lambda=v/f\) (free space: \(v=c\)) (sheet §1)`],
        work: [r`pencil line from the centre through \(z_L\): it meets the "toward generator" scale (inner) at \(${n(A.wL, 3)}\)`,
          r`Step 3: \(V_{\max}\) is the right crossing (\(r=S\)); it reads \(0.25\)`,
          r`Step 4 (rotate): toward the GENERATOR is clockwise, so the reading grows`,
          A.wL <= 0.25 ? r`\(\dfrac{d_{\max}}{\lambda}=0.25-${n(A.wL, 3)}=${n(A.dMaxL, 3)}\)` : r`past 0.5 the scale starts again at 0: \(\dfrac{d_{\max}}{\lambda}=0.5-${n(A.wL, 3)}+0.25=${n(A.dMaxL, 3)}\)`,
          r`\(\lambda=\dfrac{3\times10^8}{${nt(p.f / 1e9, 3)}\times10^9}=${n(A.lam / 100)}\) m \(=${n(A.lam)}\) cm`,
          r`\(d_{\max}=${n(A.dMaxL, 3)}\times${n(A.lam)}=${n(A.dMax)}\) cm`,
          r`(as an angle: \(720^\circ\times${n(A.dMaxL, 3)}=${n(A.thMax)}^\circ\) clockwise)`],
        therefore: r`turn \(${n(A.dMaxL, 3)}\lambda\) clockwise; the first maximum is \(${n(A.dMax)}\) cm from the load.`,
      }),
      draws: 'The turn to the maximum is drawn.', pulse: ['smith', 'sw'],
    },
    {
      id: 'vmin', title: '(b) First voltage minimum',
      do: r`Mark the first voltage minimum on the chart. How far toward the generator is it, in wavelengths and in cm?`,
      formula: { sheet: 'tl.spacing', near: ['tl.dmax', 'tl.phimin', 'tl.zext'] },
      derivation: WHY.ends,
      fields: [
        Pt('pmin', 'first minimum', 'smith', (p, A) => [-A.g, 0], { tol: { r: 0.04 }, constrain: (p, A) => ({ circle: [[0, 0], A.g] }) }),
        F('dMinL', r`\(d_{\min}/\lambda\)`, (p, A) => A.dMinL, { unit: 'λ', tol: { abs: 0.002 }, graph: { abs: 0.006 } }),
        F('dMin', r`\(d_{\min}\)`, (p, A) => A.dMin, { unit: 'cm', graph: { rel: 0.03 } }),
      ],
      mistakes: [{ when: v => Array.isArray(v.pmin) && v.pmin[0] > 0, say: 'That is the right crossing, the maximum. The minimum is the left crossing (Γ negative real).' }],
      hints: [r`The minimum is the left crossing, where \(\Gamma\) is negative real; it reads 0 (or 0.5) on the "toward generator" scale. Keep going clockwise from the load.`],
      working: (p, A) => W({
        given: r`load at \(${n(A.wL, 3)}\) on the "toward generator" scale; \(\lambda=${n(A.lam)}\) cm`,
        need: r`the first \(V_{\min}\), \(d_{\min}/\lambda\) and \(d_{\min}\)`,
        formulas: r`a maximum and the adjacent minimum: \(\lambda/4\) apart (sheet §3)`,
        work: [r`Step 3: \(V_{\min}\) is the left crossing (\(r=1/S\)); it reads \(0\) (\(=0.5\)) on the scale`,
          r`Step 4, clockwise from the load: \(\dfrac{d_{\min}}{\lambda}=0.5-${n(A.wL, 3)}=${n(A.dMinL, 3)}\)`,
          r`\(d_{\min}=${n(A.dMinL, 3)}\times${n(A.lam)}=${n(A.dMin)}\) cm (\(${A.dMinL > A.dMaxL ? r`=d_{\max}+\lambda/4` : r`=d_{\max}-\lambda/4`}\))`],
        therefore: r`turn \(${n(A.dMinL, 3)}\lambda\) clockwise; the first minimum is \(${n(A.dMin)}\) cm from the load.`,
      }),
      draws: 'The minimum is marked.', pulse: ['smith', 'sw'],
    },
    {
      id: 'e8', title: p => `(c) Γ at ${p.dfrac === 0.125 ? 'λ/8' : `${p.dfrac}λ`}`,
      do: p => r`(c) Move \(${dTex(p)}\) from the load toward the generator. Where do you land on the "toward generator" scale? Mark the new \(\Gamma\) and give its angle.`,
      formula: { sheet: 'tl.spacing', near: ['tl.dmax', 'tl.vz', 'tl.phimin'] },
      derivation: WHY.rotate,
      fields: [
        Pt('pE', r`\(\Gamma(d)\)`, 'smith', (p, A) => A.GE, { tol: { r: 0.04 }, constrain: (p, A) => ({ circle: [[0, 0], A.g] }) }),
        F('wE', 'reading where you land', (p, A) => A.wE, { unit: 'λ', mod: 0.5, tol: { abs: 0.002 }, graph: { abs: 0.006 } }),
        F('angE', r`\(\angle\Gamma(d)\)`, (p, A) => A.angE, { unit: '°', mod: 360, tol: { abs: 0.5 }, graph: { abs: 2 } }),
      ],
      mistakes: [{ when: (v, p, A) => m5(2 * p.dfrac) > 0.01 && Number.isFinite(v.angE) && Math.abs(wrap(v.angE - (A.ang + A.rotE))) < 2, say: r`That turned counter-clockwise, toward the load. Toward the generator is clockwise: the angle decreases.` },
        { when: (v, p, A) => m5(2 * p.dfrac) > 0.01 && Number.isFinite(v.wE) && Math.abs(v.wE - m5(A.wL - p.dfrac)) < 0.004, say: 'That subtracts the distance. Toward the generator the inner scale reading grows: add it.' }],
      hints: [r`Start at the load's reading on the inner scale and add the distance in wavelengths (past 0.5 it starts again at 0). Pencil line from the centre to that mark; where it cuts your circle is \(\Gamma(d)\). The protractor gives its angle.`],
      working: (p, A) => W({
        given: r`load at \(${n(A.wL, 3)}\) on the "toward generator" scale; \(d=${dTex(p)}=${p.dfrac}\lambda\) toward the generator`,
        need: r`\(\Gamma(d)\): its point and its angle`,
        formulas: r`successive minima (or maxima): \(\lambda/2\) apart (sheet §3), so a full turn is \(\lambda/2\)`,
        work: [r`Step 4 (rotate): toward the GENERATOR is clockwise, the inner scale`,
          r`\(${n(A.wL, 3)}+${p.dfrac}=${n(A.wL + p.dfrac, 3)}\)${A.wL + p.dfrac >= 0.5 ? r`\(\equiv${n(A.wE, 3)}\) (one full turn is 0.5)` : ''}`,
          r`pencil line from the centre to \(${n(A.wE, 3)}\); \(\Gamma(d)\) is where it cuts the circle (same radius \(${n(A.g)}\))`,
          r`protractor at the centre: \(\angle\Gamma(d)\approx${n(A.angE, 3)}^\circ\)`,
          r`check: \(${n(A.ang)}^\circ-720^\circ\times${p.dfrac}=${n(A.ang - A.rotE)}^\circ${Math.abs(A.ang - A.rotE - A.angE) > 1e-6 ? r`\equiv${n(A.angE)}^\circ` : ''}\)`],
        therefore: r`\(\Gamma(d)=${n(A.g)}\angle${n(A.angE)}^\circ\), at \(${n(A.wE, 3)}\) on the scale.`,
      }),
      draws: 'The rotation is drawn.', pulse: ['smith'],
    },
    {
      id: 'z8', title: '(c) Impedance there',
      do: r`What are \(z\) and the line impedance \(Z(d)\) at that point?`,
      formula: { sheet: 'tl.gamma', near: ['tl.zext', 'tl.spacing', 'tl.phimin'] },
      derivation: WHY.chart,
      fields: [F('zrE', r`\(r\)`, (p, A) => A.zrE, { graph: { rel: 0.05 } }), F('ziE', r`\(x\)`, (p, A) => A.ziE, { graph: { rel: 0.06 } }),
        F('Zre', r`\(R\)`, (p, A) => A.Zre, { unit: 'Ω', graph: { rel: 0.05 } }), F('Zim', r`\(X\)`, (p, A) => A.Zim, { unit: 'Ω', graph: { rel: 0.06 } })],
      mistakes: [{ when: (v, p) => Math.abs(v.Zre - p.ZL[0]) < 0.5 && Math.abs(v.Zim - p.ZL[1]) < 0.5, say: 'That is the load itself. Away from the load the line transforms it.' },
        { when: (v, p, A) => Math.abs(v.ziE + A.ziE) < 0.06 * Math.abs(A.ziE), say: 'The sign of x: arcs in the top half are +x, in the bottom half −x.' }],
      hints: [r`Follow the \(r\) circle and the \(x\) arc through your point to their printed numbers (top half \(+x\), bottom half \(-x\)), then multiply by \(Z_0\).`],
      working: (p, A) => W({
        given: r`the point \(\Gamma(d)\) on the chart; \(Z_0=${p.Z0}\ \Omega\)`,
        need: r`\(z\) and \(Z(d)=R+jX\)`,
        formulas: r`\(Z_L=Z_0\dfrac{1+\Gamma_L}{1-\Gamma_L}\) (sheet §3), used at \(d\) with \(\Gamma(d)\): the chart prints \(z=Z/Z_0\)`,
        work: [r`Step 5 (read): the \(r\) circle through the point is \(r\approx${n(A.zrE, 3)}\)`,
          r`the \(x\) arc through it is \(x\approx${n(A.ziE, 3)}\) (${A.ziE < 0 ? 'bottom half: negative' : 'top half: positive'})`,
          r`\(Z(d)=Z_0z=${p.Z0}(${zTex([A.zrE, A.ziE])})=${zTex([A.Zre, A.Zim])}\ \Omega\)`],
        therefore: r`\(Z(d)=${zTex([A.Zre, A.Zim])}\ \Omega\).`,
      }),
      draws: 'The r circle and x arc through the point are drawn.', pulse: ['smith'],
    },
  ],

  plots: [
    {
      id: 'smith', title: 'Smith chart: rotation at constant |Γ|', h: 560, hover: 'gamma', measure: true, z0: ({ p }) => p.Z0,
      legend: [['--a', 'ΓL and Γ(d)'], ['--d', 'VSWR circle'], ['--b', 'clockwise = toward generator'], ['--c', 'V max, V min']],
      draw(cv, { p, A, v, done, fin }) {
        if (fin) A = solve({ ...p, dfrac: v.d });
        const o = { circles: [], points: [], rots: [], rays: [], reads: [] };
        if (done('z')) o.points.push({ g: A.G, label: 'LOAD', col: css('--a') });
        if (done('circ')) { o.circles.push(A.g); if (!done('vmax')) o.points.push({ g: [A.g, 0], label: `r = S = ${nt(A.s, 3)}`, col: css('--d'), below: false }); }
        if (done('vmax')) { o.rays.push({ g: A.G }); o.rots.push({ g: A.g, from: A.ang, sweep: A.thMax, label: `${nt(A.dMaxL, 3)} λ to V max` }); o.points.push({ g: [A.g, 0], label: 'V max', col: css('--c'), below: false }); }
        if (done('vmin')) o.points.push({ g: [-A.g, 0], label: 'V min', col: css('--c') });
        if (done('e8')) {
          o.rots.push({ g: A.g, at: A.g * 0.88, ring: 0.985, from: A.ang, sweep: A.rotE, col: css('--a'), label: `${nt(A.rotE / 720, 3)} λ` });
          o.points.push({ g: A.GE, label: done('z8') ? `Γ(d): z = ${zChart([A.zrE, A.ziE])}` : 'Γ(d)', col: css('--a') });
        }
        if (done('z8')) o.reads.push({ g: A.GE, col: css('--a') });
        const f = smithPlot(cv, o);
        // The ruler line from the centre to the load, once it is measured.
        if (done('g')) line(f, [0, A.G[0]], [0, A.G[1]], css('--a'), 1.8);
        return f;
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
    return `d = ${nt(v.d, 3)}λ = ${nt(v.d * A.lam, 4)} cm   scale ${nt(m5(A.wL + v.d), 3)} toward generator\nΓ(d) = ${nt(A.g, 3)} ∠ ${nt(a, 4)}°   Z(d) = ${nt(Z[0], 4)} ${Z[1] < 0 ? '−' : '+'} j${nt(Math.abs(Z[1]), 4)} Ω`;
  },
  controlsNote: 'Slide d from 0 to λ/2: Γ makes one full clockwise turn and Z comes back to Z_L. It passes the r = 1 circle twice: the two places a single stub can match this load.',

  remember: [
    ...COOKBOOK,
    r`\(V_{\max}\) at the right crossing (0.25 on the scales), \(V_{\min}\) at the left (0 or 0.5), a quarter wavelength (half a turn) apart.`,
  ],
};
