// Assignment 1 (b), (c), (d) with a1 = 0.2, a2 = 1.0, a3 = 3.0: H(s) = (s+1) / ((s^2 + 0.2 s + 1)(s + 3)).
// (b) Bode by hand: a table of |H| and the phase at chosen frequencies, each point placed on the Bode plots.
// (c) The steady-state response to sin t. (d) The unit step response by residues, found graphically on the s-plane
// (notes p.6 and p.8: vectors from the other poles and the zero to each pole), then y(t) at ten times.
import {
  F, Grid, Pt, GRAPH, W, n, nt, pick, deg, logRange, range, freqModel, bodeAt, asympMag,
  frame, line, text, note, mark, arrow, angleArc, css, timePlot,
} from '../../../playground/kit.js';
import { simDiagram, tfNum, tfDen } from '../a1_common.js';

const r = String.raw;
const WS = [1, 0.8, 1.2, 2];                         // the assignment's frequencies, in its order
const KEY = w => String(w).replace('.', '').padEnd(2, '0');   // 1 -> 10, 0.8 -> 08, 1.2 -> 12, 2 -> 20
const TT = [1, 2, 3, 4, 5, 6, 8, 10, 12, 15];       // the times of the y(t) table
const EXTRA = [0.4, 5];                              // two more frequencies for the hand table

// One complex factor a + jb: magnitude and angle (degrees, in [0, 180] for b >= 0).
const cx = ([a, b]) => ({ m: Math.hypot(a, b), t: deg(Math.atan2(b, a)) });
// The three factors of H(jw): the zero 1 + jw, the quadratic (a2 - w^2) + j a1 w, the pole a3 + jw.
function hand(p, w) {
  const f = [[1, w], [p.a2 - w * w, p.a1 * w], [p.a3, w]].map(z => ({ z, ...cx(z) }));
  const m = f[0].m / (f[1].m * f[2].m);
  return { f, m, db: 20 * Math.log10(m), ph: f[0].t - f[1].t - f[2].t };
}
// Working lines for one factor: its magnitude, then its angle, each identity written out.
function factorLines(name, z) {
  const [a, b] = z, { m, t } = cx(z);
  if (Math.abs(a) < 1e-9) return [r`\(|${name}|=${n(b)}\) (no real part)`, r`\(\angle(${name})=90^\circ\)`];
  const mag = r`\(|${name}|=\sqrt{${a < 0 ? `(${n(a)})` : n(a)}^2+${n(b)}^2}=${n(m)}\)`;
  const ang = a > 0 ? r`\(\angle(${name})=\tan^{-1}\tfrac{${n(b)}}{${n(a)}}=${n(t)}^\circ\)`
    : r`\(\angle(${name})=180^\circ-\tan^{-1}\tfrac{${n(b)}}{${n(-a)}}=${n(t)}^\circ\)`;
  return [mag, ang];
}
const cTex = ([a, b]) => `${n(a)}${b < 0 ? '-' : '+'}j${n(Math.abs(b))}`;
const wrapDeg = x => ((x + 540) % 360) - 180;

function solve(p) {
  const A = { lowDb: 20 * Math.log10(1 / (p.a2 * p.a3)), wn: Math.sqrt(p.a2), zeta: p.a1 / (2 * Math.sqrt(p.a2)), hiSl: -40 };
  for (const w of WS) { const h = hand(p, w), k = KEY(w); A[`m${k}`] = h.m; A[`db${k}`] = h.db; A[`ph${k}`] = h.ph; }
  for (const w of EXTRA) { const h = hand(p, w), k = String(w).replace('.', ''); A[`db${k}`] = h.db; A[`ph${k}`] = h.ph; }
  A.ssAmp = A.m10; A.ssPh = A.ph10;
  // (d) Y(s) = H(s)/s: poles 0, -a3 and p, conj(p); zero -1.
  const pr = -p.a1 / 2, pi = Math.sqrt(p.a2 - p.a1 * p.a1 / 4), P = [pr, pi];
  const vecs = [[pr + 1, pi], [pr, pi], [0, 2 * pi], [pr + p.a3, pi]];          // to p from: the zero, 0, conj(p), -a3
  const L = vecs.map(v => Math.hypot(v[0], v[1])), Ang = vecs.map(v => deg(Math.atan2(v[1], v[0])));
  const Bmag = L[0] / (L[1] * L[2] * L[3]), Bang = wrapDeg(Ang[0] - Ang[1] - Ang[2] - Ang[3]);
  const rA = 1 / (p.a2 * p.a3), rC = (1 - p.a3) / (-p.a3 * (p.a3 * p.a3 - p.a1 * p.a3 + p.a2));
  const y = t => rA + rC * Math.exp(-p.a3 * t) + 2 * Bmag * Math.exp(pr * t) * Math.cos(pi * t + Bang * Math.PI / 180);
  return {
    ...A, pRe: pr, pIm: pi, P, vecs, L, Ang, Bmag, Bang, rA, rC, amp2: 2 * Bmag, y0: y(0), y,
    ytab: TT.map(y), num: tfNum(), den: tfDen(p),
  };
}

