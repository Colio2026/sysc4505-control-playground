// ELEC 4503 practice 4.6: the input current that makes an antenna (E = I0 sin(theta) / r) radiate a given power.
import { F, W, n, nt, pick, rf, css } from '../../../playground/kit.js';
import { patternPlot } from '../common.js';
import { FPRAD, FRRAD, Q, sin3Work, areaPlot } from '../radiation.js';

const r = String.raw;
const ETA = rf.ETA0;

function solve(p) {
  const uk = (p.k * p.k) / (2 * ETA), int = 4 / 3, pk = 2 * Math.PI * uk * int;      // P_rad = pk * I0^2
  return { uk, int, pk, Io: Math.sqrt(p.P / pk), Rrad: 2 * pk };
}

const kTex = k => (k === 1 ? '' : `${k}\\,`);

export default {
  id: 'p4_6',
  title: 'Input current for a given power',
  source: 'Practice §4 Prob 6',
  tagline: 'Specs say watts; the transmitter drives amps. The radiated power is a constant times I0², and the constant is an integral.',
  params: {
    pdfLabel: 'Practice numbers',
    pdf: { k: 1, P: 0.05 },
    remix: rng => ({ k: pick(rng, [1, 2, 5, 10]), P: pick(rng, [0.01, 0.05, 0.1, 0.5, 1, 2]) }),
  },
  key: { pk: 0.01111, Io: 2.121 },
  solve,

  problem: p => r`<p>An antenna's far field is \(\mathbf{E}=\dfrac{${kTex(p.k)}I_0\sin\theta}{r}\,\hat{\mathbf{a}}_\theta\) V/m in free space, with \(I_0\) the input current amplitude.
    What \(I_0\) makes it radiate ${p.P >= 1 ? `${p.P} W` : `${nt(p.P * 1000, 3)} mW`}?</p>`,

  intro: r`A field written per ampere of input current is how antenna analysis hands results to circuit design. Integrate the intensity once and you have
    \(P_{\text{rad}}=K I_0^2\); from then on the antenna is just a resistor \(R_{\text{rad}}=2K\) to the transmitter, and any power target turns into a current.`,
  insights: {
    u: (p, A) => r`\(U=${n(A.uk)}\,I_0^2\sin^2\theta\) W/sr: the classic doughnut of a short dipole, zero along the axis, strongest broadside.`,
    int: () => r`\(\int_0^\pi\sin^3\theta\,d\theta=4/3\): two \(\sin\theta\) from the pattern, one from \(d\Omega\).`,
    pk: (p, A) => r`\(P_{\text{rad}}=${n(A.pk)}\,I_0^2\) W, so the antenna looks like \(R_{\text{rad}}=2(${n(A.pk)})=${n(A.Rrad)}\ \Omega\) to the source.`,
    io: (p, A) => r`\(I_0=${n(A.Io)}\) A. A low radiation resistance means a big current for little power, and big currents mean ohmic loss: the efficiency problem of Prob. 4.1.`,
  },

  steps: [
    {
      id: 'u', title: 'Radiation intensity per ampere',
      do: r`Write \(U=K_U I_0^2\sin^2\theta\). Find \(K_U\).`,
      formula: [{ sheet: 'rad.pave', near: ['rad.h', 'rad.prad', 'tl.power'] }, { sheet: 'rad.u', near: ['rad.dmax', 'rad.prad', 'rad.eff'] }],
      derivation: r`\(|E|^2/(2\eta)\) is the time-average power density; \(r^2\) of it is the intensity.`,
      fields: [F('uk', r`\(K_U\)`, (p, A) => A.uk)],
      mistakes: [{ when: (v, p, A) => Math.abs(v.uk - 2 * A.uk) < 0.02 * A.uk, say: r`Time average: \(|E|^2/(2\eta)\), with the \(\tfrac12\).` }],
      hints: [r`Put \(|E_s|\) into \(\mathcal{P}_{\text{ave}}=|E_s|^2/(2\eta)\), then multiply by \(r^2\) for \(U\).`],
      working: (p, A) => W({
        given: r`\(\mathbf E=\dfrac{${kTex(p.k)}I_0\sin\theta}{r}\hat{\mathbf a}_\theta\) V/m, \(\eta=120\pi\ \Omega\)`,
        need: r`\(K_U\) in \(U=K_UI_0^2\sin^2\theta\)`,
        formulas: [Q.pave, Q.u],
        work: [r`\(|E_s|^2=\left(\dfrac{${kTex(p.k)}I_0\sin\theta}{r}\right)^2=\dfrac{${kTex(p.k * p.k)}I_0^2\sin^2\theta}{r^2}\)`,
          r`\(\mathcal{P}_{\text{ave}}=\dfrac{${kTex(p.k * p.k)}I_0^2\sin^2\theta}{2(120\pi)\,r^2}=\dfrac{${n(A.uk)}\,I_0^2\sin^2\theta}{r^2}\) W/m²`,
          r`\(U=r^2\mathcal{P}_{\text{ave}}=${n(A.uk)}\,I_0^2\sin^2\theta\) W/sr (the \(r^2\) cancels)`,
          r`\(K_U=\dfrac{${p.k * p.k}}{2(120\pi)}=\dfrac{${p.k * p.k}}{${n(240 * Math.PI)}}=${n(A.uk)}\)`],
        therefore: r`\(K_U=${n(A.uk)}\).`,
      }),
      draws: 'The pattern is drawn.', pulse: ['cut'],
    },
    {
      id: 'int', title: 'The θ integral',
      do: r`Set up \(P_{\text{rad}}\) for this antenna and evaluate its \(\theta\) integral.`,
      formula: FPRAD(),
      fields: [F('int', r`\(\theta\) integral`, (p, A) => A.int)],
      mistakes: [{ when: v => Math.abs(v.int - Math.PI / 2) < 0.01, say: r`That is \(\int\sin^2\). Include the \(\sin\theta\) of \(d\Omega\): \(\sin^3\).` }],
      hints: [r`In \(P_{\text{rad}}\), \(\mathcal{P}_{\text{ave}}r^2\) is \(U\). Multiply \(U\)'s \(\theta\) part by the \(\sin\theta\) already in the integral, then write \(\sin^3\theta=(1-\cos^2\theta)\sin\theta\) and put \(u=\cos\theta\).`],
      working: (p, A) => W({
        given: r`\(U=K_UI_0^2\sin^2\theta\) W/sr, \(K_U=${n(A.uk)}\) (step 1), no \(\phi\) in it`,
        need: r`the \(\theta\) integral in \(P_{\text{rad}}\)`,
        formulas: [Q.prad, Q.u],
        work: [r`\(\mathcal{P}_{\text{ave}}r^2=U=K_UI_0^2\sin^2\theta\), so`,
          r`\(P_{\text{rad}}=\displaystyle\int_0^{2\pi}\!\!\int_0^{\pi}K_UI_0^2\sin^2\theta\,\sin\theta\,d\theta\,d\phi\)`,
          r`\(=K_UI_0^2\displaystyle\int_0^{2\pi}d\phi\int_0^{\pi}\sin^3\theta\,d\theta\)`,
          r`so the \(\theta\) integral is \(\displaystyle\int_0^{\pi}\sin^3\theta\,d\theta\)`,
          ...sin3Work()],
        therefore: r`the \(\theta\) integral is \(4/3=1.333\).`,
      }),
      draws: 'The integrand and its area are drawn.', pulse: ['area'],
    },
    {
      id: 'pk', title: 'Power per ampere squared',
      do: r`Write \(P_{\text{rad}}=K I_0^2\): find \(K\) (W/A²).`,
      formula: FPRAD(),
      fields: [F('pk', r`\(K\)`, (p, A) => A.pk, { unit: 'W/A²' })],
      hints: [r`The \(\phi\) integral has nothing in it but \(d\phi\). Multiply it, \(K_U\) and the \(\theta\) integral.`],
      working: (p, A) => W({
        given: [r`\(U=K_UI_0^2\sin^2\theta\) with \(K_U=${n(A.uk)}\) W/(sr·A²) (step 1): the intensity in one direction`, r`\(\theta\) integral \(=4/3\) (step before)`],
        need: r`\(K\) in \(P_{\text{rad}}=KI_0^2\), in W/A²: the total power over all directions. \(K\) is \(K_U\) integrated over the sphere.`,
        formulas: [Q.prad, r`\(U=r^2\mathcal{P}_{\text{ave}}\) (sheet §4)`],
        work: [r`\(\mathcal{P}_{\text{ave}}r^2=U=K_UI_0^2\sin^2\theta\), so`,
          r`\(P_{\text{rad}}=\displaystyle\int_0^{2\pi}\!\!\int_0^{\pi}K_UI_0^2\sin^2\theta\,\sin\theta\,d\theta\,d\phi\)`,
          r`\(K_UI_0^2\) is a constant: take it out front`,
          r`\(P_{\text{rad}}=K_UI_0^2\displaystyle\int_0^{2\pi}d\phi\int_0^{\pi}\sin^3\theta\,d\theta\)`,
          r`\(\displaystyle\int_0^{2\pi}d\phi=2\pi\), so the integrals give \((2\pi)\left(\dfrac43\right)=${n(8 * Math.PI / 3)}\)`,
          r`\(P_{\text{rad}}=K_U\,(${n(8 * Math.PI / 3)})\,I_0^2=(${n(A.uk)})(${n(8 * Math.PI / 3)})\,I_0^2\)`,
          r`\(=${n(A.pk)}\,I_0^2\)${p.k === 1 ? r`\(\ =I_0^2/90\)` : ''}`,
          r`compare with \(P_{\text{rad}}=KI_0^2\): \(K=K_U(${n(8 * Math.PI / 3)})=${n(A.pk)}\)`],
        therefore: r`\(K=${n(A.pk)}\) W/A².`,
      }),
    },
    {
      id: 'io', title: 'The current',
      do: p => r`Find \(I_0\) for \(P_{\text{rad}}=${nt(p.P, 3)}\) W.`,
      formula: FRRAD(),
      fields: [F('Io', r`\(I_0\)`, (p, A) => A.Io, { unit: 'A' })],
      mistakes: [{ when: (v, p, A) => Math.abs(v.Io - A.Io * A.Io) < 0.02 * A.Io * A.Io, say: 'Take the square root: the power goes as I0².' }],
      hints: [r`With \(P_{\text{rad}}=KI_0^2\), the sheet's \(R_{\text{rad}}=2P_{\text{rad}}/I_0^2\) is a number. Then solve \(P_{\text{rad}}=\tfrac12I_0^2R_{\text{rad}}\) for \(I_0\).`],
      working: (p, A) => W({
        given: r`\(P_{\text{rad}}=${nt(p.P, 3)}\) W wanted; \(P_{\text{rad}}=KI_0^2\), \(K=${n(A.pk)}\) W/A²`,
        need: r`\(I_0\)`,
        formulas: Q.rrad,
        work: [r`\(R_{\text{rad}}=\dfrac{2P_{\text{rad}}}{I_0^2}=\dfrac{2KI_0^2}{I_0^2}=2K=2(${n(A.pk)})=${n(A.Rrad)}\ \Omega\)`,
          r`\(P_{\text{rad}}=\tfrac12I_0^2R_{\text{rad}}\ \Rightarrow\ I_0^2=\dfrac{2P_{\text{rad}}}{R_{\text{rad}}}=\dfrac{2(${nt(p.P, 3)})}{${n(A.Rrad)}}=${n(A.Io * A.Io)}\) A²`,
          r`\(I_0=\sqrt{${n(A.Io * A.Io)}}=${n(A.Io)}\) A`],
        therefore: r`\(I_0=${n(A.Io)}\) A (the antenna looks like \(R_{\text{rad}}=${n(A.Rrad)}\ \Omega\)).`,
      }),
    },
  ],

  plots: [
    {
      id: 'cut', title: 'Pattern: |E| ∝ sin θ, U ∝ sin² θ', h: 360, hover: 'polar', measure: true,
      legend: [['--a', '|E|'], ['--d', 'U']],
      draw(cv, { done }) {
        if (!done('u')) return patternPlot(cv, [], { note: 'Find U to draw the pattern.' });
        return patternPlot(cv, [{ r: th => Math.sin(th) }, { r: th => Math.sin(th) ** 2, col: css('--d'), dash: [5, 3] }]);
      },
    },
    {
      id: 'area', title: 'sin³θ: the area is the θ integral', h: 220, hover: 'xy',
      legend: [['--a', 'sin³θ'], ['--c', 'area = 4/3']],
      draw(cv, { done }) {
        const g = d => Math.sin((d * Math.PI) / 180) ** 3;
        return done('int') ? areaPlot(cv, g, { label: 'area = 4/3' }) : areaPlot(cv, g, { note: 'Set up the integral to see its area.' });
      },
    },
  ],

  controls: [{ id: 'P', label: 'target power (W)', min: 0.01, max: 2, step: 0.01, init: p => p.P }],
  readout: ({ A, v, fin }) => (fin ? `P = ${nt(v.P, 3)} W → I0 = ${nt(Math.sqrt(v.P / A.pk), 4)} A\n(four times the power takes twice the current)` : 'The slider unlocks at the end.'),
  controlsNote: 'The current grows as the square root of the power.',

  remember: [
    r`\(P_{\text{rad}}=KI_0^2\) with \(K=2\pi\cdot\frac{k^2}{2\eta}\cdot\frac43\) for \(E=kI_0\sin\theta/r\).`,
    r`\(R_{\text{rad}}=2P_{\text{rad}}/I_0^2\).`,
    r`\(\int_0^\pi\sin^3\theta\,d\theta=4/3\).`,
  ],
};
