// ELEC 4503 practice 4.1: radiation efficiency of a short dipole when its length changes.
import { F, n, nt, pick, frame, line, text, css } from '../../../playground/kit.js';
import { FEFF, FRHERTZ } from '../radiation.js';

const r = String.raw;

function solve(p) {
  const ratio = (1 - p.e0) / p.e0;                 // R_ohm / R_rad before
  const e1 = p.k / (p.k + ratio);                  // R_rad scales by k^2, R_ohm by k
  return { pr: 2, po: 1, ratio, rr: p.k * p.k, ro: p.k, e1, e1pct: 100 * e1 };
}

const kTex = k => (k === 2 ? 'doubled' : k === 3 ? 'tripled' : k === 0.5 ? 'halved' : `multiplied by ${k}`);

export default {
  id: 'p4_1',
  title: 'Radiation efficiency',
  source: 'Practice §4 Prob 1',
  tagline: 'A short antenna wastes most of its power heating its own wire. Make it longer and it radiates disproportionately more.',
  params: {
    pdfLabel: 'Practice numbers',
    pdf: { e0: 0.2, k: 2 },
    remix: rng => ({ e0: pick(rng, [0.1, 0.15, 0.25, 0.3, 0.4, 0.5]), k: pick(rng, [2, 3, 0.5]) }),
  },
  key: { e1: 0.3333 },
  solve,

  problem: p => r`<p>A short (Hertzian) dipole has a radiation efficiency of ${nt(100 * p.e0, 3)} %. Its length is ${kTex(p.k)}, with the same wire and the same uniform current distribution.
    What is the new radiation efficiency?</p>`,

  intro: r`The power fed to an antenna either leaves as radiation (\(R_{\text{rad}}\)) or heats the conductor (\(R_{\text{ohm}}\)). For a short dipole
    \(R_{\text{rad}}\) grows as the length squared while the wire's loss resistance grows only in proportion to the length. That is why
    electrically small antennas (a car-key fob, an AM antenna in a radio) are so inefficient, and why making them even a little longer helps so much.`,
  insights: {
    scale: (p, A) => r`\(R_{\text{rad}}\propto(dl)^2\) but \(R_{\text{ohm}}\propto dl\): ${kTex(p.k)} length multiplies the radiation resistance by ${nt(A.rr, 3)} and the loss by ${nt(A.ro, 3)}.`,
    ratio: (p, A) => r`At ${nt(100 * p.e0, 3)} % efficiency the wire's loss resistance is ${nt(A.ratio, 4)} times the radiation resistance: for every watt radiated, ${nt(A.ratio, 4)} W heats the wire.`,
    e1: (p, A) => r`New efficiency ${nt(A.e1pct, 4)} %. ${p.k > 1 ? 'Length is the cheapest efficiency there is; the other lever is a better conductor (lower R_ohm).' : 'Halving the antenna more than halves what it radiates for the same loss: small antennas get inefficient fast.'}`,
  },

  steps: [
    {
      id: 'scale', title: 'How the resistances scale',
      do: r`If the length is multiplied by \(k\), by what power of \(k\) is \(R_{\text{rad}}\) multiplied? And \(R_{\text{ohm}}\) (uniform current, same wire)?`,
      formula: FRHERTZ(),
      derivation: r`\(R_{\text{rad}}=2P_{\text{rad}}/I_0^2\) and \(P_{\text{rad}}\propto(\beta I_0\,dl)^2\), so \(R_{\text{rad}}=80\pi^2(dl/\lambda)^2\). The ohmic resistance of a wire is \(R_s\,dl/(2\pi a)\): linear in length.`,
      fields: [F('pr', r`\(R_{\text{rad}}\propto k^{?}\)`, () => 2), F('po', r`\(R_{\text{ohm}}\propto k^{?}\)`, () => 1)],
      hints: [r`Radiated field \(\propto dl\), power \(\propto\) field squared. Wire resistance \(\propto\) length.`],
      working: () => r`\[R_{\text{rad}}\propto(dl)^2,\qquad R_{\text{ohm}}\propto dl\]`,
      draws: 'The power split is drawn.', pulse: ['split'],
    },
    {
      id: 'ratio', title: 'The loss before',
      do: p => r`From \(e=${p.e0}\), find \(R_{\text{ohm}}/R_{\text{rad}}\).`,
      formula: FEFF(),
      fields: [F('ratio', r`\(R_{\text{ohm}}/R_{\text{rad}}\)`, (p, A) => A.ratio)],
      mistakes: [{ when: (v, p) => Math.abs(v.ratio - p.e0 / (1 - p.e0)) < 0.01, say: r`Upside down: \(R_{\text{ohm}}/R_{\text{rad}}=(1-e)/e\).` }],
      hints: [p => r`\(e=\dfrac{1}{1+R_{\text{ohm}}/R_{\text{rad}}}\), so \(R_{\text{ohm}}/R_{\text{rad}}=1/e-1=1/${p.e0}-1\).`],
      working: (p, A) => r`\[\frac{R_{\text{ohm}}}{R_{\text{rad}}}=\frac{1-e}{e}=\frac{1-${p.e0}}{${p.e0}}=${n(A.ratio)}\]`,
    },
    {
      id: 'e1', title: 'New efficiency',
      do: r`Find the new efficiency (as a fraction).`,
      formula: FEFF(),
      fields: [F('e1', r`\(e_{\text{new}}\)`, (p, A) => A.e1)],
      mistakes: [
        { when: (v, p, A) => Math.abs(v.e1 - A.e1pct) < 0.2, say: 'As a fraction, not a percentage (0.333, not 33.3).' },
        { when: (v, p) => Math.abs(v.e1 - Math.min(1, p.e0 * p.k)) < 0.005, say: r`The efficiency does not scale with length: put the new resistances (\(k^2R_{\text{rad}}\) and \(kR_{\text{ohm}}\)) into \(e=R_{\text{rad}}/(R_{\text{rad}}+R_{\text{ohm}})\).` },
      ],
      hints: [(p, A) => r`Take \(R_{\text{rad}}=1\) before: \(R_{\text{ohm}}=${n(A.ratio)}\). After: \(R_{\text{rad}}=${nt(A.rr, 3)}\), \(R_{\text{ohm}}=${n(A.ratio * A.ro)}\).`],
      working: (p, A) => r`\[e_{\text{new}}=\frac{${nt(A.rr, 3)}}{${nt(A.rr, 3)}+${n(A.ratio * A.ro)}}=${n(A.e1)}\]`,
      draws: 'The new split is drawn.', pulse: ['split'],
    },
  ],

  plots: [
    {
      id: 'split', title: 'Where the input power goes', h: 230, hover: 'xy',
      legend: [['--a', 'radiated'], ['--warn', 'heats the wire']],
      draw(cv, { p, A, v, done, fin }) {
        const f = frame(cv, [0, 3], [0, 1.15], { xl: '', yl: 'fraction of input power', yticks: [0, 0.25, 0.5, 0.75, 1] });
        const bar = (x, e, label) => {
          line(f, [x, x], [0, e], css('--a'), 46); line(f, [x, x], [e, 1], css('--warn'), 46);
          text(f, x, 1.04, label, css('--ink'), 0, 0, 'center'); text(f, x, e / 2, `${nt(100 * e, 3)} %`, css('--bg'), 0, 4, 'center');
        };
        bar(0.9, p.e0, 'before');
        const k = fin ? v.k : p.k, e1 = k / (k + A.ratio);
        if (done('e1')) bar(2.1, e1, fin ? `length × ${nt(k, 3)}` : 'after');
        else text(f, 2.1, 0.5, '?', css('--muted'), 0, 0, 'center');
        return f;
      },
    },
  ],

  controls: [{ id: 'k', label: 'length factor k', min: 0.25, max: 6, step: 0.25, init: p => p.k }],
  readout: ({ A, v, fin }) => (fin ? `k = ${nt(v.k, 3)}: R_rad × ${nt(v.k * v.k, 3)}, R_ohm × ${nt(v.k, 3)}\nefficiency ${nt((100 * v.k) / (v.k + A.ratio), 4)} %` : 'The slider unlocks at the end.'),
  controlsNote: 'Slide k up: the efficiency climbs toward 100 %, quickly at first. (The short-dipole formula holds only while the antenna stays short compared with λ.)',

  remember: [
    r`\(e_{cd}=R_{\text{rad}}/(R_{\text{rad}}+R_{\text{ohm}})\).`,
    r`Short dipole: \(R_{\text{rad}}=80\pi^2(dl/\lambda)^2\propto(dl)^2\); \(R_{\text{ohm}}\propto dl\).`,
    r`So \(R_{\text{ohm}}/R_{\text{rad}}\propto1/dl\): longer short antennas are more efficient.`,
  ],
};
