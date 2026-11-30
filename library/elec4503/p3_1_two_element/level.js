// ELEC 4503 practice 3.1: the two-element array factor, its nulls and maxima.
// Daily numbers: Finals Daily Problems, ELEC 4503 Day 10 (out of phase, then multiplied by a short dipole's sin(theta)).
import { F, n, nt, pick, rf, css } from '../../../playground/kit.js';
import { patternPlot, psiPlot } from '../common.js';

const r = String.raw;
const piTex = a => (a === 0 ? '0' : a === 1 ? r`\pi` : a === -1 ? r`-\pi` : `${n(a)}\\pi`);

function solve(p) {
  const kd = 2 * Math.PI * p.d, alpha = p.a * Math.PI;
  const af = th => Math.abs(Math.cos((kd * Math.cos(th) + alpha) / 2));      // |AF| / 2
  const E = rf.extremaOf(af), A = { kd, alpha, af, afmax: 2, af90: 2 * Math.abs(Math.cos(alpha / 2)), nulls: E.nulls, beam: E.beam };
  if (p.elem) {
    const tot = th => Math.sin(th) * af(th), T = rf.extremaOf(tot);
    Object.assign(A, { tot, totNulls: T.nulls, totBeam: T.beam, totVal: 2 * T.top });
  }
  return A;
}

const angle = (id, label, ans, o = {}) => F(id, label, ans, { unit: '°', tol: { abs: 0.5 }, ...o });
const angles = (pre, k, key, label) => Array.from({ length: k }, (_, i) => angle(`${pre}${i + 1}`, `${label} ${i + 1}`, (p, A) => A[key][i]));
const group = (pre, k) => [Array.from({ length: k }, (_, i) => `${pre}${i + 1}`)];

