// A3 Q1 (Ogata B-5-26): open loop from a unity-feedback closed loop, then the unit-ramp error two ways.
import {
  F, W, n, nt, pick, sim, range,
  frame, line, text, note, css, timePlot,
} from '../../../playground/kit.js';

const r = String.raw;
const Ttex = r`\dfrac{Ks+b}{s^2+as+b}`;

function solve(p) {
  const aK = p.a - p.K;
  return { type: 1, aK, Kv: p.b / aK, ess: aK / p.b };
}

const tEnd = p => Math.min(16, Math.max(4, 10 / (p.a / 2)));

export default {
  id: 'a3q1',
  title: 'Open loop from closed loop; ramp error',
  source: 'Assignment 3, Q1 (Ogata B-5-26)',
  tagline: 'Undo the feedback to find G(s), then get the ramp error from the error constant and again from the closed loop.',
  params: {
    pdf: { a: 4, b: 8, K: 2 },
    remix: rng => {
      const a = pick(rng, [3, 4, 5, 6, 8]);
      return { a, b: pick(rng, [4, 5, 8, 10, 16, 20]), K: pick(rng, [1, 2, 3, 4, 5, 6, 7].filter(k => k < a)) };
    },
  },
  // The assignment's answers are symbolic (the tile steps). These numbers check the example the problem states.
  key: { type: 1, Kv: 4, ess: 0.25 },
  solve,

  problem: p => r`<p>A unity-feedback control system has the closed-loop transfer function</p>
    \[\frac{C(s)}{R(s)}=${Ttex}\]
    <p>Determine the open-loop transfer function \(G(s)\). Show that the steady-state error in the unit-ramp response is</p>
    \[e_{ss}=\frac{1}{K_v}=\frac{a-K}{b}\]
    <p>Check with \(a=${p.a}\), \(b=${p.b}\), \(K=${p.K}\).</p>`,

  intro: r`Sometimes all you have is the closed-loop transfer function: a measured response, or a spec sheet. The error constants (\(K_p\), \(K_v\), \(K_a\)) are read off the <b>open</b> loop, so the first job is to undo the feedback.
    This system has a closed-loop zero at \(s=-b/K\), and that zero changes the ramp error: the answer \((a-K)/b\) shows that a zero can be used to make a loop track a ramp more closely, without touching its poles.`,
  insights: {
    oneMinusT: r`With unity feedback the closed loop fixes the open loop completely: \(G=T/(1-T)\). The \(+b\) on top cancels the \(+b\) underneath, which is what leaves a bare \(s\).`,
    G: (p, A) => r`\(G(s)=\dfrac{Ks+b}{s(s+a-K)}\) has a pole at the origin: an integrator, as long as \(a\neq K\). With the example numbers, \(G(s)=\dfrac{${p.K}s+${p.b}}{s(s+${A.aK})}\).`,
    type: r`Type 1: zero error for a step, a constant lag for a ramp, no hope for a parabola. Before computing anything you know \(K_v\) is finite and non-zero.`,
    Kv: r`\(K_v=b/(a-K)\): \(b\) (the closed-loop \(\omega_n^2\)) raises it, the damping term \(a\) lowers it, and the zero's \(K\) raises it again.`,
    ess: (p, A) => r`\(e_{ss}=(a-K)/b\). Raising \(K\) toward \(a\) shrinks the ramp lag without moving the closed-loop poles (they depend only on \(a\) and \(b\)). At \(K=a\) the open loop becomes \(\dfrac{Ks+b}{s^2}\): type 2, zero ramp error.`,
    check: r`The same answer straight from the closed loop, with no error constant: \(E=R(1-T)\) and the final value theorem. The \(K_v\) table is a shortcut for exactly this calculation, and it only holds for unity feedback.`,
    num: (p, A) => r`With \(a=${p.a}\), \(b=${p.b}\), \(K=${p.K}\): \(K_v=${n(A.Kv)}\ \text{s}^{-1}\), so a unit ramp is followed ${n(A.ess)} behind. Drag \(K\) to \(${p.a}\) to see the lag vanish.`,
  },

  steps: [
    {
      id: 'oneMinusT', title: '(a) Undo the feedback',
      do: r`Unity feedback: solve \(\dfrac{C}{R}=\dfrac{G}{1+G}\) for \(G\), with \(\dfrac{C}{R}\) as given, over one denominator.`,
      formula: { name: 'Unity feedback solved for G', tex: r`G=\dfrac{T}{[[1-T]]}`, wrong: ['1+T', 'T-1', '1+G'] },
      derivation: r`<p class="lbl">\(T=G/(1+G)\), cross-multiply</p>\[T+TG=G\ \Rightarrow\ T=G(1-T)\ \Rightarrow\ G=\frac{T}{1-T}\]
        <p class="lbl">with \(T=N/D\)</p>\[G=\frac{N/D}{1-N/D}=\frac{N}{D-N}\]`,
      build: { tex: r`G(s)=\dfrac{Ks+b}{s^2+as+b-[[(Ks+b)]]}`, wrong: ['(Ks-b)', 'Ks', 'b', '(s^2+as+b)'] },
      hints: [r`\(G=\dfrac{T}{1-T}\). With \(T=N/D\), multiply top and bottom by \(D\).`, r`\(G=\dfrac{N}{D-N}\).`],
      working: () => W({
        given: r`\(T(s)=\dfrac{C}{R}=${Ttex}\), unity feedback`,
        need: r`\(G(s)\) over one denominator`,
        formulas: [r`unity feedback: \(T=\dfrac{G}{1+G}\)`, r`solved for \(G\): \(G=\dfrac{T}{1-T}\)`],
        work: [
          r`\(T(1+G)=G\ \Rightarrow\ T=G-TG=G(1-T)\)`,
          r`\(G=\dfrac{T}{1-T}\)`,
          r`with \(T=\dfrac{N}{D}\): \(G=\dfrac{N/D}{1-N/D}\); multiply top and bottom by \(D\)`,
          r`\(G=\dfrac{N}{D-N}=\dfrac{Ks+b}{s^2+as+b-(Ks+b)}\)`,
        ],
        therefore: r`\(G(s)=\dfrac{Ks+b}{s^2+as+b-(Ks+b)}\).`,
      }),
    },
    {
      id: 'G', title: '(a) Open-loop transfer function',
      do: r`Simplify the denominator of \(G(s)\) and factor it.`,
      formula: { name: 'Open loop from closed loop', tex: r`G=\dfrac{N}{[[D-N]]}`, wrong: ['D+N', 'N-D', 'D'] },
      build: { tex: r`G(s)=\dfrac{Ks+b}{s\,\big(s+[[a-K]]\big)}`, wrong: ['a+K', 'K-a', 'b', 'a'] },
      hints: [r`\(s^2+as+b-Ks-b\): the \(b\) terms cancel.`, r`Take out the common factor \(s\).`],
      working: () => W({
        given: r`\(G(s)=\dfrac{Ks+b}{s^2+as+b-(Ks+b)}\)`,
        need: r`\(G(s)\) with a factored denominator`,
        formulas: r`\(G=\dfrac{N}{D-N}\)`,
        work: [
          r`open the bracket: \(s^2+as+b-Ks-b\)`,
          r`\(b-b=0\): \(s^2+as-Ks\)`,
          r`collect \(s\): \(s^2+(a-K)s\)`,
          r`factor out \(s\): \(s\,\big(s+a-K\big)\)`,
        ],
        therefore: r`\(G(s)=\dfrac{Ks+b}{s\,(s+a-K)}\).`,
      }),
      draws: 'The example loop follows a unit ramp.', pulse: ['ramp'],
    },
    {
      id: 'type', title: 'System type',
      do: r`What is the system type of \(G(s)=\dfrac{Ks+b}{s(s+a-K)}\) (take \(a\neq K\))?`,
      formula: { name: 'System type', tex: r`\text{type}=\text{number of }[[\text{open-loop}]]\text{ poles at }[[s=0]]`, wrong: [r`\text{closed-loop}`, 's=-1', r`\text{zeros}`] },
      fields: [F('type', 'type', (p, A) => A.type, { tol: { abs: 0.01, rel: 0 } })],
      mistakes: [{ when: v => v.type === 2, say: r`That is the order (two poles in all). The type counts only the poles at \(s=0\); \(s+a-K\) is not zero at \(s=0\) when \(a\neq K\).` }],
      hints: [r`Count the bare factors of \(s\) in the denominator.`],
      working: () => W({
        given: r`\(G(s)=\dfrac{Ks+b}{s(s+a-K)}\), \(a\neq K\)`,
        need: r`the system type`,
        formulas: r`type = number of open-loop poles at \(s=0\)`,
        work: [
          r`poles: \(s=0\) and \(s=-(a-K)\)`,
          r`\(-(a-K)\neq0\) since \(a\neq K\): one pole at the origin`,
        ],
        therefore: r`The system is <b>type 1</b>.`,
      }),
    },
    {
      id: 'Kv', title: 'Velocity error constant',
      do: r`Find \(K_v\) in terms of \(a\), \(b\) and \(K\).`,
      formula: { name: 'Velocity error constant', tex: r`K_v=\lim_{s\to0}[[s]]\,G(s)`, wrong: ['s^2', '1', r`\dfrac{1}{s}`] },
      build: { tex: r`K_v=\lim_{s\to0}s\,G(s)=\dfrac{[[b]]}{[[a-K]]}`, wrong: ['K', 'a', 'a+K', 'Ks+b'] },
      hints: [r`The \(s\) in front cancels the bare \(s\) in the denominator.`, r`Then put \(s=0\) in \(\dfrac{Ks+b}{s+a-K}\).`],
      working: () => W({
        given: r`\(G(s)=\dfrac{Ks+b}{s(s+a-K)}\)`,
        need: r`\(K_v\)`,
        formulas: r`\(K_v=\lim_{s\to0}s\,G(s)\)`,
        work: [
          r`\(s\,G(s)=\dfrac{s\,(Ks+b)}{s\,(s+a-K)}=\dfrac{Ks+b}{s+a-K}\)`,
          r`at \(s=0\): \(\dfrac{K\cdot0+b}{0+a-K}=\dfrac{b}{a-K}\)`,
        ],
        therefore: r`\(K_v=\dfrac{b}{a-K}\).`,
      }),
    },
    {
      id: 'ess', title: 'Unit-ramp error from Kv',
      do: r`Find the steady-state error for a unit ramp.`,
      formula: { name: 'Ramp error', tex: r`e_{ss}=\dfrac{R}{[[K_v]]}`, wrong: ['1+K_v', 'K_p', 'K_a'] },
      build: { tex: r`e_{ss}=\dfrac{1}{K_v}=\dfrac{[[a-K]]}{[[b]]}`, wrong: ['a+K', 'K', 'b-K', '1+b'] },
      hints: [r`Unit ramp: \(R=1\). Flip \(K_v\).`],
      working: () => W({
        given: r`\(K_v=\dfrac{b}{a-K}\), unit ramp \(r(t)=t\), so \(R=1\)`,
        need: r`\(e_{ss}\)`,
        formulas: r`\(e_{ss}=\dfrac{R}{K_v}\) (unity feedback, type 1)`,
        work: r`\(e_{ss}=\dfrac{1}{b/(a-K)}=\dfrac{a-K}{b}\)`,
        therefore: r`\(e_{ss}=\dfrac{1}{K_v}=\dfrac{a-K}{b}\), as the question states.`,
      }),
    },
    {
      id: 'check', title: 'Check from the closed loop',
      do: r`Without \(K_v\): write \(E(s)=R(s)-C(s)\) for \(R=1/s^2\) using \(\dfrac{C}{R}\) directly.`,
      formula: [
        { name: 'Error from the closed loop', tex: r`E(s)=R(s)\,\big([[1-T(s)]]\big)`, wrong: [r`\dfrac{1}{1+T(s)}`, 'T(s)', '1+T(s)'] },
        { name: 'Final value theorem', tex: r`e_{ss}=\lim_{s\to[[0]]}[[s]]\,E(s)`, wrong: [r`\infty`, '1', 's^2'] },
      ],
      build: { tex: r`E(s)=\dfrac{1}{s^2}\cdot\dfrac{s\,\big(s+[[a-K]]\big)}{s^2+as+b}`, wrong: ['a+K', 'b', 'K', 'a'] },
      derivation: r`<p class="lbl">final value theorem on this \(E(s)\)</p>
        \[e_{ss}=\lim_{s\to0}s\cdot\frac{1}{s^2}\cdot\frac{s\,(s+a-K)}{s^2+as+b}=\lim_{s\to0}\frac{s+a-K}{s^2+as+b}=\frac{a-K}{b}\]
        <p>Valid because the closed-loop poles (roots of \(s^2+as+b\)) are in the left half plane for \(a,b>0\).</p>`,
      hints: [r`\(1-T=\dfrac{(s^2+as+b)-(Ks+b)}{s^2+as+b}\).`, r`The top is the same \(s(s+a-K)\) you found for \(G\).`],
      working: () => W({
        given: r`\(T=${Ttex}\), \(R(s)=\dfrac{1}{s^2}\)`,
        need: r`\(E(s)\), then \(e_{ss}\)`,
        formulas: [r`\(E=R-C=R\,(1-T)\)`, r`final value theorem: \(e_{ss}=\lim_{s\to0}s\,E(s)\)`],
        work: [
          r`\(1-T=\dfrac{s^2+as+b-(Ks+b)}{s^2+as+b}\)`,
          r`\(1-T=\dfrac{s\,(s+a-K)}{s^2+as+b}\)`,
          r`\(E(s)=\dfrac{1}{s^2}\cdot\dfrac{s\,(s+a-K)}{s^2+as+b}\)`,
          r`\(s\,E(s)=\dfrac{s\cdot s\,(s+a-K)}{s^2\,(s^2+as+b)}=\dfrac{s+a-K}{s^2+as+b}\)`,
          r`at \(s=0\): \(\dfrac{0+a-K}{0+0+b}=\dfrac{a-K}{b}\)`,
        ],
        therefore: r`\(e_{ss}=\dfrac{a-K}{b}\) again: the closed loop agrees with \(1/K_v\).`,
      }),
    },
    {
      id: 'num', title: 'Put the example numbers in',
      do: p => r`With \(a=${p.a}\), \(b=${p.b}\), \(K=${p.K}\), find \(K_v\) and the unit-ramp \(e_{ss}\).`,
      formula: { name: 'Unit-ramp error of this loop', tex: r`e_{ss}=\dfrac{[[a-K]]}{b}`, wrong: ['a+K', 'K-a', 'a'] },
      fields: [F('Kv', r`\(K_v\)`, (p, A) => A.Kv, { unit: 's⁻¹' }), F('ess', r`\(e_{ss}\)`, (p, A) => A.ess)],
      mistakes: [
        { when: (v, p) => Math.abs(v.ess - (p.a + p.K) / p.b) < 1e-3, say: r`It is \(a-K\) on top: the zero's \(K\) reduces the lag.` },
        { when: (v, p) => Math.abs(v.Kv - p.b / p.a) < 1e-3, say: r`The denominator of \(G\) is \(s(s+a-K)\), not \(s(s+a)\).` },
      ],
      hints: [p => r`\(K_v=\dfrac{${p.b}}{${p.a}-${p.K}}\).`],
      working: (p, A) => W({
        given: r`\(a=${p.a}\), \(b=${p.b}\), \(K=${p.K}\)`,
        need: r`\(K_v\) and \(e_{ss}\)`,
        formulas: r`\(K_v=\dfrac{b}{a-K}\), \(\ e_{ss}=\dfrac{a-K}{b}\)`,
        work: [
          r`\(G(s)=\dfrac{${p.K}s+${p.b}}{s(s+${p.a}-${p.K})}=\dfrac{${p.K}s+${p.b}}{s(s+${A.aK})}\)`,
          r`\(K_v=\dfrac{${p.b}}{${p.a}-${p.K}}=\dfrac{${p.b}}{${A.aK}}=${n(A.Kv)}\)`,
          r`\(e_{ss}=\dfrac{${A.aK}}{${p.b}}=${n(A.ess)}\)`,
          r`check: \(1/K_v=1/${n(A.Kv)}=${n(1 / A.Kv)}\)`,
        ],
        therefore: r`\(K_v=${n(A.Kv)}\ \text{s}^{-1}\) and \(e_{ss}=${n(A.ess)}\) for a unit ramp.`,
      }),
      draws: 'The ramp error is measured on the plots.', pulse: ['ramp', 'err'],
    },
  ],

  plots: [
    {
      id: 'ramp', title: 'Unit ramp r(t) = t and the output c(t), example numbers', h: 230,
      legend: [['--axis', 'r(t)'], ['--a', 'c(t)'], ['--b', 'e_ss']],
      draw(cv, { p, v, done, fin }) {
        const K = fin ? v.K : p.K, T = tEnd(p), ts = range(0, T, 300);
        const series = [{ x: ts, y: ts, col: css('--axis'), w: 1.5, dash: [5, 4] }];
        if (done('G')) { const s = sim([K, p.b], [1, p.a, p.b], t => t, T, 1500); series.push({ x: s.T, y: s.Y, col: css('--a') }); }
        const f = timePlot(cv, ts, series, { hi: T, clamp: [-1, 1e4] });
        if (!done('G')) { note(f, 'Find G(s) to see the example loop follow the ramp.'); return f; }
        if (done('num')) {
          const e = (p.a - K) / p.b, t0 = T * 0.86;
          line(f, [t0, t0], [t0 - e, t0], css('--b'), 3);
          text(f, t0, t0 - e / 2, `e_ss = ${nt(e, 3)}`, css('--b'), -8, 4, 'right');
        }
        return f;
      },
    },
    {
      id: 'err', title: 'Error e(t) = r(t) − c(t) for the unit ramp', h: 200,
      legend: [['--a', 'e(t)'], ['--axis', '(a − K)/b']],
      draw(cv, { p, v, done, fin }) {
        const K = fin ? v.K : p.K, T = tEnd(p);
        if (!done('num')) { const f = frame(cv, [0, T], [0, 1], { xl: 't (s)', yl: 'e(t)' }); note(f, 'Appears with the example numbers.'); return f; }
        const s = sim([1, p.a - K, 0], [1, p.a, p.b], t => t, T, 1500), e = (p.a - K) / p.b;
        const f = timePlot(cv, s.T, [{ y: s.T.map(() => e), col: css('--axis'), w: 1, dash: [4, 4] }, { y: s.Y, col: css('--a') }], { lo: Math.min(0, e), hi: Math.max(0.05, e), clamp: [-2, 4], yl: 'e(t)' });
        text(f, T, e, `(a − K)/b = ${nt(e, 3)}`, css('--muted'), -6, -6, 'right');
        return f;
      },
    },
  ],

  controls: [
    { id: 'K', label: r`zero gain \(K\)`, min: 0, max: p => p.a, step: p => p.a / 100, init: p => p.K },
  ],
  readout: ({ p, v, fin }) => (fin ? `K = ${nt(v.K, 3)}: Kv = ${p.a - v.K > 1e-9 ? nt(p.b / (p.a - v.K), 3) : '∞'},  e_ss = (${p.a} − ${nt(v.K, 3)})/${p.b} = ${nt((p.a - v.K) / p.b, 3)}\nclosed-loop poles unchanged: roots of s² + ${p.a}s + ${p.b}` : 'The K slider unlocks at the end.'),
  controlsNote: 'K only moves the closed-loop zero, not the poles. Raising it toward a shrinks the ramp error; at K = a the open loop gains a second integrator and the error is zero.',

  remember: [
    r`Unity feedback: \(T=\dfrac{G}{1+G}\iff G=\dfrac{T}{1-T}=\dfrac{N}{D-N}\).`,
    r`Ramp error of a type 1 unity loop: \(e_{ss}=R/K_v\), \(K_v=\lim_{s\to0}sG(s)\).`,
    r`Straight from the closed loop: \(E=R(1-T)\) and \(e_{ss}=\lim_{s\to0}sE(s)\). Works for any loop; the \(K_v\) table needs unity feedback.`,
    r`For \(\dfrac{Ks+b}{s^2+as+b}\): \(e_{ss}=\dfrac{a-K}{b}\). The closed-loop zero reduces the ramp lag without moving the poles.`,
  ],
};
