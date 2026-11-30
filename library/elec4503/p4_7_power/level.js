// ELEC 4503 practice 4.7: average radiated power from a far field E = E0 sin^2(theta) / r.
// Daily numbers: Finals Daily Problems, ELEC 4503 Day 9 (adds H, the directivity and a Friis link).
import { F, Choice, n, nt, pick, rf, css } from '../../../playground/kit.js';
import { patternPlot } from '../common.js';
import { FU, FH, FPRAD, FD, areaPlot } from '../radiation.js';

const r = String.raw;
const ETA = rf.ETA0;

function solve(p) {
  const umax = (p.E0 * p.E0) / (2 * ETA), int = 16 / 15, prad = 2 * Math.PI * umax * int, D = (4 * Math.PI * umax) / prad;
  const A = { umax, int, prad, H0: p.E0 / ETA, D, DdB: 10 * Math.log10(D) };
  if (p.more) {
    const lam = 3e8 / p.f, Lfs = 20 * Math.log10((4 * Math.PI * p.R) / lam), Pr = p.Pt * D * D * (lam / (4 * Math.PI * p.R)) ** 2;
    Object.assign(A, { lam, Lfs, Pr, PrdBm: 10 * Math.log10(Pr / 1e-3) });
  }
  return A;
}

export default {
  id: 'p4_7',
  title: 'Average radiated power',
  source: 'Practice §4 Prob 7 · daily numbers: Day 9',
  tagline: 'Given the far field, the radiated power is an integral over a sphere: square the field, divide by 2η, weight by sin θ, integrate.',
  params: {
    pdfLabel: 'Practice numbers',
    pdf: { E0: 10 },
    variants: { daily: { label: 'Daily numbers', p: { E0: 8, more: true, R: 1000, f: 2.4e9, Pt: 1 } } },
    remix: rng => (rng() < 0.5 ? { E0: pick(rng, [2, 4, 5, 6, 12, 20]) }
      : { E0: pick(rng, [2, 4, 5, 6, 12]), more: true, R: pick(rng, [100, 500, 1000, 2000]), f: pick(rng, [0.9e9, 1.8e9, 2.4e9, 5.8e9]), Pt: pick(rng, [0.1, 0.5, 1, 2]) }),
  },
  key: { prad: 0.8889 },
  keys: { daily: { H0: 0.02122, prad: 0.5689, D: 1.875, DdB: 2.73, Lfs: 100.05, PrdBm: -64.6 } },
  solve,

  problem: p => r`<p>The far field of an antenna is \(\mathbf{E}=\dfrac{${p.E0}\sin^2\theta}{r}\,\hat{\mathbf{a}}_\theta\) V/m in free space (\(\eta=120\pi\)).
    ${p.more ? r`Find \(\mathbf{H}\), the time-average radiated power, and the directivity. Two of these antennas (lossless) form a link ${nt(p.R / 1000, 3)} km long at ${nt(p.f / 1e9, 3)} GHz with \(P_t=${p.Pt}\) W: find the free-space loss and the received power in dBm.` : 'Find the time-average power it radiates.'}</p>`,

  intro: r`Every antenna datasheet number, from radiated power to gain to the link budget, comes from the far field by one route: the power density
    \(|E|^2/(2\eta)\) times \(r^2\) is the radiation intensity \(U(\theta,\phi)\) (watts per steradian, independent of distance), and integrating \(U\) over all
    directions gives \(P_{\text{rad}}\). The \(\sin\theta\) in \(d\Omega=\sin\theta\,d\theta\,d\phi\) is the step everybody forgets.`,
  insights: {
    u: (p, A) => r`\(U=${n(A.umax)}\sin^4\theta\) W/sr: no \(r\) left. The pattern squares the field shape, so \(\sin^2\theta\) in \(E\) becomes \(\sin^4\theta\) in power: a narrower beam than a dipole's.`,
    h: (p, A) => r`\(\mathbf{H}=${n(A.H0)}\sin^2\theta/r\ \hat{\mathbf{a}}_\phi\) A/m: in the far field \(E\) and \(H\) are in phase, perpendicular, and in the ratio \(\eta\), like a plane wave.`,
    int: (p, A) => r`\(\int_0^\pi\sin^5\theta\,d\theta=16/15\): one \(\sin\) from \(d\Omega\), four from the pattern. The area under \(U\sin\theta\) is the power per radian of \(\phi\).`,
    prad: (p, A) => r`\(P_{\text{rad}}=${n(A.prad)}\) W. Doubling the field amplitude would quadruple this: power goes as \(|E|^2\).`,
    d: (p, A) => r`\(D=${n(A.D)}\) (${n(A.DdB)} dB): the peak is ${n(A.D)} times the average over the sphere. A short dipole (\(\sin\theta\) field) has 1.5; the extra \(\sin\theta\) here focuses it a bit more.`,
    friis: (p, A) => r`Free-space loss ${n(A.Lfs)} dB, received ${n(A.PrdBm)} dBm. Each antenna's gain wins back ${n(A.DdB)} dB; doubling the distance costs 6 dB.`,
  },

  steps: [
    {
      id: 'u', title: 'Radiation intensity',
      do: r`Write \(U(\theta)=U_{\max}\sin^4\theta\). Find \(U_{\max}\) in W/sr.`,
      formula: FU(),
      derivation: r`The time-average Poynting vector of a far field is \(|E|^2/(2\eta)\) W/m², pointing outward. Times \(r^2\) it is power per steradian, the same at every distance.`,
      fields: [F('umax', r`\(U_{\max}\)`, (p, A) => A.umax, { unit: 'W/sr' })],
      mistakes: [{ when: (v, p, A) => Math.abs(v.umax - 2 * A.umax) < 0.02 * A.umax, say: r`Time-average power has a \(\tfrac12\): \(|E|^2/(2\eta)\).` }],
      hints: [p => r`\(r^2|E|^2=${p.E0 * p.E0}\sin^4\theta\); divide by \(2(120\pi)\).`],
      working: (p, A) => r`\[U=\frac{${p.E0}^2\sin^4\theta}{2(120\pi)}=${n(A.umax)}\sin^4\theta\ \text{W/sr}\]`,
      draws: 'The pattern is drawn.', pulse: ['cut'],
    },
    {
      id: 'h', title: 'The magnetic field', when: p => !!p.more,
      do: r`Find the amplitude coefficient of \(\mathbf{H}\) (\(H=H_0\sin^2\theta/r\)) and its direction.`,
      formula: FH(),
      fields: [F('H0', r`\(H_0\)`, (p, A) => A.H0, { unit: 'A' }), Choice('hdir', 'direction', ['a_φ', 'a_θ', 'a_r'], () => 0)],
      hints: [p => r`\(H_0=${p.E0}/(120\pi)\). \(\hat{\mathbf{a}}_r\times\hat{\mathbf{a}}_\theta=\hat{\mathbf{a}}_\phi\).`],
      working: (p, A) => r`\[\mathbf{H}=\frac{${p.E0}\sin^2\theta}{120\pi\,r}\hat{\mathbf{a}}_\phi=\frac{${n(A.H0)}\sin^2\theta}{r}\hat{\mathbf{a}}_\phi\ \text{A/m}\]`,
    },
    {
      id: 'int', title: 'The θ integral',
      do: r`\(P_{\text{rad}}=2\pi U_{\max}\int_0^\pi\sin^4\theta\,\sin\theta\,d\theta\). Evaluate the integral.`,
      formula: FPRAD(),
      fields: [F('int', r`\(\int_0^\pi\sin^5\theta\,d\theta\)`, (p, A) => A.int)],
      mistakes: [{ when: v => Math.abs(v.int - (3 * Math.PI) / 8) < 0.01, say: r`That is \(\int\sin^4\). The \(d\Omega\) adds one more \(\sin\theta\): \(\sin^5\).` }],
      hints: [r`\(\sin^5\theta=(1-\cos^2\theta)^2\sin\theta\); put \(u=\cos\theta\): \(\int_{-1}^{1}(1-u^2)^2du\).`],
      working: () => r`\[\int_{-1}^{1}(1-2u^2+u^4)\,du=2-\frac43+\frac25=\frac{16}{15}\]`,
      draws: 'The integrand is drawn: the shaded area is the integral.', pulse: ['area'],
    },
    {
      id: 'prad', title: 'Radiated power',
      do: r`Find \(P_{\text{rad}}\) in watts.`,
      formula: FPRAD(),
      fields: [F('prad', r`\(P_{\text{rad}}\)`, (p, A) => A.prad, { unit: 'W' })],
      mistakes: [{ when: (v, p, A) => Math.abs(v.prad - A.prad / (2 * Math.PI)) < 0.02 * A.prad, say: r`Do the \(\phi\) integral too: nothing depends on \(\phi\), so it is a factor \(2\pi\).` }],
      hints: [(p, A) => r`\(2\pi\times${n(A.umax)}\times\frac{16}{15}\).`],
      working: (p, A) => r`\[P_{\text{rad}}=2\pi(${n(A.umax)})\left(\frac{16}{15}\right)=${n(A.prad)}\ \text{W}\]`,
    },
    {
      id: 'd', title: 'Directivity', when: p => !!p.more,
      do: r`Find the directivity, as a ratio and in dB.`,
      formula: FD(),
      fields: [F('D', r`\(D\)`, (p, A) => A.D), F('DdB', r`\(D\)`, (p, A) => A.DdB, { unit: 'dB' })],
      mistakes: [{ when: (v, p, A) => Math.abs(v.DdB - 20 * Math.log10(A.D)) < 0.05, say: r`Directivity is a power ratio: \(10\log_{10}D\).` }],
      hints: [(p, A) => r`\(D=4\pi(${n(A.umax)})/${n(A.prad)}\).`],
      working: (p, A) => r`\[D=\frac{4\pi(${n(A.umax)})}{${n(A.prad)}}=${n(A.D)}=${n(A.DdB)}\ \text{dB}\]`,
      draws: 'The average intensity is drawn under the pattern.', pulse: ['cut'],
    },
    {
      id: 'friis', title: 'The link', when: p => !!p.more,
      do: r`Two identical lossless antennas (\(G=D\)) face each other. Find the free-space loss and the received power in dBm.`,
      formula: { sheet: 'friis.pr', near: ['friis.g', 'c.db', 'c.lambda'] },
      fields: [F('Lfs', r`\(L_{\text{fs}}\)`, (p, A) => A.Lfs ?? 0, { unit: 'dB' }), F('PrdBm', r`\(P_r\)`, (p, A) => A.PrdBm ?? 0, { unit: 'dBm' })],
      mistakes: [{ when: (v, p, A) => Math.abs(v.PrdBm - (A.PrdBm - 30)) < 0.2, say: 'That is dBW. dBm is relative to 1 mW: add 30.' }],
      hints: [(p, A) => r`\(\lambda=${n(A.lam ?? 0)}\) m. \(P_r(\text{dBm})=10\log_{10}(P_t/1\,\text{mW})+2(${n(A.DdB)})-L_{\text{fs}}\).`],
      working: (p, A) => r`\[L_{\text{fs}}=20\log_{10}\frac{4\pi(${p.R ?? 0})}{${n(A.lam ?? 1)}}=${n(A.Lfs ?? 0)}\ \text{dB},\qquad P_r=${n(10 * Math.log10((p.Pt ?? 1) / 1e-3))}+2(${n(A.DdB)})-${n(A.Lfs ?? 0)}=${n(A.PrdBm ?? 0)}\ \text{dBm}\]`,
    },
  ],

  plots: [
    {
      id: 'cut', title: 'Pattern: |E| (solid) and U (dashed) against θ', h: 360, hover: 'polar', measure: true,
      legend: [['--a', '|E| ∝ sin²θ'], ['--d', 'U ∝ sin⁴θ'], ['--locus', 'U_ave (isotropic, same power)']],
      draw(cv, { A, done }) {
        if (!done('u')) return patternPlot(cv, [], { note: 'Find U to draw the pattern.' });
        const curves = [{ r: th => Math.sin(th) ** 2 }, { r: th => Math.sin(th) ** 4, col: css('--d'), dash: [5, 3] }];
        if (done('d')) curves.push({ r: () => 1 / A.D, col: css('--locus'), wd: 1.6 });
        return patternPlot(cv, curves);
      },
    },
    {
      id: 'area', title: 'U(θ) sin θ / U_max: the area is the θ integral', h: 220, hover: 'xy',
      legend: [['--a', 'sin⁵θ'], ['--c', 'area = 16/15']],
      draw(cv, { done }) {
        const g = d => Math.sin((d * Math.PI) / 180) ** 5;
        return done('int') ? areaPlot(cv, g, { label: 'area = 16/15 = 1.067' }) : areaPlot(cv, g, { note: 'Set up the integral to see its area.' });
      },
    },
  ],

  readout: ({ A, fin }) => (fin ? `U_max = ${nt(A.umax, 4)} W/sr   P_rad = ${nt(A.prad, 4)} W   U_ave = ${nt(A.prad / (4 * Math.PI), 4)} W/sr\nD = U_max/U_ave = ${nt(A.D, 4)} (${nt(A.DdB, 3)} dB)` : 'Finish the level for the summary.'),

  remember: [
    r`\(U=r^2|E|^2/(2\eta)\) W/sr; \(P_{\text{rad}}=\int_0^{2\pi}\!\int_0^\pi U\sin\theta\,d\theta\,d\phi\).`,
    r`\(\int_0^\pi\sin^3=4/3\), \(\int_0^\pi\sin^5=16/15\) (substitute \(u=\cos\theta\)).`,
    r`\(D=4\pi U_{\max}/P_{\text{rad}}\); Friis: \(P_r=P_tG_tG_r(\lambda/4\pi r)^2\).`,
  ],
};
