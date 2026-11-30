// ELEC 4503 practice 4.8: average and maximum radiation intensity, and the directivity, of U = Um sin^2(theta) sin^2(phi), 0 < phi < pi.
import { F, n, nt, pick, line, css } from '../../../playground/kit.js';
import { FPRAD, FUAVE, FD, SIN_POW, areaPlot, azimuthPlot } from '../radiation.js';

const r = String.raw;

function solve(p) {
  const iphi = Math.PI / 2, ith = SIN_POW[3], prad = p.Um * iphi * ith, uave = prad / (4 * Math.PI), D = p.Um / uave;
  return { iphi, ith, prad, uave, umax: p.Um, thMax: 90, phMax: 90, D, DdB: 10 * Math.log10(D) };
}

export default {
  id: 'p4_8',
  title: 'Average and maximum intensity',
  source: 'Practice §4 Prob 8',
  tagline: 'An antenna that radiates only into half of space, in a figure-eight in that half. How much better than isotropic is it in its best direction?',
  params: {
    pdfLabel: 'Practice numbers',
    pdf: { Um: 2 },
    remix: rng => ({ Um: pick(rng, [1, 3, 4, 5, 10]) }),
  },
  key: { prad: 4.189, uave: 0.3333, umax: 2, D: 6, DdB: 7.78 },
  solve,

  problem: p => r`<p>An antenna radiates \(U=${p.Um}\sin^2\theta\sin^2\phi\) W/sr for \(0\le\theta\le\pi,\ 0\le\phi\le\pi\), and nothing for \(\pi\lt\phi\lt2\pi\).
    Find the radiated power, the average and maximum radiation intensity, and the directivity.</p>`,

  intro: r`Directivity is "how much better than isotropic in the best direction". Isotropic means the same power spread evenly: \(U_{\text{ave}}=P_{\text{rad}}/4\pi\).
    An antenna that throws nothing into half of space (a reflector behind it, a ground plane) doubles its directivity for free; shaping within the half does the rest.
    When \(U\) is a product \(f(\theta)g(\phi)\), the sphere integral splits into two one-dimensional integrals.`,
  insights: {
    phi: (p, A) => r`\(\int_0^\pi\sin^2\phi\,d\phi=\pi/2\): over the half where it radiates the \(\phi\) shape averages to \(\tfrac12\).`,
    th: () => r`\(\int_0^\pi\sin^2\theta\sin\theta\,d\theta=4/3\), the same integral as a short dipole.`,
    prad: (p, A) => r`\(P_{\text{rad}}=${p.Um}\cdot\frac{\pi}{2}\cdot\frac43=${n(A.prad)}\) W.`,
    uave: (p, A) => r`\(U_{\text{ave}}=${n(A.uave)}\) W/sr: an isotropic antenna radiating the same power would put this in every direction.`,
    umax: (p, A) => r`\(U_{\max}=${p.Um}\) W/sr at \(\theta=90^\circ,\ \phi=90^\circ\) (along \(+y\)).`,
    d: (p, A) => r`\(D=${n(A.D)}\) (${n(A.DdB)} dB). A short dipole alone has 1.5; the half-space cut gives ×2, the \(\sin^2\phi\) shaping another ×2.`,
  },

  steps: [
    {
      id: 'phi', title: 'The φ integral',
      do: r`\(U\) is a product, so \(P_{\text{rad}}=U_m\left(\int\sin^2\phi\,d\phi\right)\left(\int\sin^3\theta\,d\theta\right)\). Evaluate \(\int_0^\pi\sin^2\phi\,d\phi\) (nothing radiates for \(\phi>\pi\)).`,
      formula: FPRAD(),
      derivation: r`\(P_{\text{rad}}\) is \(U\) summed over the sphere, \(d\Omega=\sin\theta\,d\theta\,d\phi\). For \(U=f(\theta)g(\phi)\) the double integral is a product of two single ones.`,
      fields: [F('iphi', r`\(\int_0^\pi\sin^2\phi\,d\phi\)`, (p, A) => A.iphi)],
      mistakes: [{ when: v => Math.abs(v.iphi - Math.PI) < 0.01, say: r`That is over \(0\) to \(2\pi\). The antenna only radiates for \(0\lt\phi\lt\pi\).` }],
      hints: [r`\(\sin^2\phi=\tfrac12(1-\cos2\phi)\).`],
      working: () => r`\[\int_0^\pi\frac{1-\cos2\phi}{2}\,d\phi=\frac{\pi}{2}\]`,
      draws: 'The azimuth pattern and the φ integrand are drawn.', pulse: ['az', 'aphi'],
    },
    {
      id: 'th', title: 'The θ integral',
      do: r`Evaluate \(\int_0^\pi\sin^2\theta\,\sin\theta\,d\theta\).`,
      formula: FPRAD(),
      fields: [F('ith', r`\(\int_0^\pi\sin^3\theta\,d\theta\)`, (p, A) => A.ith)],
      mistakes: [{ when: v => Math.abs(v.ith - Math.PI / 2) < 0.01, say: r`Include the \(\sin\theta\) from \(d\Omega\): \(\sin^3\theta\).` }],
      hints: [r`\(u=\cos\theta\): \(\int_{-1}^1(1-u^2)\,du\).`],
      working: () => r`\[\int_{-1}^{1}(1-u^2)\,du=\frac43\]`,
      draws: 'The θ integrand is drawn.', pulse: ['ath'],
    },
    {
      id: 'prad', title: 'Radiated power',
      do: r`Find \(P_{\text{rad}}\).`,
      formula: FPRAD(),
      fields: [F('prad', r`\(P_{\text{rad}}\)`, (p, A) => A.prad, { unit: 'W' })],
      hints: [p => r`\(${p.Um}\times\frac{\pi}{2}\times\frac43\).`],
      working: (p, A) => r`\[P_{\text{rad}}=${p.Um}\cdot\frac{\pi}{2}\cdot\frac43=${n(A.prad)}\ \text{W}\]`,
    },
    {
      id: 'uave', title: 'Average intensity',
      do: r`Find \(U_{\text{ave}}\).`,
      formula: FUAVE(),
      fields: [F('uave', r`\(U_{\text{ave}}\)`, (p, A) => A.uave, { unit: 'W/sr' })],
      mistakes: [{ when: (v, p, A) => Math.abs(v.uave - A.prad / (2 * Math.PI)) < 0.01, say: r`Average over the whole sphere, \(4\pi\) steradians, even the half that gets nothing.` }],
      hints: [(p, A) => r`\(${n(A.prad)}/(4\pi)\).`],
      working: (p, A) => r`\[U_{\text{ave}}=\frac{${n(A.prad)}}{4\pi}=${n(A.uave)}\ \text{W/sr}\]`,
      draws: 'The average is drawn as a circle on the azimuth pattern.', pulse: ['az'],
    },
    {
      id: 'umax', title: 'Maximum intensity',
      do: r`Find \(U_{\max}\) and its direction.`,
      noFormula: true,
      fields: [F('umax', r`\(U_{\max}\)`, (p, A) => A.umax, { unit: 'W/sr' }), F('thMax', r`\(\theta\)`, () => 90, { unit: '°', tol: { abs: 0.5 } }), F('phMax', r`\(\phi\)`, () => 90, { unit: '°', tol: { abs: 0.5 } })],
      hints: [r`Both \(\sin^2\) factors are 1 at the same time.`],
      working: (p, A) => r`\(U_{\max}=${p.Um}\) W/sr at \(\theta=90^\circ,\ \phi=90^\circ\).`,
    },
    {
      id: 'd', title: 'Directivity',
      do: r`Find the directivity, as a ratio and in dB.`,
      formula: FD(),
      fields: [F('D', r`\(D\)`, (p, A) => A.D), F('DdB', r`\(D\)`, (p, A) => A.DdB, { unit: 'dB' })],
      mistakes: [{ when: (v, p, A) => Math.abs(v.DdB - 20 * Math.log10(A.D)) < 0.05, say: r`Power ratio: \(10\log_{10}\).` }],
      hints: [(p, A) => r`\(D=U_{\max}/U_{\text{ave}}=${p.Um}/${n(A.uave)}\).`],
      working: (p, A) => r`\[D=\frac{${p.Um}}{${n(A.uave)}}=${n(A.D)}=${n(A.DdB)}\ \text{dB}\]`,
    },
  ],

  plots: [
    {
      id: 'az', title: 'In the x-y plane (θ = 90°): U against φ', h: 340, hover: 'xy',
      legend: [['--a', 'U / U_max'], ['--locus', 'U_ave / U_max']],
      draw(cv, { A, done }) {
        if (!done('phi')) return azimuthPlot(cv, () => 0, { note: 'Do the φ integral to draw it.' });
        const f = azimuthPlot(cv, ph => (ph < Math.PI ? Math.sin(ph) ** 2 : 0), { mark: done('umax') ? [90] : [] });
        if (done('uave')) { const k = A.uave / A.umax, xs = [], ys = []; for (let i = 0; i <= 120; i++) { const t = (2 * Math.PI * i) / 120; xs.push(k * Math.cos(t)); ys.push(k * Math.sin(t)); } line(f, xs, ys, css('--locus'), 1.6, [5, 4]); }
        return f;
      },
    },
    {
      id: 'aphi', title: 'sin²φ: the φ integral', h: 180, hover: 'xy',
      legend: [['--a', 'sin²φ (0 for φ > 180°)'], ['--c', 'area = π/2']],
      draw(cv, { done }) {
        const g = d => (d < 180 ? Math.sin((d * Math.PI) / 180) ** 2 : 0), o = { x: [0, 360], xl: 'φ (degrees)' };
        return done('phi') ? areaPlot(cv, g, { ...o, label: 'area = π/2 (with φ in radians)' }) : areaPlot(cv, g, { ...o, note: 'Set up the φ integral.' });
      },
    },
    {
      id: 'ath', title: 'sin³θ: the θ integral', h: 180, hover: 'xy',
      legend: [['--a', 'sin³θ'], ['--c', 'area = 4/3']],
      draw(cv, { done }) {
        const g = d => Math.sin((d * Math.PI) / 180) ** 3;
        return done('th') ? areaPlot(cv, g, { label: 'area = 4/3' }) : areaPlot(cv, g, { note: 'Set up the θ integral.' });
      },
    },
  ],

  readout: ({ A, fin }) => (fin ? `P_rad = ${nt(A.prad, 4)} W   U_ave = ${nt(A.uave, 4)}   U_max = ${nt(A.umax, 4)} W/sr\nD = ${nt(A.D, 4)} = ${nt(A.DdB, 3)} dB` : 'Finish the level for the summary.'),

  remember: [
    r`\(U=f(\theta)g(\phi)\): \(P_{\text{rad}}=\int g\,d\phi\cdot\int f\sin\theta\,d\theta\).`,
    r`\(U_{\text{ave}}=P_{\text{rad}}/4\pi\) (the whole sphere); \(D=U_{\max}/U_{\text{ave}}\).`,
    r`\(\int_0^\pi\sin^2=\pi/2\), \(\int_0^\pi\sin^3=4/3\).`,
  ],
};

