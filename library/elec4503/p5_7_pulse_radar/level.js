// ELEC 4503 practice 5.7: a pulse radar followed field by field, out to the object and back: densities, fields, captured and received power.
import { F, W, n, nt, pick } from '../../../playground/kit.js';
import { C, ETA, dB, ladderPlot, sci, FAE, FDENS, FCAPT, FEDENS } from '../links.js';

const r = String.raw;

function solve(p) {
  const lam = C / p.f, sph = 4 * Math.PI * p.r ** 2, Pi = (p.Pt * p.G) / sph, Ei = Math.sqrt(2 * ETA * Pi);
  const Pc = p.sigma * Pi, Ps = Pc / sph, Es = Math.sqrt(2 * ETA * Ps), Ae = (p.G * lam ** 2) / (4 * Math.PI), Pr = Ae * Ps;
  return {
    lam, sph, Pi, PimW: Pi * 1e3, Ei, Pc, PcmW: Pc * 1e3, Ps, Es, EsuV: Es * 1e6, Ae, Pr, PrpW: Pr * 1e12,
    PtdBW: dB(p.Pt), eirpdBW: dB(p.Pt * p.G), PidB: dB(Pi), PcdBW: dB(Pc), PsdB: dB(Ps), PrdBW: dB(Pr),
  };
}

