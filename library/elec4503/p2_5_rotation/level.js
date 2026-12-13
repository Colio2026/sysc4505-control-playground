// ELEC 4503 practice 2.5: rotating Gamma round its circle to the voltage extremes and to a given distance.
import { F, W, Pt, n, nt, pick, rf, css, line } from '../../../playground/kit.js';
import { smithPlot, swPlot, gammaLines, sLine, zFromGammaLines } from '../common.js';

const r = String.raw;
const deg = x => (x * 180) / Math.PI, rad = d => (d * Math.PI) / 180;
const wrap = d => ((((d + 180) % 360) + 360) % 360) - 180;
const zTex = z => `${n(z[0])}${z[1] < 0 ? '-' : '+'}j${n(Math.abs(z[1]))}`;
// The sheet lines as printed, and the rules the workings use (named before they are used).
const GAM = r`\(\Gamma_L=\dfrac{Z_L-Z_0}{Z_L+Z_0}=|\Gamma_L|e^{j\phi_L},\qquad Z_L=Z_0\dfrac{1+\Gamma_L}{1-\Gamma_L}\) (sheet §3)`;
const LAM = r`\(\lambda=v/f\) (free space: \(v=c\)), \(\ \beta=2\pi/\lambda\) (sheet §1)`;
const RULE_EXP = r`rule: \(e^{ja}e^{jb}=e^{j(a+b)}\)`;
const RULES_CX = [r`rule (Pythagoras): \(|a+jb|=\sqrt{a^2+b^2}\), angle \(\tan^{-1}(b/a)\) (\(+180^\circ\) if \(a\lt0\))`,
  r`rule: \(\left|\dfrac{N}{D}\right|=\dfrac{|N|}{|D|}\), \(\ \angle\dfrac{N}{D}=\angle N-\angle D\) (\(\pm360^\circ\) is the same angle)`];