export default {
  id: 'p3_1',
  title: 'Two-element array factor',
  source: 'Practice §3 Prob 1 · daily numbers: Day 10',
  tagline: 'Two antennas a distance apart: in some directions their waves arrive in step and add, in others half a cycle apart and cancel. That is all an array is.',
  params: {
    pdfLabel: 'Practice numbers',
    pdf: { d: 1, a: 0 },
    variants: { daily: { label: 'Daily numbers', p: { d: 1, a: 1, elem: true } } },
    remix: rng => ({ d: pick(rng, [1.1, 1.2, 1.25, 1.4]), a: 0 }),
  },
  key: { kd: 6.283, alpha: 0, nulls: [60, 120], beam: [0, 90, 180] },
  keys: { daily: { kd: 6.283, alpha: 3.1416, nulls: [0, 90, 180], beam: [60, 120], totNulls: [0, 90, 180], totBeam: [63.6, 116.4], totVal: 1.764 } },
  solve,

  problem: p => r`<p>Two identical isotropic elements lie on the \(z\) axis, \(d=${n(p.d)}\lambda\) apart, fed with equal amplitudes and a progressive phase \(\alpha=${piTex(p.a)}\).
    Find the array factor, its nulls and its maxima for \(0^\circ\le\theta\le180^\circ\).${p.elem ? r` Then the elements are replaced by short (Hertzian) dipoles along \(z\): use pattern multiplication to find the total pattern's nulls, maxima and peak value.` : ''}</p>`,

  intro: r`Every array, from a two-dipole FM antenna to a phased-array radar, works by one rule: the waves from the elements arrive in a direction \(\theta\) with a phase difference
    \(\psi=kd\cos\theta+\alpha\). Where \(\psi\) is a multiple of \(2\pi\) they add (a beam), where it is an odd multiple of \(\pi\) they cancel (a null).
    The spacing \(d\) sets how fast \(\psi\) changes with angle; the feed phase \(\alpha\) slides the whole pattern. Two elements show it all.`,
  insights: {
    psi: (p, A) => r`\(\psi=${n(A.kd)}\cos\theta${A.alpha ? `+${n(A.alpha)}` : ''}\): as \(\theta\) goes from 0° to 180°, \(\psi\) sweeps from \(${n((A.kd + A.alpha) / Math.PI)}\pi\) down to \(${n((A.alpha - A.kd) / Math.PI)}\pi\). Only that window of the \(|\text{AF}|(\psi)\) curve is visible.`,
    af: (p, A) => r`\(|\text{AF}|=2|\cos(\psi/2)|\): 2 where the waves add, 0 where they cancel. Broadside (90°) it is ${nt(A.af90, 3)}${A.af90 > 1.9 ? ': in-phase elements always add broadside' : r`: the \(\pi\) feed phase cancels them broadside`}.`,
    nulls: (p, A) => r`Nulls at ${A.nulls.map(x => `${nt(x, 4)}°`).join(' and ')}: there the path difference is half a wavelength. A null can be aimed at an interferer by choosing \(d\) and \(\alpha\).`,
    beam: (p, A) => r`Full maxima at ${A.beam.map(x => `${nt(x, 4)}°`).join(', ')}. With \(d\ge\lambda\) the window holds more than one \(\psi=2\pi m\): extra full-size beams (grating lobes). Keep \(d\lt\lambda\) for a single beam.`,
    nulls3: (p, A) => r`Nulls at ${A.nulls.map(x => `${nt(x, 4)}°`).join(', ')}: with \(\alpha=\pi\) the elements cancel broadside and along the axis.`,
    beam2: (p, A) => r`Maxima at ${A.beam.map(x => `${nt(x, 4)}°`).join(' and ')}: where \(\psi=0\) and \(2\pi\). Changing \(\alpha\) moved the beams off broadside: that is beam steering.`,
    totn: (p, A) => r`The dipole's \(\sin\theta\) adds nulls along its axis (0° and 180°), where the array already had them, so the total has nulls at ${(A.totNulls || []).map(x => `${nt(x, 4)}°`).join(', ')}.`,
    tot: (p, A) => r`The total peaks at ${(A.totBeam || []).map(x => `${nt(x, 4)}°`).join(' and ')} with \(${nt(A.totVal || 0, 4)}\), below the array's 2: the element pattern tilts the beams toward broadside, where the dipole is strongest.`,
  },

  steps: [
    {
      id: 'psi', title: 'The phase difference ψ',
      do: r`Write \(\psi=kd\cos\theta+\alpha\) for this array: give \(kd\) and \(\alpha\) in radians.`,
      formula: { sheet: 'arr.af', near: ['arr.max', 'arr.uniform', 'c.eta'] },
      fields: [F('kd', r`\(kd\)`, (p, A) => A.kd, { unit: 'rad' }), F('alpha', r`\(\alpha\)`, (p, A) => A.alpha, { unit: 'rad', tol: { abs: 0.01 } })],
      mistakes: [{ when: (v, p) => Math.abs(v.kd - p.d) < 0.01, say: r`\(k=2\pi/\lambda\), so \(kd=2\pi d/\lambda\), not \(d/\lambda\).` }],
      hints: [p => r`\(kd=\dfrac{2\pi}{\lambda}(${n(p.d)}\lambda)\). You can type 2*pi.`],
      working: (p, A) => r`\[\psi=2\pi(${n(p.d)})\cos\theta+${piTex(p.a)}=${n(A.kd)}\cos\theta${A.alpha ? `+${n(A.alpha)}` : ''}\]`,
      draws: 'The visible window of ψ is shaded.', pulse: ['psi'],
    },
    {
      id: 'af', title: 'The array factor',
      do: r`For two equal elements \(|\text{AF}|=|1+e^{j\psi}|\). What is its largest possible value, and its value broadside (\(\theta=90^\circ\))?`,
      formula: { sheet: 'arr.uniform', near: ['arr.af', 'arr.mult', 'arr.max'] },
      derivation: r`With \(N=2\): \(\left|\frac{\sin\psi}{\sin(\psi/2)}\right|=\left|\frac{2\sin(\psi/2)\cos(\psi/2)}{\sin(\psi/2)}\right|=2|\cos(\psi/2)|\).`,
      fields: [F('afmax', r`\(|\text{AF}|_{\max}\)`, () => 2), F('af90', r`\(|\text{AF}|\) at \(90^\circ\)`, (p, A) => A.af90)],
      hints: [p => r`\(|\text{AF}|=2|\cos(\psi/2)|\). At \(\theta=90^\circ\), \(\cos\theta=0\) so \(\psi=\alpha=${piTex(p.a)}\).`],
      working: (p, A) => r`\[|\text{AF}|=2\left|\cos\frac{\psi}{2}\right|\le2,\qquad |\text{AF}(90^\circ)|=2|\cos(${piTex(p.a)}/2)|=${n(A.af90)}\]`,
      draws: 'The pattern is drawn.', pulse: ['pat', 'psi'],
    },
    {
      id: 'nulls', title: 'Nulls', when: p => solve(p).nulls.length === 2,
      do: r`Nulls are where \(\psi\) is an odd multiple of \(\pi\). Find both null directions between 0° and 180°.`,
      formula: { sheet: 'arr.af', near: ['arr.max', 'arr.uniform', 'rad.planes'] },
      fields: angles('n', 2, 'nulls', 'null'), unordered: group('n', 2),
      mistakes: [{ when: (v, p, A) => [v.n1, v.n2].some(x => Math.abs(x - (A.nulls[0] * Math.PI) / 180) < 0.01), say: 'Those are radians. The boxes want degrees.' }],
      hints: [(p, A) => r`\(${n(A.kd)}\cos\theta${A.alpha ? `+${n(A.alpha)}` : ''}=\pm\pi\) gives \(\cos\theta=\pm${n(Math.PI / A.kd)}\).`],
      working: (p, A) => r`\[\cos\theta=\frac{\pm\pi-\alpha}{kd}\ \Rightarrow\ \theta=${A.nulls.map(x => `${n(x)}^\circ`).join(',\\ ')}\]`,
      draws: 'The nulls are marked.', pulse: ['pat'],
    },
    {
      id: 'beam', title: 'Maxima', when: p => solve(p).beam.length === 3,
      do: r`The full maxima (\(|\text{AF}|=2\)) are where \(\psi\) is a multiple of \(2\pi\). Find all three directions.`,
      formula: { sheet: 'arr.max', near: ['arr.af', 'arr.uniform', 'rad.metrics'] },
      fields: angles('m', 3, 'beam', 'maximum'), unordered: group('m', 3),
      hints: [(p, A) => r`\(\psi=0\) and \(\psi=\pm2\pi\): \(\cos\theta=0\) and \(\cos\theta=\pm${n((2 * Math.PI) / A.kd)}\).`],
      working: (p, A) => r`\[\psi=0,\ \pm2\pi\ \Rightarrow\ \theta=${A.beam.map(x => `${n(x)}^\circ`).join(',\\ ')}\]`,
      draws: 'The beams are marked.', pulse: ['pat'],
    },
    {
      id: 'nulls3', title: 'Nulls', when: p => solve(p).nulls.length === 3,
      do: r`Nulls are where \(\psi\) is an odd multiple of \(\pi\). Find all three null directions between 0° and 180°.`,
      formula: { sheet: 'arr.af', near: ['arr.max', 'arr.uniform', 'rad.planes'] },
      fields: angles('q', 3, 'nulls', 'null'), unordered: group('q', 3),
      hints: [(p, A) => r`\(${n(A.kd)}\cos\theta+${n(A.alpha)}=-\pi,\ \pi,\ 3\pi\).`],
      working: (p, A) => r`\[\psi=-\pi,\ \pi,\ 3\pi\ \Rightarrow\ \theta=${A.nulls.map(x => `${n(x)}^\circ`).join(',\\ ')}\]`,
      draws: 'The nulls are marked.', pulse: ['pat'],
    },
    {
      id: 'beam2', title: 'Maxima', when: p => solve(p).beam.length === 2,
      do: r`Find the two directions of full maxima (\(\psi\) a multiple of \(2\pi\)).`,
      formula: { sheet: 'arr.max', near: ['arr.af', 'arr.uniform', 'rad.metrics'] },
      fields: angles('w', 2, 'beam', 'maximum'), unordered: group('w', 2),
      hints: [(p, A) => r`\(\psi=0\): \(\cos\theta=-\alpha/kd=${n(-A.alpha / A.kd)}\); \(\psi=2\pi\): \(\cos\theta=${n((2 * Math.PI - A.alpha) / A.kd)}\).`],
      working: (p, A) => r`\[\theta=${A.beam.map(x => `${n(x)}^\circ`).join(',\\ ')}\]`,
      draws: 'The beams are marked.', pulse: ['pat'],
    },
    {
      id: 'totn', title: 'Total pattern: nulls', when: p => !!p.elem,
      do: r`Now the elements are short dipoles along \(z\) (element pattern \(\sin\theta\)). Where are the total pattern's nulls?`,
      formula: { sheet: 'arr.mult', near: ['arr.af', 'ant.hertz', 'arr.uniform'] },
      fields: Array.from({ length: 3 }, (_, i) => angle(`t${i + 1}`, `null ${i + 1}`, (p, A) => (A.totNulls || [])[i] ?? 0)), unordered: group('t', 3),
      hints: [r`\(E=\sin\theta\cdot|\text{AF}|\) is zero wherever either factor is.`],
      working: (p, A) => r`\(\sin\theta=0\) at 0° and 180°; \(|\text{AF}|=0\) at ${A.nulls.map(x => `${n(x)}°`).join(', ')}. Together: ${(A.totNulls || []).map(x => `${n(x)}°`).join(', ')}.`,
      draws: 'The element and total patterns are drawn.', pulse: ['pat'],
    },
    {
      id: 'tot', title: 'Total pattern: maxima', when: p => !!p.elem,
      do: r`Find the directions of the total pattern's maxima and its peak value \(\sin\theta\,|\text{AF}|\). The hover readout and the ruler help you check.`,
      formula: { sheet: 'arr.mult', near: ['arr.af', 'ant.hertz', 'rad.metrics'] },
      fields: [angle('b1', 'maximum 1', (p, A) => (A.totBeam || [])[0] ?? 0, { graph: { abs: 1.5 } }), angle('b2', 'maximum 2', (p, A) => (A.totBeam || [])[1] ?? 0, { graph: { abs: 1.5 } }), F('totVal', 'peak value', (p, A) => A.totVal ?? 0, { graph: { rel: 0.03 } })],
      unordered: [['b1', 'b2']],
      mistakes: [{ when: (v, p, A) => [v.b1, v.b2].some(x => A.beam.some(b => Math.abs(x - b) < 0.3)), say: r`That is where the array factor peaks. Multiplied by \(\sin\theta\), the peak moves: maximize the product (try a few angles, or set its derivative to zero).` }],
      hints: [r`Maximize \(2\sin\theta|\sin(\pi\cos\theta)|\): try 60°, 62°, 64°, 66° on the calculator and narrow down.`],
      working: (p, A) => r`\[\max\ 2\sin\theta\,|\sin(\pi\cos\theta)|=${n(A.totVal ?? 0)}\ \text{at}\ \theta=${(A.totBeam || []).map(x => `${n(x)}^\circ`).join(',\\ ')}\]`,
      draws: 'The total maxima are marked.', pulse: ['pat'],
    },
  ],

  plots: [
    {
      id: 'pat', title: 'Pattern in a plane through the array axis', h: 380, hover: 'polar', measure: true,
      legend: [['--a', '|AF| (normalized)'], ['--locus', 'element sin θ'], ['--d', 'total'], ['--b', 'nulls'], ['--c', 'maxima']],
      draw(cv, { p, A, v, done, fin }) {
        if (!done('af')) return patternPlot(cv, [], { note: 'Find the array factor to draw the pattern.' });
        const kd = fin ? 2 * Math.PI * v.d : A.kd, al = fin ? (v.al * Math.PI) / 180 : A.alpha;
        const af = th => Math.abs(Math.cos((kd * Math.cos(th) + al) / 2));
        const curves = [{ r: af }], rays = [];
        if (!fin) {
          if (done('nulls') || done('nulls3')) A.nulls.forEach(x => rays.push({ deg: x, col: css('--b') }));
          if (done('beam') || done('beam2')) A.beam.forEach(x => rays.push({ deg: x, col: css('--c'), label: `${nt(x, 4)}°` }));
          if (p.elem && done('totn')) {
            curves[0].wd = 1.5;
            curves.push({ r: th => Math.sin(th), col: css('--locus'), wd: 1.4, dash: [4, 3] });
            curves.push({ r: th => (2 * A.tot(th)) / A.totVal, col: css('--d'), wd: 2.6 });
          }
          if (p.elem && done('tot')) A.totBeam.forEach(x => rays.push({ deg: x, col: css('--d'), label: `${nt(x, 4)}°` }));
        }
        return patternPlot(cv, curves, { rays, axisLabel: 'z (array axis)' });
      },
    },
    {
      id: 'psi', title: '|AF| against ψ: the visible window', h: 210, hover: 'xy',
      legend: [['--a', 'visible part'], ['--locus', 'the rest of the curve'], ['--c', 'window: α − kd to α + kd']],
      draw(cv, { A, v, done, fin }) {
        const fn = psi => Math.abs(Math.cos(psi / 2));
        if (!done('psi')) return psiPlot(cv, fn, [-1, 1], { visible: false, note: 'Find kd and α to place the window.' });
        const kd = fin ? 2 * Math.PI * v.d : A.kd, al = fin ? (v.al * Math.PI) / 180 : A.alpha;
        return psiPlot(cv, fn, [al - kd, al + kd]);
      },
    },
  ],

  controls: [
    { id: 'd', label: 'spacing d (λ)', min: 0.1, max: 2, step: 0.05, init: p => p.d },
    { id: 'al', label: 'feed phase α (°)', min: -180, max: 180, step: 5, init: p => p.a * 180 },
  ],
  readout: ({ v, done }) => {
    if (!done('beam') && !done('beam2')) return 'The sliders unlock at the end.';
    const kd = 2 * Math.PI * v.d, al = (v.al * Math.PI) / 180, E = rf.extremaOf(th => Math.abs(Math.cos((kd * Math.cos(th) + al) / 2)));
    return `d = ${nt(v.d, 3)} λ   α = ${nt(v.al, 3)}°\nnulls: ${E.nulls.map(x => `${nt(x, 4)}°`).join(', ') || 'none'}\nfull maxima: ${E.beam.map(x => `${nt(x, 4)}°`).join(', ') || 'none (the peak is outside the window)'}`;
  },
  controlsNote: 'Shrink d below λ/2: the window narrows and the nulls disappear. Grow it past λ: grating lobes appear. Change α: the beam swings (endfire when α = ±kd).',

  remember: [
    r`\(\psi=kd\cos\theta+\alpha\), \(k=2\pi/\lambda\); for two elements \(|\text{AF}|=2|\cos(\psi/2)|\).`,
    r`Nulls: \(\psi=\pm\pi,\pm3\pi,\dots\); maxima: \(\psi=0,\pm2\pi,\dots\); only \(\alpha-kd\le\psi\le\alpha+kd\) is visible.`,
    r`Pattern multiplication: total \(=\) element pattern \(\times\) AF (a \(z\) dipole contributes \(\sin\theta\)).`,
  ],
};
