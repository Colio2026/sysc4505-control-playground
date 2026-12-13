// A3 Q2: a feedforward block (ki s + 1) in front of a type 1 loop removes the ramp error. E = R - C, final value theorem.
import {
  F, W, n, nt, dg, pick, sim, range,
  frame, line, text, note, css, timePlot,
} from '../../../playground/kit.js';

const r = String.raw;
const den = p => [p.Tc, 1, p.K];                       // T s^2 + s + K
const tEnd = p => Math.min(12, Math.max(3, 16 * p.Tc));

function solve(p) {
  return { den: den(p), ess0: p.a / p.K, ki: 1 / p.K };
}

export default {
  id: 'a3q2',
  title: 'Zero ramp error with a feedforward',
  source: 'Assignment 3, Q2',
  tagline: 'A block outside the loop cannot move the poles, but it can make the output keep pace with a ramp exactly.',
  params: {
    pdf: { K: 4, Tc: 0.25, a: 2 },
    remix: rng => ({ K: pick(rng, [2, 4, 5, 8, 10]), Tc: pick(rng, [0.1, 0.2, 0.25, 0.5]), a: pick(rng, [1, 2, 3, 5]) }),
  },
  // The assignment's answer is symbolic (the tile steps). These numbers check the example the problem states.
  key: { ess0: 0.5, ki: 0.25 },
  solve,

  problem: p => dg.loop({ input: 'r(t)', output: 'c(t)', pre: 'kᵢs + 1', blocks: [{ n: 'K', d: 's(Ts + 1)' }] })
    + r`<p>The input is a ramp, \(r(t)=at\), where \(a\) is an arbitrary constant. Show that by properly adjusting the value of \(k_i\)
    the steady-state error in the response to ramp inputs can be made zero. The error is \(e(t)=r(t)-c(t)\).</p>
    <p>Check with \(K=${p.K}\), \(T=${n(p.Tc)}\), \(a=${p.a}\).</p>`,

  intro: r`The loop \(K/(s(Ts+1))\) is type 1, so it follows a ramp with a constant lag \(a/K\). Raising \(K\) shrinks the lag but costs damping.
    Here the fix sits <i>outside</i> the loop: the block \(k_is+1\) adds a term proportional to the input's slope, exactly the extra push the loop needs to keep up.
    Because the block is outside the loop, the closed-loop poles (stability, damping, settling) do not change at all. The catch: the error is now \(r-c\) with \(r\) taken before the block, so the \(K_v\) table no longer applies and the final value theorem has to be used directly.`,
  insights: {
    T: r`The denominator \(Ts^2+s+K\) has no \(k_i\) in it: the feedforward block moves only the zero (at \(s=-1/k_i\)), never the poles. Stability and damping are the plain loop's.`,
    oneMinusT: r`The factor \(s\) on top comes from the integrator: it is why a step is followed with no error at all, whatever \(k_i\) is. What is left over, \(Ts+1-Kk_i\), decides the ramp.`,
    ess: r`\(e_{ss}=a\,(1-Kk_i)/K\). With \(k_i=0\) this is the usual type 1 lag \(a/K_v\) with \(K_v=K\). Every bit of \(k_i\) removes a share of it.`,
    kiSym: r`\(k_i=1/K\) makes the top zero: <b>zero ramp error for any slope \(a\)</b>, because the condition does not contain \(a\). It does depend on knowing \(K\) exactly: if the plant gain drifts, a small lag comes back. Feedforward fixes tracking of a known command; feedback still handles disturbances.`,
    num: (p, A) => r`With \(K=${p.K}\): the plain loop lags ${n(A.ess0)} behind the ramp \(${p.a}t\), and \(k_i=${n(A.ki)}\) s removes the lag completely. Too much \(k_i\) makes the output run ahead of the ramp (try the slider).`,
  },

  steps: [
    {
      id: 'T', title: 'Closed loop with the block in front',
      do: r`Find \(C(s)/R(s)\) and clear the fractions.`,
      formula: { name: 'Block in front of a unity loop', tex: r`\dfrac{C}{R}=(k_is+1)\cdot\dfrac{[[G]]}{1+G}`, wrong: ['k_i', '1-G', 'H'] },
      build: { tex: r`\dfrac{C}{R}=\dfrac{K\,(k_is+1)}{[[Ts^2+s+K]]}`, wrong: ['Ts^2+s', 's(Ts+1)', 'Ts^2+K', 'Ts^2+s+1'] },
      derivation: r`<p class="lbl">blocks in series multiply; the unity loop is \(G/(1+G)=N/(D+N)\)</p>
        \[\frac{G}{1+G}=\frac{K}{s(Ts+1)+K}=\frac{K}{Ts^2+s+K}\]`,
      hints: [r`\(\dfrac{G}{1+G}=\dfrac{N}{D+N}\) with \(N=K\) and \(D=s(Ts+1)\).`, r`Expand \(s(Ts+1)+K\).`],
      working: () => W({
        given: r`prefilter \(k_is+1\), \(G=\dfrac{K}{s(Ts+1)}\), unity feedback`,
        need: r`\(C(s)/R(s)\)`,
        formulas: [r`series: multiply`, r`unity loop: \(\dfrac{G}{1+G}=\dfrac{N}{D+N}\)`],
        work: [
          r`\(N=K\), \(D=s(Ts+1)=Ts^2+s\)`,
          r`\(D+N=Ts^2+s+K\)`,
          r`\(\dfrac{G}{1+G}=\dfrac{K}{Ts^2+s+K}\)`,
          r`\(\dfrac{C}{R}=(k_is+1)\cdot\dfrac{K}{Ts^2+s+K}\)`,
        ],
        therefore: r`\(\dfrac{C}{R}=\dfrac{K\,(k_is+1)}{Ts^2+s+K}\).`,
      }),
      draws: 'The plain loop (kᵢ = 0) is drawn against the ramp.', pulse: ['ramp'],
    },
    {
      id: 'oneMinusT', title: 'Error transfer function',
      do: r`The error is \(E=R-C\). Write \(E(s)/R(s)\) over the same denominator and factor the top.`,
      formula: { name: 'Error when a block sits outside the loop', tex: r`E(s)=R(s)\,\big([[1-T(s)]]\big)`, wrong: [r`\dfrac{1}{1+T(s)}`, 'T(s)', '1+T(s)'] },
      build: { tex: r`\dfrac{E}{R}=1-T=\dfrac{s\,\big(Ts+[[1-Kk_i]]\big)}{Ts^2+s+K}`, wrong: ['1+Kk_i', 'Kk_i', 'K-k_i', '1-k_i'] },
      hints: [r`\(1-T=\dfrac{(Ts^2+s+K)-K(k_is+1)}{Ts^2+s+K}\).`, r`The \(K\) terms cancel; take out \(s\).`],
      working: () => W({
        given: r`\(T=\dfrac{K(k_is+1)}{Ts^2+s+K}\)`,
        need: r`\(E/R\) with a factored numerator`,
        formulas: r`\(E=R-C=R\,(1-T)\)`,
        work: [
          r`\(1-T=\dfrac{Ts^2+s+K-K(k_is+1)}{Ts^2+s+K}\)`,
          r`expand: \(K(k_is+1)=Kk_is+K\)`,
          r`top: \(Ts^2+s+K-Kk_is-K=Ts^2+s-Kk_is\)`,
          r`factor out \(s\): \(s\,(Ts+1-Kk_i)\)`,
        ],
        therefore: r`\(\dfrac{E}{R}=\dfrac{s\,(Ts+1-Kk_i)}{Ts^2+s+K}\).`,
      }),
    },
    {
      id: 'ess', title: 'Ramp error with the final value theorem',
      do: r`For \(r(t)=at\), find \(e_{ss}\) in terms of \(a\), \(K\) and \(k_i\).`,
      formula: [
        { name: 'Laplace of a ramp', tex: r`\mathcal{L}\{at\}=\dfrac{a}{[[s^2]]}`, wrong: ['s', 's^3', '1'] },
        { name: 'Final value theorem', tex: r`e_{ss}=\lim_{s\to[[0]]}[[s]]\,E(s)`, wrong: [r`\infty`, '1', 's^2'] },
      ],
      build: { tex: r`e_{ss}=a\,\dfrac{[[1-Kk_i]]}{[[K]]}`, wrong: ['1+Kk_i', 'T', 'k_i', 'a'] },
      derivation: r`<p>The final value theorem needs every pole of \(sE(s)\) in the left half plane: after the cancellations they are the roots of \(Ts^2+s+K\), which are in the left half plane for \(T,K>0\).</p>`,
      hints: [r`\(E(s)=\dfrac{a}{s^2}\cdot\dfrac{s\,(Ts+1-Kk_i)}{Ts^2+s+K}\). Multiply by \(s\): every \(s\) cancels.`, r`Put \(s=0\) in \(\dfrac{a\,(Ts+1-Kk_i)}{Ts^2+s+K}\).`],
      working: () => W({
        given: r`\(\dfrac{E}{R}=\dfrac{s\,(Ts+1-Kk_i)}{Ts^2+s+K}\), \(r(t)=at\)`,
        need: r`\(e_{ss}\)`,
        formulas: [r`\(R(s)=\mathcal{L}\{at\}=\dfrac{a}{s^2}\)`, r`final value theorem: \(e_{ss}=\lim_{s\to0}s\,E(s)\)`],
        work: [
          r`\(E(s)=\dfrac{a}{s^2}\cdot\dfrac{s\,(Ts+1-Kk_i)}{Ts^2+s+K}\)`,
          r`\(s\,E(s)=\dfrac{s\cdot a\cdot s\,(Ts+1-Kk_i)}{s^2\,(Ts^2+s+K)}\)`,
          r`cancel \(s^2\): \(s\,E(s)=\dfrac{a\,(Ts+1-Kk_i)}{Ts^2+s+K}\)`,
          r`at \(s=0\): \(\dfrac{a\,(0+1-Kk_i)}{0+0+K}\)`,
        ],
        therefore: r`\(e_{ss}=a\,\dfrac{1-Kk_i}{K}\).`,
      }),
    },
    {
      id: 'kiSym', title: 'Choose kᵢ for zero error',
      do: r`What value of \(k_i\) makes \(e_{ss}=0\) for every slope \(a\)?`,
      formula: { name: 'Zero error', tex: r`e_{ss}=0\iff[[1-Kk_i]]=0`, wrong: ['a', 'K', '1+Kk_i'] },
      build: { tex: r`k_i=\dfrac{1}{[[K]]}`, wrong: ['T', 'a', 'K^2', 'KT'] },
      hints: [r`\(a\) and \(K\) are not zero, so the numerator \(1-Kk_i\) has to be.`],
      working: () => W({
        given: r`\(e_{ss}=a\,\dfrac{1-Kk_i}{K}\), \(a\neq0\), \(K\neq0\)`,
        need: r`\(k_i\) with \(e_{ss}=0\)`,
        formulas: r`a fraction is zero only when its numerator is zero`,
        work: [
          r`\(a\,(1-Kk_i)=0\) with \(a\neq0\): \(1-Kk_i=0\)`,
          r`\(Kk_i=1\)`,
          r`\(k_i=\dfrac{1}{K}\)`,
        ],
        therefore: r`\(k_i=1/K\) makes the ramp error zero for any \(a\): the claim is shown.`,
      }),
    },
    {
      id: 'num', title: 'Put the example numbers in',
      do: p => r`With \(K=${p.K}\), \(T=${n(p.Tc)}\) and \(r(t)=${p.a}t\): find \(e_{ss}\) with no feedforward (\(k_i=0\)), and the \(k_i\) that removes it.`,
      formula: { name: 'Ramp error with feedforward', tex: r`e_{ss}=a\,\dfrac{1-[[K]]\,k_i}{K}`, wrong: [r`T`, 'a', '2'] },
      fields: [F('ess0', r`\(e_{ss}\) at \(k_i=0\)`, (p, A) => A.ess0), F('ki', r`\(k_i\)`, (p, A) => A.ki, { unit: 's' })],
      mistakes: [
        { when: (v, p) => p.a !== 1 && Math.abs(v.ess0 - 1 / p.K) < 1e-6, say: (v, p) => r`That is per unit of slope. This ramp has \(a=${p.a}\).` },
        { when: (v, p) => Math.abs(v.ki - p.K) < 1e-6, say: r`\(Kk_i=1\): \(k_i\) is the reciprocal of \(K\).` },
      ],
      hints: [p => r`\(k_i=0\): \(e_{ss}=\dfrac{a}{K}=\dfrac{${p.a}}{${p.K}}\).`],
      working: (p, A) => W({
        given: r`\(K=${p.K}\), \(T=${n(p.Tc)}\), \(a=${p.a}\)`,
        need: r`\(e_{ss}\) at \(k_i=0\), and the \(k_i\) that makes it zero`,
        formulas: [r`\(e_{ss}=a\,\dfrac{1-Kk_i}{K}\)`, r`\(k_i=\dfrac{1}{K}\)`],
        work: [
          r`at \(k_i=0\): \(e_{ss}=${p.a}\cdot\dfrac{1-${p.K}\cdot0}{${p.K}}=\dfrac{${p.a}}{${p.K}}=${n(A.ess0)}\)`,
          r`\(k_i=\dfrac{1}{${p.K}}=${n(A.ki)}\) s`,
          r`check: \(e_{ss}=${p.a}\cdot\dfrac{1-${p.K}\cdot${n(A.ki)}}{${p.K}}=${p.a}\cdot\dfrac{0}{${p.K}}=0\)`,
        ],
        therefore: r`The plain loop lags \(e_{ss}=${n(A.ess0)}\) behind the ramp; \(k_i=${n(A.ki)}\) s brings the lag to zero.`,
      }),
      draws: 'With your kᵢ the output sits on the ramp; the error plot appears.', pulse: ['ramp', 'err'],
    },
  ],

  plots: [
    {
      id: 'ramp', title: 'Ramp r(t) = at and the output c(t), example numbers', h: 230,
      legend: [['--axis', 'r(t)'], ['--locus', 'kᵢ = 0'], ['--c', 'with kᵢ (slider)']],
      draw(cv, { p, A, v, done }) {
        const T = tEnd(p), ts = range(0, T, 300);
        const series = [{ x: ts, y: ts.map(t => p.a * t), col: css('--axis'), w: 1.5, dash: [5, 4] }];
        if (done('T')) { const s0 = sim([p.K], A.den, t => p.a * t, T, 1500); series.push({ x: s0.T, y: s0.Y, col: css('--locus'), w: 2.5 }); }
        if (done('num')) { const s1 = sim([p.K * v.ki, p.K], A.den, t => p.a * t, T, 1500); series.push({ x: s1.T, y: s1.Y, col: css('--c') }); }
        const f = timePlot(cv, ts, series, { hi: p.a * T, clamp: [-1, 1e4] });
        if (!done('T')) { note(f, 'Find C/R to see the loop follow the ramp.'); return f; }
        if (done('num')) {
          const t0 = T * 0.86;
          line(f, [t0, t0], [p.a * t0 - A.ess0, p.a * t0], css('--locus'), 3);
          text(f, t0, p.a * t0 - A.ess0 / 2, `kᵢ = 0: e_ss = ${nt(A.ess0, 3)}`, css('--muted'), -8, 4, 'right');
        }
        return f;
      },
    },
    {
      id: 'err', title: 'Error e(t) = r(t) − c(t)', h: 200,
      legend: [['--locus', 'kᵢ = 0'], ['--c', 'with kᵢ (slider)']],
      draw(cv, { p, A, v, done }) {
        const T = tEnd(p);
        if (!done('num')) { const f = frame(cv, [0, T], [0, 1], { xl: 't (s)', yl: 'e(t)' }); note(f, 'Appears with the example numbers.'); return f; }
        // E/R = s (T s + 1 - K ki) / (T s^2 + s + K)
        const e0 = sim([p.Tc, 1, 0], A.den, t => p.a * t, T, 1500);
        const e1 = sim([p.Tc, 1 - p.K * v.ki, 0], A.den, t => p.a * t, T, 1500);
        const lim = p.a * (1 - p.K * v.ki) / p.K;
        const f = timePlot(cv, e0.T, [{ y: e0.T.map(() => 0), col: css('--axis'), w: 1, dash: [4, 4] }, { y: e0.Y, col: css('--locus'), w: 2.5 }, { y: e1.Y, col: css('--c') }], { lo: Math.min(0, lim), hi: A.ess0, clamp: [-5, 10], yl: 'e(t)' });
        text(f, T, lim, `e_ss = ${nt(lim, 3)}`, css('--c'), -6, -6, 'right');
        return f;
      },
    },
  ],

  controls: [
    { id: 'ki', label: r`\(k_i\)`, min: 0, max: (p, A) => 2 * A.ki, step: (p, A) => A.ki / 100, init: (p, A) => A.ki, after: 'num' },
  ],
  readout: ({ p, v, done }) => (done('num') ? `e_ss = a(1 − K kᵢ)/K = ${p.a}(1 − ${p.K}·${nt(v.ki, 3)})/${p.K} = ${nt(p.a * (1 - p.K * v.ki) / p.K, 3)}\nclosed-loop poles unchanged: roots of ${n(p.Tc)}s² + s + ${p.K}` : 'The kᵢ slider unlocks at the end.'),
  controlsNote: 'kᵢ moves only the closed-loop zero. Below 1/K the output lags the ramp, above it the output runs ahead; the poles and the transient decay never change.',

  remember: [
    r`A block in front of the loop multiplies the closed loop: \(\dfrac{C}{R}=(k_is+1)\dfrac{G}{1+G}\). It moves zeros, never poles.`,
    r`With a block outside the loop, the error constants do not apply: use \(E=R(1-T)\) and \(e_{ss}=\lim_{s\to0}sE(s)\).`,
    r`Here \(e_{ss}=a\,\dfrac{1-Kk_i}{K}\): zero for \(k_i=1/K\), whatever the slope \(a\).`,
    r`Ramp \(r(t)=at\) has \(R(s)=a/s^2\).`,
  ],
};
