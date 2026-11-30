// ELEC 4503 practice 4.2: far-zone H from E = cos(2 theta) / r, the radiated power, and the fraction in a belt.
import { F, Choice, n, nt, pick, rf, css } from '../../../playground/kit.js';
import { patternPlot } from '../common.js';
import { FH, FU, FPRAD, areaPlot } from '../radiation.js';

const r = String.raw;
const ETA = rf.ETA0;
// integral of cos^2(2 theta) sin(theta) from theta1 to theta2, via u = cos(theta): (2u^2 - 1)^2 = 4u^4 - 4u^2 + 1
const prim = u => (4 * u ** 5) / 5 - (4 * u ** 3) / 3 + u;
const part = (t1, t2) => prim(Math.cos((t1 * Math.PI) / 180)) - prim(Math.cos((t2 * Math.PI) / 180));

function solve(p) {
  const H0 = p.E0 / ETA, umax = (p.E0 * p.E0) / (2 * ETA), int = part(0, 180), prad = 2 * Math.PI * umax * int;
  const beltInt = part(p.t1, p.t2);
  return { H0, umax, int, prad, pradmW: 1000 * prad, beltInt, belt: beltInt / int };
}

export default {
  id: 'p4_2',
  title: 'Far-zone fields and radiated power',
  source: 'Practice §4 Prob 2',
  tagline: 'A four-lobed pattern: find H, the total power, and how much of it goes out through a belt around the horizon.',
  params: {
    pdfLabel: 'Practice numbers',
    pdf: { E0: 1, t1: 60, t2: 120 },
    remix: rng => { const w = pick(rng, [15, 20, 30, 45]); return { E0: pick(rng, [1, 2, 5, 10]), t1: 90 - w, t2: 90 + w }; },
  },
  key: { H0: 0.002653, pradmW: 7.778, belt: 0.7679 },
  solve,

  problem: p => r`<p>The far field of an antenna in free space is \(\mathbf{E}=\dfrac{${p.E0 === 1 ? '' : p.E0}\cos2\theta}{r}\,\hat{\mathbf{a}}_\theta\) V/m.
    Find (a) \(\mathbf{H}\), (b) the time-average radiated power, and (c) the fraction of it radiated in the belt \(${p.t1}^\circ\lt\theta\lt${p.t2}^\circ\).</p>`,

  intro: r`Coverage questions are partial integrals: a base station cares how much power goes toward the ground ring where the users are, not straight up.
    The total power is the integral over the whole sphere; the power in a belt is the same integral over a band of \(\theta\). Their ratio is the useful fraction,
    and it is often surprisingly different from what the pattern's shape suggests, because \(\sin\theta\) weights the horizon heavily.`,
  insights: {
    h: (p, A) => r`\(\mathbf{H}=${n(A.H0)}\cos2\theta/r\ \hat{\mathbf{a}}_\phi\) A/m: \(E_\theta\) and \(H_\phi\) form an outgoing wave (\(\hat{\mathbf{a}}_\theta\times\hat{\mathbf{a}}_\phi=\hat{\mathbf{a}}_r\)).`,
    int: (p, A) => r`\(\int_0^\pi\cos^22\theta\sin\theta\,d\theta=14/15\). Look at the area plot: the lobes near the axis are tall in the pattern but thin in the area, because \(\sin\theta\) shrinks them.`,
    prad: (p, A) => r`\(P_{\text{rad}}=${n(A.pradmW)}\) mW${p.E0 === 1 ? ' (7/900 W)' : ''}.`,
    belt: (p, A) => r`${nt(100 * A.belt, 3)} % of the power leaves through the ${p.t2 - p.t1}° belt, although it holds only the one lobe at 90° of the four: the horizon is a big part of the sphere.`,
  },

  steps: [
    {
      id: 'h', title: '(a) Magnetic field',
      do: r`Find the amplitude coefficient \(H_0\) (\(H=H_0\cos2\theta/r\)) and the direction of \(\mathbf{H}\).`,
      formula: FH(),
      fields: [F('H0', r`\(H_0\)`, (p, A) => A.H0, { unit: 'A' }), Choice('hdir', 'direction', ['a_φ', 'a_θ', 'a_r'], () => 0)],
      mistakes: [{ when: (v, p) => Math.abs(v.H0 - p.E0 * ETA) < 1, say: r`Divide by \(\eta\), do not multiply.` }],
      hints: [p => r`\(H_0=${p.E0}/(120\pi)\); \(\hat{\mathbf{a}}_r\times\hat{\mathbf{a}}_\theta=\hat{\mathbf{a}}_\phi\).`],
      working: (p, A) => r`\[\mathbf{H}=\frac{${p.E0}\cos2\theta}{120\pi\,r}\hat{\mathbf{a}}_\phi=\frac{${n(A.H0)}\cos2\theta}{r}\hat{\mathbf{a}}_\phi\]`,
      draws: 'The pattern is drawn.', pulse: ['cut'],
    },
    {
      id: 'int', title: '(b) The θ integral',
      do: r`\(U=\dfrac{E_0^2\cos^22\theta}{2\eta}\). Evaluate \(\int_0^\pi\cos^22\theta\,\sin\theta\,d\theta\).`,
      formula: [FU(), FPRAD()],
      derivation: r`\(U=r^2|E|^2/(2\eta)\), then integrate \(U\sin\theta\) over \(\theta\) and \(\phi\).`,
      fields: [F('int', r`\(\int_0^\pi\cos^22\theta\sin\theta\,d\theta\)`, (p, A) => A.int)],
      hints: [r`\(u=\cos\theta\), \(\cos2\theta=2u^2-1\): \(\int_{-1}^{1}(2u^2-1)^2\,du=\int_{-1}^1(4u^4-4u^2+1)\,du\).`],
      working: () => r`\[\left[\frac{4u^5}{5}-\frac{4u^3}{3}+u\right]_{-1}^{1}=2\left(\frac45-\frac43+1\right)=\frac{14}{15}\]`,
      draws: 'The integrand and its area are drawn.', pulse: ['area'],
    },
    {
      id: 'prad', title: '(b) Radiated power',
      do: r`Find \(P_{\text{rad}}\) in mW.`,
      formula: FPRAD(),
      fields: [F('pradmW', r`\(P_{\text{rad}}\)`, (p, A) => A.pradmW, { unit: 'mW' })],
      mistakes: [{ when: (v, p, A) => Math.abs(v.pradmW - A.prad) < 0.02 * A.prad, say: 'In mW: multiply the watts by 1000.' }],
      hints: [(p, A) => r`\(2\pi\cdot\dfrac{${p.E0 * p.E0}}{240\pi}\cdot\dfrac{14}{15}\) W.`],
      working: (p, A) => r`\[P_{\text{rad}}=2\pi\cdot\frac{${p.E0 * p.E0}}{240\pi}\cdot\frac{14}{15}=${n(A.prad)}\ \text{W}=${n(A.pradmW)}\ \text{mW}\]`,
    },
    {
      id: 'belt', title: '(c) Power in the belt',
      do: p => r`What fraction of the power is radiated for \(${p.t1}^\circ\lt\theta\lt${p.t2}^\circ\)?`,
      formula: FPRAD(),
      fields: [F('belt', 'fraction', (p, A) => A.belt)],
      mistakes: [{ when: (v, p) => Math.abs(v.belt - (p.t2 - p.t1) / 180) < 0.01, say: r`Power is not spread evenly in \(\theta\): integrate \(\cos^22\theta\sin\theta\) over the belt and divide by the total.` }],
      hints: [p => r`Same antiderivative, limits \(u=\cos${p.t2}^\circ\) to \(\cos${p.t1}^\circ\); divide by 14/15.`],
      working: (p, A) => r`\[\frac{\int_{${p.t1}^\circ}^{${p.t2}^\circ}}{\int_0^{180^\circ}}=\frac{${n(A.beltInt)}}{${n(A.int)}}=${n(A.belt)}\]`,
      draws: 'The belt is shaded.', pulse: ['area', 'cut'],
    },
  ],

  plots: [
    {
      id: 'cut', title: 'Pattern |cos 2θ| (four lobes)', h: 360, hover: 'polar', measure: true,
      legend: [['--a', '|E|'], ['--d', 'U'], ['--c', 'belt edges']],
      draw(cv, { p, done }) {
        if (!done('h')) return patternPlot(cv, [], { note: 'Find H to draw the pattern.' });
        const rays = done('belt') ? [{ deg: p.t1, col: css('--c'), label: `${p.t1}°` }, { deg: p.t2, col: css('--c'), label: `${p.t2}°` }] : [];
        return patternPlot(cv, [{ r: th => Math.abs(Math.cos(2 * th)) }, { r: th => Math.cos(2 * th) ** 2, col: css('--d'), dash: [5, 3] }], { rays });
      },
    },
    {
      id: 'area', title: 'cos²2θ sin θ: where the power goes', h: 220, hover: 'xy',
      legend: [['--a', 'integrand'], ['--c', 'shaded: the part being integrated']],
      draw(cv, { p, A, done }) {
        const g = d => Math.cos((2 * d * Math.PI) / 180) ** 2 * Math.sin((d * Math.PI) / 180);
        if (!done('int')) return areaPlot(cv, g, { note: 'Set up the integral to see its area.' });
        return done('belt') ? areaPlot(cv, g, { shade: [p.t1, p.t2], label: `belt: ${nt(100 * A.belt, 3)} % of the area` }) : areaPlot(cv, g, { label: 'area = 14/15' });
      },
    },
  ],

  controls: [{ id: 'w', label: 'belt half-width (°)', min: 5, max: 90, step: 5, init: p => (p.t2 - p.t1) / 2 }],
  readout: ({ A, v, fin }) => (fin ? `belt ${90 - v.w}° to ${90 + v.w}°: ${nt((100 * part(90 - v.w, 90 + v.w)) / A.int, 4)} % of the power` : 'The slider unlocks at the end.'),
  controlsNote: 'Even a narrow belt around the horizon carries a large share: sin θ is largest there.',

  remember: [
    r`Far field: \(H_\phi=E_\theta/\eta\), \(\hat{\mathbf{a}}_r\times\hat{\mathbf{a}}_\theta=\hat{\mathbf{a}}_\phi\).`,
    r`\(P_{\text{rad}}=2\pi\int U\sin\theta\,d\theta\) when \(U\) has no \(\phi\); a belt is the same integral with other limits.`,
    r`Substitute \(u=\cos\theta\) (\(du=-\sin\theta\,d\theta\)): the \(\sin\theta\) is used up.`,
  ],
};
