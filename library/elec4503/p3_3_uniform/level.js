// ELEC 4503 practice 3.3: uniform broadside arrays of Hertzian dipoles at a quarter-wave spacing, N = 2 and N = 4.
import { F, W, Choice, n, nt, pick, rf, css } from '../../../playground/kit.js';
import { patternPlot, psiPlot } from '../common.js';

const r = String.raw;
const rad = d => (d * Math.PI) / 180;
const givenKd = (p, A) => r`\(d=${n(p.d)}\lambda\), in phase (\(\alpha=0\)), so \(\beta d=${n(A.kd)}\) rad and \(\psi=${n(A.kd)}\cos\theta\) (step 1)`;

// Sheet lines (factories: the library writes each line's TeX into the object).
const UNI = () => ({ sheet: 'arr.uniform', near: ['arr.af', 'arr.max', 'arr.binom'] });
const Q_UNI = r`uniform (\(a_n=1\)): \(\ |\text{AF}|=\left|\dfrac{\sin(N\psi/2)}{\sin(\psi/2)}\right|\) (peak value \(N\) at \(\psi=0\)) (sheet §5)`;
// The visible range of psi (alpha = 0).
const windowLine = A => r`\(\theta\) from \(0^\circ\) to \(180^\circ\): \(\psi=\beta d\cos\theta\) from \(${n(A.kd)}\) to \(-${n(A.kd)}\)`;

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
      formula: [{ sheet: 'c.lambda', near: ['wg.vel', 'wg.beta', 'c.consts'] }, { sheet: 'arr.af', near: ['arr.uniform', 'arr.max', 'arr.mult'] }],
      fields: [F('kd', r`\(kd\)`, (p, A) => A.kd, { unit: 'rad' })],
      mistakes: [{ when: (v, p) => Math.abs(v.kd - p.d) < 0.01, say: r`\(kd=2\pi d/\lambda\).` }],
      hints: [p => r`The sheet's \(\beta=2\pi/\lambda\) is \(k\): multiply it by \(d=${n(p.d)}\lambda\) (the \(\lambda\) cancels). You can type 2*pi.`],
      working: (p, A) => W({
        given: r`\(d=${n(p.d)}\lambda\), fed in phase (\(\alpha=0\))`,
        need: r`\(kd\) in radians`,
        formulas: [r`\(\beta=\omega/v=2\pi/\lambda\) (sheet §1)`, r`\(\psi=\beta d\cos\theta+\alpha\) (sheet §5)`],
        work: [r`the sheet's \(\beta\) is the wavenumber \(k\), so \(\beta d\) is \(kd\)`,
          r`\(\beta d=\dfrac{2\pi}{\lambda}\cdot${n(p.d)}\lambda=2\pi(${n(p.d)})\)`,
          r`\(\beta d=${n(A.kd)}\) rad`,
          r`\(\psi=\beta d\cos\theta+0=${n(A.kd)}\cos\theta\)`],
        therefore: r`\(kd=\beta d=${n(A.kd)}\) rad.`,
      }),
      draws: 'The window is shaded.', pulse: ['psi'],
    },
    {
      id: 'n2', title: '(a) N = 2',
      do: r`For \(N=2\): how many nulls does the array factor have, and what is the endfire level \(|\text{AF}(0^\circ)|/|\text{AF}(90^\circ)|\)?`,
      formula: UNI(),
      fields: [Choice('nn2', 'nulls', ['none', 'one', 'two'], (p, A) => Math.min(2, A.nulls2)), F('end2', 'endfire level', (p, A) => A.end2)],
      hints: [r`Put \(N=2\) into the sheet's uniform-array line and simplify it with \(\sin2x=2\sin x\cos x\). Where is it zero, and is that \(\psi\) between \(-\beta d\) and \(\beta d\)? Then compare \(\theta=0^\circ\) with \(\theta=90^\circ\).`],
      working: (p, A) => W({
        given: r`\(N=2\); ${givenKd(p, A)}`,
        need: r`how many nulls, and \(|\text{AF}(0^\circ)|/|\text{AF}(90^\circ)|\)`,
        formulas: Q_UNI,
        work: [r`\(N=2:\ \ |\text{AF}|=\left|\dfrac{\sin\psi}{\sin(\psi/2)}\right|\)`,
          r`identity \(\sin2x=2\sin x\cos x\)`,
          r`with \(x=\psi/2\): \(\ |\text{AF}|=\left|\dfrac{2\sin(\psi/2)\cos(\psi/2)}{\sin(\psi/2)}\right|=2|\cos(\psi/2)|\)`,
          r`rule: \(\cos u=0\) at \(u=\pm\dfrac{\pi}{2},\pm\dfrac{3\pi}{2},\dots\)`,
          r`so \(|\text{AF}|=0\) only at \(\psi=\pm\pi,\pm3\pi,\dots\)`,
          windowLine(A),
          r`\(\pi=3.142\) is ${A.kd >= Math.PI ? 'inside' : 'outside'} that range, so ${A.nulls2 ? `${A.nulls2} null${A.nulls2 > 1 ? 's' : ''}` : 'no nulls'}`,
          r`\(\theta=0^\circ\): \(\cos0^\circ=1\), \(\psi=${n(A.kd)}\), \(\ |\text{AF}|=2|\cos(${n(A.kd)}/2)|=${n(2 * A.end2)}\)`,
          r`\(\theta=90^\circ\): \(\cos90^\circ=0\), \(\psi=0\): the sheet's peak, \(|\text{AF}|=N=2\)`,
          r`ratio: \(\dfrac{${n(2 * A.end2)}}{2}=${n(A.end2)}\)`],
        therefore: r`${A.nulls2 ? `${A.nulls2} null${A.nulls2 > 1 ? 's' : ''}` : 'no nulls'}; the endfire level is \(${n(A.end2)}\) of broadside.`,
      }),
      draws: 'The two-element pattern is drawn.', pulse: ['pat'],
    },
    {
      id: 'n4n', title: '(b) N = 4: nulls',
      do: r`For \(N=4\), find the nulls between 0° and 180°.`,
      formula: UNI(),
      fields: [angle('q1', 'null 1', (p, A) => A.nulls4[0]), angle('q2', 'null 2', (p, A) => A.nulls4[1])], unordered: [['q1', 'q2']],
      hints: [r`Put \(N=4\) into the sheet's uniform-array line: a null is where the numerator is zero and the denominator is not. Keep the \(\psi\) with \(|\psi|\le\beta d\), then solve \(\psi=\beta d\cos\theta\) for \(\theta\).`],
      working: (p, A) => W({
        given: r`\(N=4\); ${givenKd(p, A)}`,
        need: r`the nulls, \(0^\circ\le\theta\le180^\circ\)`,
        formulas: Q_UNI,
        work: [r`\(N=4:\ \ |\text{AF}|=\left|\dfrac{\sin(4\psi/2)}{\sin(\psi/2)}\right|=\left|\dfrac{\sin2\psi}{\sin(\psi/2)}\right|\)`,
          r`a null needs \(\sin2\psi=0\) with \(\sin(\psi/2)\ne0\) (at \(\psi=0\) both vanish: that is the peak \(N\))`,
          r`rule: \(\sin u=0\) at \(u=0,\pm\pi,\pm2\pi,\dots\)`,
          r`\(2\psi=\pm\pi,\pm2\pi,\dots\ \Rightarrow\ \psi=\pm\dfrac{\pi}{2},\pm\pi,\dots\)`,
          windowLine(A),
          r`solve the sheet's \(\psi\) with \(\alpha=0\): \(\ \cos\theta=\dfrac{\psi}{\beta d}\), then \(\theta=\cos^{-1}(\cos\theta)\)`,
          r`\(\psi=+\dfrac{\pi}{2}:\ \cos\theta=\dfrac{1.571}{${n(A.kd)}}=${n(Math.PI / 2 / A.kd, 3)}\Rightarrow\theta=${n(A.nulls4[0])}^\circ\)`, r`\(\psi=-\dfrac{\pi}{2}:\ \cos\theta=-${n(Math.PI / 2 / A.kd, 3)}\Rightarrow\theta=${n(A.nulls4[1])}^\circ\)`,
          r`\(\psi=\pm\pi\) would need \(|\cos\theta|=\dfrac{3.142}{${n(A.kd)}}=${n(Math.PI / A.kd, 3)}>1\): not visible`],
        therefore: r`nulls at \(\theta=${A.nulls4.map(x => r`${n(x)}^\circ`).join(r`,\ `)}\).`,
      }),
      draws: 'The four-element pattern and its nulls are drawn.', pulse: ['pat'],
    },
    {
      id: 'n4m', title: '(b) N = 4: the beam',
      do: r`Give the broadside value \(|\text{AF}(90^\circ)|\) and the half-power beamwidth (where the pattern falls to \(1/\sqrt2\) of its maximum). Read it off the pattern or solve on the calculator.`,
      formula: UNI(),
      fields: [F('max4', r`\(|\text{AF}(90^\circ)|\)`, () => 4), angle('hpbw4', 'HPBW', (p, A) => A.hpbw4, { tol: { abs: 0.6 }, graph: { abs: 3 } })],
      mistakes: [{ when: (v, p, A) => Math.abs(v.hpbw4 - (90 - A.hpbw4 / 2)) < 1, say: 'That is the half-power angle itself. The beamwidth is the full width: 2 × (90° − that angle).' }],
      hints: [r`Broadside is \(\psi=0\): the sheet's uniform-array line gives the peak there. For half power, simplify \(|\text{AF}|/4\) with \(\sin2x=2\sin x\cos x\) (twice) to \(\cos\frac{\psi}{2}\cos\psi\), find the \(\psi\) where it is 0.707 (try values), then \(\cos\theta_h=\psi/\beta d\).`],
      working: (p, A) => {
        const th = 90 - A.hpbw4 / 2, psi = A.kd * Math.cos(rad(th));
        const g = x => Math.cos(x / 2) * Math.cos(x), lo = Math.floor(psi * 10) / 10, hi = lo + 0.1;
        const tryLine = x => r`\(\psi=${n(x)}:\ \cos(${n(x / 2)})\cos(${n(x)})=${n(g(x), 3)}\)`;
        return W({
          given: r`\(N=4\); ${givenKd(p, A)}`,
          need: r`\(|\text{AF}(90^\circ)|\) and the half-power beamwidth`,
          formulas: Q_UNI,
          work: [r`\(\theta=90^\circ\): \(\cos90^\circ=0\), so \(\psi=${n(A.kd)}(0)=0\)`,
            r`at \(\psi=0\) the sheet gives the peak: \(|\text{AF}(90^\circ)|=N=4\)`,
            r`half power: power \(\propto|\text{AF}|^2\), so \(\dfrac{|\text{AF}|^2}{4^2}=\dfrac12\)`,
            r`\(\Rightarrow\ \dfrac{|\text{AF}|}{4}=\dfrac{1}{\sqrt2}=0.707\)`,
            r`\(N=4:\ \ \dfrac{|\text{AF}|}{4}=\left|\dfrac{\sin2\psi}{4\sin(\psi/2)}\right|\)`,
            r`identity \(\sin2x=2\sin x\cos x\)`,
            r`with \(x=\psi\): \(\ \sin2\psi=2\sin\psi\cos\psi\)`,
            r`with \(x=\psi/2\): \(\ \sin\psi=2\sin\dfrac{\psi}{2}\cos\dfrac{\psi}{2}\)`,
            r`so \(\sin2\psi=4\sin\dfrac{\psi}{2}\cos\dfrac{\psi}{2}\cos\psi\)`,
            r`\(\dfrac{|\text{AF}|}{4}=\left|\cos\dfrac{\psi}{2}\cos\psi\right|\); set it to 0.707 and try values:`,
            tryLine(lo), tryLine(hi),
            r`0.707 is between those two, so \(\psi_h=${n(psi, 3)}\) (check: \(${n(g(psi), 3)}\))`,
            r`solve the sheet's \(\psi\) with \(\alpha=0\): \(\ \cos\theta_h=\dfrac{\psi_h}{\beta d}\), then \(\theta_h=\cos^{-1}(\cos\theta_h)\)`,
            r`\(\cos\theta_h=\dfrac{${n(psi, 3)}}{${n(A.kd)}}=${n(psi / A.kd, 3)}\ \Rightarrow\ \theta_h=${n(th)}^\circ\)`,
            r`identity \(\cos(180^\circ-\theta)=-\cos\theta\), and \(|\text{AF}|\) is even in \(\psi\)`,
            r`so the beam is symmetric about \(90^\circ\): half power also at \(180^\circ-\theta_h\)`,
            r`\(\text{HPBW}=(180^\circ-\theta_h)-\theta_h=2(90^\circ-${n(th)}^\circ)=${n(A.hpbw4)}^\circ\)`],
          therefore: r`\(|\text{AF}(90^\circ)|=4\) and HPBW \(=${n(A.hpbw4)}^\circ\) (two elements: \(${n(A.hpbw2)}^\circ\)).`,
        });
      },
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
