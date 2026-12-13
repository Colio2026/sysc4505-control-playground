// ELEC 4503 practice 5.9: the transmitted power a tracking radar needs for a given echo (the full radar equation, one antenna).
import { F, W, n, nt, pick } from '../../../playground/kit.js';
import { C, dB, fromdB, ladderPlot, sci, FAE, FRADAR } from '../links.js';

const r = String.raw;
const FOURPI3 = (4 * Math.PI) ** 3;

function solve(p) {
  const lam = C / p.f, G = fromdB(p.GdB), Ae = (G * lam ** 2) / (4 * Math.PI), sph = 4 * Math.PI * p.r ** 2;
  const Pt = (p.Pr * FOURPI3 * p.r ** 4) / (G ** 2 * lam ** 2 * p.sigma);
  const dens1 = (Pt * G) / sph, Pc = p.sigma * dens1, dens2 = Pc / sph;
  return {
    lam, G, Ae, Pt, sph, dens1, Pc, dens2,
    PtdBW: dB(Pt), eirpdBW: dB(Pt * G), dens1dB: dB(dens1), PcdBW: dB(Pc), dens2dB: dB(dens2), PrdBW: dB(p.Pr),
  };
}

export default {
  id: 'p5_9',
  title: 'Tracking radar',
  source: 'Practice §5 Prob 9',
  tagline: 'The whole radar equation: out to the target over one sphere, back over another, caught by the same antenna.',
  params: {
    pdfLabel: 'Practice numbers',
    pdf: { f: 6e9, GdB: 40, sigma: 0.8, r: 250, Pr: 2e-6 },
    remix: rng => {
      const p = { f: pick(rng, [3e9, 6e9, 10e9]), GdB: pick(rng, [30, 35, 40]), sigma: pick(rng, [0.5, 0.8, 1, 2]), r: pick(rng, [100, 250, 500, 1000]), Pr: pick(rng, [0.5, 1, 2, 5]) * 1e-6 };
      const Pt = solve(p).Pt;
      return Pt > 0.1 && Pt < 1e6 ? p : null;
    },
  },
  key: { Pt: 77.52 },
  solve,

  problem: p => r`<p>A monostatic radar operating at ${nt(p.f / 1e9, 3)} GHz with an antenna gain of ${p.GdB} dB tracks a target of cross section ${p.sigma} m² at a range of ${nt(p.r, 4)} m.
    Find the minimum transmitted power for a return of ${nt(p.Pr * 1e6, 3)} µW.</p>`,

  intro: r`A tracking radar has to keep enough echo on its target to hold the lock. The trouble is the double trip: the wave spreads over a sphere
    of area \(4\pi r^2\) on the way out, the target re-radiates what its cross section \(\sigma\) catches, and that spreads over another \(4\pi r^2\) on the way back.
    The same antenna transmits (gain \(G\)) and receives (effective area \(A_e=G\lambda^2/4\pi\)), so \(G\) enters twice.
    The radar equation \(P_r=P_tG^2\lambda^2\sigma/\big((4\pi)^3r^4\big)\) turns the required echo into the transmitter power.`,
  insights: {
    lam: (p, A) => r`\(\lambda=${n(A.lam)}\) m. The outbound trip does not care about the wavelength; the return does, because the echo is caught by an aperture whose gain for a given area grows as \(1/\lambda^2\).`,
    g: (p, A) => r`\(G=${sci(A.G)}\). The antenna is used twice, so the radar equation has \(G^2\): ${2 * p.GdB} dB of the budget comes from this one dish.`,
    ae: (p, A) => r`\(A_e=${n(A.Ae)}\) m² is the area that catches the returning density. At ${nt(p.f / 1e9, 3)} GHz a ${p.GdB} dB antenna needs only this much aperture; at a lower frequency the same gain would take a bigger dish.`,
    pt: (p, A) => r`\(P_t=${n(A.Pt)}\) W keeps a ${nt(p.Pr * 1e6, 3)} µW echo at ${nt(p.r, 4)} m. Because of \(r^4\), tracking the target twice as far away takes 16 times the power (12 dB); that is why tracking radars use high-gain antennas rather than bigger transmitters.`,
  },

  steps: [
    {
      id: 'lam', title: 'Wavelength',
      do: r`Find the wavelength.`,
      formula: { sheet: 'c.lambda', near: ['c.eta', 'c.db', 'friis.pr'] },
      fields: [F('lam', r`\(\lambda\)`, (p, A) => A.lam, { unit: 'm' })],
      hints: [p => r`\(\lambda=v/f\), and in free space \(v=c=3\times10^8\) m/s; \(f=${nt(p.f / 1e9, 3)}\times10^9\) Hz.`],
      working: (p, A) => W({
        given: r`\(f=${nt(p.f / 1e9, 3)}\) GHz, free space`,
        need: r`\(\lambda\)`,
        formulas: [r`\(\lambda=v/f\ \ (\text{free space: }v=c)\) (sheet §1)`, r`\(c=3\times10^{8}\) m/s (sheet §1)`],
        work: [r`free space, so \(v=c=3\times10^8\) m/s`, r`\(\lambda=\dfrac{c}{f}=\dfrac{3\times10^8}{${nt(p.f / 1e9, 3)}\times10^9}=${n(A.lam)}\) m`],
        therefore: r`\(\lambda=${n(A.lam)}\) m.`,
      }),
    },
    {
      id: 'g', title: 'Gain as a ratio',
      do: p => r`Convert the antenna gain, ${p.GdB} dB, to a power ratio.`,
      formula: { sheet: 'c.db', near: ['c.dbm', 'c.s11', 'tl.loss'] },
      fields: [F('G', r`\(G\)`, (p, A) => A.G)],
      mistakes: [{ when: (v, p) => Math.abs(v.G - 10 ** (p.GdB / 20)) < 0.02 * 10 ** (p.GdB / 20), say: r`Gain is a power ratio: \(G=10^{G_{\text{dB}}/10}\), not \(/20\).` }],
      hints: [p => r`Use the decibel line the other way, from \(G_{\text{dB}}=${p.GdB}\) to \(G\).`],
      working: (p, A) => W({
        given: r`\(G=${p.GdB}\) dB`,
        need: r`\(G\) as a power ratio`,
        formulas: r`\(G_{\text{dB}}=10\log_{10}G\ \text{ so }\ G=10^{G_{\text{dB}}/10}\) (sheet §1)`,
        work: r`\(G=10^{${p.GdB}/10}=10^{${n(p.GdB / 10)}}=${sci(A.G)}\)`,
        therefore: r`\(G=${sci(A.G)}\).`,
      }),
    },
    {
      id: 'ae', title: 'Effective area',
      do: r`Find the effective area of the antenna when it receives the echo.`,
      formula: FAE(),
      fields: [F('Ae', r`\(A_e\)`, (p, A) => A.Ae, { unit: 'm²' })],
      mistakes: [
        { when: (v, p, A) => Math.abs(v.Ae - A.Ae * 4 * Math.PI) < 0.02 * A.Ae * 4 * Math.PI, say: r`Divide by \(4\pi\): \(A_e=G\lambda^2/4\pi\).` },
        { when: (v, p, A) => Math.abs(v.Ae - A.Ae / A.lam) < 0.02 * A.Ae / A.lam, say: r`Square the wavelength.` },
      ],
      hints: [r`Effective-area line with your \(G\) (as a ratio) and \(\lambda\).`],
      working: (p, A) => W({
        given: r`\(G=${sci(A.G)}\), \(\lambda=${n(A.lam)}\) m`,
        need: r`\(A_e\)`,
        formulas: r`\(A_e=\dfrac{G\lambda^2}{4\pi}\) (sheet §6)`,
        work: [r`\(\lambda^2=(${n(A.lam)})^2=${sci(A.lam ** 2)}\) m²`, r`\(A_e=\dfrac{(${sci(A.G)})(${sci(A.lam ** 2)})}{4\pi}=${n(A.Ae)}\) m²`],
        therefore: r`\(A_e=${n(A.Ae)}\) m².`,
      }),
      draws: 'The echo density the antenna needs is on the ladder.', pulse: ['ladder'],
    },
    {
      id: 'pt', title: 'Minimum transmitted power',
      do: p => r`Find the minimum transmitted power for a ${nt(p.Pr * 1e6, 3)} µW return.`,
      formula: FRADAR(),
      fields: [F('Pt', r`\(P_t\)`, (p, A) => A.Pt, { unit: 'W' })],
      mistakes: [
        { when: (v, p, A) => Math.abs(v.Pt - A.Pt / p.r ** 2) < 0.02 * A.Pt / p.r ** 2, say: r`The wave spreads over a sphere twice, out and back: \(r^4\), not \(r^2\).` },
        { when: (v, p, A) => Math.abs(v.Pt - A.Pt * A.G) < 0.02 * A.Pt * A.G, say: r`One antenna transmits and receives, so the gain is squared: \(G^2\), with \(G=10^{G_{\text{dB}}/10}\).` },
        { when: (v, p, A) => Math.abs(v.Pt - A.Pt / (4 * Math.PI)) < 0.02 * A.Pt / (4 * Math.PI), say: r`The radar equation has \((4\pi)^3\): one \(4\pi\) for each sphere and one from \(A_e=G\lambda^2/4\pi\).` },
      ],
      hints: [
        r`One antenna transmits and receives: solve the monostatic radar line for \(P_t\).`,
        (p, A) => r`Put in \(P_r=${sci(p.Pr)}\) W, \(r=${nt(p.r, 4)}\) m, \(G=${sci(A.G)}\), \(\lambda=${n(A.lam)}\) m, \(\sigma=${p.sigma}\) m².`,
      ],
      working: (p, A) => W({
        given: r`\(P_r=${nt(p.Pr * 1e6, 3)}\) µW, \(G=${sci(A.G)}\), \(\lambda=${n(A.lam)}\) m, \(\sigma=${p.sigma}\) m², \(r=${nt(p.r, 4)}\) m`,
        need: r`the minimum \(P_t\)`,
        formulas: r`\(\dfrac{P_r}{P_t}=\dfrac{G_t^2\lambda^2\sigma}{(4\pi)^3r^4}\) (sheet §6)`,
        work: [
          r`one antenna: \(G_t=G\)`,
          r`multiply both sides by \(\dfrac{P_t(4\pi)^3r^4}{G^2\lambda^2\sigma}\): \(P_t=\dfrac{P_r(4\pi)^3r^4}{G^2\lambda^2\sigma}\)`,
          r`\((4\pi)^3r^4=${n(FOURPI3)}\times(${nt(p.r, 4)})^4=${sci(FOURPI3 * p.r ** 4)}\) m⁴`,
          r`\(G^2\lambda^2\sigma=(${sci(A.G)})^2(${n(A.lam)})^2(${p.sigma})=${sci(A.G ** 2 * A.lam ** 2 * p.sigma)}\) m⁴`,
          r`\(P_t=\dfrac{(${sci(p.Pr)})(${sci(FOURPI3 * p.r ** 4)})}{${sci(A.G ** 2 * A.lam ** 2 * p.sigma)}}=${n(A.Pt)}\) W`,
        ],
        therefore: r`the radar needs at least \(P_t=${n(A.Pt)}\) W.`,
      }),
      draws: 'The ladder reaches the transmitter.', pulse: ['ladder'],
    },
  ],

  plots: [
    {
      id: 'ladder', title: 'Out to the target and back, in dB (re 1 W, or 1 W/m² for the densities)', h: 320, hover: 'xy', measure: true,
      legend: [['--a', 'level'], ['--c', 'gain'], ['--bad', 'loss']],
      draw(cv, { A, done }) {
        return ladderPlot(cv, [
          { label: 'Pt', db: A.PtdBW, on: done('pt') },
          { label: '+G', db: A.eirpdBW, on: done('pt') },
          { label: '÷4πr²', db: A.dens1dB, on: done('pt') },
          { label: '×σ = Pc', db: A.PcdBW, on: done('pt') },
          { label: '÷4πr²', db: A.dens2dB, on: done('ae') },
          { label: '×Ae = Pr', db: A.PrdBW, on: true },
        ], { yl: 'dB' });
      },
    },
  ],

  controls: [{ id: 'r', label: 'range (m)', min: 50, max: 1000, step: 10, init: p => p.r }],
  readout: ({ p, v, fin }) => {
    if (!fin) return 'The slider unlocks at the end.';
    const A = solve({ ...p, r: v.r });
    return `r = ${nt(v.r, 4)} m   Pt = ${nt(A.Pt, 4)} W\n(twice as far: 16 times the power)`;
  },
  controlsNote: 'Slide the range: the transmitter power needed for the same echo grows as r⁴.',

  remember: [
    r`Radar equation, one antenna: \(P_r=\dfrac{P_tG^2\lambda^2\sigma}{(4\pi)^3r^4}\), or \(P_r=\dfrac{P_tG}{4\pi r^2}\,\sigma\,\dfrac{1}{4\pi r^2}\,A_e\).`,
    r`\(A_e=G\lambda^2/4\pi\). Twice the range: 12 dB more power.`,
  ],
};
