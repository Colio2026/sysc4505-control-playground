// ELEC 4503 practice 3.1: the two-element array factor, its nulls and maxima.
// Daily numbers: Finals Daily Problems, ELEC 4503 Day 10 (out of phase, then multiplied by a short dipole's sin(theta)).
import { F, W, n, nt, pick, rf, css } from '../../../playground/kit.js';
import { patternPlot, psiPlot } from '../common.js';

const r = String.raw;
const piTex = a => (a === 0 ? '0' : a === 1 ? r`\pi` : a === -1 ? r`-\pi` : `${n(a)}\\pi`);
const rad = d => (d * Math.PI) / 180;
const piN = v => piTex(Math.round(v / Math.PI));                      // a multiple of pi, as TeX
const piV = v => { const m = v / Math.PI; return Math.abs(m - Math.round(m)) < 1e-6 ? piTex(Math.round(m)) : r`${n(m, 3)}\pi`; };
const given = (p, A) => r`\(d=${n(p.d)}\lambda\), \(\alpha=${piTex(p.a)}\), so \(\beta d=${n(A.kd)}\) rad (step 1)`;

// Sheet lines (factories: the library writes each line's TeX into the object).
const LAMBDA = () => ({ sheet: 'c.lambda', near: ['wg.vel', 'wg.beta', 'c.consts'] });
const AF = () => ({ sheet: 'arr.af', near: ['arr.uniform', 'arr.max', 'arr.mult'] });
const TRIG = () => ({ sheet: 'c.trig', near: ['arr.uniform', 'int.sin2cos', 'c.domega'] });
const MULT = () => ({ sheet: 'arr.mult', near: ['arr.af', 'arr.uniform', 'arr.max'] });
const Q_LAMBDA = r`\(\beta=\omega/v=2\pi/\lambda\) (sheet §1)`;
const Q_AF = r`\(\text{AF}=\sum_{n=0}^{N-1}a_ne^{jn\psi}\), \(\ \psi=\beta d\cos\theta+\alpha\) (sheet §5)`;
const Q_TRIG = r`\(1+e^{jx}=2e^{jx/2}\cos(x/2)\) (sheet §1)`;
const Q_MULT = r`\(E_{\text{tot}}=(\text{element pattern})\times(\text{AF})\); Hertzian dipole along \(z\): \(|E_\theta|\propto\sin\theta\) (sheet §5)`;
// From the sheet's AF and identity to |AF| for two equal elements.
const twoLines = [r`\(N=2,\ a_0=a_1=1:\ \ \text{AF}=1+e^{j\psi}\)`,
  r`identity (sheet): \(1+e^{jx}=2e^{jx/2}\cos(x/2)\)`,
  r`with \(x=\psi\): \(\ \text{AF}=2e^{j\psi/2}\cos(\psi/2)\)`,
  r`identity \(|e^{jx}|=1\) for real \(x\)`,
  r`so \(|\text{AF}|=2|e^{j\psi/2}||\cos(\psi/2)|=2|\cos(\psi/2)|\)`];
// The visible range of psi, the values of psi that qualify in it, and cos(theta) from the sheet's psi.
const windowLines = (p, A, angs, what) => [
  r`\(\theta=0^\circ:\ \psi=\beta d+\alpha=${piV(A.alpha + A.kd)}\)`,
  r`\(\theta=180^\circ:\ \psi=-\beta d+\alpha=${piV(A.alpha - A.kd)}\)`,
  r`${what} from \(${piV(A.alpha - A.kd)}\) to \(${piV(A.alpha + A.kd)}\): \(\psi=${angs.map(x => piN(A.kd * Math.cos(rad(x)) + A.alpha)).join(',\\ ')}\)`,
  r`solve the sheet's \(\psi\) for \(\cos\theta\):`,
  r`\(\psi=\beta d\cos\theta+\alpha\ \Rightarrow\ \cos\theta=\dfrac{\psi-\alpha}{\beta d}\)`,
  r`then \(\theta=\cos^{-1}(\cos\theta)\), which lies in \([0^\circ,180^\circ]\)`];
const nullWork = (p, A) => [...twoLines,
  r`rule: \(\cos u=0\) at \(u=\pm\dfrac{\pi}{2},\pm\dfrac{3\pi}{2},\dots\)`,
  r`\(|\text{AF}|=0\) when \(\cos(\psi/2)=0\): \(\ \dfrac{\psi}{2}=\pm\dfrac{\pi}{2},\pm\dfrac{3\pi}{2},\dots\)`,
  r`so \(\psi=\pm\pi,\pm3\pi,\dots\) (odd multiples of \(\pi\))`,
  ...windowLines(p, A, A.nulls, r`odd multiples of \(\pi\)`), ...solveLines(p, A, A.nulls)];
