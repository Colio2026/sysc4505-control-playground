// ELEC 4503 practice 5.1: the maximum range of a radar from its dish size, power and receiver threshold, then the density at half that range.
import { F, W, n, nt, pick } from '../../../playground/kit.js';
import { C, NMI, dB, ladderPlot, rangePlot, sci, FAE, FRADAR, FDENS } from '../links.js';

const r = String.raw;
const FOURPI3 = (4 * Math.PI) ** 3;

function solve(p) {
  const Aphys = Math.PI * p.a ** 2, Ae = p.eff * Aphys, lam = C / p.f, G = (4 * Math.PI * Ae) / lam ** 2;
  const num = p.Pt * G ** 2 * lam ** 2 * p.sigma, den = FOURPI3 * p.Pmin, R4 = num / den, Rmax = R4 ** 0.25;
  const sph = R => 4 * Math.PI * R ** 2;
  const dens = (p.Pt * G) / sph(Rmax / 2), densR = (p.Pt * G) / sph(Rmax), Pc = p.sigma * densR, back = Pc / sph(Rmax);
  return {
    Aphys, Ae, lam, G, GdB: dB(G), num, den, R4, Rmax, Rnmi: Rmax / NMI, dens,
    PtdBW: dB(p.Pt), eirpdBW: dB(p.Pt * G), densRdB: dB(densR), PcdBW: dB(Pc), backdB: dB(back), PmindBW: dB(p.Pmin),
  };
}
const prOf = (p, A) => R => (p.Pt * A.G ** 2 * A.lam ** 2 * p.sigma) / (FOURPI3 * R ** 4);

