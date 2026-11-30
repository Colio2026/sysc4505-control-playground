// ELEC 4503 practice 3.4: the binomial array (1:3:3:1 at half-wave spacing): no side lobes, at the price of a wider beam.
import { F, n, nt, pick, rf, css } from '../../../playground/kit.js';
import { patternPlot, psiPlot } from '../common.js';

const r = String.raw;
const binom = N => { const w = [1]; for (let k = 1; k < N; k++) w.push((w[k - 1] * (N - k)) / k); return w; };
const uni = N => psi => (Math.abs(Math.sin(psi / 2)) < 1e-9 ? 1 : Math.abs(Math.sin((N * psi) / 2) / (N * Math.sin(psi / 2))));

function hpbw(f) {
  let lo = 0, hi = Math.PI / 2;
  for (let k = 0; k < 80; k++) { const m = (lo + hi) / 2; if (f(m) < Math.SQRT1_2) lo = m; else hi = m; }
  return 2 * (90 - (((lo + hi) / 2) * 180) / Math.PI);
}

function solve(p) {
  const kd = 2 * Math.PI * p.d, w = binom(p.N), sum = w.reduce((a, b) => a + b, 0);
  const fb = th => rf.afMag(w, kd * Math.cos(th)) / sum, fu = th => uni(p.N)(kd * Math.cos(th));
  const Eu = rf.extremaOf(fu), side = Eu.maxima.filter(m => m.value < 0.999).reduce((a, m) => Math.max(a, m.value), 0);
  return { kd, w, a1: w[1], sum, exp: p.N - 1, fb, fu, nulls: rf.extremaOf(fb).nulls, hpbwB: hpbw(fb), hpbwU: hpbw(fu), sllU: 20 * Math.log10(side) };
}

