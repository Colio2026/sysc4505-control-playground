// ELEC 4503 practice 4.4: directive gain D(theta, phi) and directivity from a power density 2 sin(theta) cos(phi) / r^2, 0 < phi < pi/2.
import { F, W, n, nt, pick, line, css } from '../../../playground/kit.js';
import { FU, FPRAD, FDTH, FD, FDB, FTRIG, Q, sin2Work, SIN_POW, areaPlot, azimuthPlot } from '../radiation.js';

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
      formula: FU(),
      derivation: r`Power through a small patch of the sphere is \(\mathcal{P}_{\text{ave}}\,r^2d\Omega\); per steradian that is \(U=r^2\mathcal{P}_{\text{ave}}\).`,
      fields: [F('Um', r`\(U_{\max}\)`, p => p.Pm, { unit: 'W/sr' })],
      hints: [r`Use the sheet's \(U=r^2\mathcal{P}_{\text{ave}}\).`],
      working: p => W({
        given: r`\(\mathcal P_{\text{ave}}=\dfrac{${p.Pm}\sin\theta\cos\phi}{r^2}\) W/m² for \(0\le\phi\le\pi/2\), zero elsewhere`,
        need: r`the amplitude of \(U(\theta,\phi)\)`,
        formulas: Q.u,
        work: [r`\(U=r^2\cdot\dfrac{${p.Pm}\sin\theta\cos\phi}{r^2}\)`,
          r`the \(r^2\) cancels: \(U=${p.Pm}\sin\theta\cos\phi\) W/sr (and zero outside \(0\le\phi\le\pi/2\))`],
        therefore: r`\(U=${p.Pm}\sin\theta\cos\phi\) W/sr: amplitude \(${p.Pm}\).`,
      }),
      draws: 'The azimuth pattern is drawn.', pulse: ['az'],
    },
    {
      id: 'phi', title: 'The φ integral',
      do: r`Set up \(P_{\text{rad}}\) for this antenna and evaluate its \(\phi\) integral.`,
      formula: FPRAD(),
      fields: [F('iphi', r`\(\phi\) integral`, (p, A) => A.iphi)],
      mistakes: [{ when: v => Math.abs(v.iphi) < 0.01, say: r`Over \(0\) to \(2\pi\) it would cancel to 0, but the antenna radiates only for \(0\lt\phi\lt\pi/2\).` }],
      hints: [r`In \(P_{\text{rad}}\), \(\mathcal{P}_{\text{ave}}r^2\) is \(U\). Separate \(U\)'s \(\phi\) factor and integrate it only where the antenna radiates.`],
      working: p => W({
        given: r`\(U=${p.Pm}\sin\theta\cos\phi\) W/sr for \(0\le\phi\le\pi/2\), zero elsewhere (step 1)`,
        need: r`the \(\phi\) integral in \(P_{\text{rad}}\)`,
        formulas: [Q.prad, Q.u],
        work: [r`\(\mathcal{P}_{\text{ave}}r^2=U\), which is zero for \(\phi>\pi/2\): only \(0\le\phi\le\pi/2\) counts`,
          r`\(P_{\text{rad}}=\displaystyle\int_0^{\pi/2}\!\!\int_0^{\pi}${p.Pm}\sin\theta\cos\phi\,\sin\theta\,d\theta\,d\phi\)`,
          r`the integrand is a \(\phi\) part times a \(\theta\) part, so it splits:`,
          r`\(P_{\text{rad}}=${p.Pm}\displaystyle\int_0^{\pi/2}\cos\phi\,d\phi\int_0^{\pi}\sin^2\theta\,d\theta\)`,
          r`so the \(\phi\) integral is \(\displaystyle\int_0^{\pi/2}\cos\phi\,d\phi\)`,
          r`antiderivative: \(\displaystyle\int\cos\phi\,d\phi=\sin\phi\)`,
          r`\(\left[\sin\phi\right]_0^{\pi/2}=\sin90^\circ-\sin0^\circ=1-0=1\)`],
        therefore: r`the \(\phi\) integral is \(1\).`,
      }),
      draws: 'The φ integrand is drawn.', pulse: ['aphi'],
    },
    {
      id: 'th', title: 'The θ integral',
      do: r`Evaluate the \(\theta\) integral of \(P_{\text{rad}}\).`,
      formula: [{ sheet: 'rad.prad', near: ['rad.u', 'rad.rrad', 'c.domega'] }, FTRIG()],
      fields: [F('ith', r`\(\theta\) integral`, (p, A) => A.ith)],
      mistakes: [{ when: v => Math.abs(v.ith - 2) < 0.01, say: r`That is \(\int\sin\theta\). The \(d\Omega\) adds another \(\sin\theta\): \(\sin^2\).` }],
      hints: [r`Multiply \(U\)'s \(\theta\) factor by the \(\sin\theta\) of \(P_{\text{rad}}\). Write \(\sin^2\theta\) with the sheet's \(\cos A\cos B\) identity (\(A=B=\theta\)) and \(\sin^2=1-\cos^2\).`],
      working: () => W({
        given: r`\(U\) has the factor \(\sin\theta\); \(P_{\text{rad}}\) brings one more \(\sin\theta\) (step before)`,
        need: r`the \(\theta\) integral \(\displaystyle\int_0^{\pi}\sin\theta\cdot\sin\theta\,d\theta=\int_0^{\pi}\sin^2\theta\,d\theta\)`,
        formulas: [Q.prad, Q.trig],
        work: sin2Work(r`\theta`),
        therefore: r`the \(\theta\) integral is \(\pi/2=1.571\).`,
      }),
    },
    {
      id: 'prad', title: 'Radiated power',
      do: r`Find \(P_{\text{rad}}\).`,
      formula: FPRAD(),
      fields: [F('prad', r`\(P_{\text{rad}}\)`, (p, A) => A.prad, { unit: 'W' })],
      hints: [r`Multiply \(U\)'s amplitude by the \(\phi\) integral and the \(\theta\) integral.`],
      working: (p, A) => W({
        given: r`\(U=${p.Pm}\sin\theta\cos\phi\) W/sr; \(\phi\) integral \(=1\), \(\theta\) integral \(=\pi/2\)`,
        need: r`\(P_{\text{rad}}\)`,
        formulas: [Q.prad, r`with \(\mathcal{P}_{\text{ave}}r^2=U\): \(\ P_{\text{rad}}=${p.Pm}\displaystyle\int_0^{\pi/2}\cos\phi\,d\phi\int_0^{\pi}\sin^2\theta\,d\theta\)`],
        work: [r`\(P_{\text{rad}}=${p.Pm}\cdot1\cdot\dfrac{\pi}{2}\)`, r`\(=${p.Pm}(1)(${n(Math.PI / 2)})=${n(A.prad)}\) W`],
        therefore: r`\(P_{\text{rad}}=${n(A.prad)}\) W.`,
      }),
    },
    {
      id: 'dth', title: 'Directive gain',
      do: r`Write \(D(\theta,\phi)=K\sin\theta\cos\phi\). Find \(K\).`,
      formula: FDTH(),
      fields: [F('Dk', r`\(K\)`, (p, A) => A.Dk)],
      mistakes: [{ when: (v, p, A) => Math.abs(v.Dk - p.Pm / A.prad) < 0.01, say: r`Directive gain has a \(4\pi\) on top: \(4\pi U/P_{\text{rad}}\).` }],
      hints: [r`Put \(U(\theta,\phi)\) and \(P_{\text{rad}}\) into the sheet's \(D(\theta,\phi)=4\pi U/P_{\text{rad}}\).`],
      working: (p, A) => W({
        given: r`\(U=${p.Pm}\sin\theta\cos\phi\) W/sr, \(P_{\text{rad}}=${n(A.prad)}\) W`,
        need: r`\(K\) in \(D(\theta,\phi)=K\sin\theta\cos\phi\)`,
        formulas: Q.d,
        work: [r`\(D(\theta,\phi)=\dfrac{4\pi(${p.Pm}\sin\theta\cos\phi)}{${n(A.prad)}}\)`,
          r`\(\dfrac{4\pi(${p.Pm})}{${n(A.prad)}}=\dfrac{${n(4 * Math.PI * p.Pm)}}{${n(A.prad)}}=${n(A.Dk)}\)`,
          r`\(D(\theta,\phi)=${n(A.Dk)}\sin\theta\cos\phi\) (zero outside \(0\le\phi\le\pi/2\))`],
        therefore: r`\(K=${n(A.Dk)}\).`,
      }),
      draws: 'D = 1 (isotropic) is drawn on the azimuth pattern.', pulse: ['az'],
    },
    {
      id: 'd', title: 'Directivity',
      do: r`Find the directivity, as a ratio and in dB.`,
      formula: [FD(), FDB()],
      fields: [F('D', r`\(D\)`, (p, A) => A.D), F('DdB', r`\(D\)`, (p, A) => A.DdB, { unit: 'dB' })],
      mistakes: [{ when: (v, p, A) => Math.abs(v.DdB - 20 * Math.log10(A.D)) < 0.05, say: r`Power ratio: \(10\log_{10}\).` }],
      hints: [r`Find \(U_{\max}\) (each factor of \(U\) at its largest), then \(D_{\max}=4\pi U_{\max}/P_{\text{rad}}\); a ratio in dB is \(10\log_{10}\).`],
      working: (p, A) => W({
        given: r`\(U=${p.Pm}\sin\theta\cos\phi\) W/sr (\(0\le\phi\le\pi/2\)), \(P_{\text{rad}}=${n(A.prad)}\) W`,
        need: r`\(D\), as a ratio and in dB`,
        formulas: [Q.dmax, Q.db],
        work: [r`\(\sin\theta\le1\), equal to 1 at \(\theta=90^\circ\); \(\ \cos\phi\le1\), equal to 1 at \(\phi=0^\circ\)`,
          r`\(U_{\max}=${p.Pm}(1)(1)=${p.Pm}\) W/sr`,
          r`\(D=\dfrac{4\pi(${p.Pm})}{${n(A.prad)}}=${n(A.D)}\) (the peak of \(D(\theta,\phi)\))`,
          r`\(D_{\text{dB}}=10\log_{10}(${n(A.D)})=${n(A.DdB)}\) dB`],
        therefore: r`\(D=${n(A.D)}=${n(A.DdB)}\) dB.`,
      }),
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

