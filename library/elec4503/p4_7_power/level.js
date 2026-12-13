// ELEC 4503 practice 4.7: average radiated power from a far field E = E0 sin^2(theta) / r.
// Daily numbers: Finals Daily Problems, ELEC 4503 Day 9 (adds H, the directivity and a Friis link).
import { F, W, Choice, n, nt, pick, rf, css } from '../../../playground/kit.js';
import { patternPlot } from '../common.js';
import { FU, FH, FD, areaPlot } from '../radiation.js';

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
      formula: [{ sheet: 'rad.pave', near: ['rad.h', 'rad.prad', 'tl.power'] }, FU()],
      derivation: r`The time-average Poynting vector of a far field is \(|E|^2/(2\eta)\) W/m², pointing outward. Times \(r^2\) it is power per steradian, the same at every distance.`,
      fields: [F('umax', r`\(U_{\max}\)`, (p, A) => A.umax, { unit: 'W/sr' })],
      mistakes: [{ when: (v, p, A) => Math.abs(v.umax - 2 * A.umax) < 0.02 * A.umax, say: r`Time-average power has a \(\tfrac12\): \(|E_s|^2/(2\eta)\).` }],
      hints: [r`Put \(|E_s|\) into \(\mathcal{P}_{\text{ave}}=|E_s|^2/(2\eta)\), then multiply by \(r^2\) for \(U\).`],
      working: (p, A) => W({
        given: r`\(\mathbf E=\dfrac{${p.E0}\sin^2\theta}{r}\hat{\mathbf a}_\theta\) V/m, \(\eta=120\pi\ \Omega\)`,
        need: r`\(U_{\max}\) in \(U=U_{\max}\sin^4\theta\)`,
        formulas: [r`\(\mathcal{P}_{\text{ave}}=\dfrac{|E_s|^2}{2\eta}\) (sheet §4)`, r`\(U=r^2\mathcal{P}_{\text{ave}}\) (sheet §4)`],
        work: [r`\(|E_s|^2=\left(\dfrac{${p.E0}\sin^2\theta}{r}\right)^2=\dfrac{${p.E0 * p.E0}\sin^4\theta}{r^2}\)`,
          r`\(\mathcal{P}_{\text{ave}}=\dfrac{${p.E0 * p.E0}\sin^4\theta}{2(120\pi)\,r^2}=\dfrac{${n(A.umax)}\sin^4\theta}{r^2}\) W/m²`,
          r`\(U=r^2\mathcal{P}_{\text{ave}}=r^2\cdot\dfrac{${n(A.umax)}\sin^4\theta}{r^2}=${n(A.umax)}\sin^4\theta\) W/sr`,
          r`the \(r^2\) cancels, so no value of \(r\) is needed (\(U\) is the same at every distance)`],
        therefore: r`\(U_{\max}=${n(A.umax)}\) W/sr.`,
      }),
      draws: 'The pattern is drawn.', pulse: ['cut'],
    },
    {
      id: 'h', title: 'The magnetic field', when: p => !!p.more,
      do: r`Find the amplitude coefficient of \(\mathbf{H}\) (\(H=H_0\sin^2\theta/r\)) and its direction.`,
      formula: FH(),
      fields: [F('H0', r`\(H_0\)`, (p, A) => A.H0, { unit: 'A' }), Choice('hdir', 'direction', ['a_φ', 'a_θ', 'a_r'], () => 0)],
      hints: [r`Use \(\mathbf{H}_s=\hat{\mathbf{a}}_r\times\mathbf{E}_s/\eta\): divide by \(\eta\), and work out \(\hat{\mathbf{a}}_r\times\hat{\mathbf{a}}_\theta\).`],
      working: (p, A) => W({
        given: r`\(\mathbf E=\dfrac{${p.E0}\sin^2\theta}{r}\hat{\mathbf a}_\theta\) V/m, \(\eta=120\pi\ \Omega\)`,
        need: r`\(H_0\) in \(H=H_0\sin^2\theta/r\), and the direction of \(\mathbf H\)`,
        formulas: r`\(\mathbf{H}_s=\hat{\mathbf{a}}_r\times\mathbf{E}_s/\eta\) (so \(E_\theta=\eta H_\phi\)) (sheet §4)`,
        work: [r`\(\mathbf{H}_s=\dfrac{1}{120\pi}\cdot\dfrac{${p.E0}\sin^2\theta}{r}\,(\hat{\mathbf a}_r\times\hat{\mathbf a}_\theta)\)`,
          r`\(\hat{\mathbf a}_r\times\hat{\mathbf a}_\theta=\hat{\mathbf a}_\phi\) (right-handed \(r,\theta,\phi\))`,
          r`\(H_0=\dfrac{${p.E0}}{120\pi}=\dfrac{${p.E0}}{${n(120 * Math.PI)}}=${n(A.H0)}\) A`],
        therefore: r`\(\mathbf H=\dfrac{${n(A.H0)}\sin^2\theta}{r}\hat{\mathbf a}_\phi\) A/m.`,
      }),
    },
    {
      id: 'int', title: 'The θ integral',
      do: r`Set up \(P_{\text{rad}}\) for this antenna and evaluate its \(\theta\) integral.`,
      formula: { sheet: 'rad.prad', near: ['rad.u', 'rad.rrad', 'c.domega'] },
      fields: [F('int', r`\(\theta\) integral`, (p, A) => A.int)],
      mistakes: [{ when: v => Math.abs(v.int - (3 * Math.PI) / 8) < 0.01, say: r`That is \(\int\sin^4\). The \(\sin\theta\,d\theta\) in \(P_{\text{rad}}\) adds one more \(\sin\theta\): \(\sin^5\).` }],
      hints: [r`In \(P_{\text{rad}}\), \(\mathcal{P}_{\text{ave}}r^2\) is \(U\). Multiply \(U\)'s \(\theta\) part by the \(\sin\theta\) already in the integral, then write the odd powers of \(\sin\) as \((1-\cos^2\theta)\cdots\sin\theta\) and put \(u=\cos\theta\).`],
      working: (p, A) => W({
        given: r`\(U=${n(A.umax)}\sin^4\theta\) W/sr (step 1), no \(\phi\) in it`,
        need: r`the \(\theta\) integral in \(P_{\text{rad}}\)`,
        formulas: [r`\(P_{\text{rad}}=\displaystyle\int_0^{2\pi}\!\!\int_0^{\pi}\mathcal{P}_{\text{ave}}\,r^2\sin\theta\,d\theta\,d\phi\) (sheet §4)`, r`\(U=r^2\mathcal{P}_{\text{ave}}\) (sheet §4)`],
        work: [r`\(\mathcal{P}_{\text{ave}}r^2=U=U_{\max}\sin^4\theta\), so`,
          r`\(P_{\text{rad}}=\displaystyle\int_0^{2\pi}\!\!\int_0^{\pi}U_{\max}\sin^4\theta\,\sin\theta\,d\theta\,d\phi\)`,
          r`\(=U_{\max}\displaystyle\int_0^{2\pi}d\phi\int_0^{\pi}\sin^5\theta\,d\theta\)`,
          r`so the \(\theta\) integral is \(\displaystyle\int_0^{\pi}\sin^5\theta\,d\theta\)`,
          r`identity \(\sin^2\theta+\cos^2\theta=1\ \Rightarrow\ \sin^2\theta=1-\cos^2\theta\)`,
          r`\(\sin^5\theta=(\sin^2\theta)^2\sin\theta=(1-\cos^2\theta)^2\sin\theta\)`,
          r`\(u=\cos\theta\), \(du=-\sin\theta\,d\theta\); \(\theta=0\to u=1\), \(\theta=\pi\to u=-1\)`,
          r`\(\displaystyle\int_0^{\pi}\sin^5\theta\,d\theta=\int_{1}^{-1}(1-u^2)^2(-du)\)`,
          r`\(=\displaystyle\int_{-1}^{1}(1-2u^2+u^4)\,du=\left[u-\dfrac{2u^3}{3}+\dfrac{u^5}{5}\right]_{-1}^{1}\)`,
          r`\(=\left(1-\dfrac23+\dfrac15\right)-\left(-1+\dfrac23-\dfrac15\right)\)`,
          r`\(=\dfrac{8}{15}+\dfrac{8}{15}=\dfrac{16}{15}\)`],
        therefore: r`the \(\theta\) integral is \(16/15=1.067\).`,
      }),
      draws: 'The integrand is drawn: the shaded area is the integral.', pulse: ['area'],
    },
    {
      id: 'prad', title: 'Radiated power',
      do: r`Find \(P_{\text{rad}}\) in watts.`,
      formula: { sheet: 'rad.prad', near: ['rad.u', 'rad.dmax', 'rad.rrad'] },
      fields: [F('prad', r`\(P_{\text{rad}}\)`, (p, A) => A.prad, { unit: 'W' })],
      mistakes: [{ when: (v, p, A) => Math.abs(v.prad - A.prad / (2 * Math.PI)) < 0.02 * A.prad, say: r`Do the \(\phi\) integral too: nothing depends on \(\phi\), so it is a factor \(2\pi\).` }],
      hints: [r`The \(\phi\) integral has nothing in it but \(d\phi\). Multiply it, \(U_{\max}\) and the \(\theta\) integral.`],
      working: (p, A) => W({
        given: r`\(U_{\max}=${n(A.umax)}\) W/sr; \(\theta\) integral \(=16/15\) (step before)`,
        need: r`\(P_{\text{rad}}\)`,
        formulas: [r`\(P_{\text{rad}}=\displaystyle\int_0^{2\pi}\!\!\int_0^{\pi}\mathcal{P}_{\text{ave}}\,r^2\sin\theta\,d\theta\,d\phi\) (sheet §4)`,
          r`with \(U=r^2\mathcal{P}_{\text{ave}}\): \(\ P_{\text{rad}}=U_{\max}\displaystyle\int_0^{2\pi}d\phi\int_0^{\pi}\sin^5\theta\,d\theta\)`],
        work: [r`\(\displaystyle\int_0^{2\pi}d\phi=2\pi\)`, r`\(P_{\text{rad}}=(${n(A.umax)})(2\pi)\left(\dfrac{16}{15}\right)\)`,
          r`\(=(${n(A.umax)})(${n(2 * Math.PI)})(${n(16 / 15)})=${n(A.prad)}\) W`],
        therefore: r`\(P_{\text{rad}}=${n(A.prad)}\) W.`,
      }),
    },
    {
      id: 'd', title: 'Directivity', when: p => !!p.more,
      do: r`Find the directivity, as a ratio and in dB.`,
      formula: [FD(), { sheet: 'c.db', near: ['c.dbm', 'c.s11', 'friis.lfs'] }],
      fields: [F('D', r`\(D\)`, (p, A) => A.D), F('DdB', r`\(D\)`, (p, A) => A.DdB, { unit: 'dB' })],
      mistakes: [{ when: (v, p, A) => Math.abs(v.DdB - 20 * Math.log10(A.D)) < 0.05, say: r`Directivity is a power ratio: \(10\log_{10}D\).` }],
      hints: [r`\(D_{\max}=4\pi U_{\max}/P_{\text{rad}}\) with your two numbers; a gain in dB is \(10\log_{10}\).`],
      working: (p, A) => W({
        given: r`\(U_{\max}=${n(A.umax)}\) W/sr, \(P_{\text{rad}}=${n(A.prad)}\) W`,
        need: r`\(D\), as a ratio and in dB`,
        formulas: [r`\(D_{\max}=\dfrac{4\pi U_{\max}}{P_{\text{rad}}}\) (sheet §4)`, r`\(G_{\text{dB}}=10\log_{10}G\) (sheet §1)`],
        work: [r`\(D=\dfrac{4\pi(${n(A.umax)})}{${n(A.prad)}}=${n(A.D)}\)`, r`\(10\log_{10}(${n(A.D)})=${n(A.DdB)}\) dB`],
        therefore: r`\(D=${n(A.D)}=${n(A.DdB)}\) dB.`,
      }),
      draws: 'The average intensity is drawn under the pattern.', pulse: ['cut'],
    },
    {
      id: 'friis', title: 'The link', when: p => !!p.more,
      do: r`Two identical lossless antennas (\(G=D\)) face each other. Find the free-space loss and the received power in dBm.`,
      formula: [{ sheet: 'friis.lfs', near: ['friis.ae', 'c.db', 'radar.dens'] }, { sheet: 'friis.pr', near: ['friis.ae', 'radar.dens', 'radar.mono'] }],
      fields: [F('Lfs', r`\(L_{\text{fs}}\)`, (p, A) => A.Lfs ?? 0, { unit: 'dB' }), F('PrdBm', r`\(P_r\)`, (p, A) => A.PrdBm ?? 0, { unit: 'dBm' })],
      mistakes: [{ when: (v, p, A) => Math.abs(v.PrdBm - (A.PrdBm - 30)) < 0.2, say: 'That is dBW. dBm is relative to 1 mW: add 30.' }],
      hints: [r`\(\lambda=c/f\) first. Take \(10\log_{10}\) of the whole Friis equation: each factor becomes a term in dB, and \((\lambda/4\pi r)^2\) becomes minus the free-space loss.`],
      working: (p, A) => W({
        given: r`\(r=${p.R ?? 0}\) m, \(f=${n((p.f ?? 0) / 1e9)}\) GHz, \(P_t=${p.Pt ?? 0}\) W, \(G_t=G_r=D=${n(A.D)}\) (\(${n(A.DdB)}\) dB), lossless and matched`,
        need: r`\(L_{\text{fs}}\) and \(P_r\) in dBm`,
        formulas: [r`\(\lambda=v/f\) (sheet §1)`, r`free-space loss (dB) \(=20\log_{10}(4\pi r/\lambda)\) (sheet §6)`,
          r`\(P_r=P_tG_tG_r\left(\dfrac{\lambda}{4\pi r}\right)^2\) (sheet §6, with the \(\Gamma\) and polarization factors \(=1\))`, r`\(\text{dBm}=10\log_{10}(P/1\ \text{mW})\) (sheet §1)`],
        work: [r`\(\lambda=\dfrac{3\times10^8}{${n((p.f ?? 0) / 1e9)}\times10^9}=${n(A.lam ?? 0)}\) m`, r`\(L_{\text{fs}}=20\log_{10}\dfrac{4\pi(${p.R ?? 0})}{${n(A.lam ?? 1)}}=${n(A.Lfs ?? 0)}\) dB`,
          r`\(10\log_{10}\) of Friis: \(P_r(\text{dBm})=P_t(\text{dBm})+G_{t,\text{dB}}+G_{r,\text{dB}}+20\log_{10}\dfrac{\lambda}{4\pi r}=P_t(\text{dBm})+G_{t,\text{dB}}+G_{r,\text{dB}}-L_{\text{fs}}\)`,
          r`\(P_t=10\log_{10}\dfrac{${p.Pt ?? 0}\ \text{W}}{1\ \text{mW}}=${n(10 * Math.log10((p.Pt ?? 1) / 1e-3))}\) dBm`, r`\(P_r=${n(10 * Math.log10((p.Pt ?? 1) / 1e-3))}+2(${n(A.DdB)})-${n(A.Lfs ?? 0)}=${n(A.PrdBm ?? 0)}\) dBm`],
        therefore: r`\(L_{\text{fs}}=${n(A.Lfs ?? 0)}\) dB and \(P_r=${n(A.PrdBm ?? 0)}\) dBm.`,
      }),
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
