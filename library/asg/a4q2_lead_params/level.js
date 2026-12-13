// Assignment 4, Q2: lead compensator K (T1 s + 1)/(T2 s + 1) in front of Kg / (s (s+a)), unity feedback; find K, T1, T2
// for given zeta and wn. Route: the zero cancels the slow plant pole (T1 = 1/a), the angle condition places the pole,
// the magnitude condition gives K, and the closed-loop characteristic equation checks all three.
import {
  F, Pt, Sketch, GRAPH, W, n, nt, dg, pick, C, padd, roots, sim, memo, rad, cabs, csub, locusBranches,
  frame, line, note, mark, zetaRay, wnCircle, css, timePlot, drawBranches,
} from '../../../playground/kit.js';
import { angTex, distTex, ray } from '../lead_common.js';

const r = String.raw;

function solve(p) {
  const sig = p.zeta * p.wn, wd = p.wn * Math.sqrt(1 - p.zeta * p.zeta), s1 = [-sig, wd];
  const ang0 = 180 - Math.atan2(wd, sig) * 180 / Math.PI, anga = Math.atan2(wd, p.a - sig) * 180 / Math.PI;
  const angG = -(ang0 + anga), phi = ang0 + anga - 180;
  const T1 = 1 / p.a, thz = anga;                         // zero on the plant pole at -a
  const thp = thz - phi;                                    // = 180 - ang0
  const pp = sig + wd / Math.tan(rad(thp)), T2 = 1 / pp;
  const m0 = cabs(s1), mp = cabs(csub(s1, C(-pp)));
  const Kloop = m0 * mp, K = Kloop * T2 / (T1 * p.Kg);
  return {
    sig, wd, s1re: -sig, s1im: wd, ang0, anga, angG, phi, T1, thz, thp, pp, T2, m0, mp, Kloop, K,
    a1: 1 / T2, a0: K * T1 * p.Kg / T2, Kv: K * p.Kg / p.a, Kc: K * T1 / T2,
  };
}

const VIEW = (p, A) => ({ x: [-Math.max(1.5 * A.pp, 1.7 * p.wn), Math.max(1, 0.3 * p.wn)], y: [-1.3 * p.wn, 1.3 * p.wn] });
const s1Of = A => [A.s1re, A.s1im];
const ptTol = p => ({ r: Math.max(0.08, 0.04 * p.wn) });
const compBranches = (p, A) => memo(`a4q2c${A.pp}`, () => locusBranches([1], [1, A.pp, 0], 1e-2, 1e4, 400));
const cf = x => (Math.abs(x - 1) < 1e-9 ? '' : n(x));   // a coefficient, with 1 left out
const plantTex = p => r`\dfrac{${p.Kg}}{s(s+${p.a})}`;

