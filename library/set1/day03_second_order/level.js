// Day 3: second-order response and sinusoidal steady state. Unity feedback around K / (s (s+a)).
import {
  F, Grid, Pt, W, n, nt, dg, pick, sim, secondOrder, evalTf, cabs, carg, deg, range,
  frame, text, note, mark, band, zetaRay, wnCircle, css, timePlot, line,
} from '../../../playground/kit.js';

const r = String.raw;

function solve(p) {
  const so = secondOrder(p.a, p.K), T = evalTf([p.K], [1, p.a, p.K], [0, p.w]);
  return {
    den: [1, p.a, p.K], wn: so.wn, zeta: so.zeta, re: -so.sigma, im: so.wd, Mp: so.Mp, tp: so.tp, ts: so.ts2, ts5: so.ts5,
    amp: 1 / Math.sqrt(1 - so.zeta * so.zeta), theta: so.theta, mag: cabs(T), outAmp: p.Ain * cabs(T), outPh: deg(carg(T)),
  };
}

const stepOf = (zeta, wn, T) => sim([wn * wn], [1, 2 * zeta * wn, wn * wn], () => 1, T, 2000);

export default {
  id: 'day03',
  title: 'Second-order response and sinusoidal steady state',
  source: 'Assignment 1 (b), (c), (d)',
  tagline: 'Two numbers, ζ and ωn, decide everything about this loop: where the poles sit, how far it overshoots, how fast it settles, how it treats a sine wave.',
  params: {
    pdf: { K: 16, a: 4, Ain: 2, w: 4 },
    remix: rng => {
      const wn = pick(rng, [2, 3, 4, 5, 6]), zeta = pick(rng, [0.3, 0.4, 0.5, 0.6, 0.7, 0.8]);
      return { K: wn * wn, a: +(2 * zeta * wn).toFixed(4), Ain: pick(rng, [1, 2, 3, 5]), w: pick(rng, [1, 2, 3, 4, 5, 6, 8]) };
    },
  },
  key: { den: [1, 4, 16], zeta: 0.5, wn: 4, re: -2, im: 3.464, Mp: 16.3, tp: 0.907, ts: 2, amp: 1.1547, theta: 60, outAmp: 2, outPh: -90 },
  solve,

  problem: p => dg.loop({ blocks: [{ n: `${p.K}`, d: `s(s+${n(p.a)})` }], err: 'E(s)' })
    + r`<p><b>(a)</b> Find \(T(s)\), \(\zeta\), \(\omega_n\) and the closed-loop poles. <b>(b)</b> Find the percent overshoot \(M_p\), the peak time \(t_p\) and the 2% settling time \(t_s\).
      <b>(c)</b> Find \(c(t)\) for a unit step \(r(t)\). <b>(d)</b> Find the steady-state \(c(t)\) for \(r(t)=${p.Ain}\sin(${p.w}t)\).</p>`,

  intro: r`Most control specs are written for a second-order system: overshoot, peak time, settling time.
    Any closed loop whose dominant poles are a complex pair behaves like one. This level ties each spec to a pole coordinate;
    Days 8 and 9 run it backwards (spec, then target poles, then the controller that puts them there).`,
  insights: {
    T: r`The closed loop is a standard second-order system with no zeros, so every spec follows from just two numbers.`,
    zw: (p, A) => r`\(\zeta=${n(A.zeta)}\): ${A.zeta < 0.5 ? 'lightly damped, expect noticeable ringing' : A.zeta < 0.75 ? 'moderately damped (0.707 is the classic fast-with-little-overshoot choice)' : 'well damped, little or no overshoot'}. \(\omega_n=${n(A.wn)}\) rad/s sets the speed: doubling it halves every time without changing the shape.`,
    poles: (p, A) => r`The poles sit at radius \(\omega_n=${n(A.wn)}\) on the line \(\theta=${n(A.theta)}^\circ\) from the negative real axis. In design you choose this point first, then find the controller that puts a pole there (Days 8 and 9).`,
    Mp: (p, A) => r`${n(A.Mp, 3)}% overshoot depends on \(\zeta\) only. A spec like "overshoot below 10%" is really a spec on \(\zeta\) (at least 0.59), which is a spec on the <i>angle</i> of the poles.`,
    tp: (p, A) => r`The first peak arrives at ${n(A.tp, 3)} s, set by \(\omega_d\), the height of the poles above the axis. Taller poles, faster peaks.`,
    ts: (p, A) => r`${n(A.ts, 3)} s to stay within 2%, set by \(\zeta\omega_n\), the distance of the poles from the \(j\omega\) axis. A settling-time spec is a vertical line on the \(s\)-plane: the poles must sit to its left.`,
    ct: (p, A) => r`The envelope \(e^{-${n(-A.re)}t}\) is the real part of the poles at work; the sine inside is the imaginary part. Every feature of the curve maps back to a pole coordinate.`,
    sin: (p, A) => (Math.abs(p.w - A.wn) < 1e-9
      ? r`At \(\omega=\omega_n\) the phase is always \(-90^\circ\) and the gain is \(1/(2\zeta)=${n(A.mag)}\): this is where the resonance sits. Sweeping \(\omega\) gives the frequency response: the Bode plot of Day 10 is this calculation done for every \(\omega\).`
      : r`At \(\omega=${p.w}\) the loop passes the sine with gain ${n(A.mag)} and a \(${n(-A.outPh)}^\circ\) lag. Sweeping \(\omega\) gives the frequency response: the Bode plot of Day 10 is this calculation done for every \(\omega\).`),
  },

  steps: [
    {
      id: 'T', title: '(a) Closed-loop transfer function',
      do: p => r`Close the unity loop around \(G=\dfrac{${p.K}}{s(s+${n(p.a)})}\) (Day 1: \(T=\dfrac{N}{D+N}\)). Give the denominator.`,
      formula: { name: 'Unity feedback', tex: r`T(s)=\dfrac{G}{1+G}=\dfrac{N(s)}{[[D(s)+N(s)]]}`, wrong: ['D(s)-N(s)', 'D(s)', '1+N(s)'] },
      fields: [Grid('denominator', 3, [{ given: '1' }, F('t1', '', (p, A) => A.den[1]), F('t0', '', (p, A) => A.den[2])], { heads: ['s²', 's¹', 's⁰'], short: 'den' })],
      hints: [p => r`\(D+N=s(s+${n(p.a)})+${p.K}\)`],
      working: p => W({
        given: r`\(G=\dfrac{${p.K}}{s(s+${n(p.a)})}\): \(N=${p.K}\), \(D=s^2+${n(p.a)}s\); unity feedback`,
        need: r`the denominator of \(T(s)\)`,
        formulas: r`\(T=\dfrac{G}{1+G}=\dfrac{N}{D+N}\)`,
        work: [
          r`\(D+N=s(s+${n(p.a)})+${p.K}\)`,
          r`\(=s^2+${n(p.a)}s+${p.K}\)`,
        ],
        therefore: r`\(T(s)=\dfrac{${p.K}}{s^2+${n(p.a)}s+${p.K}}\): denominator coefficients 1, ${n(p.a)}, ${p.K}.`,
      }),
      draws: 'The step response is drawn. Now explain its shape.', pulse: ['step'],
    },
    {
      id: 'zw', title: '(a) ζ and ωn',
      do: 'Match the denominator with the standard second-order form, coefficient by coefficient.',
      formula: { name: 'Standard second-order form', tex: r`T(s)=\dfrac{\omega_n^2}{s^2+[[2\zeta\omega_n]]\,s+[[\omega_n^2]]}`, wrong: [r`\zeta\omega_n`, r`2\omega_n`, r`\zeta^2`] },
      fields: [F('wn', r`\(\omega_n\)`, (p, A) => A.wn, { unit: 'rad/s' }), F('zeta', r`\(\zeta\)`, (p, A) => A.zeta)],
      mistakes: [
        { when: (v, p) => Math.abs(v.wn - p.K) < 1e-6 && p.K !== 1, say: r`The constant term is \(\omega_n^2\). Take the square root.` },
        { when: (v, p, A) => Math.abs(v.zeta - 2 * A.zeta) < 1e-3, say: r`The \(s\) coefficient is \(2\zeta\omega_n\): do not forget the 2.` },
      ],
      hints: [p => r`\(\omega_n^2=${p.K}\) and \(2\zeta\omega_n=${n(p.a)}\).`],
      working: (p, A) => W({
        given: r`\(T(s)=\dfrac{${p.K}}{s^2+${n(p.a)}s+${p.K}}\)`,
        need: r`\(\omega_n\) and \(\zeta\)`,
        formulas: r`match \(s^2+2\zeta\omega_ns+\omega_n^2\): \(\omega_n^2=\) constant, \(2\zeta\omega_n=\) \(s\) coefficient`,
        work: [
          r`\(\omega_n^2=${p.K}\ \Rightarrow\ \omega_n=\sqrt{${p.K}}=${n(A.wn)}\) rad/s`,
          r`\(2\zeta\omega_n=${n(p.a)}\ \Rightarrow\ \zeta=\dfrac{${n(p.a)}}{2\cdot${n(A.wn)}}=\dfrac{${n(p.a)}}{${n(2 * A.wn)}}=${n(A.zeta)}\)`,
        ],
        therefore: r`\(\omega_n=${n(A.wn)}\) rad/s and \(\zeta=${n(A.zeta)}\).`,
      }),
      draws: 'The ζ line and the ωn circle are on the s-plane. The poles sit where they cross.', pulse: ['sp'],
    },
    {
      id: 'poles', title: '(a) Closed-loop poles',
      do: r`The poles sit where the \(\zeta\) line meets the \(\omega_n\) circle (both are on the s-plane). <b>Click the upper one</b>; the readout gives its coordinates. Check them against the formula.`,
      formula: { name: 'Poles from ζ and ωn', tex: r`s=-[[\zeta\omega_n]]\pm j\,\omega_n\sqrt{[[1-\zeta^2]]}`, wrong: [r`\omega_n`, r`1+\zeta^2`, r`2\zeta`] },
      derivation: r`The imaginary part \(\omega_d=\omega_n\sqrt{1-\zeta^2}\) is the damped natural frequency: the frequency you actually see in the ringing. The real part \(-\zeta\omega_n\) is the decay rate of the envelope. On the \(s\)-plane the pole is at distance \(\omega_n\) from the origin, at an angle with \(\cos\theta=\zeta\) from the negative real axis.`,
      fields: [Pt('pole', 'Upper pole', 'sp', (p, A) => [A.re, A.im], { tol: (p, A) => ({ r: Math.max(0.08, 0.04 * A.wn) }) })],
      hints: [(p, A) => r`Real part \(-${n(A.zeta)}\cdot${n(A.wn)}\). Imaginary part \(${n(A.wn)}\sqrt{1-${n(A.zeta)}^2}\).`],
      working: (p, A) => {
        const sq = Math.sqrt(1 - A.zeta ** 2);
        return W({
          given: r`\(\zeta=${n(A.zeta)}\), \(\omega_n=${n(A.wn)}\) rad/s`,
          need: r`the upper closed-loop pole`,
          formulas: [r`\(s=-\zeta\omega_n\pm j\,\omega_n\sqrt{1-\zeta^2}\)`, r`on the plot: radius \(\omega_n\), angle \(\cos^{-1}\zeta\) from the negative real axis`],
          work: [
            r`\(\theta=\cos^{-1}(${n(A.zeta)})=${n(A.theta)}^\circ\), radius \(${n(A.wn)}\)`,
            r`real part: \(-${n(A.zeta)}\cdot${n(A.wn)}=${n(A.re)}\)`,
            r`\(\sqrt{1-${n(A.zeta)}^2}=${n(sq)}\)`,
            r`\(\omega_d=${n(A.wn)}\cdot${n(sq)}=${n(A.im)}\)`,
          ],
          therefore: r`The poles are \(s=${n(A.re)}\pm j${n(A.im)}\); the upper one is at \((${n(A.re)},\ ${n(A.im)})\).`,
        });
      },
      draws: 'The poles are marked.', pulse: ['sp'],
    },
    {
      id: 'Mp', title: '(b) Percent overshoot',
      do: r`Overshoot depends on \(\zeta\) only. Give it in percent.`,
      formula: { name: 'Percent overshoot', tex: r`M_p=100\,e^{-[[\zeta\pi]]/\sqrt{[[1-\zeta^2]]}}\ \%`, wrong: [r`\omega_n\pi`, r`1+\zeta^2`, r`2\zeta`] },
      fields: [F('Mp', r`\(M_p\)`, (p, A) => A.Mp, { unit: '%', tol: { abs: 0.15 } })],
      hints: [(p, A) => r`Exponent: \(-\dfrac{${n(A.zeta)}\pi}{\sqrt{1-${n(A.zeta)}^2}}=${n(-A.zeta * Math.PI / Math.sqrt(1 - A.zeta ** 2))}\).`],
      working: (p, A) => {
        const sq = Math.sqrt(1 - A.zeta ** 2), ex = -A.zeta * Math.PI / sq;
        return W({
          given: r`\(\zeta=${n(A.zeta)}\)`,
          need: r`the percent overshoot \(M_p\)`,
          formulas: r`\(M_p=100\,e^{-\zeta\pi/\sqrt{1-\zeta^2}}\ \%\)`,
          work: [
            r`\(\sqrt{1-${n(A.zeta)}^2}=${n(sq)}\)`,
            r`exponent: \(-\dfrac{${n(A.zeta)}\pi}{${n(sq)}}=${n(ex)}\)`,
            r`\(M_p=100\,e^{${n(ex)}}=${n(A.Mp, 3)}\ \%\)`,
          ],
          therefore: r`The step response overshoots by \(M_p=${n(A.Mp, 3)}\%\).`,
        });
      },
      draws: 'The peak level is marked on the step response.', pulse: ['step'],
    },
    {
      id: 'tp', title: '(b) Peak time',
      do: r`The first peak is half a cycle of the damped oscillation.`,
      formula: { name: 'Peak time', tex: r`t_p=\dfrac{[[\pi]]}{[[\omega_d]]}`, wrong: [r`\omega_n`, r`2\pi`, r`\zeta`] },
      fields: [F('tp', r`\(t_p\)`, (p, A) => A.tp, { unit: 's' })],
      mistakes: [{ when: (v, p, A) => Math.abs(v.tp - Math.PI / A.wn) < 0.004 && Math.abs(A.wn - A.im) > 0.05, say: r`Use the damped frequency \(\omega_d\), the imaginary part of the pole, not \(\omega_n\).` }],
      hints: [(p, A) => r`\(t_p=\pi/${n(A.im)}\)`],
      working: (p, A) => W({
        given: r`\(\omega_d=${n(A.im)}\) rad/s (imaginary part of the pole)`,
        need: r`the peak time \(t_p\)`,
        formulas: r`\(t_p=\dfrac{\pi}{\omega_d}\)`,
        work: r`\(t_p=\dfrac{\pi}{${n(A.im)}}=${n(A.tp, 3)}\) s`,
        therefore: r`The first peak comes at \(t_p=${n(A.tp, 3)}\) s.`,
      }),
      draws: 'The peak time is marked.', pulse: ['step'],
    },
    {
      id: 'ts', title: '(b) 2% settling time',
      do: r`The envelope decays as \(e^{-\zeta\omega_nt}\). Four time constants brings it inside 2%.`,
      formula: { name: 'Settling time (2%)', tex: r`t_s(2\%)=\dfrac{[[4]]}{[[\zeta\omega_n]]}`, wrong: ['3', r`\omega_d`, r`\omega_n`] },
      derivation: r`\(e^{-4}=0.018\), so after \(4/(\zeta\omega_n)\) the envelope is inside 2%. Prof. Schwartz's notes use the 5% version: \(e^{-3}=0.05\), giving \(t_s\approx3/(\zeta\omega_n)\). Read the question for which band it wants.`,
      fields: [F('ts', r`\(t_s\)`, (p, A) => A.ts, { unit: 's' })],
      mistakes: [{ when: (v, p, A) => Math.abs(v.ts - A.ts5) < 0.01 * A.ts5, say: r`That is the 5% rule, \(3/(\zeta\omega_n)\). This question asks for 2%: use 4.` }],
      hints: [(p, A) => r`\(\zeta\omega_n=${n(-A.re)}\), the size of the real part of the pole.`],
      working: (p, A) => W({
        given: r`\(\zeta=${n(A.zeta)}\), \(\omega_n=${n(A.wn)}\) rad/s`,
        need: r`the 2% settling time \(t_s\)`,
        formulas: r`\(t_s(2\%)=\dfrac{4}{\zeta\omega_n}\)`,
        work: [
          r`\(\zeta\omega_n=${n(A.zeta)}\cdot${n(A.wn)}=${n(-A.re)}\)`,
          r`\(t_s=\dfrac{4}{${n(-A.re)}}=${n(A.ts, 3)}\) s`,
        ],
        therefore: r`The response stays within 2% after \(t_s=${n(A.ts, 3)}\) s.`,
      }),
      draws: 'The ±2% band and the settling time are drawn.', pulse: ['step'],
    },
    {
      id: 'ct', title: '(c) The step response c(t)',
      do: r`Fill in the amplitude and the phase angle of the standard underdamped step response (\(\theta\) in degrees).`,
      formula: { name: 'Underdamped step response', tex: r`\begin{gathered}c(t)=1-\dfrac{1}{[[\sqrt{1-\zeta^2}]]}\,e^{-[[\zeta\omega_n]]t}\sin\!\big(\omega_dt+[[\theta]]\big)\\\theta=\cos^{-1}\zeta\end{gathered}`, wrong: [r`\zeta`, r`\omega_n`, r`\omega_d`] },
      derivation: r`It comes from partial fractions of \(\dfrac{\omega_n^2}{s(s^2+2\zeta\omega_ns+\omega_n^2)}\) (Day 2, with a complex pair). Prof. Schwartz writes the same thing as \(1+2|B|e^{-\zeta\omega_nt}\cos(\omega_dt+\angle B)\) with the residue \(B\) found graphically. Check: at \(t=0\), \(\sin\theta=\sqrt{1-\zeta^2}\), so \(c(0)=1-1=0\).`,
      fields: [F('amp', r`\(\dfrac{1}{\sqrt{1-\zeta^2}}\)`, (p, A) => A.amp), F('theta', r`\(\theta\)`, (p, A) => A.theta, { unit: '°', tol: { abs: 0.5 } })],
      hints: [(p, A) => r`\(\sqrt{1-${n(A.zeta)}^2}=${n(Math.sqrt(1 - A.zeta ** 2))}\)`, (p, A) => r`\(\theta=\cos^{-1}(${n(A.zeta)})\), the same angle as the pole on the \(s\)-plane.`],
      working: (p, A) => {
        const sq = Math.sqrt(1 - A.zeta ** 2);
        return W({
          given: r`\(\zeta=${n(A.zeta)}\), \(\zeta\omega_n=${n(-A.re)}\), \(\omega_d=${n(A.im)}\) rad/s`,
          need: r`the amplitude \(\dfrac{1}{\sqrt{1-\zeta^2}}\) and the phase \(\theta\) in degrees`,
          formulas: [r`\(c(t)=1-\dfrac{1}{\sqrt{1-\zeta^2}}e^{-\zeta\omega_nt}\sin(\omega_dt+\theta)\)`, r`\(\theta=\cos^{-1}\zeta\)`],
          work: [
            r`\(\dfrac{1}{\sqrt{1-${n(A.zeta)}^2}}=\dfrac{1}{${n(sq)}}=${n(A.amp)}\)`,
            r`\(\theta=\cos^{-1}(${n(A.zeta)})=${n(A.theta)}^\circ\)`,
          ],
          therefore: r`Amplitude ${n(A.amp)} and \(\theta=${n(A.theta)}^\circ\): \(c(t)=1-${n(A.amp)}\,e^{-${n(-A.re)}t}\sin(${n(A.im)}t+${n(A.theta)}^\circ)\).`,
        });
      },
      draws: 'The decay envelope is drawn around the response.', pulse: ['step'],
    },
    {
      id: 'sin', title: '(d) Sinusoidal steady state',
      do: p => r`For \(r(t)=${p.Ain}\sin(${p.w}t)\), evaluate \(T(j\omega)\) at \(\omega=${p.w}\). Give the amplitude and phase of the steady-state output.`,
      formula: { name: 'Sinusoidal steady state', tex: r`c_{ss}(t)=A\,[[|T(j\omega)|]]\,\sin\!\big(\omega t+[[\angle T(j\omega)]]\big)`, wrong: ['|T(0)|', r`\angle T(0)`, r`\omega_d`] },
      derivation: r`A stable linear system driven by a sine settles to a sine of the same frequency. The transfer function evaluated at \(s=j\omega\) gives the two things that change: its magnitude scales the amplitude and its angle shifts the phase. This is the idea behind every Bode plot (Day 10).`,
      fields: [F('outAmp', 'output amplitude', (p, A) => A.outAmp), F('outPh', 'phase', (p, A) => A.outPh, { unit: '°', tol: { abs: 0.6 }, mod: 360 })],
      mistakes: [{ when: (v, p, A) => Math.abs(v.outAmp - A.mag) < 0.015 * A.mag && p.Ain !== 1, say: (v, p) => r`That is \(|T(j\omega)|\). Multiply by the input amplitude ${p.Ain}.` }],
      hints: [p => r`\(T(j${p.w})=\dfrac{${p.K}}{(${p.K}-${p.w}^2)+j\,${n(p.a)}\cdot${p.w}}\)`, 'Magnitude: top over the length of the bottom. Angle: minus the angle of the bottom.'],
      working: (p, A) => {
        const re = p.K - p.w * p.w, im = p.a * p.w, len = Math.hypot(re, im), ang = Math.atan2(im, re) * 180 / Math.PI;
        return W({
          given: r`\(T(s)=\dfrac{${p.K}}{s^2+${n(p.a)}s+${p.K}}\), \(r(t)=${p.Ain}\sin(${p.w}t)\)`,
          need: r`amplitude and phase of the steady-state \(c(t)\)`,
          formulas: r`\(c_{ss}=A\,|T(j\omega)|\sin(\omega t+\angle T(j\omega))\)`,
          work: [
            r`\(T(j${p.w})=\dfrac{${p.K}}{(${p.K}-${p.w}^2)+j\,${n(p.a)}\cdot${p.w}}\)`,
            r`\(=\dfrac{${p.K}}{${n(re)}+j${n(im)}}\)`,
            r`\(|\text{bottom}|=\sqrt{(${n(re)})^2+${n(im)}^2}=${n(len)}\)`,
            r`\(|T|=\dfrac{${p.K}}{${n(len)}}=${n(A.mag)}\)`,
            r`\(\angle T=0^\circ-${n(ang)}^\circ=${n(A.outPh)}^\circ\)`,
            r`amplitude: \(${p.Ain}\cdot${n(A.mag)}=${n(A.outAmp)}\)`,
          ],
          therefore: r`\(c_{ss}(t)=${n(A.outAmp)}\sin(${p.w}t${A.outPh < 0 ? '' : '+'}${n(A.outPh)}^\circ)\): amplitude ${n(A.outAmp)}, phase \(${n(A.outPh)}^\circ\).`,
        });
      },
      draws: 'The steady-state output is drawn over the input.', pulse: ['sin'],
    },
  ],

  plots: [
    {
      id: 'sp', title: 's-plane', h: 280, measure: true, hover: 's',
      legend: [['--a', 'closed-loop poles'], ['--axis', 'ζ line and ωn circle']],
      draw(cv, { p, A, v, done, fin }) {
        const zeta = fin ? v.zeta : A.zeta, wn = fin ? v.wn : A.wn, R = Math.max(A.wn, wn) * 1.35;
        const f = frame(cv, [-R, R * 0.35], [-R, R], { xl: 'σ', equal: true, maxH: 400 });
        if (!done('zw')) { note(f, 'ζ and ωn place the poles.'); return f; }
        if (zeta < 1) zetaRay(f, zeta, css('--axis'));
        wnCircle(f, wn, css('--axis'));
        text(f, 0, wn, `ωn = ${nt(wn, 3)}`, css('--muted'), 6, -4);
        if (done('poles')) {
          const re = -zeta * wn, im = wn * Math.sqrt(Math.max(0, 1 - zeta * zeta));
          if (zeta < 1) [1, -1].forEach(sg => mark(f, re, sg * im, 'dot', css('--a'), 6));
          else [-wn * (zeta - Math.sqrt(zeta * zeta - 1)), -wn * (zeta + Math.sqrt(zeta * zeta - 1))].forEach(x => mark(f, x, 0, 'dot', css('--a'), 6));
          text(f, re, im, `ζ = ${nt(zeta, 3)}`, css('--a'), 10, -6);
        }
        return f;
      },
    },
    {
      id: 'step', title: 'Unit step response c(t)', h: 260, hover: 'time',
      legend: [['--a', 'c(t)'], ['--b', 'peak'], ['--c', '±2% band'], ['--locus', 'envelope']],
      draw(cv, { p, A, v, done, fin }) {
        const zeta = fin ? v.zeta : A.zeta, wn = fin ? v.wn : A.wn, sig = zeta * wn, T = Math.min(30, Math.max(1.6 * A.ts, 6 / sig));
        const s = stepOf(zeta, wn, T), ok = done('T');
        const f = timePlot(cv, s.T, [], { hi: 1.75, clamp: [-0.2, 2.2] });
        if (!ok) { note(f, 'Find T(s) to see the response.'); return f; }
        if (done('ts')) { band(f, 0.98, 1.02, css('--c'), { alpha: 0.25 }); line(f, [4 / sig, 4 / sig], [0, 1.02], css('--c'), 1.5, [4, 3]); text(f, 4 / sig, 0, `ts = ${nt(4 / sig, 3)}`, css('--c'), 5, -8); }
        line(f, [0, T], [1, 1], css('--axis'), 1, [4, 4]);
        if (done('ct') && zeta < 1) {
          const amp = 1 / Math.sqrt(1 - zeta * zeta);
          line(f, s.T, s.T.map(t => 1 + amp * Math.exp(-sig * t)), css('--locus'), 1.5); line(f, s.T, s.T.map(t => 1 - amp * Math.exp(-sig * t)), css('--locus'), 1.5);
        }
        line(f, s.T, s.Y, css('--a'), 2.2);
        if (zeta < 1) {
          const wd = wn * Math.sqrt(1 - zeta * zeta), Mp = Math.exp(-zeta * Math.PI / Math.sqrt(1 - zeta * zeta)), tp = Math.PI / wd;
          if (done('Mp')) { line(f, [0, T], [1 + Mp, 1 + Mp], css('--b'), 1, [3, 3]); text(f, T, 1 + Mp, `Mp = ${nt(100 * Mp, 3)} %`, css('--b'), -6, -5, 'right'); }
          if (done('tp')) { line(f, [tp, tp], [0, 1 + Mp], css('--b'), 1, [3, 3]); text(f, tp, 0, `tp = ${nt(tp, 3)}`, css('--b'), 5, -20); }
        }
        return f;
      },
    },
    {
      id: 'sin', title: 'Sinusoidal input and steady-state output', h: 200, hover: 'time',
      legend: [['--axis', 'r(t)'], ['--a', 'c(t), steady state']],
      draw(cv, { p, A, v, done, fin }) {
        const zeta = fin ? v.zeta : A.zeta, wn = fin ? v.wn : A.wn, Tt = evalTf([wn * wn], [1, 2 * zeta * wn, wn * wn], [0, p.w]);
        const T = 3 * 2 * Math.PI / p.w, ts = range(0, T, 400), ser = [{ y: ts.map(t => p.Ain * Math.sin(p.w * t)), col: css('--axis'), w: 1.5, dash: [5, 4] }];
        if (done('sin')) ser.push({ y: ts.map(t => p.Ain * cabs(Tt) * Math.sin(p.w * t + carg(Tt))), col: css('--a') });
        const top = Math.max(p.Ain, A.outAmp, done('sin') ? p.Ain * cabs(Tt) : 0) * 1.15;
        const f = timePlot(cv, ts, ser, { lo: -top, hi: top, clamp: [-1e3, 1e3] });
        if (done('sin')) text(f, T, top, `gain ${nt(cabs(Tt), 3)}, phase ${nt(deg(carg(Tt)), 3)}°`, css('--a'), -6, 14, 'right');
        return f;
      },
    },
  ],

  controls: [
    { id: 'zeta', label: 'ζ', min: 0.05, max: 1.5, step: 0.01, init: (p, A) => A.zeta },
    { id: 'wn', label: 'ωn (rad/s)', min: 0.5, max: 10, step: 0.1, init: (p, A) => A.wn },
  ],
  readout: ({ p, v }) => {
    const z = v.zeta, wn = v.wn;
    if (z >= 1) return `ζ = ${nt(z, 3)}: no overshoot, two real poles.\nts ≈ ${nt(4 / (wn * (z - Math.sqrt(z * z - 1))), 3)} s (slow pole)`;
    const wd = wn * Math.sqrt(1 - z * z);
    return `poles ${nt(-z * wn, 3)} ± j${nt(wd, 3)}\nMp = ${nt(100 * Math.exp(-z * Math.PI / Math.sqrt(1 - z * z)), 3)} %   tp = ${nt(Math.PI / wd, 3)} s   ts(2%) = ${nt(4 / (z * wn), 3)} s`;
  },
  controlsNote: 'ζ slides the poles around the circle: it alone sets the overshoot. ωn scales the circle: it changes the speed but not the shape. Past ζ = 1 the poles land on the real axis and the overshoot is gone.',

  remember: [
    r`Standard form \(\dfrac{\omega_n^2}{s^2+2\zeta\omega_ns+\omega_n^2}\). Constant term gives \(\omega_n\), the \(s\) coefficient gives \(\zeta\).`,
    r`Poles \(-\zeta\omega_n\pm j\omega_d\), with \(\omega_d=\omega_n\sqrt{1-\zeta^2}\). Radius \(\omega_n\), angle \(\cos^{-1}\zeta\) from the negative real axis.`,
    r`\(M_p=e^{-\zeta\pi/\sqrt{1-\zeta^2}}\) (ζ only). \(t_p=\pi/\omega_d\). \(t_s=4/(\zeta\omega_n)\) for 2%, \(3/(\zeta\omega_n)\) for 5%.`,
    r`\(\zeta=0.5\) gives 16.3% overshoot. \(\zeta=0.707\) gives 4.3%.`,
    r`Sine in, sine out: amplitude times \(|T(j\omega)|\), phase shifted by \(\angle T(j\omega)\).`,
  ],
};