// Break a long "\(... = result\)" line before its last "=", so it fits the step card.
const splitEq = s => { const i = s.lastIndexOf('='); return [s.slice(0, i) + r`\)`, r`\(` + s.slice(i)]; };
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
    z: p => r`\(z_L=${zTex([p.ZL[0] / p.Z0, p.ZL[1] / p.Z0])}\): the chart is labelled in \(r\) and \(x\) so a load in ohms can be placed without any complex arithmetic. Where it lands <i>is</i> \(\Gamma_L\).`,
    g: (p, A) => r`\(\Gamma_L=${nt(A.g, 4)}\angle${nt(A.ang, 4)}^\circ\): ${nt(100 * A.g * A.g, 3)} % of the power is reflected. The ruler gives \(|\Gamma|\) because the chart is drawn with the rim at \(|\Gamma|=1\); the protractor gives the angle because the chart is the \(\Gamma\)-plane itself.`,
    circ: (p, A) => r`VSWR ${nt(A.s, 4)}. Walking along a lossless line keeps \(|\Gamma|\) the same and only turns it (\(\Gamma(d)=\Gamma_Le^{-j2\beta d}\)), so every point of this line sits on your circle. Where it crosses the line on the right, \(\Gamma\) is real and positive, so \(z\) is real: \(r=(1+|\Gamma|)/(1-|\Gamma|)=S\).`,
    vmax: (p, A) => r`\(${nt(A.thMax, 4)}^\circ\) of rotation is \(${nt(A.thMax / 720, 4)}\lambda=${nt(A.dMax, 4)}\) cm. There the line looks like \(SZ_0=${nt(A.s * p.Z0, 4)}\ \Omega\), purely resistive.`,
    vmin: (p, A) => r`The minimum is half a turn from the maximum (a quarter wavelength away): \(${nt(A.dMin, 4)}\) cm, where the line looks like \(Z_0/S=${nt(p.Z0 / A.s, 4)}\ \Omega\). A quarter-wave transformer here would need \(\sqrt{${p.Z0}\cdot${nt(p.Z0 / A.s, 4)}}=${nt(Math.sqrt((p.Z0 * p.Z0) / A.s), 4)}\ \Omega\).`,
    e8: (p, A) => r`\(${FRAC[p.dfrac] || `${p.dfrac}\\lambda`}\) is \(${nt(A.rotE, 4)}^\circ\) of rotation: \(\Gamma\) goes from \(${nt(A.ang, 4)}^\circ\) to \(${nt(A.angE, 4)}^\circ\) without changing size. The mismatch is the same everywhere; only its look changes.`,
    z8: (p, A) => r`\(Z=${nt(A.Zre, 4)}${A.Zim < 0 ? '-' : '+'}j${nt(Math.abs(A.Zim), 4)}\ \Omega\) here${Math.abs(A.Zre - p.Z0) < 0.03 * p.Z0 ? r`: the real part is exactly \(Z_0\), so a series reactance of \(${nt(-A.Zim, 4)}\ \Omega\) at this point would match the line. That is the idea behind stub matching.` : ': the same load, seen through a short piece of line, looks quite different.'}`,
  },

  steps: [
    {
      id: 'z', title: '(a) Plot the load',
      do: r`(a) Normalize \(Z_L\) by \(Z_0\) and plot \(z_L\) on the Smith chart.`,
      formula: { sheet: 'tl.gamma', near: ['tl.y', 'tl.zext', 'tl.vswr'] },
      fields: [
        F('zr', r`\(r\)`, p => p.ZL[0] / p.Z0), F('zi', r`\(x\)`, p => p.ZL[1] / p.Z0),
        Pt('pL', r`\(Z_L\) on the chart`, 'smith', (p, A) => A.G, { tol: { r: 0.04 } }),
      ],
      hints: [p => r`The second form of the \(\Gamma_L\) line shows what the chart is drawn in: \(Z_L/Z_0\). Divide both parts of \(Z_L\) by \(Z_0\). ${p.ZL[1] > 0 ? 'Positive x: top half.' : 'Negative x: bottom half.'} Hover: the readout shows z under the mouse.`],
      working: p => W({
        given: r`\(Z_0=${p.Z0}\ \Omega\), \(Z_L=${zTex(p.ZL)}\ \Omega\)`,
        need: r`\(z_L=r+jx\), and its point on the chart`,
        formulas: GAM,
        work: [r`divide the second form by \(Z_0\): \(\ z_L=\dfrac{Z_L}{Z_0}=\dfrac{1+\Gamma_L}{1-\Gamma_L}\)`,
          r`so each \(\Gamma_L\) (a point on the chart) is labelled by \(z_L=Z_L/Z_0=r+jx\)`,
          r`\(r=\dfrac{R_L}{Z_0}=\dfrac{${p.ZL[0]}}{${p.Z0}}=${n(p.ZL[0] / p.Z0)}\)`,
          r`\(x=\dfrac{X_L}{Z_0}=\dfrac{${p.ZL[1]}}{${p.Z0}}=${n(p.ZL[1] / p.Z0)}\)`,
          r`the point is where the \(r=${n(p.ZL[0] / p.Z0)}\) circle crosses the \(x=${n(p.ZL[1] / p.Z0)}\) arc (${p.ZL[1] > 0 ? 'top' : 'bottom'} half)`],
        therefore: r`\(z_L=${zTex([p.ZL[0] / p.Z0, p.ZL[1] / p.Z0])}\).`,
      }),
      draws: 'The load is on the chart.', pulse: ['smith'],
    },
    {
      id: 'g', title: '(a) Γ: ruler and protractor',
      do: r`Find \(\Gamma_L\): magnitude and angle in degrees.`,
      formula: { sheet: 'tl.gamma', near: ['tl.vz', 'tl.vswr', 'tl.zext'] },
      fields: [F('g', r`\(|\Gamma_L|\)`, (p, A) => A.g, { graph: { rel: 0.04 } }), F('ang', r`\(\angle\Gamma_L\)`, (p, A) => A.ang, { unit: '°', mod: 360, tol: { abs: 0.3 }, graph: { abs: 2 } })],
      hints: [r`Measure the point: ruler distance from the centre (rim \(=1\)), protractor angle from the right-hand axis. Or calculate with the \(\Gamma_L\) line.`],
      working: (p, A) => W({
        given: r`\(Z_0=${p.Z0}\ \Omega\), \(Z_L=${zTex(p.ZL)}\ \Omega\) (or the point \(z_L\) on the chart)`,
        need: r`\(|\Gamma_L|\) and \(\angle\Gamma_L\)`,
        formulas: r`\(\Gamma_L=\dfrac{Z_L-Z_0}{Z_L+Z_0}=|\Gamma_L|e^{j\phi_L}\) (sheet §3)`,
        work: [r`on the chart: \(|\Gamma_L|\) = ruler distance from the centre (rim \(=1\)); \(\phi_L\) = protractor angle from the right-hand axis`,
          r`by calculation:`, ...(g => [g[0], ...(Math.abs(p.ZL[1]) < 1e-9 ? [r`rule: a positive real number has angle \(0^\circ\), a negative one \(180^\circ\)`] : RULES_CX), ...g.slice(1)])(gammaLines(p.ZL, p.Z0))],
        therefore: r`\(\Gamma_L=${n(A.g)}\angle${n(A.ang)}^\circ\).`,
      }),
      draws: 'The ruler line from the centre to the load is drawn.', pulse: ['smith'],
    },
    {
      id: 'circ', title: '(a) Draw the circle, read S',
      do: r`Draw the constant-VSWR circle through your load, and find the VSWR.`,
      formula: [{ sheet: 'tl.vswr', near: ['tl.vmax', 'tl.zext', 'tl.loss'] }, { sheet: 'tl.gamma', near: ['tl.y', 'tl.vz', 'tl.zext'] }],
      fields: [
        Pt('pS', 'right-hand crossing', 'smith', (p, A) => [A.g, 0], { tol: { r: 0.04 }, compare: 'x', constrain: () => ({ y: 0 }) }),
        F('s', r`\(S\)`, (p, A) => A.s, { graph: { rel: 0.06 } }),
      ],
      mistakes: [{ when: (v, p, A) => Array.isArray(v.pS) && v.pS[0] < 0, say: 'That is the left crossing (r = 1/S). S is read on the right.' }],
      hints: [r`Compass at the centre, through your load. Where it crosses the real axis on the right, \(\Gamma=+|\Gamma_L|\): put that into the second form of the \(\Gamma_L\) line and compare with the VSWR line.`],
      working: (p, A) => W({
        given: r`\(|\Gamma_L|=${n(A.g)}\)`,
        need: r`the VSWR circle, and \(S\)`,
        formulas: [r`\(S=\dfrac{V_{\max}}{V_{\min}}=\dfrac{1+|\Gamma_L|}{1-|\Gamma_L|}\) (sheet §3)`, r`\(Z_L=Z_0\dfrac{1+\Gamma_L}{1-\Gamma_L}\) (sheet §3)`],
        work: [r`compass at the centre, radius to your load: \(${n(A.g)}\); it crosses the real axis on the right at \(\Gamma=+${n(A.g)}\)`,
          r`there \(z=\dfrac{1+\Gamma}{1-\Gamma}=\dfrac{1+|\Gamma_L|}{1-|\Gamma_L|}=S\): the \(r\) label at the crossing is the VSWR`,
          sLine(A.g)],
        therefore: r`\(S=${n(A.s)}\), the \(r\) value where your circle crosses on the right.`,
      }),
      draws: 'Your circle is drawn: every Γ on this line is on it.', pulse: ['smith'],
    },
    {
      id: 'vmax', title: '(b) First voltage maximum',
      do: r`(b) Rotate \(\Gamma_L\) toward the generator to the first voltage maximum. Give the rotation angle and the distance from the load in cm.`,
      formula: [{ sheet: 'tl.dmax', near: ['tl.phimin', 'tl.spacing', 'tl.vz'] }, { sheet: 'c.lambda', near: ['c.consts', 'wg.vel', 'c.eta'] }],
      fields: [
        F('thMax', 'rotation', (p, A) => A.thMax, { unit: '°', tol: { abs: 0.5 }, graph: { abs: 2 } }),
        F('dMax', r`\(d_{\max}\)`, (p, A) => A.dMax, { unit: 'cm' }),
      ],
      mistakes: [{ when: (v, p, A) => Math.abs(v.dMax - (A.thMax / 360) * A.lam) < 0.02 * A.lam, say: r`A full turn is \(\lambda/2\): \(d=(\lambda/4)(\theta/180^\circ)\), half of what you have.` }],
      hints: [r`\(\lambda=c/f\) (air line). The rotation to the maximum is \(2\beta d_{\max}\): put the \(d_{\max}\) line into it, and pick \(m\) for the first positive distance.`],
      working: (p, A) => W({
        given: r`\(\phi_L=\angle\Gamma_L=${n(A.ang)}^\circ\), \(f=${nt(p.f / 1e9, 3)}\) GHz, air line (\(v=c\))`,
        need: r`rotation \(\theta\) to the first maximum, and \(d_{\max}\) in cm`,
        formulas: [r`\(d_{\max}=\dfrac{\phi_L\lambda_g}{4\pi}+\dfrac{m\lambda_g}{2}\) (sheet §3)`, LAM],
        work: [r`\(\lambda=\dfrac{3\times10^8}{${nt(p.f / 1e9, 3)}\times10^9}=${n(A.lam / 100)}\) m \(=${n(A.lam)}\) cm (on a line \(\lambda_g=\lambda\))`,
          r`rotation toward the generator \(\theta=2\beta d_{\max}=\dfrac{4\pi}{\lambda}d_{\max}=\phi_L+2\pi m\)`,
          A.ang >= 0 ? r`first one (\(m=0\)): \(\theta=${n(A.ang)}^\circ+0^\circ=${n(A.thMax)}^\circ\)` : r`\(\phi_L\lt0\), so the first positive one is \(m=1\): \(\theta=${n(A.ang)}^\circ+360^\circ=${n(A.thMax)}^\circ\)`,
          r`\(d_{\max}=\dfrac{\theta\lambda}{4\pi}\); in degrees (\(4\pi\) rad \(=720^\circ\)): \(d_{\max}=\dfrac{\theta}{720^\circ}\lambda\)`,
          r`\(d_{\max}=\dfrac{${n(A.thMax)}}{720}(${n(A.lam)})=${n(A.dMax)}\) cm`],
        therefore: r`rotate \(${n(A.thMax)}^\circ\) clockwise; the first maximum is \(${n(A.dMax)}\) cm from the load.`,
      }),
      draws: 'The rotation to the maximum is drawn.', pulse: ['smith', 'sw'],
    },
    {
      id: 'vmin', title: '(b) First voltage minimum',
      do: r`Now the first voltage minimum: mark it, and give the rotation from \(\Gamma_L\) and the distance from the load.`,
      formula: { sheet: 'tl.phimin', near: ['tl.dmax', 'tl.spacing', 'tl.zext'] },
      fields: [
        Pt('pmin', 'first minimum', 'smith', (p, A) => [-A.g, 0], { tol: { r: 0.04 }, constrain: (p, A) => ({ circle: [[0, 0], A.g] }) }),
        F('thMin', 'rotation', (p, A) => A.thMin, { unit: '°', tol: { abs: 0.5 }, graph: { abs: 2 } }),
        F('dMin', r`\(d_{\min}\)`, (p, A) => A.dMin, { unit: 'cm' }),
      ],
      hints: [r`Solve the load-phase-at-a-minimum line for the rotation \(2\beta d_{\min}\); add \(360^\circ\) if it comes out negative.`],
      working: (p, A) => {
        const raw = A.ang - 180;
        return W({
          given: r`\(\phi_L=\angle\Gamma_L=${n(A.ang)}^\circ\), \(\lambda=${n(A.lam)}\) cm`,
          need: r`rotation \(\theta\) to the first minimum, and \(d_{\min}\) in cm`,
          formulas: r`at a voltage minimum: \(\phi_L=\pi+2\beta d_{\min}\) (sheet §3)`,
          work: [r`rotation \(\theta=2\beta d_{\min}=\phi_L-\pi=${n(A.ang)}^\circ-180^\circ=${n(raw)}^\circ\)`,
            ...(Math.abs(raw - A.thMin) > 1e-6 ? [r`negative, so go one more turn (\(+360^\circ\), the same point): \(\theta=${n(raw)}^\circ+360^\circ=${n(A.thMin)}^\circ\)`] : []),
            r`on the chart the angle is now \(\phi_L-\theta=180^\circ\): the left-hand crossing, \(\Gamma=-|\Gamma_L|\)`,
            r`\(2\beta d_{\min}=\dfrac{4\pi}{\lambda}d_{\min}=\theta\ \Rightarrow\ d_{\min}=\dfrac{\theta}{720^\circ}\lambda\) (\(4\pi\) rad \(=720^\circ\))`,
            r`\(d_{\min}=\dfrac{${n(A.thMin)}}{720}(${n(A.lam)})=${n(A.dMin)}\) cm`],
          therefore: r`rotate \(${n(A.thMin)}^\circ\) clockwise; the first minimum is \(${n(A.dMin)}\) cm from the load.`,
        });
      },
      draws: 'The minimum is marked.', pulse: ['smith', 'sw'],
    },
    {
      id: 'e8', title: p => `(c) Γ at ${p.dfrac === 0.125 ? 'λ/8' : `${p.dfrac}λ`}`,
      do: p => r`(c) Move \(${FRAC[p.dfrac] || `${p.dfrac}\\lambda`}\) from the load toward the generator. Mark the new \(\Gamma\) and give its angle.`,
      formula: [{ sheet: 'tl.vz', near: ['tl.gamma', 'tl.dmax', 'tl.spacing'] }, { sheet: 'c.lambda', near: ['c.consts', 'wg.vel', 'c.eta'] }],
      fields: [
        Pt('pE', r`\(\Gamma(d)\)`, 'smith', (p, A) => A.GE, { tol: { r: 0.04 }, constrain: (p, A) => ({ circle: [[0, 0], A.g] }) }),
        F('angE', r`\(\angle\Gamma(d)\)`, (p, A) => A.angE, { unit: '°', mod: 360, tol: { abs: 0.5 }, graph: { abs: 2 } }),
      ],
      mistakes: [{ when: (v, p, A) => Number.isFinite(v.angE) && Math.abs(wrap(v.angE - (A.ang + A.rotE))) < 1, say: r`That turned counter-clockwise, toward the load. \(\Gamma(d)=\Gamma_Le^{-j2\beta d}\): the angle decreases.` }],
      hints: [r`In the voltage line the reflected term \(\Gamma_Le^{-j2\beta z}\) is \(\Gamma\) at distance \(z\). Work out \(2\beta d\) with \(\beta=2\pi/\lambda\) and the given \(d\), in degrees.`],
      working: (p, A) => {
        const raw = A.ang - A.rotE;
        return W({
          given: r`\(\Gamma_L=${n(A.g)}\angle${n(A.ang)}^\circ\), \(d=${FRAC[p.dfrac] || `${p.dfrac}\\lambda`}\) toward the generator`,
          need: r`\(\Gamma(d)\): its point and its angle`,
          formulas: [r`\(V(z)\propto1+\Gamma_Le^{-j2\beta z}\) (\(z\) measured from the load) (sheet §3)`, LAM],
          work: [r`the reflected term at distance \(d\): \(\Gamma(d)=\Gamma_Le^{-j2\beta d}\)`,
            RULE_EXP,
            r`\(\Gamma(d)=|\Gamma_L|e^{j\phi_L}e^{-j2\beta d}=|\Gamma_L|e^{j(\phi_L-2\beta d)}\): same size, angle down by \(2\beta d\) (clockwise)`,
            r`\(2\beta d=2\cdot\dfrac{2\pi}{\lambda}\cdot d=4\pi\dfrac{d}{\lambda}\) rad \(=720^\circ\cdot\dfrac{d}{\lambda}\) (\(\pi\) rad \(=180^\circ\))`,
            r`\(2\beta d=720^\circ\times${p.dfrac}=${n(A.rotE)}^\circ\)`,
            ...(Math.abs(raw - A.angE) > 1e-6 ? [r`rule: adding or subtracting \(360^\circ\) gives the same angle`] : []),
            r`\(\angle\Gamma(d)=${n(A.ang)}^\circ-${n(A.rotE)}^\circ=${n(raw)}^\circ${Math.abs(raw - A.angE) > 1e-6 ? r`\equiv${n(A.angE)}^\circ` : ''}\)`],
          therefore: r`\(\Gamma(d)=${n(A.g)}\angle${n(A.angE)}^\circ\).`,
        });
      },
      draws: 'The rotation is drawn.', pulse: ['smith'],
    },
    {
      id: 'z8', title: '(c) Impedance there',
      do: r`Find the line impedance \(Z(d)\) at that point.`,
      formula: { sheet: 'tl.gamma', near: ['tl.zext', 'tl.spacing', 'tl.phimin'] },
      fields: [F('Zre', r`\(R\)`, (p, A) => A.Zre, { unit: 'Ω', graph: { rel: 0.05 } }), F('Zim', r`\(X\)`, (p, A) => A.Zim, { unit: 'Ω', graph: { rel: 0.06 } })],
      mistakes: [{ when: (v, p) => Math.abs(v.Zre - p.ZL[0]) < 0.5 && Math.abs(v.Zim - p.ZL[1]) < 0.5, say: 'That is the load itself. Away from the load the line transforms it.' }],
      hints: [r`The second form of the \(\Gamma_L\) line works at any point of the line with the \(\Gamma\) there: write \(\Gamma(d)\) in rectangular form and put it in. Or read \(z\) at your point and multiply by \(Z_0\).`],
      working: (p, A) => {
        const zl = zFromGammaLines(A.GE, p.Z0).map(s => s.replaceAll('Z_L', 'Z(d)').replaceAll(r`\Gamma_L`, r`\Gamma(d)`));
        return W({
          given: r`\(\Gamma(d)=${n(A.g)}\angle${n(A.angE)}^\circ\), \(Z_0=${p.Z0}\ \Omega\)`,
          need: r`\(Z(d)=R+jX\)`,
          formulas: r`\(Z_L=Z_0\dfrac{1+\Gamma_L}{1-\Gamma_L}\) (sheet §3)`,
          work: [r`the line beyond \(d\) acts as a load there, so \(Z(d)=Z_0\dfrac{1+\Gamma(d)}{1-\Gamma(d)}\)`,
            r`rule (Euler): \(e^{j\phi}=\cos\phi+j\sin\phi\)`,
            r`\(\Gamma(d)=${n(A.g)}\cos(${n(A.angE)}^\circ)+j\,${n(A.g)}\sin(${n(A.angE)}^\circ)\)`, zl[0],
            RULES_CX[0], zl[1], RULES_CX[1], ...splitEq(zl[2]), r`back to rectangular with Euler again:`, ...splitEq(zl[3])],
          therefore: r`\(Z(d)=${zTex([A.Zre, A.Zim])}\ \Omega\).`,
        });
      },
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
        if (done('z')) points.push({ g: A.G, label: 'ZL' });
        if (done('circ')) points.push({ g: [A.g, 0], label: done('vmax') ? 'V max' : `r = S`, col: css('--c') });
        if (done('vmax')) arcs.push({ r: A.g * 0.9, from: A.ang, sweep: A.thMax, label: `${nt(A.thMax, 4)}°` });
        if (done('vmin')) { arcs.push({ r: A.g * 0.72, from: A.ang, sweep: A.thMin, col: css('--muted') }); points.push({ g: [-A.g, 0], label: 'V min', col: css('--c') }); }
        if (done('e8')) { arcs.push({ r: A.g * 1.08, from: A.ang, sweep: A.rotE, label: `${nt(A.rotE, 4)}°` }); points.push({ g: A.GE, label: done('z8') ? `${nt(A.Zre, 4)}${A.Zim < 0 ? '−' : '+'}j${nt(Math.abs(A.Zim), 4)} Ω` : 'Γ(d)' }); }
        // The ruler line from the centre to the load once it is measured; the circle only once the player has drawn it.
        const f = smithPlot(cv, { points, arcs, circles: done('circ') ? [A.g] : [] });
        if (done('g')) line(f, [0, A.G[0]], [0, A.G[1]], css('--a'), 1.6, [5, 4]);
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
    return `d = ${nt(v.d, 3)}λ = ${nt(v.d * A.lam, 4)} cm   rotation ${nt(720 * v.d, 4)}°\nΓ(d) = ${nt(A.g, 3)} ∠ ${nt(a, 4)}°   Z(d) = ${nt(Z[0], 4)} ${Z[1] < 0 ? '−' : '+'} j${nt(Math.abs(Z[1]), 4)} Ω`;
  },
  controlsNote: 'Slide d from 0 to λ/2: Γ makes one full clockwise turn and Z comes back to Z_L. It passes the r = 1 circle twice: the two places a single stub can match this load.',

  remember: [
    r`\(\Gamma(d)=\Gamma_Le^{-j2\beta d}\): constant radius, clockwise toward the generator.`,
    r`Rotation \(\theta\leftrightarrow\) distance: \(d=(\lambda/4)(\theta/180^\circ)\); full turn \(=\lambda/2\).`,
    r`\(V_{\max}\) at \(\angle\Gamma=0^\circ\), \(V_{\min}\) at \(180^\circ\), a quarter wavelength apart.`,
  ],
};
