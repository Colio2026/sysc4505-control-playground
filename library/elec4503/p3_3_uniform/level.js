// ELEC 4503 practice 3.3: uniform broadside arrays of Hertzian dipoles at a quarter-wave spacing, N = 2 and N = 4.
import { F, Choice, n, nt, pick, rf, css } from '../../../playground/kit.js';
import { patternPlot, psiPlot } from '../common.js';

const r = String.raw;

// Normalized |AF| of an N-element uniform array at phase psi (the limit N at psi = 0, divided by N).
const uni = N => psi => (Math.abs(Math.sin(psi / 2)) < 1e-9 ? 1 : Math.abs(Math.sin((N * psi) / 2) / (N * Math.sin(psi / 2))));

// Half-power beamwidth (deg) of a broadside pattern f(theta) that rises to 1 at 90 deg.
function hpbw(f) {
  let lo = 0, hi = Math.PI / 2;
  if (f(0) >= Math.SQRT1_2) return 180;
  for (let k = 0; k < 80; k++) { const m = (lo + hi) / 2; if (f(m) < Math.SQRT1_2) lo = m; else hi = m; }
  return 2 * (90 - (((lo + hi) / 2) * 180) / Math.PI);
}

function solve(p) {
  const kd = 2 * Math.PI * p.d, f2 = th => uni(2)(kd * Math.cos(th)), f4 = th => uni(4)(kd * Math.cos(th));
  const E4 = rf.extremaOf(f4);
  return { kd, f2, f4, end2: f2(0), nulls2: rf.extremaOf(f2).nulls.length, nulls4: E4.nulls, max4: 4, end4: f4(0), hpbw2: hpbw(f2), hpbw4: hpbw(f4) };
}

const angle = (id, label, ans, o = {}) => F(id, label, ans, { unit: '°', tol: { abs: 0.5 }, ...o });

