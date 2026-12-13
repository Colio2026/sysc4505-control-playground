// ELEC 4503 practice 3.2: two-element patterns for three spacings and feed phases (broadside, endfire, grating).
import { F, W, n, nt, rf, css } from '../../../playground/kit.js';
import { patternPlot, psiPlot } from '../common.js';

const r = String.raw;
const piTex = a => (a === 0 ? '0' : a === 1 ? r`\pi` : a === -1 ? r`-\pi` : r`${n(a)}\pi`);
const rad = d => (d * Math.PI) / 180;
const piV = v => { const m = v / Math.PI; return Math.abs(m - Math.round(m)) < 1e-4 ? piTex(Math.round(m)) : r`${n(m, 3)}\pi`; };
const list = xs => xs.map(x => `${n(x)}^\\circ`).join(',\\ ');
const givenOf = (p, x, i) => [r`\(\alpha=${piTex(p.cases[i].a)}\), \(\ \beta d=${n(x.kd)}\) rad (nulls step)`,
  r`\(\psi(180^\circ)=${piV(x.alpha - x.kd)}\), \(\ \psi(0^\circ)=${piV(x.alpha + x.kd)}\)`];
// One substituted line per direction: psi there, then cos(theta) = (psi - alpha)/(beta d).
// Nulls and full beams sit exactly on multiples of pi: snap the numerically found angle's psi to it.
const piN = v => piTex(Math.round(v / Math.PI));
const lines = (p, x, i, angs) => angs.map(t => {
  const psi = x.kd * Math.cos(rad(t)) + x.alpha;
  return r`\(\psi=${piN(psi)}:\ \cos\theta=\dfrac{${piN(psi)}-${piTex(p.cases[i].a)}}{${n(x.kd)}}=${n(Math.cos(rad(t)), 3)}\ \Rightarrow\ \theta=${n(t)}^\circ\)`;
});
const psiList = (x, angs) => angs.map(t => piN(x.kd * Math.cos(rad(t)) + x.alpha)).join(',\\ ');

// Sheet lines (factories: the library writes each line's TeX into the object).
const LAMBDA = () => ({ sheet: 'c.lambda', near: ['wg.vel', 'wg.beta', 'c.consts'] });
const AF = () => ({ sheet: 'arr.af', near: ['arr.uniform', 'arr.max', 'arr.mult'] });
const TRIG = () => ({ sheet: 'c.trig', near: ['arr.uniform', 'int.sin2cos', 'c.domega'] });
const MAX = () => ({ sheet: 'arr.max', near: ['arr.af', 'arr.uniform', 'arr.mult'] });
const Q_LAMBDA = r`\(\beta=\omega/v=2\pi/\lambda\) (sheet §1)`;
const Q_AF = r`\(\text{AF}=\sum_{n=0}^{N-1}a_ne^{jn\psi}\), \(\ \psi=\beta d\cos\theta+\alpha\) (sheet §5)`;
const Q_TRIG = r`\(1+e^{jx}=2e^{jx/2}\cos(x/2)\) (sheet §1)`;
const Q_MAX = r`main beam: \(\theta_{\max}=\cos^{-1}\!\big(-\alpha/(\beta d)\big)\) when that angle is real (sheet §5)`;
const SOLVE = [r`solve the sheet's \(\psi\) for \(\cos\theta\):`,
  r`\(\psi=\beta d\cos\theta+\alpha\ \Rightarrow\ \cos\theta=\dfrac{\psi-\alpha}{\beta d}\)`,
  r`then \(\theta=\cos^{-1}(\cos\theta)\), which lies in \([0^\circ,180^\circ]\)`];
const NEED = [{ nulls: 2, beam: 2 }, { nulls: 1, beam: 1 }, { nulls: 2, beam: 1 }];       // what each part asks for
const L = ['a', 'b', 'c'];

function one(c) {
  const kd = 2 * Math.PI * c.d, alpha = c.a * Math.PI, af = th => Math.abs(Math.cos((kd * Math.cos(th) + alpha) / 2));
  const E = rf.extremaOf(af);
  return { kd, alpha, af, nulls: E.nulls, beam: E.beam, end: af(0) / E.top };
}

