// ELEC 4503 practice 4.5: directivity from U = Um sin^2(theta) sin(phi/2), 0 < phi < pi.
import { F, n, nt, pick, line, css } from '../../../playground/kit.js';
import { FPRAD, FD, SIN_POW, areaPlot, azimuthPlot } from '../radiation.js';

const r = String.raw;

function solve(p) {
  const iphi = 2, ith = SIN_POW[3], prad = p.Um * iphi * ith, D = (4 * Math.PI * p.Um) / prad;
  return { iphi, ith, prad, umax: p.Um, D, DdB: 10 * Math.log10(D), uave: prad / (4 * Math.PI) };
}

export default {
  id: 'p4_5',
  title: 'Directivity from the intensity',
  source: 'Practice §4 Prob 5',
  tagline: 'The intensity peaks at the edge of the region where it radiates. Directivity only needs the peak and the total.',
  params: {
    pdfLabel: 'Practice numbers',
    pdf: { Um: 4 },
    remix: rng => ({ Um: pick(rng, [1, 2, 3, 5, 10]) }),
  },
  key: { prad: 10.667, umax: 4, D: 4.712, DdB: 6.73 },
  solve,

  problem: p => r`<p>The radiation intensity of an antenna is \(U=${p.Um}\sin^2\theta\,\sin(\phi/2)\) W/sr for \(0\le\theta\le\pi,\ 0\le\phi\le\pi\), and zero elsewhere.
    Find the radiated power, the maximum intensity and the directivity (ratio and dB).</p>`,

  intro: r`Directivity needs only two numbers, the peak intensity and the total power, but each has a trap. The peak may sit on the boundary of the region
    (here at \(\phi=\pi\), where \(\sin(\phi/2)\) is largest), not where a derivative is zero; and the total must be integrated over only the region that radiates.`,
  insights: {
    phi: () => r`\(\int_0^\pi\sin(\phi/2)\,d\phi=2\): the \(\phi\) shape rises steadily toward \(\phi=\pi\).`,
    th: () => r`\(\int_0^\pi\sin^3\theta\,d\theta=4/3\).`,
    prad: (p, A) => r`\(P_{\text{rad}}=${p.Um}\cdot2\cdot\frac43=${n(A.prad)}\) W.`,
    umax: (p, A) => r`\(U_{\max}=${p.Um}\) W/sr at \(\theta=90^\circ,\ \phi=180^\circ\): on the edge of the radiating region, along \(-x\).`,
    d: (p, A) => r`\(D=4\pi(${p.Um})/${n(A.prad)}=3\pi/2=${n(A.D)}\) (${n(A.DdB)} dB). The amplitude ${p.Um} cancels: directivity depends only on the pattern's shape.`,
  },

  steps: [
    {
      id: 'phi', title: 'The φ integral',
      do: r`Evaluate \(\int_0^\pi\sin(\phi/2)\,d\phi\).`,
      formula: FPRAD(),
      derivation: r`\(U=f(\theta)g(\phi)\), so the sphere integral is \(\int g\,d\phi\cdot\int f\sin\theta\,d\theta\).`,
      fields: [F('iphi', r`\(\int_0^\pi\sin(\phi/2)\,d\phi\)`, (p, A) => A.iphi)],
      mistakes: [{ when: v => Math.abs(v.iphi - 1) < 0.01, say: r`The antiderivative of \(\sin(\phi/2)\) is \(-2\cos(\phi/2)\): the 2 comes from the chain rule.` }],
      hints: [r`\(\left[-2\cos(\phi/2)\right]_0^\pi\).`],
      working: () => r`\[\left[-2\cos\frac{\phi}{2}\right]_0^\pi=-2(0)+2(1)=2\]`,
      draws: 'The azimuth pattern and the φ integrand are drawn.', pulse: ['az', 'aphi'],
    },
    {
      id: 'th', title: 'The θ integral',
      do: r`Evaluate \(\int_0^\pi\sin^2\theta\,\sin\theta\,d\theta\).`,
      formula: FPRAD(),
      fields: [F('ith', r`\(\int_0^\pi\sin^3\theta\,d\theta\)`, (p, A) => A.ith)],
      hints: [r`\(u=\cos\theta\): \(\int_{-1}^1(1-u^2)\,du\).`],
      working: () => r`\[\int_{-1}^{1}(1-u^2)\,du=\frac43\]`,
    },
    {
      id: 'prad', title: 'Radiated power',
      do: r`Find \(P_{\text{rad}}\).`,
      formula: FPRAD(),
      fields: [F('prad', r`\(P_{\text{rad}}\)`, (p, A) => A.prad, { unit: 'W' })],
      hints: [p => r`\(${p.Um}\times2\times\frac43\).`],
      working: (p, A) => r`\[P_{\text{rad}}=${p.Um}\cdot2\cdot\frac43=${n(A.prad)}\ \text{W}\]`,
    },
    {
      id: 'umax', title: 'Maximum intensity',
      do: r`Find \(U_{\max}\) and the \(\phi\) where it occurs.`,
      noFormula: true,
      fields: [F('umax', r`\(U_{\max}\)`, (p, A) => A.umax, { unit: 'W/sr' }), F('phMax', r`\(\phi\)`, () => 180, { unit: '°', tol: { abs: 0.5 } })],
      mistakes: [{ when: v => Math.abs(v.phMax - 90) < 1, say: r`\(\sin(\phi/2)\) is largest at \(\phi/2=90^\circ\), that is \(\phi=180^\circ\).` }],
      hints: [r`\(\sin^2\theta\) peaks at \(\theta=90^\circ\); \(\sin(\phi/2)\) keeps rising up to the edge \(\phi=\pi\).`],
      working: (p, A) => r`\(U_{\max}=${p.Um}\) W/sr at \(\theta=90^\circ,\ \phi=180^\circ\).`,
      draws: 'The peak direction is marked.', pulse: ['az'],
    },
    {
      id: 'd', title: 'Directivity',
      do: r`Find the directivity, as a ratio and in dB.`,
      formula: FD(),
      fields: [F('D', r`\(D\)`, (p, A) => A.D), F('DdB', r`\(D\)`, (p, A) => A.DdB, { unit: 'dB' })],
      mistakes: [{ when: (v, p, A) => Math.abs(v.DdB - 20 * Math.log10(A.D)) < 0.05, say: r`Power ratio: \(10\log_{10}\).` }],
      hints: [(p, A) => r`\(D=4\pi(${p.Um})/${n(A.prad)}\).`],
      working: (p, A) => r`\[D=\frac{4\pi(${p.Um})}{${n(A.prad)}}=\frac{3\pi}{2}=${n(A.D)}=${n(A.DdB)}\ \text{dB}\]`,
      draws: 'The average is drawn on the azimuth pattern.', pulse: ['az'],
    },
  ],

  plots: [
    {
      id: 'az', title: 'In the x-y plane (θ = 90°): U against φ', h: 340, hover: 'xy',
      legend: [['--a', 'U / U_max'], ['--locus', 'U_ave / U_max'], ['--c', 'peak']],
      draw(cv, { A, done }) {
        if (!done('phi')) return azimuthPlot(cv, () => 0, { note: 'Do the φ integral to draw it.' });
        const f = azimuthPlot(cv, ph => (ph <= Math.PI ? Math.sin(ph / 2) : 0), { mark: done('umax') ? [180] : [] });
        if (done('d')) { const k = A.uave / A.umax, t = Array.from({ length: 121 }, (_, i) => (2 * Math.PI * i) / 120); line(f, t.map(x => k * Math.cos(x)), t.map(x => k * Math.sin(x)), css('--locus'), 1.6, [5, 4]); }
        return f;
      },
    },
    {
      id: 'aphi', title: 'sin(φ/2): the φ integral', h: 180, hover: 'xy',
      legend: [['--a', 'sin(φ/2) (0 for φ > 180°)'], ['--c', 'area = 2']],
      draw(cv, { done }) {
        const g = d => (d <= 180 ? Math.sin((d * Math.PI) / 360) : 0), o = { x: [0, 360], xl: 'φ (degrees)' };
        return done('phi') ? areaPlot(cv, g, { ...o, label: 'area = 2 (φ in radians)' }) : areaPlot(cv, g, { ...o, note: 'Set up the φ integral.' });
      },
    },
  ],

  readout: ({ A, fin }) => (fin ? `P_rad = ${nt(A.prad, 4)} W   U_max = ${nt(A.umax, 4)} W/sr   U_ave = ${nt(A.uave, 4)} W/sr\nD = ${nt(A.D, 4)} = ${nt(A.DdB, 3)} dB` : 'Finish the level for the summary.'),

  remember: [
    r`\(D=4\pi U_{\max}/P_{\text{rad}}\): the amplitude cancels.`,
    r`A maximum can sit on the edge of the region: check the boundary, not only where the derivative is zero.`,
    r`\(\int_0^\pi\sin(\phi/2)\,d\phi=2\).`,
  ],
};