export default {
  id: 'p3_3',
  title: 'Uniform array of Hertzian dipoles',
  source: 'Practice §3 Prob 3',
  tagline: 'More elements, same spacing: the broadside beam gets narrower and nulls appear. Two elements barely shape the pattern; four already make a beam.',
  params: {
    pdfLabel: 'Practice numbers',
    pdf: { d: 0.25 },
    remix: rng => ({ d: pick(rng, [0.3, 0.35, 0.4, 0.45]) }),
  },
  key: { end2: 0.7071, nulls4: [0, 180] },
  solve,

  problem: p => r`<p>Hertzian dipoles are placed along the \(z\) axis \(d=${n(p.d)}\lambda\) apart and fed in phase with equal currents.
    Find the array factor and describe its nulls and maxima for (a) \(N=2\) and (b) \(N=4\) elements. Compare the beams.</p>`,

  intro: r`Adding elements is how a designer buys directivity. With uniform feeding the array factor is \(|\sin(N\psi/2)/\sin(\psi/2)|\): the main beam at \(\psi=0\)
    gets taller (\(N\)) and narrower, and \(N-1\) nulls appear in each \(2\pi\) of \(\psi\). At a quarter-wave spacing the visible window is only \(\pi\) wide,
    so two elements barely change the pattern, while four already put nulls along the axis. The real pattern is this times the dipole's \(\sin\theta\).`,
  insights: {
    psi: (p, A) => r`\(kd=${n(A.kd)}\): the window is \(\psi\in[-${n(A.kd / Math.PI)}\pi,\ ${n(A.kd / Math.PI)}\pi]\), narrow, centred on the main beam (in phase means broadside).`,
    n2: (p, A) => r`Two elements: no nulls, and the axis direction is still at ${nt(A.end2, 3)} of the maximum (${nt(20 * Math.log10(A.end2), 3)} dB). Half-power beamwidth ${nt(A.hpbw2, 4)}°: hardly a beam at all.`,
    n4n: (p, A) => r`Four elements put nulls at ${A.nulls4.map(x => `${nt(x, 4)}°`).join(' and ')}: the first nulls of \(\sin(2\psi)\) at \(\psi=\pm\pi/2\) ${p.d === 0.25 ? 'land exactly on the window edges' : 'fall inside the window'}.`,
    n4m: (p, A) => r`\(|\text{AF}|_{\max}=4\) (the field adds in phase) and the beamwidth drops to ${nt(A.hpbw4, 4)}°, from ${nt(A.hpbw2, 4)}° with two. Roughly, beamwidth goes as \(1/(Nd)\): double the array length, halve the beam.`,
  },

  steps: [
    {
      id: 'psi', title: 'The phase difference ψ',
      do: r`In phase means \(\alpha=0\). Find \(kd\) in radians.`,
      formula: { sheet: 'arr.af', near: ['arr.max', 'arr.uniform', 'c.eta'] },
      fields: [F('kd', r`\(kd\)`, (p, A) => A.kd, { unit: 'rad' })],
      mistakes: [{ when: (v, p) => Math.abs(v.kd - p.d) < 0.01, say: r`\(kd=2\pi d/\lambda\).` }],
      hints: [p => r`\(kd=2\pi(${n(p.d)})\).`],
      working: (p, A) => r`\[kd=2\pi(${n(p.d)})=${n(A.kd)}\ \text{rad},\qquad \psi=${n(A.kd)}\cos\theta\]`,
      draws: 'The window is shaded.', pulse: ['psi'],
    },
    {
      id: 'n2', title: '(a) N = 2',
      do: r`For \(N=2\): how many nulls does the array factor have, and what is the endfire level \(|\text{AF}(0^\circ)|/|\text{AF}(90^\circ)|\)?`,
      formula: { sheet: 'arr.uniform', near: ['arr.af', 'arr.mult', 'arr.max'] },
      fields: [Choice('nn2', 'nulls', ['none', 'one', 'two'], (p, A) => Math.min(2, A.nulls2)), F('end2', 'endfire level', (p, A) => A.end2)],
      hints: [(p, A) => r`\(N=2\): \(|\text{AF}|/2=|\cos(\psi/2)|\). It is zero only at \(\psi=\pm\pi\): is that in the window? At \(\theta=0\), \(\psi=${n(A.kd)}\).`],
      working: (p, A) => r`\[\frac{|\text{AF}(0^\circ)|}{|\text{AF}(90^\circ)|}=\left|\cos\frac{${n(A.kd)}}{2}\right|=${n(A.end2)}\]`,
      draws: 'The two-element pattern is drawn.', pulse: ['pat'],
    },
    {
      id: 'n4n', title: '(b) N = 4: nulls',
      do: r`For \(N=4\), find the nulls between 0° and 180°.`,
      formula: { sheet: 'arr.uniform', near: ['arr.af', 'arr.max', 'rad.metrics'] },
      fields: [angle('q1', 'null 1', (p, A) => A.nulls4[0]), angle('q2', 'null 2', (p, A) => A.nulls4[1])], unordered: [['q1', 'q2']],
      hints: [(p, A) => r`\(\sin(2\psi)=0\) with \(\psi\ne0\): \(\psi=\pm\pi/2\), so \(\cos\theta=\pm\dfrac{\pi/2}{${n(A.kd)}}\).`],
      working: (p, A) => r`\[\cos\theta=\pm\frac{\pi/2}{${n(A.kd)}}=\pm${n(Math.PI / 2 / A.kd)}\ \Rightarrow\ \theta=${A.nulls4.map(x => `${n(x)}^\circ`).join(',\\ ')}\]`,
      draws: 'The four-element pattern and its nulls are drawn.', pulse: ['pat'],
    },
    {
      id: 'n4m', title: '(b) N = 4: the beam',
      do: r`Give the broadside value \(|\text{AF}(90^\circ)|\) and the half-power beamwidth (where the pattern falls to \(1/\sqrt2\) of its maximum). Read it off the pattern or solve on the calculator.`,
      formula: { sheet: 'rad.metrics', near: ['arr.uniform', 'arr.max', 'rad.planes'] },
      fields: [F('max4', r`\(|\text{AF}(90^\circ)|\)`, () => 4), angle('hpbw4', 'HPBW', (p, A) => A.hpbw4, { tol: { abs: 0.6 }, graph: { abs: 3 } })],
      mistakes: [{ when: (v, p, A) => Math.abs(v.hpbw4 - (90 - A.hpbw4 / 2)) < 1, say: 'That is the half-power angle itself. The beamwidth is the full width: 2 × (90° − that angle).' }],
      hints: [r`Find \(\theta\) where \(\left|\dfrac{\sin(2\psi)}{4\sin(\psi/2)}\right|=0.7071\); the beamwidth is \(2(90^\circ-\theta)\).`],
      working: (p, A) => r`\[|\text{AF}(90^\circ)|=N=4,\qquad \text{HPBW}=${n(A.hpbw4)}^\circ\ \ (N=2:\ ${n(A.hpbw2)}^\circ)\]`,
      draws: 'The half-power directions are marked.', pulse: ['pat'],
    },
  ],

  plots: [
    {
      id: 'pat', title: 'Array factor: N = 2 against N = 4', h: 380, hover: 'polar', measure: true,
      legend: [['--locus', 'N = 2'], ['--a', 'N = 4'], ['--b', 'nulls'], ['--c', 'half-power directions']],
      draw(cv, { A, v, done, fin }) {
        if (!done('n2')) return patternPlot(cv, [], { note: 'Answer part (a) to draw the pattern.' });
        const kd = fin ? 2 * Math.PI * v.d : A.kd, curves = [{ r: th => uni(2)(kd * Math.cos(th)), col: css('--locus'), wd: 2 }], rays = [];
        if (done('n4n')) {
          curves.push({ r: th => uni(fin ? v.N : 4)(kd * Math.cos(th)) });
          if (!fin) A.nulls4.forEach(x => rays.push({ deg: x, col: css('--b') }));
        }
        if (done('n4m') && !fin) [90 - A.hpbw4 / 2, 90 + A.hpbw4 / 2].forEach(x => rays.push({ deg: x, col: css('--c'), label: `${nt(x, 4)}°` }));
        return patternPlot(cv, curves, { rays, axisLabel: 'z (array axis)' });
      },
    },
    {
      id: 'psi', title: '|AF|/N against ψ', h: 210, hover: 'xy',
      legend: [['--a', 'N = 4, visible part'], ['--locus', 'the rest'], ['--c', 'window']],
      draw(cv, { A, v, done, fin }) {
        const N = fin ? v.N : 4, kd = fin ? 2 * Math.PI * v.d : A.kd;
        if (!done('psi')) return psiPlot(cv, uni(N), [-1, 1], { visible: false, note: 'Find kd to place the window.' });
        return psiPlot(cv, uni(N), [-kd, kd]);
      },
    },
  ],

  controls: [
    { id: 'N', label: 'elements N', min: 2, max: 12, step: 1, init: () => 4 },
    { id: 'd', label: 'spacing d (λ)', min: 0.1, max: 1, step: 0.05, init: p => p.d },
  ],
  readout: ({ v, fin }) => {
    if (!fin) return 'The sliders unlock at the end.';
    const kd = 2 * Math.PI * v.d, f = th => uni(v.N)(kd * Math.cos(th)), E = rf.extremaOf(f);
    return `N = ${v.N}, d = ${nt(v.d, 3)} λ: array length ${nt((v.N - 1) * v.d, 3)} λ\nHPBW = ${nt(hpbw(f), 4)}°   nulls: ${E.nulls.length}${E.beam.length > 1 ? `   grating lobes at ${E.beam.filter(x => Math.abs(x - 90) > 1).map(x => `${nt(x, 3)}°`).join(', ')}` : ''}`;
  },
  controlsNote: 'Add elements: the beam narrows like 1/N and side lobes appear between the nulls. Push d toward λ and grating lobes rise at the ends.',

  remember: [
    r`Uniform: \(|\text{AF}|=\left|\dfrac{\sin(N\psi/2)}{\sin(\psi/2)}\right|\), maximum \(N\) at \(\psi=0\).`,
    r`Nulls at \(\psi=\pm2\pi m/N\) (\(m=1,2,\dots\), not multiples of \(N\)), if inside the window \(|\psi|\le kd\).`,
    r`HPBW: where the pattern is \(1/\sqrt2\) (−3 dB) of its peak; it shrinks roughly as \(1/(Nd)\).`,
  ],
};