function solve(p) {
  const list = p.cases.map(one), A = { list };
  list.forEach((x, i) => Object.assign(A, { [`${L[i]}Nulls`]: x.nulls, [`${L[i]}Beam`]: x.beam }));
  A.cEnd = list[2].end;
  return A;
}

const angle = (id, label, ans, o = {}) => F(id, label, ans, { unit: '°', tol: { abs: 0.5 }, ...o });

function caseSteps(i) {
  const c = L[i], need = NEED[i];
  const nullIds = Array.from({ length: need.nulls }, (_, k) => `${c}n${k + 1}`), beamIds = Array.from({ length: need.beam }, (_, k) => `${c}b${k + 1}`);
  const nulls = {
    id: `${c}N`, title: `(${c}) Nulls`,
    do: p => r`Part (${c}): \(d=${n(p.cases[i].d)}\lambda\), \(\alpha=${piTex(p.cases[i].a)}\). Find the null direction${need.nulls > 1 ? 's' : ''} between 0° and 180°.`,
    formula: [LAMBDA(), AF(), TRIG()],
    fields: nullIds.map((id, k) => angle(id, need.nulls > 1 ? `null ${k + 1}` : 'null', (p, A) => A.list[i].nulls[k])),
    unordered: need.nulls > 1 ? [nullIds] : undefined,
    hints: [r`Get \(\beta d\) from \(\beta=2\pi/\lambda\). With \(N=2\) the sheet's AF is \(1+e^{j\psi}\): its identity for \(1+e^{jx}\) gives \(|\text{AF}|\). Put \(\theta=0^\circ\) and \(180^\circ\) into \(\psi\): which of the \(\psi\) where \(|\text{AF}|=0\) lie between?`],
    working: (p, A) => {
      const x = A.list[i], cs = p.cases[i];
      return W({
        given: r`\(d=${n(cs.d)}\lambda\), \(\alpha=${piTex(cs.a)}\), two equal elements`,
        need: r`the null direction${need.nulls > 1 ? 's' : ''}, \(0^\circ\le\theta\le180^\circ\)`,
        formulas: [Q_LAMBDA, Q_AF, Q_TRIG],
        work: [r`\(\beta d\ (=kd)=\dfrac{2\pi}{\lambda}\cdot${n(cs.d)}\lambda=2\pi(${n(cs.d)})=${n(x.kd)}\) rad`,
          r`\(N=2,\ a_0=a_1=1:\ \ \text{AF}=1+e^{j\psi}\)`,
          r`identity (sheet): \(1+e^{jx}=2e^{jx/2}\cos(x/2)\)`,
          r`with \(x=\psi\): \(\ \text{AF}=2e^{j\psi/2}\cos(\psi/2)\)`,
          r`identity \(|e^{jx}|=1\) for real \(x\)`,
          r`so \(|\text{AF}|=2|e^{j\psi/2}||\cos(\psi/2)|=2|\cos(\psi/2)|\)`,
          r`rule: \(\cos u=0\) at \(u=\pm\dfrac{\pi}{2},\pm\dfrac{3\pi}{2},\dots\)`,
          r`zero when \(\dfrac{\psi}{2}=\pm\dfrac{\pi}{2},\pm\dfrac{3\pi}{2},\dots\): \(\ \psi=\pm\pi,\pm3\pi,\dots\)`,
          r`\(\theta=0^\circ:\ \psi=\beta d+\alpha=${piV(x.alpha + x.kd)}\)`,
          r`\(\theta=180^\circ:\ \psi=-\beta d+\alpha=${piV(x.alpha - x.kd)}\)`,
          r`odd multiples of \(\pi\) between those: \(\psi=${psiList(x, x.nulls)}\)`,
          ...SOLVE, ...lines(p, x, i, x.nulls)],
        therefore: r`null${need.nulls > 1 ? 's' : ''} at \(\theta=${list(x.nulls)}\).`,
      });
    },
    draws: 'The pattern and its nulls are drawn.', pulse: ['pat', 'psi'],
  };
  const beam = {
    id: `${c}B`, title: `(${c}) ${need.beam > 1 ? 'Maxima' : 'Main beam'}`,
    do: need.beam > 1 ? r`Find the directions where \(|\text{AF}|\) reaches its full value.` : r`Find the direction of the main beam (the largest \(|\text{AF}|\) in the visible range).`,
    formula: i === 0 ? [AF(), TRIG()] : [MAX(), TRIG()],
    fields: [
      ...beamIds.map((id, k) => angle(id, need.beam > 1 ? `maximum ${k + 1}` : 'beam', (p, A) => A.list[i].beam[k])),
      ...(i === 2 ? [F('cEnd', r`endfire level \(|\text{AF}(0^\circ)|/|\text{AF}|_{\max}\)`, (p, A) => A.cEnd)] : []),
    ],
    unordered: need.beam > 1 ? [beamIds] : undefined,
    hints: [i === 0
      ? r`\(|\text{AF}|=2|\cos(\psi/2)|\) (sheet identity) is full where \(|\cos(\psi/2)|=1\). Which of those \(\psi\) lie between \(\psi(180^\circ)\) and \(\psi(0^\circ)\)? Then solve \(\psi=\beta d\cos\theta+\alpha\) for \(\cos\theta\).`
      : r`Try the sheet's main-beam line with your \(\alpha\) and \(\beta d\). If that angle is not real, \(|\text{AF}|=2|\cos(\psi/2)|\) is largest at the end of the \(\psi\) range nearest a multiple of \(2\pi\): compare both ends.${i === 2 ? r` For the endfire level put \(\theta=0^\circ\) into \(\psi\) and compare \(|\text{AF}|\) with its maximum.` : ''}`],
    working: (p, A) => {
      const x = A.list[i], c0 = -x.alpha / x.kd + 0, inside = Math.abs(c0) <= 1, full = x.beam.every(t => x.af(rad(t)) > 0.999);
      const top = Math.max(...x.beam.map(t => x.af(rad(t))));                 // |AF|/2 at the beam
      const mult = [r`\(|\text{AF}|=2|\cos(\psi/2)|\) (nulls step)`,
        r`rule: \(|\cos u|\le1\), and \(|\cos u|=1\) at \(u=0,\pm\pi,\pm2\pi,\dots\)`,
        r`full (\(|\text{AF}|=2\)) when \(\dfrac{\psi}{2}=0,\pm\pi,\dots\): \(\ \psi=0,\pm2\pi,\dots\)`,
        r`multiples of \(2\pi\) from \(${piV(x.alpha - x.kd)}\) to \(${piV(x.alpha + x.kd)}\): \(\psi=${psiList(x, x.beam)}\)`, ...SOLVE, ...lines(p, x, i, x.beam)];
      const maxLines = [r`\(-\dfrac{\alpha}{\beta d}=-\dfrac{${n(x.alpha)}}{${n(x.kd)}}=${n(c0, 3)}\)`,
        ...(inside ? [r`\(\theta_{\max}=\cos^{-1}(${n(c0, 3)})=${n(x.beam[0])}^\circ\)`]
          : [r`rule: \(\cos^{-1}u\) is real only for \(|u|\le1\)`, r`\(|${n(c0, 3)}|>1\): no real \(\theta_{\max}\), so \(\psi=0\) is not visible`])];
      const ends = [r`no multiple of \(2\pi\) is visible either, so check both ends of the \(\psi\) range, with \(|\text{AF}|/2=|\cos(\psi/2)|\):`,
        r`\(\theta=180^\circ\): \(\psi=${piV(x.alpha - x.kd)}\), \(\ |\cos(\psi/2)|=${n(x.af(Math.PI))}\)`,
        r`\(\theta=0^\circ\): \(\psi=${piV(x.alpha + x.kd)}\), \(\ |\cos(\psi/2)|=${n(x.af(0))}\)`,
        r`the larger end, nearest a multiple of \(2\pi\), is the main beam: \(\theta=${list(x.beam)}\)`];
      const work = need.beam > 1 ? mult
        : inside ? [...maxLines, r`there \(\psi=0\), so \(|\text{AF}|=2|\cos0|=2(1)=2\): the full value`]
          : [...maxLines, ...(full ? mult : ends)];
      if (i === 2) work.push(r`endfire, \(\theta=0^\circ\): \(\psi=\beta d+\alpha=${piV(x.kd + x.alpha)}\)`,
        r`\(\dfrac{|\text{AF}(0^\circ)|}{|\text{AF}|_{\max}}=\dfrac{2|\cos(${piV(x.kd + x.alpha)}/2)|}{${n(2 * top)}}=${n(A.cEnd)}\)`);
      return W({
        given: givenOf(p, x, i),
        need: need.beam > 1 ? r`the directions where \(|\text{AF}|\) is full` : r`the main beam direction${i === 2 ? r`, and the level along the axis` : ''}`,
        formulas: i === 0 ? [Q_AF, Q_TRIG] : [Q_MAX, Q_TRIG],
        work,
        therefore: r`${need.beam > 1 ? 'maxima' : 'beam'} at \(\theta=${list(x.beam)}\)${i === 2 ? r`; endfire level \(${n(A.cEnd)}\) of the maximum` : ''}.`,
      });
    },
    draws: 'The beam is marked.', pulse: ['pat'],
  };
  return [nulls, beam];
}