export default {
  id: 'p3_4',
  title: 'Binomial array',
  source: 'Practice §3 Prob 4',
  tagline: 'Feed the middle elements harder, in binomial proportions, and every side lobe disappears. The price is a wider main beam.',
  params: {
    pdfLabel: 'Practice numbers',
    pdf: { N: 4, d: 0.5 },
    remix: rng => ({ N: pick(rng, [3, 5, 6]), d: 0.5 }),
  },
  key: { a1: 3, sum: 8, exp: 3, nulls: [0, 180] },
  solve,

  problem: p => r`<p>A ${p.N}-element broadside array along \(z\) has half-wave spacing (\(d=${n(p.d)}\lambda\)) and binomial current amplitudes.
    Find the amplitudes, show that the array factor is a power of \(\cos(\psi/2)\), find its nulls, and compare its beam with a uniform ${p.N}-element array.</p>`,

  intro: r`A uniform array has the narrowest beam for its length, but its side lobes (−13 dB for large \(N\)) leak power and pick up interference.
    Tapering the currents toward the ends trades beamwidth for lower side lobes. The binomial taper is the extreme case: it is two-element arrays
    multiplied together, \(\text{AF}=(1+e^{j\psi})^{N-1}\), so the pattern is \(|\cos(\psi/2)|^{N-1}\) with no side lobes at all.`,
  insights: {
    w: (p, A) => r`Amplitudes ${A.w.map(x => nt(x, 3)).join(' : ')} (Pascal's triangle, row ${p.N - 1}), adding to ${A.sum}. The end elements carry ${nt(100 / A.sum, 3)} % of the drive, the middle ones most of it.`,
    af: (p, A) => r`\(|\text{AF}|=${A.sum}|\cos(\psi/2)|^{${A.exp}}\): pattern multiplication of ${A.exp} two-element arrays. Each factor has the same null, so they stack into one deep null and no lobes in between.`,
    nulls: (p, A) => r`The only nulls are at ${A.nulls.map(x => `${nt(x, 4)}°`).join(' and ')}, along the axis (\(\psi=\pm\pi\)). With \(d=\lambda/2\) the window ends exactly there, so there is nothing else: no side lobes.`,
    hpbw: (p, A) => r`Binomial ${nt(A.hpbwB, 4)}° against uniform ${nt(A.hpbwU, 4)}°, whose biggest side lobe is ${nt(A.sllU, 3)} dB. Real designs (Dolph-Chebyshev, Taylor) sit between the two: side lobes at a chosen level, beam almost as narrow as uniform.`,
  },

  steps: [
    {
      id: 'w', title: 'Binomial amplitudes',
      do: p => r`The amplitudes are the binomial coefficients of \((1+x)^{${p.N - 1}}\). Give \(a_1\) (the second element) and the sum of all ${p.N} amplitudes.`,
      formula: { sheet: 'arr.af', near: ['arr.uniform', 'arr.mult', 'arr.max'] },
      fields: [F('a1', r`\(a_1\)`, (p, A) => A.a1), F('sum', r`\(\sum a_n\)`, (p, A) => A.sum)],
      hints: [p => r`Pascal's triangle, row ${p.N - 1}. The sum of a row is \(2^{${p.N - 1}}\).`],
      working: (p, A) => r`\[a_n=${A.w.map(x => n(x)).join(',\\ ')},\qquad \sum a_n=2^{${p.N - 1}}=${A.sum}\]`,
    },
    {
      id: 'af', title: 'Array factor',
      do: r`Since \(\sum a_ne^{jn\psi}=(1+e^{j\psi})^{N-1}\), \(|\text{AF}|=\left(2|\cos(\psi/2)|\right)^{N-1}\). What power of \(|\cos(\psi/2)|\) is it here?`,
      formula: { name: 'Binomial array factor', tex: r`|\text{AF}|=2^{N-1}\left|\cos\frac{\psi}{2}\right|^{[[N-1]]}`, wrong: ['N', 'N+1', '2'] },
      derivation: r`\(1+e^{j\psi}=e^{j\psi/2}\cdot2\cos(\psi/2)\), so \(|1+e^{j\psi}|=2|\cos(\psi/2)|\), and the binomial sum is that factor \(N-1\) times over.`,
      fields: [F('exp', 'power', (p, A) => A.exp)],
      mistakes: [{ when: (v, p) => v.exp === p.N, say: r`\(N\) elements come from \((1+x)^{N-1}\): the power is \(N-1\).` }],
      hints: [p => r`${p.N} elements, so \((1+e^{j\psi})^{${p.N - 1}}\).`],
      working: (p, A) => r`\[|\text{AF}|=${A.sum}\left|\cos\frac{\psi}{2}\right|^{${A.exp}},\qquad \psi=${n(A.kd)}\cos\theta\]`,
      draws: 'The binomial pattern is drawn.', pulse: ['pat', 'psi'],
    },
    {
      id: 'nulls', title: 'Nulls',
      do: r`Find the nulls between 0° and 180°.`,
      formula: { sheet: 'arr.af', near: ['arr.uniform', 'arr.max', 'rad.metrics'] },
      fields: [F('n1', 'null 1', (p, A) => A.nulls[0], { unit: '°', tol: { abs: 0.5 } }), F('n2', 'null 2', (p, A) => A.nulls[1], { unit: '°', tol: { abs: 0.5 } })], unordered: [['n1', 'n2']],
      hints: [(p, A) => r`\(\cos(\psi/2)=0\) at \(\psi=\pm\pi\): \(${n(A.kd)}\cos\theta=\pm\pi\).`],
      working: (p, A) => r`\[\cos\theta=\pm1\ \Rightarrow\ \theta=0^\circ,\ 180^\circ\]`,
      draws: 'The nulls are marked.', pulse: ['pat'],
    },
    {
      id: 'hpbw', title: 'Beamwidth against a uniform array',
      do: p => r`Find the half-power beamwidth of the binomial array and of a uniform ${p.N}-element array with the same spacing.`,
      formula: { sheet: 'rad.metrics', near: ['arr.uniform', 'arr.max', 'rad.planes'] },
      fields: [F('hpbwB', 'binomial HPBW', (p, A) => A.hpbwB, { unit: '°', tol: { abs: 0.6 }, graph: { abs: 3 } }), F('hpbwU', 'uniform HPBW', (p, A) => A.hpbwU, { unit: '°', tol: { abs: 0.6 }, graph: { abs: 3 } })],
      mistakes: [{ when: (v, p, A) => v.hpbwB < v.hpbwU, say: 'The tapered (binomial) array has the wider beam: less of its length is working at full strength.' }],
      hints: [(p, A) => r`Binomial: \(|\cos(\tfrac{\pi}{2}\cos\theta)|^{${A.exp}}=1/\sqrt2\) gives \(\cos(\tfrac{\pi}{2}\cos\theta)=2^{-1/${2 * A.exp}}\). Uniform: solve \(\left|\frac{\sin(N\psi/2)}{N\sin(\psi/2)}\right|=0.7071\) by trying values.`],
      working: (p, A) => r`\[\text{HPBW}_{\text{bin}}=${n(A.hpbwB)}^\circ,\qquad \text{HPBW}_{\text{uni}}=${n(A.hpbwU)}^\circ\ \ (\text{side lobes } ${n(A.sllU)}\ \text{dB})\]`,
      draws: 'The uniform pattern is drawn for comparison.', pulse: ['pat'],
    },
  ],

  plots: [
    {
      id: 'pat', title: 'Binomial against uniform', h: 380, hover: 'polar', measure: true,
      legend: [['--a', 'binomial'], ['--locus', 'uniform, same N and d'], ['--b', 'nulls']],
      draw(cv, { p, A, v, done, fin }) {
        if (!done('af')) return patternPlot(cv, [], { note: 'Find the array factor to draw the pattern.' });
        const N = fin ? v.N : p.N, kd = A.kd, w = binom(N), sum = w.reduce((a, b) => a + b, 0);
        const curves = [{ r: th => rf.afMag(w, kd * Math.cos(th)) / sum }], rays = [];
        if (done('hpbw')) curves.unshift({ r: th => uni(N)(kd * Math.cos(th)), col: css('--locus'), wd: 1.8 });
        if (done('nulls') && !fin) A.nulls.forEach(x => rays.push({ deg: x, col: css('--b') }));
        return patternPlot(cv, curves, { rays, axisLabel: 'z (array axis)' });
      },
    },
    {
      id: 'psi', title: '|AF| against ψ (normalized)', h: 210, hover: 'xy',
      legend: [['--a', 'binomial, visible'], ['--locus', 'the rest'], ['--c', 'window']],
      draw(cv, { p, A, v, done, fin }) {
        const N = fin ? v.N : p.N, fn = psi => Math.abs(Math.cos(psi / 2)) ** (N - 1);
        if (!done('af')) return psiPlot(cv, fn, [-1, 1], { visible: false, note: 'Find the array factor first.' });
        return psiPlot(cv, fn, [-A.kd, A.kd]);
      },
    },
  ],

  controls: [{ id: 'N', label: 'elements N', min: 2, max: 10, step: 1, init: p => p.N }],
  readout: ({ p, v, fin }) => {
    if (!fin) return 'The slider unlocks at the end.';
    const kd = 2 * Math.PI * p.d, w = binom(v.N), sum = w.reduce((a, b) => a + b, 0);
    return `N = ${v.N}: amplitudes ${w.join(':')}\nbinomial HPBW ${nt(hpbw(th => rf.afMag(w, kd * Math.cos(th)) / sum), 4)}°   uniform HPBW ${nt(hpbw(th => uni(v.N)(kd * Math.cos(th))), 4)}°`;
  },
  controlsNote: 'Add elements: both beams narrow, the binomial one more slowly, and its end elements become tiny (hard to build accurately).',

  remember: [
    r`Binomial amplitudes: row \(N-1\) of Pascal's triangle; \(|\text{AF}|=2^{N-1}|\cos(\psi/2)|^{N-1}\).`,
    r`At \(d=\lambda/2\): nulls only along the axis, no side lobes.`,
    r`Taper trades beamwidth for side-lobe level: binomial (none, wide) to uniform (−13 dB, narrowest).`,
  ],
};
