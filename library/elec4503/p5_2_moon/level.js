// ELEC 4503 practice 5.2: the receiving gain needed for a telemetry link from the Moon (Friis solved for G_r, as a dB budget).
import { F, W, n, nt, pick } from '../../../playground/kit.js';
import { C, dB, fromdB, ladderPlot, sci } from '../links.js';

const r = String.raw;
const MILE = 1609;
const milesTex = m => m.toLocaleString('en-US').replace(/,/g, '{,}');

function solve(p) {
  const rr = p.miles * MILE, lam = C / p.f, Lfs = 20 * Math.log10(4 * Math.PI * rr / lam);
  const PtdBm = dB(p.Pt * 1000), PrdBm = dB(p.Pr * 1000), GrdB = PrdBm - PtdBm - p.Gt + Lfs, Gr = fromdB(GrdB);
  return { r: rr, lam, Lfs, PtdBm, PrdBm, GrdB, Gr, eirpdBm: PtdBm + p.Gt };
}

export default {
  id: 'p5_2',
  title: 'Telemetry link from the Moon',
  source: 'Practice §5 Prob 2',
  tagline: 'Turn Friis around: with the power, the distance and the receiver fixed, the unknown is the gain of the dish on Earth.',
  params: {
    pdfLabel: 'Practice numbers',
    pdf: { Pt: 0.12, f: 200e6, Gt: 15, Pr: 4e-9, miles: 238857 },
    remix: rng => ({ Pt: pick(rng, [0.05, 0.1, 0.12, 0.5, 1]), f: pick(rng, [100e6, 200e6, 400e6, 1e9]), Gt: pick(rng, [10, 15, 20]), Pr: pick(rng, [1, 4, 10]) * 1e-9, miles: pick(rng, [225623, 238857, 252088]) }),
  },
  key: { r: 3.843e8, Gr: 1.093e10, GrdB: 100.4 },
  solve,

  problem: p => r`<p>A telemetry transmitter on the moon sends ${nt(p.Pt * 1000, 3)} mW at ${nt(p.f / 1e6, 4)} MHz through an antenna with a gain of ${p.Gt} dB.
    Find the gain (in dB) of the receiving antenna on Earth needed to receive ${nt(p.Pr * 1e9, 3)} nW.
    Take the earth–moon distance as ${p.miles.toLocaleString('en-US')} miles and 1 mile = 1.609 km.</p>`,

  intro: r`A lander or a rover on the Moon has little power to spare, and a small antenna, so its telemetry leaves weak. Over 384 000 km
    the free-space loss is around 190 dB. With the transmitter and the distance fixed and the receiver needing a known power, the only thing left to choose is the
    gain of the antenna on Earth. Friis in dB answers it with one subtraction: \(G_r=P_r-P_t-G_t+L_{\text{fs}}\).`,
  insights: {
    r: (p, A) => r`\(r=${sci(A.r)}\) m. Distances in miles must go to metres before they meet a wavelength in metres.`,
    lam: (p, A) => r`\(\lambda=${n(A.lam)}\) m, so the Earth–Moon distance is \(${sci(A.r / A.lam, 3)}\) wavelengths. A higher frequency would mean more wavelengths and more loss for the same antennas.`,
    dbm: (p, A) => r`\(P_t=${n(A.PtdBm)}\) dBm and \(P_r=${n(A.PrdBm)}\) dBm: the link must deliver ${nt(A.PtdBm - A.PrdBm, 4)} dB less than is sent. The path will take far more than that, so the antennas have to make up the difference.`,
    loss: (p, A) => r`\(L_{\text{fs}}=${n(A.Lfs)}\) dB. Against it the budget has \(${nt(A.PtdBm - A.PrdBm, 4)}\) dB of allowed drop and ${p.Gt} dB from the lunar antenna; the rest must come from Earth.`,
    grdb: (p, A) => r`\(G_r=${n(A.GrdB)}\) dB. Every dB the lunar antenna or transmitter could add would be one dB less to find on Earth.`,
    gr: (p, A) => r`\(G_r=${sci(A.Gr, 4)}\). Its effective area is \(A_e=G_r\lambda^2/4\pi=${sci(A.Gr * A.lam ** 2 / (4 * Math.PI), 3)}\) m², a dish about ${nt(Math.sqrt(4 * A.Gr * A.lam ** 2 / (4 * Math.PI) / Math.PI) / 1000, 3)} km across if it were perfectly efficient: these numbers ask for more than any real antenna gives, so a real link would send more power, use a higher frequency with a better lunar dish, or accept less received power.`,
  },

  steps: [
    {
      id: 'r', title: 'Distance in metres',
      do: p => r`Convert the earth–moon distance, ${p.miles.toLocaleString('en-US')} miles, to metres.`,
      formula: { sheet: 'friis.lfs', near: ['friis.pr', 'tl.loss', 'c.db'] },
      fields: [F('rm', r`\(r\)`, (p, A) => A.r, { unit: 'm' })],
      mistakes: [
        { when: (v, p, A) => Math.abs(v.rm - p.miles * 1852) < 0.02 * p.miles * 1852, say: 'That is the nautical mile (1852 m). The problem gives 1 mile = 1.609 km.' },
        { when: (v, p, A) => Math.abs(v.rm - A.r / 1000) < 0.02 * A.r / 1000, say: 'That is in km. This box wants metres.' },
      ],
      hints: [p => r`The \(r\) in the free-space loss must be in the same unit as \(\lambda\) (metres). Use the problem's 1 mile = 1.609 km, then km to m.`],
      working: (p, A) => W({
        given: r`\(${milesTex(p.miles)}\) miles; \(1\ \text{mile}=1.609\ \text{km}\) (problem)`,
        need: r`\(r\) in metres`,
        formulas: r`free-space loss (dB) \(=20\log_{10}(4\pi r/\lambda)\) (sheet §6): \(r\) and \(\lambda\) in the same unit, metres`,
        work: [r`\(1\ \text{mile}=1.609\ \text{km}=1609\ \text{m}\)`, r`\(r=${milesTex(p.miles)}\times1609\ \text{m}=${sci(A.r)}\) m`],
        therefore: r`\(r=${sci(A.r)}\) m.`,
      }),
    },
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
      id: 'dbm', title: 'Powers in dBm',
      do: p => r`Express the transmitted power, ${nt(p.Pt * 1000, 3)} mW, and the required received power, ${nt(p.Pr * 1e9, 3)} nW, in dBm.`,
      formula: { sheet: 'c.dbm', near: ['c.db', 'c.s11', 'tl.loss'] },
      fields: [F('PtdBm', r`\(P_t\)`, (p, A) => A.PtdBm, { unit: 'dBm' }), F('PrdBm', r`\(P_r\)`, (p, A) => A.PrdBm, { unit: 'dBm' })],
      mistakes: [
        { when: (v, p, A) => Math.abs(v.PtdBm - (A.PtdBm - 30)) < 0.1 || Math.abs(v.PrdBm - (A.PrdBm - 30)) < 0.1, say: 'That is dBW (relative to 1 W). dBm is relative to 1 mW: 30 dB higher.' },
        { when: (v, p, A) => Math.abs(v.PtdBm - 2 * A.PtdBm) < 0.1 || Math.abs(v.PrdBm - 2 * A.PrdBm) < 0.1, say: r`Power uses \(10\log_{10}\), not \(20\log_{10}\).` },
      ],
      hints: [p => r`\(P(\text{dBm})=10\log_{10}\dfrac{P}{1\ \text{mW}}\): \(P_t=${nt(p.Pt * 1000, 3)}\) mW, \(P_r=${sci(p.Pr * 1000)}\) mW.`],
      working: (p, A) => W({
        given: r`\(P_t=${nt(p.Pt * 1000, 3)}\) mW, \(P_r=${nt(p.Pr * 1e9, 3)}\) nW \(=${sci(p.Pr * 1000)}\) mW`,
        need: r`both in dBm`,
        formulas: r`\(\text{dBm}=10\log_{10}(P/1\ \text{mW})\) (sheet §1)`,
        work: [r`\(P_t=10\log_{10}\dfrac{${nt(p.Pt * 1000, 3)}\ \text{mW}}{1\ \text{mW}}=10\log_{10}(${nt(p.Pt * 1000, 3)})=${n(A.PtdBm)}\) dBm`,
          r`\(P_r=10\log_{10}\dfrac{${sci(p.Pr * 1000)}\ \text{mW}}{1\ \text{mW}}=${n(A.PrdBm)}\) dBm`],
        therefore: r`\(P_t=${n(A.PtdBm)}\) dBm and \(P_r=${n(A.PrdBm)}\) dBm.`,
      }),
      draws: 'The transmitter and its EIRP start the ladder.', pulse: ['ladder'],
    },
    {
      id: 'loss', title: 'Free-space path loss',
      do: r`Find the free-space path loss from the moon to Earth, in dB.`,
      formula: { sheet: 'friis.lfs', near: ['friis.pr', 'tl.loss', 'c.db'] },
      fields: [F('Lfs', r`\(L_{\text{fs}}\)`, (p, A) => A.Lfs, { unit: 'dB' })],
      mistakes: [{ when: (v, p, A) => Math.abs(v.Lfs - A.Lfs / 2) < 0.02 * A.Lfs, say: r`The Friis factor is squared, so its dB value uses \(20\log_{10}\), not \(10\log_{10}\).` }],
      hints: [(p, A) => r`Free-space loss line with \(r=${sci(A.r)}\) m and \(\lambda=${n(A.lam)}\) m.`],
      working: (p, A) => W({
        given: r`\(r=${sci(A.r)}\) m, \(\lambda=${n(A.lam)}\) m`,
        need: r`\(L_{\text{fs}}\) in dB`,
        formulas: r`free-space loss (dB) \(=20\log_{10}(4\pi r/\lambda)\) (sheet §6)`,
        work: [r`\(\dfrac{4\pi r}{\lambda}=\dfrac{4\pi(${sci(A.r)})}{${n(A.lam)}}=${sci(4 * Math.PI * A.r / A.lam)}\)`,
          r`\(L_{\text{fs}}=20\log_{10}(${sci(4 * Math.PI * A.r / A.lam)})=${n(A.Lfs)}\) dB`],
        therefore: r`\(L_{\text{fs}}=${n(A.Lfs)}\) dB.`,
      }),
      draws: 'The path loss is on the ladder.', pulse: ['ladder'],
    },
    {
      id: 'grdb', title: 'Receiving gain in dB',
      do: r`Find the gain of the receiving antenna, in dB.`,
      formula: { sheet: 'friis.pr', near: ['friis.lfs', 'c.db', 'tl.power'] },
      fields: [F('GrdB', r`\(G_r\)`, (p, A) => A.GrdB, { unit: 'dB' })],
      mistakes: [
        { when: (v, p, A) => Math.abs(v.GrdB - (A.GrdB + p.Gt)) < 0.3, say: 'Subtract the lunar antenna\'s gain too: it already supplies part of the budget.' },
        { when: (v, p, A) => Math.abs(v.GrdB - (A.GrdB - 2 * A.Lfs)) < 0.5, say: 'The path loss has to be made up, so it adds to the gain needed.' },
        { when: (v, p, A) => Math.abs(v.GrdB - (A.GrdB + 2 * (A.PtdBm - A.PrdBm))) < 0.5, say: r`Check the order: \(G_r=P_r-P_t-G_t+L_{\text{fs}}\).` },
      ],
      hints: [r`Take \(10\log_{10}\) of the whole Friis equation: each factor becomes a term in dB or dBm, and \((\lambda/4\pi r)^2\) becomes minus the free-space loss. Then solve for \(G_r\).`],
      working: (p, A) => W({
        given: r`\(P_t=${n(A.PtdBm)}\) dBm, \(P_r=${n(A.PrdBm)}\) dBm, \(G_t=${p.Gt}\) dB, \(L_{\text{fs}}=${n(A.Lfs)}\) dB`,
        need: r`\(G_r\) in dB`,
        formulas: [r`\(P_r=P_tG_tG_r\left(\dfrac{\lambda}{4\pi r}\right)^2\) \(\times(1-|\Gamma_t|^2)(1-|\Gamma_r|^2)|\hat{\mathbf{u}}_t\cdot\hat{\mathbf{u}}_r|^2\) (sheet §6)`,
          r`free-space loss (dB) \(=20\log_{10}(4\pi r/\lambda)\) (sheet §6)`],
        work: [r`matched, aligned antennas: the \(\Gamma\) and polarization factors are 1, so \(P_r=P_tG_tG_r\left(\dfrac{\lambda}{4\pi r}\right)^2\)`,
          r`log rules: \(\log_{10}(ab)=\log_{10}a+\log_{10}b\), \(\ \log_{10}x^2=2\log_{10}x\), \(\ \log_{10}(1/x)=-\log_{10}x\)`,
          r`take \(10\log_{10}\) of both sides and split the product:`,
          r`\(10\log_{10}P_r=10\log_{10}P_t+10\log_{10}G_t\)`,
          r`\(\qquad+10\log_{10}G_r+20\log_{10}\dfrac{\lambda}{4\pi r}\)`,
          r`\(20\log_{10}\dfrac{\lambda}{4\pi r}=-20\log_{10}\dfrac{4\pi r}{\lambda}=-L_{\text{fs}}\)`,
          r`subtract \(10\log_{10}(1\ \text{mW})\) on both sides to put both powers in dBm: \(P_r=P_t+G_t+G_r-L_{\text{fs}}\)`,
          r`solve for the receiving gain: \(G_r=P_r-P_t-G_t+L_{\text{fs}}\)`,
          r`\(G_r=(${n(A.PrdBm)})-(${n(A.PtdBm)})-${p.Gt}+${n(A.Lfs)}=${n(A.GrdB)}\) dB`],
        therefore: r`the antenna on Earth needs \(G_r=${n(A.GrdB)}\) dB.`,
      }),
      draws: 'The ladder reaches the receiver.', pulse: ['ladder'],
    },
    {
      id: 'gr', title: 'Receiving gain as a ratio',
      do: r`Express that gain as a power ratio.`,
      formula: { sheet: 'c.db', near: ['c.dbm', 'c.s11', 'tl.loss'] },
      fields: [F('Gr', r`\(G_r\)`, (p, A) => A.Gr)],
      mistakes: [{ when: (v, p, A) => Math.abs(v.Gr - 10 ** (A.GrdB / 20)) < 0.02 * 10 ** (A.GrdB / 20), say: r`Gain is a power ratio: \(G=10^{G_{\text{dB}}/10}\), not \(/20\).` }],
      hints: [r`Use the decibel line the other way: from \(G_{\text{dB}}\) back to \(G\).`],
      working: (p, A) => W({
        given: r`\(G_r=${n(A.GrdB)}\) dB`,
        need: r`\(G_r\) as a ratio`,
        formulas: r`\(G_{\text{dB}}=10\log_{10}G\ \text{ so }\ G=10^{G_{\text{dB}}/10}\) (sheet §1)`,
        work: r`\(G_r=10^{${n(A.GrdB)}/10}=10^{${n(A.GrdB / 10)}}=${sci(A.Gr)}\)`,
        therefore: r`\(G_r=${sci(A.Gr)}\).`,
      }),
    },
  ],

  plots: [
    {
      id: 'ladder', title: 'The link budget in dBm, from the moon to Earth', h: 300, hover: 'xy', measure: true,
      legend: [['--a', 'power level'], ['--c', 'gain'], ['--bad', 'loss']],
      draw(cv, { A, done }) {
        return ladderPlot(cv, [
          { label: 'Pt', db: A.PtdBm, on: done('dbm') },
          { label: '+Gt (EIRP)', db: A.eirpdBm, on: done('dbm') },
          { label: '−Lfs', db: A.eirpdBm - A.Lfs, on: done('loss') },
          { label: '+Gr = Pr', db: A.PrdBm, on: done('grdb') },
        ], { note: 'Express the powers in dBm to start the ladder.' });
      },
    },
  ],

  controls: [{ id: 'f', label: 'frequency (MHz)', min: 50, max: 2000, step: 10, init: p => p.f / 1e6 }],
  readout: ({ p, v, fin }) => {
    if (!fin) return 'The slider unlocks at the end.';
    const A = solve({ ...p, f: v.f * 1e6 });
    return `f = ${nt(v.f, 4)} MHz   Lfs = ${nt(A.Lfs, 4)} dB   Gr needed = ${nt(A.GrdB, 4)} dB\n(twice the frequency: 6 dB more loss with the same lunar antenna gain)`;
  },
  controlsNote: 'Slide the frequency: with the lunar antenna\'s gain held fixed, every doubling of f adds 6 dB of path loss that the dish on Earth must make up.',

  remember: [
    r`Friis in dB, solved for the receiver: \(G_r=P_r-P_t-G_t+L_{\text{fs}}\), powers in dBm.`,
    r`\(L_{\text{fs}}=20\log_{10}(4\pi r/\lambda)\) with \(r\) and \(\lambda\) in metres: convert miles first (1 mile = 1.609 km).`,
    r`dB back to a ratio: \(10^{\text{dB}/10}\).`,
  ],
};
