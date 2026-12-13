// ELEC 4503 practice 5.3: the minimum transmitted power of a point-to-point link (Friis), worked as a dB budget.
import { F, W, n, nt, pick } from '../../../playground/kit.js';
import { C, dB, fromdB, ladderPlot, sci } from '../links.js';

const r = String.raw;

function solve(p) {
  const lam = C / p.f, GtL = fromdB(p.Gt), GrL = fromdB(p.Gr), fs = (lam / (4 * Math.PI * p.r)) ** 2, Lfs = -dB(fs);
  const Pt = p.Pr / (GtL * GrL * fs), PrdBm = dB(p.Pr * 1000), PtdBm = dB(Pt * 1000);
  return { lam, GtL, GrL, fs, Lfs, Pt, PtkW: Pt / 1000, PrdBm, PtdBm };
}

export default {
  id: 'p5_3',
  title: 'Minimum transmit power',
  source: 'Practice §5 Prob 3',
  tagline: 'A link is a budget: start from the power the receiver needs and add back every loss on the way to the transmitter.',
  params: {
    pdfLabel: 'Practice numbers',
    pdf: { Gt: 25, Gr: 20, r: 42e3, f: 3e9, Pr: 3e-6 },
    remix: rng => ({ Gt: pick(rng, [15, 20, 25, 30]), Gr: pick(rng, [10, 15, 20, 25]), r: pick(rng, [5, 10, 20, 42, 50]) * 1e3, f: pick(rng, [1e9, 2e9, 3e9, 6e9]), Pr: pick(rng, [1, 2, 3, 5, 10]) * 1e-6 }),
  },
  key: { PtkW: 2.643 },
  solve,

  problem: p => r`<p>The transmitting and receiving antennas of a link have gains of ${p.Gt} dB and ${p.Gr} dB, respectively, and are ${nt(p.r / 1000, 4)} km apart.
    At ${nt(p.f / 1e9, 3)} GHz, find the minimum transmitted power needed to deliver at least ${nt(p.Pr * 1e6, 3)} µW to the receiver.</p>`,

  intro: r`Every radio link, from a microwave backhaul hop to a Wi-Fi bridge, is sized this way. The receiver needs a minimum power to decode;
    between it and the transmitter the wave spreads over a sphere and loses a fixed number of dB for this distance and wavelength, and the two antennas win some back.
    Friis puts it in one line, and in dB it is just addition: \(P_t=P_r-G_t-G_r+L_{\text{fs}}\).`,
  insights: {
    lam: (p, A) => r`\(\lambda=${n(A.lam)}\) m. The free-space loss depends on the distance <i>in wavelengths</i>: the same ${nt(p.r / 1000, 4)} km costs more at a higher frequency (with the same gains).`,
    g: (p, A) => r`\(G_t=${n(A.GtL)}\), \(G_r=${n(A.GrL)}\): together they are worth \(${p.Gt + p.Gr}\) dB, a factor of \(${sci(A.GtL * A.GrL, 3)}\) in power.`,
    loss: (p, A) => r`\(L_{\text{fs}}=${n(A.Lfs)}\) dB: spreading over a sphere of radius ${nt(p.r / 1000, 4)} km costs ${nt(A.Lfs, 4)} dB, far more than the ${p.Gt + p.Gr} dB the two antennas win back. Doubling the distance adds 6 dB.`,
    pt: (p, A) => r`\(P_t=${n(A.PtkW)}\) kW (${nt(A.PtdBm, 4)} dBm). That is a lot for a link: bigger dishes are the cheap fix, since each extra dB of gain at either end saves 1 dB of transmitter power.`,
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
      id: 'g', title: 'Gains as ratios',
      do: p => r`Convert \(G_t=${p.Gt}\) dB and \(G_r=${p.Gr}\) dB to power ratios.`,
      formula: { sheet: 'c.db', near: ['c.dbm', 'c.s11', 'tl.loss'] },
      fields: [F('GtL', r`\(G_t\)`, (p, A) => A.GtL), F('GrL', r`\(G_r\)`, (p, A) => A.GrL)],
      mistakes: [{ when: (v, p) => Math.abs(v.GtL - 10 ** (p.Gt / 20)) < 0.02 * 10 ** (p.Gt / 20), say: r`Gain is a power ratio: \(G=10^{G_{\text{dB}}/10}\), not \(/20\).` }],
      hints: [p => r`Use the decibel line the other way, from \(G_{\text{dB}}\) to \(G\), for ${p.Gt} dB and ${p.Gr} dB.`],
      working: (p, A) => W({
        given: r`\(G_t=${p.Gt}\) dB, \(G_r=${p.Gr}\) dB`,
        need: r`both gains as power ratios`,
        formulas: r`\(G_{\text{dB}}=10\log_{10}G\ \text{ so }\ G=10^{G_{\text{dB}}/10}\) (sheet §1)`,
        work: [r`\(G_t=10^{${p.Gt}/10}=10^{${n(p.Gt / 10)}}=${n(A.GtL)}\)`, r`\(G_r=10^{${p.Gr}/10}=10^{${n(p.Gr / 10)}}=${n(A.GrL)}\)`],
        therefore: r`\(G_t=${n(A.GtL)}\) and \(G_r=${n(A.GrL)}\).`,
      }),
      draws: 'The receiver end of the ladder is drawn.', pulse: ['ladder'],
    },
    {
      id: 'loss', title: 'Free-space path loss',
      do: p => r`Find the free-space path loss over the ${nt(p.r / 1000, 4)} km, in dB.`,
      formula: { sheet: 'friis.lfs', near: ['friis.pr', 'tl.loss', 'c.db'] },
      fields: [F('Lfs', r`\(L_{\text{fs}}\)`, (p, A) => A.Lfs, { unit: 'dB' })],
      mistakes: [{ when: (v, p, A) => Math.abs(v.Lfs - A.Lfs / 2) < 0.02 * A.Lfs, say: r`The Friis factor is squared, so its dB value uses \(20\log_{10}\), not \(10\log_{10}\).` }],
      hints: [(p, A) => r`Free-space loss line with \(r=${n(p.r)}\) m and \(\lambda=${n(A.lam)}\) m.`],
      working: (p, A) => W({
        given: r`\(r=${nt(p.r / 1000, 4)}\) km \(=${n(p.r)}\) m, \(\lambda=${n(A.lam)}\) m`,
        need: r`\(L_{\text{fs}}\) in dB`,
        formulas: r`free-space loss (dB) \(=20\log_{10}(4\pi r/\lambda)\) (sheet §6)`,
        work: [r`\(\dfrac{4\pi r}{\lambda}=\dfrac{4\pi(${n(p.r)})}{${n(A.lam)}}=${sci(4 * Math.PI * p.r / A.lam)}\)`,
          r`\(L_{\text{fs}}=20\log_{10}(${sci(4 * Math.PI * p.r / A.lam)})=${n(A.Lfs)}\) dB`],
        therefore: r`\(L_{\text{fs}}=${n(A.Lfs)}\) dB.`,
      }),
      draws: 'The path loss is added to the ladder.', pulse: ['ladder'],
    },
    {
      id: 'pt', title: 'Minimum transmitted power',
      do: p => r`Find the minimum \(P_t\) that delivers ${nt(p.Pr * 1e6, 3)} µW.`,
      formula: { sheet: 'friis.pr', near: ['friis.lfs', 'c.db', 'tl.power'] },
      fields: [F('PtkW', r`\(P_t\)`, (p, A) => A.PtkW, { unit: 'kW' })],
      mistakes: [
        { when: (v, p, A) => Math.abs(v.PtkW - A.Pt) < 0.02 * A.Pt, say: 'That is in watts. This box wants kW.' },
        { when: (v, p, A) => Math.abs(v.PtkW - A.PtkW * Math.sqrt(A.fs)) < 0.02 * A.PtkW * Math.sqrt(A.fs), say: r`Square the Friis factor: \((\lambda/4\pi r)^2\).` },
      ],
      hints: [r`Solve the Friis equation for \(P_t\) (matched, aligned antennas), with the gains as ratios and \(P_r\) in watts.`],
      working: (p, A) => W({
        given: r`\(P_r=${nt(p.Pr * 1e6, 3)}\) µW, \(G_t=${n(A.GtL)}\), \(G_r=${n(A.GrL)}\), \(\lambda=${n(A.lam)}\) m, \(r=${n(p.r)}\) m`,
        need: r`the minimum \(P_t\)`,
        formulas: r`\(P_r=P_tG_tG_r\left(\dfrac{\lambda}{4\pi r}\right)^2\) \(\times(1-|\Gamma_t|^2)(1-|\Gamma_r|^2)|\hat{\mathbf{u}}_t\cdot\hat{\mathbf{u}}_r|^2\) (sheet §6)`,
        work: [r`matched, aligned antennas: the \(\Gamma\) and polarization factors are 1, so \(P_r=P_tG_tG_r\left(\dfrac{\lambda}{4\pi r}\right)^2\)`,
          r`divide both sides by \(G_tG_r(\lambda/4\pi r)^2\): \(P_t=\dfrac{P_r}{G_tG_r(\lambda/4\pi r)^2}\)`,
          r`\(\left(\dfrac{\lambda}{4\pi r}\right)^2=\dfrac{1}{(4\pi r/\lambda)^2}=\dfrac{1}{(${sci(4 * Math.PI * p.r / A.lam)})^2}=${sci(A.fs)}\)`,
          r`\(G_tG_r\left(\dfrac{\lambda}{4\pi r}\right)^2=(${n(A.GtL)})(${n(A.GrL)})(${sci(A.fs)})\)`,
          r`\(\qquad=${sci(A.GtL * A.GrL * A.fs)}\)`,
          r`\(P_t=\dfrac{${sci(p.Pr)}}{${sci(A.GtL * A.GrL * A.fs)}}=${sci(A.Pt)}\) W`],
        therefore: r`\(P_t=${n(A.PtkW)}\) kW at least.`,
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
          { label: '+Gt (EIRP)', db: A.PtdBm + p.Gt, on: done('loss') },
          { label: '−Lfs', db: A.PrdBm - p.Gr, on: done('g') },
          { label: '+Gr = Pr', db: A.PrdBm, on: true },
        ], { note: '' });
      },
    },
  ],

  controls: [{ id: 'r', label: 'distance (km)', min: 1, max: 100, step: 1, init: p => p.r / 1000 }],
  readout: ({ p, v, fin }) => {
    if (!fin) return 'The slider unlocks at the end.';
    const A = solve({ ...p, r: v.r * 1000 });
    return `r = ${nt(v.r, 3)} km   Lfs = ${nt(A.Lfs, 4)} dB   Pt = ${nt(A.Pt, 4)} W\n(doubling the distance: +6 dB, four times the power)`;
  },
  controlsNote: 'Slide the distance: every doubling costs 6 dB, so the transmitter needs four times the power.',

  remember: [
    r`Friis: \(P_r=P_tG_tG_r(\lambda/4\pi r)^2\); in dB, \(P_r=P_t+G_t+G_r-L_{\text{fs}}\) with \(L_{\text{fs}}=20\log_{10}(4\pi r/\lambda)\).`,
    r`Gains in dB to ratios: \(10^{\text{dB}/10}\). dBm: \(10\log_{10}(P/1\ \text{mW})\).`,
    r`Twice the distance: 6 dB more loss.`,
  ],
};