// One step per frequency of the hand table: |H| by calculator, then the dB value and the phase placed on the plots.
function wStep(w) {
  const k = KEY(w);
  return {
    id: `w${k}`, title: `(b) ω = ${w.toFixed(1)} rad/s`,
    do: r`At \(\omega=${w.toFixed(1)}\) rad/s, what are \(|H(j\omega)|\), its value in dB and \(\angle H(j\omega)\)? The dB value and the phase go on the Bode plots.`,
    formula: [
      { name: 'Magnitude of a complex number', tex: r`|a+jb|=\sqrt{[[a^2+b^2]]}`, wrong: ['a+b', 'a^2-b^2', '(a+b)^2'] },
      { name: 'Angle of a complex number', tex: r`\begin{gathered}\angle(a+jb)=\tan^{-1}[[\dfrac{b}{a}]]\\(\text{add }180^\circ\text{ when }a\lt0)\end{gathered}`, wrong: [r`\dfrac{a}{b}`, 'ab', r`\dfrac{b}{a^2}`] },
      { name: 'Magnitude in decibels', tex: r`|H|_{dB}=[[20]]\log_{10}|H|`, wrong: ['10', '2', '40'] },
    ],
    derivation: r`Put \(s=j\omega\) into each factor. A quotient's magnitude is the product of the top magnitudes over the product of the bottom ones; its angle is the top angles minus the bottom angles. This is the vector construction of notes p.9: each factor is the vector from its zero or pole to the point \(j\omega\).`,
    fields: [
      F(`m${k}`, r`\(|H(j${w})|\)`, (p, A) => A[`m${k}`]),
      Pt(`d${k}`, r`\(|H(j${w})|\) in dB`, 'mag', (p, A) => [w, A[`db${k}`]], { tol: { r: 1 }, compare: 'y', constrain: () => ({ x: w }) }),
      Pt(`p${k}`, r`\(\angle H(j${w})\)`, 'ph', (p, A) => [w, A[`ph${k}`]], { tol: { r: 3 }, compare: 'y', constrain: () => ({ x: w }) }),
    ],
    mistakes: [
      { when: (v, p, A) => Math.abs(v[`m${k}`] - A[`db${k}`]) < 0.02 * Math.abs(A[`db${k}`]) + 0.01, say: 'That is the dB value. The first box wants the plain ratio |H|.' },
      { when: (v, p, A) => Math.abs(v[`m${k}`] - hand(p, w).f[0].m / hand(p, w).f[1].m) < 0.01, say: r`Divide by the pole factor \(a_3+j\omega\) too.` },
    ],
    hints: [
      p => r`\(H(j${w})=\dfrac{1+j${w}}{\big[(${n(p.a2)}-${w}^2)+j\,${n(p.a1)}(${w})\big](${n(p.a3)}+j${w})}\): three factors, each \(a+jb\).`,
      'Magnitude: top length over the product of the bottom lengths. Angle: top angle minus the bottom angles.',
    ],
    working: (p, A) => {
      const h = hand(p, w), [z0, q, pl] = h.f;
      return W({
        given: r`\(H(s)=\dfrac{s+1}{(s^2+${n(p.a1)}s+${n(p.a2)})(s+${n(p.a3)})}\), \(\omega=${w}\) rad/s`,
        need: r`\(|H(j${w})|\), its value in dB, \(\angle H(j${w})\)`,
        formulas: [r`\(|a+jb|=\sqrt{a^2+b^2}\)`, r`\(\angle(a+jb)=\tan^{-1}\tfrac ba\) (\(+180^\circ\) when \(a\lt0\))`, r`\(\Big|\dfrac{N}{D_1D_2}\Big|=\dfrac{|N|}{|D_1||D_2|}\), \(\ \angle=\angle N-\angle D_1-\angle D_2\)`, r`dB \(=20\log_{10}|H|\)`],
        work: [
          r`\(H(j${w})=\dfrac{1+j${w}}{\big[(${n(p.a2)}-${w}^2)+j\,${n(p.a1)}(${w})\big](${n(p.a3)}+j${w})}\)`,
          r`\(\phantom{H(j${w})}=\dfrac{1+j${w}}{(${cTex(q.z)})(${n(p.a3)}+j${w})}\)`,
          ...factorLines(`1+j${w}`, z0.z),
          ...factorLines(cTex(q.z), q.z),
          ...factorLines(`${n(p.a3)}+j${w}`, pl.z),
          r`\(|H|=\dfrac{${n(z0.m)}}{${n(q.m)}\times${n(pl.m)}}=${n(h.m)}\)`,
          r`\(20\log_{10}${n(h.m)}=${n(h.db)}\) dB`,
          r`\(\angle H=${n(z0.t)}^\circ-${n(q.t)}^\circ-${n(pl.t)}^\circ=${n(h.ph)}^\circ\)`,
        ],
        therefore: r`\(|H(j${w})|=${n(h.m)}\) (\(${n(h.db)}\) dB) and \(\angle H(j${w})=${n(h.ph)}^\circ\): one more row of the table, one more point on each plot.`,
      });
    },
    draws: `The ω = ${w} points are on both Bode plots.`, pulse: ['mag', 'ph'],
  };
}

const done4 = done => WS.every(w => done(`w${KEY(w)}`));
const FR = [0.1, 10], XT = [0.1, 0.2, 0.5, 1, 2, 5, 10];

