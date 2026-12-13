// ELEC 4503 practice 5.10: bistatic radar (transmitter and receiver at different sites), the minimum transmitted power.
import { F, W, n, nt, pick } from '../../../playground/kit.js';
import { C, dB, fromdB, ladderPlot, bistaticSketch, sci, FBIST } from '../links.js';

const r = String.raw;
const near = (x, y) => Number.isFinite(x) && Math.abs(x - y) < 0.02 * Math.abs(y);

function solve(p) {
  const r1 = p.up, r2 = Math.hypot(p.base, p.up), lam = C / p.f, GtL = fromdB(p.Gt), GrL = fromdB(p.Gr);
  const k = (4 * Math.PI) ** 3, num = p.Pr * k * r1 ** 2 * r2 ** 2, den = GtL * GrL * lam ** 2 * p.sigma, Pt = num / den;
  const Ae = (GrL * lam ** 2) / (4 * Math.PI);
  const PtdBW = dB(Pt), eirpdBW = PtdBW + p.Gt, densT = eirpdBW - dB(4 * Math.PI * r1 ** 2), scat = densT + dB(p.sigma);
  const densR = scat - dB(4 * Math.PI * r2 ** 2), PrdBW = dB(p.Pr);
  return { r1, r2, r2km: r2 / 1000, lam, GtL, GrL, k, num, den, Pt, PtkW: Pt / 1000, Ae, PtdBW, eirpdBW, densT, scat, densR, PrdBW };
}

const SHAPES = [[4, 3], [3, 4], [8, 6], [6, 8], [12, 5], [5, 12]];

