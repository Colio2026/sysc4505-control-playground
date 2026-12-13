// ELEC 4503 practice 5.6: measuring the gain of two identical antennas in an anechoic chamber (Friis solved for G).
import { F, W, n, nt, pick } from '../../../playground/kit.js';
import { C, dB, fromdB, ladderPlot, sci } from '../links.js';

const r = String.raw;

function solve(p) {
  const lam = C / p.f, ratio = fromdB(-p.down), x = 4 * Math.PI * p.d / lam, Lfs = 20 * Math.log10(x);
  const G = Math.sqrt(ratio) * x, GdB = dB(G);
  return { lam, ratio, x, Lfs, G, GdB };
}

export default {
  id: 'p5_6',
  title: 'Gain measurement in an anechoic chamber',
  source: 'Practice §5 Prob 6',
  tagline: 'Measure the link, know the distance: two identical antennas give their own gain away.',
  params: {
    pdfLabel: 'Practice numbers',
    pdf: { d: 12, f: 5e9, down: 30 },
    remix: rng => ({ d: pick(rng, [3, 5, 10, 12, 20]), f: pick(rng, [2e9, 5e9, 10e9, 18e9]), down: pick(rng, [20, 25, 30, 35, 40]) }),
  },
  key: { G: 79.48, GdB: 19.00 },
  solve,

  problem: p => r`<p>Two identical antennas in an anechoic chamber are ${nt(p.d, 3)} m apart and aligned for maximum directive gain.
    At ${nt(p.f / 1e9, 3)} GHz, the received power is ${p.down} dB below the transmitted power. Find the gain of the antennas in dB.</p>`,

  intro: r`How is an antenna's gain measured in the first place? In an anechoic chamber the walls absorb every reflection, so the only path is the direct one and
    Friis holds exactly. With two <i>identical</i> antennas facing each other, \(G_t=G_r=G\), and the measured ratio \(P_r/P_t\) together with the known distance and
    wavelength gives \(G\) directly: \(G=\sqrt{P_r/P_t}\,(4\pi d/\lambda)\). This two-antenna method is how antenna data sheets get their gain figures.`,
  insights: {
    lam: (p, A) => r`\(\lambda=${n(A.lam * 100)}\) cm, so the ${nt(p.d, 3)} m chamber is \(${n(p.d / A.lam)}\) wavelengths long. Friis assumes each antenna sits in the other's far field, so a chamber must be many wavelengths (and several antenna sizes) long.`,
    ratio: (p, A) => r`\(P_r/P_t=${sci(A.ratio)}\): only that fraction of the transmitted power is picked up. This is the one number the measurement provides.`,
    loss: (p, A) => r`\(L_{\text{fs}}=${n(A.Lfs)}\) dB over ${nt(p.d, 3)} m. The measured drop is only ${p.down} dB, so the two antennas together must supply \(${n(A.Lfs)}-${p.down}=${n(A.Lfs - p.down)}\) dB.`,
    g: (p, A) => r`\(G=${n(A.G)}\) for each antenna. The square root splits the measured link equally between the two identical antennas; with two different antennas, a third one is needed (the three-antenna method).`,
    gdb: (p, A) => r`\(G=${n(A.GdB)}\) dB, which is half of the ${n(A.Lfs - p.down)} dB the pair supplies. An error of 1 dB in the measured ratio is only 0.5 dB in each antenna's gain.`,
  },

  steps: [
    {
      id: 'lam', title: 'Wavelength',
      do: r`Find the wavelength.`,
      formula: { sheet: 'c.lambda', near: ['c.eta', 'c.db', 'friis.lfs'] },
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
      id: 'ratio', title: 'Received-to-transmitted ratio',
      do: p => r`The received power is ${p.down} dB below the transmitted power. Express \(P_r/P_t\) as a ratio.`,
      formula: { sheet: 'c.db', near: ['c.dbm', 'c.s11', 'tl.loss'] },
      fields: [F('ratio', r`\(P_r/P_t\)`, (p, A) => A.ratio)],
      mistakes: [
        { when: (v, p) => Math.abs(v.ratio - 10 ** (-p.down / 20)) < 0.02 * 10 ** (-p.down / 20), say: r`A power ratio: \(10^{\text{dB}/10}\), not \(/20\).` },
      ],
      hints: [r`"Below" means a negative number of dB, and a power ratio uses \(10\log_{10}\).`],
      working: (p, A) => W({
        given: r`\(P_r\) is ${p.down} dB below \(P_t\)`,
        need: r`\(P_r/P_t\)`,
        formulas: r`\(\text{dB}=10\log_{10}(P_2/P_1)\) (sheet §1)`,
        work: [r`"below" is a negative number of dB: \(10\log_{10}(P_r/P_t)=-${p.down}\)`,
          r`divide by 10: \(\log_{10}(P_r/P_t)=-${n(p.down / 10)}\)`,
          r`rule: \(\log_{10}y=x\ \Leftrightarrow\ y=10^{x}\)`,
          r`\(\dfrac{P_r}{P_t}=10^{-${n(p.down / 10)}}=${sci(A.ratio)}\)`],
        therefore: r`\(P_r/P_t=${sci(A.ratio)}\).`,
      }),
      draws: 'The two ends of the ladder are drawn.', pulse: ['ladder'],
    },
    {
      id: 'loss', title: 'Free-space path loss',
      do: p => r`Find the free-space path loss over the ${nt(p.d, 3)} m, in dB.`,
      formula: { sheet: 'friis.lfs', near: ['friis.pr', 'tl.loss', 'c.db'] },
      fields: [F('Lfs', r`\(L_{\text{fs}}\)`, (p, A) => A.Lfs, { unit: 'dB' })],
      mistakes: [{ when: (v, p, A) => Math.abs(v.Lfs - A.Lfs / 2) < 0.02 * A.Lfs, say: r`The Friis factor is squared, so its dB value uses \(20\log_{10}\), not \(10\log_{10}\).` }],
      hints: [(p, A) => r`Free-space loss line with \(r=d=${n(p.d)}\) m and \(\lambda=${n(A.lam)}\) m.`],
      working: (p, A) => W({
        given: r`\(d=${n(p.d)}\) m, \(\lambda=${n(A.lam)}\) m`,
        need: r`\(L_{\text{fs}}\) in dB`,
        formulas: r`free-space loss (dB) \(=20\log_{10}(4\pi r/\lambda)\) (sheet §6)`,
        work: [r`the range is the separation: \(r=d=${n(p.d)}\) m`, r`\(\dfrac{4\pi r}{\lambda}=\dfrac{4\pi(${n(p.d)})}{${n(A.lam)}}=${n(A.x)}\)`,
          r`\(L_{\text{fs}}=20\log_{10}(${n(A.x)})=${n(A.Lfs)}\) dB`],
        therefore: r`\(L_{\text{fs}}=${n(A.Lfs)}\) dB.`,
      }),
    },
    {
      id: 'g', title: 'Gain of each antenna',
      do: r`Find the gain of each antenna as a ratio.`,
      formula: { sheet: 'friis.pr', near: ['friis.lfs', 'friis.ae', 'radar.bist'] },
      fields: [F('G', r`\(G\)`, (p, A) => A.G)],
      mistakes: [
        { when: (v, p, A) => Math.abs(v.G - A.ratio * A.x) < 0.02 * A.ratio * A.x, say: r`With two identical antennas the measured ratio holds \(G^2\): take the square root of \(P_r/P_t\).` },
        { when: (v, p, A) => Math.abs(v.G - A.G * A.G) < 0.02 * A.G * A.G, say: r`That is \(G_tG_r=G^2\). Each antenna has its square root.` },
        { when: (v, p, A) => Math.abs(v.G - Math.sqrt(A.ratio) / A.x) < 0.02 * Math.sqrt(A.ratio) / A.x, say: r`The factor is \(4\pi d/\lambda\), not its inverse: the gain must make up the path loss.` },
      ],
      hints: [r`In the Friis equation put \(G_t=G_r=G\) (identical antennas, aligned and matched in the chamber), then solve for \(G\).`],
      working: (p, A) => W({
        given: r`\(P_r/P_t=${sci(A.ratio)}\), \(d=${n(p.d)}\) m, \(\lambda=${n(A.lam)}\) m`,
        need: r`\(G\) of each antenna`,
        formulas: r`\(P_r=P_tG_tG_r\left(\dfrac{\lambda}{4\pi r}\right)^2\) \(\times(1-|\Gamma_t|^2)(1-|\Gamma_r|^2)|\hat{\mathbf{u}}_t\cdot\hat{\mathbf{u}}_r|^2\) (sheet §6)`,
        work: [r`aligned, matched antennas: the \(\Gamma\) and polarization factors are 1; identical antennas: \(G_tG_r=G^2\); \(r=d\)`,
          r`divide by \(P_t\): \(\dfrac{P_r}{P_t}=G^2\left(\dfrac{\lambda}{4\pi d}\right)^2\)`,
          r`multiply by \((4\pi d/\lambda)^2\): \(G^2=\dfrac{P_r}{P_t}\left(\dfrac{4\pi d}{\lambda}\right)^2\)`,
          r`square root (\(G>0\)): \(G=\sqrt{\dfrac{P_r}{P_t}}\cdot\dfrac{4\pi d}{\lambda}\)`,
          r`\(\sqrt{P_r/P_t}=\sqrt{${sci(A.ratio)}}=${n(Math.sqrt(A.ratio))}\)`, r`\(\dfrac{4\pi d}{\lambda}=\dfrac{4\pi(${n(p.d)})}{${n(A.lam)}}=${n(A.x)}\)`,
          r`\(G=(${n(Math.sqrt(A.ratio))})(${n(A.x)})=${n(A.G)}\)`],
        therefore: r`each antenna has \(G=${n(A.G)}\).`,
      }),
    },
    {
      id: 'gdb', title: 'Gain in dB',
      do: r`Express that gain in dB.`,
      formula: { sheet: 'c.db', near: ['c.dbm', 'c.s11', 'tl.loss'] },
      fields: [F('GdB', r`\(G\)`, (p, A) => A.GdB, { unit: 'dB' })],
      mistakes: [{ when: (v, p, A) => Math.abs(v.GdB - 2 * A.GdB) < 0.1, say: r`Gain is a power ratio: \(10\log_{10}G\), not \(20\log_{10}\).` }],
      hints: [r`The decibel line for a gain. Check: in dB, \(2G_{\text{dB}}=L_{\text{fs}}-(\text{drop in dB})\).`],
      working: (p, A) => W({
        given: r`\(G=${n(A.G)}\)`,
        need: r`\(G\) in dB`,
        formulas: r`\(G_{\text{dB}}=10\log_{10}G\) (sheet §1)`,
        work: [r`\(G_{\text{dB}}=10\log_{10}(${n(A.G)})=${n(A.GdB)}\) dB`,
          r`log rules: \(\log_{10}(ab)=\log_{10}a+\log_{10}b\), \(\ \log_{10}x^2=2\log_{10}x\), \(\ \log_{10}(1/x)=-\log_{10}x\)`,
          r`check: \(10\log_{10}\) of \(\dfrac{P_r}{P_t}=G^2\left(\dfrac{\lambda}{4\pi d}\right)^2\) gives \(-${p.down}=2G_{\text{dB}}-L_{\text{fs}}\)`,
          r`\(G_{\text{dB}}=\tfrac12(${n(A.Lfs)}-${p.down})=${n((A.Lfs - p.down) / 2)}\) dB`],
        therefore: r`each antenna has a gain of \(${n(A.GdB)}\) dB.`,
      }),
      draws: 'The ladder is complete: both gains and the path loss.', pulse: ['ladder'],
    },
  ],

  plots: [
    {
      id: 'ladder', title: 'The chamber link in dB relative to the transmitted power', h: 300, hover: 'xy', measure: true,
      legend: [['--a', 'power level'], ['--c', 'gain'], ['--bad', 'loss']],
      draw(cv, { p, A, done }) {
        return ladderPlot(cv, [
          { label: 'Pt (reference)', db: 0, on: true },
          { label: '+G', db: A.GdB, on: done('gdb') },
          { label: '−Lfs', db: A.GdB - A.Lfs, on: done('gdb') },
          { label: '+G = Pr', db: -p.down, on: done('ratio') },
        ], { yl: 'dB re Pt' });
      },
    },
  ],

  controls: [{ id: 'd', label: 'separation (m)', min: 2, max: 30, step: 0.5, init: p => p.d }],
  readout: ({ p, v, fin }) => {
    if (!fin) return 'The slider unlocks at the end.';
    const A = solve(p), Lfs = 20 * Math.log10(4 * Math.PI * v.d / A.lam);
    return `d = ${nt(v.d, 3)} m   Lfs = ${nt(Lfs, 4)} dB   Pr/Pt = ${nt(2 * A.GdB - Lfs, 4)} dB\n(same antennas, G = ${nt(A.GdB, 4)} dB: the reading changes, the gain does not)`;
  },
  controlsNote: 'Move the antennas apart: the measured ratio drops 6 dB per doubling, but the gain worked out from it stays the same.',

  remember: [
    r`Two identical antennas: Friis with \(G_t=G_r=G\) gives \(G=\sqrt{P_r/P_t}\,(4\pi d/\lambda)\). In dB: \(2G=L_{\text{fs}}+(P_r-P_t)\).`,
    r`"\(N\) dB below" means \(P_r/P_t=10^{-N/10}\).`,
  ],
};
