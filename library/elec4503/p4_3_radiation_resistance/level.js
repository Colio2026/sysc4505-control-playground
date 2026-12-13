// ELEC 4503 practice 4.3: radiated power and radiation resistance of a Hertzian dipole, as multiples of beta^2 (dl = 1).
import { F, W, n, nt, pick, rf, css } from '../../../playground/kit.js';
import { patternPlot } from '../common.js';
import { FPRAD, FRRAD, FBETA, Q, sin3Work, areaPlot } from '../radiation.js';

const r = String.raw;

function solve(p) {
  const uk = rf.ETA0 / (32 * Math.PI * Math.PI), pk = 2 * Math.PI * uk * (4 / 3), rk = 2 * pk;
  return { uk, pk, rk, R: (rk * (2 * Math.PI) ** 2) / (p.N * p.N) };       // dl = lambda / N: beta dl = 2 pi / N
}

export default {
  id: 'p4_3',
  title: 'Radiation resistance',
  source: 'Practice §4 Prob 3',
  tagline: 'From the Hertzian dipole\'s far field to the resistance the transmitter sees: integrate once, and remember it forever.',
  params: {
    pdfLabel: 'Practice numbers',
    pdf: { N: 50 },
    remix: rng => ({ N: pick(rng, [10, 20, 25, 40, 100]) }),
  },
  key: { pk: 10, rk: 20 },
  solve,

  problem: p => r`<p>A Hertzian dipole of length \(dl\) carries a uniform current \(I_0\) in free space (\(\eta=120\pi\)). Its far field is
    \(\mathbf{E}_s=j\eta\beta I_0\,dl\,\dfrac{\sin\theta}{4\pi r}e^{-j\beta r}\,\hat{\mathbf{a}}_\theta\). Starting from it,
    show that \(P_{\text{rad}}=K\beta^2I_0^2(dl)^2\) and \(R_{\text{rad}}=K'\beta^2(dl)^2\), and find \(K\) and \(K'\). Then evaluate \(R_{\text{rad}}\) for \(dl=\lambda/${p.N}\).</p>`,

  intro: r`The Hertzian dipole is the building block of antenna theory: every wire antenna is a sum of them, and every small antenna behaves like one.
    Its radiation resistance, \(80\pi^2(dl/\lambda)^2\), is tiny for short antennas, which is the root of the efficiency problem (Prob. 4.1) and of the
    matching problem: a few tenths of an ohm against a 50 Ω line. Your sheet gives only the field's shape (\(|E_\theta|\propto\sin\theta\)), so the problem gives the field;
    the power and the resistance then follow from the sheet's \(\mathcal{P}_{\text{ave}}\), \(U\), \(P_{\text{rad}}\) and \(R_{\text{rad}}\) lines.`,
  insights: {
    u: (p, A) => r`\(U=${n(A.uk)}\,\beta^2I_0^2(dl)^2\sin^2\theta\): the doughnut pattern, scaled by \((\beta\,dl)^2\), the length in radians.`,
    prad: (p, A) => r`\(P_{\text{rad}}=${n(A.pk)}\,\beta^2I_0^2(dl)^2\) exactly: \(2\pi\cdot\frac{120\pi}{32\pi^2}\cdot\frac43=10\).`,
    rrad: (p, A) => r`\(R_{\text{rad}}=${n(A.rk)}\,\beta^2(dl)^2=80\pi^2(dl/\lambda)^2\). The transmitter sees this resistor in series with the wire's loss.`,
    num: (p, A) => r`\(dl=\lambda/${p.N}\): \(R_{\text{rad}}=${n(A.R)}\ \Omega\). ${A.R < 5 ? 'Against a 50 Ω line that is a terrible match, and any ohmic loss of the same order halves the efficiency.' : 'Still well below 50 Ω: short antennas always need matching.'}`,
  },

  steps: [
    {
      id: 'u', title: 'Radiation intensity',
      do: r`From the given far field, write \(U=K_U\,\beta^2I_0^2(dl)^2\sin^2\theta\). Find \(K_U\) (with \(\eta=120\pi\)).`,
      formula: [{ sheet: 'rad.pave', near: ['rad.h', 'rad.prad', 'tl.power'] }, { sheet: 'rad.u', near: ['rad.dmax', 'rad.prad', 'rad.eff'] }],
      derivation: r`\(\mathcal{P}_{\text{ave}}=|E_s|^2/(2\eta)\) is the power per m²; times \(r^2\) it is the power per steradian, \(U\), and the \(1/r^2\) of the field cancels.`,
      fields: [F('uk', r`\(K_U\)`, (p, A) => A.uk)],
      mistakes: [{ when: (v, p, A) => Math.abs(v.uk - 2 * A.uk) < 0.02 * A.uk, say: r`Time average: divide by \(2\eta\).` }, { when: (v, p, A) => Math.abs(v.uk - A.uk * 4 * Math.PI) < 0.05, say: r`\((4\pi)^2=16\pi^2\) in the denominator, then the \(2\eta\): \(\eta/(32\pi^2)\).` }],
      hints: [r`Take \(|E_s|\) (\(|j|=|e^{-j\beta r}|=1\)), put it into \(\mathcal{P}_{\text{ave}}=|E_s|^2/(2\eta)\), then multiply by \(r^2\) for \(U\).`],
      working: (p, A) => W({
        given: r`\(\mathbf{E}_s=j\eta\beta I_0\,dl\,\dfrac{\sin\theta}{4\pi r}e^{-j\beta r}\,\hat{\mathbf{a}}_\theta\); \(\eta=120\pi\ \Omega\)`,
        need: r`\(K_U\) in \(U=K_U\beta^2I_0^2(dl)^2\sin^2\theta\)`,
        formulas: [Q.pave, Q.u],
        work: [r`\(|j|=1\) and \(|e^{-j\beta r}|=1\), so \(|E_s|=\dfrac{\eta\beta I_0\,dl\sin\theta}{4\pi r}\)`,
          r`\(|E_s|^2=\dfrac{\eta^2\beta^2I_0^2(dl)^2\sin^2\theta}{16\pi^2r^2}\)`,
          r`\(\mathcal{P}_{\text{ave}}=\dfrac{|E_s|^2}{2\eta}=\dfrac{\eta\beta^2I_0^2(dl)^2\sin^2\theta}{32\pi^2r^2}\)`,
          r`\(U=r^2\mathcal{P}_{\text{ave}}=\dfrac{\eta}{32\pi^2}\beta^2I_0^2(dl)^2\sin^2\theta\)`,
          r`\(K_U=\dfrac{\eta}{32\pi^2}=\dfrac{120\pi}{32\pi^2}=\dfrac{15}{4\pi}=${n(A.uk)}\)`],
        therefore: r`\(K_U=${n(A.uk)}\).`,
      }),
      draws: 'The pattern is drawn.', pulse: ['cut'],
    },
    {
      id: 'prad', title: 'Radiated power',
      do: r`Integrate: \(P_{\text{rad}}=K\beta^2I_0^2(dl)^2\). Find \(K\).`,
      formula: FPRAD(),
      fields: [F('pk', r`\(K\)`, (p, A) => A.pk)],
      mistakes: [{ when: (v, p, A) => Math.abs(v.pk - A.pk * (3 / 4) * (Math.PI / 2)) < 0.1, say: r`Use \(\int_0^\pi\sin^3\theta\,d\theta=4/3\) (the \(d\Omega\) brings a \(\sin\theta\)).` }],
      hints: [r`In \(P_{\text{rad}}\), \(\mathcal{P}_{\text{ave}}r^2\) is \(U\). Do the \(\phi\) integral, then the \(\theta\) integral of \(\sin^2\theta\) times the \(\sin\theta\) already there: write \(\sin^3\theta=(1-\cos^2\theta)\sin\theta\) and put \(u=\cos\theta\).`],
      working: (p, A) => W({
        given: r`\(U=K_U\,\beta^2I_0^2(dl)^2\sin^2\theta\), \(K_U=${n(A.uk)}\) (no \(\phi\))`,
        need: r`\(K\) in \(P_{\text{rad}}=K\beta^2I_0^2(dl)^2\)`,
        formulas: [Q.prad, Q.u],
        work: [r`\(\mathcal{P}_{\text{ave}}r^2=U=K_U\beta^2I_0^2(dl)^2\sin^2\theta\), so`,
          r`\(P_{\text{rad}}=K_U\beta^2I_0^2(dl)^2\displaystyle\int_0^{2\pi}\!\!\int_0^{\pi}\sin^2\theta\,\sin\theta\,d\theta\,d\phi\)`,
          r`\(=K_U\beta^2I_0^2(dl)^2\displaystyle\int_0^{2\pi}d\phi\int_0^{\pi}\sin^3\theta\,d\theta\)`,
          r`\(\displaystyle\int_0^{2\pi}d\phi=2\pi\)`,
          ...sin3Work(),
          r`\(K=2\pi\,K_U\cdot\dfrac43=2\pi\cdot\dfrac{15}{4\pi}\cdot\dfrac43=10\)`,
          r`(in numbers: \((${n(2 * Math.PI)})(${n(A.uk)})(${n(4 / 3)})=${n(A.pk)}\))`],
        therefore: r`\(K=${n(A.pk)}\).`,
      }),
      draws: 'The integrand is drawn.', pulse: ['area'],
    },
    {
      id: 'rrad', title: 'Radiation resistance',
      do: r`Find \(K'\) in \(R_{\text{rad}}=K'\beta^2(dl)^2\).`,
      formula: FRRAD(),
      fields: [F('rk', r`\(K'\)`, (p, A) => A.rk)],
      mistakes: [{ when: (v, p, A) => Math.abs(v.rk - A.pk) < 0.1, say: r`The \(\tfrac12\): \(R_{\text{rad}}=2P_{\text{rad}}/I_0^2\).` }],
      hints: [r`Put your \(P_{\text{rad}}\) into the sheet's \(R_{\text{rad}}\) line: the \(I_0^2\) cancels.`],
      working: (p, A) => W({
        given: r`\(P_{\text{rad}}=${n(A.pk)}\,\beta^2I_0^2(dl)^2\)`,
        need: r`\(K'\) in \(R_{\text{rad}}=K'\beta^2(dl)^2\)`,
        formulas: Q.rrad,
        work: [r`\(R_{\text{rad}}=\dfrac{2P_{\text{rad}}}{I_0^2}=\dfrac{2(${n(A.pk)})\beta^2I_0^2(dl)^2}{I_0^2}\)`,
          r`the \(I_0^2\) cancels: \(R_{\text{rad}}=${n(A.rk)}\,\beta^2(dl)^2\)`],
        therefore: r`\(K'=${n(A.rk)}\).`,
      }),
    },
    {
      id: 'num', title: 'A number',
      do: p => r`Evaluate \(R_{\text{rad}}\) for \(dl=\lambda/${p.N}\).`,
      formula: [{ sheet: 'rad.rrad', near: ['rad.prad', 'tl.power', 'rad.eff'] }, FBETA()],
      fields: [F('R', r`\(R_{\text{rad}}\)`, (p, A) => A.R, { unit: 'Ω' })],
      hints: [r`Write \(\beta\) with the sheet's \(\beta=2\pi/\lambda\), so \(\beta\,dl\) is a pure number; put it into your \(R_{\text{rad}}=K'\beta^2(dl)^2\).`],
      working: (p, A) => W({
        given: r`\(dl=\lambda/${p.N}\); \(R_{\text{rad}}=${n(A.rk)}\,\beta^2(dl)^2\) (step before)`,
        need: r`\(R_{\text{rad}}\) in ohms`,
        formulas: [Q.rrad, Q.beta],
        work: [r`from \(R_{\text{rad}}=2P_{\text{rad}}/I_0^2\) (step before): \(R_{\text{rad}}=${n(A.rk)}\,\beta^2(dl)^2=${n(A.rk)}(\beta\,dl)^2\)`,
          r`\(\beta\,dl=\dfrac{2\pi}{\lambda}\cdot\dfrac{\lambda}{${p.N}}=\dfrac{2\pi}{${p.N}}=${n((2 * Math.PI) / p.N)}\) (the \(\lambda\) cancels)`,
          r`\((\beta\,dl)^2=(${n((2 * Math.PI) / p.N)})^2=${n(((2 * Math.PI) / p.N) ** 2)}\)`,
          r`\(R_{\text{rad}}=${n(A.rk)}(${n(((2 * Math.PI) / p.N) ** 2)})=${n(A.R)}\ \Omega\)`],
        therefore: r`\(R_{\text{rad}}=${n(A.R)}\ \Omega\).`,
      }),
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
