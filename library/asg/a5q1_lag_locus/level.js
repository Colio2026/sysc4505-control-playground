// A5 Q1 (Ogata A-6-15): lag compensator by root locus for Kg / (s (s+a)). Raise Kv by beta without moving the
// closed-loop poles: Prof. Schwartz's lag steps (notes p.67-71) with Ogata's form Gc = Kc (s+z)/(s+p), zero given.
import {
  F, Grid, Sketch, W, n, nt, dg, pick, C, pmul, padd, pscale, roots, sim, memo, cabs, csub,
  angleFrom, locusBranches,
  frame, line, text, note, mark, zetaRay, css, timePlot, drawBranches,
} from '../../../playground/kit.js';

const r = String.raw;
const plantDen = p => [1, p.a, 0];
const olDen = (p, pl) => pmul(plantDen(p), [1, pl]);                       // s (s+a) (s+p)
const charPoly = (p, pl, Kc) => padd(olDen(p, pl), pscale([1, p.z], Kc * p.Kg));
const sq = x => (x < 0 ? `(${n(x, 5)})^2` : `${n(x, 5)}^2`);
// The protractor angle from a real point (horizontal leg dx, vertical leg dy > 0), as the hand working writes it.
const angTex = (dx, dy) => (dx > 0 ? r`\tan^{-1}\dfrac{${n(dy, 5)}}{${n(dx, 5)}}` : r`180^\circ-\tan^{-1}\dfrac{${n(dy, 5)}}{${n(-dx, 5)}}`);
const distTex = (dx, dy, d) => r`\sqrt{${sq(dx)}+${sq(dy)}}=${n(d, 5)}`;

function solve(p) {
  const sig = p.a / 2, wd = Math.sqrt(p.Kg - sig * sig), s1 = [-sig, wd], wn = Math.sqrt(p.Kg), zeta = sig / wn;
  const KvOld = p.Kg / p.a, beta = p.KvSpec / KvOld, pl = p.z / beta;
  const thz = angleFrom(C(-p.z), s1), thp = angleFrom(C(-pl), s1), lagAng = thz - thp;
  const m0 = cabs(s1), ma = cabs(csub(s1, C(-p.a))), mp = cabs(csub(s1, C(-pl))), mz = cabs(csub(s1, C(-p.z)));
  const Kc = m0 * ma * mp / (p.Kg * mz), KvNew = Kc * p.Kg * p.z / (p.a * pl);
  const cp = charPoly(p, pl, Kc), rs = roots(cp);
  const pair = rs.reduce((b, q) => (q[1] > b[1] ? q : b), rs[0]), third = rs.reduce((b, q) => (Math.abs(q[1]) < Math.abs(b[1]) ? q : b), rs[0]);
  return { sig, wd, s1re: -sig, s1im: wd, wn, zeta, KvOld, beta, pl, thz, thp, lagAng, m0, ma, mp, mz, Kc, KvNew, cp, re: pair[0], im: pair[1], third: third[0] };
}

const VIEW = (p, A) => ({ x: [-(p.a + 1.5), 1.2], y: [-1.4 * A.wd, 1.4 * A.wd] });
const compBranches = (p, A) => memo(`a5q1c${p.a},${p.Kg},${p.z},${A.pl}`, () => locusBranches([1, p.z], olDen(p, A.pl), 1e-4, 1e4, 600));
const s1Of = A => [A.s1re, A.s1im];