export default {
  id: 'a1bcd',
  title: 'Bode by hand, sine response, step response',
  source: 'Assignment 1 (b), (c), (d)',
  tagline: 'The same H(s) three ways: a Bode plot built from a hand table, a sine wave through it, and the step response from residues measured on the s-plane.',
  params: {
    pdf: { a1: 0.2, a2: 1.0, a3: 3.0 },
    // a2 stays 1 so that the assignment's frequencies (0.8 to 2) stay around the resonance.
    remix: rng => ({ a1: pick(rng, [0.2, 0.3, 0.4, 0.5, 0.6]), a2: 1, a3: pick(rng, [2, 3, 4, 5]) }),
  },
  // The professor's solutions are not available. Worked by hand (factor by factor, residues by vectors);
  // tests/reference_asg_a1.py recomputes them with numpy and sympy and simulates the step response.
  key: {
    lowDb: -9.542, wn: 1, zeta: 0.1, hiSl: -40,
    m10: 2.236, db10: 6.99, ph10: -63.43, m08: 1.047, db08: 0.3988, ph08: -0.2337,
    m12: 0.9646, db12: -0.3133, ph12: -122.99, m20: 0.2049, db20: -13.77, ph20: -142.66,
    db04: -7.499, ph04: 8.766, db5: -28.78, ph5: -157.96,
    ssAmp: 2.236, ssPh: -63.43,
    pRe: -0.1, pIm: 0.995, rA: 0.3333, rC: 0.07092,
    L: [1.3416, 1, 1.99, 3.0659], Ang: [47.87, 95.74, 90, 18.94], Bmag: 0.2199, Bang: -156.81, amp2: 0.4398, y0: 0,
    ytab: [0.2691, 0.5978, 0.6492, 0.4282, 0.1682, 0.093, 0.4299, 0.4301, 0.2041, 0.4245],
  },
  solve,

  problem: p => simDiagram(0) + r`<p>From part (a), \(H(s)=\dfrac{Y(s)}{E(s)}=\dfrac{s+1}{(s^2+a_1s+a_2)(s+a_3)}\), with \(a_1=${p.a1}\), \(a_2=${p.a2}\), \(a_3=${p.a3}\).</p>
    <p><b>(b)</b> Plot the Bode diagram (magnitude and phase). Calculate by hand the magnitude and phase at \(\omega=1.0,\ 0.8,\ 1.2,\ 2.0\) rad/s.</p>
    <p><b>(c)</b> For \(e(t)=\sin t\), find the steady-state output.</p>
    <p><b>(d)</b> For a unit step \(e(t)\), find \(y(t)\). Illustrate the calculation graphically on the s-plane. Plot \(y(t)\) for at least 10 points.</p>`,

  intro: (p, A) => r`The system of part (a) has a lightly damped quadratic (\(\zeta=${n(A.zeta, 3)}\)) between a zero at \(-1\) and a pole at \(-${p.a3}\).
    Light damping is the problem: it shows up as a resonance peak on the Bode plot, a big gain for a sine near \(\omega_n\), and long ringing in the step response.
    The tools are the course's hand tools: a table of \(|H|\) and \(\angle H\) worked factor by factor and plotted on Bode paper, \(H(j\omega)\) for the sine,
    and residues measured with a ruler and protractor on the s-plane (Prof. Schwartz's graphical residues, notes p.6 and p.8) for the step.`,
  insights: {
    asym: (p, A) => r`Below \(\omega=1\) the plot sits near \(${n(A.lowDb, 3)}\) dB; the zero and the quadratic both break at 1, so the straight lines fall at \(+20-40=-20\) dB/dec until the pole at ${p.a3}, then at \(-40\). With \(\zeta=${n(A.zeta, 3)}\) the true curve will peak well above the straight lines near \(\omega_n\): that is why the assignment asks for points at 0.8, 1.0 and 1.2.`,
    w10: (p, A) => r`At \(\omega=\omega_n\) the quadratic's real part vanishes and only \(j${n(p.a1)}\) is left, so \(|H|\) jumps to ${n(A.m10, 3)} (\(${n(A.db10, 3)}\) dB), ${n(A.db10 - A.lowDb, 3)} dB above the DC level. Small \(a_1\) (light damping) makes this peak tall; the quadratic alone contributes \(-90^\circ\) here.`,
    w08: (p, A) => r`Just below resonance the quadratic contributes little phase, and the zero's lead cancels the lags: \(\angle H=${n(A.ph08, 3)}^\circ\). The magnitude is already ${n(A.db08 - A.lowDb, 3)} dB above DC: the peak is broad on the way up.`,
    w12: (p, A) => r`Only 0.4 rad/s further than 0.8, the phase has fallen from \(${n(A.ph08, 3)}^\circ\) to \(${n(A.ph12, 3)}^\circ\): the quadratic swings its phase from near \(0^\circ\) to near \(-180^\circ\) in a band about \(2\zeta\omega_n=${n(p.a1)}\) wide. The smaller \(\zeta\), the steeper that swing.`,
    w20: (p, A) => r`An octave above \(\omega_n\): \(${n(A.db20, 3)}\) dB, ${n(A.db10 - A.db20, 3)} dB down from the peak. Past the resonance the response falls fast, so this system passes only frequencies up to about 1.2 rad/s.`,
    more: (p, A) => r`With the extra rows the table spans two decades and the curve can be drawn through the dots. At \(\omega=0.4\) the phase is <i>positive</i> (\(${n(A.ph04, 3)}^\circ\)): below the resonance the zero at \(-1\) leads more than the poles lag.`,
    sin: (p, A) => r`A unit sine at \(\omega=1\) comes out ${n(A.ssAmp, 3)} times larger and \(${n(-A.ssPh, 3)}^\circ\) late. Driving a lightly damped system at its resonance amplifies, even though its DC gain is only ${n(A.rA, 3)}.`,
    poles: (p, A) => r`The step adds a pole at 0. The complex pair sits at radius \(\omega_n=${n(A.wn)}\), only \(${n(-A.pRe)}\) from the \(j\omega\) axis: a decay time constant of \(${n(-1 / A.pRe, 3)}\) s, so the ringing lasts about \(${n(-4 / A.pRe, 3)}\) s (2%).`,
    rAC: (p, A) => r`\(A=H(0)=${n(A.rA)}\) is the final value. \(C=${n(A.rC)}\) is small: the pole at \(-${p.a3}\) is far from the others and its term \(e^{-${p.a3}t}\) dies within about a second.`,
    len: (p, A) => r`The zero's vector is the only one on top of the fraction; the three pole vectors divide. The longest, ${n(A.L[3], 3)} from \(-${n(p.a3)}\), shrinks \(B\) the most: a far pole has little say in the ringing. The vector from \(\bar p\) is \(2\omega_d=${n(A.L[2])}\), long compared with the pair's distance \(${n(-A.pRe)}\) to the axis: that is light damping.`,
    ang: (p, A) => r`The angle from \(\bar p\) is always \(90^\circ\). The angle from the origin is the pole's own angle, \(${n(A.Ang[1])}^\circ\), just past \(90^\circ\) because \(\zeta\) is small.`,
    rB: (p, A) => r`\(|B|=${n(A.Bmag)}\): the oscillating term has amplitude \(2|B|=${n(A.amp2)}\), larger than the final value ${n(A.rA, 3)}. Expect an overshoot of nearly 100%.`,
    yt: (p, A) => r`\(y(0)=0\): the residues add to zero, as they must for a system that cannot jump (relative degree 2). The envelope \(e^{${n(A.pRe)}t}\) is the slow part: about ${n(-4 / A.pRe, 3)} s to settle.`,
    table: (p, A) => {
      const pk = Math.max(...A.ytab);
      return r`The table shows the first peak near ${n(pk, 3)}, ${n(100 * (pk / A.rA - 1), 3)}% above the final value ${n(A.rA, 3)}, and the ringing at period \(2\pi/\omega_d=${n(2 * Math.PI / A.pIm, 3)}\) s. This is what \(\zeta=${n(A.zeta, 3)}\) looks like: a compensator that adds damping (Days 9 and 10) is what this system needs.`;
    },
  },

  steps: [
    {
      id: 'asym', title: '(b) Bode form and asymptotes',
      do: r`Write \(H(s)\) in Bode form. What is the low-frequency level in dB, what are \(\omega_n\) and \(\zeta\) of the quadratic factor, and what is the slope at high frequency?`,
      formula: [
        { name: 'Low-frequency level', tex: r`|H(j\omega)|_{\omega\to0}=[[H(0)]]`, wrong: [r`H(\infty)`, '1', 'a_3'] },
        { name: 'Standard quadratic', tex: r`s^2+[[2\zeta\omega_n]]\,s+[[\omega_n^2]]`, wrong: [r`\zeta\omega_n`, r`2\omega_n`, r`\zeta^2`] },
        { name: 'High-frequency slope', tex: r`\text{slope}=[[20]]\,(n_{zeros}-n_{poles})\ \text{dB/dec}`, wrong: ['10', '40', '6'] },
      ],
      derivation: p => r`\[H(s)=\frac{1}{${n(p.a2 * p.a3)}}\cdot\frac{(s+1)}{\big(\tfrac{s^2}{${n(p.a2)}}+\tfrac{${n(p.a1)}}{${n(p.a2)}}s+1\big)\big(\tfrac{s}{${p.a3}}+1\big)}\]
        Every factor in Bode form is 1 at low frequency, so the plot starts at \(20\log_{10}H(0)\). Above all the corners each zero adds \(+20\) and each pole \(-20\) dB/dec.`,
      fields: [
        F('lowDb', 'low-frequency level', (p, A) => A.lowDb, { unit: 'dB', tol: { abs: 0.1 } }),
        F('wn', r`\(\omega_n\)`, (p, A) => A.wn, { unit: 'rad/s' }),
        F('zeta', r`\(\zeta\)`, (p, A) => A.zeta),
        F('hiSl', 'high-frequency slope', () => -40, { unit: 'dB/dec' }),
      ],
      mistakes: [
        { when: (v, p, A) => Math.abs(v.lowDb - 10 * Math.log10(A.rA)) < 0.1, say: 'Magnitude in dB is 20 log, not 10 log.' },
        { when: (v, p, A) => Math.abs(v.zeta - p.a1) < 1e-6, say: r`The \(s\) coefficient is \(2\zeta\omega_n\): divide by \(2\omega_n\).` },
        { when: v => Math.abs(v.hiSl + 60) < 1e-6, say: 'The zero at −1 adds +20 dB/dec: count it.' },
      ],
      hints: [p => r`\(H(0)=\dfrac{1}{${n(p.a2)}\times${n(p.a3)}}\); match \(s^2+${n(p.a1)}s+${n(p.a2)}\) with \(s^2+2\zeta\omega_ns+\omega_n^2\).`, 'One zero and three poles.'],
      working: (p, A) => W({
        given: r`\(H(s)=\dfrac{s+1}{(s^2+${n(p.a1)}s+${n(p.a2)})(s+${n(p.a3)})}\)`,
        need: r`low-frequency level (dB), \(\omega_n\), \(\zeta\), high-frequency slope`,
        formulas: [r`low frequency: \(|H|\to H(0)\), in dB \(20\log_{10}H(0)\)`, r`\(s^2+2\zeta\omega_ns+\omega_n^2\)`, r`slope \(=20(n_{zeros}-n_{poles})\) dB/dec`],
        work: [
          r`\(H(0)=\dfrac{0+1}{${n(p.a2)}\times${n(p.a3)}}=${n(A.rA)}\)`,
          r`\(20\log_{10}${n(A.rA)}=${n(A.lowDb)}\) dB`,
          r`\(\omega_n^2=${n(p.a2)}\Rightarrow\omega_n=${n(A.wn)}\) rad/s`,
          r`\(2\zeta\omega_n=${n(p.a1)}\Rightarrow\zeta=\dfrac{${n(p.a1)}}{2\times${n(A.wn)}}=${n(A.zeta)}\)`,
          r`corners: zero at 1, quadratic at \(\omega_n=${n(A.wn)}\), pole at ${n(p.a3)}`,
          r`slope: \(20(1-3)=-40\) dB/dec`,
        ],
        therefore: r`The plot starts at \(${n(A.lowDb)}\) dB, the quadratic has \(\omega_n=${n(A.wn)}\) and \(\zeta=${n(A.zeta)}\), and it ends at \(-40\) dB/dec.`,
      }),
      draws: 'The straight-line magnitude plot is drawn.', pulse: ['mag'],
    },
    wStep(1), wStep(0.8), wStep(1.2), wStep(2),
    {
      id: 'more', title: '(b) Two more rows: ω = 0.4 and 5 rad/s',
      do: r`Finish the hand table: \(|H|\) in dB and \(\angle H\) at \(\omega=0.4\) and \(\omega=5\) rad/s.`,
      formula: { name: 'Angle of a quotient', tex: r`\angle\dfrac{N}{D_1D_2}=\angle N\,[[-]]\,\angle D_1\,[[-]]\,\angle D_2`, wrong: ['+', r`\times`] },
      fields: [Grid('', 2, [
        F('db04', '', (p, A) => A.db04, { tol: { abs: 0.1 } }), F('db5', '', (p, A) => A.db5, { tol: { abs: 0.1 } }),
        F('ph04', '', (p, A) => A.ph04, { tol: { abs: 0.5 }, mod: 360 }), F('ph5', '', (p, A) => A.ph5, { tol: { abs: 0.5 }, mod: 360 }),
      ], { heads: ['ω = 0.4', 'ω = 5'], rows: ['|H| (dB)', '∠H (°)'], short: 'dB, then degrees' })],
      hints: ['Same three factors as before: 1 + jω, the quadratic, and a₃ + jω.', p => r`At \(\omega=5\) the quadratic's real part is \(${n(p.a2)}-25\lt0\): its angle is \(180^\circ\) minus the arctangent.`],
      working: (p, A) => {
        const lines = [];
        for (const w of EXTRA) {
          const h = hand(p, w), [z0, q, pl] = h.f;
          lines.push(r`<b>\(\omega=${w}\)</b>: \(|1+j${w}|=${n(z0.m)}\), \(\ |${cTex(q.z)}|=${n(q.m)}\), \(\ |${n(p.a3)}+j${w}|=${n(pl.m)}\)`);
          lines.push(r`\(|H|=\dfrac{${n(z0.m)}}{${n(q.m)}\times${n(pl.m)}}=${n(h.m)}\), \(\ 20\log_{10}${n(h.m)}=${n(h.db)}\) dB`);
          lines.push(r`\(\angle H=${n(z0.t)}^\circ-${n(q.t)}^\circ-${n(pl.t)}^\circ=${n(h.ph)}^\circ\)`);
        }
        return W({
          given: r`the three factors of \(H(j\omega)\): \(1+j\omega\), \((${n(p.a2)}-\omega^2)+j${n(p.a1)}\omega\), \(${n(p.a3)}+j\omega\)`,
          need: r`dB and phase at \(\omega=0.4\) and \(5\)`,
          formulas: [r`\(|a+jb|=\sqrt{a^2+b^2}\), \(\ \angle=\tan^{-1}\tfrac ba\) (\(+180^\circ\) when \(a\lt0\))`, r`dB \(=20\log_{10}|H|\)`],
          work: lines,
          therefore: r`\(\omega=0.4\): \(${n(A.db04)}\) dB, \(${n(A.ph04)}^\circ\). \(\ \omega=5\): \(${n(A.db5)}\) dB, \(${n(A.ph5)}^\circ\). The table is complete; the curves are drawn through it.`,
        });
      },
      draws: 'The whole curve is drawn through your points on both plots.', pulse: ['mag', 'ph'],
    },
    {
      id: 'sin', title: '(c) Steady state for e(t) = sin t',
      do: r`For \(e(t)=\sin t\), what are the amplitude and the phase of the steady-state output?`,
      formula: { name: 'Sinusoidal steady state', tex: r`y_{ss}(t)=[[|H(j\omega)|]]\,\sin\!\big(\omega t+[[\angle H(j\omega)]]\big)`, wrong: ['|H(0)|', r`\angle H(0)`, r`\omega_d`] },
      derivation: r`A stable linear system driven by \(\sin\omega t\) settles to a sine of the same frequency, scaled by \(|H(j\omega)|\) and shifted by \(\angle H(j\omega)\). The Bode plot is this result for every \(\omega\): read the answer straight off the table at \(\omega=1\).`,
      fields: [F('ssAmp', 'amplitude', (p, A) => A.ssAmp), F('ssPh', 'phase', (p, A) => A.ssPh, { unit: '°', tol: { abs: 0.5 }, mod: 360 })],
      mistakes: [{ when: (v, p, A) => Math.abs(v.ssAmp - A.db10) < 0.05, say: 'The amplitude is the plain ratio |H(j1)|, not dB.' }],
      hints: ['The input frequency is ω = 1 rad/s: that row of the table.'],
      working: (p, A) => W({
        given: r`\(e(t)=\sin t\): amplitude 1, \(\omega=1\) rad/s; from the table \(|H(j1)|=${n(A.m10)}\), \(\angle H(j1)=${n(A.ph10)}^\circ\)`,
        need: r`amplitude and phase of \(y_{ss}(t)\)`,
        formulas: r`\(y_{ss}=|H(j\omega)|\sin(\omega t+\angle H(j\omega))\)`,
        work: [
          r`amplitude: \(1\times${n(A.m10)}=${n(A.ssAmp)}\)`,
          r`phase: \(\angle H(j1)=${n(A.ph10)}^\circ\)`,
        ],
        therefore: r`\(y_{ss}(t)=${n(A.ssAmp)}\sin(t${A.ssPh < 0 ? '' : '+'}${n(A.ssPh)}^\circ)\).`,
      }),
      draws: 'The steady-state output is drawn over the input.', pulse: ['sin'],
    },
    {
      id: 'poles', title: '(d) Poles of Y(s)',
      do: p => r`For a unit step, \(Y(s)=\dfrac{H(s)}{s}=\dfrac{s+1}{s\,(s^2+${n(p.a1)}s+${n(p.a2)})(s+${n(p.a3)})}\). Where is its upper complex pole \(p\)?`,
      formula: { name: 'Quadratic formula', tex: r`s=\dfrac{-b\pm\sqrt{[[b^2-4ac]]}}{[[2a]]}`, wrong: ['b^2+4ac', 'a', '4ac-b'] },
      fields: [Pt('pole', r`upper pole \(p\)`, 'sp', (p, A) => [A.pRe, A.pIm], { tol: { r: 0.05 } })],
      mistakes: [{ when: (v, p, A) => v.pole[1] < 0, say: 'That is the lower pole. Place the one above the real axis.' }],
      hints: [p => r`\(b^2-4ac=${n(p.a1 * p.a1)}-${n(4 * p.a2)}\lt0\): a complex pair.`],
      working: (p, A) => W({
        given: r`\(s^2+${n(p.a1)}s+${n(p.a2)}=0\); the other poles of \(Y\) are \(0\) and \(-${n(p.a3)}\)`,
        need: r`the upper complex pole \(p\)`,
        formulas: r`\(s=\dfrac{-b\pm\sqrt{b^2-4ac}}{2a}\); or \(-\zeta\omega_n\pm j\omega_n\sqrt{1-\zeta^2}\)`,
        work: [
          r`\(b^2-4ac=${n(p.a1 * p.a1)}-${n(4 * p.a2)}=${n(p.a1 * p.a1 - 4 * p.a2)}\)`,
          r`real part: \(\dfrac{-${n(p.a1)}}{2}=${n(A.pRe)}\)`,
          r`imaginary part: \(\dfrac{\sqrt{${n(4 * p.a2 - p.a1 * p.a1)}}}{2}=${n(A.pIm)}\)`,
          r`check: \(|p|=\sqrt{${n(A.pRe)}^2+${n(A.pIm)}^2}=${n(Math.hypot(A.pRe, A.pIm))}=\omega_n\)`,
        ],
        therefore: r`\(p=${n(A.pRe)}+j${n(A.pIm)}\) (and \(\bar p=${n(A.pRe)}-j${n(A.pIm)}\)).`,
      }),
      draws: 'All the poles and the zero of Y(s) are on the s-plane.', pulse: ['sp'],
    },
    {
      id: 'rAC', title: '(d) Residues at the real poles',
      do: p => r`\(Y(s)=\dfrac{A}{s}+\dfrac{C}{s+${n(p.a3)}}+\dfrac{B}{s-p}+\dfrac{\bar B}{s-\bar p}\). What are \(A\) and \(C\)?`,
      formula: { name: 'Residue', tex: r`c_i=\Big[(s-[[p_i]])\,Y(s)\Big]_{s=[[p_i]]}`, wrong: ['0', r`\bar p_i`, r`\infty`] },
      derivation: r`Multiply both sides by \((s-p_i)\) and set \(s=p_i\): every other term vanishes. Graphically (notes p.8): \(|c_i|\) is the product of the vector lengths from the zeros to \(p_i\) over the product of those from the other poles; \(\angle c_i\) is the zero angles minus the pole angles.`,
      fields: [F('rA', r`\(A\)`, (p, A) => A.rA), F('rC', r`\(C\)`, (p, A) => A.rC)],
      mistakes: [{ when: (v, p, A) => Math.abs(v.rC + A.rC) < 0.01 * A.rC, say: (v, p) => r`Check the sign: at \(s=-${n(p.a3)}\) count the minus signs of \(s+1\) and of \(s\).` }],
      hints: [p => r`\(A\): cover \(s\), put \(s=0\). \(C\): cover \((s+${n(p.a3)})\), put \(s=-${n(p.a3)}\).`],
      working: (p, A) => {
        const q3 = p.a3 * p.a3 - p.a1 * p.a3 + p.a2;
        return W({
          given: r`\(Y(s)=\dfrac{s+1}{s\,(s^2+${n(p.a1)}s+${n(p.a2)})(s+${n(p.a3)})}\)`,
          need: r`residues \(A\) (at 0) and \(C\) (at \(-${n(p.a3)}\))`,
          formulas: [r`residue: \(c_i=\big[(s-p_i)Y(s)\big]_{s=p_i}\)`, r`graphical sign: \(\angle c_i=\sum\angle(\text{from zeros})-\sum\angle(\text{from poles})\)`],
          work: [
            r`\(A=\dfrac{0+1}{(0+0+${n(p.a2)})(0+${n(p.a3)})}=\dfrac{1}{${n(p.a2 * p.a3)}}=${n(A.rA)}\)`,
            r`\(C=\dfrac{-${n(p.a3)}+1}{(-${n(p.a3)})\big((-${n(p.a3)})^2+${n(p.a1)}(-${n(p.a3)})+${n(p.a2)}\big)}\)`,
            r`\(\phantom{C}=\dfrac{${n(1 - p.a3)}}{(-${n(p.a3)})(${n(q3)})}=\dfrac{${n(1 - p.a3)}}{${n(-p.a3 * q3)}}=${n(A.rC)}\)`,
            r`graphical sign of \(C\): from the zero \(180^\circ\), from 0 \(180^\circ\); \(p\) and \(\bar p\) cancel`,
            r`\(\angle C=180^\circ-180^\circ=0^\circ\): positive ✓`,
          ],
          therefore: r`\(A=${n(A.rA)}\) (the final value \(H(0)\)) and \(C=${n(A.rC)}\).`,
        });
      },
      draws: 'The real-pole terms are ready; the complex pole is next.', pulse: ['sp'],
    },
    {
      id: 'len', title: '(d) Vector lengths to p',
      do: p => r`How long is the vector to \(p\) from each of the other singularities of \(Y(s)\): the zero at \(-1\), the pole at 0, \(\bar p\) and the pole at \(-${n(p.a3)}\)?`,
      formula: { name: 'Graphical residue: magnitude', tex: r`|c_i|=\dfrac{\prod[[|p_i-z_j|]]}{\prod_{k\ne i}[[|p_i-p_k|]]}`, wrong: [r`|p_i+z_j|`, r`|p_k|`, r`|z_j|`] },
      derivation: r`Notes p.8: in \(c_i=\dfrac{\prod(p_i-z_j)}{\prod_{k\ne i}(p_i-p_k)}\) each factor \(p_i-z_j\) is the vector drawn from \(z_j\) to \(p_i\). Its length is measured with the ruler, its angle with the protractor.`,
      fields: [Grid('lengths', 4, [
        F('L0', '', (p, A) => A.L[0], { tol: { rel: 0.025 }, graph: GRAPH.length }), F('L1', '', (p, A) => A.L[1], { tol: { rel: 0.025 }, graph: GRAPH.length }),
        F('L2', '', (p, A) => A.L[2], { tol: { rel: 0.025 }, graph: GRAPH.length }), F('L3', '', (p, A) => A.L[3], { tol: { rel: 0.025 }, graph: GRAPH.length }),
      ], { heads: ['from the zero', 'from 0', 'from p̄', 'from −a₃'], short: 'lengths' })],
      hints: ['Use the ruler on the s-plane: it snaps to the poles and the zero.', (p, A) => r`Check by Pythagoras: horizontal and vertical distances from each singularity to \(p=${cTex(A.P)}\).`],
      working: (p, A) => {
        const from = ['-1', '0', r`\bar p`, `-${n(p.a3)}`];
        return W({
          given: r`\(p=${cTex(A.P)}\); zero \(-1\); poles \(0\), \(\bar p\), \(-${n(p.a3)}\)`,
          need: r`the four vector lengths to \(p\)`,
          formulas: r`length of \(p-q\) (Pythagoras): \(\sqrt{(\Delta\sigma)^2+(\Delta\omega)^2}\)`,
          work: A.vecs.map((v, i) => r`from \(${from[i]}\): \(\sqrt{${n(v[0])}^2+${n(v[1])}^2}=${n(A.L[i])}\)`),
          therefore: r`Lengths: \(${A.L.map(x => n(x)).join(',\\ ')}\) (zero, 0, \(\bar p\), \(-${n(p.a3)}\)).`,
        });
      },
      draws: 'The four vectors to p are drawn with their lengths.', pulse: ['sp'],
    },
    {
      id: 'ang', title: '(d) Vector angles at p',
      do: r`What angle does each of those four vectors make with the positive real axis?`,
      formula: { name: 'Graphical residue: angle', tex: r`\angle c_i=\sum[[\angle(p_i-z_j)]]-\sum_{k\ne i}[[\angle(p_i-p_k)]]`, wrong: [r`\angle p_i`, r`\angle z_j`, r`90^\circ`] },
      fields: [Grid('angles (°)', 4, [
        F('A0', '', (p, A) => A.Ang[0], { tol: { abs: 1 }, graph: GRAPH.angle, mod: 360 }), F('A1', '', (p, A) => A.Ang[1], { tol: { abs: 1 }, graph: GRAPH.angle, mod: 360 }),
        F('A2', '', (p, A) => A.Ang[2], { tol: { abs: 1 }, graph: GRAPH.angle, mod: 360 }), F('A3', '', (p, A) => A.Ang[3], { tol: { abs: 1 }, graph: GRAPH.angle, mod: 360 }),
      ], { heads: ['from the zero', 'from 0', 'from p̄', 'from −a₃'], short: 'angles' })],
      mistakes: [{ when: (v, p, A) => Math.abs(v.A1 - (180 - A.Ang[1])) < 2, say: 'Measure from the positive real axis, counter-clockwise: the vector from 0 to p leans left, past 90°.' }],
      hints: ['Protractor at the tail of each vector, zero on the positive real axis.', r`Check: \(\tan^{-1}\tfrac{\Delta\omega}{\Delta\sigma}\), plus \(180^\circ\) when the vector points left.`],
      working: (p, A) => {
        const from = ['-1', '0', r`\bar p`, `-${n(p.a3)}`];
        return W({
          given: r`the four vectors to \(p=${cTex(A.P)}\)`,
          need: r`their angles from the positive real axis`,
          formulas: r`\(\angle(\Delta\sigma+j\Delta\omega)=\tan^{-1}\tfrac{\Delta\omega}{\Delta\sigma}\) (\(+180^\circ\) when \(\Delta\sigma\lt0\))`,
          work: A.vecs.map((v, i) => (Math.abs(v[0]) < 1e-9 ? r`from \(${from[i]}\): straight up, \(90^\circ\)`
            : v[0] > 0 ? r`from \(${from[i]}\): \(\tan^{-1}\tfrac{${n(v[1])}}{${n(v[0])}}=${n(A.Ang[i])}^\circ\)`
              : r`from \(${from[i]}\): \(180^\circ-\tan^{-1}\tfrac{${n(v[1])}}{${n(-v[0])}}=${n(A.Ang[i])}^\circ\)`)),
          therefore: r`Angles: \(${A.Ang.map(x => `${n(x)}^\\circ`).join(',\\ ')}\).`,
        });
      },
      draws: 'The angles are marked at the tail of each vector.', pulse: ['sp'],
    },
    {
      id: 'rB', title: '(d) The complex residue B',
      do: r`From the lengths and angles, what are \(|B|\) and \(\angle B\)?`,
      formula: { name: 'Residue at the complex pole (notes p.8)', tex: r`B=\dfrac{(p-z_1)}{(p-p_1)\,[[(p-\bar p)]]\,(p-p_3)}`, wrong: [r`(p+\bar p)`, r`\bar p`, r`(p-z_1)`] },
      fields: [
        F('Bmag', r`\(|B|\)`, (p, A) => A.Bmag, { tol: { rel: 0.015 }, graph: GRAPH.gain }),
        F('Bang', r`\(\angle B\)`, (p, A) => A.Bang, { unit: '°', tol: { abs: 1 }, graph: { abs: 4 }, mod: 360 }),
      ],
      mistakes: [{ when: (v, p, A) => Math.abs(wrapDeg(v.Bang - (A.Ang[0] + A.Ang[1] + A.Ang[2] + A.Ang[3]))) < 3, say: 'Pole angles are subtracted: only the zero angle is added.' }],
      hints: ['Length of the zero vector over the product of the three pole vectors.', 'Zero angle minus the three pole angles.'],
      working: (p, A) => W({
        given: r`lengths \(${A.L.map(x => n(x)).join(',\\ ')}\); angles \(${A.Ang.map(x => `${n(x)}^\\circ`).join(',\\ ')}\) (zero, 0, \(\bar p\), \(-${n(p.a3)}\))`,
        need: r`\(|B|\) and \(\angle B\)`,
        formulas: [r`\(B=\dfrac{(p+1)}{p\,(p-\bar p)(p+${n(p.a3)})}\)`, r`magnitudes divide, angles subtract`],
        work: [
          r`\(|B|=\dfrac{${n(A.L[0])}}{${n(A.L[1])}\times${n(A.L[2])}\times${n(A.L[3])}}=\dfrac{${n(A.L[0])}}{${n(A.L[1] * A.L[2] * A.L[3])}}=${n(A.Bmag)}\)`,
          r`\(\angle B=${n(A.Ang[0])}^\circ-${n(A.Ang[1])}^\circ-${n(A.Ang[2])}^\circ-${n(A.Ang[3])}^\circ\)`,
          r`\(\phantom{\angle B}=${n(A.Ang[0] - A.Ang[1] - A.Ang[2] - A.Ang[3])}^\circ\)${Math.abs(A.Ang[0] - A.Ang[1] - A.Ang[2] - A.Ang[3] - A.Bang) > 1 ? r`\(\ =${n(A.Bang)}^\circ\)` : ''}`,
        ],
        therefore: r`\(B=${n(A.Bmag)}\angle(${n(A.Bang)}^\circ)\), and \(\bar B=${n(A.Bmag)}\angle(${n(-A.Bang)}^\circ)\).`,
      }),
      draws: 'B is written beside the pole.', pulse: ['sp'],
    },
    {
      id: 'yt', title: '(d) The equation for y(t)',
      do: r`Write \(y(t)\) for the unit step. What is the amplitude of its oscillating term, and what is \(y(0)\)?`,
      formula: [
        { name: 'A complex pair in time (notes p.6)', tex: r`Be^{pt}+\bar Be^{\bar pt}=[[2|B|]]\,e^{\sigma t}\cos(\omega_dt+[[\angle B]])`, wrong: ['|B|', r`\angle p`, r`\omega_n`] },
        { name: 'Inverse Laplace of a simple pole', tex: r`\dfrac{C}{s+a}\ \longleftrightarrow\ C\,[[e^{-at}]]`, wrong: ['e^{at}', r`\sin(at)`, 'te^{-at}'] },
      ],
      fields: [F('amp2', r`amplitude \(2|B|\)`, (p, A) => A.amp2), F('y0', r`\(y(0)\)`, (p, A) => A.y0)],
      mistakes: [{ when: (v, p, A) => Math.abs(v.amp2 - A.Bmag) < 0.01 * A.Bmag, say: r`The pair \(B\) and \(\bar B\) together give twice \(|B|\).` }],
      hints: [r`\(p=\sigma+j\omega_d\): \(\sigma\) is the decay rate and \(\omega_d\) the ringing frequency.`, r`At \(t=0\) every exponential is 1.`],
      working: (p, A) => W({
        given: r`\(A=${n(A.rA)}\), \(C=${n(A.rC)}\), \(B=${n(A.Bmag)}\angle(${n(A.Bang)}^\circ)\), \(p=${cTex(A.P)}\)`,
        need: r`\(y(t)\), the amplitude \(2|B|\) and \(y(0)\)`,
        formulas: [r`\(\dfrac{A}{s}\leftrightarrow A\), \(\ \dfrac{C}{s+a}\leftrightarrow Ce^{-at}\)`, r`\(Be^{pt}+\bar Be^{\bar pt}=2|B|e^{\sigma t}\cos(\omega_dt+\angle B)\)`],
        work: [
          r`\(2|B|=2\times${n(A.Bmag)}=${n(A.amp2)}\)`,
          r`\(y(t)=${n(A.rA)}+${n(A.rC)}e^{-${n(p.a3)}t}\)`,
          r`\(\qquad+${n(A.amp2)}e^{${n(A.pRe)}t}\cos(${n(A.pIm)}t${A.Bang < 0 ? '' : '+'}${n(A.Bang)}^\circ)\)`,
          r`\(y(0)=${n(A.rA)}+${n(A.rC)}+${n(A.amp2)}\cos(${n(A.Bang)}^\circ)\)`,
          r`\(\phantom{y(0)}=${n(A.rA + A.rC)}+(${n(A.amp2 * Math.cos(A.Bang * Math.PI / 180))})=${n(A.y0)}\)`,
        ],
        therefore: [
          r`\(y(t)=${n(A.rA)}+${n(A.rC)}e^{-${n(p.a3)}t}\)`,
          r`\(\qquad+${n(A.amp2)}e^{${n(A.pRe)}t}\cos(${n(A.pIm)}t${A.Bang < 0 ? '' : '+'}${n(A.Bang)}^\circ)\),`,
          r`with \(y(0)=0\) as it must be.`,
        ],
      }),
      draws: 'The final value and the decay envelope are drawn.', pulse: ['time'],
    },
    {
      id: 'table', title: '(d) y(t) at ten times',
      do: r`Evaluate \(y(t)\) at the ten times below.`,
      formula: { name: 'Degrees and radians', tex: r`\omega_dt\ \text{in degrees}=\omega_dt\times[[\dfrac{180^\circ}{\pi}]]`, wrong: [r`\dfrac{\pi}{180^\circ}`, r`360^\circ`, r`2\pi`] },
      fields: [
        Grid('', 5, TT.slice(0, 5).map((t, i) => F(`yv${i}`, '', (p, A) => A.ytab[i], { tol: { abs: 0.003, rel: 0.01 } })), { heads: TT.slice(0, 5).map(t => `t = ${t}`), short: 'y' }),
        Grid('', 5, TT.slice(5).map((t, i) => F(`yv${i + 5}`, '', (p, A) => A.ytab[i + 5], { tol: { abs: 0.003, rel: 0.01 } })), { heads: TT.slice(5).map(t => `t = ${t}`), short: 'y' }),
      ],
      mistakes: [{ when: (v, p, A) => TT.some((t, i) => Math.abs(v[`yv${i}`] - (A.rA + A.rC * Math.exp(-p.a3 * t) + A.amp2 * Math.exp(A.pRe * t) * Math.cos(A.pIm * t + A.Bang))) < 0.003 && Math.abs(v[`yv${i}`] - A.ytab[i]) > 0.003), say: r`\(\omega_dt\) is in radians and \(\angle B\) in degrees: convert one of them before adding.` }],
      hints: [r`Calculator in degrees: the cosine's argument is \(\omega_dt\times\frac{180}{\pi}+\angle B\).`],
      working: (p, A) => {
        // Two lines per time: the three numbers to look up, then y. The C e^{-a3 t} term is dropped once it is below 5e-5.
        const lines = TT.flatMap((t, i) => {
          const th = deg(A.pIm * t) + A.Bang, e3 = Math.exp(-p.a3 * t), eS = Math.exp(A.pRe * t), small = Math.abs(A.rC * e3) < 5e-5;
          const c = Math.cos(th * Math.PI / 180), cT = A.rC * e3;
          return [
            r`<b>\(t=${t}\)</b>: \(e^{${n(A.pRe)}t}=${n(eS, 3)}\), \(\ \cos(${n(th, 4)}^\circ)=${n(c, 3)}\)`,
            small ? r`\(${n(A.rC)}e^{-${n(p.a3)}t}\approx0\)` : r`\(${n(A.rC)}e^{-${n(p.a3)}t}=${n(A.rC)}(${n(e3, 3)})=${n(cT, 3)}\)`,
            r`\(y(${t})=${n(A.rA)}${small ? '' : `+${n(cT, 3)}`}+${n(A.amp2)}(${n(eS, 3)})(${n(c, 3)})=${n(A.ytab[i])}\)`,
          ];
        });
        const iMax = A.ytab.indexOf(Math.max(...A.ytab)), iMin = A.ytab.indexOf(Math.min(...A.ytab));
        return W({
          given: [
            r`\(y(t)=${n(A.rA)}+${n(A.rC)}e^{-${n(p.a3)}t}\)`,
            r`\(\qquad+${n(A.amp2)}e^{${n(A.pRe)}t}\cos(${n(A.pIm)}t${A.Bang < 0 ? '' : '+'}${n(A.Bang)}^\circ)\)`,
          ],
          need: r`\(y\) at \(t=${TT.join(',\\ ')}\) s`,
          formulas: [r`\(\omega_dt\) in degrees \(=${n(A.pIm)}\,t\times\dfrac{180^\circ}{\pi}=${n(deg(A.pIm))}^\circ\times t\)`, r`then add \(\angle B=${n(A.Bang)}^\circ\)`],
          work: lines,
          therefore: r`The largest value in the table is ${n(A.ytab[iMax], 3)} at \(t=${TT[iMax]}\) s, the smallest ${n(A.ytab[iMin], 3)} at \(t=${TT[iMin]}\) s; the output rings about its final value ${n(A.rA, 3)}.`,
        });
      },
      draws: 'Your ten points and the whole y(t) curve are drawn.', pulse: ['time'],
    },
  ],

  plots: [
    {
      id: 'mag', title: 'Bode magnitude (dB): your hand table', h: 260, hover: 'bode-mag',
      legend: [['--b', 'straight lines'], ['--a', 'your points'], ['--c', 'H(jω)']],
      draw(cv, { p, A, done }) {
        const f = frame(cv, FR, [-45, 15], { logx: true, xticks: XT, xfmt: x => String(x), yticks: [-40, -30, -20, -10, 0, 10], xl: 'ω (rad/s)' });
        if (!done('asym')) { note(f, 'The asymptotes come first.'); return f; }
        const ws = logRange(FR[0], FR[1], 300);
        line(f, ws, ws.map(w => asympMag(A.rA, 0, [1], [A.wn, A.wn, p.a3], w)), css('--b'), 1.5, [6, 4]);
        if (done('more')) { const m = freqModel(A.num, A.den); line(f, ws, ws.map(w => bodeAt(m, w)[0]), css('--c'), 2); }
        for (const w of WS) if (done(`w${KEY(w)}`)) { mark(f, w, A[`db${KEY(w)}`], 'dot', css('--a'), 5); const [dx, dy, al] = w === 0.8 ? [-8, -6, 'right'] : [7, -6, 'left']; text(f, w, A[`db${KEY(w)}`], nt(A[`db${KEY(w)}`], 3), css('--a'), dx, dy, al); }
        if (done('more')) EXTRA.forEach(w => { const k = String(w).replace('.', ''); mark(f, w, A[`db${k}`], 'dot', css('--a'), 5); });
        return f;
      },
    },
    {
      id: 'ph', title: 'Bode phase (deg): your hand table', h: 240, hover: 'bode-ph',
      draw(cv, { A, done }) {
        const f = frame(cv, FR, [-180, 30], { logx: true, xticks: XT, xfmt: x => String(x), yticks: [-180, -135, -90, -45, 0], xl: 'ω (rad/s)' });
        if (!WS.some(w => done(`w${KEY(w)}`))) { note(f, 'Each frequency you work out adds a point.'); return f; }
        if (done('more')) { const m = freqModel(A.num, A.den), ws = logRange(FR[0], FR[1], 300); line(f, ws, ws.map(w => bodeAt(m, w)[1]), css('--c'), 2); }
        for (const w of WS) if (done(`w${KEY(w)}`)) { mark(f, w, A[`ph${KEY(w)}`], 'dot', css('--a'), 5); const [dx, dy, al] = w === 0.8 ? [-8, 16, 'right'] : w === 1.2 ? [-8, 14, 'right'] : w === 2 ? [4, 18, 'left'] : [8, 4, 'left']; text(f, w, A[`ph${KEY(w)}`], `${nt(A[`ph${KEY(w)}`], 3)}°`, css('--a'), dx, dy, al); }
        if (done('more')) EXTRA.forEach(w => { const k = String(w).replace('.', ''); mark(f, w, A[`ph${k}`], 'dot', css('--a'), 5); });
        return f;
      },
    },
    {
      id: 'sin', title: '(c) e(t) = sin t and the steady-state y(t)', h: 190, hover: 'time',
      legend: [['--axis', 'e(t)'], ['--a', 'y(t), steady state']],
      draw(cv, { A, done }) {
        const T = 6 * Math.PI, ts = range(0, T, 400), ser = [{ y: ts.map(t => Math.sin(t)), col: css('--axis'), w: 1.5, dash: [5, 4] }];
        if (done('sin')) ser.push({ y: ts.map(t => A.ssAmp * Math.sin(t + A.ssPh * Math.PI / 180)), col: css('--a') });
        const top = (done('sin') ? Math.max(1, A.ssAmp) : 1) * 1.15;
        const f = timePlot(cv, ts, ser, { lo: -top, hi: top, clamp: [-50, 50] });
        if (!done('sin')) note(f, 'The output appears with part (c).');
        return f;
      },
    },
    {
      id: 'sp', title: '(d) s-plane: poles and zero of Y(s), vectors to p', h: 300, measure: true, hover: 's',
      legend: [['--a', 'poles'], ['--c', 'zero'], ['--d', 'vectors to p']],
      snaps: ({ A, done }) => (done('poles') ? [[A.pRe, A.pIm], [A.pRe, -A.pIm]] : []),
      draw(cv, { p, A, done }) {
        const f = frame(cv, [-p.a3 - 0.6, 0.7], [-1.45, 1.45], { xl: 'σ', equal: true, maxH: 420 });
        mark(f, -1, 0, 'o', css('--c'), 6); mark(f, 0, 0, 'x', css('--a'), 6); mark(f, -p.a3, 0, 'x', css('--a'), 6);
        if (!done('poles')) { text(f, -1, 0, 'zero', css('--c'), -12, 20); return f; }
        mark(f, A.pRe, A.pIm, 'x', css('--a'), 6); mark(f, A.pRe, -A.pIm, 'x', css('--a'), 6);
        text(f, A.pRe, A.pIm, 'p', css('--a'), 8, -6); text(f, A.pRe, -A.pIm, 'p̄', css('--a'), 8, 14);
        const tails = [[-1, 0], [0, 0], [A.pRe, -A.pIm], [-p.a3, 0]];
        if (done('len')) {
          tails.forEach((t, i) => {
            arrow(f, t[0], t[1], A.pRe, A.pIm, css('--d'), 1.5);
            const mx = (t[0] + A.pRe) / 2, my = i === 2 ? -0.45 * A.pIm : (t[1] + A.pIm) / 2;   // the p-bar vector is labelled below the axis
            text(f, mx, my, nt(A.L[i], 3), css('--d'), i === 2 ? 6 : i === 1 ? 4 : -34, i === 3 ? -4 : 4);
          });
        }
        if (done('ang')) tails.forEach((t, i) => { angleArc(f, t[0], t[1], 0, A.Ang[i], css('--d'), 16 + 4 * i); text(f, t[0], t[1], `${nt(A.Ang[i], 3)}°`, css('--d'), i === 2 ? 14 : 10, i === 2 ? -22 : 16 + 6 * (i % 2)); });
        if (done('rB')) text(f, A.pRe, A.pIm, `B = ${nt(A.Bmag, 3)} ∠ ${nt(A.Bang, 4)}°`, css('--a'), 10, 14);
        return f;
      },
    },
    {
      id: 'time', title: '(d) Unit step response y(t)', h: 240, hover: 'time',
      legend: [['--axis', 'final value A'], ['--b', 'envelope'], ['--a', 'your table'], ['--c', 'y(t)']],
      draw(cv, { p, A, done }) {
        const T = Math.max(20, Math.min(40, 4 / -A.pRe)), ts = range(0, T, 600), ser = [];
        if (done('yt')) {
          ser.push({ y: ts.map(() => A.rA), col: css('--axis'), w: 1, dash: [4, 4] });
          ser.push({ y: ts.map(t => A.rA + A.amp2 * Math.exp(A.pRe * t)), col: css('--b'), w: 1.2, dash: [3, 3] });
          ser.push({ y: ts.map(t => A.rA - A.amp2 * Math.exp(A.pRe * t)), col: css('--b'), w: 1.2, dash: [3, 3] });
        }
        if (done('table')) ser.push({ y: ts.map(A.y), col: css('--c'), w: 2 });
        const f = timePlot(cv, ts, ser, { lo: done('yt') ? A.rA - A.amp2 : 0, hi: done('yt') ? A.rA + A.amp2 : 0.8, clamp: [-2, 3] });
        if (!done('yt')) { note(f, 'y(t) is built from the residues.'); return f; }
        if (done('table')) TT.forEach((t, i) => mark(f, t, A.ytab[i], 'dot', css('--a'), 5));
        return f;
      },
    },
  ],

  remember: [
    r`Bode by hand: write each factor at \(s=j\omega\) as \(a+jb\); \(|H|\) is top lengths over bottom lengths, \(\angle H\) is top angles minus bottom angles; dB \(=20\log_{10}|H|\).`,
    r`A lightly damped quadratic peaks near \(\omega_n\) and swings its phase through \(-180^\circ\) in a band about \(2\zeta\omega_n\) wide: compute extra points there.`,
    r`Sine in: \(y_{ss}=|H(j\omega)|\sin(\omega t+\angle H(j\omega))\).`,
    r`Graphical residue (notes p.8): \(|c_i|=\prod|\text{zero vectors}|/\prod|\text{pole vectors}|\), \(\angle c_i=\sum\angle\text{zeros}-\sum\angle\text{poles}\), vectors drawn to \(p_i\).`,
    r`A complex pair gives \(2|B|e^{\sigma t}\cos(\omega_dt+\angle B)\) (notes p.6). Check: the residues of \(H(s)/s\) add to \(y(0)\), and \(A=H(0)\).`,
  ],
};
