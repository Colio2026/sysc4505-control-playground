// ELEC 4503 practice 5.5: the transmitted power of a link between two identical antennas (Friis, worked as a dB budget).
import { F, W, n, nt, pick } from '../../../playground/kit.js';
import { C, dB, fromdB, ladderPlot, sci } from '../links.js';

const r = String.raw;

function solve(p) {
  const lam = C / p.f, G = fromdB(p.GdB), fs = (lam / (4 * Math.PI * p.r)) ** 2, Lfs = -dB(fs);
  const Pt = p.Pr / (G * G * fs), PrdBm = dB(p.Pr * 1000), PtdBm = dB(Pt * 1000);
  return { lam, G, fs, Lfs, Pt, PrdBm, PtdBm };
}

export default {
  id: 'p5_5',
  title: 'Transmitted power between identical antennas',
  source: 'Practice §5 Prob 5',
  tagline: 'Two identical antennas: the same gain counts twice, once to send and once to receive.',
  params: {
    pdfLabel: 'Practice numbers',
    pdf: { GdB: 25, r: 450, Pr: 4e-3, f: 600e6 },
    remix: rng => ({ GdB: pick(rng, [10, 15, 20, 25, 30]), r: pick(rng, [100, 200, 450, 500, 1000]), Pr: pick(rng, [1, 2, 4, 5, 10]) * 1e-3, f: pick(rng, [300e6, 600e6, 1e9, 2.4e9]) }),
  },
  key: { Pt: 5.116 },
  solve,

  problem: p => r`<p>Two identical antennas, each with a directive gain of ${p.GdB} dB, are separated by ${nt(p.r, 4)} m.
    The receiver gets ${nt(p.Pr * 1000, 3)} mW at ${nt(p.f / 1e6, 4)} MHz. Find the transmitted power.</p>`,

  intro: r`A short point-to-point hop, say a pair of identical panel antennas linking two buildings, is the simplest Friis link.
    The receiver's power is known; the question is how much the transmitter must put out. The wave spreads over a sphere and loses a fixed number of dB
    for this distance in wavelengths, and the two antennas, being identical, win back the <i>same</i> gain twice. In dB the whole link is a sum:
    \(P_t=P_r-2G+L_{\text{fs}}\).`,
  insights: {
    lam: (p, A) => r`\(\lambda=${n(A.lam)}\) m, so the ${nt(p.r, 4)} m hop is \(${n(p.r / A.lam)}\) wavelengths long. The path loss depends on that count, not on metres alone.`,
    g: (p, A) => r`\(G=${n(A.G)}\) for each antenna. Because they are identical the link gets \(G^2=${sci(A.G * A.G, 3)}\), i.e. \(2\times${p.GdB}=${2 * p.GdB}\) dB: each extra dB of gain on the pair is worth 2 dB of link.`,
    loss: (p, A) => r`\(L_{\text{fs}}=${n(A.Lfs)}\) dB of spreading loss against \(${2 * p.GdB}\) dB of antenna gain: the antennas win back ${nt(100 * 2 * p.GdB / A.Lfs, 3)}% of the loss. Doubling the distance would add 6 dB.`,
    pt: (p, A) => r`\(P_t=${n(A.Pt)}\) W (${nt(A.PtdBm, 4)} dBm) for ${nt(p.Pr * 1000, 3)} mW received: only \(${sci(p.Pr / A.Pt, 3)}\) of the power arrives. With antennas 3 dB better each, the transmitter could drop to a quarter.`,
  },

  steps: [
    {
      id: 'lam', title: 'Wavelength',
      do: r`Find the wavelength.`,
      formula: { sheet: 'c.lambda', near: ['c.eta', 'c.db', 'friis.pr'] },
      fields: [F('lam', r`\(\lambda\)`, (p, A) => A.lam, { unit: 'm' })],
      hints: [p => r`\(\lambda=v/f\), and in free space \(v=c=3\times10^8\) m/s; \(f=${nt(p.f / 1e6, 4)}\times10^6\) Hz.`],
      working: (p, A) => W({
        given: r`\(f=${nt(p.f / 1e6, 4)}\) MHz, free space`,
        need: r`\(\lambda\)`,
        formulas: [r`\(\lambda=v/f\ \ (\text{free space: }v=c)\) (sheet §1)`, r`\(c=3\times10^{8}\) m/s (sheet §1)`],
        work: [r`free space, so \(v=c=3\times10^8\) m/s`, r`\(\lambda=\dfrac{c}{f}=\dfrac{3\times10^8}{${sci(p.f)}}=${n(A.lam)}\) m`],
        therefore: r`\(\lambda=${n(A.lam)}\) m.`,
      }),
    },
    {
      id: 'g', title: 'Gain as a ratio',
      do: p => r`Convert the gain of each antenna, ${p.GdB} dB, to a power ratio.`,
      formula: { sheet: 'c.db', near: ['c.dbm', 'c.s11', 'tl.loss'] },
      fields: [F('G', r`\(G\)`, (p, A) => A.G)],
      mistakes: [{ when: (v, p) => Math.abs(v.G - 10 ** (p.GdB / 20)) < 0.02 * 10 ** (p.GdB / 20), say: r`Gain is a power ratio: \(G=10^{G_{\text{dB}}/10}\), not \(/20\).` }],
      hints: [p => r`Use the decibel line the other way, from \(G_{\text{dB}}=${p.GdB}\) to \(G\).`],
      working: (p, A) => W({
        given: r`\(G=${p.GdB}\) dB for each antenna`,
        need: r`\(G\) as a power ratio`,
        formulas: r`\(G_{\text{dB}}=10\log_{10}G\ \text{ so }\ G=10^{G_{\text{dB}}/10}\) (sheet §1)`,
        work: r`\(G=10^{${p.GdB}/10}=10^{${n(p.GdB / 10)}}=${n(A.G)}\)`,
        therefore: r`each antenna has \(G=${n(A.G)}\).`,
      }),
      draws: 'The receiver end of the ladder is drawn.', pulse: ['ladder'],
    },
    {
      id: 'loss', title: 'Free-space path loss',
      do: p => r`Find the free-space path loss over the ${nt(p.r, 4)} m, in dB.`,
      formula: { sheet: 'friis.lfs', near: ['friis.pr', 'tl.loss', 'c.db'] },
      fields: [F('Lfs', r`\(L_{\text{fs}}\)`, (p, A) => A.Lfs, { unit: 'dB' })],
      mistakes: [{ when: (v, p, A) => Math.abs(v.Lfs - A.Lfs / 2) < 0.02 * A.Lfs, say: r`The Friis factor is squared, so its dB value uses \(20\log_{10}\), not \(10\log_{10}\).` }],
      hints: [(p, A) => r`Free-space loss line with \(r=${n(p.r)}\) m and \(\lambda=${n(A.lam)}\) m.`],
      working: (p, A) => W({
        given: r`\(r=${n(p.r)}\) m, \(\lambda=${n(A.lam)}\) m`,
        need: r`\(L_{\text{fs}}\) in dB`,
        formulas: r`free-space loss (dB) \(=20\log_{10}(4\pi r/\lambda)\) (sheet §6)`,
        work: [r`\(\dfrac{4\pi r}{\lambda}=\dfrac{4\pi(${n(p.r)})}{${n(A.lam)}}=${sci(4 * Math.PI * p.r / A.lam)}\)`,
          r`\(L_{\text{fs}}=20\log_{10}(${sci(4 * Math.PI * p.r / A.lam)})=${n(A.Lfs)}\) dB`],
        therefore: r`\(L_{\text{fs}}=${n(A.Lfs)}\) dB.`,
      }),
      draws: 'The path loss is added to the ladder.', pulse: ['ladder'],
    },
    {
      id: 'pt', title: 'Transmitted power',
      do: p => r`Find the transmitted power that delivers ${nt(p.Pr * 1000, 3)} mW to the receiver.`,
      formula: { sheet: 'friis.pr', near: ['friis.lfs', 'c.db', 'tl.power'] },
      fields: [F('Pt', r`\(P_t\)`, (p, A) => A.Pt, { unit: 'W' })],
      mistakes: [
        { when: (v, p, A) => Math.abs(v.Pt - A.Pt * 1000) < 0.02 * A.Pt * 1000, say: 'That is in mW. This box wants watts.' },
        { when: (v, p, A) => Math.abs(v.Pt - A.Pt * A.G) < 0.02 * A.Pt * A.G, say: 'Both antennas have the gain G: it enters twice, once for the transmitter and once for the receiver.' },
        { when: (v, p, A) => Math.abs(v.Pt - A.Pt * Math.sqrt(A.fs)) < 0.02 * A.Pt * Math.sqrt(A.fs), say: r`Square the Friis factor: \((\lambda/4\pi r)^2\).` },
      ],
      hints: [r`Solve the Friis equation for \(P_t\) (matched, aligned antennas) with \(G_t=G_r=G\) as a ratio and \(P_r\) in watts.`],
      working: (p, A) => W({
        given: r`\(P_r=${nt(p.Pr * 1000, 3)}\) mW, \(G_t=G_r=G=${n(A.G)}\), \(\lambda=${n(A.lam)}\) m, \(r=${n(p.r)}\) m`,
        need: r`\(P_t\)`,
        formulas: r`\(P_r=P_tG_tG_r\left(\dfrac{\lambda}{4\pi r}\right)^2\) \(\times(1-|\Gamma_t|^2)(1-|\Gamma_r|^2)|\hat{\mathbf{u}}_t\cdot\hat{\mathbf{u}}_r|^2\) (sheet §6)`,
        work: [r`matched, aligned antennas: the \(\Gamma\) and polarization factors are 1; identical antennas: \(G_tG_r=G^2\)`,
          r`so \(P_r=P_tG^2\left(\dfrac{\lambda}{4\pi r}\right)^2\)`,
          r`divide both sides by \(G^2(\lambda/4\pi r)^2\): \(P_t=\dfrac{P_r}{G^2(\lambda/4\pi r)^2}\)`,
          r`\(\left(\dfrac{\lambda}{4\pi r}\right)^2=\dfrac{1}{(4\pi r/\lambda)^2}=\dfrac{1}{(${n(4 * Math.PI * p.r / A.lam)})^2}=${sci(A.fs)}\)`,
          r`\(G^2\left(\dfrac{\lambda}{4\pi r}\right)^2=(${n(A.G)})^2(${sci(A.fs)})\)`,
          r`\(\qquad=${sci(A.G * A.G * A.fs)}\)`,
          r`\(P_t=\dfrac{${sci(p.Pr)}}{${sci(A.G * A.G * A.fs)}}=${n(A.Pt)}\) W`],
        therefore: r`the transmitter sends \(P_t=${n(A.Pt)}\) W.`,
      }),
      draws: 'The ladder reaches the transmitter.', pulse: ['ladder'],
    },
  ],

  plots: [
    {
      id: 'ladder', title: 'The link budget in dBm, from the transmitter to the receiver', h: 300, hover: 'xy', measure: true,
      legend: [['--a', 'power level'], ['--c', 'gain'], ['--bad', 'loss']],
      draw(cv, { p, A, done }) {
        return ladderPlot(cv, [
          { label: 'Pt', db: A.PtdBm, on: done('pt') },
          { label: '+G (EIRP)', db: A.PtdBm + p.GdB, on: done('loss') },
          { label: '−Lfs', db: A.PrdBm - p.GdB, on: done('g') },
          { label: '+G = Pr', db: A.PrdBm, on: true },
        ], { note: '' });
      },
    },
  ],

  controls: [{ id: 'r', label: 'distance (m)', min: 50, max: 2000, step: 10, init: p => p.r }],
  readout: ({ p, v, fin }) => {
    if (!fin) return 'The slider unlocks at the end.';
    const A = solve({ ...p, r: v.r });
    return `r = ${nt(v.r, 4)} m   Lfs = ${nt(A.Lfs, 4)} dB   Pt = ${nt(A.Pt, 4)} W\n(doubling the distance: +6 dB, four times the power)`;
  },
  controlsNote: 'Slide the distance: every doubling costs 6 dB, so the transmitter needs four times the power for the same received power.',

  remember: [
    r`Friis: \(P_r=P_tG_tG_r(\lambda/4\pi r)^2\); identical antennas give \(G_tG_r=G^2\), so in dB \(P_t=P_r-2G+L_{\text{fs}}\).`,
    r`\(L_{\text{fs}}=20\log_{10}(4\pi r/\lambda)\): 20 because the factor is squared.`,
    r`Gains in dB to ratios: \(10^{\text{dB}/10}\). dBm: \(10\log_{10}(P/1\ \text{mW})\).`,
  ],
};