export default {
  id: 'a5q1',
  title: 'Lag by root locus: raise Kv, keep the poles',
  source: 'Assignment 5, Q1 (Ogata A-6-15) · lag by root locus: notes p.67-71',
  tagline: 'The transient is already fine; only the ramp error is too big. A lag pole and zero huddled near the origin multiply Kv by 20 and leave the dominant poles almost where they were.',
  params: {
    pdf: { Kg: 10, a: 4, KvSpec: 50, z: 0.05 },
    remix: rng => {
      const p = { Kg: pick(rng, [4, 5, 6, 8, 10, 13, 16, 20]), a: pick(rng, [2, 3, 4, 5, 6]), KvSpec: pick(rng, [20, 25, 30, 40, 50, 60, 80, 100]), z: pick(rng, [0.02, 0.05, 0.1]) };
      if (p.Kg <= 1.2 * p.a * p.a / 4) return null;
      const A = solve(p);
      return A.zeta > 0.35 && A.zeta < 0.85 && A.beta >= 8 && A.beta <= 40 && p.z < A.sig / 10 && Math.abs(A.lagAng) < 3 ? p : null;
    },
  },
  key: { zeta: 0.6325, wn: 3.162, KvOld: 2.5, beta: 20, pl: 0.0025, lagAng: -0.6737, Kc: 1.0095, KvNew: 50.48, re: -1.9758, im: 2.4495, third: -0.05097 },
  solve,

  problem: (p, A) => dg.loop({ blocks: ['Gc(s)', { n: `${p.Kg}`, d: `s(s+${p.a})` }] })
    + r`<p>Design a lag compensator \(G_c(s)=K_c\dfrac{s+z}{s+p}\) such that the static velocity error constant \(K_v\) is \(${p.KvSpec}\ \text{s}^{-1}\)
      without appreciably changing the locations of the original closed-loop poles, which are at \(s=${n(A.s1re)}\pm j${n(A.s1im, 4)}\). Put the lag zero at \(s=-${p.z}\).</p>
      <p><b>(a)</b> \(\zeta\) and \(\omega_n\) of those poles. <b>(b)</b> The present \(K_v\) and the factor \(\beta\) it must grow by. <b>(c)</b> The lag pole, and the lag's angle at \(s_1\).
      <b>(d)</b> \(K_c\) from the magnitude condition and the new \(K_v\). <b>(e)</b> The new closed-loop poles. Then sketch the compensated root locus.</p>`,

  intro: (p, A) => r`With the plant alone the closed-loop poles sit at \(${n(A.s1re)}\pm j${n(A.s1im, 3)}\): \(\zeta=${n(A.zeta, 3)}\), a good transient.
    The trouble is the ramp: \(K_v=${n(A.KvOld)}\), so a ramp input is followed with an error of \(1/K_v=${n(1 / A.KvOld, 3)}\), and the spec asks for \(K_v=${p.KvSpec}\).
    Raising the gain ${n(A.beta, 3)} times would wreck the damping. A <b>lag</b> raises the low-frequency gain only: its zero and pole sit so close to the origin
    that, seen from \(s_1\), they almost cancel, so the locus and the poles barely move (notes p.67).`,
  insights: {
    poles: (p, A) => r`\(\zeta=${n(A.zeta, 3)}\), \(\omega_n=${n(A.wn, 4)}\) rad/s: about \(${n(100 * Math.exp(-Math.PI * A.zeta / Math.sqrt(1 - A.zeta * A.zeta)), 2)}\%\) overshoot. This transient is the one to keep.`,
    KvOld: (p, A) => r`\(K_v=${n(A.KvOld)}\): a unit ramp is followed ${n(1 / A.KvOld, 3)} behind. The spec wants ${n(1 / p.KvSpec, 3)}.`,
    beta: (p, A) => r`The low-frequency gain must grow \(\beta=${n(A.beta, 3)}\) times, while the gain near \(s_1\) stays the same. Only a lag does both.`,
    pole: (p, A) => r`Zero at \(-${p.z}\), pole at \(-${n(A.pl, 3)}\): at \(s=0\) the lag is \(z/p=${n(A.beta, 3)}\); at \(s_1\), ${n(A.m0, 3)} away, the two are almost the same distance, so the lag is about 1 there.`,
    lagAng: (p, A) => r`\(${n(A.lagAng, 3)}^\circ\), well under \(5^\circ\): \(s_1\) is still (almost) on the locus, so the poles barely move. A zero further out would bend the locus more.`,
    Kc: (p, A) => r`\(K_c=${n(A.Kc, 5)}\approx1\): as expected (notes p.70, "we get \(K\approx1\)"). The two near-equal distances \(|s_1+z|\) and \(|s_1+p|\) are what make it so.`,
    KvNew: (p, A) => r`\(K_v=${n(A.KvNew, 4)}\ge${p.KvSpec}\): the ramp error drops from ${n(1 / A.KvOld, 3)} to ${n(1 / A.KvNew, 3)}, ${n(A.KvNew / A.KvOld, 3)} times smaller.`,
    charEq: (p, A) => r`Compare with the old \(s^2+${p.a}s+${p.Kg}\): the cubic is that times \((s+${n(A.pl, 3)})\), plus a small \(K_cK_g(s+z)\) term. Small changes, small pole shifts.`,
    cl: (p, A) => r`The pair moved from \(${n(A.s1re)}\pm j${n(A.s1im, 4)}\) to \(${n(A.re, 4)}\pm j${n(A.im, 4)}\): not appreciably. The third pole at \(${n(A.third, 4)}\) sits next to the zero at \(-${p.z}\), so its slow mode is small (notes p.71: "essentially cancelled"), but it does add a slow tail: the ramp error takes a while to settle at its new value.`,
    sketch: r`Seen from a distance the compensated locus is the old one: the lag's dipole is a tiny loop at the origin. That is the whole design idea, on the picture the exam asks for.`,
  },

  steps: [
    {
      id: 'poles', title: '(a) ζ and ωn of the present poles',
      do: (p, A) => r`The closed-loop poles are at \(s=${n(A.s1re)}\pm j${n(A.s1im, 4)}\). What are their \(\zeta\) and \(\omega_n\)?`,
      formula: { name: 'Second-order characteristic equation', tex: r`s^2+[[2\zeta\omega_n]]s+[[\omega_n^2]]=0`, wrong: [r`\zeta\omega_n`, r`\omega_n`, r`2\omega_n`] },
      fields: [F('zeta', r`\(\zeta\)`, (p, A) => A.zeta, { tol: { rel: 0.01 } }), F('wn', r`\(\omega_n\)`, (p, A) => A.wn, { unit: 'rad/s', tol: { rel: 0.01 } })],
      hints: [p => r`With the plant alone: \(1+\dfrac{${p.Kg}}{s(s+${p.a})}=0\), i.e. \(s^2+${p.a}s+${p.Kg}=0\). Match the coefficients.`],
      working: (p, A) => W({
        given: r`\(G(s)=\dfrac{${p.Kg}}{s(s+${p.a})}\), poles \(${n(A.s1re)}\pm j${n(A.s1im, 4)}\)`,
        need: r`\(\zeta\) and \(\omega_n\)`,
        formulas: [r`characteristic equation \(1+G(s)=0\)`, r`\(s^2+2\zeta\omega_ns+\omega_n^2=0\)`],
        work: [
          r`\(s(s+${p.a})+${p.Kg}=s^2+${p.a}s+${p.Kg}=0\)`,
          r`\(\omega_n^2=${p.Kg}\ \Rightarrow\ \omega_n=${n(A.wn, 4)}\) rad/s`,
          r`\(2\zeta\omega_n=${p.a}\ \Rightarrow\ \zeta=\dfrac{${p.a}}{2\times${n(A.wn, 4)}}=${n(A.zeta, 4)}\)`,
        ],
        therefore: r`\(\zeta=${n(A.zeta, 4)}\), \(\omega_n=${n(A.wn, 4)}\) rad/s: the transient to keep.`,
      }),
      draws: 'The poles and their ζ line are on the s-plane.', pulse: ['sp'],
    },
    {
      id: 'KvOld', title: '(b) Present Kv',
      do: r`What is \(K_v\) with the plant alone?`,
      formula: { name: 'Velocity error constant', tex: r`K_v=\lim_{s\to0}[[s]]\,G(s)`, wrong: ['s^2', '1', r`\tfrac1s`] },
      fields: [F('KvOld', r`\(K_v\)`, (p, A) => A.KvOld, { unit: 's⁻¹' })],
      hints: [p => r`\(\lim_{s\to0}s\cdot\dfrac{${p.Kg}}{s(s+${p.a})}\)`],
      working: (p, A) => W({
        given: r`\(G(s)=\dfrac{${p.Kg}}{s(s+${p.a})}\)`,
        need: r`the present \(K_v\)`,
        formulas: r`\(K_v=\lim_{s\to0}s\,G(s)\)`,
        work: r`\(K_v=\lim_{s\to0}\dfrac{${p.Kg}}{s+${p.a}}=\dfrac{${p.Kg}}{${p.a}}=${n(A.KvOld)}\ \text{s}^{-1}\)`,
        therefore: r`\(K_v=${n(A.KvOld)}\ \text{s}^{-1}\), far below ${p.KvSpec}.`,
      }),
      draws: 'The ramp error with the plant alone is plotted.', pulse: ['ramp'],
    },
    {
      id: 'beta', title: '(b) Gain factor β',
      do: p => r`By what factor \(\beta\) must \(K_v\) grow to reach ${p.KvSpec}?`,
      formula: { name: 'Lag factor (notes p.67, step 2)', tex: r`\beta=\dfrac{K_{v,\text{spec}}}{[[K_{v,\text{now}}]]}`, wrong: [r`K_{v,\text{spec}}`, '1', r`\zeta`] },
      fields: [F('beta', r`\(\beta\)`, (p, A) => A.beta)],
      mistakes: [{ when: (v, p, A) => Math.abs(v.beta * A.beta - 1) < 0.02, say: 'Upside down: the spec over what you have now.' }],
      hints: [(p, A) => r`\(\dfrac{${p.KvSpec}}{${n(A.KvOld)}}\)`],
      working: (p, A) => W({
        given: r`\(K_v=${n(A.KvOld)}\) now, \(${p.KvSpec}\) wanted`,
        need: r`the factor \(\beta\)`,
        formulas: r`\(\beta=\dfrac{K_{v,\text{spec}}}{K_{v,\text{now}}}\)`,
        work: r`\(\beta=\dfrac{${p.KvSpec}}{${n(A.KvOld)}}=${n(A.beta, 4)}\)`,
        therefore: r`The lag must raise the low-frequency gain \(\beta=${n(A.beta, 4)}\) times.`,
      }),
    },
    {
      id: 'pole', title: '(c) Lag pole',
      do: p => r`The lag zero is at \(s=-${p.z}\). Where does the pole go?`,
      formula: { name: 'Lag gain at s = 0', tex: r`G_c(0)=K_c\dfrac{z}{[[p]]}\approx[[\beta]]\quad(K_c\approx1)`, wrong: [r`\tfrac{1}{\beta}`, 'z', r`\zeta`] },
      derivation: r`Prof. Schwartz writes the lag as \(\dfrac{Ts+1}{\beta Ts+1}=\dfrac1\beta\cdot\dfrac{s+1/T}{s+1/(\beta T)}\) (notes p.67): zero at \(1/T\), pole \(\beta\) times closer to the origin. With the \(1/\beta\) absorbed into \(K_c\approx\beta\cdot\tfrac1\beta=1\), the lag's gain at \(s=0\) is \(z/p=\beta\).`,
      fields: [F('pl', r`pole at \(s=-p\), \(p=\)`, (p, A) => A.pl, { tol: { rel: 0.01 } })],
      mistakes: [{ when: (v, p, A) => Math.abs(v.pl - p.z * A.beta) < 0.01 * p.z * A.beta, say: r`A lag pole is closer to the origin than its zero: \(p=z/\beta\).` }],
      hints: [(p, A) => r`\(p=\dfrac{${p.z}}{${n(A.beta, 4)}}\)`],
      working: (p, A) => W({
        given: r`zero \(z=${p.z}\), \(\beta=${n(A.beta, 4)}\)`,
        need: r`the lag pole \(p\)`,
        formulas: r`\(\dfrac{z}{p}=\beta\ \Rightarrow\ p=\dfrac{z}{\beta}\)`,
        work: r`\(p=\dfrac{${p.z}}{${n(A.beta, 4)}}=${n(A.pl, 4)}\)`,
        therefore: r`\(G_c(s)=K_c\dfrac{s+${p.z}}{s+${n(A.pl, 4)}}\).`,
      }),
      draws: 'The lag zero and pole are placed (see the close-up).', pulse: ['zoom'],
    },
    {
      id: 'lagAng', title: '(c) Angle of the lag at s₁',
      do: r`What angle does the lag add at \(s_1\)? Is it small enough to leave \(s_1\) on the locus?`,
      formula: { name: 'Angle of the lag', tex: r`\angle G_c(s_1)=\theta_z-[[\theta_p]]`, wrong: [r`\theta_z`, r`180^\circ`, r`\zeta`] },
      derivation: r`The angle condition decides whether \(s_1\) is on the locus. The plant alone gives exactly \(-180^\circ\) at \(s_1\); the lag adds \(\theta_z-\theta_p\). Under about \(5^\circ\), the locus through \(s_1\) moves only a little (notes p.69: "phase contribution about \(5^\circ\)").`,
      fields: [
        F('thz', r`\(\theta_z\)`, (p, A) => A.thz, { unit: '°', tol: { abs: 0.02 } }),
        F('thp', r`\(\theta_p\)`, (p, A) => A.thp, { unit: '°', tol: { abs: 0.02 } }),
        F('lagAng', r`\(\angle G_c(s_1)\)`, (p, A) => A.lagAng, { unit: '°', tol: { abs: 0.03 } }),
      ],
      mistakes: [{ when: (v, p, A) => Math.abs(v.lagAng + A.lagAng) < 0.03, say: r`The zero is further from the origin, so seen from \(s_1\) its angle is the <i>smaller</i> one: \(\theta_z-\theta_p\) is negative.` }],
      hints: [(p, A) => r`From \(-${p.z}\) to \(s_1\): \(${n(A.s1re)}+${p.z}=${n(A.s1re + p.z, 4)}\) across, \(${n(A.s1im, 4)}\) up: second quadrant.`, 'The two angles differ only in the second decimal place: keep four figures.'],
      working: (p, A) => W({
        given: r`\(s_1=${n(A.s1re)}+j${n(A.s1im, 5)}\), zero \(-${p.z}\), pole \(-${n(A.pl, 4)}\)`,
        need: r`\(\theta_z\), \(\theta_p\) and the lag angle at \(s_1\)`,
        formulas: [r`\(\theta=180^\circ-\tan^{-1}\dfrac{\omega_d}{\sigma-c}\) from \(-c\) (second quadrant)`, r`\(\angle G_c(s_1)=\theta_z-\theta_p\)`],
        work: [
          r`\(\theta_z=${angTex(A.s1re + p.z, A.s1im)}=${n(A.thz, 6)}^\circ\)`,
          r`\(\theta_p=${angTex(A.s1re + A.pl, A.s1im)}=${n(A.thp, 6)}^\circ\)`,
          r`\(\angle G_c(s_1)=${n(A.thz, 6)}^\circ-${n(A.thp, 6)}^\circ=${n(A.lagAng, 3)}^\circ\)`,
          r`\(|${n(A.lagAng, 3)}^\circ|\lt5^\circ\): acceptable`,
        ],
        therefore: r`The lag adds only \(${n(A.lagAng, 3)}^\circ\) at \(s_1\): the poles will barely move.`,
      }),
    },
    {
      id: 'Kc', title: '(d) Kc from the magnitude condition',
      do: r`What \(K_c\) satisfies the magnitude condition at \(s_1\)?`,
      formula: { name: 'Magnitude condition with a compensator', tex: r`K_c=\dfrac{|s_1|\,|s_1+a|\,|s_1+p|}{[[K_g]]\,[[|s_1+z|]]}`, wrong: ['1', '|s_1-z|', r`\beta`] },
      fields: [
        F('mz', r`\(|s_1+z|\)`, (p, A) => A.mz, { tol: { rel: 0.001 } }),
        F('mp', r`\(|s_1+p|\)`, (p, A) => A.mp, { tol: { rel: 0.001 } }),
        F('Kc', r`\(K_c\)`, (p, A) => A.Kc, { tol: { rel: 0.003 } }),
      ],
      mistakes: [{ when: (v, p, A) => Math.abs(v.Kc - 1) < 1e-6 && Math.abs(A.Kc - 1) > 0.003, say: r`Close (Ogata rounds it to 1), but work it out: \(|s_1+p|\) and \(|s_1+z|\) differ by about 1%.` }],
      hints: [(p, A) => r`\(|s_1|=|s_1+${p.a}|=${n(A.m0, 4)}\). The other two by Pythagoras, with five figures.`, 'Pole distances on top; the plant gain and the zero distance underneath.'],
      working: (p, A) => W({
        given: r`\(s_1=${n(A.s1re)}+j${n(A.s1im, 5)}\); poles \(0,\ -${p.a},\ -${n(A.pl, 4)}\); zero \(-${p.z}\); \(K_g=${p.Kg}\)`,
        need: r`\(K_c\)`,
        formulas: [r`magnitude condition: \(\left|K_c\dfrac{s_1+z}{s_1+p}\,G(s_1)\right|=1\)`,r`\(K_c=\dfrac{|s_1|\,|s_1+a|\,|s_1+p|}{K_g\,|s_1+z|}\)`, r`\(|s_1+c|=\sqrt{(c-\sigma)^2+\omega_d^2}\)`],
        work: [
          r`\(|s_1|=${distTex(A.sig, A.wd, A.m0)}\)`,
          r`\(|s_1+${p.a}|=${distTex(p.a - A.sig, A.wd, A.ma)}\)`,
          r`\(|s_1+${n(A.pl, 4)}|=${distTex(A.pl - A.sig, A.wd, A.mp)}\)`,
          r`\(|s_1+${p.z}|=${distTex(p.z - A.sig, A.wd, A.mz)}\)`,
          r`\(K_c=\dfrac{${n(A.m0, 5)}\times${n(A.ma, 5)}\times${n(A.mp, 5)}}{${p.Kg}\times${n(A.mz, 5)}}=${n(A.Kc, 5)}\)`,
        ],
        therefore: r`\(K_c=${n(A.Kc, 5)}\approx1\), as expected for a lag.`,
      }),
    },
    {
      id: 'KvNew', title: '(d) New Kv',
      do: p => r`What is \(K_v\) with the lag in place? Does it meet ${p.KvSpec}?`,
      formula: { name: 'Kv with the lag', tex: r`K_v=\lim_{s\to0}s\,G_c(s)G(s)=\dfrac{K_c\,[[z]]\,K_g}{[[p]]\,a}`, wrong: ['1', r`\beta^2`, r`\zeta`] },
      fields: [F('KvNew', r`\(K_v\)`, (p, A) => A.KvNew, { unit: 's⁻¹', tol: { rel: 0.004 } })],
      hints: [(p, A) => r`\(K_c\cdot\dfrac{z}{p}\cdot\dfrac{K_g}{a}=${n(A.Kc, 5)}\times${n(A.beta, 4)}\times${n(A.KvOld)}\)`],
      working: (p, A) => W({
        given: r`\(K_c=${n(A.Kc, 5)}\), \(z=${p.z}\), \(p=${n(A.pl, 4)}\), \(K_g=${p.Kg}\), \(a=${p.a}\)`,
        need: r`the new \(K_v\)`,
        formulas: r`\(K_v=\lim_{s\to0}s\,K_c\dfrac{s+z}{s+p}\cdot\dfrac{K_g}{s(s+a)}=\dfrac{K_cz\,K_g}{p\,a}\)`,
        work: [
          r`\(K_v=\dfrac{${n(A.Kc, 5)}\times${p.z}\times${p.Kg}}{${n(A.pl, 4)}\times${p.a}}\)`,
          r`\(\phantom{K_v}=\dfrac{${n(A.Kc * p.z * p.Kg, 4)}}{${n(A.pl * p.a, 4)}}=${n(A.KvNew, 4)}\ \text{s}^{-1}\)`,
        ],
        therefore: r`\(K_v=${n(A.KvNew, 4)}\ \text{s}^{-1}\ge${p.KvSpec}\): the error spec is met.`,
      }),
      draws: 'The ramp error with the lag is plotted.', pulse: ['ramp'],
    },
    {
      id: 'charEq', title: '(e) Closed-loop characteristic equation',
      do: r`Write the compensated closed-loop characteristic equation as a cubic.`,
      formula: { name: 'Closed loop with the lag', tex: r`s(s+a)(s+p)+[[K_cK_g]](s+z)=0`, wrong: ['K_g', 'K_c', r`\beta`] },
      fields: [Grid('coefficients', 4, [{ given: '1' }, F('q2', '', (p, A) => A.cp[1], { tol: { rel: 0.0005 } }), F('q1', '', (p, A) => A.cp[2], { tol: { rel: 0.001 } }), F('q0', '', (p, A) => A.cp[3], { tol: { rel: 0.002 } })], { heads: ['s³', 's²', 's¹', 's⁰'], short: 'coefficients' })],
      hints: [(p, A) => r`\(s(s+${p.a})(s+${n(A.pl, 4)})+${n(A.Kc * p.Kg, 5)}(s+${p.z})\). Expand the product first.`],
      working: (p, A) => W({
        given: r`\(K_c=${n(A.Kc, 5)}\), \(G_cG=\dfrac{${n(A.Kc * p.Kg, 5)}(s+${p.z})}{s(s+${p.a})(s+${n(A.pl, 4)})}\)`,
        need: r`the characteristic cubic`,
        formulas: r`\(1+G_cG=0\ \Rightarrow\ s(s+a)(s+p)+K_cK_g(s+z)=0\)`,
        work: [
          r`\(s(s+${p.a})(s+${n(A.pl, 4)})=s^3+${n(p.a + A.pl, 5)}s^2+${n(p.a * A.pl, 4)}s\)`,
          r`\(${n(A.Kc * p.Kg, 5)}(s+${p.z})=${n(A.Kc * p.Kg, 5)}s+${n(A.Kc * p.Kg * p.z, 4)}\)`,
          r`sum: \(s^3+${n(A.cp[1], 5)}s^2+${n(A.cp[2], 5)}s+${n(A.cp[3], 4)}=0\)`,
        ],
        therefore: r`\(s^3+${n(A.cp[1], 5)}s^2+${n(A.cp[2], 5)}s+${n(A.cp[3], 4)}=0\).`,
      }),
    },
    {
      id: 'cl', title: '(e) New closed-loop poles',
      do: r`Where are the closed-loop poles now? Did the dominant pair move appreciably?`,
      formula: { name: 'Sum of the closed-loop poles', tex: r`\begin{gathered}\sum\text{closed-loop poles}=-[[a_1]]\\\text{(the }s^2\text{ coefficient of the monic cubic)}\end{gathered}`, wrong: ['a_0', 'a_3', '1'] },
      fields: [
        F('re', r`pair: Re`, (p, A) => A.re, { tol: { abs: 0.003 } }),
        F('im', r`Im (\(\pm\))`, (p, A) => A.im, { tol: { abs: 0.003 } }),
        F('third', r`third pole at \(s=\)`, (p, A) => A.third, { tol: { abs: 0.0003 } }),
      ],
      mistakes: [
        { when: (v, p) => Math.abs(v.third + p.z) < 1e-4, say: (v, p) => r`That is the lag zero itself. The third closed-loop pole sits just to the left of \(-${p.z}\).` },
        { when: (v, p, A) => Math.abs(v.re - A.s1re) < 1e-4 && Math.abs(A.re - A.s1re) > 0.003, say: 'The poles moved a little: solve the cubic (calculator equation solver) rather than reusing the old ones.' },
      ],
      hints: [
        r`A calculator's cubic solver does it. Or: the third root is near \(-z\); divide it out and solve the quadratic that is left.`,
        (p, A) => r`Check: the three roots add to \(-${n(A.cp[1], 5)}\).`,
      ],
      working: (p, A) => W({
        given: r`\(s^3+${n(A.cp[1], 5)}s^2+${n(A.cp[2], 5)}s+${n(A.cp[3], 4)}=0\)`,
        need: r`the closed-loop poles`,
        formulas: [r`roots of the cubic (equation solver)`, r`check: sum of roots \(=-a_1\)`],
        work: [
          r`roots: \(${n(A.re, 5)}\pm j${n(A.im, 5)}\) and \(${n(A.third, 4)}\)`,
          r`check: \(2(${n(A.re, 5)})+(${n(A.third, 4)})=${n(2 * A.re + A.third, 5)}=-${n(A.cp[1], 5)}\)`,
          r`before: \(${n(A.s1re)}\pm j${n(A.s1im, 5)}\); shift \(${n(Math.hypot(A.re - A.s1re, A.im - A.s1im), 2)}\), about \(${n(100 * Math.hypot(A.re - A.s1re, A.im - A.s1im) / A.wn, 2)}\%\) of \(\omega_n\)`,
        ],
        therefore: r`The dominant poles are \(${n(A.re, 4)}\pm j${n(A.im, 4)}\) (not appreciably moved) and the third pole is at \(${n(A.third, 4)}\), next to the zero.`,
      }),
      draws: 'The new closed-loop poles are marked, and the step responses compared.', pulse: ['sp', 'zoom', 'step'],
    },
    {
      id: 'sketch', title: 'Sketch the compensated root locus',
      do: (p, A) => r`Sketch the root locus of \(K_c\dfrac{s+${p.z}}{s+${n(A.pl, 4)}}\cdot\dfrac{${p.Kg}}{s(s+${p.a})}\) as \(K_c\) varies.`,
      formula: { name: 'Asymptotes', tex: r`\sigma_a=\dfrac{\sum\text{poles}-\sum\text{zeros}}{[[n-m]]},\qquad\theta_k=\dfrac{(2k+1)\,180^\circ}{[[n-m]]}`, wrong: ['n+m', 'n', 'm'] },
      fields: [Sketch('locus', 'Draw the compensated locus', 'sp', compBranches, VIEW)],
      hints: [
        (p, A) => r`Two asymptotes at \(\pm90^\circ\) from \(\sigma_a=${n((-p.a - A.pl + p.z) / 2, 4)}\): almost the old \(-${n(p.a / 2)}\).`,
        (p, A) => r`On the real axis: from \(0\) to \(-${n(A.pl, 4)}\) (too small to see here) and from \(-${p.z}\) to \(-${p.a}\). The branches meet near \(-${n(p.a / 2)}\) and leave vertically through the old poles.`,
      ],
      working: (p, A) => {
        const sa = (-p.a - A.pl + p.z) / 2;
        return W({
          given: r`poles \(0,\ -${n(A.pl, 4)},\ -${p.a}\); zero \(-${p.z}\)`,
          need: r`the compensated root locus`,
          formulas: [r`\(\sigma_a=\dfrac{\sum\text{poles}-\sum\text{zeros}}{n-m}\)`, r`\(\theta_k=\dfrac{(2k+1)180^\circ}{n-m}\)`, r`real axis: on the locus where the count to the right is odd`],
          work: [
            r`\(n-m=3-1=2\): \(\theta=\pm90^\circ\)`,
            r`\(\sigma_a=\dfrac{0-${n(A.pl, 4)}-${p.a}+${p.z}}{2}=${n(sa, 4)}\)`,
            r`real axis: \(0\) to \(-${n(A.pl, 4)}\), and \(-${p.z}\) to \(-${p.a}\)`,
            r`near the origin: the branches from \(0\) and \(-${n(A.pl, 4)}\) meet, circle round the zero and rejoin the axis left of it`,
            r`there one branch ends on the zero \(-${p.z}\); the other runs left toward \(-${n(p.a / 2)}\)`,
          ],
          therefore: r`At the scale of \(s_1\) the locus is the old one: the real axis from \(0\) to \(-${p.a}\), a break-away near \(-${n(p.a / 2)}\), and vertical branches along \(\sigma\approx${n(sa, 3)}\) through \(${n(A.re, 3)}\pm j${n(A.im, 3)}\).`,
        });
      },
      draws: 'The true compensated locus is laid over your sketch.', pulse: ['sp'],
    },
  ],

  plots: [
    {
      id: 'sp', title: 's-plane', h: 380, measure: true, hover: 's',
      snaps: ({ A, done }) => (done('poles') ? [s1Of(A)] : []),
      loop: ({ p, A }) => ({ poles: [C(0), C(-p.a), C(-A.pl)], zeros: [C(-p.z)], k: p.Kg }), gauges: { after: 'cl' },
      legend: [['--locus', 'locus, plant alone'], ['--a', 'compensated locus'], ['--d', 'new closed-loop poles']],
      draw(cv, { p, A, done, current, answer }) {
        const vw = VIEW(p, A), f = frame(cv, vw.x, vw.y, { xl: 'σ', equal: true });
        if (current !== 'sketch') drawBranches(f, memo(`a5q1p${p.a}`, () => locusBranches([1], plantDen(p), 1e-3, 1e4, 400)), css('--locus'), 2, 1.5);
        if (done('sketch')) {
          const mine = answer('locus');
          (Array.isArray(mine) ? mine : []).forEach(s => line(f, s.map(q => q[0]), s.map(q => q[1]), css('--a'), 2));
          drawBranches(f, compBranches(p, A), css('--a'), 1.6, 1.5);
        }
        if (done('poles')) zetaRay(f, A.zeta, css('--axis'));
        mark(f, 0, 0, 'x', css('--b')); mark(f, -p.a, 0, 'x', css('--b'));
        if (done('pole')) { mark(f, -p.z, 0, 'o', css('--c'), 4); text(f, -p.z, 0, 'lag (see close-up)', css('--c'), 6, 16); }
        [1, -1].forEach(sg => mark(f, A.s1re, sg * A.s1im, 'target', css('--target')));
        if (done('cl')) [[A.re, A.im], [A.re, -A.im], [A.third, 0]].forEach(q => mark(f, q[0], q[1], 'dot', css('--d'), 5));
        return f;
      },
    },
    {
      id: 'zoom', title: 'Close-up near the origin', h: 220, hover: 's',
      legend: [['--b', 'plant pole'], ['--warn', 'lag pole'], ['--c', 'lag zero'], ['--d', 'third closed-loop pole']],
      draw(cv, { p, A, done }) {
        const f = frame(cv, [-2.6 * p.z, 0.8 * p.z], [-0.9 * p.z, 0.9 * p.z], { xl: 'σ', equal: true, maxH: 260 });
        mark(f, 0, 0, 'x', css('--b'));
        if (!done('pole')) { note(f, 'The lag zero and pole appear here.'); return f; }
        if (done('sketch')) drawBranches(f, compBranches(p, A), css('--a'), 1.6, 0.2 * p.z);
        mark(f, -A.pl, 0, 'x', css('--warn')); mark(f, -p.z, 0, 'o', css('--c'));
        text(f, -p.z, 0, `−${nt(p.z)}`, css('--c'), -14, 18); text(f, -A.pl, 0, `−${nt(A.pl, 3)}`, css('--warn'), -10, -10);
        if (done('cl')) { mark(f, A.third, 0, 'dot', css('--d'), 5); text(f, A.third, 0, `${nt(A.third, 4)}`, css('--d'), -30, -10); }
        return f;
      },
    },
    {
      id: 'ramp', title: 'Error following a unit ramp', h: 200, hover: 'time',
      legend: [['--locus', 'plant alone'], ['--a', 'with the lag']],
      draw(cv, { p, A, done }) {
        const T = Math.min(200, 5 / Math.abs(A.third)), N = 3000;
        const e0 = sim([p.Kg], padd(plantDen(p), [p.Kg]), t => t, T, N);
        const ser = [];
        if (done('KvOld')) ser.push({ y: e0.Y.map((y, i) => e0.T[i] - y), col: css('--locus'), w: 2 });
        if (done('KvNew')) {
          const num = pscale([1, p.z], A.Kc * p.Kg), e1 = sim(num, A.cp, t => t, T, N);
          ser.push({ y: e1.Y.map((y, i) => e1.T[i] - y), col: css('--a') });
        }
        const f = timePlot(cv, e0.T, ser.length ? ser : [{ y: e0.T.map(() => 0), col: css('--axis'), w: 1 }], { lo: 0, hi: 1.25 / A.KvOld, clamp: [-0.2, 2 / A.KvOld] });
        if (!done('KvOld')) note(f, 'Appears with the present Kv.');
        else text(f, T, 1 / A.KvOld, `1/Kv = ${nt(1 / A.KvOld, 3)}`, css('--locus'), -8, -6, 'right');
        return f;
      },
    },
    {
      id: 'step', title: 'Closed-loop step response', h: 180, hover: 'time',
      legend: [['--locus', 'plant alone'], ['--a', 'with the lag']],
      draw(cv, { p, A, done }) {
        const T = 8 / A.sig, s0 = sim([p.Kg], padd(plantDen(p), [p.Kg]), () => 1, T, 1500);
        const ser = [{ y: s0.T.map(() => 1), col: css('--axis'), w: 1, dash: [4, 4] }, { y: s0.Y, col: css('--locus'), w: 2.5 }];
        if (done('cl')) ser.push({ y: sim(pscale([1, p.z], A.Kc * p.Kg), A.cp, () => 1, T, 1500).Y, col: css('--a') });
        return timePlot(cv, s0.T, ser, { hi: 1.4, clamp: [-0.5, 2] });
      },
    },
  ],

  remember: [
    r`Lag by root locus (notes p.67): keep the transient, raise \(K_v\). \(\beta=K_{v,\text{spec}}/K_{v,\text{now}}\).`,
    r`Zero and pole near the origin, \(z/p=\beta\), zero well inside \(|s_1|\): the lag's angle at \(s_1\) stays under \(5^\circ\).`,
    r`Magnitude condition gives \(K_c\approx1\); then \(K_v=K_c\,\beta\,K_{v,\text{now}}\).`,
    r`Cost: a slow closed-loop pole next to the lag zero. Small residue, but a slow tail in the response.`,
  ],
};
