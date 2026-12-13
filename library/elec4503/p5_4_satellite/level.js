// ELEC 4503 practice 5.4: a satellite downlink (Friis), worked as a dB budget from the transmitter to the ground.
import { F, W, n, nt, pick } from '../../../playground/kit.js';
import { C, dB, ladderPlot, sci, watts } from '../links.js';

const r = String.raw;

function solve(p) {
  const lam = C / p.f, Lfs = 20 * Math.log10(4 * Math.PI * p.r / lam), PtdBm = dB(p.Pt * 1000);
  const PrdBm = PtdBm + p.Gt + p.Gr - Lfs, Pr = 10 ** (PrdBm / 10) / 1000;
  return { lam, Lfs, PtdBm, eirpdBm: PtdBm + p.Gt, PrdBm, Pr, PrpW: Pr * 1e12 };
}

export default {
  id: 'p5_4',
  title: 'Satellite downlink',
  source: 'Practice §5 Prob 4',
  tagline: 'Hundreds of watts leave the satellite and a few picowatts reach the dish: a link budget keeps the 200 dB in view.',
  params: {
    pdfLabel: 'Practice numbers',
    pdf: { Pt: 320, Gt: 40, f: 15e9, Gr: 32, r: 24567e3 },
    remix: rng => ({ Pt: pick(rng, [20, 50, 100, 200, 320]), Gt: pick(rng, [30, 35, 40]), f: pick(rng, [4e9, 6e9, 12e9, 15e9, 20e9]), Gr: pick(rng, [25, 32, 40, 45]), r: pick(rng, [20000, 24567, 35786, 40000]) * 1e3 }),
  },
  key: { PrpW: 21.29, PrdBm: -76.72 },
  solve,

  problem: p => r`<p>An antenna on a satellite in synchronous orbit transmits ${nt(p.Pt, 4)} W with a gain of ${p.Gt} dB at ${nt(p.f / 1e9, 3)} GHz.
    Find the power received by an antenna with a gain of ${p.Gr} dB at a range of ${(p.r / 1000).toLocaleString('en-US')} km.</p>`,

  intro: r`A geostationary satellite sits tens of thousands of kilometres up, and its transmitter is limited by solar power to hundreds of watts.
    Over that range the free-space loss is around 200 dB, so the received power is in picowatts: that is why ground stations use big dishes and low-noise receivers.
    The Friis equation sizes the link, and in dB it is a sum: \(P_r=P_t+G_t+G_r-L_{\text{fs}}\), with the powers in dBm.`,
  insights: {
    lam: (p, A) => r`\(\lambda=${n(A.lam * 100)}\) cm: the ${(p.r / 1000).toLocaleString('en-US')} km range is \(${sci(p.r / A.lam, 3)}\) wavelengths, which is what the path loss counts.`,
    ptdbm: (p, A) => r`\(P_t=${n(A.PtdBm)}\) dBm. With the ${p.Gt} dB antenna the satellite's EIRP is ${nt(A.eirpdBm, 4)} dBm (${watts(10 ** (A.eirpdBm / 10) / 1000)}): the power an isotropic source would need to make the same beam.`,
    loss: (p, A) => r`\(L_{\text{fs}}=${n(A.Lfs)}\) dB: the signal is divided by \(${sci(10 ** (A.Lfs / 10), 3)}\). The two antennas together win back only ${p.Gt + p.Gr} dB of it.`,
    prdbm: (p, A) => r`\(P_r=${n(A.PrdBm)}\) dBm. Whether that is enough depends on the receiver's noise: a 1 MHz channel at room temperature has a thermal noise floor near −114 dBm, so this signal sits ${nt(Math.abs(A.PrdBm + 114), 3)} dB ${A.PrdBm > -114 ? 'above' : 'below'} it before any receiver noise figure or fading.`,
    prw: (p, A) => r`\(P_r=${n(A.PrpW)}\) pW, from ${nt(p.Pt, 4)} W sent: a fraction \(${sci(A.Pr / p.Pt, 3)}\). Every 3 dB of extra dish gain doubles it.`,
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
        work: [r`free space, so \(v=c=3\times10^8\) m/s`, r`\(\lambda=\dfrac{c}{f}=\dfrac{3\times10^8}{${sci(p.f)}}=${n(A.lam)}\) m`],
        therefore: r`\(\lambda=${n(A.lam)}\) m.`,
      }),
    },
    {
      id: 'ptdbm', title: 'Transmitted power in dBm',
      do: p => r`Express the transmitted power, ${nt(p.Pt, 4)} W, in dBm.`,
      formula: { sheet: 'c.dbm', near: ['c.db', 'c.s11', 'tl.loss'] },
      fields: [F('PtdBm', r`\(P_t\)`, (p, A) => A.PtdBm, { unit: 'dBm' })],
      mistakes: [
        { when: (v, p, A) => Math.abs(v.PtdBm - dB(p.Pt)) < 0.05, say: 'That is dBW (relative to 1 W). dBm is relative to 1 mW: convert the power to mW first.' },
        { when: (v, p, A) => Math.abs(v.PtdBm - 2 * A.PtdBm) < 0.1, say: r`Power uses \(10\log_{10}\), not \(20\log_{10}\).` },
      ],
      hints: [p => r`The dBm line, with \(P=${n(p.Pt * 1000)}\) mW.`],
      working: (p, A) => W({
        given: r`\(P_t=${nt(p.Pt, 4)}\) W \(=${n(p.Pt * 1000)}\) mW`,
        need: r`\(P_t\) in dBm`,
        formulas: r`\(\text{dBm}=10\log_{10}(P/1\ \text{mW})\) (sheet §1)`,
        work: r`\(P_t=10\log_{10}\dfrac{${n(p.Pt * 1000)}\ \text{mW}}{1\ \text{mW}}=10\log_{10}(${n(p.Pt * 1000)})=${n(A.PtdBm)}\) dBm`,
        therefore: r`\(P_t=${n(A.PtdBm)}\) dBm.`,
      }),
      draws: 'The transmitter and its EIRP start the ladder.', pulse: ['ladder'],
    },
    {
      id: 'loss', title: 'Free-space path loss',
      do: p => r`Find the free-space path loss over the ${(p.r / 1000).toLocaleString('en-US')} km, in dB.`,
      formula: { sheet: 'friis.lfs', near: ['friis.pr', 'tl.loss', 'c.db'] },
      fields: [F('Lfs', r`\(L_{\text{fs}}\)`, (p, A) => A.Lfs, { unit: 'dB' })],
      mistakes: [
        { when: (v, p, A) => Math.abs(v.Lfs - A.Lfs / 2) < 0.02 * A.Lfs, say: r`The Friis factor is squared, so its dB value uses \(20\log_{10}\), not \(10\log_{10}\).` },
        { when: (v, p, A) => Math.abs(v.Lfs - (A.Lfs - 60)) < 0.3, say: 'The range is in km: convert it to metres, like the wavelength.' },
      ],
      hints: [(p, A) => r`Free-space loss line with \(r=${sci(p.r)}\) m (metres, like \(\lambda\)) and \(\lambda=${n(A.lam)}\) m.`],
      working: (p, A) => W({
        given: r`\(r=${(p.r / 1000).toLocaleString('en-US').replace(/,/g, '{,}')}\) km \(=${sci(p.r)}\) m, \(\lambda=${n(A.lam)}\) m`,
        need: r`\(L_{\text{fs}}\) in dB`,
        formulas: r`free-space loss (dB) \(=20\log_{10}(4\pi r/\lambda)\) (sheet §6)`,
        work: [r`\(\dfrac{4\pi r}{\lambda}=\dfrac{4\pi(${sci(p.r)})}{${n(A.lam)}}=${sci(4 * Math.PI * p.r / A.lam)}\)`,
          r`\(L_{\text{fs}}=20\log_{10}(${sci(4 * Math.PI * p.r / A.lam)})=${n(A.Lfs)}\) dB`],
        therefore: r`\(L_{\text{fs}}=${n(A.Lfs)}\) dB.`,
      }),
      draws: 'The path loss is on the ladder.', pulse: ['ladder'],
    },
    {
      id: 'prdbm', title: 'Received power in dBm',
      do: r`Find the received power in dBm.`,
      formula: { sheet: 'friis.pr', near: ['friis.lfs', 'c.db', 'tl.power'] },
      fields: [F('PrdBm', r`\(P_r\)`, (p, A) => A.PrdBm, { unit: 'dBm' })],
      mistakes: [
        { when: (v, p, A) => Math.abs(v.PrdBm - (A.PrdBm - 30)) < 0.3, say: 'That is in dBW. dBm is 30 dB higher than dBW.' },
        { when: (v, p, A) => Math.abs(v.PrdBm - (A.PrdBm + 2 * A.Lfs)) < 0.5, say: 'The path loss is a loss: subtract it.' },
        { when: (v, p, A) => Math.abs(v.PrdBm - (A.PrdBm - p.Gr)) < 0.3 || Math.abs(v.PrdBm - (A.PrdBm - p.Gt)) < 0.3, say: 'Both antennas add their gain: the transmitter and the receiver.' },
      ],
      hints: [r`Take \(10\log_{10}\) of the whole Friis equation: each factor becomes a term in dB or dBm, and \((\lambda/4\pi r)^2\) becomes minus the free-space loss.`],
      working: (p, A) => W({
        given: r`\(P_t=${n(A.PtdBm)}\) dBm, \(G_t=${p.Gt}\) dB, \(G_r=${p.Gr}\) dB, \(L_{\text{fs}}=${n(A.Lfs)}\) dB`,
        need: r`\(P_r\) in dBm`,
        formulas: [r`\(P_r=P_tG_tG_r\left(\dfrac{\lambda}{4\pi r}\right)^2\) \(\times(1-|\Gamma_t|^2)(1-|\Gamma_r|^2)|\hat{\mathbf{u}}_t\cdot\hat{\mathbf{u}}_r|^2\) (sheet §6)`,
          r`free-space loss (dB) \(=20\log_{10}(4\pi r/\lambda)\) (sheet §6)`],
        work: [r`matched, aligned antennas: the \(\Gamma\) and polarization factors are 1, so \(P_r=P_tG_tG_r\left(\dfrac{\lambda}{4\pi r}\right)^2\)`,
          r`log rules: \(\log_{10}(ab)=\log_{10}a+\log_{10}b\), \(\ \log_{10}x^2=2\log_{10}x\), \(\ \log_{10}(1/x)=-\log_{10}x\)`,
          r`take \(10\log_{10}\) of both sides and split the product:`,
          r`\(10\log_{10}P_r=10\log_{10}P_t+10\log_{10}G_t\)`,
          r`\(\qquad+10\log_{10}G_r+20\log_{10}\dfrac{\lambda}{4\pi r}\)`,
          r`\(20\log_{10}\dfrac{\lambda}{4\pi r}=-20\log_{10}\dfrac{4\pi r}{\lambda}=-L_{\text{fs}}\)`,
          r`subtract \(10\log_{10}(1\ \text{mW})\) on both sides to put both powers in dBm: \(P_r=P_t+G_t+G_r-L_{\text{fs}}\)`,
          r`\(P_r=${n(A.PtdBm)}+${p.Gt}+${p.Gr}-${n(A.Lfs)}=${n(A.PrdBm)}\) dBm`],
        therefore: r`\(P_r=${n(A.PrdBm)}\) dBm.`,
      }),
      draws: 'The ladder reaches the ground station.', pulse: ['ladder'],
    },
    {
      id: 'prw', title: 'Received power in picowatts',
      do: r`Express the received power in pW.`,
      formula: { sheet: 'c.dbm', near: ['c.db', 'c.s11', 'tl.loss'] },
      fields: [F('PrpW', r`\(P_r\)`, (p, A) => A.PrpW, { unit: 'pW' })],
      mistakes: [
        { when: (v, p, A) => Math.abs(v.PrpW - A.Pr) < 0.02 * A.Pr, say: 'That is in watts. 1 pW = 10⁻¹² W.' },
        { when: (v, p, A) => Math.abs(v.PrpW - A.PrpW * 1000) < 0.02 * A.PrpW * 1000, say: 'dBm is relative to 1 mW, not 1 W: the antilog gives milliwatts.' },
        { when: (v, p, A) => { const x = 10 ** (A.PrdBm / 20) * 1e9; return Math.abs(v.PrpW - x) < 0.02 * x; }, say: r`Power: divide the dB value by 10, not 20.` },
      ],
      hints: [r`Solve the dBm line for \(P\): undo the \(10\log_{10}\). Then \(1\ \text{mW}=10^9\) pW.`],
      working: (p, A) => W({
        given: r`\(P_r=${n(A.PrdBm)}\) dBm`,
        need: r`\(P_r\) in pW`,
        formulas: r`\(\text{dBm}=10\log_{10}(P/1\ \text{mW})\) (sheet §1)`,
        work: [r`divide by 10: \(\log_{10}(P/1\ \text{mW})=\text{dBm}/10\)`,
          r`rule: \(\log_{10}y=x\ \Leftrightarrow\ y=10^{x}\)`,
          r`so \(P=(1\ \text{mW})\times10^{\text{dBm}/10}\)`,
          r`\(P_r=10^{${n(A.PrdBm)}/10}\ \text{mW}=${sci(A.Pr * 1000)}\) mW`,
          r`\(\qquad=${sci(A.Pr)}\) W`,
          r`\(P_r=${sci(A.Pr)}\times10^{12}\) pW \(=${n(A.PrpW)}\) pW`],
        therefore: r`the ground station receives \(P_r=${n(A.PrpW)}\) pW.`,
      }),
    },
  ],

  plots: [
    {
      id: 'ladder', title: 'The downlink budget in dBm, from the satellite to the ground', h: 300, hover: 'xy', measure: true,
      legend: [['--a', 'power level'], ['--c', 'gain'], ['--bad', 'loss']],
      draw(cv, { A, done }) {
        return ladderPlot(cv, [
          { label: 'Pt', db: A.PtdBm, on: done('ptdbm') },
          { label: '+Gt (EIRP)', db: A.eirpdBm, on: done('ptdbm') },
          { label: '−Lfs', db: A.eirpdBm - A.Lfs, on: done('loss') },
          { label: '+Gr = Pr', db: A.PrdBm, on: done('prdbm') },
        ], { note: 'Express Pt in dBm to start the ladder.' });
      },
    },
  ],

  controls: [{ id: 'r', label: 'range (km)', min: 1000, max: 40000, step: 100, init: p => p.r / 1000 }],
  readout: ({ p, v, fin }) => {
    if (!fin) return 'The slider unlocks at the end.';
    const A = solve({ ...p, r: v.r * 1000 });
    return `r = ${nt(v.r, 5)} km   Lfs = ${nt(A.Lfs, 4)} dB   Pr = ${nt(A.PrdBm, 4)} dBm (${watts(A.Pr)})\n(twice the range: 6 dB less, a quarter of the power)`;
  },
  controlsNote: 'Slide the range from low orbit to beyond geostationary: every doubling costs 6 dB.',

  remember: [
    r`Friis in dB: \(P_r=P_t+G_t+G_r-L_{\text{fs}}\), powers in dBm, \(L_{\text{fs}}=20\log_{10}(4\pi r/\lambda)\) with \(r\) and \(\lambda\) in the same unit.`,
    r`dBm: \(10\log_{10}(P/1\ \text{mW})\); dBW is 30 dB lower. Back: \(P=10^{\text{dBm}/10}\) mW.`,
  ],
};