export default {
  id: 'p5_1',
  title: 'C-band radar range',
  source: 'Practice §5 Prob 1',
  tagline: 'How far a radar sees: the echo falls as 1/r⁴ until it sinks to the smallest power the receiver can detect.',
  params: {
    pdfLabel: 'Practice numbers',
    pdf: { a: 1.8, Pt: 60e3, f: 6e9, Pmin: 0.26e-3, sigma: 5, eff: 0.7 },
    remix: rng => ({
      a: pick(rng, [0.5, 1, 1.5, 1.8, 2.5]), Pt: pick(rng, [20, 60, 100, 250]) * 1e3, f: pick(rng, [3e9, 6e9, 10e9]),
      Pmin: pick(rng, [0.1, 0.26, 0.5, 1]) * 1e-3, sigma: pick(rng, [1, 2, 5, 10]), eff: pick(rng, [0.55, 0.6, 0.65, 0.7, 0.75]),
    }),
  },
  key: { Ae: 7.125, G: 35810, GdB: 45.54, Rmax: 1168.5, Rnmi: 0.631, dens: 500.9 },
  solve,

  problem: p => r`<p>A C-band radar with an antenna ${nt(p.a, 3)} m in radius transmits ${nt(p.Pt / 1000, 4)} kW at ${nt(p.f / 1e6, 5)} MHz.
    If the minimum detectable power is ${nt(p.Pmin * 1000, 3)} mW and the target cross section is ${p.sigma} m², find the maximum range in nautical miles
    and the signal power density at half this range. Assume unity efficiency and that the effective area of the antenna is ${nt(p.eff * 100, 3)}% of its actual area.
    (1 nautical mile = 1852 m.)</p>`,

  intro: r`A radar's range is set by its weakest link: the echo. The power sent out spreads over a sphere, the target re-radiates what its cross section catches,
    and that spreads over a second sphere on the way back, so the echo falls as \(1/r^4\). The range ends where the echo drops to the receiver's minimum detectable power.
    The designer's levers are the dish (its effective area sets the gain, and the gain counts twice), the transmitter power and the receiver sensitivity,
    and the fourth root in \(R_{\max}\) makes all of them expensive.`,
  insights: {
    ae: (p, A) => r`\(A_e=${n(A.Ae)}\) m² of the dish's ${n(A.Aphys)} m² actually collects: the rest is lost to uneven illumination of the dish and spillover past its rim.`,
    lam: (p, A) => r`\(\lambda=${n(A.lam)}\) m: the dish is \(${n(2 * p.a / A.lam)}\) wavelengths across, which is what makes it so directive.`,
    g: (p, A) => r`\(G=${sci(A.G)}\): with unity efficiency the gain is the directivity, \(4\pi A_e/\lambda^2\). The same dish at a higher frequency would have more gain.`,
    gdb: (p, A) => r`\(${n(A.GdB)}\) dB, and since the dish transmits and receives it counts twice in the radar equation: ${nt(2 * A.GdB, 4)} dB.`,
    rmax: (p, A) => r`\(R_{\max}=${n(A.Rmax)}\) m. Short for ${nt(p.Pt / 1000, 4)} kW, because a ${nt(p.Pmin * 1000, 3)} mW threshold is very insensitive. Because of the fourth root, doubling the range takes 16 times the power or a receiver 16 times more sensitive (12 dB).`,
    nmi: (p, A) => r`\(${n(A.Rnmi)}\) nmi. Radar and navigation work in nautical miles (1852 m, one minute of latitude), not statute miles.`,
    dens: (p, A) => r`\(\mathcal{P}=${n(A.dens)}\) W/m² at ${nt(A.Rmax / 2, 4)} m: four times the density at \(R_{\max}\), since it falls as \(1/r^2\) one way. That is far above typical public exposure limits (of order 10 W/m² at microwave frequencies), which is why high-power radar beams are kept clear of people.`,
  },

  steps: [
    {
      id: 'ae', title: 'Effective area',
      do: r`Find the effective area of the antenna.`,
      formula: FAE(),
      fields: [F('Ae', r`\(A_e\)`, (p, A) => A.Ae, { unit: 'm²' })],
      mistakes: [
        { when: (v, p, A) => Math.abs(v.Ae - A.Aphys) < 0.02 * A.Aphys, say: (v, p) => `That is the physical area. The effective area is ${nt(p.eff * 100, 3)}% of it.` },
        { when: (v, p, A) => Math.abs(v.Ae - 4 * A.Ae) < 0.08 * A.Ae, say: 'The antenna is given by its radius, not its diameter.' },
        { when: (v, p, A) => Math.abs(v.Ae - 4 * A.Aphys) < 0.08 * A.Aphys, say: 'Use the radius (not the diameter), and take the stated fraction of the physical area.' },
      ],
      hints: [p => r`The \(A_e\) of the sheet's effective-area line is what this problem gives as ${nt(p.eff * 100, 3)}% of the actual area: the actual area of a dish of radius \(a=${nt(p.a, 3)}\) m is \(\pi a^2\).`],
      working: (p, A) => W({
        given: r`radius \(a=${nt(p.a, 3)}\) m; \(A_e\) is ${nt(p.eff * 100, 3)}% of the actual area`,
        need: r`\(A_e\)`,
        formulas: r`\(A_e=\dfrac{G\lambda^2}{4\pi}\) (sheet §6): \(A_e\) is the area the antenna collects with`,
        work: [r`\(G\) is not known yet, so \(A_e\) comes from the stated fraction of the actual area`,
          r`actual area of the circular dish: \(\pi a^2=\pi(${nt(p.a, 3)})^2=${n(A.Aphys)}\) m²`,
          r`\(A_e=${p.eff}\times\pi a^2=(${p.eff})(${n(A.Aphys)})=${n(A.Ae)}\) m²`,
          r`this \(A_e\) goes into \(A_e=G\lambda^2/4\pi\) to give the gain`],
        therefore: r`\(A_e=${n(A.Ae)}\) m².`,
      }),
      draws: 'The echo density the receiver needs is on the ladder.', pulse: ['ladder'],
    },
    {
      id: 'lam', title: 'Wavelength',
      do: r`Find the wavelength.`,
      formula: { sheet: 'c.lambda', near: ['c.eta', 'c.db', 'friis.pr'] },
      fields: [F('lam', r`\(\lambda\)`, (p, A) => A.lam, { unit: 'm' })],
      hints: [p => r`\(\lambda=v/f\), and in free space \(v=c=3\times10^8\) m/s; \(f=${nt(p.f / 1e6, 5)}\times10^6\) Hz.`],
      working: (p, A) => W({
        given: r`\(f=${nt(p.f / 1e6, 5)}\) MHz, free space`,
        need: r`\(\lambda\)`,
        formulas: [r`\(\lambda=v/f\ \ (\text{free space: }v=c)\) (sheet §1)`, r`\(c=3\times10^{8}\) m/s (sheet §1)`],
        work: [r`free space, so \(v=c=3\times10^8\) m/s`, r`\(\lambda=\dfrac{c}{f}=\dfrac{3\times10^8}{${sci(p.f)}}=${n(A.lam)}\) m`],
        therefore: r`\(\lambda=${n(A.lam)}\) m.`,
      }),
    },
    {
      id: 'g', title: 'Gain',
      do: r`Find the gain of the antenna as a power ratio.`,
      formula: FAE(),
      fields: [F('G', r`\(G\)`, (p, A) => A.G)],
      mistakes: [
        { when: (v, p, A) => Math.abs(v.G - A.G / p.eff) < 0.02 * A.G / p.eff, say: 'Use the effective area, not the physical area.' },
        { when: (v, p, A) => Math.abs(v.G - A.G / (4 * Math.PI)) < 0.02 * A.G / (4 * Math.PI), say: r`Multiply by \(4\pi\): \(G=4\pi A_e/\lambda^2\).` },
        { when: (v, p, A) => Math.abs(v.G - A.G * A.lam) < 0.02 * A.G * A.lam, say: 'Square the wavelength.' },
      ],
      hints: [r`Solve the effective-area line for \(G\), then put in your \(A_e\) and \(\lambda\).`],
      working: (p, A) => W({
        given: r`\(A_e=${n(A.Ae)}\) m², \(\lambda=${n(A.lam)}\) m, unity efficiency (\(G=D\))`,
        need: r`\(G\)`,
        formulas: r`\(A_e=\dfrac{G\lambda^2}{4\pi}\) (sheet §6)`,
        work: [r`multiply both sides by \(\dfrac{4\pi}{\lambda^2}\): \(G=\dfrac{4\pi A_e}{\lambda^2}\)`,
          r`\(4\pi A_e=4\pi(${n(A.Ae)})=${n(4 * Math.PI * A.Ae)}\) m²`,
          r`\(\lambda^2=(${n(A.lam)})^2=${sci(A.lam ** 2)}\) m²`,
          r`\(G=\dfrac{${n(4 * Math.PI * A.Ae)}}{${sci(A.lam ** 2)}}=${sci(A.G)}\)`],
        therefore: r`\(G=${sci(A.G)}\).`,
      }),
      draws: 'The received power can now be drawn against range.', pulse: ['range'],
    },
    {
      id: 'gdb', title: 'Gain in dB',
      do: r`Express the gain in dB.`,
      formula: { sheet: 'c.db', near: ['c.dbm', 'c.s11', 'tl.loss'] },
      fields: [F('GdB', r`\(G\)`, (p, A) => A.GdB, { unit: 'dB' })],
      mistakes: [{ when: (v, p, A) => Math.abs(v.GdB - 2 * A.GdB) < 0.02 * A.GdB, say: r`Gain is a power ratio: \(10\log_{10}G\), not \(20\log_{10}\).` }],
      hints: [(p, A) => r`\(G_{\text{dB}}=10\log_{10}G\) with \(G=${sci(A.G)}\).`],
      working: (p, A) => W({
        given: r`\(G=${sci(A.G)}\)`,
        need: r`\(G\) in dB`,
        formulas: r`\(G_{\text{dB}}=10\log_{10}G\) (sheet §1)`,
        work: [r`\(\log_{10}(${sci(A.G)})=${n(Math.log10(A.G))}\)`, r`\(G_{\text{dB}}=10\times${n(Math.log10(A.G))}=${n(A.GdB)}\) dB`],
        therefore: r`\(G=${n(A.GdB)}\) dB.`,
      }),
      draws: 'The EIRP is on the ladder.', pulse: ['ladder'],
    },
    {
      id: 'rmax', title: 'Maximum range',
      do: r`Find the maximum range in metres.`,
      formula: FRADAR(),
      fields: [F('Rmax', r`\(R_{\max}\)`, (p, A) => A.Rmax, { unit: 'm' })],
      mistakes: [
        { when: (v, p, A) => Math.abs(v.Rmax - A.Rmax ** 2) < 0.03 * A.Rmax ** 2, say: r`The echo falls as \(r^4\): take the fourth root, not the square root.` },
        { when: (v, p, A) => Math.abs(v.Rmax - A.R4) < 0.03 * A.R4, say: r`That is \(R_{\max}^4\). Take the fourth root.` },
        { when: (v, p, A) => Math.abs(v.Rmax - A.Rmax * 1e-3 ** 0.25) < 0.02 * A.Rmax * 1e-3 ** 0.25, say: (v, p) => `Put the threshold in watts: ${nt(p.Pmin * 1000, 3)} mW = ${nt(p.Pmin * 1000, 3)} × 10⁻³ W.` },
        { when: (v, p, A) => Math.abs(v.Rmax - A.Rmax / A.G ** 0.25) < 0.02 * A.Rmax / A.G ** 0.25, say: r`The one antenna transmits and receives: the radar equation has \(G^2\).` },
      ],
      hints: [
        r`One antenna transmits and receives: use the monostatic radar line. The farthest range is where \(P_r\) has fallen to \(P_{\min}\); solve for \(r\).`,
        (p, A) => r`Put in \(P_t=${sci(p.Pt)}\) W, \(G=${sci(A.G)}\), \(\lambda=${n(A.lam)}\) m, \(\sigma=${p.sigma}\) m², \(P_{\min}=${sci(p.Pmin)}\) W (watts, not mW).`,
      ],
      working: (p, A) => W({
        given: r`\(P_t=${nt(p.Pt / 1000, 4)}\) kW, \(G=${sci(A.G)}\), \(\lambda=${n(A.lam)}\) m, \(\sigma=${p.sigma}\) m², \(P_{\min}=${nt(p.Pmin * 1000, 3)}\) mW`,
        need: r`\(R_{\max}\), where the echo equals \(P_{\min}\)`,
        formulas: r`\(\dfrac{P_r}{P_t}=\dfrac{G_t^2\lambda^2\sigma}{(4\pi)^3r^4}\) (sheet §6)`,
        work: [
          r`at the farthest range the echo has just fallen to the threshold: \(P_r=P_{\min}\), \(r=R_{\max}\), \(G_t=G\)`,
          r`\(\dfrac{P_{\min}}{P_t}=\dfrac{G^2\lambda^2\sigma}{(4\pi)^3R_{\max}^4}\)`,
          r`multiply both sides by \(\dfrac{P_tR_{\max}^4}{P_{\min}}\): \(R_{\max}^4=\dfrac{P_tG^2\lambda^2\sigma}{(4\pi)^3P_{\min}}\)`,
          r`\(P_tG^2\lambda^2\sigma=(${sci(p.Pt)})(${sci(A.G)})^2(${n(A.lam)})^2(${p.sigma})=${sci(A.num)}\)`,
          r`\((4\pi)^3P_{\min}=(${n(FOURPI3)})(${sci(p.Pmin)})=${n(A.den)}\)`,
          r`\(R_{\max}^4=\dfrac{${sci(A.num)}}{${n(A.den)}}=${sci(A.R4)}\) m⁴`,
          r`\(R_{\max}=(${sci(A.R4)})^{1/4}=${n(A.Rmax, 5)}\) m`,
        ],
        therefore: r`the radar sees out to \(R_{\max}=${n(A.Rmax, 5)}\) m.`,
      }),
      draws: 'R_max is marked, and the ladder is complete.', pulse: ['ladder', 'range'],
    },
    {
      id: 'nmi', title: 'Range in nautical miles',
      do: r`Express the maximum range in nautical miles.`,
      formula: FRADAR(),
      fields: [F('Rnmi', r`\(R_{\max}\)`, (p, A) => A.Rnmi, { unit: 'nmi' })],
      mistakes: [
        { when: (v, p, A) => Math.abs(v.Rnmi - A.Rmax / 1609) < 0.01 * A.Rmax / 1609, say: 'That is statute miles (1609 m). A nautical mile is 1852 m.' },
        { when: (v, p, A) => Math.abs(v.Rnmi - A.Rmax / 1000) < 0.01 * A.Rmax / 1000, say: 'That is kilometres. A nautical mile is 1852 m.' },
      ],
      hints: [(p, A) => r`The monostatic radar line gave \(R_{\max}\) in metres (every quantity in it was in SI units). Divide by the length of a nautical mile given in the problem.`],
      working: (p, A) => W({
        given: r`\(R_{\max}=${n(A.Rmax, 5)}\) m; \(1\ \text{nmi}=1852\ \text{m}\) (problem)`,
        need: r`\(R_{\max}\) in nmi`,
        formulas: r`\(\dfrac{P_r}{P_t}=\dfrac{G_t^2\lambda^2\sigma}{(4\pi)^3r^4}\) (sheet §6), which gave \(R_{\max}\) in metres`,
        work: [r`number of nautical miles \(=\dfrac{\text{length in m}}{1852\ \text{m/nmi}}\)`, r`\(R_{\max}=\dfrac{${n(A.Rmax, 5)}}{1852}=${n(A.Rnmi)}\) nmi`],
        therefore: r`\(R_{\max}=${n(A.Rnmi)}\) nmi.`,
      }),
    },
    {
      id: 'dens', title: 'Power density at half the range',
      do: r`Find the signal power density at half the maximum range.`,
      formula: FDENS(),
      fields: [F('dens', r`\(\mathcal{P}\)`, (p, A) => A.dens, { unit: 'W/m²' })],
      mistakes: [
        { when: (v, p, A) => Math.abs(v.dens - A.dens / 4) < 0.02 * A.dens / 4, say: r`That is the density at \(R_{\max}\). This asks for half that distance.` },
        { when: (v, p, A) => Math.abs(v.dens - A.dens / A.G) < 0.02 * A.dens / A.G, say: 'Include the antenna gain: along the beam the density is G times the isotropic one.' },
      ],
      hints: [(p, A) => r`Use the power-density line with \(G_t=G\) and \(r=R_{\max}/2=${n(A.Rmax / 2, 5)}\) m.`],
      working: (p, A) => W({
        given: r`\(P_t=${nt(p.Pt / 1000, 4)}\) kW, \(G=${sci(A.G)}\), \(r=R_{\max}/2=${n(A.Rmax / 2, 5)}\) m`,
        need: r`\(\mathcal{P}\) at \(r\)`,
        formulas: r`\(\mathcal{P}=\dfrac{P_tG_t}{4\pi r^2}\) (sheet §6)`,
        work: [
          r`\(P_tG=(${sci(p.Pt)})(${sci(A.G)})=${sci(p.Pt * A.G)}\) W`,
          r`\(4\pi r^2=4\pi(${n(A.Rmax / 2, 5)})^2=${sci(4 * Math.PI * (A.Rmax / 2) ** 2)}\) m²`,
          r`\(\mathcal{P}=\dfrac{${sci(p.Pt * A.G)}}{${sci(4 * Math.PI * (A.Rmax / 2) ** 2)}}=${n(A.dens)}\) W/m²`,
        ],
        therefore: r`at half the maximum range the power density is \(${n(A.dens)}\) W/m².`,
      }),
    },
  ],

  plots: [
    {
      id: 'ladder', title: 'Out to a target at R_max and back, in dB (re 1 W, or 1 W/m² for the densities)', h: 320, hover: 'xy', measure: true,
      legend: [['--a', 'level'], ['--c', 'gain'], ['--bad', 'loss']],
      draw(cv, { A, done }) {
        return ladderPlot(cv, [
          { label: 'Pt', db: A.PtdBW, on: true },
          { label: '+G', db: A.eirpdBW, on: done('gdb') },
          { label: '÷4πR²', db: A.densRdB, on: done('rmax') },
          { label: '×σ = Pc', db: A.PcdBW, on: done('rmax') },
          { label: '÷4πR²', db: A.backdB, on: done('ae') },
          { label: '×Ae = Pmin', db: A.PmindBW, on: true },
        ], { yl: 'dB' });
      },
    },
    {
      id: 'range', title: 'Echo power against range, and the detection threshold', h: 300, hover: 'xy', measure: true,
      legend: [['--a', 'received echo Pr(r)'], ['--bad', 'P_min'], ['--c', 'R_max']],
      draw(cv, { p, A, v, done, fin }) {
        const Pmin = fin ? v.pmin * 1e-3 : p.Pmin, lo = 10 ** (Math.floor(Math.log10(A.Rmax)) - 1);
        return rangePlot(cv, prOf(p, A), {
          r: [lo, lo * 1000], pmin: Pmin,
          rmax: fin ? solve({ ...p, Pmin }).Rmax : done('rmax') ? A.Rmax : undefined,
          note: done('g') ? undefined : 'Find the gain to draw the echo against range.',
        });
      },
    },
  ],

  controls: [{ id: 'pmin', label: 'P_min (mW)', min: 0.01, max: 2, step: 0.01, init: p => p.Pmin * 1000 }],
  readout: ({ p, v, fin }) => {
    if (!fin) return 'The slider unlocks at the end.';
    const A = solve({ ...p, Pmin: v.pmin * 1e-3 });
    return `P_min = ${nt(v.pmin, 3)} mW   R_max = ${nt(A.Rmax, 5)} m = ${nt(A.Rnmi, 4)} nmi\n(a receiver 16 times more sensitive doubles the range)`;
  },
  controlsNote: 'Slide the receiver threshold: R_max moves only as its fourth root.',

  remember: [
    r`\(R_{\max}=\left[\dfrac{P_tG^2\lambda^2\sigma}{(4\pi)^3P_{\min}}\right]^{1/4}\): the fourth root makes range expensive.`,
    r`\(G=4\pi A_e/\lambda^2\), with \(A_e\) the stated fraction of \(\pi a^2\) (radius, not diameter).`,
    r`Density one way: \(\mathcal{P}=P_tG/4\pi r^2\). 1 nmi = 1852 m.`,
  ],
};