const beamWork = (p, A) => [...twoLines,
  r`rule: \(|\cos u|\le1\), and \(|\cos u|=1\) at \(u=0,\pm\pi,\pm2\pi,\dots\)`,
  r`\(|\text{AF}|=2\) when \(|\cos(\psi/2)|=1\): \(\ \dfrac{\psi}{2}=0,\pm\pi,\dots\)`,
  r`so \(\psi=0,\pm2\pi,\dots\) (multiples of \(2\pi\))`,
  ...windowLines(p, A, A.beam, r`multiples of \(2\pi\)`), ...solveLines(p, A, A.beam)];
const NULL_HINT = r`From the sheet's AF with \(N=2\) and its identity for \(1+e^{jx}\), find the \(\psi\) where \(|\text{AF}|=0\). Put \(\theta=0^\circ\) and \(180^\circ\) into \(\psi=\beta d\cos\theta+\alpha\) to see which of them are visible, then solve for \(\cos\theta\).`;
const BEAM_HINT = r`From the sheet's AF with \(N=2\) and its identity for \(1+e^{jx}\), find the \(\psi\) where \(|\text{AF}|=2\). Put \(\theta=0^\circ\) and \(180^\circ\) into \(\psi=\beta d\cos\theta+\alpha\) to see which of them are visible, then solve for \(\cos\theta\).`;
// One substituted line per direction: psi at that angle, then cos(theta) = (psi - alpha)/kd.
const solveLines = (p, A, angs) => angs.map(x => {
  const psi = A.kd * Math.cos(rad(x)) + A.alpha;
  return r`\(\psi=${piN(psi)}:\ \cos\theta=\dfrac{${piN(psi)}-${piTex(p.a)}}{${n(A.kd)}}=${n(Math.cos(rad(x)), 3)}\ \Rightarrow\ \theta=${n(x)}^\circ\)`;
});
const list = xs => xs.map(x => `${n(x)}^\\circ`).join(',\\ ');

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
      do: r`Write \(\psi\) for this array: give \(kd\) and \(\alpha\) in radians.`,
      formula: [LAMBDA(), AF()],
      fields: [F('kd', r`\(kd\)`, (p, A) => A.kd, { unit: 'rad' }), F('alpha', r`\(\alpha\)`, (p, A) => A.alpha, { unit: 'rad', tol: { abs: 0.01 } })],
      mistakes: [{ when: (v, p) => Math.abs(v.kd - p.d) < 0.01, say: r`\(k=2\pi/\lambda\), so \(kd=2\pi d/\lambda\), not \(d/\lambda\).` }],
      hints: [p => r`The sheet's \(\beta=2\pi/\lambda\) is \(k\): multiply it by \(d=${n(p.d)}\lambda\) (the \(\lambda\) cancels). \(\alpha\) is the progressive phase in \(\psi=\beta d\cos\theta+\alpha\). You can type 2*pi.`],
      working: (p, A) => W({
        given: r`\(d=${n(p.d)}\lambda\), progressive phase \(\alpha=${piTex(p.a)}\)`,
        need: r`\(kd\) and \(\alpha\) in radians`,
        formulas: [Q_LAMBDA, Q_AF],
        work: [r`the sheet's \(\beta\) is the wavenumber \(k\), so \(\beta d\) is \(kd\)`,
          r`\(\beta d=\dfrac{2\pi}{\lambda}\cdot${n(p.d)}\lambda=2\pi(${n(p.d)})\)`,
          r`\(\beta d=${n(A.kd)}\) rad`,
          r`\(\alpha=${p.a ? `${piTex(p.a)}=${n(A.alpha)}` : '0'}\) rad (the progressive phase, given)`,
          r`\(\psi=\beta d\cos\theta+\alpha=${n(A.kd)}\cos\theta${A.alpha ? `+${n(A.alpha)}` : ''}\)`],
        therefore: r`\(kd=\beta d=${n(A.kd)}\) rad and \(\alpha=${n(A.alpha)}\) rad.`,
      }),
      draws: 'The visible window of ψ is shaded.', pulse: ['psi'],
    },
    {
      id: 'af', title: 'The array factor',
      do: r`For these two equal elements, what is the largest possible value of \(|\text{AF}|\), and its value broadside (\(\theta=90^\circ\))?`,
      formula: [AF(), TRIG()],
      derivation: r`The sheet's uniform-array line gives the same with \(N=2\): \(\left|\frac{\sin\psi}{\sin(\psi/2)}\right|=\left|\frac{2\sin(\psi/2)\cos(\psi/2)}{\sin(\psi/2)}\right|=2|\cos(\psi/2)|\).`,
      fields: [F('afmax', r`\(|\text{AF}|_{\max}\)`, () => 2), F('af90', r`\(|\text{AF}|\) at \(90^\circ\)`, (p, A) => A.af90)],
      hints: [r`Write the sheet's AF with \(N=2\) and \(a_0=a_1=1\), then use the sheet's identity for \(1+e^{jx}\). At \(\theta=90^\circ\), \(\cos\theta=0\).`],
      working: (p, A) => W({
        given: r`two equal elements (\(N=2\)); ${given(p, A)}`,
        need: r`the largest \(|\text{AF}|\), and \(|\text{AF}|\) at \(\theta=90^\circ\)`,
        formulas: [Q_AF, Q_TRIG],
        work: [...twoLines,
          r`rule: \(|\cos u|\le1\), with \(|\cos u|=1\) at \(u=0\)`,
          r`so \(|\text{AF}|_{\max}=2(1)=2\) (at \(\psi=0\))`,
          r`at \(90^\circ\): \(\cos90^\circ=0\), so \(\psi=${n(A.kd)}(0)+${piTex(p.a)}=${piTex(p.a)}\)`,
          r`\(|\text{AF}|=2\left|\cos\dfrac{${piTex(p.a)}}{2}\right|=${n(A.af90)}\)`],
        therefore: r`\(|\text{AF}|_{\max}=2\) and \(|\text{AF}(90^\circ)|=${n(A.af90)}\).`,
      }),
      draws: 'The pattern is drawn.', pulse: ['pat', 'psi'],
    },
    {
      id: 'nulls', title: 'Nulls', when: p => solve(p).nulls.length === 2,
      do: r`Find both null directions between 0° and 180°.`,
      formula: [AF(), TRIG()],
      fields: angles('n', 2, 'nulls', 'null'), unordered: group('n', 2),
      mistakes: [{ when: (v, p, A) => [v.n1, v.n2].some(x => Math.abs(x - (A.nulls[0] * Math.PI) / 180) < 0.01), say: 'Those are radians. The boxes want degrees.' }],
      hints: [NULL_HINT],
      working: (p, A) => W({
        given: given(p, A),
        need: r`the null directions, \(0^\circ\le\theta\le180^\circ\)`,
        formulas: [Q_AF, Q_TRIG],
        work: nullWork(p, A),
        therefore: r`nulls at \(\theta=${list(A.nulls)}\).`,
      }),
      draws: 'The nulls are marked.', pulse: ['pat'],
    },
    {
      id: 'beam', title: 'Maxima', when: p => solve(p).beam.length === 3,
      do: r`Find all three directions of full maxima (\(|\text{AF}|=2\)).`,
      formula: [AF(), TRIG()],
      fields: angles('m', 3, 'beam', 'maximum'), unordered: group('m', 3),
      hints: [BEAM_HINT],
      working: (p, A) => W({
        given: given(p, A),
        need: r`the directions where \(|\text{AF}|=2\)`,
        formulas: [Q_AF, Q_TRIG],
        work: beamWork(p, A),
        therefore: r`full maxima at \(\theta=${list(A.beam)}\).`,
      }),
      draws: 'The beams are marked.', pulse: ['pat'],
    },
    {
      id: 'nulls3', title: 'Nulls', when: p => solve(p).nulls.length === 3,
      do: r`Find all three null directions between 0° and 180°.`,
      formula: [AF(), TRIG()],
      fields: angles('q', 3, 'nulls', 'null'), unordered: group('q', 3),
      hints: [NULL_HINT],
      working: (p, A) => W({
        given: given(p, A),
        need: r`the null directions, \(0^\circ\le\theta\le180^\circ\)`,
        formulas: [Q_AF, Q_TRIG],
        work: nullWork(p, A),
        therefore: r`nulls at \(\theta=${list(A.nulls)}\).`,
      }),
      draws: 'The nulls are marked.', pulse: ['pat'],
    },
    {
      id: 'beam2', title: 'Maxima', when: p => solve(p).beam.length === 2,
      do: r`Find the two directions of full maxima (\(|\text{AF}|=2\)).`,
      formula: [AF(), TRIG()],
      fields: angles('w', 2, 'beam', 'maximum'), unordered: group('w', 2),
      hints: [BEAM_HINT],
      working: (p, A) => W({
        given: given(p, A),
        need: r`the directions where \(|\text{AF}|=2\)`,
        formulas: [Q_AF, Q_TRIG],
        work: beamWork(p, A),
        therefore: r`full maxima at \(\theta=${list(A.beam)}\).`,
      }),
      draws: 'The beams are marked.', pulse: ['pat'],
    },
    {
      id: 'totn', title: 'Total pattern: nulls', when: p => !!p.elem,
      do: r`Now the elements are short dipoles along \(z\). Where are the total pattern's nulls?`,
      formula: MULT(),
      fields: Array.from({ length: 3 }, (_, i) => angle(`t${i + 1}`, `null ${i + 1}`, (p, A) => (A.totNulls || [])[i] ?? 0)), unordered: group('t', 3),
      hints: [r`Pattern multiplication: the total is zero wherever either factor is.`],
      working: (p, A) => W({
        given: r`short dipoles along \(z\); array nulls at \(\theta=${list(A.nulls)}\) (step before)`,
        need: r`the nulls of the total pattern`,
        formulas: Q_MULT,
        work: [r`\(|E_{\text{tot}}|\propto\sin\theta\cdot|\text{AF}|\)`,
          r`a product is zero wherever either factor is zero`,
          r`\(\sin\theta=0\Rightarrow\theta=0^\circ,\ 180^\circ\)`,
          r`\(|\text{AF}|=0\Rightarrow\theta=${list(A.nulls)}\)`,
          r`together: \(\theta=${list(A.totNulls || [])}\)`],
        therefore: r`the total pattern has nulls at \(\theta=${list(A.totNulls || [])}\).`,
      }),
      draws: 'The element and total patterns are drawn.', pulse: ['pat'],
    },
    {
      id: 'tot', title: 'Total pattern: maxima', when: p => !!p.elem,
      do: r`Find the directions of the total pattern's maxima and its peak value \(\sin\theta\,|\text{AF}|\). The hover readout and the ruler help you check.`,
      formula: MULT(),
      fields: [angle('b1', 'maximum 1', (p, A) => (A.totBeam || [])[0] ?? 0, { graph: { abs: 1.5 } }), angle('b2', 'maximum 2', (p, A) => (A.totBeam || [])[1] ?? 0, { graph: { abs: 1.5 } }), F('totVal', 'peak value', (p, A) => A.totVal ?? 0, { graph: { rel: 0.03 } })],
      unordered: [['b1', 'b2']],
      mistakes: [{ when: (v, p, A) => [v.b1, v.b2].some(x => A.beam.some(b => Math.abs(x - b) < 0.3)), say: r`That is where the array factor peaks. Multiplied by \(\sin\theta\), the peak moves: maximize the product (try a few angles, or set its derivative to zero).` }],
      hints: [r`Pattern multiplication: maximize \(\sin\theta\cdot2|\cos(\psi/2)|\) with your \(\psi\). Try a few angles near the array's beams on the calculator and narrow down.`],
      working: (p, A) => {
        const b = (A.totBeam || [0])[0], E = th => 2 * A.tot(rad(th));          // sin(theta) |AF|
        return W({
          given: r`\(|\text{AF}|=2|\cos(\psi/2)|\), \(\psi=${n(A.kd)}\cos\theta+${n(A.alpha)}\) (steps before)`,
          need: r`where the total is largest, and how large`,
          formulas: Q_MULT,
          work: [r`\(|E_{\text{tot}}|\propto\sin\theta\cdot2\left|\cos\dfrac{\psi}{2}\right|\)`,
            r`no closed form for its peak: try angles near the array's beams and narrow down`,
            ...[b - 2, b, b + 2].map(x => r`\(\theta=${n(x)}^\circ:\ \ ${n(Math.sin(rad(x)), 4)}\times${n(E(x) / Math.sin(rad(x)), 4)}=${n(E(x), 4)}\)`),
            r`\(\theta=${n(b)}^\circ\) beats both neighbours: a maximum, value \(${n(E(b), 4)}\)`,
            r`identities \(\cos(180^\circ-\theta)=-\cos\theta\), \(\ \sin(180^\circ-\theta)=\sin\theta\)`,
            r`so \(\theta\to180^\circ-\theta\) turns \(\psi\) into \(2\alpha-\psi\) and keeps \(\sin\theta\)`,
            r`identity \(|\cos(\alpha-u)|=|\cos u|\) for \(\alpha=${piTex(p.a)}\) (a multiple of \(\pi\))`,
            r`so \(|\cos((2\alpha-\psi)/2)|=|\cos(\psi/2)|\): the pattern is symmetric about \(90^\circ\)`,
            r`the other maximum is at \(180^\circ-${n(b)}^\circ=${n(180 - b)}^\circ\)`],
          therefore: r`the total peaks at \(\theta=${list(A.totBeam || [])}\), value \(${n(A.totVal ?? 0)}\).`,
        });
      },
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
        return patternPlot(cv, curves, { rays, axisLabel: 'z (array axis)', rLabel: curves.length > 1 ? ['radius =', 'each ÷ its max'] : undefined });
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