export default {
  id: 'p3_2',
  title: 'Two-element group patterns',
  source: 'Practice §3 Prob 2',
  tagline: 'Same two elements, three spacings and feed phases: a tilted pair of beams, a single beam off the end, and a broadside beam with lobes. Spacing and phase are the designer\'s two knobs.',
  params: {
    pdfLabel: 'Practice numbers',
    pdf: { cases: [{ d: 1, a: 0.5 }, { d: 0.25, a: 0.75 }, { d: 0.75, a: 0 }] },
    remix: rng => {
      const ds = Array.from({ length: 26 }, (_, k) => 0.25 + 0.05 * k), as = [0, 0.25, 0.5, 0.75, -0.25, -0.5, -0.75, 1];
      const cases = NEED.map((need, i) => {
        for (let t = 0; t < 200; t++) {
          const c = { d: +ds[Math.floor(rng() * ds.length)].toFixed(2), a: as[Math.floor(rng() * as.length)] }, x = one(c);
          if (x.nulls.length === need.nulls && x.beam.length === need.beam && x.nulls.every(v => v > 1 && v < 179)) return c;
        }
        return [{ d: 1, a: 0.5 }, { d: 0.25, a: 0.75 }, { d: 0.75, a: 0 }][i];
      });
      return { cases };
    },
  },
  key: { aNulls: [75.52, 138.59], aBeam: [41.41, 104.48], bNulls: [60], bBeam: [180], cNulls: [48.19, 131.81], cBeam: [90], cEnd: 0.7071 },
  solve,

  problem: p => r`<p>Two isotropic elements on the \(z\) axis are fed with equal amplitudes. Sketch the array factor and find its nulls and maxima for
    (a) \(d=${n(p.cases[0].d)}\lambda,\ \alpha=${piTex(p.cases[0].a)}\); (b) \(d=${n(p.cases[1].d)}\lambda,\ \alpha=${piTex(p.cases[1].a)}\); (c) \(d=${n(p.cases[2].d)}\lambda,\ \alpha=${piTex(p.cases[2].a)}\) (also give the level along the axis relative to the maximum).</p>`,

  intro: r`An array designer has two knobs per element pair: spacing and feed phase. Spacing decides how much of the \(|\text{AF}|(\psi)\) curve is visible
    (the window is \(2kd\) wide), phase decides where the window sits. These three cases are the three classic outcomes: a wide window with
    two full beams, a narrow window that never reaches \(\psi=0\) (one end-fire beam), and a centred window (broadside). Reading the window is faster than any algebra.`,
  insights: {
    aN: (p, A) => r`(a) nulls at ${A.aNulls.map(x => `${nt(x, 4)}°`).join(' and ')}: the \(\alpha\) shift breaks the symmetry about 90°.`,
    aB: (p, A) => r`(a) two full beams, at ${A.aBeam.map(x => `${nt(x, 4)}°`).join(' and ')}: \(d=\lambda\) makes the window \(4\pi\) wide, so two values of \(\psi=2\pi m\) fit. One of them is a grating lobe.`,
    bN: (p, A) => r`(b) a single null at ${nt(A.bNulls[0], 4)}° (and its mirror): a close-spaced pair can still steer a null, which is how a two-element interference canceller works.`,
    bB: (p, A) => r`(b) beam at ${nt(A.bBeam[0], 4)}°, along the axis: with \(d=\lambda/4\) the window is only \(\pi\) wide and the phase puts it next to \(\psi=0\). An end-fire pair like this is the start of a Yagi.`,
    cN: (p, A) => r`(c) nulls at ${A.cNulls.map(x => `${nt(x, 4)}°`).join(' and ')}, symmetric about 90° because \(\alpha=0\).`,
    cB: (p, A) => r`(c) broadside beam at ${nt(A.cBeam[0], 4)}° and ${nt(A.cEnd, 3)} of it (${nt(20 * Math.log10(A.cEnd), 3)} dB) along the axis: the window just misses \(\pm2\pi\), so the axial lobes are not full size. A bit wider and they would be grating lobes.`,
  },

  steps: [0, 1, 2].flatMap(caseSteps),

  plots: [
    {
      id: 'pat', title: 'Pattern of the current part', h: 380, hover: 'polar', measure: true,
      legend: [['--a', '|AF| (normalized)'], ['--b', 'nulls'], ['--c', 'beam']],
      draw(cv, { A, done, fin, v }) {
        const i = done('bB') ? 2 : done('aB') ? 1 : 0, x = A.list[i], c = L[i];
        if (fin) {
          const kd = 2 * Math.PI * v.d, al = (v.al * Math.PI) / 180;
          return patternPlot(cv, [{ r: th => Math.abs(Math.cos((kd * Math.cos(th) + al) / 2)) }], { axisLabel: 'z (array axis)' });
        }
        if (!done(`${c}N`) && i === 0) return patternPlot(cv, [], { note: 'Each part draws its pattern when its nulls are found.' });
        const rays = [];
        if (done(`${c}N`)) x.nulls.forEach(d => rays.push({ deg: d, col: css('--b') }));
        if (done(`${c}B`)) x.beam.forEach(d => rays.push({ deg: d, col: css('--c'), label: `${nt(d, 4)}°` }));
        const show = done(`${c}N`) ? [{ r: x.af }] : [];
        return patternPlot(cv, show, { rays, axisLabel: 'z (array axis)', note: show.length ? '' : `Part (${c}): find the nulls to draw it.` });
      },
    },
    {
      id: 'psi', title: '|AF| against ψ: where each window sits', h: 210, hover: 'xy',
      legend: [['--a', 'visible part'], ['--c', 'window']],
      draw(cv, { A, done, fin, v }) {
        const fn = psi => Math.abs(Math.cos(psi / 2)), i = done('bB') ? 2 : done('aB') ? 1 : 0, x = A.list[i];
        if (fin) { const kd = 2 * Math.PI * v.d, al = (v.al * Math.PI) / 180; return psiPlot(cv, fn, [al - kd, al + kd]); }
        if (!done(`${L[i]}N`)) return psiPlot(cv, fn, [-1, 1], { visible: false, note: 'Find the nulls of this part to place its window.' });
        return psiPlot(cv, fn, [x.alpha - x.kd, x.alpha + x.kd]);
      },
    },
  ],

  controls: [
    { id: 'd', label: 'spacing d (λ)', min: 0.1, max: 2, step: 0.05, init: p => p.cases[2].d },
    { id: 'al', label: 'feed phase α (°)', min: -180, max: 180, step: 5, init: p => p.cases[2].a * 180 },
  ],
  readout: ({ v, fin }) => {
    if (!fin) return 'The sliders unlock at the end.';
    const x = one({ d: v.d, a: v.al / 180 });
    return `d = ${nt(v.d, 3)} λ   α = ${nt(v.al, 3)}°   window ψ from ${nt((x.alpha - x.kd) / Math.PI, 3)}π to ${nt((x.alpha + x.kd) / Math.PI, 3)}π\nnulls: ${x.nulls.map(d => `${nt(d, 4)}°`).join(', ') || 'none'}   beam: ${x.beam.map(d => `${nt(d, 4)}°`).join(', ')}`;
  },
  controlsNote: 'Put α = −kd (for example d = 0.25 λ, α = −90°): an end-fire beam at 0°. At α = +kd it flips to 180°.',

  remember: [
    r`Window: \(\psi\in[\alpha-kd,\ \alpha+kd]\), \(\theta=180^\circ\) at the left end, \(0^\circ\) at the right.`,
    r`Nulls where the window holds an odd multiple of \(\pi\); full beams where it holds \(2\pi m\); otherwise the beam is at the window end nearest \(\psi=0\).`,
    r`Main beam (if visible): \(\cos\theta_{\max}=-\alpha/(kd)\).`,
  ],
};