export default {
  id: 'a4q2',
  title: 'Lead: K, T1 and T2 for ζ and ωn',
  source: 'Assignment 4, Q2 · lead by root locus: notes p.58-61',
  tagline: 'Three unknowns, three facts: the zero cancels the slow pole, the angle condition puts the pole, the magnitude condition gives K.',
  params: {
    pdf: { Kg: 10, a: 1, zeta: 0.5, wn: 3 },
    remix: rng => {
      const p = { Kg: pick(rng, [2, 4, 5, 10, 20]), a: pick(rng, [0.5, 1, 2]), zeta: pick(rng, [0.5, 0.6, 0.707]), wn: pick(rng, [2, 3, 4, 5]) };
      const A = solve(p);
      return A.pp > 1.4 * p.a && A.phi > 8 && A.phi < 70 && A.K > 0 ? p : null;
    },
  },
  // No published solution: computed (zero on the plant pole). The same design as 0.9 (s+1)/(s+3).
  key: { s1re: -1.5, s1im: 2.598, angG: -220.89, phi: 40.89, T1: 1, thp: 60, pp: 3, T2: 0.3333, K: 0.3, a1: 3, a0: 9 },
  solve,

  problem: p => dg.loop({ blocks: ['K (T1 s + 1)/(T2 s + 1)', { n: `${p.Kg}`, d: `s(s+${p.a})` }] })
    + r`<p>Determine \(K\), \(T_1\) and \(T_2\) so that the dominant closed-loop poles have \(\zeta=${p.zeta}\) and \(\omega_n=${p.wn}\) rad/s.
      Put the compensator zero on the plant's pole at \(s=-${p.a}\), so the closed loop stays second order.</p>
      <p>Find <b>(a)</b> the desired poles; <b>(b)</b> the plant's angle at \(s_1\) and the angle deficiency; <b>(c)</b> \(T_1\); <b>(d)</b> the compensator pole and \(T_2\);
      <b>(e)</b> \(K\) from the magnitude condition; <b>(f)</b> check with the closed-loop characteristic equation. Then sketch the compensated root locus.</p>`,

  intro: (p, A) => r`With gain alone the complex poles of \(${plantTex(p)}\) slide along the vertical line \(\sigma=-${n(p.a / 2)}\): you can pick \(\zeta\) or \(\omega_n\), not both.
    The spec \(\zeta=${p.zeta}\), \(\omega_n=${p.wn}\) puts the poles at \(${n(A.s1re)}\pm j${n(A.s1im)}\), off that line, so a compensator must bend the locus.
    The cleanest lead puts its zero on the slow plant pole: the pole is replaced by a faster one, the loop stays second order, and \(K\), \(T_1\), \(T_2\) follow from one angle and one length.`,
  insights: {
    desired: (p, A) => r`The target. The gain-alone locus is the line \(\sigma=-${n(p.a / 2)}\); the target sits at \(\sigma=${n(A.s1re)}\), so gain alone cannot reach it.`,
    plantAngle: (p, A) => r`\(\angle G(s_1)=${n(A.angG)}^\circ\), not \(-180^\circ\): \(s_1\) is off the gain-alone locus by \(${n(A.phi)}^\circ\).`,
    phi: (p, A) => r`The compensator must add \(+${n(A.phi)}^\circ\) at \(s_1\): a lead, zero nearer the origin than its pole.`,
    T1: (p, A) => r`\(T_1=${n(A.T1)}\) s puts the zero on the plant pole at \(-${p.a}\). They cancel: the slow plant pole stops slowing the loop, and the compensator pole takes its place further left.`,
    pole: (p, A) => r`Pole at \(-${n(A.pp)}\): the loop is now \(\dfrac{\text{gain}}{s(s+${n(A.pp)})}\), whose locus is the vertical line \(\sigma=-${n(A.pp / 2)}\), exactly through \(s_1\).`,
    K: (p, A) => r`\(K=${n(A.K)}\) slides the poles up that line to \(\omega_n=${p.wn}\). The design is \(G_c(s)=${n(A.K)}\,\dfrac{${cf(A.T1)}s+1}{${n(A.T2)}s+1}=${n(A.Kc)}\,\dfrac{s+${p.a}}{s+${n(A.pp)}}\); \(K_v=${n(A.Kv)}\ \text{s}^{-1}\).`,
    check: (p, A) => r`\(s^2+${n(A.a1)}s+${n(A.a0)}\) is exactly \(s^2+2\zeta\omega_ns+\omega_n^2\) with \(\zeta=${p.zeta}\), \(\omega_n=${p.wn}\): the graphical design and the algebra agree. (The cancelled pole at \(-${p.a}\) is still a closed-loop pole, but the zero on top of it hides it from the output.)`,
    sketch: r`The compensated locus is a vertical line through \(s_1\): every gain gives the same decay rate \(\sigma\), and \(K\) only picks \(\omega_n\). The lead moved that line left.`,
  },

  steps: [
    {
      id: 'desired', title: '(a) Desired closed-loop poles',
      do: p => r`Turn the spec \(\zeta=${p.zeta},\ \omega_n=${p.wn}\) into a point \(s_1\) on the \(s\)-plane.`,
      formula: { name: 'Poles from ζ and ωn', tex: r`s_1=-[[\zeta\omega_n]]\pm j\,\omega_n\sqrt{[[1-\zeta^2]]}`, wrong: [r`\omega_n`, r`1+\zeta^2`, r`2\zeta`] },
      fields: [F('s1re', 'Re', (p, A) => A.s1re), F('s1im', 'Im', (p, A) => A.s1im)],
      mistakes: [{ when: (v, p, A) => Math.abs(v.s1re - A.sig) < 0.02, say: 'Left half plane: the real part is negative.' }],
      hints: [r`Graphically: where the \(\zeta\) line (angle \(\cos^{-1}\zeta\) from the negative real axis) meets the circle of radius \(\omega_n\).`, p => r`Real part \(-${p.zeta}\cdot${p.wn}\); imaginary part \(${p.wn}\sqrt{1-${p.zeta}^2}\).`],
      working: (p, A) => W({
        given: r`\(\zeta=${p.zeta}\), \(\omega_n=${p.wn}\) rad/s`,
        need: r`the desired closed-loop poles \(s_1\)`,
        formulas: r`\(s_1=-\zeta\omega_n\pm j\,\omega_n\sqrt{1-\zeta^2}\)`,
        work: [
          r`\(\sigma=\zeta\omega_n=${p.zeta}\times${p.wn}=${n(A.sig)}\)`,
          r`\(\omega_d=${p.wn}\sqrt{1-${p.zeta}^2}=${p.wn}\times${n(Math.sqrt(1 - p.zeta * p.zeta))}=${n(A.wd)}\)`,
        ],
        therefore: r`The desired poles are \(s_1=${n(A.s1re)}\pm j${n(A.s1im)}\).`,
      }),
      draws: 'The target poles are on the s-plane. The grey locus (gain alone) misses them.', pulse: ['sp', 'step'],
    },
    {
      id: 'plantAngle', title: '(b) Angle of the plant at s₁',
      do: r`Measure the angle of the vector from each plant pole to \(s_1\) with the protractor. What is \(\angle G(s_1)\)?`,
      formula: { name: 'Angle of G at a point', tex: r`\begin{gathered}\angle G(s_1)=\sum\angle(\text{from }[[\text{zeros}]])\\-\sum\angle(\text{from }[[\text{poles}]])\end{gathered}`, wrong: [r`\text{gains}`, r`\text{asymptotes}`] },
      fields: [
        F('ang0', 'from the pole at 0', (p, A) => A.ang0, { unit: '°', tol: { abs: 0.6 }, graph: GRAPH.angle, mod: 360 }),
        F('anga', p => `from the pole at −${p.a}`, (p, A) => A.anga, { unit: '°', tol: { abs: 0.6 }, graph: GRAPH.angle, mod: 360 }),
        F('angG', r`\(\angle G(s_1)\)`, (p, A) => A.angG, { unit: '°', tol: { abs: 0.8 }, graph: { abs: 3 }, mod: 360 }),
      ],
      hints: [(p, A) => r`From 0 the vector is \((${n(A.s1re)},\ ${n(A.s1im)})\): second quadrant, so \(180^\circ-\tan^{-1}(${n(A.s1im)}/${n(A.sig)})\).`, 'No zeros: the angle of G is minus the sum of the pole angles.'],
      working: (p, A) => W({
        given: r`\(s_1=${n(A.s1re)}+j${n(A.s1im)}\); plant poles \(0,\ -${p.a}\), no zeros`,
        need: r`the angle from each plant pole to \(s_1\), and \(\angle G(s_1)\)`,
        formulas: [r`angle of a vector \((\Delta x,\Delta y)\): \(\tan^{-1}\dfrac{\Delta y}{\Delta x}\) (add \(180^\circ\) in the 2nd quadrant)`, r`\(\angle G(s_1)=-(\theta_0+\theta_a)\)`],
        work: [
          r`\(\theta_0\): vector \((${n(A.s1re)},\ ${n(A.wd)})\), \(\theta_0=${angTex(A.s1re, A.wd)}=${n(A.ang0)}^\circ\)`,
          r`\(\theta_a\): vector \((${n(p.a - A.sig)},\ ${n(A.wd)})\), \(\theta_a=${angTex(p.a - A.sig, A.wd)}=${n(A.anga)}^\circ\)`,
          r`\(\angle G(s_1)=-(${n(A.ang0)}^\circ+${n(A.anga)}^\circ)=${n(A.angG)}^\circ\)`,
        ],
        therefore: r`\(\angle G(s_1)=${n(A.angG)}^\circ\), not \(-180^\circ\): \(s_1\) is not on the gain-alone locus.`,
      }),
      draws: 'The vectors from the plant poles are drawn with their angles.', pulse: ['sp'],
    },
    {
      id: 'phi', title: '(b) Angle deficiency',
      do: r`The angle condition needs \(-180^\circ\) at \(s_1\). How many degrees must the compensator add?`,
      formula: { name: 'Angle deficiency', tex: r`\phi_{def}=-180^\circ-[[\angle G(s_1)]]`, wrong: [r`\angle G(0)`, r`180^\circ`, r`\phi_m`] },
      fields: [F('phi', r`\(\phi_{def}\)`, (p, A) => A.phi, { unit: '°', tol: { abs: 0.8 }, graph: { abs: 3 } })],
      hints: [(p, A) => r`\(-180^\circ-(${n(A.angG)}^\circ)\)`],
      working: (p, A) => W({
        given: r`\(\angle G(s_1)=${n(A.angG)}^\circ\)`,
        need: r`the angle deficiency \(\phi_{def}\)`,
        formulas: [r`angle condition: \(\angle G_c(s_1)+\angle G(s_1)=-180^\circ\)`, r`\(\phi_{def}=-180^\circ-\angle G(s_1)\)`],
        work: r`\(\phi_{def}=-180^\circ-(${n(A.angG)}^\circ)=${n(A.phi)}^\circ\)`,
        therefore: r`The compensator must add \(+${n(A.phi)}^\circ\) at \(s_1\).`,
      }),
    },
    {
      id: 'T1', title: '(c) T₁: the zero on the plant pole',
      do: p => r`The compensator zero goes on the plant pole at \(-${p.a}\). What is \(T_1\)?`,
      formula: { name: 'Zero of (T₁s+1)', tex: r`T_1s+1=0\ \Rightarrow\ s=-[[\tfrac1{T_1}]]`, wrong: [r`T_1`, r`\tfrac1{T_2}`, r`-T_1`] },
      fields: [F('T1', r`\(T_1\)`, (p, A) => A.T1, { unit: 's' })],
      hints: [p => r`\(\frac1{T_1}=${p.a}\).`],
      working: (p, A) => W({
        given: r`plant pole at \(-${p.a}\); compensator zero to cancel it`,
        need: r`\(T_1\)`,
        formulas: r`zero of \(T_1s+1\): \(s=-\tfrac1{T_1}\)`,
        work: [r`\(-\tfrac1{T_1}=-${p.a}\)`, r`\(T_1=\tfrac1{${p.a}}=${n(A.T1)}\) s`],
        therefore: r`\(T_1=${n(A.T1)}\) s; the zero's angle at \(s_1\) equals the plant pole's, \(\theta_z=${n(A.thz)}^\circ\), and the two cancel.`,
      }),
      draws: 'The zero sits on the plant pole: they cancel.', pulse: ['sp'],
    },
    {
      id: 'pole', title: '(d) The compensator pole and T₂',
      do: r`Where must the compensator pole go on the real axis so the angles at \(s_1\) add to \(-180^\circ\)? Click it (the protractor at \(s_1\) measures from the line to the zero), then give its angle and \(T_2\).`,
      formula: { name: 'Lead angle', tex: r`\theta_z-[[\theta_p]]=[[\phi_{def}]]`, wrong: [r`180^\circ`, r`\theta_0`, r`\zeta`] },
      derivation: r`With the zero on the plant pole their angles cancel, so the angle condition is just \(-\theta_0-\theta_p=-180^\circ\): \(\theta_p=180^\circ-\theta_0\). The same as turning the line to the zero by \(\phi_{def}\) and ruling it down to the axis.`,
      fields: [
        Pt('pole', 'Compensator pole', 'sp', (p, A) => [-A.pp, 0], { tol: ptTol, compare: 'x', constrain: () => ({ y: 0 }), protractor: (p, A) => ({ at: s1Of(A), ref: [-p.a, 0] }) }),
        F('thp', r`\(\theta_p\)`, (p, A) => A.thp, { unit: '°', tol: { abs: 0.8 } }),
        F('T2', r`\(T_2\)`, (p, A) => A.T2, { unit: 's', tol: { rel: 0.015 } }),
      ],
      mistakes: [{ when: (v, p, A) => v.pole[0] > -p.a, say: 'A lead pole sits further from the origin than its zero (left of it).' }],
      hints: [(p, A) => r`\(\theta_p=\theta_z-\phi_{def}\). The protractor should read \(\phi_{def}\) on the pole.`, r`The pole is at \(\sigma+\dfrac{\omega_d}{\tan\theta_p}\) to the left of 0, and \(T_2=1/\text{(that distance)}\).`],
      working: (p, A) => W({
        given: r`\(\sigma=${n(A.sig)}\), \(\omega_d=${n(A.wd)}\), \(\theta_z=${n(A.thz)}^\circ\), \(\phi_{def}=${n(A.phi)}^\circ\)`,
        need: r`the pole angle \(\theta_p\), the pole \(-\tfrac1{T_2}\), and \(T_2\)`,
        formulas: [r`\(\theta_z-\theta_p=\phi_{def}\)`, r`right triangle under \(s_1\): \(\tfrac1{T_2}=\sigma+\dfrac{\omega_d}{\tan\theta_p}\)`],
        work: [
          r`\(\theta_p=${n(A.thz)}^\circ-${n(A.phi)}^\circ=${n(A.thp)}^\circ\)`,
          r`\(\tfrac1{T_2}=${n(A.sig)}+\dfrac{${n(A.wd)}}{\tan ${n(A.thp)}^\circ}=${n(A.sig)}+\dfrac{${n(A.wd)}}{${n(Math.tan(rad(A.thp)))}}\)`,
          r`\(\phantom{\tfrac1{T_2}}=${n(A.sig)}+${n(A.pp - A.sig)}=${n(A.pp)}\)`,
          r`\(T_2=\dfrac1{${n(A.pp)}}=${n(A.T2)}\) s`,
        ],
        therefore: r`The pole is at \(-${n(A.pp)}\), so \(T_2=${n(A.T2)}\) s.`,
      }),
      draws: 'The compensator pole is placed: the angles at s₁ now add to −180°.', pulse: ['sp'],
    },
    {
      id: 'K', title: '(e) K from the magnitude condition',
      do: p => r`Measure the distances from the remaining poles to \(s_1\) with the ruler. What \(K\) makes \(|G_c(s_1)G(s_1)|=1\)?`,
      formula: { name: 'Magnitude condition (after the cancellation)', tex: r`\dfrac{K\,T_1\,K_g}{[[T_2]]\,|s_1|\,[[|s_1+\tfrac1{T_2}|]]}=1`, wrong: [r`T_1`, r`|s_1+\tfrac1{T_1}|`, '1'] },
      derivation: (p, A) => r`\(K\dfrac{T_1s+1}{T_2s+1}=K\dfrac{T_1}{T_2}\cdot\dfrac{s+1/T_1}{s+1/T_2}\). With \(1/T_1=${p.a}\) the factor \((s+${p.a})\) cancels the plant's, leaving \(G_cG=\dfrac{KT_1K_g/T_2}{s(s+1/T_2)}\).`,
      fields: [
        F('m0', r`\(|s_1|\)`, (p, A) => A.m0, { tol: { rel: 0.01 }, graph: GRAPH.length }),
        F('mp', r`\(|s_1+\frac1{T_2}|\)`, (p, A) => A.mp, { tol: { rel: 0.015 }, graph: GRAPH.length }),
        F('K', r`\(K\)`, (p, A) => A.K, { tol: { rel: 0.025 }, graph: GRAPH.gain }),
      ],
      mistakes: [
        { when: (v, p, A) => Math.abs(v.K - A.Kc) < 0.02 * A.Kc && Math.abs(A.T1 / A.T2 - 1) > 0.05, say: r`That is the gain in front of \(\frac{s+1/T_1}{s+1/T_2}\). The question's \(K\) multiplies \(\frac{T_1s+1}{T_2s+1}\): multiply by \(T_2/T_1\).` },
        { when: (v, p, A) => Math.abs(v.K - A.K * p.Kg) < 0.03 * A.K * p.Kg, say: p => r`Divide by the plant gain ${p.Kg} too.` },
      ],
      hints: [p => r`\(|s_1|=\omega_n\). The pole distance is \(\sqrt{(\text{horizontal})^2+\omega_d^2}\), or read it with the ruler.`, r`Solve for \(K\): \(K=\dfrac{T_2\,|s_1|\,|s_1+\frac1{T_2}|}{T_1K_g}\).`],
      working: (p, A) => W({
        given: r`\(s_1=${n(A.s1re)}+j${n(A.s1im)}\), \(K_g=${p.Kg}\), \(T_1=${n(A.T1)}\), \(T_2=${n(A.T2)}\)`,
        need: r`\(K\)`,
        formulas: [r`magnitude condition: \(\dfrac{KT_1K_g}{T_2\,|s_1|\,|s_1+\frac1{T_2}|}=1\)`, r`Pythagoras: \(|s_1+c|=\sqrt{(c-\sigma)^2+\omega_d^2}\)`],
        work: [
          r`\(|s_1|=${distTex(A.sig, A.wd, A.m0)}\)`,
          r`\(|s_1+${n(A.pp)}|=${distTex(A.pp - A.sig, A.wd, A.mp)}\)`,
          r`\(K=\dfrac{T_2\,|s_1|\,|s_1+${n(A.pp)}|}{T_1K_g}=\dfrac{${n(A.T2)}\times${n(A.m0)}\times${n(A.mp)}}{${n(A.T1)}\times${p.Kg}}\)`,
          r`\(\phantom{K}=\dfrac{${n(A.T2 * A.m0 * A.mp)}}{${n(A.T1 * p.Kg)}}=${n(A.K)}\)`,
        ],
        therefore: r`\(K=${n(A.K)}\), \(T_1=${n(A.T1)}\) s, \(T_2=${n(A.T2)}\) s: \(G_c(s)=${n(A.K)}\,\dfrac{${cf(A.T1)}s+1}{${n(A.T2)}s+1}\).`,
      }),
      draws: 'The loop is closed with your K: the poles land on the target.', pulse: ['sp', 'step'],
    },
    {
      id: 'check', title: '(f) Check: the characteristic equation',
      do: r`Write the closed-loop characteristic polynomial of the compensated loop (after the cancellation). What are its coefficients?`,
      formula: { name: 'Characteristic equation', tex: r`1+G_cG=0\ \Rightarrow\ s^2+[[\tfrac1{T_2}]]\,s+\dfrac{KT_1K_g}{[[T_2]]}=0`, wrong: [r`T_1`, r`\tfrac1{T_1}`, r`K`] },
      fields: [F('a1', r`coefficient of \(s\)`, (p, A) => A.a1), F('a0', 'constant term', (p, A) => A.a0)],
      hints: [r`Multiply \(1+\dfrac{KT_1K_g/T_2}{s(s+1/T_2)}=0\) through by \(s(s+1/T_2)\).`, r`Compare with \(s^2+2\zeta\omega_ns+\omega_n^2\).`],
      working: (p, A) => W({
        given: r`\(G_cG=\dfrac{KT_1K_g/T_2}{s(s+1/T_2)}\), \(K=${n(A.K)}\), \(T_1=${n(A.T1)}\), \(T_2=${n(A.T2)}\)`,
        need: r`the closed-loop characteristic polynomial, compared with the spec`,
        formulas: [r`\(s(s+\tfrac1{T_2})+\dfrac{KT_1K_g}{T_2}=0\)`, r`spec: \(s^2+2\zeta\omega_ns+\omega_n^2\)`],
        work: [
          r`\(\tfrac1{T_2}=${n(A.a1)}\)`,
          r`\(\dfrac{KT_1K_g}{T_2}=\dfrac{${n(A.K)}\times${n(A.T1)}\times${p.Kg}}{${n(A.T2)}}=${n(A.a0)}\)`,
          r`spec: \(2\zeta\omega_n=2\times${p.zeta}\times${p.wn}=${n(2 * p.zeta * p.wn)}\), \(\omega_n^2=${n(p.wn * p.wn)}\)`,
        ],
        therefore: r`\(s^2+${n(A.a1)}s+${n(A.a0)}=0\) matches \(s^2+2\zeta\omega_ns+\omega_n^2\): the poles are exactly at \(${n(A.s1re)}\pm j${n(A.s1im)}\).`,
      }),
    },
    {
      id: 'sketch', title: 'Sketch the compensated root locus',
      do: r`Sketch the root locus of \(G_c(s)G(s)\) as \(K\) varies. Does it pass through \(s_1\)? Hold the mouse button down and trace every branch.`,
      formula: { name: 'Asymptotes', tex: r`\sigma_a=\dfrac{\sum\text{poles}-\sum\text{zeros}}{[[n-m]]},\qquad\theta_k=\dfrac{(2k+1)\,180^\circ}{[[n-m]]}`, wrong: ['n+m', 'n', 'm'] },
      fields: [Sketch('locus', 'Draw the compensated locus', 'sp', compBranches, VIEW)],
      hints: [(p, A) => r`After the cancellation: poles \(0\) and \(-${n(A.pp)}\), no zeros. Two asymptotes at \(\pm90^\circ\).`, 'The branches meet halfway between the two poles and turn straight up and down.'],
      working: (p, A) => W({
        given: r`after the cancellation: poles \(0,\ -${n(A.pp)}\), no zeros`,
        need: r`the compensated root locus`,
        formulas: [r`\(\sigma_a=\dfrac{\sum\text{poles}-\sum\text{zeros}}{n-m}\), \(\theta_k=\dfrac{(2k+1)180^\circ}{n-m}\)`, r`real axis: on the locus where the count to the right is odd`],
        work: [
          r`\(n-m=2-0=2\): \(\theta=\pm90^\circ\)`,
          r`\(\sigma_a=\dfrac{0-${n(A.pp)}}{2}=${n(-A.pp / 2)}\)`,
          r`real axis: \(0\) to \(-${n(A.pp)}\); break-away at \(${n(-A.pp / 2)}\)`,
        ],
        therefore: r`The locus runs along the axis from \(0\) and \(-${n(A.pp)}\), meets at \(${n(-A.pp / 2)}\) and goes straight up and down along \(\sigma=${n(-A.pp / 2)}\), through \(s_1\).`,
      }),
      draws: 'The compensated locus is laid over your sketch.', pulse: ['sp'],
    },
  ],

  plots: [
    {
      id: 'sp', title: 's-plane: angles to the desired pole', h: 380, measure: true, hover: 's',
      snaps: ({ A, done }) => (done('desired') ? [s1Of(A)] : []),
      loop: ({ p, A }) => ({ poles: [C(0), C(-A.pp)], zeros: [], k: A.T1 * p.Kg / A.T2 }), gauges: { after: 'check' },
      legend: [['--b', 'plant poles'], ['--c', 'compensator zero'], ['--warn', 'compensator pole'], ['--locus', 'locus, gain alone'], ['--a', 'compensated locus'], ['--d', 'closed-loop poles']],
      draw(cv, { p, A, done, current, answer }) {
        const s1 = s1Of(A), vw = VIEW(p, A);
        const f = frame(cv, vw.x, vw.y, { xl: 'σ', equal: true });
        if (current !== 'sketch') drawBranches(f, memo(`a4q2p${p.a}`, () => locusBranches([1], [1, p.a, 0], 1e-2, 1e4, 300)), css('--locus'), 2, 1.5);
        if (done('sketch')) {
          const mine = answer('locus');
          (Array.isArray(mine) ? mine : []).forEach(s => line(f, s.map(q => q[0]), s.map(q => q[1]), css('--a'), 2));
          drawBranches(f, compBranches(p, A), css('--a'), 1.6, 1.5);
        }
        if (done('desired')) { zetaRay(f, p.zeta, css('--axis')); wnCircle(f, p.wn, css('--axis')); }
        if (done('plantAngle')) { ray(f, 0, s1, css('--b')); ray(f, -p.a, s1, css('--b')); }
        if (done('T1')) mark(f, -p.a, 0, 'o', css('--c'), 9);
        if (done('pole')) { ray(f, -A.pp, s1, css('--warn')); mark(f, -A.pp, 0, 'x', css('--warn'), 8); }
        mark(f, 0, 0, 'x', css('--b')); mark(f, -p.a, 0, 'x', css('--b'));
        if (done('desired')) [1, -1].forEach(sg => mark(f, s1[0], sg * s1[1], 'target', css('--target')));
        if (done('K')) roots([1, A.pp, A.Kloop]).forEach(q => mark(f, q[0], q[1], 'dot', css('--d'), 6));
        return f;
      },
    },
    {
      id: 'step', title: 'Step response: plant with unity gain, and with the compensator', h: 220, hover: 'time',
      legend: [['--locus', 'plant alone (Gc = 1)'], ['--a', 'compensated']],
      draw(cv, { p, A, done }) {
        const T = Math.max(8 / A.sig, 12 / p.a);
        const s0 = sim([p.Kg], [1, p.a, p.Kg], () => 1, T, 1500), ser = [{ y: s0.T.map(() => 1), col: css('--axis'), w: 1, dash: [4, 4] }];
        if (done('desired')) ser.push({ y: s0.Y, col: css('--locus'), w: 2.2 });
        if (done('K')) { const s1 = sim([A.Kloop], [1, A.pp, A.Kloop], () => 1, T, 1500); ser.push({ y: s1.Y, col: css('--a') }); }
        const f = timePlot(cv, s0.T, ser, { hi: 1.5, clamp: [-0.5, 2.2] });
        if (!done('desired')) note(f, 'The comparison starts once the target is set.');
        return f;
      },
    },
  ],

  remember: [
    r`Spec to point: \(s_1=-\zeta\omega_n\pm j\omega_n\sqrt{1-\zeta^2}\).`,
    r`\(\phi_{def}=-180^\circ-\angle G(s_1)\): what the lead must add.`,
    r`Zero on the slow plant pole: \(T_1=1/a\); the loop stays second order.`,
    r`Pole: \(\theta_p=\theta_z-\phi_{def}\), at \(\sigma+\omega_d/\tan\theta_p\); \(T_2=1/\text{that}\).`,
    r`\(K\dfrac{T_1s+1}{T_2s+1}=K\dfrac{T_1}{T_2}\cdot\dfrac{s+1/T_1}{s+1/T_2}\): watch which gain the question asks for.`,
  ],
};