export default {
  id: 'p5_7',
  title: 'L-band pulse radar',
  source: 'Practice §5 Prob 7',
  tagline: 'Follow one pulse: the field that reaches the object, the power it catches, the much weaker field that comes back, and what the dish absorbs.',
  params: {
    pdfLabel: 'Practice numbers',
    pdf: { G: 3500, f: 1.5e9, Pt: 200e3, r: 120e3, sigma: 8 },
    remix: rng => ({
      G: pick(rng, [1000, 2000, 3500, 5000]), f: pick(rng, [1e9, 1.5e9, 2e9, 3e9]), Pt: pick(rng, [50, 100, 200, 500]) * 1e3,
      r: pick(rng, [30, 60, 120, 200]) * 1e3, sigma: pick(rng, [1, 2, 5, 8, 10]),
    }),
  },
  key: { Ei: 1.708, EsuV: 11.36, PcmW: 30.95, PrpW: 1.905, Ae: 11.14 },
  solve,

  problem: p => r`<p>An L-band pulse radar uses a common antenna for transmission and reception, with a directive gain of ${nt(p.G, 5)} at ${nt(p.f / 1e6, 5)} MHz, and transmits ${nt(p.Pt / 1000, 4)} kW.
    An object at a distance of ${nt(p.r / 1000, 4)} km has a scattering cross section of ${p.sigma} m². Find:</p>
    <p>a) the magnitude of the incident electric field at the object,<br>b) the magnitude of the scattered electric field at the radar,<br>
    c) the power captured by the object, and<br>d) the power absorbed by the antenna from the scattered wave.</p>`,

  intro: r`Long-range surveillance radars work in L-band because the atmosphere and rain barely attenuate it. This problem takes the radar equation apart:
    instead of one formula, it follows the pulse as a plane wave. At the object the wave has a power density and a field strength (\(\mathcal{P}=|E|^2/2\eta_0\));
    the object captures \(\sigma\mathcal{P}\) and re-radiates it, and that spreads over a second sphere on the way home. The fields show how hard the receiver's job is:
    volts per metre go out, microvolts per metre come back.`,
  insights: {
    dens: (p, A) => r`\(\mathcal{P}_i=${n(A.PimW)}\) mW/m²: the ${nt(p.Pt / 1000, 4)} kW, focused by a gain of ${nt(p.G, 5)}, is spread over a sphere of \(${sci(A.sph, 3)}\) m² by the time it reaches ${nt(p.r / 1000, 4)} km.`,
    ei: (p, A) => r`\(|E_i|=${n(A.Ei)}\) V/m: a field you could easily measure. It falls only as \(1/r\), since the density falls as \(1/r^2\).`,
    pc: (p, A) => r`\(P_c=${n(A.PcmW)}\) mW is all the object has to send back, out of ${nt(p.Pt / 1000, 4)} kW transmitted.`,
    ps: (p, A) => r`\(\mathcal{P}_s=${sci(A.Ps)}\) W/m²: the second trip over a sphere costs another factor \(4\pi r^2=${sci(A.sph, 3)}\) m². Two of these make the radar equation's \(r^4\).`,
    es: (p, A) => r`\(|E_s|=${n(A.EsuV)}\) µV/m, about \(${sci(A.Ei / A.Es, 3)}\) times weaker than the incident field. The receiver has to pick this out of its own noise.`,
    lam: (p, A) => r`\(\lambda=${n(A.lam)}\) m. At L-band the wavelength is long, so a given gain takes a big aperture.`,
    ae: (p, A) => r`\(A_e=${n(A.Ae)}\) m²: for a gain of ${nt(p.G, 5)} at ${n(A.lam)} m the dish has to be several metres across. Larger aperture, more echo caught.`,
    pr: (p, A) => r`\(P_r=${n(A.PrpW)}\) pW (${nt(A.PrdBW + 30, 4)} dBm). The same number comes straight from the radar equation \(P_tG^2\lambda^2\sigma/\big((4\pi)^3r^4\big)\); doubling the range would cut it by 16 (12 dB).`,
  },

  steps: [
    {
      id: 'dens', title: '(a) Power density at the object',
      do: r`Find the power density of the radar's wave at the object.`,
      formula: FDENS(),
      fields: [F('Pi', r`\(\mathcal{P}_i\)`, (p, A) => A.PimW, { unit: 'mW/m²' })],
      mistakes: [
        { when: (v, p, A) => Math.abs(v.Pi - A.Pi) < 0.02 * A.Pi, say: 'That is in W/m². This box wants mW/m².' },
        { when: (v, p, A) => Math.abs(v.Pi - A.PimW / p.G) < 0.02 * A.PimW / p.G, say: 'Include the antenna gain: along the beam the density is G times the isotropic one.' },
        { when: (v, p, A) => Math.abs(v.Pi - A.PimW * p.r) < 0.02 * A.PimW * p.r, say: r`The wave spreads over a sphere: divide by \(4\pi r^2\), with \(r\) squared.` },
      ],
      hints: [p => r`Power-density line with \(P_t=${sci(p.Pt)}\) W, \(G_t=${nt(p.G, 5)}\), \(r=${sci(p.r)}\) m.`],
      working: (p, A) => W({
        given: r`\(P_t=${nt(p.Pt / 1000, 4)}\) kW, \(G=${nt(p.G, 5)}\), \(r=${nt(p.r / 1000, 4)}\) km`,
        need: r`\(\mathcal{P}_i\) at the object`,
        formulas: r`\(\mathcal{P}=\dfrac{P_tG_t}{4\pi r^2}\) (sheet §6)`,
        work: [r`\(P_tG=(${sci(p.Pt)})(${nt(p.G, 5)})=${sci(p.Pt * p.G)}\) W`, r`\(4\pi r^2=4\pi(${sci(p.r)})^2=${sci(A.sph)}\) m²`,
          r`\(\mathcal{P}_i=\dfrac{${sci(p.Pt * p.G)}}{${sci(A.sph)}}=${sci(A.Pi)}\) W/m² \(=${n(A.PimW)}\) mW/m²`],
        therefore: r`\(\mathcal{P}_i=${n(A.PimW)}\) mW/m².`,
      }),
      draws: 'The wave reaching the object is on the ladder.', pulse: ['ladder'],
    },
    {
      id: 'ei', title: '(a) Incident electric field',
      do: r`Find the magnitude of the incident electric field at the object.`,
      formula: FEDENS(),
      fields: [F('Ei', r`\(|E_i|\)`, (p, A) => A.Ei, { unit: 'V/m' })],
      mistakes: [
        { when: (v, p, A) => Math.abs(v.Ei - A.Ei / Math.SQRT2) < 0.02 * A.Ei / Math.SQRT2, say: r`That is the rms field. The amplitude uses \(\mathcal{P}=|E|^2/2\eta_0\): keep the 2.` },
        { when: (v, p, A) => Math.abs(v.Ei - A.Ei ** 2) < 0.02 * A.Ei ** 2, say: 'Take the square root.' },
      ],
      hints: [(p, A) => r`Solve the average-power-density line for \(|E_s|\), with \(\eta=\eta_0=120\pi\ \Omega\) and \(\mathcal{P}_i=${sci(A.Pi)}\) W/m².`],
      working: (p, A) => W({
        given: r`\(\mathcal{P}_i=${sci(A.Pi)}\) W/m², free space`,
        need: r`\(|E_i|\)`,
        formulas: [r`\(\mathcal{P}_{\text{ave}}=\tfrac12\text{Re}\{\mathbf{E}_s\times\mathbf{H}_s^*\}=\dfrac{|E_s|^2}{2\eta}\) (sheet §4)`, r`\(\eta_0=120\pi\approx377\ \Omega\) (sheet §1)`],
        work: [r`free space: \(\eta=\eta_0=120\pi=${n(ETA)}\ \Omega\)`,
          r`multiply both sides by \(2\eta_0\): \(|E|^2=2\eta_0\mathcal{P}\); square root: \(|E|=\sqrt{2\eta_0\mathcal{P}}\)`,
          r`\(2\eta_0\mathcal{P}_i=2(${n(ETA)})(${sci(A.Pi)})=${n(A.Ei ** 2)}\) V²/m²`, r`\(|E_i|=\sqrt{${n(A.Ei ** 2)}}=${n(A.Ei)}\) V/m`],
        therefore: r`\(|E_i|=${n(A.Ei)}\) V/m at the object.`,
      }),
    },
    {
      id: 'pc', title: '(c) Power captured by the object',
      do: r`Find the power captured by the object.`,
      formula: FCAPT(),
      fields: [F('PcmW', r`\(P_c\)`, (p, A) => A.PcmW, { unit: 'mW' })],
      mistakes: [
        { when: (v, p, A) => Math.abs(v.PcmW - A.Pc) < 0.02 * A.Pc, say: 'That is in watts. This box wants mW.' },
        { when: (v, p, A) => Math.abs(v.PcmW - A.PcmW * p.G) < 0.02 * A.PcmW * p.G, say: 'The gain is already in the density at the object. Multiply that density by σ only.' },
      ],
      hints: [r`The radar-cross-section line: the power the object takes out of the wave (and scatters) is \(\sigma\) times the incident density.`],
      working: (p, A) => W({
        given: r`\(\sigma=${p.sigma}\) m², \(\mathcal{P}_i=${sci(A.Pi)}\) W/m²`,
        need: r`\(P_c\)`,
        formulas: r`scattered power \(=\sigma\,\mathcal{P}_{\text{inc}}\) (sheet §6)`,
        work: [r`the power the object captures is the power it scatters: \(P_c=\sigma\,\mathcal{P}_i\)`, r`\(P_c=(${p.sigma})(${sci(A.Pi)})=${sci(A.Pc)}\) W \(=${n(A.PcmW)}\) mW`],
        therefore: r`the object captures \(P_c=${n(A.PcmW)}\) mW.`,
      }),
      draws: 'The power captured by the object is on the ladder.', pulse: ['ladder'],
    },
    {
      id: 'ps', title: '(b) Scattered power density at the radar',
      do: r`Find the power density of the scattered wave when it reaches the radar.`,
      formula: FCAPT(),
      fields: [F('Ps', r`\(\mathcal{P}_s\)`, (p, A) => A.Ps, { unit: 'W/m²', tol: { rel: 0.015, abs: 0 } })],
      mistakes: [
        { when: (v, p, A) => Math.abs(v.Ps - A.Ps / p.r ** 2) < 0.02 * A.Ps / p.r ** 2, say: r`Only the return trip is left: divide the captured power by \(4\pi r^2\) once.` },
        { when: (v, p, A) => Math.abs(v.Ps - A.Ps * p.G) < 0.02 * A.Ps * p.G, say: 'The object re-radiates without the radar\'s gain: no G on the way back.' },
        { when: (v, p, A) => Math.abs(v.Ps - A.Ps * 4 * Math.PI) < 0.02 * A.Ps * 4 * Math.PI, say: r`The sphere's area is \(4\pi r^2\): keep the \(4\pi\).` },
      ],
      hints: [p => r`The radar-cross-section line also gives the density at range \(R\) from the target. Here the radar is \(R=r=${sci(p.r)}\) m from it.`],
      working: (p, A) => W({
        given: r`\(P_c=\sigma\mathcal{P}_i=${sci(A.Pc)}\) W, \(r=${nt(p.r / 1000, 4)}\) km`,
        need: r`\(\mathcal{P}_s\) back at the radar`,
        formulas: r`density at range \(R\) from the target \(=\sigma\,\mathcal{P}_{\text{inc}}/(4\pi R^2)\) (sheet §6)`,
        work: [r`the radar is the same distance from the target: \(R=r=${sci(p.r)}\) m`,
          r`\(\sigma\,\mathcal{P}_{\text{inc}}=P_c\), so \(\mathcal{P}_s=\dfrac{P_c}{4\pi r^2}\)`,
          r`\(4\pi r^2=4\pi(${sci(p.r)})^2=${sci(A.sph)}\) m²`, r`\(\mathcal{P}_s=\dfrac{${sci(A.Pc)}}{${sci(A.sph)}}=${sci(A.Ps)}\) W/m²`],
        therefore: r`\(\mathcal{P}_s=${sci(A.Ps)}\) W/m² at the radar.`,
      }),
      draws: 'The echo arriving at the radar is on the ladder.', pulse: ['ladder'],
    },
    {
      id: 'es', title: '(b) Scattered electric field',
      do: r`Find the magnitude of the scattered electric field at the radar.`,
      formula: FEDENS(),
      fields: [F('EsuV', r`\(|E_s|\)`, (p, A) => A.EsuV, { unit: 'µV/m' })],
      mistakes: [
        { when: (v, p, A) => Math.abs(v.EsuV - A.Es) < 0.02 * A.Es, say: 'That is in V/m. This box wants µV/m.' },
        { when: (v, p, A) => Math.abs(v.EsuV - A.EsuV / Math.SQRT2) < 0.02 * A.EsuV / Math.SQRT2, say: r`That is the rms field. The amplitude uses \(\mathcal{P}=|E|^2/2\eta_0\): keep the 2.` },
      ],
      hints: [(p, A) => r`The average-power-density line again, solved for \(|E_s|\), with \(\mathcal{P}_s=${sci(A.Ps)}\) W/m².`],
      working: (p, A) => W({
        given: r`\(\mathcal{P}_s=${sci(A.Ps)}\) W/m², free space`,
        need: r`\(|E_s|\)`,
        formulas: [r`\(\mathcal{P}_{\text{ave}}=\tfrac12\text{Re}\{\mathbf{E}_s\times\mathbf{H}_s^*\}=\dfrac{|E_s|^2}{2\eta}\) (sheet §4)`, r`\(\eta_0=120\pi\approx377\ \Omega\) (sheet §1)`],
        work: [r`free space: \(\eta=\eta_0=120\pi=${n(ETA)}\ \Omega\)`,
          r`multiply both sides by \(2\eta_0\): \(|E_s|^2=2\eta_0\mathcal{P}_s\); square root: \(|E_s|=\sqrt{2\eta_0\mathcal{P}_s}\)`,
          r`\(2\eta_0\mathcal{P}_s=2(${n(ETA)})(${sci(A.Ps)})=${sci(A.Es ** 2)}\) V²/m²`, r`\(|E_s|=\sqrt{${sci(A.Es ** 2)}}=${sci(A.Es)}\) V/m \(=${n(A.EsuV)}\) µV/m`],
        therefore: r`\(|E_s|=${n(A.EsuV)}\) µV/m at the radar.`,
      }),
    },
    {
      id: 'lam', title: '(d) Wavelength',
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
      id: 'ae', title: '(d) Effective area',
      do: r`Find the effective area of the antenna.`,
      formula: FAE(),
      fields: [F('Ae', r`\(A_e\)`, (p, A) => A.Ae, { unit: 'm²' })],
      mistakes: [
        { when: (v, p, A) => Math.abs(v.Ae - A.Ae * 4 * Math.PI) < 0.02 * A.Ae * 4 * Math.PI, say: r`Divide by \(4\pi\): \(A_e=G\lambda^2/4\pi\).` },
        { when: (v, p, A) => Math.abs(v.Ae - A.Ae / A.lam) < 0.02 * A.Ae / A.lam, say: 'Square the wavelength.' },
      ],
      hints: [p => r`Effective-area line with \(G=${nt(p.G, 5)}\) and your \(\lambda\).`],
      working: (p, A) => W({
        given: r`\(G=${nt(p.G, 5)}\), \(\lambda=${n(A.lam)}\) m`,
        need: r`\(A_e\)`,
        formulas: r`\(A_e=\dfrac{G\lambda^2}{4\pi}\) (sheet §6)`,
        work: [r`\(G\lambda^2=(${nt(p.G, 5)})(${n(A.lam)})^2=${n(p.G * A.lam ** 2)}\) m²`, r`\(A_e=\dfrac{${n(p.G * A.lam ** 2)}}{4\pi}=\dfrac{${n(p.G * A.lam ** 2)}}{${n(4 * Math.PI)}}=${n(A.Ae)}\) m²`],
        therefore: r`\(A_e=${n(A.Ae)}\) m².`,
      }),
    },
    {
      id: 'pr', title: '(d) Power absorbed by the antenna',
      do: r`Find the power absorbed by the antenna from the scattered wave.`,
      formula: { sheet: 'radar.mono', near: ['radar.bist', 'friis.pr', 'radar.rcs'] },
      fields: [F('PrpW', r`\(P_r\)`, (p, A) => A.PrpW, { unit: 'pW' })],
      mistakes: [
        { when: (v, p, A) => Math.abs(v.PrpW - A.Pr) < 0.02 * A.Pr, say: 'That is in watts. This box wants pW (10⁻¹² W).' },
        { when: (v, p, A) => Math.abs(v.PrpW - A.PrpW * p.G / A.Ae) < 0.02 * A.PrpW * p.G / A.Ae, say: 'An aperture collects density times its effective area, not times its gain.' },
      ],
      hints: [r`Split the monostatic radar line into factors you have already found: \(P_tG/4\pi r^2\), then \(\sigma/4\pi r^2\), then \(G\lambda^2/4\pi\).`],
      working: (p, A) => W({
        given: r`\(\mathcal{P}_s=${sci(A.Ps)}\) W/m², \(A_e=${n(A.Ae)}\) m² (steps before)`,
        need: r`\(P_r\)`,
        formulas: [r`\(\dfrac{P_r}{P_t}=\dfrac{G_t^2\lambda^2\sigma}{(4\pi)^3r^4}\) (sheet §6)`, r`\(A_e=\dfrac{G\lambda^2}{4\pi}\) (sheet §6)`],
        work: [r`one antenna, \(G_t=G\); multiply by \(P_t\) and split the \((4\pi)^3r^4\):`,
          r`\(P_r=\dfrac{P_tG}{4\pi r^2}\cdot\dfrac{\sigma}{4\pi r^2}\cdot\dfrac{G\lambda^2}{4\pi}\)`,
          r`\(\dfrac{P_tG}{4\pi r^2}=\mathcal{P}_i\); times \(\dfrac{\sigma}{4\pi r^2}\) it is \(\mathcal{P}_s\); \(\dfrac{G\lambda^2}{4\pi}=A_e\)`,
          r`so \(P_r=A_e\,\mathcal{P}_s\)`,
          r`\(P_r=(${n(A.Ae)})(${sci(A.Ps)})=${sci(A.Pr)}\) W \(=${n(A.PrpW)}\) pW`,
          r`check, whole line at once: \(\dfrac{P_tG^2\lambda^2\sigma}{(4\pi)^3r^4}=${sci((p.Pt * p.G ** 2 * A.lam ** 2 * p.sigma) / ((4 * Math.PI) ** 3 * p.r ** 4))}\) W`],
        therefore: r`the antenna absorbs \(P_r=${n(A.PrpW)}\) pW from the scattered wave.`,
      }),
      draws: 'The ladder reaches the receiver.', pulse: ['ladder'],
    },
  ],

  plots: [
    {
      id: 'ladder', title: 'One pulse out to the object and back, in dB (re 1 W, or 1 W/m² for the densities)', h: 340, hover: 'xy', measure: true,
      legend: [['--a', 'level'], ['--c', 'gain'], ['--bad', 'loss']],
      draw(cv, { A, done }) {
        return ladderPlot(cv, [
          { label: 'Pt', db: A.PtdBW, on: true },
          { label: '+G', db: A.eirpdBW, on: done('dens') },
          { label: '÷4πr²', db: A.PidB, on: done('dens') },
          { label: '×σ = Pc', db: A.PcdBW, on: done('pc') },
          { label: '÷4πr²', db: A.PsdB, on: done('ps') },
          { label: '×Ae = Pr', db: A.PrdBW, on: done('pr') },
        ], { yl: 'dB' });
      },
    },
  ],

  controls: [{ id: 'r', label: 'range (km)', min: 10, max: 300, step: 5, init: p => p.r / 1000 }],
  readout: ({ p, v, fin }) => {
    if (!fin) return 'The slider unlocks at the end.';
    const A = solve({ ...p, r: v.r * 1000 });
    return `r = ${nt(v.r, 3)} km   |Ei| = ${nt(A.Ei, 4)} V/m   |Es| = ${nt(A.EsuV, 4)} µV/m   Pr = ${nt(A.PrpW, 4)} pW\n(twice as far: half the incident field, a quarter of the echo field, a sixteenth of the power)`;
  },
  controlsNote: 'Slide the range: the incident field falls as 1/r, the echo field as 1/r², the received power as 1/r⁴.',

  remember: [
    r`Density at range \(r\): \(\mathcal{P}=P_tG/4\pi r^2\); field amplitude \(|E|=\sqrt{2\eta_0\mathcal{P}}\), \(\eta_0=120\pi\).`,
    r`Captured \(P_c=\sigma\mathcal{P}_i\); back at the radar \(\mathcal{P}_s=P_c/4\pi r^2\); absorbed \(P_r=A_e\mathcal{P}_s\) with \(A_e=G\lambda^2/4\pi\).`,
  ],
};
