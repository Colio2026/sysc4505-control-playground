// ELEC 4503 practice 3.4: the binomial array (1:3:3:1 at half-wave spacing): no side lobes, at the price of a wider beam.
import { F, W, n, nt, pick, rf, css } from '../../../playground/kit.js';
import { patternPlot, psiPlot } from '../common.js';

const r = String.raw;
const rad = d => (d * Math.PI) / 180;
const givenArr = (p, A) => r`\(N=${p.N}\) elements, \(d=${n(p.d)}\lambda\), in phase, so \(\beta d=${n(A.kd)}\) rad and \(\psi=${n(A.kd)}\cos\theta\) (nulls step)`;
// The amplitudes as a polynomial in z: 1 + 3z + 3z^2 + z^3.
const poly = (A, z) => A.w.map((c, k) => (k === 0 ? `${c}` : `${c === 1 ? '' : c}${z}${k > 1 ? `^{${k}}` : ''}`)).join('+');

// Sheet lines (factories: the library writes each line's TeX into the object).
const TRIG = () => ({ sheet: 'c.trig', near: ['arr.uniform', 'int.sin2cos', 'c.domega'] });
const AF = () => ({ sheet: 'arr.af', near: ['arr.uniform', 'arr.binom', 'arr.mult'] });
const Q_AF = r`\(\text{AF}=\sum_{n=0}^{N-1}a_ne^{jn\psi}\), \(\ \psi=\beta d\cos\theta+\alpha\) (sheet §5)`;
const Q_TRIG = r`\(1+e^{jx}=2e^{jx/2}\cos(x/2)\) (sheet §1)`;
const Q_UNI = r`uniform (\(a_n=1\)): \(\ |\text{AF}|=\left|\dfrac{\sin(N\psi/2)}{\sin(\psi/2)}\right|\) (peak value \(N\) at \(\psi=0\)) (sheet §5)`;
// The nulls psi = +-pi solved exactly (the numerical extrema can land a hair off 180 deg).
const exactNulls = A => [Math.PI, -Math.PI].map(s => (Math.acos(Math.max(-1, Math.min(1, s / A.kd))) * 180) / Math.PI);
const SYM = [r`identity \(\cos(180^\circ-\theta)=-\cos\theta\), and \(|\text{AF}|\) is even in \(\psi\)`,
  r`so the beam is symmetric about \(90^\circ\): half power also at \(180^\circ-\theta_h\)`];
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
    nulls: (p, A) => r`The only nulls are at ${exactNulls(A).map(x => `${nt(x, 4)}°`).join(' and ')}, along the axis (\(\psi=\pm\pi\)). With \(d=\lambda/2\) the window ends exactly there, so there is nothing else: no side lobes.`,
    hpbw: (p, A) => r`Binomial ${nt(A.hpbwB, 4)}° against uniform ${nt(A.hpbwU, 4)}°, whose biggest side lobe is ${nt(A.sllU, 3)} dB. Real designs (Dolph-Chebyshev, Taylor) sit between the two: side lobes at a chosen level, beam almost as narrow as uniform.`,
  },

  steps: [
    {
      id: 'w', title: 'Binomial amplitudes',
      do: p => r`The amplitudes are the binomial coefficients of \((1+x)^{${p.N - 1}}\). Give \(a_1\) (the second element) and the sum of all ${p.N} amplitudes.`,
      formula: { sheet: 'arr.binom', near: ['arr.af', 'arr.uniform', 'arr.mult'] },
      fields: [F('a1', r`\(a_1\)`, (p, A) => A.a1), F('sum', r`\(\sum a_n\)`, (p, A) => A.sum)],
      hints: [p => r`Pascal's triangle, row ${p.N - 1}. The sum of a row is \(2^{${p.N - 1}}\).`],
      working: (p, A) => W({
        given: r`\(N=${p.N}\) elements with binomial amplitudes`,
        need: r`\(a_1\) and the sum of the amplitudes`,
        formulas: r`binomial: amplitudes \(a_n\) are taken from Pascal's triangle (sheet §5)`,
        work: [r`rule: row \(m\) of Pascal's triangle is the coefficients of \((1+x)^m\), and has \(m+1\) numbers`,
          r`\(N=${p.N}\) elements need ${p.N} amplitudes: row \(N-1=${p.N - 1}\)`,
          r`\((1+x)^{${p.N - 1}}=${poly(A, 'x')}\)`,
          r`row \(${p.N - 1}\): \(${A.w.map(x => n(x)).join(',\\ ')}\), so \(a_0,a_1,\dots=${A.w.map(x => n(x)).join(',\\ ')}\)`,
          r`\(a_1=\dbinom{${p.N - 1}}{1}=${A.a1}\)`,
          r`put \(x=1\): the row adds to \((1+1)^{${p.N - 1}}=2^{${p.N - 1}}\)`,
          r`\(\sum a_n=${A.w.map(x => n(x)).join('+')}=${A.sum}\)`],
        therefore: r`\(a_1=${A.a1}\) and \(\sum a_n=${A.sum}\).`,
      }),
    },
    {
      id: 'af', title: 'Array factor',
      do: r`Show that \(|\text{AF}|\) is a constant times a power of \(|\cos(\psi/2)|\). What is the power here?`,
      formula: [AF(), TRIG()],
      derivation: r`\(1+e^{j\psi}=e^{j\psi/2}\cdot2\cos(\psi/2)\), so \(|1+e^{j\psi}|=2|\cos(\psi/2)|\), and the binomial sum is that factor \(N-1\) times over.`,
      fields: [F('exp', 'power', (p, A) => A.exp)],
      mistakes: [{ when: (v, p) => v.exp === p.N, say: r`\(N\) elements come from \((1+x)^{N-1}\): the power is \(N-1\).` }],
      hints: [r`Write the sheet's AF with your amplitudes and put \(z=e^{j\psi}\): the sum is a binomial expansion. Then use the sheet's identity for \(1+e^{jx}\) and take the magnitude.`],
      working: (p, A) => W({
        given: r`amplitudes \(${A.w.map(x => n(x)).join(':')}\) (row \(${p.N - 1}\), step before)`,
        need: r`the power of \(|\cos(\psi/2)|\) in \(|\text{AF}|\)`,
        formulas: [Q_AF, Q_TRIG],
        work: [r`put \(z=e^{j\psi}\), so \(e^{jn\psi}=z^n\) and \(\text{AF}=\sum a_nz^n\)`,
          r`\(\text{AF}=${poly(A, 'z')}\)`,
          r`rule: row \(${p.N - 1}\) of Pascal's triangle is the coefficients of \((1+z)^{${p.N - 1}}\)`,
          r`so \(\text{AF}=(1+z)^{${A.exp}}=(1+e^{j\psi})^{${A.exp}}\)`,
          r`identity (sheet): \(1+e^{jx}=2e^{jx/2}\cos(x/2)\)`,
          r`with \(x=\psi\): \(\ \text{AF}=\big(2e^{j\psi/2}\cos(\psi/2)\big)^{${A.exp}}\)`,
          r`identity \(|e^{jx}|=1\) for real \(x\)`,
          r`\(|\text{AF}|=2^{${A.exp}}|\cos(\psi/2)|^{${A.exp}}=${A.sum}\,|\cos(\psi/2)|^{${A.exp}}\)`],
        therefore: r`\(|\text{AF}|\) is \(${A.sum}\) times \(|\cos(\psi/2)|^{${A.exp}}\): the power is \(N-1=${A.exp}\).`,
      }),
      draws: 'The binomial pattern is drawn.', pulse: ['pat', 'psi'],
    },
    {
      id: 'nulls', title: 'Nulls',
      do: r`Find the nulls between 0° and 180°.`,
      formula: [TRIG(), AF(), { sheet: 'c.lambda', near: ['wg.vel', 'wg.beta', 'c.consts'] }],
      fields: [F('n1', 'null 1', (p, A) => A.nulls[0], { unit: '°', tol: { abs: 0.5 } }), F('n2', 'null 2', (p, A) => A.nulls[1], { unit: '°', tol: { abs: 0.5 } })], unordered: [['n1', 'n2']],
      hints: [r`\(|\text{AF}|\) (from the sheet's identity, step before) is zero where \(\cos(\psi/2)=0\). Get \(\beta d\) from \(\beta=2\pi/\lambda\), keep the \(\psi\) between \(-\beta d\) and \(\beta d\), then solve \(\psi=\beta d\cos\theta\) for \(\theta\).`],
      working: (p, A) => W({
        given: r`\(N=${p.N}\) elements, \(d=${n(p.d)}\lambda\), in phase (\(\alpha=0\)); \(|\text{AF}|=${A.sum}|\cos(\psi/2)|^{${A.exp}}\) (step before)`,
        need: r`the nulls, \(0^\circ\le\theta\le180^\circ\)`,
        formulas: [Q_TRIG, Q_AF, r`\(\beta=\omega/v=2\pi/\lambda\) (sheet §1)`],
        work: [r`rule: \(\cos u=0\) at \(u=\pm\dfrac{\pi}{2},\pm\dfrac{3\pi}{2},\dots\)`,
          r`\(|\text{AF}|=0\) when \(\dfrac{\psi}{2}=\pm\dfrac{\pi}{2},\pm\dfrac{3\pi}{2},\dots\): \(\ \psi=\pm\pi,\pm3\pi,\dots\)`,
          r`the sheet's \(\beta\) is \(k\): \(\ \beta d\ (=kd)=\dfrac{2\pi}{\lambda}\cdot${n(p.d)}\lambda=${n(A.kd)}\) rad`,
          r`\(\psi=\beta d\cos\theta+0=${n(A.kd)}\cos\theta\)`,
          r`\(\theta\) from \(0^\circ\) to \(180^\circ\): \(\psi\) from \(${n(A.kd)}\) to \(-${n(A.kd)}\), so only \(\psi=\pm\pi\) is visible`,
          r`solve the sheet's \(\psi\) for \(\theta\): \(\ \cos\theta=\dfrac{\psi}{\beta d}\), then \(\theta=\cos^{-1}(\cos\theta)\)`,
          r`\(\psi=+\pi:\ \cos\theta=\dfrac{3.142}{${n(A.kd)}}=${n(Math.PI / A.kd, 3)}\Rightarrow\theta=${n(exactNulls(A)[0])}^\circ\)`, r`\(\psi=-\pi:\ \cos\theta=-${n(Math.PI / A.kd, 3)}\Rightarrow\theta=${n(exactNulls(A)[1])}^\circ\)`],
        therefore: r`nulls at \(\theta=${exactNulls(A).map(x => r`${n(x)}^\circ`).join(r`,\ `)}\) only.`,
      }),
      draws: 'The nulls are marked.', pulse: ['pat'],
    },
    {
      id: 'hpbw', title: 'Beamwidth against a uniform array',
      do: p => r`Find the half-power beamwidth of the binomial array and of a uniform ${p.N}-element array with the same spacing.`,
      formula: [TRIG(), { sheet: 'arr.uniform', near: ['arr.af', 'arr.binom', 'arr.max'] }],
      fields: [F('hpbwB', 'binomial HPBW', (p, A) => A.hpbwB, { unit: '°', tol: { abs: 0.6 }, graph: { abs: 3 } }), F('hpbwU', 'uniform HPBW', (p, A) => A.hpbwU, { unit: '°', tol: { abs: 0.6 }, graph: { abs: 3 } })],
      mistakes: [{ when: (v, p, A) => v.hpbwB < v.hpbwU, say: 'The tapered (binomial) array has the wider beam: less of its length is working at full strength.' }],
      hints: [(p, A) => r`Half power is \(1/\sqrt2\) of the peak field. Binomial: \(|\cos(\psi/2)|^{${A.exp}}=1/\sqrt2\) (the identity's form, step before). Uniform: divide the sheet's uniform-array line by its peak \(N\) and solve \(=0.7071\) by trying values. Then \(\cos\theta_h=\psi_h/\beta d\).`],
      working: (p, A) => {
        const tb = 90 - A.hpbwB / 2, tu = 90 - A.hpbwU / 2, pb = A.kd * Math.cos(rad(tb)), pu = A.kd * Math.cos(rad(tu));
        const cb = Math.SQRT1_2 ** (1 / A.exp), N = p.N, u = x => Math.abs(Math.sin((N * x) / 2) / (N * Math.sin(x / 2)));
        const st = pu < 0.3 ? 0.01 : 0.1, lo = Math.floor(pu / st) * st, hi = lo + st;
        const tryU = x => r`\(\psi=${n(x)}:\ \left|\dfrac{\sin(${N}\cdot${n(x)}/2)}{${N}\sin(${n(x)}/2)}\right|=${n(u(x), 3)}\)`;
        return W({
          given: givenArr(p, A),
          need: r`the half-power beamwidth, binomial and uniform`,
          formulas: [Q_TRIG, Q_UNI],
          work: [r`half power: power \(\propto|\text{AF}|^2\), so \(\dfrac{|\text{AF}|^2}{|\text{AF}|_{\max}^2}=\dfrac12\)`,
            r`\(\Rightarrow\ \dfrac{|\text{AF}|}{|\text{AF}|_{\max}}=\dfrac{1}{\sqrt2}=0.7071\)`,
            ...SYM,
            r`so \(\text{HPBW}=(180^\circ-\theta_h)-\theta_h=2(90^\circ-\theta_h)\)`,
            r`solve the sheet's \(\psi\) with \(\alpha=0\): \(\ \cos\theta_h=\dfrac{\psi_h}{\beta d}\), then \(\theta_h=\cos^{-1}(\cos\theta_h)\)`,
            r`<b>binomial</b>: \(|\text{AF}|=${A.sum}|\cos(\psi/2)|^{${A.exp}}\) (from the identity, step 2), largest \(${A.sum}\) at \(\psi=0\)`,
            r`\(\dfrac{|\text{AF}|}{${A.sum}}=|\cos(\psi/2)|^{${A.exp}}=0.7071\)`,
            r`\(\Rightarrow\ \cos\dfrac{\psi_h}{2}=0.7071^{1/${A.exp}}=${n(cb)}\)`,
            r`\(\dfrac{\psi_h}{2}=\cos^{-1}(${n(cb)})=${n(pb / 2, 3)}\ \Rightarrow\ \psi_h=${n(pb, 3)}\)`,
            r`\(\cos\theta_h=\dfrac{${n(pb, 3)}}{${n(A.kd)}}=${n(pb / A.kd, 4)}\ \Rightarrow\ \theta_h=${n(tb)}^\circ\)`,
            r`\(\text{HPBW}=2(90^\circ-${n(tb)}^\circ)=${n(A.hpbwB)}^\circ\)`,
            r`<b>uniform</b>: the sheet's line with \(N=${N}\), divided by its peak \(${N}\): \(\ \dfrac{|\text{AF}|}{${N}}=\left|\dfrac{\sin(${N}\psi/2)}{${N}\sin(\psi/2)}\right|\)`,
            r`no exact solve; try values of \(\psi\) until it is \(0.707\):`,
            tryU(lo), tryU(hi),
            r`0.707 is between those two, so \(\psi_h=${n(pu, 3)}\) (check: \(${n(u(pu), 3)}\))`,
            r`\(\cos\theta_h=\dfrac{${n(pu, 3)}}{${n(A.kd)}}=${n(pu / A.kd, 4)}\ \Rightarrow\ \theta_h=${n(tu)}^\circ\)`,
            r`\(\text{HPBW}=2(90^\circ-${n(tu)}^\circ)=${n(A.hpbwU)}^\circ\)`],
          therefore: r`binomial \(${n(A.hpbwB)}^\circ\), uniform \(${n(A.hpbwU)}^\circ\): the binomial beam is wider, but it has no side lobes (uniform: \(${n(A.sllU)}\) dB).`,
        });
      },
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
