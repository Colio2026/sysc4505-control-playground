// ELEC 4503 practice 4.4: directive gain D(theta, phi) and directivity from a power density 2 sin(theta) cos(phi) / r^2, 0 < phi < pi/2.
import { F, n, nt, pick, line, css } from '../../../playground/kit.js';
import { FPAVE, FPRAD, FDTH, FD, SIN_POW, areaPlot, azimuthPlot } from '../radiation.js';

const r = String.raw;

function solve(p) {
  const iphi = 1, ith = SIN_POW[2], prad = p.Pm * iphi * ith, Dk = (4 * Math.PI * p.Pm) / prad;
  return { iphi, ith, prad, Dk, D: Dk, DdB: 10 * Math.log10(Dk) };
}

export default {
  id: 'p4_4',
  title: 'Directive gain',
  source: 'Practice §4 Prob 4',
  tagline: 'Directive gain is directivity in every direction at once: a whole function D(θ, φ), whose peak is the number on the datasheet.',
  params: {
    pdfLabel: 'Practice numbers',
    pdf: { Pm: 2 },
    remix: rng => ({ Pm: pick(rng, [1, 3, 4, 5, 10]) }),
  },
  key: { prad: 3.1416, Dk: 8, D: 8, DdB: 9.03 },
  solve,

  problem: p => r`<p>The time-average power density of an antenna is \(\mathcal{P}_{\text{ave}}=\dfrac{${p.Pm}\sin\theta\cos\phi}{r^2}\) W/m² for \(0\le\theta\le\pi,\ 0\le\phi\le\pi/2\), and zero elsewhere.
    Find the radiated power, the directive gain \(D(\theta,\phi)\) and the directivity.</p>`,

  intro: r`\(D(\theta,\phi)=4\pi U(\theta,\phi)/P_{\text{rad}}\) tells you, for any direction, how many times stronger the antenna is there than an isotropic one with the same power.
    Its maximum is the directivity. It is the function a link designer uses when the other end is not in the best direction.
    The first step is always the same: turn the power density into an intensity by multiplying by \(r^2\).`,
  insights: {
    u: (p, A) => r`\(U=${p.Pm}\sin\theta\cos\phi\) W/sr: no \(r\), as it must be in the far field. It radiates only into a quarter of the azimuth (\(0\lt\phi\lt90^\circ\)).`,
    phi: () => r`\(\int_0^{\pi/2}\cos\phi\,d\phi=1\).`,
    th: () => r`\(\int_0^\pi\sin\theta\cdot\sin\theta\,d\theta=\pi/2\): one \(\sin\theta\) from the pattern, one from \(d\Omega\).`,
    prad: (p, A) => r`\(P_{\text{rad}}=${p.Pm}\cdot1\cdot\frac{\pi}{2}=${n(A.prad)}\) W.`,
    dth: (p, A) => r`\(D(\theta,\phi)=${n(A.Dk)}\sin\theta\cos\phi\): the antenna is ${n(A.Dk)}× isotropic along \(+x\), and below 1 (worse than isotropic) wherever \(\sin\theta\cos\phi\lt${n(1 / A.Dk)}\).`,
    d: (p, A) => r`\(D=${n(A.D)}\) (${n(A.DdB)} dB). Confining all the power to a quarter of the azimuth (×4) and shaping it (×2) is what gives 8.`,
  },

  steps: [
    {
      id: 'u', title: 'Radiation intensity',
      do: r`Turn the power density into the radiation intensity \(U(\theta,\phi)\). Give its amplitude.`,
      formula: FPAVE(),
      derivation: r`Power through a small patch of the sphere is \(\mathcal{P}_{\text{ave}}\,r^2d\Omega\); per steradian that is \(U=r^2\mathcal{P}_{\text{ave}}\).`,
      fields: [F('Um', r`\(U_{\max}\)`, p => p.Pm, { unit: 'W/sr' })],
      hints: [r`Multiply by \(r^2\).`],
      working: p => r`\[U=r^2\mathcal{P}_{\text{ave}}=${p.Pm}\sin\theta\cos\phi\ \text{W/sr}\]`,
      draws: 'The azimuth pattern is drawn.', pulse: ['az'],
    },
    {
      id: 'phi', title: 'The φ integral',
      do: r`Evaluate \(\int_0^{\pi/2}\cos\phi\,d\phi\).`,
      formula: FPRAD(),
      fields: [F('iphi', r`\(\int_0^{\pi/2}\cos\phi\,d\phi\)`, (p, A) => A.iphi)],
      mistakes: [{ when: v => Math.abs(v.iphi) < 0.01, say: r`Over \(0\) to \(2\pi\) it would cancel to 0, but the antenna radiates only for \(0\lt\phi\lt\pi/2\).` }],
      hints: [r`\(\left[\sin\phi\right]_0^{\pi/2}\).`],
      working: () => r`\[\int_0^{\pi/2}\cos\phi\,d\phi=1\]`,
      draws: 'The φ integrand is drawn.', pulse: ['aphi'],
    },
    {
      id: 'th', title: 'The θ integral',
      do: r`Evaluate \(\int_0^\pi\sin\theta\cdot\sin\theta\,d\theta\).`,
      formula: FPRAD(),
      fields: [F('ith', r`\(\int_0^\pi\sin^2\theta\,d\theta\)`, (p, A) => A.ith)],
      mistakes: [{ when: v => Math.abs(v.ith - 2) < 0.01, say: r`That is \(\int\sin\theta\). The \(d\Omega\) adds another \(\sin\theta\): \(\sin^2\).` }],
      hints: [r`\(\sin^2\theta=\tfrac12(1-\cos2\theta)\).`],
      working: () => r`\[\int_0^\pi\frac{1-\cos2\theta}{2}\,d\theta=\frac{\pi}{2}\]`,
    },
    {
      id: 'prad', title: 'Radiated power',
      do: r`Find \(P_{\text{rad}}\).`,
      formula: FPRAD(),
      fields: [F('prad', r`\(P_{\text{rad}}\)`, (p, A) => A.prad, { unit: 'W' })],
      hints: [p => r`\(${p.Pm}\times1\times\frac{\pi}{2}\).`],
      working: (p, A) => r`\[P_{\text{rad}}=${p.Pm}\cdot1\cdot\frac{\pi}{2}=${n(A.prad)}\ \text{W}\]`,
    },
    {
      id: 'dth', title: 'Directive gain',
      do: r`Write \(D(\theta,\phi)=K\sin\theta\cos\phi\). Find \(K\).`,
      formula: FDTH(),
      fields: [F('Dk', r`\(K\)`, (p, A) => A.Dk)],
      mistakes: [{ when: (v, p, A) => Math.abs(v.Dk - p.Pm / A.prad) < 0.01, say: r`Directive gain has a \(4\pi\) on top: \(4\pi U/P_{\text{rad}}\).` }],
      hints: [(p, A) => r`\(K=4\pi(${p.Pm})/${n(A.prad)}\).`],
      working: (p, A) => r`\[D(\theta,\phi)=\frac{4\pi(${p.Pm}\sin\theta\cos\phi)}{${n(A.prad)}}=${n(A.Dk)}\sin\theta\cos\phi\]`,
      draws: 'D = 1 (isotropic) is drawn on the azimuth pattern.', pulse: ['az'],
    },
    {
      id: 'd', title: 'Directivity',
      do: r`Find the directivity, as a ratio and in dB.`,
      formula: FD(),
      fields: [F('D', r`\(D\)`, (p, A) => A.D), F('DdB', r`\(D\)`, (p, A) => A.DdB, { unit: 'dB' })],
      mistakes: [{ when: (v, p, A) => Math.abs(v.DdB - 20 * Math.log10(A.D)) < 0.05, say: r`Power ratio: \(10\log_{10}\).` }],
      hints: [r`The maximum of \(D(\theta,\phi)\): at \(\theta=90^\circ,\ \phi=0\).`],
      working: (p, A) => r`\[D=\max D(\theta,\phi)=${n(A.D)}=${n(A.DdB)}\ \text{dB}\]`,
    },
  ],

  plots: [
    {
      id: 'az', title: 'In the x-y plane (θ = 90°): D(90°, φ)', h: 340, hover: 'xy',
      legend: [['--a', 'U / U_max'], ['--locus', 'isotropic level (D = 1)']],
      draw(cv, { A, done }) {
        if (!done('u')) return azimuthPlot(cv, () => 0, { note: 'Find U to draw it.' });
        // U/U_max = cos(phi) for 0 <= phi <= 90 deg (at theta = 90 deg), zero elsewhere.
        const f = azimuthPlot(cv, ph => (ph <= Math.PI / 2 ? Math.max(0, Math.cos(ph)) : 0), { mark: done('d') ? [0] : [] });
        if (done('dth')) {
          const t = Array.from({ length: 121 }, (_, i) => (2 * Math.PI * i) / 120), k = 1 / A.Dk;
          line(f, t.map(x => k * Math.cos(x)), t.map(x => k * Math.sin(x)), css('--locus'), 1.6, [5, 4]);
        }
        return f;
      },
    },
    {
      id: 'aphi', title: 'cos φ: the φ integral', h: 180, hover: 'xy',
      legend: [['--a', 'cos φ (0 outside 0° to 90°)'], ['--c', 'area = 1']],
      draw(cv, { done }) {
        const g = d => (d <= 90 ? Math.cos((d * Math.PI) / 180) : 0), o = { x: [0, 360], xl: 'φ (degrees)' };
        return done('phi') ? areaPlot(cv, g, { ...o, label: 'area = 1 (φ in radians)' }) : areaPlot(cv, g, { ...o, note: 'Set up the φ integral.' });
      },
    },
  ],

  readout: ({ A, fin }) => (fin ? `P_rad = ${nt(A.prad, 4)} W   D(θ, φ) = ${nt(A.Dk, 4)} sin θ cos φ\nD = ${nt(A.D, 4)} = ${nt(A.DdB, 3)} dB` : 'Finish the level for the summary.'),

  remember: [
    r`\(U=r^2\mathcal{P}_{\text{ave}}\).`,
    r`\(D(\theta,\phi)=4\pi U(\theta,\phi)/P_{\text{rad}}\); \(D=\max D(\theta,\phi)\).`,
    r`Integrate only where the antenna radiates (here \(0\lt\phi\lt\pi/2\)).`,
  ],
};