export default {
  id: 'p5_10',
  title: 'Bistatic radar',
  source: 'Practice §5 Prob 10',
  tagline: 'Out to the target over one path, back to a different receiver over another: the radar equation with r₁²r₂² in place of r⁴.',
  params: {
    pdfLabel: 'Practice numbers',
    pdf: { base: 4e3, up: 3e3, sigma: 2.4, f: 5e9, Gt: 36, Gr: 20, Pr: 8e-12 },
    remix: rng => {
      const [b, u] = pick(rng, SHAPES);
      const p = { base: b * 1e3, up: u * 1e3, sigma: pick(rng, [0.5, 1, 2.4, 5, 10]), f: pick(rng, [3e9, 5e9, 10e9]), Gt: pick(rng, [30, 33, 36, 40]), Gr: pick(rng, [15, 20, 25]), Pr: pick(rng, [1, 2, 5, 8, 10]) * 1e-12 };
      const Pt = solve(p).Pt;
      return Pt > 10 && Pt < 1e6 ? p : null;
    },
  },
  key: { PtkW: 1.038 },
  solve,

  problem: p => r`<p>In the bistatic radar system shown in the sketch, the ground-based transmitting and receiving antennas are ${nt(p.base / 1000, 3)} km apart,
    and a target of cross section ${p.sigma} m² is ${nt(p.up / 1000, 3)} km directly above the transmitting antenna. At ${nt(p.f / 1e9, 3)} GHz,
    with \(G_{dt}=${p.Gt}\) dB and \(G_{dr}=${p.Gr}\) dB, find the minimum radiated power needed to obtain a return power of \(${sci(p.Pr)}\) W.</p>`,

  intro: r`A bistatic radar puts the receiver somewhere else than the transmitter: a quiet receiver that cannot be located by its emissions, or a fence of receivers watching one illuminator.
    The physics is the same as for a monostatic radar, but the two trips have different lengths. Out to the target the beam spreads over \(4\pi r_1^2\); the target re-radiates
    what its cross section \(\sigma\) catches, and that spreads over \(4\pi r_2^2\) on the way to the receiver, whose aperture \(A_e=G_r\lambda^2/4\pi\) catches the last bit.
    So the \(r^4\) of the one-antenna radar becomes \(r_1^2r_2^2\), and the first job is the geometry.`,
  insights: {
    r2: (p, A) => r`\(r_2=${n(A.r2km)}\) km, longer than the outbound \(r_1=${nt(A.r1 / 1000, 3)}\) km. The received power depends on the product \(r_1^2r_2^2=${sci(A.r1 ** 2 * A.r2 ** 2, 3)}\) m⁴:
      moving the receiver closer to the target pays exactly as much as moving the transmitter closer.`,
    lam: (p, A) => r`\(\lambda=${n(A.lam)}\) m. The \(\lambda^2\) in the radar equation comes from the receiving aperture \(A_e=G_r\lambda^2/4\pi=${n(A.Ae)}\) m²: at a fixed gain, a shorter wavelength means a smaller antenna that catches less.`,
    g: (p, A) => r`\(G_t=${n(A.GtL)}\) and \(G_r=${n(A.GrL)}\): together ${p.Gt + p.Gr} dB. Every dB of gain at either end saves a dB of transmitter power, which is why radars use big dishes.`,
    pt: (p, A) => r`\(P_t=${n(A.PtkW)}\) kW (${nt(A.PtdBW, 4)} dBW) to get \(${sci(p.Pr)}\) W back: the two spreading losses cost ${nt(dB(4 * Math.PI * A.r1 ** 2), 4)} dB and ${nt(dB(4 * Math.PI * A.r2 ** 2), 4)} dB,
      while the target's ${p.sigma} m² wins back only ${nt(dB(p.sigma), 3)} dB. Doubling both ranges would need 12 dB (16 times) more power.`,
  },

  steps: [
    {
      id: 'r2', title: 'Target to receiver',
      do: r`How far is the target from the receiving antenna?`,
      formula: FBIST(),
      fields: [F('r2km', r`\(r_2\)`, (p, A) => A.r2km, { unit: 'km' })],
      mistakes: [
        { when: (v, p) => near(v.r2km, (p.base + p.up) / 1000), say: 'The scattered ray is the hypotenuse of the triangle: do not add the two legs.' },
        { when: (v, p) => near(v.r2km, p.base / 1000), say: 'That is the distance along the ground. The echo starts at the target, high above the transmitter.' },
      ],
      hints: [p => r`The bistatic line needs \(r_2\), target to receiver. Transmitter, receiver and target make a right triangle: legs of ${nt(p.base / 1000, 3)} km along the ground and ${nt(p.up / 1000, 3)} km up.`],
      working: (p, A) => W({
        given: r`\(d=${nt(p.base / 1000, 3)}\) km between the antennas, \(r_1=${nt(p.up / 1000, 3)}\) km straight up`,
        need: r`\(r_2\), target to receiver`,
        formulas: r`\(\dfrac{P_r}{P_t}=\dfrac{G_TG_R\lambda^2\sigma}{(4\pi)^3r_1^2r_2^2}\) (sheet §6): \(r_1\) transmitter to target, \(r_2\) target to receiver`,
        work: [r`the target is straight above the transmitter, so the ground (\(d\)) and \(r_1\) meet at a right angle, and \(r_2\) is the hypotenuse`,
          r`Pythagoras: \(\text{hypotenuse}^2=\text{leg}_1^2+\text{leg}_2^2\)`,
          r`so \(r_2^2=d^2+r_1^2\) and \(r_2=\sqrt{d^2+r_1^2}\)`,
          r`\(r_2=\sqrt{${nt(p.base / 1000, 3)}^2+${nt(p.up / 1000, 3)}^2}=\sqrt{${n((p.base / 1000) ** 2 + (p.up / 1000) ** 2)}}=${n(A.r2km)}\) km`],
        therefore: r`the echo travels \(r_2=${n(A.r2km)}\) km to the receiver.`,
      }),
      draws: 'The scattered path r2 is drawn on the sketch.', pulse: ['geo'],
    },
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
      do: p => r`Convert \(G_{dt}=${p.Gt}\) dB and \(G_{dr}=${p.Gr}\) dB to power ratios.`,
      formula: { sheet: 'c.db', near: ['c.dbm', 'c.s11', 'tl.loss'] },
      fields: [F('GtL', r`\(G_t\)`, (p, A) => A.GtL), F('GrL', r`\(G_r\)`, (p, A) => A.GrL)],
      mistakes: [{ when: (v, p) => near(v.GtL, 10 ** (p.Gt / 20)), say: r`Gain is a power ratio: \(G=10^{G_{\text{dB}}/10}\), not \(/20\).` }],
      hints: [p => r`Use the decibel line the other way, from \(G_{\text{dB}}\) to \(G\), for ${p.Gt} dB and ${p.Gr} dB.`],
      working: (p, A) => W({
        given: r`\(G_{dt}=${p.Gt}\) dB, \(G_{dr}=${p.Gr}\) dB`,
        need: r`both gains as power ratios`,
        formulas: r`\(G_{\text{dB}}=10\log_{10}G\ \text{ so }\ G=10^{G_{\text{dB}}/10}\) (sheet §1)`,
        work: [r`\(G_t=10^{${p.Gt}/10}=10^{${n(p.Gt / 10)}}=${n(A.GtL)}\)`, r`\(G_r=10^{${p.Gr}/10}=10^{${n(p.Gr / 10)}}=${n(A.GrL)}\)`],
        therefore: r`\(G_t=${n(A.GtL)}\) and \(G_r=${n(A.GrL)}\).`,
      }),
      draws: 'The receiver end of the ladder is drawn: the density the receiving antenna needs.', pulse: ['ladder'],
    },
    {
      id: 'pt', title: 'Minimum radiated power',
      do: p => r`Find the minimum radiated power that returns \(${sci(p.Pr)}\) W to the receiver.`,
      formula: FBIST(),
      fields: [F('PtkW', r`\(P_t\)`, (p, A) => A.PtkW, { unit: 'kW' })],
      mistakes: [
        { when: (v, p, A) => near(v.PtkW, A.Pt), say: 'That is in watts. This box wants kW.' },
        { when: (v, p, A) => near(v.PtkW, A.PtkW * (A.r1 / A.r2) ** 2), say: r`The two paths differ: use \(r_1^2r_2^2\), not \(r_1^4\).` },
        { when: (v, p, A) => near(v.PtkW, A.PtkW * (A.r2 / A.r1) ** 2), say: r`The two paths differ: use \(r_1^2r_2^2\), not \(r_2^4\).` },
        { when: (v, p, A) => near(v.PtkW, A.PtkW * Math.sqrt(A.GtL * A.GrL)), say: r`Gains are power ratios: \(10^{\text{dB}/10}\), not \(/20\).` },
        { when: (v, p, A) => near(v.PtkW, A.PtkW / (4 * Math.PI)), say: r`The constant is \((4\pi)^3\): one \(4\pi\) for each spreading sphere and one in the receiving aperture \(A_e=G_r\lambda^2/4\pi\).` },
      ],
      hints: [(p, A) => r`Solve the bistatic radar line for \(P_t\), with the gains as ratios, \(r_1=${n(A.r1)}\) m and \(r_2\) in metres.`],
      working: (p, A) => W({
        given: r`\(P_r=${sci(p.Pr)}\) W, \(r_1=${n(A.r1)}\) m, \(r_2=${n(A.r2)}\) m, \(G_t=${n(A.GtL)}\), \(G_r=${n(A.GrL)}\), \(\lambda=${n(A.lam)}\) m, \(\sigma=${p.sigma}\) m²`,
        need: r`the minimum \(P_t\)`,
        formulas: r`\(\dfrac{P_r}{P_t}=\dfrac{G_TG_R\lambda^2\sigma}{(4\pi)^3r_1^2r_2^2}\) (sheet §6)`,
        work: [
          r`\(G_T=G_t\), \(G_R=G_r\); multiply both sides by \(\dfrac{P_t(4\pi)^3r_1^2r_2^2}{G_tG_r\lambda^2\sigma}\):`,
          r`\(P_t=\dfrac{P_r(4\pi)^3r_1^2r_2^2}{G_tG_r\lambda^2\sigma}\)`,
          r`\((4\pi)^3=${n(A.k)}\)`,
          r`numerator: \((${sci(p.Pr)})(${n(A.k)})(${n(A.r1)})^2(${n(A.r2)})^2=${sci(A.num)}\)`,
          r`denominator: \((${n(A.GtL)})(${n(A.GrL)})(${n(A.lam)})^2(${p.sigma})=${n(A.den)}\)`,
          r`\(P_t=\dfrac{${sci(A.num)}}{${n(A.den)}}=${n(A.Pt)}\) W`,
        ],
        therefore: r`at least \(P_t=${n(A.PtkW)}\) kW must be radiated.`,
      }),
      draws: 'The ladder reaches the transmitter: every gain and loss along the two paths.', pulse: ['ladder'],
    },
  ],

  plots: [
    {
      id: 'geo', title: 'The geometry (Tx, Rx and the target)', h: 280, hover: 'xy', measure: true,
      legend: [['--a', 'incident path r1'], ['--d', 'scattered path r2']],
      draw(cv, { p, v, done, fin }) {
        return bistaticSketch(cv, { base: p.base, up: fin ? v.up * 1000 : p.up, sigma: p.sigma, showR2: done('r2') });
      },
    },
    {
      id: 'ladder', title: 'The two paths in dB (re 1 W; re 1 W/m² for the densities)', h: 340, hover: 'xy', measure: true,
      legend: [['--a', 'level'], ['--c', 'gain'], ['--bad', 'loss']],
      draw(cv, { A, done }) {
        const all = done('pt');
        return ladderPlot(cv, [
          { label: 'Pt', db: A.PtdBW, on: all },
          { label: '+Gt', db: A.eirpdBW, on: all },
          { label: '÷4πr1²', db: A.densT, on: all },
          { label: '×σ', db: A.scat, on: all },
          { label: '÷4πr2²', db: A.densR, on: done('g') },
          { label: '×Ae = Pr', db: A.PrdBW, on: true },
        ], { yl: 'dB' });
      },
    },
  ],

  controls: [{ id: 'up', label: 'target height (km)', min: 0.5, max: 20, step: 0.5, init: p => p.up / 1000 }],
  readout: ({ p, v, fin }) => {
    if (!fin) return 'The slider unlocks at the end.';
    const A = solve({ ...p, up: v.up * 1000 });
    return `target ${nt(v.up, 3)} km up:  r1 = ${nt(A.r1 / 1000, 3)} km   r2 = ${nt(A.r2km, 4)} km   Pt = ${nt(A.PtkW, 4)} kW`;
  },
  controlsNote: 'Slide the target up: both r1 and r2 grow, so the power needed climbs faster than r1² alone.',

  remember: [
    r`Bistatic radar: \(P_r=\dfrac{P_tG_tG_r\lambda^2\sigma}{(4\pi)^3r_1^2r_2^2}\). With one antenna (\(r_1=r_2=r\), \(G_t=G_r=G\)) it is the usual \(r^4\) radar equation.`,
    r`Out: density \(P_tG_t/4\pi r_1^2\); the target re-radiates \(\sigma\) times that; back: spread over \(4\pi r_2^2\), caught by \(A_e=G_r\lambda^2/4\pi\).`,
    r`Gains in dB to ratios: \(10^{\text{dB}/10}\).`,
  ],
};
