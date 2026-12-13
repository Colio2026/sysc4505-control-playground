// ELEC 4503 practice 5.8: the power a radar target intercepts (the first half of the radar equation).
import { F, W, n, nt, pick } from '../../../playground/kit.js';
import { C, dB, fromdB, ladderPlot, sci, FDENS, FCAPT } from '../links.js';

const r = String.raw;

function solve(p) {
  const G = fromdB(p.GdB), lam = C / p.f, dens = (p.Pt * G) / (4 * Math.PI * p.r ** 2), Pc = p.sigma * dens;
  return { G, lam, dens, Pc, PtdBW: dB(p.Pt), eirpdBW: dB(p.Pt * G), densdB: dB(dens), PcdBW: dB(Pc) };
}

export default {
  id: 'p5_8',
  title: 'Power intercepted by a target',
  source: 'Practice §5 Prob 8',
  tagline: 'Half of the radar equation: the beam spreads over a sphere, and the target catches the share that falls on its cross section.',
  params: {
    pdfLabel: 'Practice numbers',
    pdf: { f: 4e9, GdB: 30, Pt: 80e3, r: 10e3, sigma: 12 },
    remix: rng => ({ f: pick(rng, [1e9, 3e9, 4e9, 10e9]), GdB: pick(rng, [25, 30, 35, 40]), Pt: pick(rng, [10, 50, 80, 100, 200]) * 1e3, r: pick(rng, [2, 5, 10, 20, 50]) * 1e3, sigma: pick(rng, [0.5, 1, 2, 5, 12, 20]) }),
  },
  key: { Pc: 0.7639 },
  solve,

  problem: p => r`<p>A monostatic radar operating at ${nt(p.f / 1e9, 3)} GHz has an antenna with a directive gain of ${p.GdB} dB and transmits ${nt(p.Pt / 1000, 4)} kW.
    A target at ${nt(p.r / 1000, 4)} km has a radar cross section of ${p.sigma} m². Find the power intercepted by the target.</p>`,

  intro: r`A radar's signal makes two trips. On the way out the antenna focuses \(P_t\) by its gain \(G\), and the beam spreads over a sphere of area \(4\pi r^2\):
    what arrives is a power <i>density</i> in W/m². The target's radar cross section \(\sigma\) is defined as the area that, catching that density, would re-radiate what the target actually scatters.
    So the intercepted power is just density times \(\sigma\). The frequency does not enter this half at all.`,
  insights: {
    g: (p, A) => r`\(G=${n(A.G)}\): along the beam the antenna puts ${n(A.G)} times the power an isotropic radiator would. That is the EIRP, \(P_tG=${sci(p.Pt * A.G, 3)}\) W.`,
    dens: (p, A) => r`\(\mathcal{P}_i=${n(A.dens)}\) W/m² at ${nt(p.r / 1000, 4)} km: tiny next to the ${nt(p.Pt / 1000, 4)} kW sent, because the beam is spread over \(4\pi r^2=${sci(4 * Math.PI * p.r ** 2, 3)}\) m². Doubling the range quarters it.`,
    pc: (p, A) => r`\(P_c=${n(A.Pc)}\) W is what the target re-radiates (if it scatters isotropically). On the way back it spreads over another \(4\pi r^2\): that is where the radar equation's \(r^4\) comes from (Prob. 5.9).`,
  },

  steps: [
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
        work: r`\(G=10^{${p.GdB}/10}=10^{${n(p.GdB / 10)}}=${n(A.G)}\)`,
        therefore: r`\(G=${n(A.G)}\).`,
      }),
      draws: 'The transmitter and its EIRP are on the ladder.', pulse: ['ladder'],
    },
    {
      id: 'dens', title: 'Power density at the target',
      do: p => r`Find the power density of the radar's wave at the target, ${nt(p.r / 1000, 4)} km away.`,
      formula: FDENS(),
      fields: [F('dens', r`\(\mathcal{P}_i\)`, (p, A) => A.dens, { unit: 'W/m²' })],
      mistakes: [{ when: (v, p, A) => Math.abs(v.dens - A.dens * p.r) < 0.02 * A.dens * p.r, say: r`The beam spreads over a sphere: divide by \(4\pi r^2\), with \(r\) squared.` },
        { when: (v, p, A) => Math.abs(v.dens - A.dens / A.G) < 0.02 * A.dens / A.G, say: 'Include the antenna gain: along the beam the density is G times the isotropic one.' }],
      hints: [(p, A) => r`Power-density line with \(P_t=${n(p.Pt)}\) W, \(G_t=${n(A.G)}\), \(r=${n(p.r)}\) m.`],
      working: (p, A) => W({
        given: r`\(P_t=${n(p.Pt)}\) W, \(G=${n(A.G)}\), \(r=${n(p.r)}\) m`,
        need: r`\(\mathcal{P}_i\) at the target`,
        formulas: r`\(\mathcal{P}=\dfrac{P_tG_t}{4\pi r^2}\) (sheet §6)`,
        work: [r`\(P_tG=(${n(p.Pt)})(${n(A.G)})=${sci(p.Pt * A.G)}\) W`, r`\(4\pi r^2=4\pi(${n(p.r)})^2=${sci(4 * Math.PI * p.r ** 2)}\) m²`,
          r`\(\mathcal{P}_i=\dfrac{${sci(p.Pt * A.G)}}{${sci(4 * Math.PI * p.r ** 2)}}=${n(A.dens)}\) W/m²`],
        therefore: r`\(\mathcal{P}_i=${n(A.dens)}\) W/m².`,
      }),
      draws: 'The spreading loss is on the ladder.', pulse: ['ladder'],
    },
    {
      id: 'pc', title: 'Power intercepted',
      do: r`Find the power intercepted by the target.`,
      formula: FCAPT(),
      fields: [F('Pc', r`\(P_c\)`, (p, A) => A.Pc, { unit: 'W' })],
      hints: [r`The radar-cross-section line: what the target takes out of the wave (and scatters) is \(\sigma\) times the incident density.`],
      working: (p, A) => W({
        given: r`\(\sigma=${p.sigma}\) m², \(\mathcal{P}_i=${n(A.dens)}\) W/m²`,
        need: r`\(P_c\)`,
        formulas: r`scattered power \(=\sigma\,\mathcal{P}_{\text{inc}}\) (sheet §6)`,
        work: [r`the power the target intercepts is the power it scatters: \(P_c=\sigma\,\mathcal{P}_i\)`, r`\(P_c=(${p.sigma})(${n(A.dens)})=${n(A.Pc)}\) W`],
        therefore: r`the target intercepts \(P_c=${n(A.Pc)}\) W.`,
      }),
      draws: 'The target is on the ladder.', pulse: ['ladder'],
    },
  ],

  plots: [
    {
      id: 'ladder', title: 'Out to the target, in dB (re 1 W, or 1 W/m² for the density)', h: 300, hover: 'xy', measure: true,
      legend: [['--a', 'level'], ['--c', 'gain'], ['--bad', 'loss']],
      draw(cv, { A, done }) {
        return ladderPlot(cv, [
          { label: 'Pt (dBW)', db: A.PtdBW, on: done('g') },
          { label: '+G (EIRP)', db: A.eirpdBW, on: done('g') },
          { label: '÷4πr² (dB W/m²)', db: A.densdB, on: done('dens') },
          { label: '×σ = Pc (dBW)', db: A.PcdBW, on: done('pc') },
        ], { yl: 'dB', note: 'Convert the gain to start.' });
      },
    },
  ],

  controls: [{ id: 'r', label: 'range (km)', min: 1, max: 50, step: 0.5, init: p => p.r / 1000 }],
  readout: ({ p, v, fin }) => {
    if (!fin) return 'The slider unlocks at the end.';
    const A = solve({ ...p, r: v.r * 1000 });
    return `r = ${nt(v.r, 3)} km   density ${nt(A.dens, 4)} W/m²   Pc = ${nt(A.Pc, 4)} W\n(twice as far: a quarter of the power)`;
  },
  controlsNote: 'Slide the range: the intercepted power falls as 1/r². The echo has to come back too, so the received power falls as 1/r⁴.',

  remember: [
    r`Density at range \(r\): \(\mathcal{P}=P_tG/(4\pi r^2)\). Intercepted: \(P_c=\sigma\mathcal{P}\).`,
    r`The frequency does not enter until the echo is caught by an aperture (\(A_e=G\lambda^2/4\pi\)).`,
  ],
};
