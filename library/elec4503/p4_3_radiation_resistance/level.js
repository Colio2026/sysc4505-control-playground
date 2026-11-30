// ELEC 4503 practice 4.3: radiated power and radiation resistance of a Hertzian dipole, as multiples of beta^2 (dl = 1).
import { F, n, nt, pick, rf, css } from '../../../playground/kit.js';
import { patternPlot } from '../common.js';
import { FU, FPRAD, FRRAD, FRHERTZ, areaPlot } from '../radiation.js';

const r = String.raw;

function solve(p) {
  const uk = rf.ETA0 / (32 * Math.PI * Math.PI), pk = 2 * Math.PI * uk * (4 / 3), rk = 2 * pk;
  return { uk, pk, rk, R: (rk * (2 * Math.PI) ** 2) / (p.N * p.N) };       // dl = lambda / N: beta dl = 2 pi / N
}

export default {
  id: 'p4_3',
  title: 'Radiation resistance',
  source: 'Practice §4 Prob 3',
  tagline: 'From the Hertzian dipole\'s field on your sheet to the resistance the transmitter sees: integrate once, and remember it forever.',
  params: {
    pdfLabel: 'Practice numbers',
    pdf: { N: 50 },
    remix: rng => ({ N: pick(rng, [10, 20, 25, 40, 100]) }),
  },
  key: { pk: 10, rk: 20 },
  solve,

  problem: p => r`<p>A Hertzian dipole of length \(dl\) carries a uniform current \(I_0\) in free space (\(\eta=120\pi\)). Starting from its far field,
    show that \(P_{\text{rad}}=K\beta^2I_0^2(dl)^2\) and \(R_{\text{rad}}=K'\beta^2(dl)^2\), and find \(K\) and \(K'\). Then evaluate \(R_{\text{rad}}\) for \(dl=\lambda/${p.N}\).</p>`,

  intro: r`The Hertzian dipole is the building block of antenna theory: every wire antenna is a sum of them, and every small antenna behaves like one.
    Its radiation resistance, \(80\pi^2(dl/\lambda)^2\), is tiny for short antennas, which is the root of the efficiency problem (Prob. 4.1) and of the
    matching problem: a few tenths of an ohm against a 50 Ω line. The field is on your formula sheet; the power and resistance are not.`,
  insights: {
    u: (p, A) => r`\(U=${n(A.uk)}\,\beta^2I_0^2(dl)^2\sin^2\theta\): the doughnut pattern, scaled by \((\beta\,dl)^2\), the length in radians.`,
    prad: (p, A) => r`\(P_{\text{rad}}=${n(A.pk)}\,\beta^2I_0^2(dl)^2\) exactly: \(2\pi\cdot\frac{120\pi}{32\pi^2}\cdot\frac43=10\).`,
    rrad: (p, A) => r`\(R_{\text{rad}}=${n(A.rk)}\,\beta^2(dl)^2=80\pi^2(dl/\lambda)^2\). The transmitter sees this resistor in series with the wire's loss.`,
    num: (p, A) => r`\(dl=\lambda/${p.N}\): \(R_{\text{rad}}=${n(A.R)}\ \Omega\). ${A.R < 5 ? 'Against a 50 Ω line that is a terrible match, and any ohmic loss of the same order halves the efficiency.' : 'Still well below 50 Ω: short antennas always need matching.'}`,
  },

  steps: [
    {
      id: 'u', title: 'Radiation intensity',
      do: r`Take \(|E_\theta|\) from the sheet's Hertzian dipole line and write \(U=K_U\,\beta^2I_0^2(dl)^2\sin^2\theta\). Find \(K_U\) (with \(\eta=120\pi\)).`,
      formula: [{ sheet: 'ant.hertz', near: ['ant.mono', 'arr.mult', 'rad.far'] }, FU()],
      derivation: r`\(r^2|E_\theta|^2=\left(\frac{\eta\beta I_0dl}{4\pi}\right)^2\sin^2\theta\), and \(U=r^2|E|^2/(2\eta)\).`,
      fields: [F('uk', r`\(K_U\)`, (p, A) => A.uk)],
      mistakes: [{ when: (v, p, A) => Math.abs(v.uk - 2 * A.uk) < 0.02 * A.uk, say: r`Time average: divide by \(2\eta\).` }, { when: (v, p, A) => Math.abs(v.uk - A.uk * 4 * Math.PI) < 0.05, say: r`\((4\pi)^2=16\pi^2\) in the denominator, then the \(2\eta\): \(\eta/(32\pi^2)\).` }],
      hints: [r`\(\dfrac{1}{2\eta}\left(\dfrac{\eta}{4\pi}\right)^2=\dfrac{\eta}{32\pi^2}\).`],
      working: (p, A) => r`\[U=\frac{\eta\beta^2I_0^2(dl)^2}{32\pi^2}\sin^2\theta,\qquad K_U=\frac{120\pi}{32\pi^2}=${n(A.uk)}\]`,
      draws: 'The pattern is drawn.', pulse: ['cut'],
    },
    {
      id: 'prad', title: 'Radiated power',
      do: r`Integrate: \(P_{\text{rad}}=K\beta^2I_0^2(dl)^2\). Find \(K\).`,
      formula: FPRAD(),
      fields: [F('pk', r`\(K\)`, (p, A) => A.pk)],
      mistakes: [{ when: (v, p, A) => Math.abs(v.pk - A.pk * (3 / 4) * (Math.PI / 2)) < 0.1, say: r`Use \(\int_0^\pi\sin^3\theta\,d\theta=4/3\) (the \(d\Omega\) brings a \(\sin\theta\)).` }],
      hints: [(p, A) => r`\(K=2\pi\cdot K_U\cdot\frac43=2\pi(${n(A.uk)})(4/3)\).`],
      working: (p, A) => r`\[P_{\text{rad}}=2\pi\cdot\frac{120\pi}{32\pi^2}\cdot\frac43\,\beta^2I_0^2(dl)^2=${n(A.pk)}\,\beta^2I_0^2(dl)^2\]`,
      draws: 'The integrand is drawn.', pulse: ['area'],
    },
    {
      id: 'rrad', title: 'Radiation resistance',
      do: r`\(P_{\text{rad}}=\tfrac12I_0^2R_{\text{rad}}\). Find \(K'\) in \(R_{\text{rad}}=K'\beta^2(dl)^2\).`,
      formula: FRRAD(),
      fields: [F('rk', r`\(K'\)`, (p, A) => A.rk)],
      mistakes: [{ when: (v, p, A) => Math.abs(v.rk - A.pk) < 0.1, say: r`The \(\tfrac12\): \(R_{\text{rad}}=2P_{\text{rad}}/I_0^2\).` }],
      hints: [(p, A) => r`\(R_{\text{rad}}=2(${n(A.pk)})\beta^2(dl)^2\).`],
      working: (p, A) => r`\[R_{\text{rad}}=\frac{2P_{\text{rad}}}{I_0^2}=${n(A.rk)}\,\beta^2(dl)^2=80\pi^2\left(\frac{dl}{\lambda}\right)^2\]`,
    },
    {
      id: 'num', title: 'A number',
      do: p => r`Evaluate \(R_{\text{rad}}\) for \(dl=\lambda/${p.N}\).`,
      formula: FRHERTZ(),
      fields: [F('R', r`\(R_{\text{rad}}\)`, (p, A) => A.R, { unit: 'Ω' })],
      hints: [p => r`\(\beta\,dl=2\pi/${p.N}\); \(R=20(2\pi/${p.N})^2\).`],
      working: (p, A) => r`\[R_{\text{rad}}=20\left(\frac{2\pi}{${p.N}}\right)^2=${n(A.R)}\ \Omega\]`,
    },
  ],

  plots: [
    {
      id: 'cut', title: 'Hertzian dipole: |E| ∝ sin θ, U ∝ sin² θ', h: 340, hover: 'polar', measure: true,
      legend: [['--a', '|E|'], ['--d', 'U']],
      draw(cv, { done }) {
        if (!done('u')) return patternPlot(cv, [], { note: 'Find U to draw the pattern.', axisLabel: 'z (dipole axis)' });
        return patternPlot(cv, [{ r: th => Math.sin(th) }, { r: th => Math.sin(th) ** 2, col: css('--d'), dash: [5, 3] }], { axisLabel: 'z (dipole axis)' });
      },
    },
    {
      id: 'area', title: 'sin³θ: the θ integral', h: 200, hover: 'xy',
      legend: [['--a', 'sin³θ'], ['--c', 'area = 4/3']],
      draw(cv, { done }) {
        const g = d => Math.sin((d * Math.PI) / 180) ** 3;
        return done('prad') ? areaPlot(cv, g, { label: 'area = 4/3' }) : areaPlot(cv, g, { note: 'Integrate to see the area.' });
      },
    },
  ],

  controls: [{ id: 'L', label: 'length dl (fraction of λ)', min: 0.005, max: 0.1, step: 0.005, init: p => +(1 / p.N).toFixed(3) }],
  readout: ({ v, fin }) => (fin ? `dl = ${nt(v.L, 3)} λ: R_rad = 80π²(dl/λ)² = ${nt(80 * Math.PI * Math.PI * v.L * v.L, 4)} Ω` : 'The slider unlocks at the end.'),
  controlsNote: 'R_rad grows with the square of the length: ten times longer, a hundred times more resistance (while the antenna stays short).',

  remember: [
    r`Hertzian dipole: \(P_{\text{rad}}=10\,\beta^2I_0^2(dl)^2\) W (with \(\eta=120\pi\)).`,
    r`\(R_{\text{rad}}=2P_{\text{rad}}/I_0^2=20\,\beta^2(dl)^2=80\pi^2(dl/\lambda)^2\).`,
    r`\(U=\dfrac{\eta\beta^2I_0^2(dl)^2}{32\pi^2}\sin^2\theta\).`,
  ],
};
